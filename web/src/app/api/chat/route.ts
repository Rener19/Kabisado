import { streamText, convertToModelMessages, UIMessage } from 'ai';
import { z } from 'zod';
import { chatModel, systemPrompt } from '@/lib/ai-config';
import { createStudyTools, studyTools } from '@/lib/study-tools';
import { formatRagContext, retrieveRelevantChunks } from '@/lib/pdf-rag';

// Force dynamic execution for API routes that stream
export const dynamic = 'force-dynamic';

const documentChunkSchema = z.object({
  id: z.string(),
  pageNumber: z.number().int().positive(),
  content: z.string().max(4000),
});

const outlineItemSchema = z.object({
  pageNumber: z.number().int().positive(),
  heading: z.string().max(200),
});

const chatRequestSchema = z.object({
  messages: z
    .array(z.record(z.string(), z.unknown()))
    .min(1, 'At least one message is required.')
    .max(50, 'Conversation exceeds the 50-message limit.'),
  documentContext: z
    .object({
      filename: z.string().max(255),
      outline: z.array(outlineItemSchema).max(100).optional(),
      chunks: z.array(documentChunkSchema).max(1500),
    })
    .optional(),
  studyMetrics: z
    .object({
      totalDecks: z.number().int().nonnegative(),
      totalCardsReviewed: z.number().int().nonnegative(),
      averageCardMastery: z.number().nullable(),
      totalQuizzesTaken: z.number().int().nonnegative(),
      averageQuizScore: z.number().nullable(),
      recentWeakTopics: z.array(z.string()).max(10),
    })
    .optional(),
});

function extractLatestUserText(messages: UIMessage[]): string {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser) return '';

  const raw = lastUser as { parts?: Array<{ type?: string; text?: string }>; content?: unknown };
  if (Array.isArray(raw.parts)) {
    const textPart = raw.parts.find((p) => p.type === 'text' && typeof p.text === 'string');
    if (textPart?.text) return textPart.text;
  }
  if (typeof raw.content === 'string') return raw.content;
  return '';
}

export async function POST(req: Request) {
  try {
    const isProduction = process.env.NODE_ENV === 'production';

    if (!isProduction) {
      const url = new URL(req.url);
      const sabotage = url.searchParams.get('sabotage') || req.headers.get('x-sabotage');

      if (sabotage === '429') {
        return new Response(
          JSON.stringify({
            error: 'Rate limit exceeded: 429 Too Many Requests. Gemini API quota has been temporarily throttled.',
          }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (sabotage === '500') {
        return new Response(
          JSON.stringify({
            error: 'Internal Server Error (500): Route handler failure simulated for sabotage testing.',
          }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }

      if (sabotage === 'stream_abort') {
        const encoder = new TextEncoder();
        const customStream = new ReadableStream({
          async start(controller) {
            controller.enqueue(encoder.encode('data: {"type":"start"}\n\n'));
            controller.enqueue(encoder.encode('data: {"type":"text-start","id":"0"}\n\n'));
            controller.enqueue(
              encoder.encode('data: {"type":"text-delta","id":"0","delta":"Analyzing your study request..."}\n\n')
            );
            await new Promise((r) => setTimeout(r, 400));
            controller.error(
              new Error('Connection dropped mid-stream: Network socket disconnected unexpectedly.')
            );
          },
        });
        return new Response(customStream, {
          headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
        });
      }
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid request payload.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const parsed = chatRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.issues[0]?.message || 'Invalid request payload.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const messages = parsed.data.messages as unknown as UIMessage[];

    // Normalize legacy messages and strip incomplete/failed tool parts so prior errors don't poison retries
    const normalizedMessages: UIMessage[] = messages
      .map((msg) => {
        const parts = msg.parts as Array<{ type?: string; state?: string; toolCallId?: string }> | undefined;
        if ((!parts || parts.length === 0) && (msg as { content?: unknown }).content) {
          const raw = (msg as { content?: unknown }).content;
          return {
            ...msg,
            parts: [{ type: 'text', text: typeof raw === 'string' ? raw : JSON.stringify(raw) }],
          } as UIMessage;
        }
        if (Array.isArray(parts) && msg.role === 'assistant') {
          const filteredParts = parts.filter((part) => {
            const isToolPart =
              (typeof part.type === 'string' &&
                (part.type.startsWith('tool-') || part.type === 'dynamic-tool')) ||
              Boolean(part.toolCallId);
            if (!isToolPart) return true;
            return part.state !== 'output-error' && part.state !== 'input-streaming';
          });
          return {
            ...msg,
            parts: filteredParts,
          } as UIMessage;
        }
        return msg;
      })
      .filter((msg) => {
        if (msg.role !== 'assistant') return true;
        return Array.isArray(msg.parts) && msg.parts.length > 0;
      });

    // Inject PDF RAG context (accept pre-retrieved client chunks or run server-side fallback)
    let effectiveSystemPrompt = systemPrompt;
    if (parsed.data.documentContext && parsed.data.documentContext.chunks.length > 0) {
      const { filename, chunks, outline } = parsed.data.documentContext;
      const selectedChunks =
        chunks.length <= 20
          ? chunks
          : retrieveRelevantChunks(extractLatestUserText(normalizedMessages), chunks, 16, outline);

      const ragBlock = formatRagContext(filename, selectedChunks, outline);
      if (ragBlock) {
        effectiveSystemPrompt = `${systemPrompt}\n\n${ragBlock}`;
      }
    }

    const activeTools = parsed.data.studyMetrics
      ? createStudyTools(parsed.data.studyMetrics)
      : studyTools;

    const modelMessages = await convertToModelMessages(normalizedMessages, {
      tools: activeTools,
      ignoreIncompleteToolCalls: true,
    });

    const result = await streamText({
      model: chatModel,
      system: effectiveSystemPrompt,
      messages: modelMessages,
      tools: activeTools,
      temperature: 0.5,
      abortSignal: req.signal,
    });

    return result.toUIMessageStreamResponse({
      onError: (err) => {
        console.error('Chat Stream Error:', err);
        const raw = err instanceof Error ? err.message : String(err);
        if (!isProduction) {
          return raw;
        }
        const lower = raw.toLowerCase();
        if (lower.includes('high demand') || lower.includes('503') || lower.includes('overloaded')) {
          return 'Gemini is experiencing a temporary spike in demand. Wait a few seconds and try again.';
        }
        if (lower.includes('429') || lower.includes('rate limit') || lower.includes('quota') || lower.includes('resource_exhausted')) {
          return 'The AI service is temporarily rate-limited. Wait a few seconds and try again.';
        }
        if (lower.includes('ai_invalidtoolinputerror') || lower.includes('type validation failed') || lower.includes('too_big') || lower.includes('too_small')) {
          return 'Kabisado had trouble formatting that study activity. Please try again or ask for fewer items.';
        }
        return 'An unexpected error occurred while generating your response. Please try again.';
      },
    });
  } catch (error) {
    console.error('Chat API Error:', error);
    return new Response(JSON.stringify({ error: 'Failed to generate response.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

import { extractText } from 'unpdf';
import { chunkPdfPages, extractDocumentOutline } from '@/lib/pdf-rag';

export const dynamic = 'force-dynamic';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_CHUNKS = 1500;

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return new Response(JSON.stringify({ error: 'No PDF file was provided.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return new Response(JSON.stringify({ error: 'Only PDF (.pdf) files are supported.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
      return new Response(
        JSON.stringify({ error: 'PDF size must be between 1 byte and 10 MB.' }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const { totalPages, text } = await extractText(new Uint8Array(arrayBuffer), {
      mergePages: false,
    });

    const pages = (Array.isArray(text) ? text : [String(text || '')]).map(
      (pageText, idx) => ({
        pageNumber: idx + 1,
        text: pageText || '',
      })
    );

    const outline = extractDocumentOutline(pages);
    const allChunks = chunkPdfPages(pages, 1200, 150);
    const truncated = allChunks.length > MAX_CHUNKS;
    const chunks = allChunks.slice(0, MAX_CHUNKS);

    if (chunks.length === 0) {
      return new Response(
        JSON.stringify({
          error: 'No selectable text found in this PDF. Try a text-based PDF rather than a scanned image.',
        }),
        {
          status: 422,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(
      JSON.stringify({
        filename: file.name,
        pageCount: totalPages || pages.length,
        chunks,
        outline,
        truncated,
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('PDF Parse Error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to extract text from PDF. Verify the file is not encrypted or corrupted.',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

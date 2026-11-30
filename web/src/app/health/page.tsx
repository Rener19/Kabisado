import React from 'react';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

export default async function HealthPage() {
  let apiConnected = false;
  let statusMessage = 'External probe did not respond cleanly.';
  let mockTitle = 'Unavailable';

  try {
    const res = await fetch('https://jsonplaceholder.typicode.com/posts/1', {
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      const data = (await res.json()) as { title?: string };
      apiConnected = true;
      statusMessage = 'All checks responded normally.';
      mockTitle = data.title || 'OK';
    } else {
      statusMessage = `Probe returned HTTP ${res.status}.`;
    }
  } catch (err) {
    statusMessage = err instanceof Error ? err.message : 'Network request timed out.';
  }

  const hasGeminiKey = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim());
  const formattedTimestamp = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'medium',
    timeZone: 'UTC',
  }).format(new Date());

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-8 py-12">
      <div className="max-w-2xl space-y-6">
        <div className="space-y-2">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
              apiConnected
                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30'
            }`}
          >
            {apiConnected ? 'System Health: Normal' : 'System Health: Degraded'}
          </span>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">
            Service Diagnostics
          </h1>
          <p className="text-sm text-secondary leading-relaxed">
            {statusMessage}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card text-card-foreground p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Health Check Results</h2>
          <dl className="space-y-3 text-sm text-secondary">
            <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-2">
              <dt className="font-medium text-foreground">Checked At (UTC)</dt>
              <dd className="font-mono tabular-nums">{formattedTimestamp}</dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-2">
              <dt className="font-medium text-foreground">API Connectivity</dt>
              <dd className={apiConnected ? 'text-primary font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
                {apiConnected ? 'Connected' : 'Degraded'}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-b border-border pb-2">
              <dt className="font-medium text-foreground">AI Provider Config</dt>
              <dd className={hasGeminiKey ? 'text-primary font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
                {hasGeminiKey ? 'Configured' : 'Missing API Key'}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="font-medium text-foreground">Probe Payload</dt>
              <dd className="truncate max-w-sm">&ldquo;{mockTitle}&rdquo;</dd>
            </div>
          </dl>
        </div>

        <div>
          <Link
            href="/chat"
            className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Open Study Workspace
          </Link>
        </div>
      </div>
    </section>
  );
}

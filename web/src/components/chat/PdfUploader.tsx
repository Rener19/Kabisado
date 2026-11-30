'use client';

import React, { useRef, useState } from 'react';
import { FileText, Upload, X, Loader2, AlertCircle } from 'lucide-react';
import type { DocumentOutlineItem, StoredStudyDocument } from '@/lib/pdf-rag';

export interface PdfUploaderProps {
  activeDocument: StoredStudyDocument | null;
  onDocumentLoaded: (doc: StoredStudyDocument) => void;
  onDocumentRemoved: () => void;
}

export function PdfUploader({
  activeDocument,
  onDocumentLoaded,
  onDocumentRemoved,
}: PdfUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so re-uploading the same file works cleanly
    e.target.value = '';
    if (!file) return;

    setError(null);

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Please select a valid PDF (.pdf) file.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('PDF exceeds the 10 MB size limit.');
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/parse-pdf', {
        method: 'POST',
        body: formData,
      });

      const payload = (await res.json()) as {
        filename?: string;
        pageCount?: number;
        chunks?: StoredStudyDocument['chunks'];
        outline?: DocumentOutlineItem[];
        truncated?: boolean;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(payload.error || 'Failed to parse PDF document.');
      }

      if (!payload.chunks || payload.chunks.length === 0) {
        throw new Error('No readable text chunks could be extracted from this PDF.');
      }

      const doc: StoredStudyDocument = {
        id: `doc-${Date.now().toString(36)}`,
        filename: payload.filename || file.name,
        pageCount: payload.pageCount || 1,
        chunks: payload.chunks,
        outline: payload.outline,
        truncated: payload.truncated,
        uploadedAt: new Date().toISOString(),
      };

      onDocumentLoaded(doc);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process PDF.');
    } finally {
      setIsUploading(false);
    }
  };

  const chapterCount = activeDocument?.outline?.length ?? 0;

  return (
    <div className="px-4 md:px-5 py-2.5 border-b border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2 text-xs">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Upload study PDF"
        onChange={handleFileChange}
        className="sr-only"
      />

      {activeDocument ? (
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-medium min-w-0">
            <FileText className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
            <span className="truncate max-w-[180px] sm:max-w-xs font-semibold">
              {activeDocument.filename}
            </span>
            <span className="text-[11px] opacity-80 tabular-nums flex-shrink-0">
              • {activeDocument.pageCount} {activeDocument.pageCount === 1 ? 'page' : 'pages'}
              {chapterCount > 0 ? ` • ${chapterCount} chapters` : ''} ({activeDocument.chunks.length} chunks)
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setError(null);
              onDocumentRemoved();
            }}
            aria-label="Remove uploaded PDF"
            className="min-h-[32px] px-2.5 py-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-muted-foreground">
          <FileText className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span>Attach a PDF lecture or textbook for page-cited RAG answers.</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground font-semibold transition-colors disabled:opacity-60 cursor-pointer"
        >
          {isUploading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Parsing PDF…</span>
            </>
          ) : (
            <>
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{activeDocument ? 'Replace PDF' : 'Upload PDF'}</span>
            </>
          )}
        </button>
      </div>

      {activeDocument?.truncated && (
        <div
          role="status"
          className="w-full mt-1 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 flex items-center gap-2"
        >
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span>
            This large document reached the 1,500-chunk browser index cap. Earlier chapters and the full outline remain searchable.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="w-full mt-1 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 flex items-center gap-2"
        >
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

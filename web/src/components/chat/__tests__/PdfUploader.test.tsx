import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PdfUploader } from '../PdfUploader';
import type { StoredStudyDocument } from '@/lib/pdf-rag';

describe('PdfUploader Component (RAG Document Attachment)', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('rejects non-PDF files with an accessible alert banner', () => {
    const onLoaded = vi.fn();
    const onRemoved = vi.fn();

    render(
      <PdfUploader
        activeDocument={null}
        onDocumentLoaded={onLoaded}
        onDocumentRemoved={onRemoved}
      />
    );

    const fileInput = screen.getByLabelText('Upload study PDF');
    const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });

    fireEvent.change(fileInput, { target: { files: [txtFile] } });

    expect(screen.getByRole('alert')).toHaveTextContent(/valid PDF/i);
    expect(onLoaded).not.toHaveBeenCalled();
  });

  it('uploads a PDF to /api/parse-pdf and notifies parent with parsed chunks', async () => {
    const onLoaded = vi.fn();
    const onRemoved = vi.fn();

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        filename: 'biology-ch3.pdf',
        pageCount: 4,
        chunks: [{ id: 'p1-c1', pageNumber: 1, content: 'ATP synthesis occurs in mitochondria.' }],
      }),
    } as Response);

    render(
      <PdfUploader
        activeDocument={null}
        onDocumentLoaded={onLoaded}
        onDocumentRemoved={onRemoved}
      />
    );

    const fileInput = screen.getByLabelText('Upload study PDF');
    const pdfFile = new File(['%PDF-1.4 mock'], 'biology-ch3.pdf', { type: 'application/pdf' });

    fireEvent.change(fileInput, { target: { files: [pdfFile] } });

    await waitFor(() => {
      expect(onLoaded).toHaveBeenCalledTimes(1);
    });

    const loadedDoc = onLoaded.mock.calls[0][0] as StoredStudyDocument;
    expect(loadedDoc.filename).toBe('biology-ch3.pdf');
    expect(loadedDoc.pageCount).toBe(4);
    expect(loadedDoc.chunks[0].pageNumber).toBe(1);
  });

  it('displays active document pill and calls onDocumentRemoved when clicking Remove', async () => {
    const user = userEvent.setup();
    const onRemoved = vi.fn();

    const activeDoc: StoredStudyDocument = {
      id: 'doc-1',
      filename: 'calculus-notes.pdf',
      pageCount: 8,
      chunks: [{ id: 'p1-c1', pageNumber: 1, content: 'Integration by parts' }],
      uploadedAt: '2026-11-30T12:00:00.000Z',
    };

    render(
      <PdfUploader
        activeDocument={activeDoc}
        onDocumentLoaded={vi.fn()}
        onDocumentRemoved={onRemoved}
      />
    );

    expect(screen.getByText('calculus-notes.pdf')).toBeInTheDocument();
    expect(screen.getByText(/8 pages/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove uploaded PDF' }));
    expect(onRemoved).toHaveBeenCalledTimes(1);
  });
});

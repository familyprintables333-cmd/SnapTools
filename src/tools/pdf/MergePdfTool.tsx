import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, FileText, Loader2, Trash2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { downloadBlob, formatBytes, readFileAsArrayBuffer } from '../../utils/fileHelpers';

interface PdfEntry {
  id: string;
  file: File;
  bytes: ArrayBuffer;
  pageCount: number;
}

export const MergePdfTool: React.FC = () => {
  const [pdfs, setPdfs] = useState<PdfEntry[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [fileName, setFileName] = useState('merged');

  const handleFiles = async (files: File[]) => {
    setError(null);
    setSuccessMsg(null);
    const entries: PdfEntry[] = [];

    for (const file of files) {
      try {
        const buffer = await readFileAsArrayBuffer(file);
        const doc = await PDFDocument.load(buffer, { ignoreEncryption: false });
        entries.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          bytes: buffer,
          pageCount: doc.getPageCount(),
        });
      } catch {
        setError(
          `Couldn't open "${file.name}". Make sure it's a valid PDF and not password-protected.`
        );
      }
    }

    if (entries.length > 0) {
      setPdfs((prev) => [...prev, ...entries]);
    }
  };

  const movePdf = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= pdfs.length) return;
    setPdfs((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const removePdf = (id: string) => {
    setPdfs((prev) => prev.filter((p) => p.id !== id));
    setSuccessMsg(null);
  };

  const handleMerge = async () => {
    if (pdfs.length < 2) {
      setError('Add at least 2 PDF files first.');
      return;
    }
    setIsProcessing(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const merged = await PDFDocument.create();
      let totalPages = 0;

      for (const entry of pdfs) {
        const src = await PDFDocument.load(entry.bytes);
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
        totalPages += copied.length;
      }

      const outBytes = await merged.save();
      downloadBlob(
        new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
        `${fileName.trim().replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]/g, '-').trim() || 'merged'}.pdf`
      );
      setSuccessMsg(`Combined ${pdfs.length} files (${totalPages} pages total).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't combine those PDFs.");
    } finally {
      setIsProcessing(false);
    }
  };

  const totalPages = pdfs.reduce((sum, item) => sum + item.pageCount, 0);

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="application/pdf,.pdf"
        multiple
        maxSizeMB={100}
        title="Drop PDF files here or choose files"
        subtitle="Pick two or more PDFs, put them in order, and combine them."
        validateFile={(file) =>
          file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
            ? null
            : `"${file.name}" isn't a PDF file.`
        }
        onFilesSelected={handleFiles}
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {pdfs.length > 0 && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                PDF Files ({pdfs.length} files · {totalPages} pages)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setPdfs([]);
                setSuccessMsg(null);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
            >
              Clear List
            </button>
          </div>

          <div className="space-y-2.5">
            {pdfs.map((entry, idx) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C5CFF]/15 text-[#5B21B6] dark:text-[#A78BFA]">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                      {idx + 1}. {entry.file.name}
                    </p>
                    <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                      {entry.pageCount} page{entry.pageCount === 1 ? '' : 's'} · {formatBytes(entry.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => movePdf(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move up"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePdf(idx, 1)}
                    disabled={idx === pdfs.length - 1}
                    aria-label="Move down"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removePdf(entry.id)}
                    aria-label={`Remove ${entry.file.name}`}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="merged-file-name" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              File Name
            </label>
            <div className="flex items-center gap-2">
              <input
                id="merged-file-name"
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="merged"
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              />
              <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">.pdf</span>
            </div>
          </div>

          {successMsg && (
            <p className="text-sm font-medium text-[#3F6212] dark:text-[#C6F135]">
              {successMsg}
            </p>
          )}

          <button
            type="button"
            disabled={isProcessing || pdfs.length < 2}
            onClick={handleMerge}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-50 transition cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Combining...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Combine &amp; Download PDF</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

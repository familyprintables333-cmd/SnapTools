import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { Archive, Download, FileText, Loader2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { pdfjsLib } from '../../utils/pdfWorker';
import {
  downloadBlob,
  formatBytes,
  parsePageRanges,
  readFileAsArrayBuffer,
  stripExtension,
} from '../../utils/fileHelpers';

interface LoadedPdf {
  file: File;
  bytes: ArrayBuffer;
  pageCount: number;
  thumbnails: string[];
}

export const SplitPdfTool: React.FC = () => {
  const [pdf, setPdf] = useState<LoadedPdf | null>(null);
  const [mode, setMode] = useState<'range' | 'every'>('range');
  const [rangeInput, setRangeInput] = useState('1');
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [splitParts, setSplitParts] = useState<{ page: number; blob: Blob }[]>([]);

  const handleFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    setSplitParts([]);
    setIsLoadingFile(true);

    try {
      const buffer = await readFileAsArrayBuffer(file);
      const libDoc = await PDFDocument.load(buffer.slice(0));
      const pageCount = libDoc.getPageCount();

      // Render up to 12 lightweight thumbnails for preview
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
      const jsDoc = await loadingTask.promise;
      const thumbs: string[] = [];
      const previewLimit = Math.min(pageCount, 12);

      for (let i = 1; i <= previewLimit; i++) {
        const page = await jsDoc.getPage(i);
        const vp = page.getViewport({ scale: 0.3 });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          thumbs.push(canvas.toDataURL('image/jpeg', 0.75));
        }
      }

      setPdf({ file, bytes: buffer, pageCount, thumbnails: thumbs });
      setRangeInput(pageCount > 1 ? `1-${Math.min(2, pageCount)}` : '1');
    } catch {
      setError(`Couldn't open "${file.name}". Make sure it's a valid PDF and not password-protected.`);
      setPdf(null);
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handleExtractRange = async () => {
    if (!pdf) return;
    setError(null);
    setSuccessMsg(null);
    setIsProcessing(true);
    try {
      const pages = parsePageRanges(rangeInput, pdf.pageCount);
      const src = await PDFDocument.load(pdf.bytes.slice(0));
      const out = await PDFDocument.create();
      const copied = await out.copyPages(
        src,
        pages.map((p) => p - 1)
      );
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      const base = stripExtension(pdf.file.name);
      const outName = `${base}-extracted.pdf`;
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        outName
      );
      setSuccessMsg(
        `Saved ${pages.length} page${pages.length === 1 ? '' : 's'} (${pages.join(', ')}) as "${outName}".`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't split the PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSplitAll = async () => {
    if (!pdf) return;
    setError(null);
    setSuccessMsg(null);
    setIsProcessing(true);
    setSplitParts([]);
    try {
      const src = await PDFDocument.load(pdf.bytes.slice(0));
      const parts: { page: number; blob: Blob }[] = [];

      for (let i = 0; i < pdf.pageCount; i++) {
        const single = await PDFDocument.create();
        const [copied] = await single.copyPages(src, [i]);
        single.addPage(copied);
        const bytes = await single.save();
        parts.push({
          page: i + 1,
          blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        });
      }
      setSplitParts(parts);
      setSuccessMsg(`Ready: ${parts.length} separate PDF files.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't split the PDF pages.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!pdf || splitParts.length === 0) return;
    const zip = new JSZip();
    const base = stripExtension(pdf.file.name);
    splitParts.forEach((part) => {
      zip.file(`${base}-page-${part.page}.pdf`, part.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${base}-split-pages.zip`);
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="application/pdf,.pdf"
        multiple={false}
        maxSizeMB={100}
        title="Drop a PDF here or choose a file"
        subtitle="Pull out specific pages or save each page as its own PDF."
        validateFile={(file) =>
          file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
            ? null
            : `"${file.name}" isn't a PDF file.`
        }
        onFilesSelected={handleFile}
      />

      {isLoadingFile && (
        <div className="flex items-center justify-center gap-3 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-8 text-sm text-[#64748B] dark:text-[#94A3B8]">
          <Loader2 className="w-5 h-5 animate-spin text-[#C6F135]" />
          <span>Loading pages...</span>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {pdf && !isLoadingFile && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#0E7490] dark:text-[#22D3EE]">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="font-display font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {pdf.file.name}
                </p>
                <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {pdf.pageCount} page{pdf.pageCount === 1 ? '' : 's'} · {formatBytes(pdf.file.size)}
                </p>
              </div>
            </div>
          </div>

          {/* Page Thumbnails Preview */}
          {pdf.thumbnails.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
              {pdf.thumbnails.map((src, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-1.5 text-center"
                >
                  <img
                    src={src}
                    alt={`Page ${idx + 1}`}
                    className="w-full h-24 object-contain rounded-lg bg-white"
                  />
                  <span className="mt-1 block text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    p.{idx + 1}
                  </span>
                </div>
              ))}
              {pdf.pageCount > pdf.thumbnails.length && (
                <div className="rounded-xl border border-dashed border-black/10 dark:border-white/10 flex items-center justify-center p-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  +{pdf.pageCount - pdf.thumbnails.length} more
                </div>
              )}
            </div>
          )}

          {/* Split Mode Switch */}
          <div className="inline-flex rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-1 border border-black/8 dark:border-white/8">
            <button
              type="button"
              onClick={() => {
                setMode('range');
                setError(null);
              }}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                mode === 'range'
                  ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Page Range
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('every');
                setError(null);
              }}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                mode === 'every'
                  ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              Every Page
            </button>
          </div>

          {mode === 'range' ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="split-range-input"
                  className="block text-sm font-medium text-[#111827] dark:text-[#F8FAFC] mb-1.5"
                >
                  Pages to keep (1–{pdf.pageCount})
                </label>
                <input
                  id="split-range-input"
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  placeholder="e.g. 1-3, 5"
                  className="w-full sm:max-w-sm min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-4 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
                />
                <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Use commas between pages or ranges, like 1-3, 5.
                </p>
              </div>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleExtractRange}
                className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Save Selected Pages</span>
              </button>

              {successMsg && (
                <p
                  role="status"
                  className="rounded-2xl border border-[#C6F135]/40 bg-[#C6F135]/12 px-4 py-3 text-sm font-medium text-[#3F6212] dark:text-[#C6F135]"
                >
                  {successMsg}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSplitAll}
                className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>Split into {pdf.pageCount} PDFs</span>
              </button>

              {splitParts.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-black/8 dark:border-white/8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                      {splitParts.length} PDFs ready
                    </p>
                    <button
                      type="button"
                      onClick={handleDownloadZip}
                      className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFF] text-white text-sm font-semibold hover:brightness-110 transition cursor-pointer"
                    >
                      <Archive className="w-4 h-4" />
                      <span>Download All (.zip)</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {splitParts.map((part) => (
                      <button
                        key={part.page}
                        type="button"
                        onClick={() =>
                          downloadBlob(
                            part.blob,
                            `${stripExtension(pdf.file.name)}-page-${part.page}.pdf`
                          )
                        }
                        className="min-h-[44px] flex items-center justify-between px-3 py-2 rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
                      >
                        <span>Page {part.page}</span>
                        <Download className="w-3.5 h-3.5 text-[#3F6212] dark:text-[#C6F135]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

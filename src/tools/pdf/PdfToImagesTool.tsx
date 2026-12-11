import React, { useState } from 'react';
import JSZip from 'jszip';
import { Archive, Check, Download, Loader2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { pdfjsLib } from '../../utils/pdfWorker';
import {
  downloadBlob,
  formatBytes,
  readFileAsArrayBuffer,
  stripExtension,
} from '../../utils/fileHelpers';

interface PageThumb {
  pageNumber: number;
  previewUrl: string;
}

interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  blob: Blob;
}

export const PdfToImagesTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBuffer, setPdfBuffer] = useState<ArrayBuffer | null>(null);
  const [thumbs, setThumbs] = useState<PageThumb[]>([]);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [quality, setQuality] = useState(90);
  const [scale, setScale] = useState(2);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [results, setResults] = useState<RenderedPage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setResults([]);
    setIsLoadingFile(true);

    try {
      const buffer = await readFileAsArrayBuffer(picked);
      const task = pdfjsLib.getDocument({ data: new Uint8Array(buffer.slice(0)) });
      const doc = await task.promise;
      const loadedThumbs: PageThumb[] = [];

      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const vp = page.getViewport({ scale: 0.35 });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;
          loadedThumbs.push({
            pageNumber: i,
            previewUrl: canvas.toDataURL('image/jpeg', 0.75),
          });
        }
      }

      setFile(picked);
      setPdfBuffer(buffer);
      setThumbs(loadedThumbs);
      setSelectedPages(loadedThumbs.map((t) => t.pageNumber));
    } catch {
      setError(`Couldn't open "${picked.name}". Make sure it's a valid PDF and not password-protected.`);
      setFile(null);
      setPdfBuffer(null);
      setThumbs([]);
    } finally {
      setIsLoadingFile(false);
    }
  };

  const togglePage = (pageNum: number) => {
    setSelectedPages((prev) =>
      prev.includes(pageNum)
        ? prev.filter((p) => p !== pageNum)
        : [...prev, pageNum].sort((a, b) => a - b)
    );
  };

  const handleConvert = async () => {
    if (!pdfBuffer || selectedPages.length === 0) {
      setError('Pick at least one page first.');
      return;
    }
    setError(null);
    setIsExporting(true);
    setResults([]);

    try {
      const doc = await pdfjsLib.getDocument({ data: new Uint8Array(pdfBuffer.slice(0)) }).promise;
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const exported: RenderedPage[] = [];

      for (const pageNum of selectedPages) {
        const page = await doc.getPage(pageNum);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        if (format === 'jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        await page.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Image export failed'))),
            mime,
            format === 'jpeg' ? quality / 100 : undefined
          );
        });
        const dataUrl = canvas.toDataURL(mime, format === 'jpeg' ? quality / 100 : undefined);
        exported.push({ pageNumber: pageNum, dataUrl, blob });
      }

      setResults(exported);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't convert PDF pages.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadAllZip = async () => {
    if (!file || results.length === 0) return;
    const zip = new JSZip();
    const base = stripExtension(file.name);
    const ext = format === 'png' ? 'png' : 'jpg';
    results.forEach((item) => {
      zip.file(`${base}-page-${item.pageNumber}.${ext}`, item.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${base}-images.zip`);
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="application/pdf,.pdf"
        multiple={false}
        maxSizeMB={100}
        title="Drop a PDF here or choose a file"
        subtitle="Pick the pages you want and save them as PNG or JPG images."
        validateFile={(f) =>
          f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
            ? null
            : `"${f.name}" isn't a PDF file.`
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

      {file && thumbs.length > 0 && !isLoadingFile && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                {file.name}
              </h2>
              <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                {selectedPages.length} of {thumbs.length} pages selected · {formatBytes(file.size)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedPages(thumbs.map((t) => t.pageNumber))}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedPages([])}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Selectable Page Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3">
            {thumbs.map((t) => {
              const selected = selectedPages.includes(t.pageNumber);
              return (
                <button
                  key={t.pageNumber}
                  type="button"
                  onClick={() => togglePage(t.pageNumber)}
                  aria-pressed={selected}
                  className={`relative rounded-2xl border p-2 text-center transition cursor-pointer ${
                    selected
                      ? 'border-[#C6F135] bg-[#C6F135]/12'
                      : 'border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={t.previewUrl}
                    alt={`Page ${t.pageNumber}`}
                    className="w-full h-24 object-contain rounded-lg bg-white"
                  />
                  <span className="mt-1.5 block text-xs font-mono text-[#111827] dark:text-[#F8FAFC]">
                    Page {t.pageNumber}
                  </span>
                  {selected && (
                    <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#C6F135] text-[#0B0F19]">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Format, Quality, Resolution */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-black/8 dark:border-white/8">
            <div>
              <label
                htmlFor="pdf-img-format"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Image Format
              </label>
              <select
                id="pdf-img-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="png">PNG (Best quality)</option>
                <option value="jpeg">JPG (Smaller file)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pdf-img-scale"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Size / Detail
              </label>
              <select
                id="pdf-img-scale"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value={1}>1× (Standard)</option>
                <option value={1.5}>1.5× (Sharp)</option>
                <option value={2}>2× (High res)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pdf-img-quality"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                JPG Quality ({quality}%)
              </label>
              <input
                id="pdf-img-quality"
                type="range"
                min={50}
                max={100}
                value={quality}
                disabled={format === 'png'}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full mt-2 disabled:opacity-40"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={isExporting || selectedPages.length === 0}
            onClick={handleConvert}
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-50 transition cursor-pointer"
          >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            <span>Convert {selectedPages.length} Page{selectedPages.length === 1 ? '' : 's'}</span>
          </button>

          {results.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-black/8 dark:border-white/8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Ready Images ({results.length})
                </p>
                {results.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDownloadAllZip}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFF] text-white text-sm font-semibold hover:brightness-110 transition cursor-pointer"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Download All (.zip)</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {results.map((item) => {
                  const ext = format === 'png' ? 'png' : 'jpg';
                  return (
                    <div
                      key={item.pageNumber}
                      className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3 space-y-2.5"
                    >
                      <img
                        src={item.dataUrl}
                        alt={`Converted page ${item.pageNumber}`}
                        className="w-full h-40 object-contain rounded-xl bg-white"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                          Page {item.pageNumber} · {formatBytes(item.blob.size)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            downloadBlob(
                              item.blob,
                              `${stripExtension(file.name)}-page-${item.pageNumber}.${ext}`
                            )
                          }
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C6F135] text-[#0B0F19] text-xs font-semibold cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

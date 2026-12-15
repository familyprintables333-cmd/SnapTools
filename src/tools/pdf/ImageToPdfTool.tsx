import React, { useState } from 'react';
import { PDFDocument, PageSizes } from 'pdf-lib';
import { ArrowDown, ArrowUp, Download, Loader2, Trash2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { downloadBlob, formatBytes, loadImageElement, readFileAsDataURL } from '../../utils/fileHelpers';

interface ImageItem {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
}

type PageSizeOption = 'a4' | 'letter' | 'fit';
type OrientationOption = 'auto' | 'portrait' | 'landscape';
type MarginOption = 'none' | 'small' | 'medium';

export const ImageToPdfTool: React.FC = () => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>('a4');
  const [orientation, setOrientation] = useState<OrientationOption>('auto');
  const [margin, setMargin] = useState<MarginOption>('small');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [fileName, setFileName] = useState('images');

  const handleFiles = async (files: File[]) => {
    setError(null);
    setSuccessMsg(null);
    const loaded: ImageItem[] = [];

    for (const file of files) {
      try {
        const dataUrl = await readFileAsDataURL(file);
        const img = await loadImageElement(dataUrl);
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          previewUrl: dataUrl,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      } catch {
        setError(`Couldn't open "${file.name}" as an image.`);
      }
    }

    if (loaded.length > 0) {
      setImages((prev) => [...prev, ...loaded]);
    }
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const removeItem = (id: string) => {
    setImages((prev) => prev.filter((item) => item.id !== id));
    setSuccessMsg(null);
  };

  const handleGeneratePdf = async () => {
    if (images.length === 0) return;
    setIsProcessing(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const pdfDoc = await PDFDocument.create();
      const marginPts = margin === 'none' ? 0 : margin === 'small' ? 28 : 56;

      for (const item of images) {
        const img = await loadImageElement(item.previewUrl);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable.');

        // Flatten onto white for JPEG embedding or keep PNG for lossless sharpness
        const isPngLike = item.file.type === 'image/png' || item.file.type === 'image/webp';
        if (!isPngLike) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);

        const mime = item.file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
        const dataUrl = canvas.toDataURL(mime, 0.92);
        const base64 = dataUrl.split(',')[1];
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

        const embedded =
          mime === 'image/jpeg'
            ? await pdfDoc.embedJpg(bytes)
            : await pdfDoc.embedPng(bytes);

        let pageW: number;
        let pageH: number;

        if (pageSize === 'fit') {
          pageW = item.width + marginPts * 2;
          pageH = item.height + marginPts * 2;
        } else {
          const base = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
          const isLandscape =
            orientation === 'landscape' ||
            (orientation === 'auto' && item.width > item.height);
          pageW = isLandscape ? base[1] : base[0];
          pageH = isLandscape ? base[0] : base[1];
        }

        const page = pdfDoc.addPage([pageW, pageH]);
        const availW = Math.max(10, pageW - marginPts * 2);
        const availH = Math.max(10, pageH - marginPts * 2);
        const scale = Math.min(availW / item.width, availH / item.height);
        const drawW = item.width * scale;
        const drawH = item.height * scale;

        page.drawImage(embedded, {
          x: (pageW - drawW) / 2,
          y: (pageH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const safeName = fileName.trim().replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]/g, '-').trim() || 'images';
      downloadBlob(blob, `${safeName}.pdf`);
      setSuccessMsg(`Saved PDF with ${images.length} page${images.length === 1 ? '' : 's'}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't make the PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="image/jpeg,image/png,image/webp,image/*"
        multiple
        maxSizeMB={50}
        title="Drop images here or choose files"
        subtitle="Works with JPG, PNG, and WebP. Put them in order before saving."
        validateFile={(file) =>
          file.type.startsWith('image/') ? null : `"${file.name}" isn't an image file.`
        }
        onFilesSelected={handleFiles}
      />

      {images.length > 0 && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
              Images ({images.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setImages([]);
                setSuccessMsg(null);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition cursor-pointer"
            >
              Clear All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {images.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3"
              >
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-16 w-16 rounded-xl object-cover shrink-0 bg-black/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                    {idx + 1}. {item.file.name}
                  </p>
                  <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                    {item.width}×{item.height} · {formatBytes(item.file.size)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move earlier"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === images.length - 1}
                    aria-label="Move later"
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:bg-black/5 dark:hover:bg-white/5 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-red-500 hover:bg-red-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-black/8 dark:border-white/8">
            <div>
              <label
                htmlFor="pdf-page-size"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Page Size
              </label>
              <select
                id="pdf-page-size"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as PageSizeOption)}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="fit">Fit to Image</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pdf-orientation"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Orientation
              </label>
              <select
                id="pdf-orientation"
                value={orientation}
                disabled={pageSize === 'fit'}
                onChange={(e) => setOrientation(e.target.value as OrientationOption)}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC] disabled:opacity-50"
              >
                <option value="auto">Auto (Match Image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="pdf-margins"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Margins
              </label>
              <select
                id="pdf-margins"
                value={margin}
                onChange={(e) => setMargin(e.target.value as MarginOption)}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="none">None (Edge to edge)</option>
                <option value="small">Small (10 mm)</option>
                <option value="medium">Medium (20 mm)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pdf-file-name" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              File Name
            </label>
            <div className="flex items-center gap-2">
              <input
                id="pdf-file-name"
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="images"
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              />
              <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">.pdf</span>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          {successMsg && (
            <p className="text-sm text-[#3F6212] dark:text-[#C6F135] font-medium">
              {successMsg}
            </p>
          )}

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleGeneratePdf}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-60 transition cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Making PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Make &amp; Download PDF</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

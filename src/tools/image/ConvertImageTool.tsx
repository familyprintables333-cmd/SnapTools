import React, { useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Loader2, Trash2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import {
  downloadBlob,
  formatBytes,
  loadImageElement,
  readFileAsDataURL,
  stripExtension,
} from '../../utils/fileHelpers';

interface ConvertedItem {
  id: string;
  originalName: string;
  originalSize: number;
  previewUrl: string;
  blob: Blob;
  width: number;
  height: number;
}

type TargetMime = 'image/jpeg' | 'image/png' | 'image/webp';

export const ConvertImageTool: React.FC = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [targetFormat, setTargetFormat] = useState<TargetMime>('image/webp');
  const [quality, setQuality] = useState(90);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [isConverting, setIsConverting] = useState(false);
  const [results, setResults] = useState<ConvertedItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFilesSelected = (incoming: File[]) => {
    setError(null);
    setResults([]);
    setFiles((prev) => [...prev, ...incoming]);
  };

  const extFromMime = (mime: TargetMime) =>
    mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';

  const handleConvertAll = async () => {
    if (files.length === 0) return;
    setError(null);
    setIsConverting(true);
    const converted: ConvertedItem[] = [];

    try {
      for (const file of files) {
        const dataUrl = await readFileAsDataURL(file);
        const img = await loadImageElement(dataUrl);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');

        if (targetFormat === 'image/jpeg') {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);

        const q = targetFormat === 'image/png' ? undefined : quality / 100;
        const preview = canvas.toDataURL(targetFormat, q);
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error(`Couldn't convert "${file.name}".`))),
            targetFormat,
            q
          );
        });

        converted.push({
          id: `${file.name}-${Math.random().toString(36).slice(2, 7)}`,
          originalName: file.name,
          originalSize: file.size,
          previewUrl: preview,
          blob,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      }
      setResults(converted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't convert the images.");
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownloadZip = async () => {
    const zip = new JSZip();
    const ext = extFromMime(targetFormat);
    results.forEach((item) => {
      zip.file(`${stripExtension(item.originalName)}.${ext}`, item.blob);
    });
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `snaptools-converted-${ext}.zip`);
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="image/*"
        multiple
        maxSizeMB={50}
        title="Drop images to convert"
        subtitle="Save JPG, PNG, WebP, or GIF pictures in a different format."
        validateFile={(f) =>
          f.type.startsWith('image/') ? null : `"${f.name}" is not a supported image.`
        }
        onFilesSelected={handleFilesSelected}
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
              Selected Images ({files.length} image{files.length === 1 ? '' : 's'})
            </h2>
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setResults([]);
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer"
            >
              Clear All
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {files.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="inline-flex items-center gap-2 rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 py-1.5 text-xs text-[#111827] dark:text-[#F8FAFC]"
              >
                <span className="truncate max-w-[180px]">{f.name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${f.name}`}
                  onClick={() => {
                    setFiles((prev) => prev.filter((_, i) => i !== idx));
                    setResults([]);
                  }}
                  className="text-[#64748B] hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-black/8 dark:border-white/8">
            <div>
              <label
                htmlFor="convert-target"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Convert To
              </label>
              <select
                id="convert-target"
                value={targetFormat}
                onChange={(e) => {
                  setTargetFormat(e.target.value as TargetMime);
                  setResults([]);
                }}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="image/jpeg">JPG (.jpg)</option>
                <option value="image/png">PNG (.png)</option>
                <option value="image/webp">WebP (.webp)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="convert-quality"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Quality ({quality}%)
              </label>
              <input
                id="convert-quality"
                type="range"
                min={20}
                max={100}
                value={quality}
                disabled={targetFormat === 'image/png'}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full mt-2 disabled:opacity-40"
              />
            </div>

            <div>
              <label
                htmlFor="convert-bg"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Transparent Background Fill (for JPG)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="convert-bg"
                  type="color"
                  value={bgColor}
                  disabled={targetFormat !== 'image/jpeg'}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-11 w-14 rounded-xl border border-black/10 dark:border-white/10 bg-transparent cursor-pointer disabled:opacity-40"
                />
                <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {bgColor.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={isConverting}
            onClick={handleConvertAll}
            className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
          >
            {isConverting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            <span>Convert {files.length} Image{files.length === 1 ? '' : 's'}</span>
          </button>

          {results.length > 0 && (
            <div className="space-y-4 pt-4 border-t border-black/8 dark:border-white/8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
                  Converted Files
                </p>
                {results.length > 1 && (
                  <button
                    type="button"
                    onClick={handleDownloadZip}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFF] text-white text-sm font-semibold cursor-pointer"
                  >
                    <Archive className="w-4 h-4" />
                    <span>Download All (.zip)</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {results.map((item) => {
                  const ext = extFromMime(targetFormat);
                  return (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3"
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.originalName}
                        className="h-16 w-16 rounded-xl object-cover shrink-0 bg-white"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#111827] dark:text-[#F8FAFC] truncate">
                          {stripExtension(item.originalName)}.{ext}
                        </p>
                        <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                          {item.width}×{item.height} · {formatBytes(item.blob.size)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadBlob(item.blob, `${stripExtension(item.originalName)}.${ext}`)
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C6F135] text-[#0B0F19] text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Save</span>
                      </button>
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

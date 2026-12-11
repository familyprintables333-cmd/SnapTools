import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import {
  downloadBlob,
  formatBytes,
  loadImageElement,
  readFileAsDataURL,
  stripExtension,
} from '../../utils/fileHelpers';

export const CompressImageTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);
  const [quality, setQuality] = useState(75);
  const [outputFormat, setOutputFormat] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');
  const [compressedUrl, setCompressedUrl] = useState<string | null>(null);
  const [compressedBlob, setCompressedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await readFileAsDataURL(file);
      const img = await loadImageElement(dataUrl);
      setSourceFile(file);
      setSourceUrl(dataUrl);
      setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
      if (file.type === 'image/webp') {
        setOutputFormat('image/webp');
      } else {
        setOutputFormat('image/jpeg');
      }
    } catch {
      setError(`Couldn't open "${file.name}" as an image.`);
    }
  };

  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;

    (async () => {
      try {
        const img = await loadImageElement(sourceUrl);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (outputFormat === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);

        const q = quality / 100;
        const url = canvas.toDataURL(outputFormat, q);
        canvas.toBlob(
          (blob) => {
            if (!cancelled && blob) {
              setCompressedBlob(blob);
              setCompressedUrl(url);
            }
          },
          outputFormat,
          q
        );
      } catch {
        if (!cancelled) setError("Couldn't compress this image.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, quality, outputFormat]);

  const savedBytes =
    sourceFile && compressedBlob ? sourceFile.size - compressedBlob.size : 0;
  const savedPct =
    sourceFile && compressedBlob && sourceFile.size > 0
      ? Math.round((savedBytes / sourceFile.size) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="image/jpeg,image/png,image/webp,image/*"
        multiple={false}
        maxSizeMB={50}
        title="Drop an image to compress"
        subtitle="Pick a quality level and check the file size before downloading."
        validateFile={(f) =>
          f.type.startsWith('image/') ? null : `"${f.name}" is not a valid image file.`
        }
        onFilesSelected={handleFiles}
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {sourceFile && sourceUrl && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="compress-quality"
                className="flex items-center justify-between text-sm font-medium text-[#111827] dark:text-[#F8FAFC] mb-2"
              >
                <span>Quality</span>
                <span className="font-mono text-[#3F6212] dark:text-[#C6F135]">{quality}%</span>
              </label>
              <input
                id="compress-quality"
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label
                htmlFor="compress-format"
                className="block text-sm font-medium text-[#111827] dark:text-[#F8FAFC] mb-2"
              >
                Output Format
              </label>
              <select
                id="compress-format"
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value as 'image/jpeg' | 'image/webp')}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="image/jpeg">JPG (Works everywhere)</option>
                <option value="image/webp">WebP (Smallest size)</option>
              </select>
            </div>
          </div>

          {/* Before / After Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Original Size</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                {formatBytes(sourceFile.size)}
              </p>
              {dimensions && (
                <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {dimensions.w} × {dimensions.h}
                </span>
              )}
            </div>

            <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Compressed Size</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#3F6212] dark:text-[#C6F135]">
                {compressedBlob ? formatBytes(compressedBlob.size) : '—'}
              </p>
              <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                {outputFormat === 'image/webp' ? 'WebP' : 'JPG'} · {quality}%
              </span>
            </div>

            <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Size Difference</span>
              <p className="mt-1 font-mono text-lg font-bold text-[#0E7490] dark:text-[#22D3EE]">
                {compressedBlob
                  ? savedPct >= 0
                    ? `${savedPct}% smaller`
                    : `${Math.abs(savedPct)}% larger`
                  : '—'}
              </p>
              <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                {savedBytes >= 0 ? `Saved ${formatBytes(savedBytes)}` : 'Lower the quality to make it smaller'}
              </span>
            </div>
          </div>

          {/* Visual Preview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Before</span>
              <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-2">
                <img
                  src={sourceUrl}
                  alt="Original preview"
                  className="w-full h-56 object-contain rounded-xl"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">After</span>
              <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-2">
                {compressedUrl && (
                  <img
                    src={compressedUrl}
                    alt="Compressed preview"
                    className="w-full h-56 object-contain rounded-xl"
                  />
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!compressedBlob}
            onClick={() => {
              if (!compressedBlob || !sourceFile) return;
              const ext = outputFormat === 'image/webp' ? 'webp' : 'jpg';
              downloadBlob(compressedBlob, `compressed-${stripExtension(sourceFile.name)}.${ext}`);
            }}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Compressed Image</span>
          </button>
        </div>
      )}
    </div>
  );
};

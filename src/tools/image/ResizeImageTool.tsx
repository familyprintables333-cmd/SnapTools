import React, { useEffect, useState } from 'react';
import { Download, Lock, Unlock } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import {
  downloadBlob,
  formatBytes,
  loadImageElement,
  readFileAsDataURL,
  stripExtension,
} from '../../utils/fileHelpers';

export const ResizeImageTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [origW, setOrigW] = useState(0);
  const [origH, setOrigH] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [keepRatio, setKeepRatio] = useState(true);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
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
      setOrigW(img.naturalWidth);
      setOrigH(img.naturalHeight);
      setWidth(img.naturalWidth);
      setHeight(img.naturalHeight);
      if (file.type === 'image/jpeg') setFormat('image/jpeg');
      else if (file.type === 'image/webp') setFormat('image/webp');
      else setFormat('image/png');
    } catch {
      setError(`Couldn't open "${file.name}" as an image.`);
    }
  };

  const handleWidthChange = (val: number) => {
    const clamped = Math.max(1, Math.min(10000, Math.round(val) || 1));
    setWidth(clamped);
    if (keepRatio && origW > 0) {
      setHeight(Math.max(1, Math.round((clamped * origH) / origW)));
    }
  };

  const handleHeightChange = (val: number) => {
    const clamped = Math.max(1, Math.min(10000, Math.round(val) || 1));
    setHeight(clamped);
    if (keepRatio && origH > 0) {
      setWidth(Math.max(1, Math.round((clamped * origW) / origH)));
    }
  };

  const applyPreset = (w: number, h: number) => {
    setKeepRatio(false);
    setWidth(w);
    setHeight(h);
  };

  useEffect(() => {
    if (!sourceUrl || width < 1 || height < 1) return;
    let cancelled = false;

    (async () => {
      try {
        const img = await loadImageElement(sourceUrl);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (format === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);

        const url = canvas.toDataURL(format, 0.92);
        canvas.toBlob(
          (blob) => {
            if (!cancelled && blob) {
              setResultBlob(blob);
              setPreviewUrl(url);
            }
          },
          format,
          0.92
        );
      } catch {
        if (!cancelled) setError("Couldn't resize this image.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, width, height, format]);

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="image/jpeg,image/png,image/webp,image/*"
        multiple={false}
        maxSizeMB={50}
        title="Drop an image to resize"
        subtitle="Type in a custom size in pixels or pick a preset below."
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                Dimensions
              </h2>
              <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                Original: {origW} × {origH} px · {formatBytes(sourceFile.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setKeepRatio((v) => !v)}
              aria-pressed={keepRatio}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                keepRatio
                  ? 'border-[#C6F135]/60 bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]'
                  : 'border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {keepRatio ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              <span>{keepRatio ? 'Aspect Ratio Locked' : 'Aspect Ratio Unlocked'}</span>
            </button>
          </div>

          {/* Width / Height Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="resize-width"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Width (px)
              </label>
              <input
                id="resize-width"
                type="number"
                min={1}
                max={10000}
                value={width}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label
                htmlFor="resize-height"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Height (px)
              </label>
              <input
                id="resize-height"
                type="number"
                min={1}
                max={10000}
                value={height}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>

            <div>
              <label
                htmlFor="resize-format"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
              >
                Format
              </label>
              <select
                id="resize-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
          </div>

          {/* Presets */}
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-2">Presets</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setKeepRatio(true);
                  handleWidthChange(Math.round(origW * 0.5));
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
              >
                50% Scale
              </button>
              <button
                type="button"
                onClick={() => {
                  setKeepRatio(true);
                  handleWidthChange(Math.round(origW * 0.75));
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
              >
                75% Scale
              </button>
              {[
                { label: '1080×1080 Square', w: 1080, h: 1080 },
                { label: '1920×1080 Full HD', w: 1920, h: 1080 },
                { label: '1200×630 Social', w: 1200, h: 630 },
                { label: '800×600 Web', w: 800, h: 600 },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => applyPreset(p.w, p.h)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-xs font-mono text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setKeepRatio(true);
                  setWidth(origW);
                  setHeight(origH);
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs text-[#64748B] dark:text-[#94A3B8] cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Preview */}
          {previewUrl && (
            <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3 text-center">
              <img
                src={previewUrl}
                alt="Resized preview"
                className="mx-auto max-h-64 object-contain rounded-xl"
              />
              <p className="mt-2 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                Output: {width} × {height} px {resultBlob ? `· ${formatBytes(resultBlob.size)}` : ''}
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={!resultBlob}
            onClick={() => {
              if (!resultBlob || !sourceFile) return;
              const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
              downloadBlob(resultBlob, `resized-${width}x${height}-${stripExtension(sourceFile.name)}.${ext}`);
            }}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Resized Image</span>
          </button>
        </div>
      )}
    </div>
  );
};

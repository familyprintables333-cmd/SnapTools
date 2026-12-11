import React, { useEffect, useState } from 'react';
import {
  Download,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import {
  downloadBlob,
  formatBytes,
  loadImageElement,
  readFileAsDataURL,
  stripExtension,
} from '../../utils/fileHelpers';

export const RotateFlipTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [angle, setAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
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
      await loadImageElement(dataUrl);
      setSourceFile(file);
      setSourceUrl(dataUrl);
      setAngle(0);
      setFlipH(false);
      setFlipV(false);
      if (file.type === 'image/jpeg') setFormat('image/jpeg');
      else if (file.type === 'image/webp') setFormat('image/webp');
      else setFormat('image/png');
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
        const rad = (angle * Math.PI) / 180;
        const sin = Math.abs(Math.sin(rad));
        const cos = Math.abs(Math.cos(rad));
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const outW = Math.max(1, Math.round(w * cos + h * sin));
        const outH = Math.max(1, Math.round(w * sin + h * cos));

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (format === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, outW, outH);
        }

        ctx.translate(outW / 2, outH / 2);
        ctx.rotate(rad);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(img, -w / 2, -h / 2);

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
        if (!cancelled) setError("Couldn't rotate or flip this image.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sourceUrl, angle, flipH, flipV, format]);

  const normalizeAngle = (deg: number) => {
    let a = ((((deg + 180) % 360) + 360) % 360) - 180;
    if (a === -180) a = 180;
    return a;
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="image/*"
        multiple={false}
        maxSizeMB={50}
        title="Drop an image to rotate or flip"
        subtitle="Turn an image 90°, pick any angle, or flip it."
        validateFile={(f) =>
          f.type.startsWith('image/') ? null : `"${f.name}" is not a valid image.`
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
          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setAngle((a) => normalizeAngle(a - 90))}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Rotate -90°</span>
            </button>
            <button
              type="button"
              onClick={() => setAngle((a) => normalizeAngle(a + 90))}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>Rotate +90°</span>
            </button>
            <button
              type="button"
              onClick={() => setFlipH((v) => !v)}
              aria-pressed={flipH}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium cursor-pointer ${
                flipH
                  ? 'border-[#C6F135] bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]'
                  : 'border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC]'
              }`}
            >
              <FlipHorizontal2 className="w-4 h-4" />
              <span>Flip Horizontal</span>
            </button>
            <button
              type="button"
              onClick={() => setFlipV((v) => !v)}
              aria-pressed={flipV}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium cursor-pointer ${
                flipV
                  ? 'border-[#C6F135] bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]'
                  : 'border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC]'
              }`}
            >
              <FlipVertical2 className="w-4 h-4" />
              <span>Flip Vertical</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAngle(0);
                setFlipH(false);
                setFlipV(false);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] cursor-pointer"
            >
              Reset
            </button>
          </div>

          {/* Custom Angle & Format */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="rotate-angle"
                className="flex items-center justify-between text-sm font-medium text-[#111827] dark:text-[#F8FAFC] mb-2"
              >
                <span>Angle</span>
                <span className="font-mono text-[#3F6212] dark:text-[#C6F135]">{angle}°</span>
              </label>
              <input
                id="rotate-angle"
                type="range"
                min={-180}
                max={180}
                step={1}
                value={angle}
                aria-valuetext={`${angle} degrees`}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label
                htmlFor="rotate-format"
                className="block text-sm font-medium text-[#111827] dark:text-[#F8FAFC] mb-2"
              >
                Output Format
              </label>
              <select
                id="rotate-format"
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

          {previewUrl && (
            <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3 text-center">
              <img
                src={previewUrl}
                alt="Transformed image preview"
                className="mx-auto max-h-72 object-contain rounded-xl"
              />
              {resultBlob && (
                <p className="mt-2 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {formatBytes(resultBlob.size)}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={!resultBlob}
            onClick={() => {
              if (!resultBlob || !sourceFile) return;
              const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
              downloadBlob(resultBlob, `rotated-${stripExtension(sourceFile.name)}.${ext}`);
            }}
            className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Image</span>
          </button>
        </div>
      )}
    </div>
  );
};

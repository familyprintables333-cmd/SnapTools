import React, { useEffect, useState } from 'react';
import {
  Crop,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
  Undo2,
} from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import {
  downloadBlob,
  formatBytes,
  loadImageElement,
  readFileAsDataURL,
  stripExtension,
} from '../../utils/fileHelpers';

type FilterPreset = 'none' | 'bw' | 'warm' | 'cool' | 'vintage';
type CropAspect = 'free' | '1:1' | '4:3' | '16:9' | '3:4';

interface CropBox {
  xPct: number; // 0..100
  yPct: number; // 0..100
  wPct: number; // 10..100
  hPct: number; // 10..100
}

const DEFAULT_CROP: CropBox = { xPct: 0, yPct: 0, wPct: 100, hPct: 100 };

function applyPixelAdjustments(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brightness: number,
  contrast: number,
  saturation: number,
  filter: FilterPreset
) {
  if (
    brightness === 100 &&
    contrast === 100 &&
    saturation === 100 &&
    filter === 'none'
  ) {
    return;
  }

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  const bFactor = brightness / 100;
  const cFactor = Math.pow(contrast / 100, 1.5);
  const sFactor = filter === 'bw' ? 0 : saturation / 100;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;

    let r = d[i] * bFactor;
    let g = d[i + 1] * bFactor;
    let b = d[i + 2] * bFactor;

    // Contrast around 128
    r = (r - 128) * cFactor + 128;
    g = (g - 128) * cFactor + 128;
    b = (b - 128) * cFactor + 128;

    // Saturation
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = lum + (r - lum) * sFactor;
    g = lum + (g - lum) * sFactor;
    b = lum + (b - lum) * sFactor;

    // Preset Filters
    if (filter === 'warm') {
      r += 16;
      g += 6;
      b -= 14;
    } else if (filter === 'cool') {
      r -= 12;
      g += 4;
      b += 18;
    } else if (filter === 'vintage') {
      const tr = 0.393 * r + 0.769 * g + 0.189 * b;
      const tg = 0.349 * r + 0.686 * g + 0.168 * b;
      const tb = 0.272 * r + 0.534 * g + 0.131 * b;
      r = r * 0.3 + tr * 0.7 + 8;
      g = g * 0.3 + tg * 0.7 + 2;
      b = b * 0.3 + tb * 0.7 - 6;
    }

    d[i] = Math.max(0, Math.min(255, r));
    d[i + 1] = Math.max(0, Math.min(255, g));
    d[i + 2] = Math.max(0, Math.min(255, b));
  }

  ctx.putImageData(imageData, 0, 0);
}

export const PhotoEditorTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  const [cropAspect, setCropAspect] = useState<CropAspect>('free');
  const [crop, setCrop] = useState<CropBox>(DEFAULT_CROP);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [filter, setFilter] = useState<FilterPreset>('none');
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [outputDims, setOutputDims] = useState<{ w: number; h: number } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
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
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setCropAspect('free');
      setCrop(DEFAULT_CROP);
      setBrightness(100);
      setContrast(100);
      setSaturation(100);
      setFilter('none');
      if (file.type === 'image/jpeg') setFormat('image/jpeg');
      else if (file.type === 'image/webp') setFormat('image/webp');
      else setFormat('image/png');
    } catch {
      setError(`Couldn't open "${file.name}" as an image.`);
    }
  };

  const applyAspectCrop = (aspect: CropAspect) => {
    setCropAspect(aspect);
    if (aspect === 'free') {
      setCrop(DEFAULT_CROP);
      return;
    }
    const [rw, rh] = aspect.split(':').map(Number);
    const targetRatio = rw / rh;
    if (!outputDims && !sourceUrl) return;

    loadImageElement(sourceUrl!).then((img) => {
      const swapped = rotation === 90 || rotation === 270;
      const baseW = swapped ? img.naturalHeight : img.naturalWidth;
      const baseH = swapped ? img.naturalWidth : img.naturalHeight;
      const baseRatio = baseW / baseH;

      let wPct = 100;
      let hPct = 100;
      if (baseRatio > targetRatio) {
        wPct = Math.max(15, Math.round((targetRatio / baseRatio) * 100));
      } else {
        hPct = Math.max(15, Math.round((baseRatio / targetRatio) * 100));
      }
      setCrop({
        xPct: Math.round((100 - wPct) / 2),
        yPct: Math.round((100 - hPct) / 2),
        wPct,
        hPct,
      });
    });
  };

  const renderEditedCanvas = async (maxDim?: number): Promise<HTMLCanvasElement> => {
    if (!sourceUrl) throw new Error('No image loaded.');
    const img = await loadImageElement(sourceUrl);

    const swapped = rotation === 90 || rotation === 270;
    const rotW = swapped ? img.naturalHeight : img.naturalWidth;
    const rotH = swapped ? img.naturalWidth : img.naturalHeight;

    const scaleDown = maxDim ? Math.min(1, maxDim / Math.max(rotW, rotH)) : 1;
    const fullW = Math.max(1, Math.round(rotW * scaleDown));
    const fullH = Math.max(1, Math.round(rotH * scaleDown));

    // Step 1: Rotate & flip onto intermediate canvas
    const temp = document.createElement('canvas');
    temp.width = fullW;
    temp.height = fullH;
    const tCtx = temp.getContext('2d')!;
    tCtx.translate(fullW / 2, fullH / 2);
    tCtx.rotate((rotation * Math.PI) / 180);
    tCtx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    const drawW = Math.round(img.naturalWidth * scaleDown);
    const drawH = Math.round(img.naturalHeight * scaleDown);
    tCtx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

    // Step 2: Crop
    const sx = Math.round((crop.xPct / 100) * fullW);
    const sy = Math.round((crop.yPct / 100) * fullH);
    const sw = Math.max(1, Math.min(fullW - sx, Math.round((crop.wPct / 100) * fullW)));
    const sh = Math.max(1, Math.min(fullH - sy, Math.round((crop.hPct / 100) * fullH)));

    const out = document.createElement('canvas');
    out.width = sw;
    out.height = sh;
    const oCtx = out.getContext('2d', { willReadFrequently: true })!;
    if (format === 'image/jpeg') {
      oCtx.fillStyle = '#FFFFFF';
      oCtx.fillRect(0, 0, sw, sh);
    }
    oCtx.drawImage(temp, sx, sy, sw, sh, 0, 0, sw, sh);

    // Step 3: Adjustments & filters
    applyPixelAdjustments(oCtx, sw, sh, brightness, contrast, saturation, filter);

    if (!maxDim) {
      setOutputDims({ w: sw, h: sh });
    } else {
      const realSw = Math.max(1, Math.round((crop.wPct / 100) * rotW));
      const realSh = Math.max(1, Math.round((crop.hPct / 100) * rotH));
      setOutputDims({ w: realSw, h: realSh });
    }

    return out;
  };

  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    renderEditedCanvas(900)
      .then((canvas) => {
        if (!cancelled) {
          setPreviewUrl(canvas.toDataURL('image/png'));
        }
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't load the photo preview.");
      });
    return () => {
      cancelled = true;
    };
  }, [sourceUrl, rotation, flipH, flipV, crop, brightness, contrast, saturation, filter, format]);

  const handleDownload = async () => {
    if (!sourceFile) return;
    setIsExporting(true);
    setError(null);
    try {
      const fullCanvas = await renderEditedCanvas();
      const blob = await new Promise<Blob>((resolve, reject) => {
        fullCanvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Couldn't save the edited photo."))),
          format,
          0.93
        );
      });
      const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
      downloadBlob(blob, `edited-${stripExtension(sourceFile.name)}.${ext}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the edited photo.");
    } finally {
      setIsExporting(false);
    }
  };

  const resetAll = () => {
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setCropAspect('free');
    setCrop(DEFAULT_CROP);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setFilter('none');
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="image/*"
        multiple={false}
        maxSizeMB={50}
        title="Drop a photo to edit"
        subtitle="Crop, rotate, adjust light and colour, and try photo filters."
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
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Live Preview */}
          <div className="lg:col-span-3 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC] truncate max-w-[220px]">
                  {sourceFile.name}
                </p>
                <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {outputDims ? `${outputDims.w} × ${outputDims.h} px` : ''} · {formatBytes(sourceFile.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={resetAll}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Reset All</span>
              </button>
            </div>

            <div className="flex-1 flex items-center justify-center rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3 min-h-[280px]">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Edited photo preview"
                  className="max-h-[380px] w-auto object-contain rounded-xl"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Download format"
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
                className="min-h-[48px] rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-4 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>

              <button
                type="button"
                disabled={isExporting}
                onClick={handleDownload}
                className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isExporting ? 'Saving...' : 'Download Photo'}</span>
              </button>
            </div>
          </div>

          {/* Editing Controls */}
          <div className="lg:col-span-2 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 space-y-6">
            {/* Transform */}
            <div className="space-y-2.5">
              <span className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Rotate & Flip
              </span>
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 270) % 360)}
                  aria-label="Rotate left 90 degrees"
                  className="min-h-[44px] flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  aria-label="Rotate right 90 degrees"
                  className="min-h-[44px] flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135] cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((v) => !v)}
                  aria-pressed={flipH}
                  aria-label="Flip horizontal"
                  className={`min-h-[44px] flex items-center justify-center rounded-xl border cursor-pointer ${
                    flipH
                      ? 'border-[#C6F135] bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]'
                      : 'border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC]'
                  }`}
                >
                  <FlipHorizontal2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setFlipV((v) => !v)}
                  aria-pressed={flipV}
                  aria-label="Flip vertical"
                  className={`min-h-[44px] flex items-center justify-center rounded-xl border cursor-pointer ${
                    flipV
                      ? 'border-[#C6F135] bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]'
                      : 'border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC]'
                  }`}
                >
                  <FlipVertical2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Crop */}
            <div className="space-y-3 pt-4 border-t border-black/8 dark:border-white/8">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                <Crop className="w-3.5 h-3.5" />
                <span>Crop</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['free', '1:1', '4:3', '16:9', '3:4'] as CropAspect[]).map((asp) => (
                  <button
                    key={asp}
                    type="button"
                    onClick={() => applyAspectCrop(asp)}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-mono cursor-pointer ${
                      cropAspect === asp
                        ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                        : 'border border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {asp === 'free' ? 'Full' : asp}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="crop-w" className="flex justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span>Width</span>
                    <span className="font-mono">{crop.wPct}%</span>
                  </label>
                  <input
                    id="crop-w"
                    type="range"
                    min={15}
                    max={100}
                    value={crop.wPct}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      setCropAspect('free');
                      setCrop((c) => ({ ...c, wPct: w, xPct: Math.min(c.xPct, 100 - w) }));
                    }}
                    className="w-full"
                  />
                </div>
                <div>
                  <label htmlFor="crop-h" className="flex justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span>Height</span>
                    <span className="font-mono">{crop.hPct}%</span>
                  </label>
                  <input
                    id="crop-h"
                    type="range"
                    min={15}
                    max={100}
                    value={crop.hPct}
                    onChange={(e) => {
                      const h = Number(e.target.value);
                      setCropAspect('free');
                      setCrop((c) => ({ ...c, hPct: h, yPct: Math.min(c.yPct, 100 - h) }));
                    }}
                    className="w-full"
                  />
                </div>
                <div>
                  <label htmlFor="crop-x" className="flex justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span>Offset X</span>
                    <span className="font-mono">{crop.xPct}%</span>
                  </label>
                  <input
                    id="crop-x"
                    type="range"
                    min={0}
                    max={Math.max(0, 100 - crop.wPct)}
                    value={crop.xPct}
                    onChange={(e) => setCrop((c) => ({ ...c, xPct: Number(e.target.value) }))}
                    className="w-full"
                  />
                </div>
                <div>
                  <label htmlFor="crop-y" className="flex justify-between text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    <span>Offset Y</span>
                    <span className="font-mono">{crop.yPct}%</span>
                  </label>
                  <input
                    id="crop-y"
                    type="range"
                    min={0}
                    max={Math.max(0, 100 - crop.hPct)}
                    value={crop.yPct}
                    onChange={(e) => setCrop((c) => ({ ...c, yPct: Number(e.target.value) }))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Light & Colour */}
            <div className="space-y-3 pt-4 border-t border-black/8 dark:border-white/8">
              <span className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Adjustments
              </span>
              {[
                { id: 'ed-bright', label: 'Brightness', val: brightness, set: setBrightness, min: 40, max: 160 },
                { id: 'ed-contrast', label: 'Contrast', val: contrast, set: setContrast, min: 40, max: 160 },
                { id: 'ed-sat', label: 'Saturation', val: saturation, set: setSaturation, min: 0, max: 200 },
              ].map((ctrl) => (
                <div key={ctrl.id}>
                  <label htmlFor={ctrl.id} className="flex justify-between text-xs text-[#111827] dark:text-[#F8FAFC] mb-1">
                    <span>{ctrl.label}</span>
                    <span className="font-mono text-[#3F6212] dark:text-[#C6F135]">{ctrl.val}%</span>
                  </label>
                  <input
                    id={ctrl.id}
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    value={ctrl.val}
                    onChange={(e) => ctrl.set(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              ))}
            </div>

            {/* Filters */}
            <div className="space-y-2.5 pt-4 border-t border-black/8 dark:border-white/8">
              <span className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                Filters
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'none', label: 'Original' },
                    { id: 'bw', label: 'Black & White' },
                    { id: 'warm', label: 'Warm' },
                    { id: 'cool', label: 'Cool' },
                    { id: 'vintage', label: 'Vintage' },
                  ] as { id: FilterPreset; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                      filter === f.id
                        ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                        : 'border border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

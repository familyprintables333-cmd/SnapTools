import React, { useEffect, useState } from 'react';
import { Download, Loader2, Sparkles } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { removeBackgroundAuto, removeBackgroundCleanBackdrop } from '../../utils/bgRemoval';
import {
  downloadBlob,
  loadImageElement,
  readFileAsDataURL,
  stripExtension,
} from '../../utils/fileHelpers';

type BgMode = 'original' | 'auto' | 'backdrop';
type LogoShape = 'square' | 'circle';
type TextPosition = 'none' | 'under' | 'over';

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.22) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.22) 75%)',
  backgroundSize: '20px 20px',
  backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
};

export const PictureToLogoTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [cleanedUrl, setCleanedUrl] = useState<string | null>(null);

  const [bgMode, setBgMode] = useState<BgMode>('backdrop');
  const [tolerance, setTolerance] = useState(30);
  const [isCleaning, setIsCleaning] = useState(false);
  const [progressText, setProgressText] = useState('');

  const [shape, setShape] = useState<LogoShape>('circle');
  const [cornerRadius, setCornerRadius] = useState(18);
  const [zoom, setZoom] = useState(105);
  const [badgeBg, setBadgeBg] = useState('transparent');

  const [logoText, setLogoText] = useState('');
  const [textPos, setTextPos] = useState<TextPosition>('under');
  const [textColor, setTextColor] = useState('#C6F135');
  const [textSize, setTextSize] = useState(64);
  const [fontChoice, setFontChoice] = useState<'display' | 'sans' | 'mono'>('display');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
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
      setCleanedUrl(null);
      setProgressText('');
    } catch {
      setError(`Couldn't open "${file.name}" as an image.`);
    }
  };

  const handleCleanBackground = async (modeOverride?: BgMode) => {
    const activeMode = modeOverride ?? bgMode;
    if (!sourceFile || !sourceUrl) return;
    if (activeMode === 'original') {
      setCleanedUrl(null);
      setProgressText('');
      return;
    }

    setError(null);
    setIsCleaning(true);
    setProgressText('Cleaning background...');

    try {
      const blob =
        activeMode === 'auto'
          ? await removeBackgroundAuto(sourceFile, (_pct, msg) => setProgressText(msg))
          : await removeBackgroundCleanBackdrop(sourceFile, tolerance, (_pct, msg) =>
              setProgressText(msg)
            );
      const url = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(blob);
      });
      setCleanedUrl(url);
      setProgressText('Done.');
    } catch (err) {
      setProgressText('');
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't remove the background from this picture. Try again."
      );
    } finally {
      setIsCleaning(false);
    }
  };

  const renderLogoCanvas = async (canvasSize: number): Promise<HTMLCanvasElement> => {
    const activeSrc = cleanedUrl || sourceUrl;
    if (!activeSrc) throw new Error('No image loaded.');
    const img = await loadImageElement(activeSrc);

    const canvas = document.createElement('canvas');
    canvas.width = canvasSize;
    canvas.height = canvasSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');

    ctx.clearRect(0, 0, canvasSize, canvasSize);

    const hasUnderText = textPos === 'under' && logoText.trim().length > 0;
    const scaleFactor = canvasSize / 1024;
    const textBandH = hasUnderText ? Math.round(textSize * 1.9 * scaleFactor) : 0;
    const iconBoxSize = canvasSize - textBandH - Math.round(32 * scaleFactor);
    const iconCenterX = canvasSize / 2;
    const iconCenterY = hasUnderText
      ? Math.round(iconBoxSize / 2 + 16 * scaleFactor)
      : canvasSize / 2;
    const half = iconBoxSize / 2;

    // Clip to Square or Circle
    ctx.save();
    ctx.beginPath();
    if (shape === 'circle') {
      ctx.arc(iconCenterX, iconCenterY, half, 0, Math.PI * 2);
    } else {
      const r = Math.round((cornerRadius / 100) * iconBoxSize);
      ctx.roundRect(iconCenterX - half, iconCenterY - half, iconBoxSize, iconBoxSize, r);
    }
    ctx.clip();

    if (badgeBg !== 'transparent') {
      ctx.fillStyle = badgeBg;
      ctx.fillRect(iconCenterX - half, iconCenterY - half, iconBoxSize, iconBoxSize);
    }

    // Center-crop image into iconBoxSize with zoom
    const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
    let drawW = iconBoxSize;
    let drawH = iconBoxSize;
    if (imgRatio > 1) {
      drawW = iconBoxSize * imgRatio;
    } else {
      drawH = iconBoxSize / imgRatio;
    }
    const z = zoom / 100;
    drawW *= z;
    drawH *= z;
    ctx.drawImage(img, iconCenterX - drawW / 2, iconCenterY - drawH / 2, drawW, drawH);
    ctx.restore();

    // Render Brand Text
    const cleanText = logoText.trim();
    if (textPos !== 'none' && cleanText) {
      const fontName =
        fontChoice === 'display'
          ? '"Plus Jakarta Sans", system-ui, sans-serif'
          : fontChoice === 'mono'
          ? '"JetBrains Mono", monospace'
          : '"Inter", system-ui, sans-serif';
      const fontPx = Math.round(textSize * scaleFactor);
      ctx.font = `800 ${fontPx}px ${fontName}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const textY =
        textPos === 'under'
          ? iconCenterY + half + textBandH / 2 + Math.round(8 * scaleFactor)
          : iconCenterY;

      if (textPos === 'over') {
        ctx.save();
        ctx.lineWidth = Math.max(4, Math.round(fontPx * 0.14));
        ctx.strokeStyle = 'rgba(11, 15, 25, 0.72)';
        ctx.strokeText(cleanText, canvasSize / 2, textY, canvasSize * 0.88);
        ctx.restore();
      }

      ctx.fillStyle = textColor;
      ctx.fillText(cleanText, canvasSize / 2, textY, canvasSize * 0.9);
    }

    return canvas;
  };

  useEffect(() => {
    if (!sourceUrl) return;
    let cancelled = false;
    renderLogoCanvas(640)
      .then((c) => {
        if (!cancelled) setPreviewUrl(c.toDataURL('image/png'));
      })
      .catch(() => {
        if (!cancelled) setError("Couldn't draw the logo preview.");
      });
    return () => {
      cancelled = true;
    };
  }, [
    sourceUrl,
    cleanedUrl,
    shape,
    cornerRadius,
    zoom,
    badgeBg,
    logoText,
    textPos,
    textColor,
    textSize,
    fontChoice,
  ]);

  const handleDownload = async () => {
    if (!sourceFile) return;
    const hiRes = await renderLogoCanvas(1024);
    const blob = await new Promise<Blob>((resolve, reject) => {
      hiRes.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Couldn't save the logo PNG."))),
        'image/png'
      );
    });
    downloadBlob(blob, `${stripExtension(sourceFile.name)}-logo.png`);
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept="image/*"
        multiple={false}
        maxSizeMB={30}
        title="Drop a picture to turn into a logo"
        subtitle="Remove the background, crop to a circle or square, add text, and save a PNG."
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
          {/* Logo Preview */}
          <div className="lg:col-span-2 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Logo Preview (1024×1024 PNG)
              </span>
            </div>

            <div
              className="flex-1 rounded-2xl border border-black/8 dark:border-white/8 p-6 flex items-center justify-center min-h-[280px]"
              style={CHECKERBOARD_STYLE}
            >
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Generated logo preview"
                  className="w-60 h-60 sm:w-64 sm:h-64 object-contain"
                />
              )}
            </div>

            <button
              type="button"
              onClick={handleDownload}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Logo PNG</span>
            </button>
          </div>

          {/* Controls */}
          <div className="lg:col-span-3 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-6">
            {/* Step 1: Background */}
            <div className="space-y-3">
              <span className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                1. Background Cleanup
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'original', label: 'Keep Original' },
                    { id: 'backdrop', label: 'Clean Backdrop' },
                    { id: 'auto', label: 'Auto Cutout' },
                  ] as { id: BgMode; label: string }[]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setBgMode(m.id);
                      if (m.id === 'original') {
                        setCleanedUrl(null);
                        setProgressText('');
                      }
                    }}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium cursor-pointer ${
                      bgMode === m.id
                        ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                        : 'border border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {bgMode !== 'original' && (
                <div className="flex flex-wrap items-center gap-4">
                  {bgMode === 'backdrop' && (
                    <div className="flex-1 min-w-[160px]">
                      <label htmlFor="logo-tol" className="flex justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
                        <span>Tolerance</span>
                        <span className="font-mono">{tolerance}</span>
                      </label>
                      <input
                        id="logo-tol"
                        type="range"
                        min={8}
                        max={80}
                        value={tolerance}
                        onChange={(e) => setTolerance(Number(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={isCleaning}
                    onClick={() => handleCleanBackground()}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFF] text-white text-xs font-semibold hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {isCleaning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isCleaning ? 'Cleaning...' : 'Apply Cleanup'}</span>
                  </button>
                </div>
              )}

              {progressText && (
                <p className="text-xs text-[#3F6212] dark:text-[#C6F135]">{progressText}</p>
              )}
            </div>

            {/* Step 2: Shape Crop & Framing */}
            <div className="space-y-3 pt-4 border-t border-black/8 dark:border-white/8">
              <span className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                2. Shape & Framing
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                    Crop Shape
                  </span>
                  <div className="inline-flex rounded-xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-1 border border-black/8 dark:border-white/8">
                    <button
                      type="button"
                      onClick={() => setShape('circle')}
                      className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                        shape === 'circle'
                          ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      Circle
                    </button>
                    <button
                      type="button"
                      onClick={() => setShape('square')}
                      className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                        shape === 'square'
                          ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      Square
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="logo-zoom" className="flex justify-between text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                    <span>Zoom</span>
                    <span className="font-mono">{zoom}%</span>
                  </label>
                  <input
                    id="logo-zoom"
                    type="range"
                    min={70}
                    max={180}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full"
                  />
                </div>

                <div>
                  <label htmlFor="logo-badge-bg" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Badge Fill
                  </label>
                  <select
                    id="logo-badge-bg"
                    value={badgeBg}
                    onChange={(e) => setBadgeBg(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-xs text-[#111827] dark:text-[#F8FAFC]"
                  >
                    <option value="transparent">Transparent</option>
                    <option value="#0B0F19">Midnight Dark</option>
                    <option value="#FFFFFF">White</option>
                    <option value="#C6F135">Electric Lime</option>
                    <option value="#7C5CFF">Violet</option>
                  </select>
                </div>
              </div>

              {shape === 'square' && (
                <div>
                  <label htmlFor="logo-radius" className="flex justify-between text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                    <span>Square Corner Radius</span>
                    <span className="font-mono">{cornerRadius}%</span>
                  </label>
                  <input
                    id="logo-radius"
                    type="range"
                    min={0}
                    max={35}
                    value={cornerRadius}
                    onChange={(e) => setCornerRadius(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
              )}
            </div>

            {/* Step 3: Text */}
            <div className="space-y-3 pt-4 border-t border-black/8 dark:border-white/8">
              <span className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                3. Logo Text
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="logo-text-input" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Brand Name
                  </label>
                  <input
                    id="logo-text-input"
                    type="text"
                    maxLength={28}
                    value={logoText}
                    onChange={(e) => setLogoText(e.target.value)}
                    placeholder="Your Brand"
                    className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 text-sm text-[#111827] dark:text-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label htmlFor="logo-text-pos" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                    Text Placement
                  </label>
                  <select
                    id="logo-text-pos"
                    value={textPos}
                    onChange={(e) => setTextPos(e.target.value as TextPosition)}
                    className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
                  >
                    <option value="under">Under Picture</option>
                    <option value="over">Over Picture</option>
                    <option value="none">No text</option>
                  </select>
                </div>
              </div>

              {textPos !== 'none' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="logo-font" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Font Style
                    </label>
                    <select
                      id="logo-font"
                      value={fontChoice}
                      onChange={(e) => setFontChoice(e.target.value as typeof fontChoice)}
                      className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-xs text-[#111827] dark:text-[#F8FAFC]"
                    >
                      <option value="display">Plus Jakarta Sans</option>
                      <option value="sans">Inter</option>
                      <option value="mono">JetBrains Mono</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="logo-text-size" className="flex justify-between text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                      <span>Text Size</span>
                      <span className="font-mono">{textSize}px</span>
                    </label>
                    <input
                      id="logo-text-size"
                      type="range"
                      min={28}
                      max={110}
                      value={textSize}
                      onChange={(e) => setTextSize(Number(e.target.value))}
                      className="w-full mt-2"
                    />
                  </div>

                  <div>
                    <label htmlFor="logo-text-color" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Text Colour
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="logo-text-color"
                        type="color"
                        value={textColor}
                        onChange={(e) => setTextColor(e.target.value)}
                        className="h-11 w-12 rounded-xl border border-black/10 dark:border-white/10 bg-transparent cursor-pointer"
                      />
                      <span className="font-mono text-xs text-[#111827] dark:text-[#F8FAFC]">
                        {textColor.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

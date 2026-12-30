import React, { useState } from 'react';
import { Download, Loader2, Eraser } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { removeBackgroundAuto, removeBackgroundCleanBackdrop } from '../../utils/bgRemoval';
import {
  downloadBlob,
  formatBytes,
  readFileAsDataURL,
  stripExtension,
} from '../../utils/fileHelpers';

type RemovalMethod = 'auto' | 'backdrop';

const CHECKERBOARD_STYLE: React.CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,0.22) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,0.22) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,0.22) 75%)',
  backgroundSize: '20px 20px',
  backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
};

export const BackgroundRemoverTool: React.FC = () => {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [method, setMethod] = useState<RemovalMethod>('auto');
  const [tolerance, setTolerance] = useState(32);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setResultBlob(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
    setProgressPct(0);
    setProgressText('');
    try {
      const dataUrl = await readFileAsDataURL(file);
      setSourceFile(file);
      setSourceUrl(dataUrl);
    } catch {
      setError(`Couldn't open "${file.name}" as an image.`);
    }
  };

  const handleRemove = async () => {
    if (!sourceFile || !sourceUrl) return;
    setError(null);
    setResultBlob(null);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResultUrl(null);
    setIsProcessing(true);
    setProgressPct(5);
    setProgressText('Starting background removal...');

    try {
      const outBlob =
        method === 'auto'
          ? await removeBackgroundAuto(sourceFile, (pct, msg) => {
              setProgressPct(pct);
              setProgressText(msg);
            })
          : await removeBackgroundCleanBackdrop(sourceFile, tolerance, (pct, msg) => {
              setProgressPct(pct);
              setProgressText(msg);
            });

      const url = URL.createObjectURL(outBlob);
      setResultBlob(outBlob);
      setResultUrl(url);
    } catch (err) {
      setProgressPct(0);
      setProgressText('');
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't load the background removal model. Check your connection and try again."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 text-sm text-[var(--text-secondary)]"><strong className="text-[var(--text-primary)]">First use downloads an AI model.</strong> Before processing starts, your browser downloads a large model file (tens of megabytes; about 40-90 MB depending on device and browser), so internet is required and mobile data charges may apply. The model is then cached in your browser for later use where possible; clearing site data or cache means it will download again. Your image is processed on your device after the model loads.</div>
      <FileDropZone
        accept="image/*"
        multiple={false}
        maxSizeMB={30}
        title="Drop a photo to remove its background"
        subtitle="Cuts out the background and saves a PNG with a clear backdrop."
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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-1 border border-black/8 dark:border-white/8">
              <button
                type="button"
                onClick={() => setMethod('auto')}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  method === 'auto'
                    ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                Auto Cutout
              </button>
              <button
                type="button"
                onClick={() => setMethod('backdrop')}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  method === 'backdrop'
                    ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                Backdrop Colour Cutout
              </button>
            </div>

            {method === 'backdrop' && (
              <div className="w-full sm:w-64">
                <label
                  htmlFor="bg-tolerance"
                  className="flex justify-between text-xs font-medium text-[#111827] dark:text-[#F8FAFC] mb-1"
                >
                  <span>Colour Tolerance</span>
                  <span className="font-mono text-[#3F6212] dark:text-[#C6F135]">{tolerance}</span>
                </label>
                <input
                  id="bg-tolerance"
                  type="range"
                  min={8}
                  max={85}
                  value={tolerance}
                  onChange={(e) => setTolerance(Number(e.target.value))}
                  className="w-full"
                />
              </div>
            )}
          </div>

          {(isProcessing || progressPct > 0) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#64748B] dark:text-[#94A3B8]">{progressText}</span>
                <span className="font-mono font-semibold text-[#3F6212] dark:text-[#C6F135]">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#C6F135] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Before / After Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Original ({formatBytes(sourceFile.size)})
              </span>
              <div className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3 flex items-center justify-center min-h-[240px]">
                <img
                  src={sourceUrl}
                  alt="Original photo"
                  className="max-h-64 object-contain rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Transparent PNG {resultBlob ? `(${formatBytes(resultBlob.size)})` : ''}
              </span>
              <div
                className="rounded-2xl border border-black/8 dark:border-white/8 p-3 flex items-center justify-center min-h-[240px]"
                style={CHECKERBOARD_STYLE}
              >
                {resultUrl ? (
                  <img
                    src={resultUrl}
                    alt="Background removed preview"
                    className="max-h-64 object-contain rounded-xl"
                  />
                ) : (
                  <p className="text-xs text-center text-[#64748B] dark:text-[#94A3B8] px-4 py-2 rounded-xl bg-white/80 dark:bg-[#0B0F19]/80">
                    Click &quot;Remove Background&quot; to cut out the subject.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isProcessing}
              onClick={handleRemove}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-60 transition cursor-pointer"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Working...</span>
                </>
              ) : (
                <>
                  <Eraser className="w-4 h-4" />
                  <span>Remove Background</span>
                </>
              )}
            </button>

            {resultBlob && (
              <button
                type="button"
                onClick={() =>
                  downloadBlob(resultBlob, `${stripExtension(sourceFile.name)}-no-bg.png`)
                }
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#7C5CFF] text-white font-semibold text-sm hover:brightness-110 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Transparent PNG</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

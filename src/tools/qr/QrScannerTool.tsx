import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CameraOff, Check, Copy, ExternalLink } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { loadImageElement, readFileAsDataURL } from '../../utils/fileHelpers';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

export const QrScannerTool: React.FC = () => {
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [previewImg, setPreviewImg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const detectorRef = useRef<BarcodeDetectorLike | null>(null);
  const isScanningRef = useRef(false);

  const stopCamera = useCallback(() => {
    isScanningRef.current = false;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const decodeCanvas = (canvas: HTMLCanvasElement): string | null => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });
    return code && code.data ? code.data : null;
  };

  useEffect(() => {
    if (!cameraActive || !streamRef.current) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    isScanningRef.current = true;
    video.srcObject = streamRef.current;
    video.play().catch(() => {});

    // Use native BarcodeDetector if available for fast hardware-backed decoding
    if ('BarcodeDetector' in window && !detectorRef.current) {
      try {
        const BD = (window as unknown as { BarcodeDetector: new (opts: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
        detectorRef.current = new BD({ formats: ['qr_code'] });
      } catch {
        detectorRef.current = null;
      }
    }

    let lastDetectAt = 0;

    const loop = async (now: number) => {
      if (cancelled || !isScanningRef.current) return;

      const v = videoRef.current;
      const canvas = canvasRef.current;

      if (v && canvas && v.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && v.videoWidth > 0 && now - lastDetectAt > 90) {
        lastDetectAt = now;
        try {
          if (detectorRef.current) {
            const found = await detectorRef.current.detect(v);
            const match = found.find((b) => b.rawValue);
            if (match?.rawValue) {
              setScanResult(match.rawValue);
              stopCamera();
              return;
            }
          }
        } catch {
          // Fallback to jsQR
        }

        const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
        const w = Math.max(1, Math.round(v.videoWidth * scale));
        const h = Math.max(1, Math.round(v.videoHeight * scale));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(v, 0, 0, w, h);
          const decoded = decodeCanvas(canvas);
          if (decoded) {
            setScanResult(decoded);
            stopCamera();
            return;
          }
        }
      }

      if (!cancelled && isScanningRef.current) {
        rafRef.current = requestAnimationFrame(loop);
      }
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      isScanningRef.current = false;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraActive, stopCamera]);

  const startCamera = async () => {
    setError(null);
    setScanResult(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("Your browser doesn't support camera scanning here. Upload an image instead.");
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setError(
        "Camera isn't available here. You can still upload a QR image below."
      );
      stopCamera();
    }
  };

  const handleImageUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    stopCamera();
    setError(null);
    setScanResult(null);

    try {
      const dataUrl = await readFileAsDataURL(file);
      setPreviewImg(dataUrl);
      const img = await loadImageElement(dataUrl);

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.drawImage(img, 0, 0);

      let decoded = decodeCanvas(canvas);
      // Retry scaled down if very large image
      if (!decoded && Math.max(img.naturalWidth, img.naturalHeight) > 1000) {
        const s = 800 / Math.max(img.naturalWidth, img.naturalHeight);
        canvas.width = Math.round(img.naturalWidth * s);
        canvas.height = Math.round(img.naturalHeight * s);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        decoded = decodeCanvas(canvas);
      }

      if (decoded) {
        setScanResult(decoded);
      } else {
        setError("Couldn't find a QR code in that image. Try a clearer or closer picture.");
      }
    } catch {
      setError(`Couldn't open "${file.name}" as an image.`);
    }
  };

  const isUrl = scanResult ? /^https?:\/\/\S+$/i.test(scanResult.trim()) : false;

  const handleCopy = async () => {
    if (!scanResult) return;
    await navigator.clipboard.writeText(scanResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Camera Scanner Card */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
              Camera Scanner
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Point your camera at a QR code to scan it.
            </p>
          </div>
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Start Camera</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-red-500 text-white font-semibold text-sm hover:brightness-95 transition cursor-pointer"
            >
              <CameraOff className="w-4 h-4" />
              <span>Stop Camera</span>
            </button>
          )}
        </div>

        {cameraActive && (
          <div className="relative overflow-hidden rounded-2xl border border-[#C6F135]/40 bg-black">
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className="w-full max-h-80 object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}
      </div>

      {/* Image Upload Fallback / Primary File Mode */}
      <FileDropZone
        accept="image/*"
        multiple={false}
        maxSizeMB={25}
        title="Or upload an image with a QR code"
        subtitle="Works with screenshots, photos, and saved QR images."
        validateFile={(f) =>
          f.type.startsWith('image/') ? null : `"${f.name}" is not a valid image file.`
        }
        onFilesSelected={handleImageUpload}
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {scanResult && (
        <div
          role="status"
          className="rounded-[24px] border border-[#C6F135]/50 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#3F6212] dark:text-[#C6F135]">
                QR Code Result
              </span>
              <p className="mt-1.5 font-mono text-sm sm:text-base text-[#111827] dark:text-[#F8FAFC] break-all">
                {scanResult}
              </p>
            </div>
            {previewImg && (
              <img
                src={previewImg}
                alt="Scanned QR image"
                className="h-16 w-16 rounded-xl object-contain bg-white border border-black/10 shrink-0"
              />
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Result'}</span>
            </button>

            {isUrl && (
              <a
                href={scanResult.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#7C5CFF] text-white font-semibold text-sm hover:brightness-110 transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open Link</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

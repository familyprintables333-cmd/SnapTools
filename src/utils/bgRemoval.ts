import { removeBackground } from '@imgly/background-removal';

async function refineMaskAlpha(
  pngBlob: Blob,
  lowCutoff: number,
  highCutoff: number
): Promise<Blob> {
  const bitmap = await createImageBitmap(pngBlob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return pngBlob;

    ctx.drawImage(bitmap, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;

    let foregroundCount = 0;
    const band = Math.max(1, highCutoff - lowCutoff);

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a <= lowCutoff) {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
      } else if (a >= highCutoff) {
        data[i + 3] = 255;
        foregroundCount++;
      } else {
        const nextAlpha = Math.round(((a - lowCutoff) / band) * 255);
        data[i + 3] = nextAlpha;
        if (nextAlpha >= 128) foregroundCount++;
      }
    }

    if (foregroundCount === 0) {
      throw new Error(
        "Couldn't find a clear subject in this photo. Try a picture where the main object stands out more."
      );
    }

    ctx.putImageData(imgData, 0, 0);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("Couldn't save the transparent PNG."))),
        'image/png'
      );
    });
  } finally {
    bitmap.close();
  }
}

/**
 * Runs on-device AI background removal using @imgly/background-removal (WASM/ONNX).
 * Keeps the main subject solid and opaque and removes the background cleanly.
 * Throws a clear error if the segmentation model cannot be loaded or run.
 */
export async function removeBackgroundAuto(
  imageSource: Blob | string,
  onProgress?: (pct: number, message: string) => void
): Promise<Blob> {
  onProgress?.(5, 'Starting background removal...');

  let rawBlob: Blob;
  try {
    rawBlob = await removeBackground(imageSource, {
      progress: (key: string, current: number, total: number) => {
        if (total > 0) {
          const ratio = Math.min(1, Math.max(0, current / total));
          const pct = key.includes('fetch')
            ? Math.round(10 + ratio * 55)
            : Math.round(65 + ratio * 30);
          const label = key.includes('fetch')
            ? 'Downloading model files (saved offline after first use)...'
            : 'Removing background...';
          onProgress?.(pct, label);
        }
      },
      output: {
        format: 'image/png',
        quality: 1,
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Couldn't load the background removal model. Check your internet connection so the model files can download, then try again. (${detail})`
    );
  }

  onProgress?.(97, 'Cleaning up edges...');
  const refined = await refineMaskAlpha(rawBlob, 12, 230);
  onProgress?.(100, 'Done.');
  return refined;
}

/**
 * Crisp-edge on-device segmentation for clean logos and solid cutouts.
 * Uses the same real segmentation model as Auto AI Cutout (never colour-averaging fallback)
 * and tightens semi-transparent edge halos according to tolerance so the subject stays solid.
 */
export async function removeBackgroundCleanBackdrop(
  imageSource: Blob | string,
  tolerance = 32,
  onProgress?: (pct: number, message: string) => void
): Promise<Blob> {
  onProgress?.(5, 'Starting background removal...');

  let rawBlob: Blob;
  try {
    rawBlob = await removeBackground(imageSource, {
      progress: (key: string, current: number, total: number) => {
        if (total > 0) {
          const ratio = Math.min(1, Math.max(0, current / total));
          const pct = key.includes('fetch')
            ? Math.round(10 + ratio * 55)
            : Math.round(65 + ratio * 30);
          const label = key.includes('fetch')
            ? 'Downloading model files (saved offline after first use)...'
            : 'Cleaning background...';
          onProgress?.(pct, label);
        }
      },
      output: {
        format: 'image/png',
        quality: 1,
      },
    });
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Couldn't load the background removal model. Check your internet connection so the model files can download, then try again. (${detail})`
    );
  }

  onProgress?.(97, 'Tidying up the edges...');
  // Higher tolerance keeps slightly more edge transition; lower tolerance trims edge halos tighter.
  const clampedTol = Math.max(8, Math.min(85, tolerance));
  const highCutoff = Math.max(95, Math.min(220, Math.round(215 - clampedTol * 1.3)));
  const lowCutoff = Math.max(16, highCutoff - 32);
  const refined = await refineMaskAlpha(rawBlob, lowCutoff, highCutoff);
  onProgress?.(100, 'Done.');
  return refined;
}

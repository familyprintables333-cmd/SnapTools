import { PDFDocument } from 'pdf-lib';

export interface RenderedPagePreview {
  pageNumber: number;
  previewUrl: string;
}

/**
 * Packages an array of HTMLCanvasElement pages into a downloadable PDF Blob
 * using each page's exact target PDF point dimensions.
 */
export async function canvasesToPdfBlob(
  canvases: HTMLCanvasElement[],
  pageSizesPts: { width: number; height: number }[],
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < canvases.length; i++) {
    const canvas = canvases[i];
    const size = pageSizesPts[i] || { width: 595.28, height: 841.89 };
    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1];
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const embedded = await pdfDoc.embedPng(bytes);

    const page = pdfDoc.addPage([size.width, size.height]);
    page.drawImage(embedded, {
      x: 0,
      y: 0,
      width: size.width,
      height: size.height,
    });

    onProgress?.(Math.round(((i + 1) / canvases.length) * 100));
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
}

export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.replace(/\r/g, '');
  if (!clean) return [''];

  const paragraphs = clean.split('\n');
  const allLines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter((w) => w.length > 0);
    if (words.length === 0) {
      allLines.push('');
      continue;
    }

    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          allLines.push(current);
          current = '';
        }
        // Break single overlong token if needed
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              allLines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) allLines.push(current);
  }

  return allLines;
}

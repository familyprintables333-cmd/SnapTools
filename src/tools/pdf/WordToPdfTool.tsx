import React, { useState } from 'react';
import mammoth from 'mammoth';
import { PageSizes } from 'pdf-lib';
import { Download, FileText, Loader2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import {
  downloadBlob,
  formatBytes,
  loadImageElement,
  readFileAsArrayBuffer,
  stripExtension,
} from '../../utils/fileHelpers';
import {
  canvasesToPdfBlob,
  RenderedPagePreview,
  wrapTextLines,
} from '../../utils/officePdfRenderer';

type PageSizeChoice = 'a4' | 'letter';

export const WordToPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [pageSize, setPageSize] = useState<PageSizeChoice>('a4');
  const [isConverting, setIsConverting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [previews, setPreviews] = useState<RenderedPagePreview[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = (files: File[]) => {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setPdfBlob(null);
    setPreviews([]);
    setProgressPct(0);
    setProgressText('');
    setFile(picked);
  };

  const handleConvert = async () => {
    if (!file) return;
    setError(null);
    setPdfBlob(null);
    setPreviews([]);
    setIsConverting(true);
    setProgressPct(10);
    setProgressText('Reading document...');

    try {
      const buffer = await readFileAsArrayBuffer(file);
      const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer });

      if (!html || !html.trim()) {
        throw new Error('This Word document looks empty.');
      }

      setProgressPct(35);
      setProgressText('Setting up pages...');

      const doc = new DOMParser().parseFromString(html, 'text/html');
      const [ptW, ptH] = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
      const scale = 2; // 2x crisp DPI
      const canvasW = Math.round(ptW * scale);
      const canvasH = Math.round(ptH * scale);
      const marginX = 56 * scale;
      const marginTop = 56 * scale;
      const marginBottom = 56 * scale;
      const contentW = canvasW - marginX * 2;

      const pages: HTMLCanvasElement[] = [];
      let ctx!: CanvasRenderingContext2D;
      let cursorY = marginTop;

      const startPage = () => {
        const c = document.createElement('canvas');
        c.width = canvasW;
        c.height = canvasH;
        const context = c.getContext('2d');
        if (!context) throw new Error('Canvas 2D context unavailable.');
        context.fillStyle = '#FFFFFF';
        context.fillRect(0, 0, canvasW, canvasH);
        pages.push(c);
        ctx = context;
        cursorY = marginTop;
      };

      const ensureSpace = (neededH: number) => {
        if (cursorY + neededH > canvasH - marginBottom) {
          startPage();
        }
      };

      startPage();

      const drawTextBlock = (
        text: string,
        opts: {
          fontSize: number;
          bold?: boolean;
          italic?: boolean;
          mono?: boolean;
          color?: string;
          indent?: number;
          spaceBefore?: number;
          spaceAfter?: number;
          lineHeight?: number;
          leftBar?: boolean;
        }
      ) => {
        const cleanText = text.replace(/\s+/g, ' ').trim();
        if (!cleanText) return;

        const fs = opts.fontSize * scale;
        const lh = fs * (opts.lineHeight ?? 1.48);
        const indent = (opts.indent ?? 0) * scale;
        const before = (opts.spaceBefore ?? 0) * scale;
        const after = (opts.spaceAfter ?? 8) * scale;

        cursorY += before;
        ctx.font = `${opts.italic ? 'italic ' : ''}${opts.bold ? '700 ' : '400 '}${fs}px ${
          opts.mono ? '"JetBrains Mono", monospace' : '"Inter", system-ui, sans-serif'
        }`;

        const lines = wrapTextLines(ctx, cleanText, Math.max(80, contentW - indent));
        const startYOnPage = cursorY;

        for (let i = 0; i < lines.length; i++) {
          ensureSpace(lh);
          if (opts.leftBar) {
            ctx.fillStyle = '#CBD5E1';
            ctx.fillRect(marginX + indent - 10 * scale, cursorY, 3 * scale, lh * 0.85);
          }
          ctx.fillStyle = opts.color ?? '#111827';
          ctx.textBaseline = 'top';
          ctx.fillText(lines[i], marginX + indent, cursorY);
          cursorY += lh;
        }

        if (startYOnPage === cursorY) {
          cursorY += lh;
        }
        cursorY += after;
      };

      const renderNode = async (node: Node, listDepth = 0): Promise<void> => {
        if (node.nodeType === Node.TEXT_NODE) {
          const txt = node.textContent || '';
          if (txt.trim()) {
            drawTextBlock(txt, { fontSize: 11, spaceAfter: 6 });
          }
          return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;
        const el = node as HTMLElement;
        const tag = el.tagName.toLowerCase();

        if (tag === 'h1') {
          drawTextBlock(el.textContent || '', {
            fontSize: 20,
            bold: true,
            spaceBefore: 8,
            spaceAfter: 10,
            lineHeight: 1.3,
          });
          return;
        }
        if (tag === 'h2') {
          drawTextBlock(el.textContent || '', {
            fontSize: 16,
            bold: true,
            spaceBefore: 8,
            spaceAfter: 8,
            lineHeight: 1.35,
          });
          return;
        }
        if (tag === 'h3' || tag === 'h4' || tag === 'h5' || tag === 'h6') {
          drawTextBlock(el.textContent || '', {
            fontSize: 13,
            bold: true,
            color: '#1E293B',
            spaceBefore: 6,
            spaceAfter: 6,
            lineHeight: 1.38,
          });
          return;
        }
        if (tag === 'blockquote') {
          drawTextBlock(el.textContent || '', {
            fontSize: 11,
            italic: true,
            color: '#475569',
            indent: 18,
            leftBar: true,
            spaceAfter: 8,
          });
          return;
        }
        if (tag === 'pre') {
          drawTextBlock(el.textContent || '', {
            fontSize: 9.5,
            mono: true,
            color: '#0F172A',
            indent: 10,
            spaceAfter: 8,
          });
          return;
        }
        if (tag === 'ul' || tag === 'ol') {
          const items = Array.from(el.children).filter(
            (c) => c.tagName.toLowerCase() === 'li'
          );
          for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const bullet = tag === 'ol' ? `${i + 1}. ` : '• ';
            // Render text directly inside li (excluding nested ul/ol)
            const directClone = item.cloneNode(true) as HTMLElement;
            directClone.querySelectorAll('ul, ol').forEach((n) => n.remove());
            const text = directClone.textContent || '';
            if (text.trim()) {
              drawTextBlock(`${bullet}${text}`, {
                fontSize: 11,
                indent: 14 + listDepth * 14,
                spaceAfter: 4,
              });
            }
            const nestedLists = Array.from(item.children).filter((c) => {
              const t = c.tagName.toLowerCase();
              return t === 'ul' || t === 'ol';
            });
            for (const nested of nestedLists) {
              await renderNode(nested, listDepth + 1);
            }
          }
          cursorY += 4 * scale;
          return;
        }
        if (tag === 'table') {
          const rows = Array.from(el.querySelectorAll('tr'));
          if (rows.length === 0) return;
          const colCount = Math.max(
            1,
            ...rows.map((r) => r.querySelectorAll('th, td').length)
          );
          const colW = contentW / colCount;
          const cellPad = 6 * scale;
          const fontSize = 9.5 * scale;
          const lineH = fontSize * 1.35;

          for (let rIdx = 0; rIdx < rows.length; rIdx++) {
            const cells = Array.from(rows[rIdx].querySelectorAll('th, td'));
            const isHeader =
              rIdx === 0 && cells.some((c) => c.tagName.toLowerCase() === 'th');

            ctx.font = `${isHeader ? '700 ' : '400 '}${fontSize}px "Inter", system-ui, sans-serif`;
            const wrappedCells = cells.map((cell) =>
              wrapTextLines(ctx, (cell.textContent || '').trim(), Math.max(20, colW - cellPad * 2))
            );
            const maxLines = Math.max(1, ...wrappedCells.map((l) => l.length));
            const rowH = maxLines * lineH + cellPad * 2;

            ensureSpace(rowH);

            for (let cIdx = 0; cIdx < colCount; cIdx++) {
              const x = marginX + cIdx * colW;
              if (isHeader) {
                ctx.fillStyle = '#F1F5F9';
                ctx.fillRect(x, cursorY, colW, rowH);
              }
              ctx.strokeStyle = '#CBD5E1';
              ctx.lineWidth = 1 * scale;
              ctx.strokeRect(x, cursorY, colW, rowH);

              const lines = wrappedCells[cIdx] || [''];
              ctx.fillStyle = '#111827';
              ctx.textBaseline = 'top';
              lines.forEach((line, lIdx) => {
                ctx.fillText(line, x + cellPad, cursorY + cellPad + lIdx * lineH);
              });
            }
            cursorY += rowH;
          }
          cursorY += 10 * scale;
          return;
        }
        if (tag === 'img') {
          const src = el.getAttribute('src');
          if (src) {
            try {
              const img = await loadImageElement(src);
              const ratio = img.naturalHeight / Math.max(1, img.naturalWidth);
              const drawW = Math.min(contentW, img.naturalWidth * scale);
              const drawH = Math.min(canvasH - marginTop - marginBottom - 20, drawW * ratio);
              ensureSpace(drawH + 12 * scale);
              ctx.drawImage(img, marginX, cursorY, drawW, drawH);
              cursorY += drawH + 10 * scale;
            } catch {
              // Skip unreadable image
            }
          }
          return;
        }
        if (tag === 'p') {
          // If paragraph contains images, handle children sequentially
          const hasImg = el.querySelector('img');
          if (hasImg) {
            for (const child of Array.from(el.childNodes)) {
              await renderNode(child, listDepth);
            }
          } else {
            const hasBoldOnly =
              el.children.length === 1 &&
              ['strong', 'b'].includes(el.children[0].tagName.toLowerCase()) &&
              el.textContent === el.children[0].textContent;
            drawTextBlock(el.textContent || '', {
              fontSize: 11,
              bold: hasBoldOnly,
              spaceAfter: 8,
            });
          }
          return;
        }

        // Default container traversal
        for (const child of Array.from(el.childNodes)) {
          await renderNode(child, listDepth);
        }
      };

      for (const child of Array.from(doc.body.childNodes)) {
        await renderNode(child);
      }

      // Draw subtle page footers
      pages.forEach((pCanvas, idx) => {
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
          pCtx.font = `400 ${9 * scale}px "Inter", system-ui, sans-serif`;
          pCtx.fillStyle = '#94A3B8';
          pCtx.textAlign = 'center';
          pCtx.fillText(`Page ${idx + 1} of ${pages.length}`, canvasW / 2, canvasH - 26 * scale);
        }
      });

      setProgressPct(70);
      setProgressText('Making PDF...');

      const blob = await canvasesToPdfBlob(
        pages,
        pages.map(() => ({ width: ptW, height: ptH })),
        (pct) => setProgressPct(70 + Math.round(pct * 0.3))
      );

      setPdfBlob(blob);
      setPreviews(
        pages.slice(0, 6).map((c, idx) => ({
          pageNumber: idx + 1,
          previewUrl: c.toDataURL('image/jpeg', 0.8),
        }))
      );
      setProgressPct(100);
      setProgressText(`Done — ${pages.length} page${pages.length === 1 ? '' : 's'} ready.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't convert this file. Make sure it's a valid .docx Word document."
      );
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        multiple={false}
        maxSizeMB={50}
        title="Drop a Word (.docx) file here"
        subtitle="Turns headings, text, lists, tables, and embedded images into a PDF."
        validateFile={(f) => {
          const lower = f.name.toLowerCase();
          if (lower.endsWith('.doc')) {
            return "Older .doc files aren't supported. Save the file as .docx and try again.";
          }
          if (!lower.endsWith('.docx')) {
            return `"${f.name}" isn't a .docx Word document.`;
          }
          return null;
        }}
        onFilesSelected={handleFiles}
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {file && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7C5CFF]/15 text-[#5B21B6] dark:text-[#A78BFA]">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-[#111827] dark:text-[#F8FAFC] truncate">
                  {file.name}
                </p>
                <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {formatBytes(file.size)}
                </p>
              </div>
            </div>

            <div className="w-full sm:w-44">
              <label htmlFor="word-page-size" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                Page Size
              </label>
              <select
                id="word-page-size"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.target.value as PageSizeChoice);
                  setPdfBlob(null);
                }}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
              </select>
            </div>
          </div>

          {(isConverting || progressPct > 0) && (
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

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={isConverting}
              onClick={handleConvert}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-60 transition cursor-pointer"
            >
              {isConverting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Converting...</span>
                </>
              ) : (
                <span>Convert to PDF</span>
              )}
            </button>

            {pdfBlob && (
              <button
                type="button"
                onClick={() => downloadBlob(pdfBlob, `${stripExtension(file.name)}.pdf`)}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#7C5CFF] text-white font-semibold text-sm hover:brightness-110 transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF ({formatBytes(pdfBlob.size)})</span>
              </button>
            )}
          </div>

          {previews.length > 0 && (
            <div className="pt-4 border-t border-black/8 dark:border-white/8 space-y-2.5">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                Page Previews
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                {previews.map((p) => (
                  <div
                    key={p.pageNumber}
                    className="rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-1.5 text-center"
                  >
                    <img
                      src={p.previewUrl}
                      alt={`Page ${p.pageNumber}`}
                      className="w-full h-32 object-contain rounded-lg bg-white"
                    />
                    <span className="mt-1 block text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                      Page {p.pageNumber}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

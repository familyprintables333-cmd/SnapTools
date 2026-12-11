import React, { useState } from 'react';
import JSZip from 'jszip';
import { Download, Loader2, Presentation } from 'lucide-react';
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

const EMU_PER_PT = 12700;

function getFirstByLocalName(parent: Document | Element, localName: string): Element | null {
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName === localName) return all[i];
  }
  return null;
}

function getAllByLocalName(parent: Document | Element, localName: string): Element[] {
  const res: Element[] = [];
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName === localName) res.push(all[i]);
  }
  return res;
}

function getDirectChildByLocalName(parent: Element, localName: string): Element | null {
  for (let i = 0; i < parent.children.length; i++) {
    if (parent.children[i].localName === localName) return parent.children[i];
  }
  return null;
}

function extractColor(el: Element | null): string | null {
  if (!el) return null;
  const srgb = getFirstByLocalName(el, 'srgbClr');
  const val = srgb?.getAttribute('val');
  if (val && /^[0-9a-fA-F]{6}$/.test(val)) {
    return `#${val}`;
  }
  return null;
}

function normalizeZipPath(baseDir: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const stack = baseDir.split('/').filter(Boolean);
  for (const seg of target.split('/')) {
    if (seg === '.' || !seg) continue;
    if (seg === '..') stack.pop();
    else stack.push(seg);
  }
  return stack.join('/');
}

async function parseRels(zip: JSZip, relsPath: string): Promise<Record<string, string>> {
  const relsFile = zip.file(relsPath);
  if (!relsFile) return {};
  const xmlText = await relsFile.async('string');
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
  const map: Record<string, string> = {};
  for (const rel of getAllByLocalName(doc, 'Relationship')) {
    const id = rel.getAttribute('Id');
    const target = rel.getAttribute('Target');
    if (id && target) map[id] = target;
  }
  return map;
}

function guessMime(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return 'image/png';
}

export const PptxToPdfTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressText, setProgressText] = useState('');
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
    setProgressText('Opening presentation...');

    try {
      const buffer = await readFileAsArrayBuffer(file);
      const zip = await JSZip.loadAsync(buffer);
      const presFile = zip.file('ppt/presentation.xml');
      if (!presFile) {
        throw new Error("Couldn't read this file. Make sure it's a valid .pptx presentation.");
      }

      const presXml = new DOMParser().parseFromString(await presFile.async('string'), 'application/xml');
      const sldSz = getFirstByLocalName(presXml, 'sldSz');
      const slideCx = Number(sldSz?.getAttribute('cx')) || 12192000; // Default 16:9 (13.33in)
      const slideCy = Number(sldSz?.getAttribute('cy')) || 6858000;
      const ptW = slideCx / EMU_PER_PT;
      const ptH = slideCy / EMU_PER_PT;

      const presRels = await parseRels(zip, 'ppt/_rels/presentation.xml.rels');
      const sldIds = getAllByLocalName(presXml, 'sldId');

      let slidePaths: string[] = [];
      for (const sldId of sldIds) {
        const rId =
          sldId.getAttribute('r:id') ||
          sldId.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
        if (rId && presRels[rId]) {
          slidePaths.push(normalizeZipPath('ppt', presRels[rId]));
        }
      }

      // Fallback if sldIdLst resolution was empty
      if (slidePaths.length === 0) {
        slidePaths = Object.keys(zip.files)
          .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
          .sort((a, b) => {
            const na = parseInt(a.match(/\d+/)?.[0] || '0', 10);
            const nb = parseInt(b.match(/\d+/)?.[0] || '0', 10);
            return na - nb;
          });
      }

      if (slidePaths.length === 0) {
        throw new Error('No slides found in this file.');
      }

      const canvasW = 1600;
      const canvasH = Math.max(400, Math.round((canvasW * slideCy) / slideCx));
      const emuToPxX = canvasW / slideCx;
      const emuToPxY = canvasH / slideCy;
      const ptToPx = canvasW / ptW;

      const slideCanvases: HTMLCanvasElement[] = [];

      for (let i = 0; i < slidePaths.length; i++) {
        const sPath = slidePaths[i];
        const sFile = zip.file(sPath);
        if (!sFile) continue;

        setProgressPct(15 + Math.round(((i + 1) / slidePaths.length) * 55));
        setProgressText(`Drawing slide ${i + 1} of ${slidePaths.length}...`);

        const sXml = new DOMParser().parseFromString(await sFile.async('string'), 'application/xml');
        const relsName = sPath.replace('ppt/slides/', 'ppt/slides/_rels/') + '.rels';
        const slideRels = await parseRels(zip, relsName);

        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable.');

        // Background
        const bgEl = getFirstByLocalName(sXml, 'bg');
        const bgColor = extractColor(bgEl) || '#FFFFFF';
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvasW, canvasH);

        const spTree = getFirstByLocalName(sXml, 'spTree');
        const children = spTree ? Array.from(spTree.children) : [];

        const drawBoxFromXfrm = (xfrm: Element | null) => {
          if (!xfrm) return null;
          const off = getDirectChildByLocalName(xfrm, 'off');
          const ext = getDirectChildByLocalName(xfrm, 'ext');
          if (!off || !ext) return null;
          return {
            x: (Number(off.getAttribute('x')) || 0) * emuToPxX,
            y: (Number(off.getAttribute('y')) || 0) * emuToPxY,
            w: (Number(ext.getAttribute('cx')) || 0) * emuToPxX,
            h: (Number(ext.getAttribute('cy')) || 0) * emuToPxY,
          };
        };

        let fallbackY = 90;
        for (const item of children) {
          const local = item.localName;

          if (local === 'pic') {
            const spPr = getDirectChildByLocalName(item, 'spPr');
            const xfrm = spPr ? getDirectChildByLocalName(spPr, 'xfrm') : getFirstByLocalName(item, 'xfrm');
            const box = drawBoxFromXfrm(xfrm);
            const blip = getFirstByLocalName(item, 'blip');
            const rEmbed =
              blip?.getAttribute('r:embed') ||
              blip?.getAttributeNS(
                'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
                'embed'
              );
            if (box && rEmbed && slideRels[rEmbed]) {
              const mediaPath = normalizeZipPath('ppt/slides', slideRels[rEmbed]);
              const mediaFile = zip.file(mediaPath);
              if (mediaFile) {
                try {
                  const b64 = await mediaFile.async('base64');
                  const mime = guessMime(mediaPath);
                  const img = await loadImageElement(`data:${mime};base64,${b64}`);
                  ctx.drawImage(img, box.x, box.y, box.w, box.h);
                } catch {
                  // Skip unsupported embedded media formats (e.g., EMF/WMF)
                }
              }
            }
          } else if (local === 'sp') {
            const spPr = getDirectChildByLocalName(item, 'spPr');
            const xfrm = spPr ? getDirectChildByLocalName(spPr, 'xfrm') : null;
            const parsedBox = drawBoxFromXfrm(xfrm);

            if (parsedBox && spPr) {
              const solidFill = getDirectChildByLocalName(spPr, 'solidFill');
              const fillCol = extractColor(solidFill);
              if (fillCol) {
                ctx.fillStyle = fillCol;
                ctx.fillRect(parsedBox.x, parsedBox.y, parsedBox.w, parsedBox.h);
              }
            }

            const txBody = getDirectChildByLocalName(item, 'txBody');
            const box =
              parsedBox ||
              (txBody && (txBody.textContent || '').trim()
                ? {
                    x: 80,
                    y: fallbackY,
                    w: canvasW - 160,
                    h: Math.max(120, canvasH - fallbackY - 60),
                  }
                : null);

            if (txBody && box && box.w > 10 && box.h > 10) {
              const padX = 10;
              let ty = box.y + 8;
              const paragraphs = getAllByLocalName(txBody, 'p');

              for (const p of paragraphs) {
                const pPr = getDirectChildByLocalName(p, 'pPr');
                const align = pPr?.getAttribute('algn') || 'l';
                const buChar = pPr ? getFirstByLocalName(pPr, 'buChar')?.getAttribute('char') : null;

                const runs = getAllByLocalName(p, 'r');
                let fullText = '';
                let fontSizePt = 18;
                let isBold = false;
                let isItalic = false;
                let textColor: string | null = null;

                if (runs.length > 0) {
                  for (const r of runs) {
                    const tEl = getDirectChildByLocalName(r, 't');
                    if (tEl?.textContent) fullText += tEl.textContent;
                    const rPr = getDirectChildByLocalName(r, 'rPr');
                    if (rPr) {
                      const sz = Number(rPr.getAttribute('sz'));
                      if (sz > 0) fontSizePt = sz / 100;
                      if (rPr.getAttribute('b') === '1') isBold = true;
                      if (rPr.getAttribute('i') === '1') isItalic = true;
                      if (!textColor) textColor = extractColor(rPr);
                    }
                  }
                } else {
                  fullText = p.textContent || '';
                }

                const clean = fullText.trim();
                if (!clean) {
                  ty += fontSizePt * ptToPx * 0.7;
                  continue;
                }

                const prefix = buChar ? `${buChar} ` : '';
                const fontPx = Math.max(12, Math.min(84, fontSizePt * ptToPx));
                const lineH = fontPx * 1.28;
                ctx.font = `${isItalic ? 'italic ' : ''}${isBold ? '700 ' : '400 '}${fontPx}px "Inter", system-ui, sans-serif`;
                ctx.fillStyle = textColor || (bgColor.toLowerCase() === '#000000' ? '#FFFFFF' : '#111827');
                ctx.textBaseline = 'top';

                const wrapped = wrapTextLines(ctx, `${prefix}${clean}`, Math.max(40, box.w - padX * 2));
                for (const line of wrapped) {
                  if (ty + lineH > box.y + box.h + 12) break;
                  if (align === 'ctr') {
                    ctx.textAlign = 'center';
                    ctx.fillText(line, box.x + box.w / 2, ty);
                  } else if (align === 'r') {
                    ctx.textAlign = 'right';
                    ctx.fillText(line, box.x + box.w - padX, ty);
                  } else {
                    ctx.textAlign = 'left';
                    ctx.fillText(line, box.x + padX, ty);
                  }
                  ty += lineH;
                }
                ctx.textAlign = 'left';
                ty += lineH * 0.25;
              }
              if (!parsedBox) {
                fallbackY = Math.min(canvasH - 120, ty + 20);
              }
            }
          } else if (local === 'graphicFrame') {
            const xfrm = getFirstByLocalName(item, 'xfrm');
            const box = drawBoxFromXfrm(xfrm);
            const tbl = getFirstByLocalName(item, 'tbl');
            if (box && tbl) {
              const rows = getAllByLocalName(tbl, 'tr');
              if (rows.length > 0) {
                const rowH = box.h / rows.length;
                let ry = box.y;
                for (let rIdx = 0; rIdx < rows.length; rIdx++) {
                  const cells = getAllByLocalName(rows[rIdx], 'tc');
                  const colW = box.w / Math.max(1, cells.length);
                  for (let cIdx = 0; cIdx < cells.length; cIdx++) {
                    const cx = box.x + cIdx * colW;
                    ctx.fillStyle = rIdx === 0 ? '#E2E8F0' : '#FFFFFF';
                    ctx.fillRect(cx, ry, colW, rowH);
                    ctx.strokeStyle = '#94A3B8';
                    ctx.lineWidth = 1.5;
                    ctx.strokeRect(cx, ry, colW, rowH);
                    const cellText = (cells[cIdx].textContent || '').trim();
                    ctx.font = `${rIdx === 0 ? '700 ' : '400 '}16px "Inter", system-ui, sans-serif`;
                    ctx.fillStyle = '#111827';
                    ctx.textBaseline = 'top';
                    const lines = wrapTextLines(ctx, cellText, Math.max(20, colW - 12));
                    lines.slice(0, 3).forEach((l, li) => {
                      ctx.fillText(l, cx + 6, ry + 6 + li * 20);
                    });
                  }
                  ry += rowH;
                }
              }
            }
          }
        }

        // Slide number badge in bottom-right corner
        ctx.font = '500 14px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#94A3B8';
        ctx.textAlign = 'right';
        ctx.fillText(`${i + 1}`, canvasW - 24, canvasH - 28);
        ctx.textAlign = 'left';

        slideCanvases.push(canvas);
      }

      setProgressText('Making PDF...');
      const blob = await canvasesToPdfBlob(
        slideCanvases,
        slideCanvases.map(() => ({ width: ptW, height: ptH })),
        (pct) => setProgressPct(70 + Math.round(pct * 0.3))
      );

      setPdfBlob(blob);
      setPreviews(
        slideCanvases.slice(0, 6).map((c, idx) => ({
          pageNumber: idx + 1,
          previewUrl: c.toDataURL('image/jpeg', 0.8),
        }))
      );
      setProgressPct(100);
      setProgressText(
        `Done — ${slideCanvases.length} slide${slideCanvases.length === 1 ? '' : 's'} saved to PDF.`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Couldn't convert this presentation. Make sure it's a valid .pptx file."
      );
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        multiple={false}
        maxSizeMB={80}
        title="Drop a PowerPoint (.pptx) file here"
        subtitle="Saves slide text, tables, and pictures as PDF pages. Animations aren't included."
        validateFile={(f) => {
          const lower = f.name.toLowerCase();
          if (lower.endsWith('.ppt')) {
            return "Older .ppt files aren't supported. Save the file as .pptx and try again.";
          }
          if (!lower.endsWith('.pptx')) {
            return `"${f.name}" isn't a .pptx presentation file.`;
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
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]">
              <Presentation className="w-5 h-5" />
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
                Slide Previews
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {previews.map((p) => (
                  <div
                    key={p.pageNumber}
                    className="rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-1.5 text-center"
                  >
                    <img
                      src={p.previewUrl}
                      alt={`Slide ${p.pageNumber}`}
                      className="w-full h-36 object-contain rounded-lg bg-white"
                    />
                    <span className="mt-1 block text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                      Slide {p.pageNumber}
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

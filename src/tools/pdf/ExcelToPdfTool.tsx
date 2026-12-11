import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { PageSizes } from 'pdf-lib';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import {
  downloadBlob,
  formatBytes,
  readFileAsArrayBuffer,
  stripExtension,
} from '../../utils/fileHelpers';
import {
  canvasesToPdfBlob,
  RenderedPagePreview,
  wrapTextLines,
} from '../../utils/officePdfRenderer';

interface LoadedWorkbook {
  file: File;
  workbook: XLSX.WorkBook;
  sheetNames: string[];
}

export const ExcelToPdfTool: React.FC = () => {
  const [loaded, setLoaded] = useState<LoadedWorkbook | null>(null);
  const [selectedSheets, setSelectedSheets] = useState<string[]>([]);
  const [orientation, setOrientation] = useState<'auto' | 'landscape' | 'portrait'>('auto');
  const [pageSize, setPageSize] = useState<'a4' | 'letter'>('a4');
  const [isConverting, setIsConverting] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [previews, setPreviews] = useState<RenderedPagePreview[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError(null);
    setPdfBlob(null);
    setPreviews([]);
    setProgressPct(0);
    setProgressText('');

    try {
      const buffer = await readFileAsArrayBuffer(file);
      const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
      if (!wb.SheetNames || wb.SheetNames.length === 0) {
        throw new Error('This spreadsheet has no sheets.');
      }
      setLoaded({ file, workbook: wb, sheetNames: wb.SheetNames });
      setSelectedSheets(wb.SheetNames);
    } catch (err) {
      setLoaded(null);
      setError(
        err instanceof Error
          ? err.message
          : `Couldn't open "${file.name}". Make sure it's a valid .xlsx, .xls, or .csv file.`
      );
    }
  };

  const toggleSheet = (name: string) => {
    setPdfBlob(null);
    setSelectedSheets((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  };

  const handleConvert = async () => {
    if (!loaded || selectedSheets.length === 0) {
      setError('Pick at least one sheet first.');
      return;
    }

    setError(null);
    setPdfBlob(null);
    setPreviews([]);
    setIsConverting(true);
    setProgressPct(10);
    setProgressText('Reading spreadsheet...');

    try {
      const basePts = pageSize === 'a4' ? PageSizes.A4 : PageSizes.Letter;
      const scale = 2;
      const pages: HTMLCanvasElement[] = [];
      const pageSizesPts: { width: number; height: number }[] = [];

      for (let sIdx = 0; sIdx < selectedSheets.length; sIdx++) {
        const sheetName = selectedSheets[sIdx];
        const ws = loaded.workbook.Sheets[sheetName];
        const rawRows = XLSX.utils.sheet_to_json<unknown[]>(ws, {
          header: 1,
          defval: '',
          blankrows: false,
        });

        // Normalize rows to strings and determine active column count
        const rows: string[][] = rawRows.map((r) =>
          (Array.isArray(r) ? r : []).map((cell) =>
            cell === null || cell === undefined ? '' : String(cell)
          )
        );

        let maxCols = 0;
        rows.forEach((r) => {
          for (let c = r.length - 1; c >= 0; c--) {
            if (r[c].trim() !== '') {
              maxCols = Math.max(maxCols, c + 1);
              break;
            }
          }
        });
        maxCols = Math.max(1, maxCols);

        const isLandscape =
          orientation === 'landscape' || (orientation === 'auto' && maxCols > 5);
        const ptW = isLandscape ? basePts[1] : basePts[0];
        const ptH = isLandscape ? basePts[0] : basePts[1];
        const canvasW = Math.round(ptW * scale);
        const canvasH = Math.round(ptH * scale);
        const marginX = 36 * scale;
        const marginTop = 40 * scale;
        const marginBottom = 38 * scale;
        const availW = canvasW - marginX * 2;

        const fontSize = Math.max(7.5, Math.min(9.5, 9.5 - Math.max(0, maxCols - 6) * 0.35)) * scale;
        const lineH = fontSize * 1.35;
        const cellPadX = 5 * scale;
        const cellPadY = 4 * scale;

        // Compute proportional column widths from sample content
        const measureCanvas = document.createElement('canvas');
        const mCtx = measureCanvas.getContext('2d')!;
        mCtx.font = `700 ${fontSize}px "Inter", system-ui, sans-serif`;

        const colNaturalWidths = Array.from({ length: maxCols }, (_, colIdx) => {
          let maxW = 48 * scale;
          const sampleLimit = Math.min(rows.length, 40);
          for (let r = 0; r < sampleLimit; r++) {
            const val = rows[r]?.[colIdx] || '';
            const w = mCtx.measureText(val.slice(0, 40)).width + cellPadX * 2.5;
            if (w > maxW) maxW = w;
          }
          return Math.min(maxW, availW * 0.45);
        });

        const totalNatural = colNaturalWidths.reduce((a, b) => a + b, 0);
        const colWidths = colNaturalWidths.map((w) => (w / totalNatural) * availW);

        let ctx!: CanvasRenderingContext2D;
        let cursorY = marginTop;

        const beginSheetPage = (isContinuation: boolean) => {
          const canvas = document.createElement('canvas');
          canvas.width = canvasW;
          canvas.height = canvasH;
          const c = canvas.getContext('2d');
          if (!c) throw new Error('Canvas unavailable.');
          c.fillStyle = '#FFFFFF';
          c.fillRect(0, 0, canvasW, canvasH);

          // Sheet Banner
          c.font = `700 ${12 * scale}px "Plus Jakarta Sans", system-ui, sans-serif`;
          c.fillStyle = '#0F172A';
          c.textBaseline = 'top';
          c.fillText(
            isContinuation ? `${sheetName} (continued)` : sheetName,
            marginX,
            marginTop - 22 * scale
          );

          pages.push(canvas);
          pageSizesPts.push({ width: ptW, height: ptH });
          ctx = c;
          cursorY = marginTop + 4 * scale;
        };

        const drawRow = (rowCells: string[], isHeader: boolean, rowIdx: number) => {
          ctx.font = `${isHeader ? '700 ' : '400 '}${fontSize}px "Inter", system-ui, sans-serif`;
          const wrapped = Array.from({ length: maxCols }, (_, cIdx) => {
            const val = (rowCells[cIdx] || '').trim();
            return wrapTextLines(ctx, val, Math.max(16, colWidths[cIdx] - cellPadX * 2));
          });
          const maxLines = Math.min(6, Math.max(1, ...wrapped.map((l) => l.length)));
          const rowH = maxLines * lineH + cellPadY * 2;

          if (cursorY + rowH > canvasH - marginBottom) {
            beginSheetPage(true);
            if (!isHeader && rows.length > 0) {
              drawRow(rows[0], true, 0);
            }
          }

          let x = marginX;
          for (let cIdx = 0; cIdx < maxCols; cIdx++) {
            const w = colWidths[cIdx];
            if (isHeader) {
              ctx.fillStyle = '#E2E8F0';
              ctx.fillRect(x, cursorY, w, rowH);
            } else if (rowIdx % 2 === 1) {
              ctx.fillStyle = '#F8FAFC';
              ctx.fillRect(x, cursorY, w, rowH);
            }

            ctx.strokeStyle = '#CBD5E1';
            ctx.lineWidth = 0.8 * scale;
            ctx.strokeRect(x, cursorY, w, rowH);

            ctx.fillStyle = '#111827';
            ctx.font = `${isHeader ? '700 ' : '400 '}${fontSize}px "Inter", system-ui, sans-serif`;
            ctx.textBaseline = 'top';
            const lines = wrapped[cIdx].slice(0, 6);
            lines.forEach((line, lIdx) => {
              ctx.fillText(line, x + cellPadX, cursorY + cellPadY + lIdx * lineH);
            });
            x += w;
          }
          cursorY += rowH;
        };

        beginSheetPage(false);

        if (rows.length === 0) {
          ctx.font = `400 ${10 * scale}px "Inter", system-ui, sans-serif`;
          ctx.fillStyle = '#64748B';
          ctx.fillText('This sheet has no rows.', marginX, cursorY + 10 * scale);
        } else {
          for (let r = 0; r < rows.length; r++) {
            drawRow(rows[r], r === 0, r);
          }
        }

        setProgressPct(15 + Math.round(((sIdx + 1) / selectedSheets.length) * 50));
        setProgressText(`Finished sheet "${sheetName}"...`);
      }

      // Page footers
      pages.forEach((c, idx) => {
        const pCtx = c.getContext('2d');
        if (pCtx) {
          pCtx.font = `400 ${8.5 * scale}px "Inter", system-ui, sans-serif`;
          pCtx.fillStyle = '#94A3B8';
          pCtx.textAlign = 'center';
          pCtx.fillText(
            `Page ${idx + 1} of ${pages.length}`,
            c.width / 2,
            c.height - 22 * scale
          );
        }
      });

      setProgressText('Making PDF...');
      const blob = await canvasesToPdfBlob(pages, pageSizesPts, (pct) =>
        setProgressPct(65 + Math.round(pct * 0.35))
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
        err instanceof Error ? err.message : "Couldn't convert this spreadsheet to PDF."
      );
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropZone
        accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
        multiple={false}
        maxSizeMB={50}
        title="Drop a spreadsheet (.xlsx, .xls, .csv) here"
        subtitle="Turns each sheet into PDF tables and pages."
        validateFile={(f) => {
          const lower = f.name.toLowerCase();
          return lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')
            ? null
            : `"${f.name}" isn't a supported spreadsheet (.xlsx, .xls, .csv).`;
        }}
        onFilesSelected={handleFiles}
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {loaded && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#0E7490] dark:text-[#22D3EE]">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-[#111827] dark:text-[#F8FAFC] truncate">
                  {loaded.file.name}
                </p>
                <p className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {loaded.sheetNames.length} sheet{loaded.sheetNames.length === 1 ? '' : 's'} ·{' '}
                  {formatBytes(loaded.file.size)}
                </p>
              </div>
            </div>
          </div>

          {/* Sheet Checkboxes */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Sheets to Convert
            </span>
            <div className="flex flex-wrap gap-2">
              {loaded.sheetNames.map((name) => {
                const checked = selectedSheets.includes(name);
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => toggleSheet(name)}
                    aria-pressed={checked}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-medium transition cursor-pointer ${
                      checked
                        ? 'border-[#C6F135] bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]'
                        : 'border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="excel-page-size" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                Page Size
              </label>
              <select
                id="excel-page-size"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.target.value as 'a4' | 'letter');
                  setPdfBlob(null);
                }}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
              </select>
            </div>

            <div>
              <label htmlFor="excel-orientation" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                Orientation
              </label>
              <select
                id="excel-orientation"
                value={orientation}
                onChange={(e) => {
                  setOrientation(e.target.value as 'auto' | 'landscape' | 'portrait');
                  setPdfBlob(null);
                }}
                className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="auto">Auto (Wide tables use landscape)</option>
                <option value="landscape">Landscape</option>
                <option value="portrait">Portrait</option>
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
              disabled={isConverting || selectedSheets.length === 0}
              onClick={handleConvert}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-50 transition cursor-pointer"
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
                onClick={() => downloadBlob(pdfBlob, `${stripExtension(loaded.file.name)}.pdf`)}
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
                      className="w-full h-28 object-contain rounded-lg bg-white"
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

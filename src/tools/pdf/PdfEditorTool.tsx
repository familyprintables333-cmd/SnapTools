import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Download,
  RotateCw,
  Trash2,
  Undo2,
  ChevronLeft,
  ChevronRight,
  Move,
  Type,
  PenTool,
  Highlighter,
  Square,
  Circle,
  Minus,
  ArrowRight,
  Image as ImageIcon,
  Check,
  FileText,
  Copy,
  ArrowLeftRight,
  FilePlus,
  Loader2,
  X,
} from 'lucide-react';
import { PDFDocument, rgb, degrees, PDFTextField, PDFCheckBox, PDFDropdown } from 'pdf-lib';
import { pdfjsLib } from '../../utils/pdfWorker';
import { FileDropZone } from '../../components/FileDropZone';
import { downloadBlob, readFileAsArrayBuffer, stripExtension } from '../../utils/fileHelpers';

type ToolMode = 'select' | 'text' | 'draw' | 'highlight' | 'shape' | 'image';
type ShapeType = 'rectangle' | 'circle' | 'line' | 'arrow';

interface StrokePoint {
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

interface AnnotationItem {
  id: string;
  type: 'text' | 'draw' | 'highlight' | 'shape' | 'image';
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  width?: number; // percentage
  height?: number; // percentage
  text?: string;
  fontSize?: number;
  color: string;
  strokeWidth?: number;
  points?: StrokePoint[];
  shapeType?: ShapeType;
  imageUrl?: string;
}

interface FormFieldInfo {
  name: string;
  type: 'text' | 'checkbox' | 'dropdown' | 'other';
  value: string | boolean;
  options?: string[];
}

const PRESET_COLORS = [
  { label: 'Neon Lime', value: '#C6F135' },
  { label: 'Neon Violet', value: '#7C5CFF' },
  { label: 'Cyan', value: '#22D3EE' },
  { label: 'Black', value: '#111827' },
  { label: 'White', value: '#FFFFFF' },
  { label: 'Red', value: '#EF4444' },
];

const HIGHLIGHT_COLORS = [
  { label: 'Yellow', value: '#FBBF24' },
  { label: 'Cyan', value: '#22D3EE' },
  { label: 'Lime', value: '#C6F135' },
  { label: 'Orange', value: '#FB923C' },
];

export const PdfEditorTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [arrayBuffer, setArrayBuffer] = useState<ArrayBuffer | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [thumbnails, setThumbnails] = useState<string[]>([]);

  // Annotations mapped by 1-based display page index
  const [annotations, setAnnotations] = useState<Record<number, AnnotationItem[]>>({});
  const [history, setHistory] = useState<{ annotations: Record<number, AnnotationItem[]>; pageOrder: number[]; rotations: Record<number, number> }[]>([]);

  // Active Tool Configuration
  const [mode, setMode] = useState<ToolMode>('select');
  const [shapeKind, setShapeKind] = useState<ShapeType>('rectangle');
  const [textColor, setTextColor] = useState<string>('#111827');
  const [textSize, setTextSize] = useState<number>(16);
  const [newTextContent, setNewTextContent] = useState<string>('Sample Text');
  const [penColor, setPenColor] = useState<string>('#7C5CFF');
  const [penWidth, setPenWidth] = useState<number>(3);
  const [highlighterColor, setHighlighterColor] = useState<string>('#FBBF24');
  const [highlighterWidth, setHighlighterWidth] = useState<number>(20);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Form Fields
  const [formFields, setFormFields] = useState<FormFieldInfo[]>([]);
  const [showFormModal, setShowFormModal] = useState<boolean>(false);

  // Status
  const [renderUrl, setRenderUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Signature Draw Pad State
  const [showSignaturePad, setShowSignaturePad] = useState<boolean>(false);
  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isSigDrawingRef = useRef<boolean>(false);

  // Page interaction ref
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const isPointerDrawingRef = useRef<boolean>(false);
  const activeStrokeRef = useRef<StrokePoint[]>([]);
  const [, setForceTick] = useState(0);

  // Dragging annotation state
  const dragRef = useRef<{ id: string; startX: number; startY: number; initAnnX: number; initAnnY: number } | null>(null);

  const recordHistory = useCallback(() => {
    setHistory((prev) => [
      ...prev.slice(-15),
      {
        annotations: JSON.parse(JSON.stringify(annotations)),
        pageOrder: [...pageOrder],
        rotations: { ...pageRotations },
      },
    ]);
  }, [annotations, pageOrder, pageRotations]);

  const loadPdfData = async (buffer: ArrayBuffer, fileName: string) => {
    setIsProcessing(true);
    setError(null);
    setSuccessMsg(null);
    try {
      setArrayBuffer(buffer);
      const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
      const pdf = await loadingTask.promise;
      const total = pdf.numPages;
      setNumPages(total);
      setCurrentPage(1);
      setPageRotations({});
      const initialOrder = Array.from({ length: total }, (_, i) => i + 1);
      setPageOrder(initialOrder);
      setAnnotations({});
      setHistory([]);

      // Generate thumbnails
      const thumbUrls: string[] = [];
      for (let i = 1; i <= Math.min(total, 12); i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 0.3 });
        const can = document.createElement('canvas');
        can.width = vp.width;
        can.height = vp.height;
        const ctx = can.getContext('2d');
        if (ctx) {
          await page.render({ canvasContext: ctx, canvas: can, viewport: vp }).promise;
          thumbUrls.push(can.toDataURL('image/png'));
        }
      }
      setThumbnails(thumbUrls);

      // Check AcroForm fields with pdf-lib
      try {
        const pdfDoc = await PDFDocument.load(buffer.slice(0));
        const form = pdfDoc.getForm();
        const rawFields = form.getFields();
        const detected: FormFieldInfo[] = [];
        for (const f of rawFields) {
          const name = f.getName();
          if (f instanceof PDFTextField) {
            detected.push({ name, type: 'text', value: f.getText() || '' });
          } else if (f instanceof PDFCheckBox) {
            detected.push({ name, type: 'checkbox', value: f.isChecked() });
          } else if (f instanceof PDFDropdown) {
            detected.push({ name, type: 'dropdown', value: f.getSelected()[0] || '', options: f.getOptions() });
          }
        }
        setFormFields(detected);
      } catch {
        setFormFields([]);
      }

      await renderActivePage(pdf, 1, {}, initialOrder);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't read this PDF document.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFilesSelected = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    try {
      const buf = await readFileAsArrayBuffer(f);
      await loadPdfData(buf, f.name);
    } catch {
      setError("Couldn't read the selected file.");
    }
  };

  const loadSamplePdf = async () => {
    setIsProcessing(true);
    try {
      const doc = await PDFDocument.create();
      const p1 = doc.addPage([595, 842]);
      p1.drawText("SnapTools PDF Editor", { x: 50, y: 780, size: 24, color: rgb(0.07, 0.09, 0.15) });
      p1.drawText("Sample Document for Testing & Verification", { x: 50, y: 745, size: 14, color: rgb(0.3, 0.35, 0.45) });
      p1.drawText("You can test everything on this page:", { x: 50, y: 690, size: 13, color: rgb(0.1, 0.1, 0.1) });
      p1.drawText("1. Add custom text with colors and sizes", { x: 65, y: 660, size: 12, color: rgb(0.2, 0.2, 0.2) });
      p1.drawText("2. Freehand pen drawing with thickness choices", { x: 65, y: 635, size: 12, color: rgb(0.2, 0.2, 0.2) });
      p1.drawText("3. Highlighter with smooth translucent stroke", { x: 65, y: 610, size: 12, color: rgb(0.2, 0.2, 0.2) });
      p1.drawText("4. Shapes: rectangle, circle, line, arrow", { x: 65, y: 585, size: 12, color: rgb(0.2, 0.2, 0.2) });
      p1.drawText("5. Rotate page, duplicate page, or delete page", { x: 65, y: 560, size: 12, color: rgb(0.2, 0.2, 0.2) });
      p1.drawText("6. Download the edited document cleanly", { x: 65, y: 535, size: 12, color: rgb(0.2, 0.2, 0.2) });

      const p2 = doc.addPage([595, 842]);
      p2.drawText("Sample Document — Page 2", { x: 50, y: 780, size: 20, color: rgb(0.07, 0.09, 0.15) });
      p2.drawText("Use the toolbar or thumbnails to navigate between pages.", { x: 50, y: 745, size: 13, color: rgb(0.3, 0.35, 0.45) });

      const bytes = await doc.save();
      const sampleFile = new File([new Uint8Array(bytes) as unknown as BlobPart], 'sample-document.pdf', { type: 'application/pdf' });
      setFile(sampleFile);
      await loadPdfData(bytes.buffer as ArrayBuffer, 'sample-document.pdf');
      setSuccessMsg("Loaded sample document. Try adding text, drawing, or shapes!");
    } catch {
      setError("Couldn't create the sample PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const renderActivePage = async (
    pdfDoc: pdfjsLib.PDFDocumentProxy,
    pageNum: number,
    rotations: Record<number, number>,
    order: number[]
  ) => {
    try {
      const srcPageNum = order[pageNum - 1];
      if (!srcPageNum) return;
      const page = await pdfDoc.getPage(srcPageNum);
      const rot = (rotations[pageNum] || 0) + (page.rotate || 0);
      const viewport = page.getViewport({ scale: 1.5, rotation: rot });

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      await page.render({ canvasContext: ctx, canvas, viewport }).promise;
      setRenderUrl(canvas.toDataURL('image/png'));
    } catch {
      setError("Couldn't render page preview.");
    }
  };

  useEffect(() => {
    if (!arrayBuffer || pageOrder.length === 0) return;
    pdfjsLib.getDocument({ data: arrayBuffer.slice(0) }).promise.then((pdf) => {
      renderActivePage(pdf, currentPage, pageRotations, pageOrder);
    });
  }, [arrayBuffer, currentPage, pageRotations, pageOrder]);

  // Page level actions
  const handleRotatePage = () => {
    recordHistory();
    setPageRotations((prev) => {
      const current = prev[currentPage] || 0;
      return { ...prev, [currentPage]: (current + 90) % 360 };
    });
    setSuccessMsg(`Page ${currentPage} rotated 90°.`);
  };

  const handleDuplicatePage = () => {
    recordHistory();
    setPageOrder((prev) => {
      const next = [...prev];
      next.splice(currentPage, 0, prev[currentPage - 1]);
      return next;
    });
    setSuccessMsg(`Duplicated page ${currentPage}.`);
  };

  const handleDeletePage = () => {
    if (pageOrder.length <= 1) {
      setError("Can't delete the only remaining page.");
      return;
    }
    recordHistory();
    const removedPageNum = currentPage;
    setPageOrder((prev) => prev.filter((_, idx) => idx !== removedPageNum - 1));
    if (currentPage > pageOrder.length - 1) {
      setCurrentPage((p) => Math.max(1, p - 1));
    }
    setSuccessMsg(`Deleted page ${removedPageNum}.`);
  };

  const handleMovePage = (dir: 'left' | 'right') => {
    const fromIdx = currentPage - 1;
    const toIdx = dir === 'left' ? fromIdx - 1 : fromIdx + 1;
    if (toIdx < 0 || toIdx >= pageOrder.length) return;

    recordHistory();
    setPageOrder((prev) => {
      const next = [...prev];
      const temp = next[fromIdx];
      next[fromIdx] = next[toIdx];
      next[toIdx] = temp;
      return next;
    });
    setCurrentPage(toIdx + 1);
  };

  // Undo
  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setAnnotations(last.annotations);
    setPageOrder(last.pageOrder);
    setPageRotations(last.rotations);
    setHistory((prev) => prev.slice(0, -1));
    setSelectedId(null);
    setSuccessMsg("Undid last action.");
  };

  // Pointer interactions on Page Layer
  const getRelativeCoords = (e: React.PointerEvent<HTMLDivElement>): StrokePoint | null => {
    if (!pageContainerRef.current) return null;
    const rect = pageContainerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const coords = getRelativeCoords(e);
    if (!coords) return;

    if (mode === 'text') {
      recordHistory();
      const newAnn: AnnotationItem = {
        id: Math.random().toString(36).slice(2, 9),
        type: 'text',
        x: coords.x,
        y: coords.y,
        text: newTextContent || 'Text',
        fontSize: textSize,
        color: textColor,
      };
      setAnnotations((prev) => ({
        ...prev,
        [currentPage]: [...(prev[currentPage] || []), newAnn],
      }));
      setSelectedId(newAnn.id);
      return;
    }

    if (mode === 'draw' || mode === 'highlight') {
      isPointerDrawingRef.current = true;
      activeStrokeRef.current = [coords];
      setForceTick((t) => t + 1);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (mode === 'shape') {
      recordHistory();
      const newAnn: AnnotationItem = {
        id: Math.random().toString(36).slice(2, 9),
        type: 'shape',
        shapeType: shapeKind,
        x: coords.x,
        y: coords.y,
        width: shapeKind === 'line' || shapeKind === 'arrow' ? 20 : 15,
        height: shapeKind === 'line' || shapeKind === 'arrow' ? 0 : 10,
        color: penColor,
        strokeWidth: penWidth,
      };
      setAnnotations((prev) => ({
        ...prev,
        [currentPage]: [...(prev[currentPage] || []), newAnn],
      }));
      setSelectedId(newAnn.id);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPointerDrawingRef.current && (mode === 'draw' || mode === 'highlight')) {
      const coords = getRelativeCoords(e);
      if (coords) {
        activeStrokeRef.current.push(coords);
        setForceTick((t) => t + 1);
      }
    } else if (dragRef.current && mode === 'select') {
      const rect = pageContainerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const dx = ((e.clientX - dragRef.current.startX) / rect.width) * 100;
      const dy = ((e.clientY - dragRef.current.startY) / rect.height) * 100;

      const targetId = dragRef.current.id;
      setAnnotations((prev) => {
        const pageItems = prev[currentPage] || [];
        return {
          ...prev,
          [currentPage]: pageItems.map((item) =>
            item.id === targetId
              ? {
                  ...item,
                  x: Math.max(0, Math.min(95, dragRef.current!.initAnnX + dx)),
                  y: Math.max(0, Math.min(95, dragRef.current!.initAnnY + dy)),
                }
              : item
          ),
        };
      });
    }
  };

  const handlePointerUp = () => {
    if (isPointerDrawingRef.current && activeStrokeRef.current.length > 1) {
      recordHistory();
      const newAnn: AnnotationItem = {
        id: Math.random().toString(36).slice(2, 9),
        type: mode === 'highlight' ? 'highlight' : 'draw',
        x: 0,
        y: 0,
        points: [...activeStrokeRef.current],
        color: mode === 'highlight' ? highlighterColor : penColor,
        strokeWidth: mode === 'highlight' ? highlighterWidth : penWidth,
      };
      setAnnotations((prev) => ({
        ...prev,
        [currentPage]: [...(prev[currentPage] || []), newAnn],
      }));
    }
    isPointerDrawingRef.current = false;
    activeStrokeRef.current = [];
    dragRef.current = null;
    setForceTick((t) => t + 1);
  };

  // Add Image / Signature
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      recordHistory();
      const newAnn: AnnotationItem = {
        id: Math.random().toString(36).slice(2, 9),
        type: 'image',
        x: 25,
        y: 25,
        width: 25,
        height: 20,
        imageUrl: String(reader.result),
        color: '#ffffff',
      };
      setAnnotations((prev) => ({
        ...prev,
        [currentPage]: [...(prev[currentPage] || []), newAnn],
      }));
      setSelectedId(newAnn.id);
      setMode('select');
      setSuccessMsg("Image inserted. You can drag to position it.");
    };
    reader.readAsDataURL(f);
  };

  // Signature Pad Handlers
  const handleSigMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isSigDrawingRef.current = true;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleSigMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isSigDrawingRef.current) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#111827';
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const handleSigMouseUp = () => {
    isSigDrawingRef.current = false;
  };

  const saveSignature = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    recordHistory();
    const newAnn: AnnotationItem = {
      id: Math.random().toString(36).slice(2, 9),
      type: 'image',
      x: 30,
      y: 40,
      width: 20,
      height: 12,
      imageUrl: dataUrl,
      color: '#ffffff',
    };
    setAnnotations((prev) => ({
      ...prev,
      [currentPage]: [...(prev[currentPage] || []), newAnn],
    }));
    setSelectedId(newAnn.id);
    setShowSignaturePad(false);
    setMode('select');
    setSuccessMsg("Signature added to page.");
  };

  const handleDeleteAnnotation = (id: string) => {
    recordHistory();
    setAnnotations((prev) => ({
      ...prev,
      [currentPage]: (prev[currentPage] || []).filter((a) => a.id !== id),
    }));
    setSelectedId(null);
  };

  // Form field changes
  const handleFieldChange = (name: string, val: string | boolean) => {
    setFormFields((prev) =>
      prev.map((f) => (f.name === name ? { ...f, value: val } : f))
    );
  };

  // Final Download Export
  const handleDownloadEdited = async () => {
    if (!arrayBuffer) return;
    setIsProcessing(true);
    setError(null);

    try {
      const srcDoc = await PDFDocument.load(arrayBuffer);
      const newDoc = await PDFDocument.create();

      // Apply form fields to srcDoc if any were modified
      if (formFields.length > 0) {
        try {
          const form = srcDoc.getForm();
          for (const field of formFields) {
            try {
              if (field.type === 'text') {
                const tf = form.getTextField(field.name);
                tf.setText(String(field.value));
              } else if (field.type === 'checkbox') {
                const cb = form.getCheckBox(field.name);
                if (field.value) cb.check();
                else cb.uncheck();
              } else if (field.type === 'dropdown') {
                const dd = form.getDropdown(field.name);
                dd.select(String(field.value));
              }
            } catch {
              // Ignore single field failure
            }
          }
        } catch {
          // No active form or locked
        }
      }

      // Copy pages according to pageOrder and apply rotations
      for (let i = 0; i < pageOrder.length; i++) {
        const srcIndex = pageOrder[i] - 1;
        const [copiedPage] = await newDoc.copyPages(srcDoc, [srcIndex]);
        const rotationDelta = pageRotations[i + 1] || 0;
        if (rotationDelta !== 0) {
          const currentRot = copiedPage.getRotation().angle;
          copiedPage.setRotation(degrees((currentRot + rotationDelta) % 360));
        }
        newDoc.addPage(copiedPage);
      }

      // Render annotations onto each page using high-res canvas overlays
      const pages = newDoc.getPages();
      for (let i = 0; i < pageOrder.length; i++) {
        const pageNum = i + 1;
        const pageAnns = annotations[pageNum] || [];
        if (pageAnns.length === 0) continue;

        const page = pages[i];
        const { width: pageWidth, height: pageHeight } = page.getSize();

        // Render annotations onto an off-screen canvas at 2x scale for crispness
        const scale = 2;
        const offCanvas = document.createElement('canvas');
        offCanvas.width = pageWidth * scale;
        offCanvas.height = pageHeight * scale;
        const ctx = offCanvas.getContext('2d');
        if (!ctx) continue;

        // Draw each annotation
        for (const ann of pageAnns) {
          if (ann.type === 'draw' && ann.points && ann.points.length > 1) {
            ctx.save();
            ctx.beginPath();
            ctx.strokeStyle = ann.color;
            ctx.lineWidth = (ann.strokeWidth || 3) * scale;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ann.points.forEach((pt, pIdx) => {
              const px = (pt.x / 100) * offCanvas.width;
              const py = (pt.y / 100) * offCanvas.height;
              if (pIdx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();
            ctx.restore();
          } else if (ann.type === 'highlight' && ann.points && ann.points.length > 1) {
            ctx.save();
            ctx.beginPath();
            ctx.globalAlpha = 0.45;
            ctx.strokeStyle = ann.color;
            ctx.lineWidth = (ann.strokeWidth || 20) * scale;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ann.points.forEach((pt, pIdx) => {
              const px = (pt.x / 100) * offCanvas.width;
              const py = (pt.y / 100) * offCanvas.height;
              if (pIdx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();
            ctx.restore();
          } else if (ann.type === 'text' && ann.text) {
            ctx.save();
            ctx.font = `600 ${(ann.fontSize || 16) * scale}px sans-serif`;
            ctx.fillStyle = ann.color;
            const px = (ann.x / 100) * offCanvas.width;
            const py = (ann.y / 100) * offCanvas.height;
            ctx.fillText(ann.text, px, py);
            ctx.restore();
          } else if (ann.type === 'shape') {
            ctx.save();
            ctx.strokeStyle = ann.color;
            ctx.lineWidth = (ann.strokeWidth || 3) * scale;
            const px = (ann.x / 100) * offCanvas.width;
            const py = (ann.y / 100) * offCanvas.height;
            const pw = ((ann.width || 15) / 100) * offCanvas.width;
            const ph = ((ann.height || 10) / 100) * offCanvas.height;

            if (ann.shapeType === 'rectangle') {
              ctx.strokeRect(px, py, pw, ph);
            } else if (ann.shapeType === 'circle') {
              ctx.beginPath();
              ctx.ellipse(px + pw / 2, py + ph / 2, pw / 2, ph / 2, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else if (ann.shapeType === 'line' || ann.shapeType === 'arrow') {
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px + pw, py + ph);
              ctx.stroke();
              if (ann.shapeType === 'arrow') {
                const angle = Math.atan2(ph, pw);
                const headLen = 14 * scale;
                ctx.beginPath();
                ctx.moveTo(px + pw, py + ph);
                ctx.lineTo(
                  px + pw - headLen * Math.cos(angle - Math.PI / 6),
                  py + ph - headLen * Math.sin(angle - Math.PI / 6)
                );
                ctx.moveTo(px + pw, py + ph);
                ctx.lineTo(
                  px + pw - headLen * Math.cos(angle + Math.PI / 6),
                  py + ph - headLen * Math.sin(angle + Math.PI / 6)
                );
                ctx.stroke();
              }
            }
            ctx.restore();
          } else if (ann.type === 'image' && ann.imageUrl) {
            const img = new Image();
            img.src = ann.imageUrl;
            await new Promise((res) => {
              if (img.complete) res(null);
              else img.onload = () => res(null);
            });
            const px = (ann.x / 100) * offCanvas.width;
            const py = (ann.y / 100) * offCanvas.height;
            const pw = ((ann.width || 20) / 100) * offCanvas.width;
            const ph = ((ann.height || 15) / 100) * offCanvas.height;
            ctx.drawImage(img, px, py, pw, ph);
          }
        }

        // Embed canvas PNG onto pdf-lib page
        const overlayDataUrl = offCanvas.toDataURL('image/png');
        const overlayBase64 = overlayDataUrl.split(',')[1];
        const overlayBytes = Uint8Array.from(atob(overlayBase64), (c) => c.charCodeAt(0));
        const embeddedImage = await newDoc.embedPng(overlayBytes);

        page.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: pageWidth,
          height: pageHeight,
        });
      }

      const pdfBytes = await newDoc.save();
      const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
      const baseName = file ? stripExtension(file.name) : 'document';
      downloadBlob(blob, `${baseName}-edited.pdf`);
      setSuccessMsg("Edited PDF downloaded successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save edited PDF.");
    } finally {
      setIsProcessing(false);
    }
  };

  const currentAnns = annotations[currentPage] || [];

  return (
    <div className="space-y-6">
      {!file ? (
        <div className="space-y-4">
          <FileDropZone
            accept="application/pdf"
            multiple={false}
            maxSizeMB={50}
            title="Drop a PDF to edit"
            subtitle="Add text, pen drawings, highlights, shapes, pictures or signatures, and organize pages."
            validateFile={(f) => (f.type === 'application/pdf' ? null : `"${f.name}" is not a valid PDF file.`)}
            onFilesSelected={handleFilesSelected}
          />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={loadSamplePdf}
              disabled={isProcessing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl border border-black/10 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135] bg-white dark:bg-[#151B2D] transition cursor-pointer"
            >
              <FilePlus className="w-4 h-4 text-[#3F6212] dark:text-[#C6F135]" />
              <span>Try with a sample document</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top Page Management Bar */}
          <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-sm font-bold text-[#111827] dark:text-[#F8FAFC] truncate max-w-[160px] sm:max-w-[240px]">
                {file.name}
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/5 text-[#64748B] dark:text-[#94A3B8]">
                Page {currentPage} of {pageOrder.length}
              </span>
            </div>

            {/* Navigation and Page Operations */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Previous Page"
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentPage >= pageOrder.length}
                onClick={() => setCurrentPage((p) => Math.min(pageOrder.length, p + 1))}
                aria-label="Next Page"
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="h-5 w-px bg-black/10 dark:bg-white/10 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={handleRotatePage}
                title="Rotate page 90 degrees"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold cursor-pointer hover:border-[#C6F135]"
              >
                <RotateCw className="w-3.5 h-3.5 text-[#3F6212] dark:text-[#C6F135]" />
                <span className="hidden sm:inline">Rotate</span>
              </button>
              <button
                type="button"
                onClick={() => handleMovePage('left')}
                disabled={currentPage <= 1}
                title="Move page earlier"
                className="min-h-[38px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold disabled:opacity-30 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Move</span>
              </button>
              <button
                type="button"
                onClick={handleDuplicatePage}
                title="Duplicate page"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Duplicate</span>
              </button>
              <button
                type="button"
                onClick={handleDeletePage}
                title="Delete current page"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-500/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Delete</span>
              </button>

              {formFields.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowFormModal(true)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#22D3EE]/15 text-[#0E7490] dark:text-[#22D3EE] text-xs font-semibold cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Form Fields ({formFields.length})</span>
                </button>
              )}
            </div>
          </div>

          {/* Page Thumbnails Bar */}
          {thumbnails.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 px-1">
              {pageOrder.map((srcIdx, displayIdx) => {
                const pageNum = displayIdx + 1;
                const isCurrent = pageNum === currentPage;
                const thumb = thumbnails[srcIdx - 1];
                return (
                  <button
                    key={`${displayIdx}-${srcIdx}`}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`relative shrink-0 rounded-xl overflow-hidden border-2 transition cursor-pointer p-1 ${
                      isCurrent
                        ? 'border-[#C6F135] shadow-[0_0_12px_rgba(198,241,53,0.35)]'
                        : 'border-black/10 dark:border-white/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    {thumb ? (
                      <img src={thumb} alt={`Page ${pageNum}`} className="h-16 w-auto object-contain rounded" />
                    ) : (
                      <div className="h-16 w-12 flex items-center justify-center bg-black/5 dark:bg-white/5 text-[10px] font-mono">
                        P{pageNum}
                      </div>
                    )}
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-black/80 text-white">
                      {pageNum}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Mode Selector and Editing Tools Strip */}
          <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Primary Modes */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {[
                  { id: 'select', label: 'Select / Move', icon: Move },
                  { id: 'text', label: 'Add Text', icon: Type },
                  { id: 'draw', label: 'Pen', icon: PenTool },
                  { id: 'highlight', label: 'Highlight', icon: Highlighter },
                  { id: 'shape', label: 'Shape', icon: Square },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMode(m.id as ToolMode);
                        setSelectedId(null);
                      }}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-[#C6F135] text-[#0B0F19]'
                          : 'border border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}

                {/* Add Image file */}
                <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135] transition cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5 text-[#3F6212] dark:text-[#C6F135]" />
                  <span>Insert Picture</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>

                {/* Draw Signature */}
                <button
                  type="button"
                  onClick={() => setShowSignaturePad(true)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135] transition cursor-pointer"
                >
                  <PenTool className="w-3.5 h-3.5 text-[#7C5CFF]" />
                  <span>Draw Signature</span>
                </button>
              </div>

              {/* Action Controls: Undo and Download */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={handleUndo}
                  title="Undo last edit"
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold disabled:opacity-30 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span>Undo</span>
                </button>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleDownloadEdited}
                  className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-bold text-sm hover:brightness-95 transition cursor-pointer"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>Download Edited PDF</span>
                </button>
              </div>
            </div>

            {/* Mode-specific Subtoolbar */}
            {mode === 'text' && (
              <div className="pt-2 border-t border-black/6 dark:border-white/6 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-[#64748B] dark:text-[#94A3B8]">Text to place:</span>
                <input
                  type="text"
                  value={newTextContent}
                  onChange={(e) => setNewTextContent(e.target.value)}
                  placeholder="Click anywhere on page to place"
                  className="px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-xs font-medium w-48 sm:w-60 focus:outline-none focus:border-[#C6F135]"
                />
                <span className="text-[#64748B] dark:text-[#94A3B8]">Size:</span>
                <div className="flex items-center gap-1">
                  {[12, 16, 20, 26, 32].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTextSize(s)}
                      className={`h-7 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                        textSize === s ? 'bg-[#C6F135] text-[#0B0F19]' : 'border border-black/10 dark:border-white/10'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Colour:</span>
                <div className="flex items-center gap-1.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setTextColor(c.value)}
                      title={c.label}
                      className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                        textColor === c.value ? 'scale-110 border-[#C6F135]' : 'border-black/20 dark:border-white/20'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-[#4D7C0F] dark:text-[#C6F135] italic">
                  Tap or click on the page to place this text.
                </span>
              </div>
            )}

            {mode === 'draw' && (
              <div className="pt-2 border-t border-black/6 dark:border-white/6 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-[#64748B] dark:text-[#94A3B8]">Pen Colour:</span>
                <div className="flex items-center gap-1.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setPenColor(c.value)}
                      title={c.label}
                      className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                        penColor === c.value ? 'scale-110 border-[#C6F135]' : 'border-black/20 dark:border-white/20'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Width:</span>
                <div className="flex items-center gap-1">
                  {[2, 4, 7].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setPenWidth(w)}
                      className={`h-7 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        penWidth === w ? 'bg-[#C6F135] text-[#0B0F19]' : 'border border-black/10 dark:border-white/10'
                      }`}
                    >
                      {w === 2 ? 'Fine' : w === 4 ? 'Medium' : 'Thick'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'highlight' && (
              <div className="pt-2 border-t border-black/6 dark:border-white/6 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-[#64748B] dark:text-[#94A3B8]">Highlight Shade:</span>
                <div className="flex items-center gap-1.5">
                  {HIGHLIGHT_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setHighlighterColor(c.value)}
                      title={c.label}
                      className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                        highlighterColor === c.value ? 'scale-110 border-[#C6F135]' : 'border-black/20 dark:border-white/20'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Thickness:</span>
                <div className="flex items-center gap-1">
                  {[14, 22, 32].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setHighlighterWidth(w)}
                      className={`h-7 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        highlighterWidth === w ? 'bg-[#C6F135] text-[#0B0F19]' : 'border border-black/10 dark:border-white/10'
                      }`}
                    >
                      {w === 14 ? 'Narrow' : w === 22 ? 'Standard' : 'Wide'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {mode === 'shape' && (
              <div className="pt-2 border-t border-black/6 dark:border-white/6 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold text-[#64748B] dark:text-[#94A3B8]">Shape:</span>
                <div className="flex items-center gap-1">
                  {[
                    { id: 'rectangle', label: 'Rectangle', icon: Square },
                    { id: 'circle', label: 'Circle', icon: Circle },
                    { id: 'line', label: 'Line', icon: Minus },
                    { id: 'arrow', label: 'Arrow', icon: ArrowRight },
                  ].map((s) => {
                    const Icon = s.icon;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setShapeKind(s.id as ShapeType)}
                        className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                          shapeKind === s.id ? 'bg-[#C6F135] text-[#0B0F19]' : 'border border-black/10 dark:border-white/10'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>
                <span className="text-[#64748B] dark:text-[#94A3B8]">Colour:</span>
                <div className="flex items-center gap-1.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setPenColor(c.value)}
                      title={c.label}
                      className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                        penColor === c.value ? 'scale-110 border-[#C6F135]' : 'border-black/20 dark:border-white/20'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
                <span className="text-[11px] text-[#4D7C0F] dark:text-[#C6F135] italic">
                  Tap on page to insert.
                </span>
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
              {error}
            </p>
          )}

          {successMsg && (
            <p role="status" className="rounded-2xl border border-[#C6F135]/40 bg-[#C6F135]/15 px-4 py-3 text-sm font-medium text-[#3F6212] dark:text-[#C6F135]">
              {successMsg}
            </p>
          )}

          {/* Interactive Document Workspace */}
          <div className="flex justify-center rounded-[24px] border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3 sm:p-6 overflow-auto">
            <div
              ref={pageContainerRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className={`relative shadow-xl rounded-xl overflow-hidden select-none touch-none ${
                mode === 'draw' || mode === 'highlight'
                  ? 'cursor-crosshair'
                  : mode === 'text'
                  ? 'cursor-text'
                  : 'cursor-default'
              }`}
              style={{ maxWidth: '100%' }}
            >
              {renderUrl && (
                <img
                  src={renderUrl}
                  alt={`Page ${currentPage}`}
                  className="max-h-[750px] w-auto object-contain select-none pointer-events-none block"
                  draggable={false}
                />
              )}

              {/* SVG Layer for Drawings and Highlights */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {/* Completed page strokes */}
                {currentAnns.map((ann) => {
                  if ((ann.type === 'draw' || ann.type === 'highlight') && ann.points && ann.points.length > 1) {
                    const d = ann.points.reduce(
                      (acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
                      ''
                    );
                    return (
                      <path
                        key={ann.id}
                        d={d}
                        fill="none"
                        stroke={ann.color}
                        strokeWidth={ann.type === 'highlight' ? 3.5 : 0.8}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity={ann.type === 'highlight' ? 0.45 : 1}
                      />
                    );
                  }
                  return null;
                })}

                {/* Active in-progress stroke */}
                {isPointerDrawingRef.current && activeStrokeRef.current.length > 1 && (
                  <path
                    d={activeStrokeRef.current.reduce(
                      (acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
                      ''
                    )}
                    fill="none"
                    stroke={mode === 'highlight' ? highlighterColor : penColor}
                    strokeWidth={mode === 'highlight' ? 3.5 : 0.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={mode === 'highlight' ? 0.45 : 1}
                  />
                )}
              </svg>

              {/* Interactive DOM Elements (Text, Shapes, Images) */}
              {currentAnns.map((ann) => {
                if (ann.type === 'draw' || ann.type === 'highlight') return null;
                const isSelected = selectedId === ann.id;

                return (
                  <div
                    key={ann.id}
                    onPointerDown={(e) => {
                      if (mode === 'select') {
                        e.stopPropagation();
                        setSelectedId(ann.id);
                        dragRef.current = {
                          id: ann.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          initAnnX: ann.x,
                          initAnnY: ann.y,
                        };
                      }
                    }}
                    className={`absolute group cursor-move transition-shadow ${
                      isSelected ? 'ring-2 ring-[#C6F135] ring-offset-2 ring-offset-transparent' : ''
                    }`}
                    style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
                  >
                    {ann.type === 'text' && (
                      <div
                        className="font-sans font-semibold drop-shadow-sm px-1.5 py-0.5 rounded bg-white/70 dark:bg-black/70 backdrop-blur-xs select-none"
                        style={{ fontSize: `${ann.fontSize || 16}px`, color: ann.color }}
                      >
                        {ann.text}
                      </div>
                    )}

                    {ann.type === 'shape' && (
                      <div>
                        {ann.shapeType === 'rectangle' && (
                          <div
                            className="rounded"
                            style={{
                              width: `${(ann.width || 15) * 5}px`,
                              height: `${(ann.height || 10) * 5}px`,
                              border: `3px solid ${ann.color}`,
                              backgroundColor: `${ann.color}15`,
                            }}
                          />
                        )}
                        {ann.shapeType === 'circle' && (
                          <div
                            className="rounded-full"
                            style={{
                              width: `${(ann.width || 15) * 5}px`,
                              height: `${(ann.width || 15) * 5}px`,
                              border: `3px solid ${ann.color}`,
                              backgroundColor: `${ann.color}15`,
                            }}
                          />
                        )}
                        {ann.shapeType === 'line' && (
                          <div
                            style={{
                              width: `${(ann.width || 20) * 5}px`,
                              height: '3px',
                              backgroundColor: ann.color,
                            }}
                          />
                        )}
                        {ann.shapeType === 'arrow' && (
                          <div className="flex items-center" style={{ color: ann.color }}>
                            <div
                              style={{
                                width: `${(ann.width || 20) * 5}px`,
                                height: '3px',
                                backgroundColor: ann.color,
                              }}
                            />
                            <div
                              className="w-0 h-0 border-y-4 border-y-transparent border-l-8"
                              style={{ borderLeftColor: ann.color }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {ann.type === 'image' && ann.imageUrl && (
                      <img
                        src={ann.imageUrl}
                        alt="Inserted signature"
                        className="w-28 sm:w-36 h-auto object-contain rounded border border-white/20 select-none pointer-events-none"
                        draggable={false}
                      />
                    )}

                    {/* Delete Item Button */}
                    {isSelected && (
                      <button
                        type="button"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          handleDeleteAnnotation(ann.id);
                        }}
                        aria-label="Delete annotation"
                        className="absolute -top-3 -right-3 h-6 w-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg hover:bg-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Signature Draw Modal */}
      {showSignaturePad && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[28px] border border-black/10 dark:border-white/10 bg-white dark:bg-[#151B2D] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                Draw Your Signature
              </h3>
              <button
                type="button"
                onClick={() => setShowSignaturePad(false)}
                className="p-1 rounded-xl text-[#64748B] hover:text-[#111827] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Sign on the pad below using your mouse, trackpad, or finger.
            </p>
            <div className="rounded-2xl border-2 border-dashed border-black/15 dark:border-white/15 bg-white p-2">
              <canvas
                ref={sigCanvasRef}
                width={360}
                height={160}
                onMouseDown={handleSigMouseDown}
                onMouseMove={handleSigMouseMove}
                onMouseUp={handleSigMouseUp}
                className="w-full h-40 bg-white rounded-xl touch-none cursor-crosshair"
              />
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => {
                  const c = sigCanvasRef.current;
                  if (c) {
                    const ctx = c.getContext('2d');
                    ctx?.clearRect(0, 0, c.width, c.height);
                  }
                }}
                className="px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-semibold cursor-pointer"
              >
                Clear Pad
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSignaturePad(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#64748B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveSignature}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#C6F135] text-[#0B0F19] text-xs font-bold hover:brightness-95 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Insert Signature</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Form Fields Modal */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-[28px] border border-black/10 dark:border-white/10 bg-white dark:bg-[#151B2D] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                  Fill Document Fields
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Fill in detected form fields. Changes will be saved into your downloaded PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="p-1 rounded-xl text-[#64748B] hover:text-[#111827] dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {formFields.map((field) => (
                <div key={field.name} className="space-y-1">
                  <label className="text-xs font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {field.name}
                  </label>
                  {field.type === 'checkbox' ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={Boolean(field.value)}
                        onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                        className="h-4 w-4 rounded accent-[#C6F135]"
                      />
                      <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Checked</span>
                    </div>
                  ) : field.type === 'dropdown' && field.options ? (
                    <select
                      value={String(field.value)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-xs font-medium focus:outline-none focus:border-[#C6F135]"
                    >
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={String(field.value)}
                      onChange={(e) => handleFieldChange(field.name, e.target.value)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-xs font-medium focus:outline-none focus:border-[#C6F135]"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowFormModal(false);
                  setSuccessMsg("Form values saved. They will be included in the downloaded PDF.");
                }}
                className="px-5 py-2.5 rounded-xl bg-[#C6F135] text-[#0B0F19] text-xs font-bold cursor-pointer hover:brightness-95"
              >
                Apply Values
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

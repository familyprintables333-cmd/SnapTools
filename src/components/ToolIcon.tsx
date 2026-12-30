import React from 'react';
import {
  FileImage,
  FilePlus2,
  Scissors,
  Images,
  FileText,
  FileSpreadsheet,
  Presentation,
  FilePenLine,
  Minimize2,
  Maximize2,
  RefreshCw,
  RotateCw,
  SlidersHorizontal,
  Eraser,
  BadgeCheck,
  QrCode,
  ScanLine,
  AlignLeft,
  CaseSensitive,
  RemoveFormatting,
  Percent,
  CalendarDays,
  Activity,
  Landmark,
  Tag,
  ArrowLeftRight,
  KeyRound,
  Palette,
  Timer,
  Brain,
} from 'lucide-react';
import { ToolId } from '../types/tools';

interface ToolIconProps {
  id: ToolId;
  className?: string;
}

export const ToolIcon: React.FC<ToolIconProps> = ({ id, className = 'w-6 h-6' }) => {
  switch (id) {
    case 'image-to-pdf':
      return <FileImage className={className} />;
    case 'merge-pdf':
      return <FilePlus2 className={className} />;
    case 'split-pdf':
      return <Scissors className={className} />;
    case 'pdf-to-images':
      return <Images className={className} />;
    case 'word-to-pdf':
      return <FileText className={className} />;
    case 'excel-to-pdf':
      return <FileSpreadsheet className={className} />;
    case 'pptx-to-pdf':
      return <Presentation className={className} />;
    case 'pdf-editor':
      return <FilePenLine className={className} />;
    case 'compress-image':
      return <Minimize2 className={className} />;
    case 'resize-image':
      return <Maximize2 className={className} />;
    case 'convert-image':
      return <RefreshCw className={className} />;
    case 'rotate-flip':
      return <RotateCw className={className} />;
    case 'photo-editor':
      return <SlidersHorizontal className={className} />;
    case 'background-remover':
      return <Eraser className={className} />;
    case 'picture-to-logo':
      return <BadgeCheck className={className} />;
    case 'qr-generator':
      return <QrCode className={className} />;
    case 'qr-scanner':
      return <ScanLine className={className} />;
    case 'word-counter':
      return <AlignLeft className={className} />;
    case 'case-converter':
      return <CaseSensitive className={className} />;
    case 'text-cleaner':
      return <RemoveFormatting className={className} />;
    case 'percentage-calc':
      return <Percent className={className} />;
    case 'age-calculator':
      return <CalendarDays className={className} />;
    case 'bmi-calculator':
      return <Activity className={className} />;
    case 'loan-emi':
      return <Landmark className={className} />;
    case 'discount-calculator':
      return <Tag className={className} />;
    case 'unit-converter':
      return <ArrowLeftRight className={className} />;
    case 'password-generator':
      return <KeyRound className={className} />;
    case 'color-palette':
      return <Palette className={className} />;
    case 'stopwatch-timer':
      return <Timer className={className} />;
    case 'focus-timer':
      return <Brain className={className} />;
  }
};

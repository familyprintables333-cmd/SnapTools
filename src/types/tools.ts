export type ToolCategory =
  | 'PDF & Documents'
  | 'Image'
  | 'QR & Codes'
  | 'Text'
  | 'Calculators'
  | 'Generators'
  | 'Daily';

export type FilterCategory = 'All' | ToolCategory;

export type ToolId =
  | 'image-to-pdf'
  | 'merge-pdf'
  | 'split-pdf'
  | 'pdf-to-images'
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'pptx-to-pdf'
  | 'compress-image'
  | 'resize-image'
  | 'convert-image'
  | 'rotate-flip'
  | 'photo-editor'
  | 'background-remover'
  | 'picture-to-logo'
  | 'qr-generator'
  | 'qr-scanner'
  | 'word-counter'
  | 'case-converter'
  | 'text-cleaner'
  | 'percentage-calc'
  | 'age-calculator'
  | 'bmi-calculator'
  | 'loan-emi'
  | 'discount-calculator'
  | 'unit-converter'
  | 'password-generator'
  | 'color-palette'
  | 'stopwatch-timer'
  | 'focus-timer'
  | 'pdf-editor';

export type NavTab = 'home' | 'tools' | 'favourites' | 'settings';

export type SettingsPage = 'main' | 'privacy' | 'terms' | 'about';

export type ThemeMode = 'dark' | 'light';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  description: string;
  category: ToolCategory;
  popular?: boolean;
  fileTool?: boolean;
  accent: 'lime' | 'violet' | 'cyan';
  keywords: string[];
}

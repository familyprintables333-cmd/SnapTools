import React, { useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { TOOL_MAP } from './data/toolsRegistry';
import { FilterCategory, NavTab, ThemeMode, ToolId } from './types/tools';
import { DesktopRail, MobileBottomNav, MobileHeader } from './components/Navigation';
import { HomeView } from './components/HomeView';
import { SettingsView } from './components/SettingsView';
import { ToolShell } from './components/ToolShell';
import { useOnlineStatus } from './hooks/useOnlineStatus';

// PDF & Documents
import { ImageToPdfTool } from './tools/pdf/ImageToPdfTool';
import { MergePdfTool } from './tools/pdf/MergePdfTool';
import { SplitPdfTool } from './tools/pdf/SplitPdfTool';
import { PdfToImagesTool } from './tools/pdf/PdfToImagesTool';
import { WordToPdfTool } from './tools/pdf/WordToPdfTool';
import { ExcelToPdfTool } from './tools/pdf/ExcelToPdfTool';
import { PptxToPdfTool } from './tools/pdf/PptxToPdfTool';

// Image
import { CompressImageTool } from './tools/image/CompressImageTool';
import { ResizeImageTool } from './tools/image/ResizeImageTool';
import { ConvertImageTool } from './tools/image/ConvertImageTool';
import { RotateFlipTool } from './tools/image/RotateFlipTool';
import { PhotoEditorTool } from './tools/image/PhotoEditorTool';
import { BackgroundRemoverTool } from './tools/image/BackgroundRemoverTool';
import { PictureToLogoTool } from './tools/image/PictureToLogoTool';

// QR & Codes
import { QrGeneratorTool } from './tools/qr/QrGeneratorTool';
import { QrScannerTool } from './tools/qr/QrScannerTool';

// Text
import { WordCounterTool } from './tools/text/WordCounterTool';
import { CaseConverterTool } from './tools/text/CaseConverterTool';
import { TextCleanerTool } from './tools/text/TextCleanerTool';

// Calculators
import { PercentageCalculatorTool } from './tools/calculators/PercentageCalculatorTool';
import { AgeCalculatorTool } from './tools/calculators/AgeCalculatorTool';
import { BmiCalculatorTool } from './tools/calculators/BmiCalculatorTool';
import { LoanEmiTool } from './tools/calculators/LoanEmiTool';
import { DiscountCalculatorTool } from './tools/calculators/DiscountCalculatorTool';

// Generators
import { UnitConverterTool } from './tools/generators/UnitConverterTool';
import { PasswordGeneratorTool } from './tools/generators/PasswordGeneratorTool';
import { ColorPaletteTool } from './tools/generators/ColorPaletteTool';

// Daily
import { StopwatchTimerTool } from './tools/daily/StopwatchTimerTool';
import { FocusTimerTool } from './tools/daily/FocusTimerTool';

const STORAGE_THEME = 'snaptools_theme';
const STORAGE_FAVS = 'snaptools_favourites';
const STORAGE_RECENT = 'snaptools_recent';

function readJsonArray<T extends string>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function renderToolComponent(id: ToolId): React.ReactNode {
  switch (id) {
    case 'image-to-pdf':
      return <ImageToPdfTool />;
    case 'merge-pdf':
      return <MergePdfTool />;
    case 'split-pdf':
      return <SplitPdfTool />;
    case 'pdf-to-images':
      return <PdfToImagesTool />;
    case 'word-to-pdf':
      return <WordToPdfTool />;
    case 'excel-to-pdf':
      return <ExcelToPdfTool />;
    case 'pptx-to-pdf':
      return <PptxToPdfTool />;
    case 'compress-image':
      return <CompressImageTool />;
    case 'resize-image':
      return <ResizeImageTool />;
    case 'convert-image':
      return <ConvertImageTool />;
    case 'rotate-flip':
      return <RotateFlipTool />;
    case 'photo-editor':
      return <PhotoEditorTool />;
    case 'background-remover':
      return <BackgroundRemoverTool />;
    case 'picture-to-logo':
      return <PictureToLogoTool />;
    case 'qr-generator':
      return <QrGeneratorTool />;
    case 'qr-scanner':
      return <QrScannerTool />;
    case 'word-counter':
      return <WordCounterTool />;
    case 'case-converter':
      return <CaseConverterTool />;
    case 'text-cleaner':
      return <TextCleanerTool />;
    case 'percentage-calc':
      return <PercentageCalculatorTool />;
    case 'age-calculator':
      return <AgeCalculatorTool />;
    case 'bmi-calculator':
      return <BmiCalculatorTool />;
    case 'loan-emi':
      return <LoanEmiTool />;
    case 'discount-calculator':
      return <DiscountCalculatorTool />;
    case 'unit-converter':
      return <UnitConverterTool />;
    case 'password-generator':
      return <PasswordGeneratorTool />;
    case 'color-palette':
      return <ColorPaletteTool />;
    case 'stopwatch-timer':
      return <StopwatchTimerTool />;
    case 'focus-timer':
      return <FocusTimerTool />;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeToolId, setActiveToolId] = useState<ToolId | null>(() => {
    const hash = window.location.hash;
    if (hash.startsWith('#tool=')) {
      const candidate = hash.slice(6) as ToolId;
      if (TOOL_MAP[candidate]) return candidate;
    }
    return null;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('All');
  const [favourites, setFavourites] = useState<ToolId[]>(() =>
    readJsonArray<ToolId>(STORAGE_FAVS).filter((id) => Boolean(TOOL_MAP[id]))
  );
  const [recentIds, setRecentIds] = useState<ToolId[]>(() =>
    readJsonArray<ToolId>(STORAGE_RECENT).filter((id) => Boolean(TOOL_MAP[id]))
  );

  // Sync theme to <html> and localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0F19' : '#F6F7FB');
    }
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FAVS, JSON.stringify(favourites));
    } catch {
      // Ignore
    }
  }, [favourites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECENT, JSON.stringify(recentIds));
    } catch {
      // Ignore
    }
  }, [recentIds]);

  // Record tool in Recently Used even when opened from a direct #tool=... link or hashchange
  useEffect(() => {
    if (!activeToolId) return;
    setRecentIds((prev) => {
      if (prev[0] === activeToolId) return prev;
      return [activeToolId, ...prev.filter((item) => item !== activeToolId)].slice(0, 6);
    });
  }, [activeToolId]);

  // Handle browser / Android WebView back button via hash changes
  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#tool=')) {
        const candidate = hash.slice(6) as ToolId;
        if (TOOL_MAP[candidate]) {
          setActiveToolId(candidate);
          return;
        }
      }
      setActiveToolId(null);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const openTool = useCallback((id: ToolId) => {
    setActiveToolId(id);
    window.location.hash = `tool=${id}`;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const closeTool = useCallback(() => {
    setActiveToolId(null);
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleSelectTab = useCallback((tab: NavTab) => {
    setActiveToolId(null);
    setActiveTab(tab);
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const toggleFavourite = useCallback((id: ToolId) => {
    setFavourites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  }, []);

  const activeTool = activeToolId ? TOOL_MAP[activeToolId] : null;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F7FB] text-[#111827] dark:bg-[#0B0F19] dark:text-[#F8FAFC] transition-colors duration-150">
      {/* Desktop Left Rail */}
      <DesktopRail
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        theme={theme}
        onToggleTheme={toggleTheme}
        favouritesCount={favourites.length}
      />

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {!activeTool && (
          <MobileHeader
            onSelectHome={() => handleSelectTab('home')}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-24 lg:pb-10">
          {activeTool ? (
            <ToolShell
              tool={activeTool}
              isFavourite={favourites.includes(activeTool.id)}
              onToggleFavourite={() => toggleFavourite(activeTool.id)}
              onBack={closeTool}
            >
              {renderToolComponent(activeTool.id)}
            </ToolShell>
          ) : activeTab === 'settings' ? (
            <SettingsView
              theme={theme}
              onToggleTheme={toggleTheme}
              favouritesCount={favourites.length}
              recentCount={recentIds.length}
              onClearFavourites={() => setFavourites([])}
              onClearRecent={() => setRecentIds([])}
            />
          ) : (
            <HomeView
              mode={activeTab}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              favourites={favourites}
              recentIds={recentIds}
              onOpenTool={openTool}
              onToggleFavourite={toggleFavourite}
              onNavigateTab={handleSelectTab}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      {/* Offline Awareness Toast */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 left-4 z-50 inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/95 px-3.5 py-2 text-xs font-semibold text-[#0B0F19] shadow-lg"
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>You are offline — tools still work on your device</span>
        </div>
      )}
    </div>
  );
}

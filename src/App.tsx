import React, { useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { TOOL_MAP } from './data/toolsRegistry';
import { FilterCategory, NavTab, ThemeMode, ToolId } from './types/tools';
import { DesktopRail, MobileBottomNav, MobileHeader } from './components/Navigation';
import { HomeView } from './components/HomeView';
import { SettingsView } from './components/SettingsView';
import { ToolShell } from './components/ToolShell';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { adService, notifyAdEvent } from './services/adService';
import { AppOpenAdModal } from './components/AppOpenAdModal';
import { InterstitialAdModal } from './components/InterstitialAdModal';
import { CookieConsent } from './components/CookieConsent';

// PDF & Documents
const ImageToPdfTool = React.lazy(() => import('./tools/pdf/ImageToPdfTool').then((m) => ({ default: m.ImageToPdfTool })));
const MergePdfTool = React.lazy(() => import('./tools/pdf/MergePdfTool').then((m) => ({ default: m.MergePdfTool })));
const SplitPdfTool = React.lazy(() => import('./tools/pdf/SplitPdfTool').then((m) => ({ default: m.SplitPdfTool })));
const PdfToImagesTool = React.lazy(() => import('./tools/pdf/PdfToImagesTool').then((m) => ({ default: m.PdfToImagesTool })));
const WordToPdfTool = React.lazy(() => import('./tools/pdf/WordToPdfTool').then((m) => ({ default: m.WordToPdfTool })));
const ExcelToPdfTool = React.lazy(() => import('./tools/pdf/ExcelToPdfTool').then((m) => ({ default: m.ExcelToPdfTool })));
const PptxToPdfTool = React.lazy(() => import('./tools/pdf/PptxToPdfTool').then((m) => ({ default: m.PptxToPdfTool })));
const PdfEditorTool = React.lazy(() => import('./tools/pdf/PdfEditorTool').then((m) => ({ default: m.PdfEditorTool })));

// Image
const CompressImageTool = React.lazy(() => import('./tools/image/CompressImageTool').then((m) => ({ default: m.CompressImageTool })));
const ResizeImageTool = React.lazy(() => import('./tools/image/ResizeImageTool').then((m) => ({ default: m.ResizeImageTool })));
const ConvertImageTool = React.lazy(() => import('./tools/image/ConvertImageTool').then((m) => ({ default: m.ConvertImageTool })));
const RotateFlipTool = React.lazy(() => import('./tools/image/RotateFlipTool').then((m) => ({ default: m.RotateFlipTool })));
const PhotoEditorTool = React.lazy(() => import('./tools/image/PhotoEditorTool').then((m) => ({ default: m.PhotoEditorTool })));
const BackgroundRemoverTool = React.lazy(() => import('./tools/image/BackgroundRemoverTool').then((m) => ({ default: m.BackgroundRemoverTool })));
const PictureToLogoTool = React.lazy(() => import('./tools/image/PictureToLogoTool').then((m) => ({ default: m.PictureToLogoTool })));

// QR & Codes
const QrGeneratorTool = React.lazy(() => import('./tools/qr/QrGeneratorTool').then((m) => ({ default: m.QrGeneratorTool })));
const QrScannerTool = React.lazy(() => import('./tools/qr/QrScannerTool').then((m) => ({ default: m.QrScannerTool })));

// Text
const WordCounterTool = React.lazy(() => import('./tools/text/WordCounterTool').then((m) => ({ default: m.WordCounterTool })));
const CaseConverterTool = React.lazy(() => import('./tools/text/CaseConverterTool').then((m) => ({ default: m.CaseConverterTool })));
const TextCleanerTool = React.lazy(() => import('./tools/text/TextCleanerTool').then((m) => ({ default: m.TextCleanerTool })));

// Calculators
const PercentageCalculatorTool = React.lazy(() => import('./tools/calculators/PercentageCalculatorTool').then((m) => ({ default: m.PercentageCalculatorTool })));
const AgeCalculatorTool = React.lazy(() => import('./tools/calculators/AgeCalculatorTool').then((m) => ({ default: m.AgeCalculatorTool })));
const BmiCalculatorTool = React.lazy(() => import('./tools/calculators/BmiCalculatorTool').then((m) => ({ default: m.BmiCalculatorTool })));
const LoanEmiTool = React.lazy(() => import('./tools/calculators/LoanEmiTool').then((m) => ({ default: m.LoanEmiTool })));
const DiscountCalculatorTool = React.lazy(() => import('./tools/calculators/DiscountCalculatorTool').then((m) => ({ default: m.DiscountCalculatorTool })));

// Generators
const UnitConverterTool = React.lazy(() => import('./tools/generators/UnitConverterTool').then((m) => ({ default: m.UnitConverterTool })));
const PasswordGeneratorTool = React.lazy(() => import('./tools/generators/PasswordGeneratorTool').then((m) => ({ default: m.PasswordGeneratorTool })));
const ColorPaletteTool = React.lazy(() => import('./tools/generators/ColorPaletteTool').then((m) => ({ default: m.ColorPaletteTool })));

// Daily
const StopwatchTimerTool = React.lazy(() => import('./tools/daily/StopwatchTimerTool').then((m) => ({ default: m.StopwatchTimerTool })));
const FocusTimerTool = React.lazy(() => import('./tools/daily/FocusTimerTool').then((m) => ({ default: m.FocusTimerTool })));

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

export function parseToolFromLocation(): ToolId | null {
  if (typeof window === 'undefined') return null;

  try {
    // 1. Search Query Parameters
    const searchParams = new URLSearchParams(window.location.search);
    const hashFirst = window.location.hash.replace(/^#/, ''); if (hashFirst.startsWith('tool=')) { const c = hashFirst.slice(5) as ToolId; if (TOOL_MAP[c]) return c; } const directTool = searchParams.get('tool');
    if (directTool && TOOL_MAP[directTool as ToolId]) {
      return directTool as ToolId;
    }
    const appParams = searchParams.get('appParams');
    if (appParams) {
      const match = appParams.match(/tool=([a-z0-9-]+)/i);
      if (match && TOOL_MAP[match[1] as ToolId]) {
        return match[1] as ToolId;
      }
      try {
        const parsed = JSON.parse(appParams);
        if (parsed.tool && TOOL_MAP[parsed.tool as ToolId]) {
          return parsed.tool as ToolId;
        }
      } catch {
        // Continue
      }
    }
  } catch {
    // Ignore
  }

  try {
    // 2. Hash parameter formats (#tool=xyz or #appParams=tool=xyz)
    const hash = window.location.hash.replace(/^#/, '');
    if (hash.startsWith('tool=')) {
      const candidate = hash.slice(5) as ToolId;
      if (TOOL_MAP[candidate]) return candidate;
    }
    const hashParams = new URLSearchParams(hash);
    const hashTool = hashParams.get('tool');
    if (hashTool && TOOL_MAP[hashTool as ToolId]) {
      return hashTool as ToolId;
    }
    const hashAppParams = hashParams.get('appParams');
    if (hashAppParams) {
      const match = hashAppParams.match(/tool=([a-z0-9-]+)/i);
      if (match && TOOL_MAP[match[1] as ToolId]) {
        return match[1] as ToolId;
      }
    }
  } catch {
    // Ignore
  }

  return null;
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
    case 'pdf-editor':
      return <PdfEditorTool />;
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

  const [adState, setAdState] = useState<{
    showAppOpen: boolean;
    showInterstitial: boolean;
    interstitialContext?: 'download' | 'return_home';
  }>({
    showAppOpen: false,
    showInterstitial: false,
  });

  useEffect(() => {
    return adService.subscribe((state) => {
      setAdState(state);
    });
  }, []);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [activeToolId, setActiveToolId] = useState<ToolId | null>(() => parseToolFromLocation());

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

  // Remember recently opened tools for Settings count
  useEffect(() => {
    if (!activeToolId) return;
    setRecentIds((prev) => {
      if (prev[0] === activeToolId) return prev;
      return [activeToolId, ...prev.filter((item) => item !== activeToolId)].slice(0, 6);
    });
  }, [activeToolId]);

  // Handle browser / Android WebView back button & deep link changes via hash & popstate
  useEffect(() => {
    const onLocationChange = () => {
      const targetTool = parseToolFromLocation();
      setActiveToolId(targetTool);
    };
    window.addEventListener('hashchange', onLocationChange);
    window.addEventListener('popstate', onLocationChange);
    return () => {
      window.removeEventListener('hashchange', onLocationChange);
      window.removeEventListener('popstate', onLocationChange);
    };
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
    // Natural break: user returns to home from a tool
    notifyAdEvent('return_home');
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
              <React.Suspense fallback={<p className="py-10 text-center text-sm text-[#64748B]">Loading tool…</p>}>{renderToolComponent(activeTool.id)}</React.Suspense>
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

          {/* Footer Credit Line */}
          <footer className="mt-10 text-center space-y-2 font-sans">
            <img
              src="/assets/aistudio/zeenix-logo-circular-profile_8105af0f.png"
              alt="Zeenix Technologies"
              className="w-11 h-11 rounded-full object-cover mx-auto mb-3 shadow-sm ring-1 ring-black/10 dark:ring-white/10"
            />
            <p className="font-display text-base font-extrabold tracking-tight text-[#111827] dark:text-[#F8FAFC]">SnapTools</p>
            <p className="text-[13px] font-medium leading-relaxed text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto">
              SnapTools is a free all-in-one tools app with 30 smart tools for PDFs, images, QR codes and everyday tasks, all in one place.
            </p>
            <p className="font-display text-[13px] font-semibold space-x-5 pt-1">
              <a href="/privacy.html" className="underline decoration-1 underline-offset-4 text-[#475569] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:text-white">Privacy Policy</a>
              <a href="/terms.html" className="underline decoration-1 underline-offset-4 text-[#475569] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:text-white">Terms &amp; Conditions</a>
            </p>
            <p className="text-xs font-medium leading-relaxed text-[#64748B] dark:text-[#94A3B8]/80 pt-1">
              © 2026 Zeenix Technologies — Innovating Beyond Limits.
            </p>
            <div aria-label="Zeenix Technologies on social media" className="flex flex-wrap items-center justify-center gap-3 pt-2 text-[#64748B] dark:text-[#94A3B8]"><a href="https://www.instagram.com/zeenix_technologies/" target="_blank" rel="noreferrer" aria-label="Zeenix Technologies on Instagram" title="Instagram" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-500/50 text-inherit no-underline"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg></a><a href="https://www.facebook.com/profile.php?id=61597232351770" target="_blank" rel="noopener noreferrer" aria-label="Zeenix Technologies on Facebook" title="Facebook" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-500/50"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a><span aria-label="YouTube" title="YouTube" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-500/50"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3z"/></svg></span><span aria-label="Twitter / X" title="Twitter / X" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-500/50"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></span></div><p className="text-xs font-medium leading-relaxed text-[#64748B] dark:text-[#94A3B8]/80">
              Worldwide: United States of America, United Kingdom, Canada, Australia, Brazil, Turkey.
            </p>
          </footer>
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
          <span>You are offline. Previously loaded tools may still work; ads, updates and first-time downloads need internet.</span>
        </div>
      )}
      {/* Full-Screen Ad Modals */}
      <AppOpenAdModal
        isOpen={adState.showAppOpen}
        onClose={() => adService.closeAppOpen()}
      />
      <CookieConsent />
      <InterstitialAdModal
        isOpen={adState.showInterstitial}
        onClose={() => adService.closeInterstitial()}
        context={adState.interstitialContext}
      />
    </div>
  );
}

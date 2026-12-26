import React, { useMemo } from 'react';
import {
  ArrowRight,
  Heart,
  LayoutGrid,
  MousePointerClick,
  Sparkles,
  Wand2,
  Zap,
} from 'lucide-react';
import { CATEGORIES, TOOLS_REGISTRY } from '../data/toolsRegistry';
import { FilterCategory, NavTab, ToolCategory, ToolId } from '../types/tools';
import { ToolCard } from './ToolCard';
import { AdBannerSlot } from './AdBannerSlot';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  mode: Extract<NavTab, 'home' | 'tools' | 'favourites'>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: FilterCategory;
  onCategoryChange: (c: FilterCategory) => void;
  favourites: ToolId[];
  recentIds: ToolId[];
  onOpenTool: (id: ToolId) => void;
  onToggleFavourite: (id: ToolId) => void;
  onNavigateTab: (tab: NavTab) => void;
}

const ORDERED_CATEGORIES = CATEGORIES.filter(
  (c): c is ToolCategory => c !== 'All'
);

const WHY = [
  {
    icon: Sparkles,
    title: 'Free, no sign-up',
    text: 'Open SnapTools and start straight away. Every one of the 30 tools is free to use, with no account and no payment. There is nothing to install and no trial that runs out halfway through a job. Whether you need to merge PDF files for work, make a QR code for a poster, or check a loan payment at home, you can open the tool, do the task, and get on with your day.',
  },
  {
    icon: LayoutGrid,
    title: 'Everything in one place',
    text: 'PDFs, images, QR codes, calculators and daily helpers live together, so you never need five different apps. Edit a PDF in the morning, compress an image for an email at lunch, then count the words in a document later on, all from the same place. Your recent tools stay close at hand, which saves hunting through bookmarks when the same job comes up again.',
  },
  {
    icon: Heart,
    title: 'Made for your phone',
    text: 'Big, clear buttons, fast loading and a Favourites tab to pin the tools you reach for most. Pages stay readable on a small screen, so removing a background from a photo or scanning a document does not turn into a struggle with tiny controls. Save the tools you use every week and they will be waiting for you next time you open the app.',
  },
];

const STEPS = [
  { icon: LayoutGrid, title: 'Find your tool', text: 'Head to the Tools section and look through the groups, from PDF documents and images to QR codes and calculators. If you already know what you need, the search box at the top takes you there in seconds, and Favourites keeps your regular tools one tap away.' },
  { icon: MousePointerClick, title: 'Open your tool', text: 'Tap a tool in the Tools section and add your file or type your text. Each tool keeps its options on one simple screen, so you can split a PDF, resize a photo, or generate a strong password without digging through menus. Change a setting and you can see the result before you save anything.' },
  { icon: Zap, title: 'Download your result', text: 'Save the finished file or copy the result in a couple of taps. Download the edited PDF, share the image you cleaned up, or paste the text wherever it needs to go. If you are not happy with the first try, go back, adjust the options, and make a fresh copy in moments.' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  mode,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  favourites,
  onOpenTool,
  onToggleFavourite,
  onNavigateTab,
}) => {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTools = useMemo(() => {
    return TOOLS_REGISTRY.filter((tool) => {
      if (mode === 'favourites' && !favourites.includes(tool.id)) return false;
      if (mode === 'tools' && selectedCategory !== 'All' && tool.category !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      return (
        tool.name.toLowerCase().includes(normalizedQuery) ||
        tool.description.toLowerCase().includes(normalizedQuery) ||
        tool.category.toLowerCase().includes(normalizedQuery) ||
        tool.keywords.some((kw) => kw.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [mode, favourites, selectedCategory, normalizedQuery]);

  const categorizedSections = useMemo(
    () =>
      ORDERED_CATEGORIES.map((category) => ({
        category,
        slug: category.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        tools: TOOLS_REGISTRY.filter((t) => t.category === category),
      })),
    []
  );

  /* ------------------------------ HOME / FRONT ------------------------------ */
  if (mode === 'home') {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-10">
        {/* Hero */}
        <section
          aria-label="Welcome to SnapTools"
          className="relative overflow-hidden rounded-[28px] border border-black/8 dark:border-white/8 bg-gradient-to-br from-white via-[#F6F7FB] to-[#EEF6D8] dark:from-[#151B2D] dark:via-[#10182B] dark:to-[#0B0F19] p-6 sm:p-10 shadow-sm"
        >
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gradient-to-br from-[#C6F135]/25 via-[#7C5CFF]/15 to-transparent blur-2xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-20 -bottom-28 h-64 w-64 rounded-full bg-gradient-to-tr from-[#22D3EE]/20 to-transparent blur-2xl" />
          <div className="relative max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#C6F135]/25 dark:bg-[#C6F135]/15 px-3 py-1 text-xs font-semibold text-[#3F6212] dark:text-[#C6F135]">
              <Wand2 className="w-3.5 h-3.5" /> 30 free tools · No sign-up
            </p>
            <h1 className="mt-4 font-display text-3xl sm:text-5xl font-extrabold text-[#111827] dark:text-[#F8FAFC] tracking-tight text-balance">
              SnapTools — 30 Free Tools, One Simple App
            </h1>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              SnapTools brings your everyday essentials together: a free pdf editor and qr code
              generator, a background remover and image compressor for photos, image to pdf and
              jpg to pdf converters, a split pdf tool, a secure password generator and a handy
              unit converter — all free, with no sign-up, for students, offices and creators
              everywhere.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigateTab('tools')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[#C6F135] px-6 py-3 text-sm font-bold text-[#0B0F19] shadow-sm transition hover:brightness-95 cursor-pointer"
              >
                Explore All 30 Tools <ArrowRight className="w-4 h-4" />
              </button>
              <PWAInstallButton compact />
            </div>
            <dl className="mt-8 grid grid-cols-3 max-w-md gap-4 text-center sm:text-left">
              {[
                ['30', 'Free tools'],
                ['7', 'Categories'],
                ['0', 'Sign-up needed'],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="sr-only">{label}</dt>
                  <dd className="font-display text-2xl font-extrabold text-[#111827] dark:text-[#F8FAFC]">{value}</dd>
                  <dd className="text-xs text-[#64748B] dark:text-[#94A3B8]">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Why SnapTools */}
        <section aria-labelledby="why-snaptools" className="space-y-4">
          <h2 id="why-snaptools" className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
            Why SnapTools
          </h2>
          <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
            {WHY.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 shadow-sm">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C6F135]/25 dark:bg-[#C6F135]/15 text-[#4D7C0F] dark:text-[#C6F135]">
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC]">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-it-works" className="space-y-4">
          <h2 id="how-it-works" className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
            How It Works
          </h2>
          <ol className="grid gap-3 sm:gap-4 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 shadow-sm">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0B0F19] dark:bg-[#C6F135] font-display text-sm font-extrabold text-[#C6F135] dark:text-[#0B0F19]">
                  {i + 1}
                </span>
                <h3 className="mt-3 flex items-center gap-2 font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  <Icon className="w-4 h-4 text-[#4D7C0F] dark:text-[#C6F135]" /> {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* 3D illustration banner */}
        <section aria-label="SnapTools 3D illustration" className="overflow-hidden rounded-[28px] border border-black/8 dark:border-white/8 shadow-sm">
          <img
            src="/snaptools-3d-banner.jpg"
            alt="Colourful 3D illustration of SnapTools for PDFs, images, QR codes and everyday tools"
            className="block h-auto w-full object-cover"
            loading="lazy"
          />
        </section>

        <AdBannerSlot />
      </div>
    );
  }

  /* --------------------------- TOOLS / FAVOURITES --------------------------- */
  const isFiltering = normalizedQuery.length > 0 || (mode === 'tools' && selectedCategory !== 'All');
  const showGroupedByCategory = mode === 'tools' && !isFiltering;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <section className="space-y-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] dark:text-[#F8FAFC] tracking-tight">
            {mode === 'favourites' ? 'Favourites' : 'All Tools'}
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {mode === 'favourites'
              ? 'Tools you saved for quick access.'
              : 'All 30 free tools in one place, from a pdf editor free to use and a qr code generator to a background remover and image compressor.'}
          </p>
        </div>
      </section>

      {showGroupedByCategory ? (
        <div className="space-y-8">
          {categorizedSections.map(({ category, slug, tools }) => (
            <section key={category} aria-labelledby={`section-cat-${slug}`} className="space-y-3.5 sm:space-y-4">
              <h2 id={`section-cat-${slug}`} className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {category}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {tools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} isFavourite={favourites.includes(tool.id)} onOpen={onOpenTool} onToggleFavourite={onToggleFavourite} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section aria-labelledby="section-all-tools" className="space-y-3.5 sm:space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 id="section-all-tools" className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC]">
              {mode === 'favourites' ? 'Saved Tools' : normalizedQuery ? `Matching Tools (${filteredTools.length})` : selectedCategory}
            </h2>
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {filteredTools.length} {filteredTools.length === 1 ? 'tool' : 'tools'}
            </span>
          </div>
          {filteredTools.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {filteredTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} isFavourite={favourites.includes(tool.id)} onOpen={onOpenTool} onToggleFavourite={onToggleFavourite} />
              ))}
            </div>
          ) : (
            <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white/80 dark:bg-[#151B2D]/80 p-8 text-center">
              <p className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                {mode === 'favourites' && favourites.length === 0 ? 'No saved tools yet' : 'No matching tools'}
              </p>
              <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
                {mode === 'favourites' && favourites.length === 0
                  ? 'Tap the heart on any tool card to pin it here.'
                  : 'Try another search word, or clear the search to see every tool again.'}
              </p>
              <div className="mt-5 flex justify-center gap-3">
                {mode === 'favourites' && favourites.length === 0 ? (
                  <button type="button" onClick={() => onNavigateTab('tools')} className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer">
                    See All Tools
                  </button>
                ) : (
                  <button type="button" onClick={() => { onSearchChange(''); onCategoryChange('All'); }} className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer">
                    Clear Filters
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      <AdBannerSlot />
    </div>
  );
};

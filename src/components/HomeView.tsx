import React, { useMemo } from 'react';
import { Search, ShieldCheck, X } from 'lucide-react';
import { CATEGORIES, TOOLS_REGISTRY, TOOL_MAP } from '../data/toolsRegistry';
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

export const HomeView: React.FC<HomeViewProps> = ({
  mode,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  favourites,
  recentIds,
  onOpenTool,
  onToggleFavourite,
  onNavigateTab,
}) => {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTools = useMemo(() => {
    return TOOLS_REGISTRY.filter((tool) => {
      if (mode === 'favourites' && !favourites.includes(tool.id)) {
        return false;
      }
      if (selectedCategory !== 'All' && tool.category !== selectedCategory) {
        return false;
      }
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

  const favouriteTools = useMemo(
    () => favourites.map((id) => TOOL_MAP[id]).filter(Boolean),
    [favourites]
  );

  const recentTools = useMemo(
    () => recentIds.map((id) => TOOL_MAP[id]).filter(Boolean),
    [recentIds]
  );

  const isFiltering = normalizedQuery.length > 0 || selectedCategory !== 'All';
  const showGroupedByCategory = mode !== 'favourites' && !isFiltering;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      {/* Hero Header (Home) or Section Header */}
      {mode === 'home' ? (
        <section
          aria-label="Welcome"
          className="relative overflow-hidden rounded-[24px] border border-black/8 dark:border-white/8 bg-white/95 dark:bg-[#151B2D]/95 p-6 sm:p-8 shadow-sm"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-gradient-to-br from-[#C6F135]/18 via-[#7C5CFF]/12 to-transparent blur-2xl"
          />
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#4D7C0F] dark:text-[#C6F135] tracking-wide">
                29 free tools · No sign-up
              </p>
              <h1 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-[#111827] dark:text-[#F8FAFC] tracking-tight text-balance">
                SnapTools
              </h1>
              <p className="mt-2 text-base text-[#475569] dark:text-[#94A3B8]">
                Free tools for PDFs, images, QR codes, text, and quick math — all running in your browser.
              </p>
              <p className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#0E7490] dark:text-[#22D3EE]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Your files stay on your device.</span>
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <PWAInstallButton compact />
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative mt-6">
            <label htmlFor="snaptools-search" className="sr-only">
              Search all 29 tools
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B] dark:text-[#94A3B8]" />
            <input
              id="snaptools-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search all 29 tools (PDF, QR, BMI...)"
              className={`w-full min-h-[48px] rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] pl-11 ${
                searchQuery ? 'pr-11' : 'pr-4'
              } py-3 text-sm sm:text-base text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C6F135] transition-colors`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] dark:text-[#F8FAFC] tracking-tight">
                {mode === 'favourites' ? 'Favourites' : 'All Tools'}
              </h1>
              <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
                {mode === 'favourites'
                  ? 'Tools you saved for quick access.'
                  : 'All 29 tools run right in your browser.'}
              </p>
            </div>
          </div>

          <div className="relative">
            <label htmlFor="snaptools-directory-search" className="sr-only">
              Filter tools
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B] dark:text-[#94A3B8]" />
            <input
              id="snaptools-directory-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search tools by name or keyword..."
              className={`w-full min-h-[48px] rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151B2D] pl-11 ${
                searchQuery ? 'pr-11' : 'pr-4'
              } py-3 text-sm text-[#111827] dark:text-[#F8FAFC] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:border-[#C6F135] transition-colors`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-[#94A3B8]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>
      )}

      {/* Category Filter Chips */}
      {mode !== 'favourites' && (
        <nav aria-label="Tool categories" className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onCategoryChange(category)}
                aria-pressed={active}
                className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#C6F135] text-[#0B0F19] font-semibold shadow-sm'
                    : 'border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] text-[#475569] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:border-black/20 dark:hover:border-white/20'
                }`}
              >
                {category}
              </button>
            );
          })}
        </nav>
      )}

      {/* Home Unfiltered Sections: Favourites & Recently Used */}
      {mode === 'home' && !isFiltering && (
        <>
          {favouriteTools.length > 0 && (
            <section aria-labelledby="section-favourites" className="space-y-3.5 sm:space-y-4">
              <div className="flex items-baseline justify-between">
                <h2
                  id="section-favourites"
                  className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC]"
                >
                  Favourites
                </h2>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {favouriteTools.length} saved
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {favouriteTools.map((tool) => (
                  <ToolCard
                    key={tool.id}
                    tool={tool}
                    isFavourite={true}
                    onOpen={onOpenTool}
                    onToggleFavourite={onToggleFavourite}
                  />
                ))}
              </div>
            </section>
          )}

          {recentTools.length > 0 && (
            <section aria-labelledby="section-recent" className="space-y-3.5 sm:space-y-4">
              <div className="flex items-baseline justify-between">
                <h2
                  id="section-recent"
                  className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC]"
                >
                  Recently Used
                </h2>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  Last {recentTools.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {recentTools.map((tool) => (
                  <ToolCard
                    key={tool.id}
                    tool={tool}
                    isFavourite={favourites.includes(tool.id)}
                    onOpen={onOpenTool}
                    onToggleFavourite={onToggleFavourite}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Categorized Sections (Default Home & Tools view) OR Filtered/Favourites Grid */}
      {showGroupedByCategory ? (
        <div className="space-y-8">
          {categorizedSections.map(({ category, slug, tools }) => (
            <section
              key={category}
              aria-labelledby={`section-cat-${slug}`}
              className="space-y-3.5 sm:space-y-4"
            >
              <div className="flex items-baseline justify-between">
                <h2
                  id={`section-cat-${slug}`}
                  className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC]"
                >
                  {category}
                </h2>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {tools.length} {tools.length === 1 ? 'tool' : 'tools'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {tools.map((tool) => (
                  <ToolCard
                    key={tool.id}
                    tool={tool}
                    isFavourite={favourites.includes(tool.id)}
                    onOpen={onOpenTool}
                    onToggleFavourite={onToggleFavourite}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section aria-labelledby="section-all-tools" className="space-y-3.5 sm:space-y-4">
          <div className="flex items-baseline justify-between">
            <h2
              id="section-all-tools"
              className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC]"
            >
              {mode === 'favourites'
                ? 'Saved Tools'
                : normalizedQuery
                ? `Matching Tools (${filteredTools.length})`
                : selectedCategory}
            </h2>
            <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
              {filteredTools.length} {filteredTools.length === 1 ? 'tool' : 'tools'}
            </span>
          </div>

          {filteredTools.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {filteredTools.map((tool) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isFavourite={favourites.includes(tool.id)}
                  onOpen={onOpenTool}
                  onToggleFavourite={onToggleFavourite}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white/80 dark:bg-[#151B2D]/80 p-8 text-center">
              <p className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                {mode === 'favourites' && favourites.length === 0
                  ? 'No saved tools yet'
                  : 'No matching tools'}
              </p>
              <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
                {mode === 'favourites' && favourites.length === 0
                  ? 'Tap the heart on any tool card to pin it here.'
                  : 'Try another search word or clear the category filter.'}
              </p>
              <div className="mt-5 flex justify-center gap-3">
                {mode === 'favourites' && favourites.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('tools')}
                    className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
                  >
                    See All Tools
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      onCategoryChange('All');
                    }}
                    className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
                  >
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

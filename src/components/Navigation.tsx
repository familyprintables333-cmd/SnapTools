import React from 'react';
import { Grid, Heart, Home, Moon, Settings, Sun } from 'lucide-react';
import { NavTab, ThemeMode } from '../types/tools';
import { Logo } from './Logo';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  favouritesCount: number;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'tools', label: 'Tools', icon: Grid },
  { id: 'favourites', label: 'Favourites', icon: Heart },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const DesktopRail: React.FC<NavigationProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  favouritesCount,
}) => {
  return (
    <aside
      aria-label="Primary navigation"
      className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-black/8 dark:border-white/8 bg-white/90 dark:bg-[#0B0F19]/95 backdrop-blur-md p-5 justify-between"
    >
      <div className="space-y-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 text-left w-full rounded-2xl focus-visible:outline-2 focus-visible:outline-[#C6F135] cursor-pointer"
        >
          <Logo size={44} className="shrink-0" />
          <div>
            <span className="font-display text-lg font-extrabold text-[#111827] dark:text-[#F8FAFC] block leading-tight">
              SnapTools
            </span>
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8] block">
              Everyday Tools
            </span>
          </div>
        </button>

        {/* Nav Links */}
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4.5 h-4.5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'favourites' && favouritesCount > 0 && (
                  <span
                    className={`text-xs font-mono ${
                      active ? 'text-[#0B0F19]' : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {favouritesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls */}
      <div className="space-y-3 pt-4 border-t border-black/8 dark:border-white/8">
        <PWAInstallButton />
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-2xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#151B2D] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="w-4 h-4 text-[#7C5CFF]" />
            ) : (
              <Sun className="w-4 h-4 text-[#D97706]" />
            )}
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
          </span>
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Change</span>
        </button>
      </div>
    </aside>
  );
};

export const MobileHeader: React.FC<{
  onSelectHome: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}> = ({ onSelectHome, theme, onToggleTheme }) => {
  return (
    <header className="flex lg:hidden items-center justify-between gap-4 px-4 pt-4 pb-2">
      <button
        type="button"
        onClick={onSelectHome}
        className="flex items-center gap-2.5 min-h-[44px] text-left cursor-pointer"
      >
        <Logo size={40} className="shrink-0" />
        <span className="font-display text-xl font-extrabold text-[#111827] dark:text-[#F8FAFC] whitespace-nowrap">
          SnapTools
        </span>
      </button>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] text-[#111827] dark:text-[#F8FAFC]"
      >
        {theme === 'dark' ? (
          <Sun className="w-4.5 h-4.5 text-[#C6F135]" />
        ) : (
          <Moon className="w-4.5 h-4.5 text-[#7C5CFF]" />
        )}
      </button>
    </header>
  );
};

export const MobileBottomNav: React.FC<{
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-black/8 dark:border-white/8 bg-white/92 dark:bg-[#0B0F19]/92 backdrop-blur-md pb-safe"
    >
      <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                active
                  ? 'text-[#3F6212] dark:text-[#C6F135]'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

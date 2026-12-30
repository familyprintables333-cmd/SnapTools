import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Heart,
  History,
  Info,
  Moon,
  Shield,
  Sun,
} from 'lucide-react';
import { SettingsPage, ThemeMode } from '../types/tools';
import { Logo } from './Logo';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  favouritesCount: number;
  recentCount: number;
  onClearFavourites: () => void;
  onClearRecent: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onToggleTheme,
  favouritesCount,
  recentCount,
  onClearFavourites,
  onClearRecent,
}) => {
  const [subPage, setSubPage] = useState<SettingsPage>('main');
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 2500);
  };

  if (subPage !== 'main') {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-6">
        <button
          type="button"
          onClick={() => setSubPage('main')}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Settings</span>
        </button>

        <article className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 sm:p-8 space-y-4">
          {subPage === 'privacy' && (
            <>
              <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                Privacy Policy
              </h1>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                SnapTools runs directly in your browser. All PDF, image, QR, text, calculator, converter, and timer tools work on your device without an account.
              </p>
              <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC] pt-2">
                Files and Camera Access
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                Your files are not uploaded to any server. If you use the QR Scanner camera, frames are read in memory on your device and never saved or sent anywhere.
              </p>
              <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC] pt-2">
                Browser Storage
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                SnapTools saves your theme choice, favorites, recents and cookie choice in local storage until you clear site data; the cookie choice is asked again after 6 months. On the website, Google AdSense loads only if you accept cookies and may then use cookies and similar technologies for ads and measurement. In the Android app, Google AdMob may show App Open and Interstitial ads (no Rewarded ads). SnapTools does not request precise GPS location; ad partners may infer approximate location from IP address or device signals. See the Privacy Policy for retention details.
              </p><button type="button" className="mt-3 rounded-xl border border-[var(--border)] px-4 py-2 text-sm font-semibold" onClick={() => window.dispatchEvent(new Event('snaptools:cookie-reset'))}>Change cookie choices</button>
            </>
          )}

          {subPage === 'terms' && (
            <>
              <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                Terms of Use
              </h1>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                All 30 tools in SnapTools are free to use for personal, school, and everyday work.
              </p>
              <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC] pt-2">
                No Warranty
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                The tools and calculators (including loan, BMI, unit, and date results) are provided as-is. Please double-check important documents or financial figures before relying on them.
              </p>
              <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC] pt-2">
                Your Files
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                Because everything runs on your own device, you stay in full control of the files and text you open in SnapTools.
              </p>
            </>
          )}

          {subPage === 'about' && (
            <>
              <div className="flex items-center gap-4">
                <Logo size={52} />
                <div>
                  <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                    SnapTools
                  </h1>
                  <p className="text-xs text-[#3F6212] dark:text-[#C6F135]">
                    Version 1.0.0
                  </p>
                </div>
              </div>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed pt-2">
                SnapTools puts 30 everyday PDF, Office, image, QR, text, calculator, converter, and timer tools in one place in your browser.
              </p>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                SnapTools is free — no sign-up and no paid plans.
              </p>
            </>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111827] dark:text-[#F8FAFC] tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          Change your theme, clear saved lists, or read app details.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-[#C6F135]/50 bg-[#C6F135]/15 px-4 py-3 text-sm font-medium text-[#3F6212] dark:text-[#C6F135]"
        >
          {notice}
        </div>
      )}

      {/* Appearance & App */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] divide-y divide-black/8 dark:divide-white/8 overflow-hidden">
        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C5CFF]/15 text-[#5B21B6] dark:text-[#A78BFA]">
              {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div>
              <p className="font-display font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Theme
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Using {theme === 'dark' ? 'Dark' : 'Light'} mode
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C6F135] text-[#0B0F19] text-sm font-semibold hover:brightness-95 transition cursor-pointer shrink-0"
          >
            {theme === 'dark' ? 'Use Light' : 'Use Dark'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]">
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Saved Tools
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {favouritesCount} tool{favouritesCount === 1 ? '' : 's'} saved
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={favouritesCount === 0}
            onClick={() => {
              onClearFavourites();
              showNotice('Cleared saved tools.');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer shrink-0"
          >
            Clear Favourites
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22D3EE]/15 text-[#0E7490] dark:text-[#22D3EE]">
              <History className="w-5 h-5" />
            </div>
            <div>
              <p className="font-display font-semibold text-[#111827] dark:text-[#F8FAFC]">
                Recent Tools
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {recentCount} tool{recentCount === 1 ? '' : 's'} in history
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={recentCount === 0}
            onClick={() => {
              onClearRecent();
              showNotice('Cleared recent tools.');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer shrink-0"
          >
            Clear Recent
          </button>
        </div>
      </div>

      {/* Install PWA Card (shows automatically if installable or iOS) */}
      <PWAInstallButton />

      {/* Legal & About */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] divide-y divide-black/8 dark:divide-white/8 overflow-hidden">
        {[
          { id: 'privacy' as const, label: 'Privacy Policy', desc: 'How SnapTools handles your data', icon: Shield },
          { id: 'terms' as const, label: 'Terms of Use', desc: 'Free browser tools for everyday tasks', icon: FileText },
          { id: 'about' as const, label: 'About SnapTools', desc: 'Version 1.0.0', icon: Info },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.id}
              type="button"
              onClick={() => setSubPage(row.id)}
              className="w-full min-h-[56px] flex items-center justify-between gap-4 p-5 text-left hover:bg-black/3 dark:hover:bg-white/3 transition cursor-pointer"
            >
              <div className="flex items-center gap-3.5">
                <Icon className="w-5 h-5 text-[#64748B] dark:text-[#94A3B8]" />
                <div>
                  <p className="font-display font-semibold text-[#111827] dark:text-[#F8FAFC]">
                    {row.label}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{row.desc}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#94A3B8]" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

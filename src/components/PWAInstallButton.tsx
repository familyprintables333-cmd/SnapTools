import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold transition-transform active:scale-[0.98] hover:brightness-95 cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-3.5 py-2 text-xs' : 'w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151B2D] text-[#111827] dark:text-[#F8FAFC] font-medium transition-colors hover:border-[#C6F135]/60 cursor-pointer whitespace-nowrap shrink-0 ${
            compact ? 'px-3.5 py-2 text-xs' : 'w-full px-4 py-2.5 text-sm'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0 text-[#7C5CFF]" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-[24px] border border-black/10 dark:border-white/10 bg-white dark:bg-[#151B2D] p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-4">
                <h3
                  id="ios-install-title"
                  className="font-display text-lg font-bold text-[#111827] dark:text-[#F8FAFC]"
                >
                  Install SnapTools
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#64748B] dark:text-[#94A3B8] hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#475569] dark:text-[#94A3B8]">
                <li>1. Tap <strong className="text-[#111827] dark:text-[#F8FAFC]">Share</strong> in Safari.</li>
                <li>2. Scroll down and tap <strong className="text-[#111827] dark:text-[#F8FAFC]">Add to Home Screen</strong>.</li>
                <li>3. Tap <strong className="text-[#111827] dark:text-[#F8FAFC]">Add</strong> to keep SnapTools on your home screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition"
              >
                OK
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

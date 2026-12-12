import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { adsConfig } from '../config/adsConfig';

interface AppOpenAdModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AppOpenAdModal: React.FC<AppOpenAdModalProps> = ({ isOpen, onClose }) => {
  const adPushedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      adPushedRef.current = false;
      return;
    }
    // Attempt to request AdMob / AdSense slot rendering safely
    try {
      if (!adPushedRef.current && typeof window !== 'undefined') {
        const adsbygoogle = (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle;
        if (Array.isArray(adsbygoogle)) {
          adsbygoogle.push({});
          adPushedRef.current = true;
        }
      }
    } catch {
      // Ad blocker or network failure: never throw or block app
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Advertisement"
      className="fixed inset-0 z-[100] flex flex-col bg-[#0B0F19] text-[#F8FAFC] select-none"
    >
      {/* Top Bar with Ad Badge and Skip Button */}
      <header className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#151B2D]">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-[#C6F135] px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#0B0F19] uppercase">
            Ad
          </span>
          <span className="text-xs text-[#94A3B8]">App Open Advertisement</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition cursor-pointer"
        >
          <span>Continue to App</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Full-Screen Ad Body */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-lg mx-auto w-full">
        <div className="w-full rounded-2xl border border-white/10 bg-[#151B2D] p-6 shadow-2xl flex flex-col items-center justify-center min-h-[360px]">
          <span className="text-[11px] font-mono text-[#94A3B8] mb-3">
            Unit: {adsConfig.appOpenSlotId}
          </span>

          {/* Ad Container for AdMob script */}
          <div className="w-full flex-1 flex flex-col items-center justify-center min-h-[220px]">
            <ins
              className="adsbygoogle"
              style={{ display: 'block', width: '100%', minHeight: '200px' }}
              data-ad-client={adsConfig.publisherId}
              data-ad-slot={adsConfig.appOpenSlotId.split('/')[1] || '9335776296'}
              data-ad-format="auto"
              data-full-width-responsive="true"
            />
            <div className="mt-4 p-4 rounded-xl bg-[#0B0F19] border border-white/5 w-full">
              <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                SnapTools is free thanks to ads
              </p>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Your files never leave your device. All 30 tools run in your browser.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full min-h-[48px] rounded-2xl bg-[#C6F135] text-[#0B0F19] font-bold text-sm hover:brightness-95 transition cursor-pointer flex items-center justify-center gap-2"
        >
          <span>Open SnapTools</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

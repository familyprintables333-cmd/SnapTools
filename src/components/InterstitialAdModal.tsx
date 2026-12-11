import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { adsConfig } from '../config/adsConfig';

interface InterstitialAdModalProps {
  isOpen: boolean;
  onClose: () => void;
  context?: 'download' | 'return_home';
}

export const InterstitialAdModal: React.FC<InterstitialAdModalProps> = ({
  isOpen,
  onClose,
  context,
}) => {
  const adPushedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      adPushedRef.current = false;
      return;
    }
    try {
      if (!adPushedRef.current && typeof window !== 'undefined') {
        const adsbygoogle = (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle;
        if (Array.isArray(adsbygoogle)) {
          adsbygoogle.push({});
          adPushedRef.current = true;
        }
      }
    } catch {
      // Gracefully ignore ad blocker or network errors
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Advertisement"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-none"
    >
      <div className="relative w-full max-w-lg rounded-[28px] border border-white/10 bg-[#151B2D] text-[#F8FAFC] p-6 shadow-2xl flex flex-col gap-4">
        {/* Top row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#C6F135] px-2 py-0.5 text-[11px] font-bold tracking-wide text-[#0B0F19] uppercase">
              Ad
            </span>
            <span className="text-xs text-[#94A3B8]">
              {context === 'download' ? 'Download Complete · Advertisement' : 'Advertisement'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ad"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ad container */}
        <div className="w-full rounded-2xl bg-[#0B0F19] border border-white/5 p-4 flex flex-col items-center justify-center min-h-[220px]">
          <span className="text-[10px] font-mono text-[#94A3B8] mb-2">
            Unit: {adsConfig.interstitialSlotId}
          </span>
          <ins
            className="adsbygoogle"
            style={{ display: 'block', width: '100%', minHeight: '160px' }}
            data-ad-client={adsConfig.publisherId}
            data-ad-slot={adsConfig.interstitialSlotId.split('/')[1] || '4786157197'}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
          <p className="mt-3 text-xs text-[#94A3B8] text-center">
            SnapTools stays 100% free with non-intrusive sponsor ads.
          </p>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] rounded-xl bg-[#C6F135] text-[#0B0F19] font-bold text-sm hover:brightness-95 transition cursor-pointer"
        >
          Close &amp; Continue
        </button>
      </div>
    </div>
  );
};

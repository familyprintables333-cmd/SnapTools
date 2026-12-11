import React, { useEffect, useRef } from 'react';
import { adsConfig } from '../config/adsConfig';

export const AdBannerSlot: React.FC = () => {
  const adPushedRef = useRef(false);

  useEffect(() => {
    if (!adsConfig.enabled) return;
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
  }, []);

  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={adsConfig.bannerSlotId}
      className="mt-8 mb-4 w-full"
    >
      <div className="w-full rounded-[22px] border border-black/8 dark:border-white/8 bg-white/80 dark:bg-[#151B2D]/80 p-3 sm:p-4 flex flex-col items-center justify-center gap-1.5 shadow-sm">
        <div className="flex items-center justify-between w-full px-1">
          <span className="rounded bg-[#C6F135] px-1.5 py-0.5 text-[10px] font-bold text-[#0B0F19] uppercase tracking-wider">
            Ad
          </span>
          <span className="text-[10px] font-mono text-[#64748B] dark:text-[#94A3B8]">
            AdMob {adsConfig.bannerSlotId}
          </span>
        </div>

        <div className="w-full min-h-[50px] flex items-center justify-center overflow-hidden">
          <ins
            className="adsbygoogle"
            style={{ display: 'inline-block', width: '100%', minHeight: '50px' }}
            data-ad-client={adsConfig.publisherId}
            data-ad-slot={adsConfig.bannerSlotId.split('/')[1] || '8701351478'}
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </aside>
  );
};

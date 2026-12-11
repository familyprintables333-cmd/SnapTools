import React from 'react';
import { adsConfig } from '../config/adsConfig';

/**
 * Slim footer banner container reserved on Home and Tool screens.
 * Controlled entirely by src/config/adsConfig.ts.
 * Never renders fake ads, never inserts real ad IDs, and never blocks downloads.
 */
export const AdBannerSlot: React.FC = () => {
  return (
    <aside
      aria-label="Footer banner space"
      data-ad-slot={adsConfig.footerBannerSlotId || 'todo-banner-slot'}
      className="mt-8 w-full"
    >
      {adsConfig.enabled && adsConfig.footerBannerSlotId ? (
        <div
          id={`snaptools-banner-${adsConfig.footerBannerSlotId}`}
          className="min-h-[56px] w-full rounded-[20px] border border-black/8 dark:border-white/8 bg-white/70 dark:bg-[#151B2D]/70 flex items-center justify-center px-4 py-2"
        >
          {/* TODO: Mount real ad SDK / WebView ad bridge element using adsConfig */}
        </div>
      ) : (
        /* TODO: Reserved slim footer banner space (configured via src/config/adsConfig.ts) */
        <div className="min-h-[48px] w-full rounded-[20px] border border-dashed border-black/8 dark:border-white/8 bg-white/40 dark:bg-[#151B2D]/40 flex items-center justify-center px-4 py-2">
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Free to use · Everything stays on your device
          </span>
        </div>
      )}
    </aside>
  );
};

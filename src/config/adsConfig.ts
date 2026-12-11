/**
 * Centralized advertisement configuration for SnapTools.
 *
 * TODO: Configure your real ad network (e.g., Google AdSense / AdMob WebView bridge)
 * before enabling banner rendering.
 *
 * Rules enforced by design:
 * - Never block file downloads or core tool actions behind ads.
 * - Never display interstitial or full-screen ads.
 * - Only one slim footer banner space is reserved on Home and Tool screens.
 */
export const adsConfig = {
  // TODO: Set to true only after inserting a verified publisher/slot ID.
  enabled: false,
  provider: 'none' as 'none' | 'adsense' | 'webview-bridge',
  publisherId: '', // TODO: Add publisher ID here
  footerBannerSlotId: '', // TODO: Add slim footer banner slot ID here
};

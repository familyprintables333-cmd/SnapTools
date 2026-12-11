/**
 * Real AdMob configuration for SnapTools.
 * Verified unit IDs for App Open, Interstitial, Banner, and Native.
 */
export const adsConfig = {
  enabled: true,
  appId: 'ca-app-pub-2332538779918147~4275021302',
  publisherId: 'ca-app-pub-2332538779918147',
  appOpenSlotId: 'ca-app-pub-2332538779918147/9335776296',
  interstitialSlotId: 'ca-app-pub-2332538779918147/4786157197',
  bannerSlotId: 'ca-app-pub-2332538779918147/8701351478',
  nativeSlotId: 'ca-app-pub-2332538779918147/6281916749',
  // Interstitial frequency cap: minimum 3 minutes between interstitial displays
  interstitialCooldownMs: 3 * 60 * 1000,
};

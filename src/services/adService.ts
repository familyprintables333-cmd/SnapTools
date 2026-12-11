import { adsConfig } from '../config/adsConfig';

export type AdType = 'app-open' | 'interstitial';

interface AdState {
  showAppOpen: boolean;
  showInterstitial: boolean;
  interstitialContext?: 'download' | 'return_home';
}

type AdListener = (state: AdState) => void;

class AdService {
  private state: AdState = {
    showAppOpen: false,
    showInterstitial: false,
  };

  private listeners = new Set<AdListener>();
  private lastInterstitialTime = 0;
  private hiddenTimestamp = 0;
  private isTaskBusy = false;
  private hasInitialized = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initLifecycle();
    }
  }

  private initLifecycle() {
    if (this.hasInitialized) return;
    this.hasInitialized = true;

    // Trigger App Open on initial cold start after a short mount delay
    setTimeout(() => {
      this.triggerAppOpen();
    }, 400);

    // Track foregrounding from background
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.hiddenTimestamp = Date.now();
      } else if (document.visibilityState === 'visible') {
        const timeInBackground = Date.now() - this.hiddenTimestamp;
        // If app was backgrounded for at least 10 seconds, show App Open ad upon return
        if (this.hiddenTimestamp > 0 && timeInBackground > 10000 && !this.isTaskBusy) {
          this.triggerAppOpen();
        }
      }
    });
  }

  public setTaskBusy(busy: boolean) {
    this.isTaskBusy = busy;
  }

  public subscribe(listener: AdListener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener(this.state));
  }

  public triggerAppOpen() {
    if (!adsConfig.enabled || this.isTaskBusy) return;
    this.state = { ...this.state, showAppOpen: true };
    this.notify();
  }

  public closeAppOpen() {
    this.state = { ...this.state, showAppOpen: false };
    this.notify();
  }

  public triggerInterstitial(context: 'download' | 'return_home') {
    if (!adsConfig.enabled || this.isTaskBusy) return;

    const now = Date.now();
    // Enforce frequency capping / cooldown
    if (now - this.lastInterstitialTime < adsConfig.interstitialCooldownMs) {
      return;
    }

    this.lastInterstitialTime = now;
    this.state = {
      ...this.state,
      showInterstitial: true,
      interstitialContext: context,
    };
    this.notify();
  }

  public closeInterstitial() {
    this.state = { ...this.state, showInterstitial: false };
    this.notify();
  }
}

export const adService = new AdService();

export function notifyAdEvent(event: 'download' | 'return_home') {
  adService.triggerInterstitial(event);
}

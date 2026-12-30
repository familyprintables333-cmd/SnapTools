import React, { useEffect, useState } from 'react';
const KEY = 'snaptools-cookie-consent-v1';
const SIX_MONTHS = 180 * 24 * 60 * 60 * 1000;
function loadAdSense() {
  if (document.querySelector('script[data-snaptools-adsense]')) return;
  const s = document.createElement('script');
  s.async = true;
  s.dataset.snaptoolsAdsense = 'true';
  s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2363975812801210';
  document.head.appendChild(s);
}
export const CookieConsent: React.FC = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const check = () => {
      try {
        const raw = localStorage.getItem(KEY);
        const saved = raw ? JSON.parse(raw) : null;
        if (saved && Date.now() - saved.ts < SIX_MONTHS) {
          setVisible(false);
          if (saved.choice === 'accepted') loadAdSense();
          return;
        }
      } catch { /* storage unavailable: ask again */ }
      setVisible(true);
    };
    check();
    const reset = () => setVisible(true);
    window.addEventListener('snaptools:cookie-reset', reset);
    return () => window.removeEventListener('snaptools:cookie-reset', reset);
  }, []);
  const choose = (choice: 'accepted' | 'refused') => {
    try { localStorage.setItem(KEY, JSON.stringify({ choice, ts: Date.now() })); } catch { /* ignore */ }
    setVisible(false);
    if (choice === 'accepted') loadAdSense();
  };
  if (!visible) return null;
  const btn = 'flex-1 rounded-xl px-4 py-3 text-sm font-semibold border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-primary)]';
  return (
    <div role="dialog" aria-label="Cookie choices" className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-4 shadow-xl">
      <p className="text-sm font-semibold text-[var(--text-primary)]">Cookie choices</p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">SnapTools uses essential local storage for settings. With your permission, Google AdSense may also use cookies and similar technologies for ads and measurement. Refusing does not block any tool. Your choice is remembered for 6 months and can be changed in Settings. <a className="underline" href="/privacy.html">Privacy Policy</a></p>
      <div className="mt-3 flex gap-3">
        <button type="button" className={btn} onClick={() => choose('refused')}>Refuse</button>
        <button type="button" className={btn} onClick={() => choose('accepted')}>Accept</button>
      </div>
    </div>
  );
};

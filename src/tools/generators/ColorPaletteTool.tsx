import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Lock, RefreshCw, Unlock } from 'lucide-react';

type HarmonyMode = 'random' | 'analogous' | 'monochromatic' | 'complementary' | 'triad';

interface Swatch {
  hex: string;
  locked: boolean;
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58 ? '#0B0F19' : '#F8FAFC';
}

function generatePaletteColors(mode: HarmonyMode): string[] {
  const baseH = Math.floor(Math.random() * 360);
  const baseS = 55 + Math.floor(Math.random() * 35);
  const baseL = 42 + Math.floor(Math.random() * 22);

  if (mode === 'analogous') {
    return [-30, -15, 0, 15, 30].map((offset, idx) =>
      hslToHex((baseH + offset + 360) % 360, baseS, Math.min(82, Math.max(22, baseL + (idx - 2) * 8)))
    );
  }
  if (mode === 'monochromatic') {
    return [22, 36, 50, 64, 78].map((l) => hslToHex(baseH, baseS, l));
  }
  if (mode === 'complementary') {
    const comp = (baseH + 180) % 360;
    return [
      hslToHex(baseH, baseS, 32),
      hslToHex(baseH, baseS, 52),
      hslToHex(baseH, Math.max(20, baseS - 25), 76),
      hslToHex(comp, baseS, 50),
      hslToHex(comp, baseS, 68),
    ];
  }
  if (mode === 'triad') {
    const h2 = (baseH + 120) % 360;
    const h3 = (baseH + 240) % 360;
    return [
      hslToHex(baseH, baseS, 45),
      hslToHex(baseH, baseS, 65),
      hslToHex(h2, baseS, 52),
      hslToHex(h3, baseS, 50),
      hslToHex(h3, baseS, 70),
    ];
  }
  return Array.from({ length: 5 }, () =>
    hslToHex(
      Math.floor(Math.random() * 360),
      48 + Math.floor(Math.random() * 44),
      32 + Math.floor(Math.random() * 42)
    )
  );
}

export const ColorPaletteTool: React.FC = () => {
  const [harmony, setHarmony] = useState<HarmonyMode>('analogous');
  const [swatches, setSwatches] = useState<Swatch[]>([
    { hex: '#C6F135', locked: false },
    { hex: '#22D3EE', locked: false },
    { hex: '#7C5CFF', locked: false },
    { hex: '#1E293B', locked: false },
    { hex: '#F8FAFC', locked: false },
  ]);
  const [copiedIdx, setCopiedIdx] = useState<number | 'css' | null>(null);

  const regenerate = useCallback(() => {
    const fresh = generatePaletteColors(harmony);
    setSwatches((prev) =>
      prev.map((s, idx) => (s.locked ? s : { hex: fresh[idx], locked: false }))
    );
  }, [harmony]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'SELECT' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        regenerate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [regenerate]);

  const toggleLock = (idx: number) => {
    setSwatches((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, locked: !s.locked } : s))
    );
  };

  const copyHex = async (hex: string, idx: number) => {
    await navigator.clipboard.writeText(hex);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1400);
  };

  const copyCss = async () => {
    const css = swatches.map((s, i) => `--color-${i + 1}: ${s.hex};`).join('\n');
    await navigator.clipboard.writeText(css);
    setCopiedIdx('css');
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'analogous', label: 'Analogous' },
                { id: 'monochromatic', label: 'Monochrome' },
                { id: 'complementary', label: 'Complementary' },
                { id: 'triad', label: 'Triad' },
                { id: 'random', label: 'Random' },
              ] as { id: HarmonyMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setHarmony(m.id)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                  harmony === m.id
                    ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                    : 'border border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyCss}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
            >
              {copiedIdx === 'css' ? <Check className="w-3.5 h-3.5 text-[#C6F135]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedIdx === 'css' ? 'Copied CSS' : 'Copy CSS Vars'}</span>
            </button>
            <button
              type="button"
              onClick={regenerate}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#C6F135] text-[#0B0F19] text-sm font-semibold hover:brightness-95 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Generate</span>
            </button>
          </div>
        </div>

        {/* 5 Swatches */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {swatches.map((swatch, idx) => {
            const fg = getContrastText(swatch.hex);
            return (
              <div
                key={idx}
                className="rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 flex flex-col justify-between min-h-[170px] sm:min-h-[240px] p-4 transition-colors"
                style={{ backgroundColor: swatch.hex, color: fg }}
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => toggleLock(idx)}
                    aria-pressed={swatch.locked}
                    aria-label={swatch.locked ? `Unlock colour ${swatch.hex}` : `Lock colour ${swatch.hex}`}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-black/15 backdrop-blur-sm cursor-pointer"
                    style={{ color: fg }}
                  >
                    {swatch.locked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4 opacity-80" />}
                  </button>
                </div>

                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => copyHex(swatch.hex, idx)}
                    className="inline-flex items-center gap-1.5 font-mono text-base font-bold hover:underline cursor-pointer"
                  >
                    <span>{swatch.hex}</span>
                    {copiedIdx === idx ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5 opacity-80" />}
                  </button>
                  <p className="font-mono text-[11px] opacity-80">{hexToRgb(swatch.hex)}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          Lock any colour you want to keep, then click Generate (or press Space) for new ones.
        </p>
      </div>
    </div>
  );
};

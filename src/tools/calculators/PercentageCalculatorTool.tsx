import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export const PercentageCalculatorTool: React.FC = () => {
  const [aPct, setAPct] = useState('15');
  const [aBase, setABase] = useState('240');

  const [bPart, setBPart] = useState('45');
  const [bWhole, setBWhole] = useState('180');

  const [cFrom, setCFrom] = useState('120');
  const [cTo, setCTo] = useState('150');

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fmt = (n: number) =>
    Number.isFinite(n)
      ? Number(n.toFixed(4)).toLocaleString(undefined, { maximumFractionDigits: 4 })
      : '—';

  const resA = (parseFloat(aPct) / 100) * parseFloat(aBase);
  const resB = parseFloat(bWhole) !== 0 ? (parseFloat(bPart) / parseFloat(bWhole)) * 100 : NaN;
  const resC =
    parseFloat(cFrom) !== 0
      ? ((parseFloat(cTo) - parseFloat(cFrom)) / Math.abs(parseFloat(cFrom))) * 100
      : NaN;

  const copyVal = async (id: string, val: string) => {
    await navigator.clipboard.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-5">
      <p className="text-xs text-[var(--text-secondary)]">For estimate only. Not medical or financial advice.</p>
      {/* Card 1: What is X% of Y */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
          What is X% of Y?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="pct-a-x" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Percentage (%)
            </label>
            <input
              id="pct-a-x"
              type="number"
              step="any"
              value={aPct}
              onChange={(e) => setAPct(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
          <div>
            <label htmlFor="pct-a-y" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Of
            </label>
            <input
              id="pct-a-y"
              type="number"
              step="any"
              value={aBase}
              onChange={(e) => setABase(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#C6F135]/40 bg-[#C6F135]/10 px-4 min-h-[46px]">
            <span className="font-mono text-lg font-bold text-[#3F6212] dark:text-[#C6F135]">
              {fmt(resA)}
            </span>
            {Number.isFinite(resA) && (
              <button
                type="button"
                aria-label="Copy result"
                onClick={() => copyVal('a', String(Number(resA.toFixed(4))))}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#3F6212] dark:text-[#C6F135] cursor-pointer"
              >
                {copiedId === 'a' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Card 2: X is what % of Y */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
          X is what % of Y?
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="pct-b-x" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Part (X)
            </label>
            <input
              id="pct-b-x"
              type="number"
              step="any"
              value={bPart}
              onChange={(e) => setBPart(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
          <div>
            <label htmlFor="pct-b-y" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Whole (Y)
            </label>
            <input
              id="pct-b-y"
              type="number"
              step="any"
              value={bWhole}
              onChange={(e) => setBWhole(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-4 min-h-[46px]">
            <span className="font-mono text-lg font-bold text-[#0E7490] dark:text-[#22D3EE]">
              {Number.isFinite(resB) ? `${fmt(resB)}%` : '—'}
            </span>
            {Number.isFinite(resB) && (
              <button
                type="button"
                aria-label="Copy percentage"
                onClick={() => copyVal('b', `${Number(resB.toFixed(4))}%`)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#0E7490] dark:text-[#22D3EE] cursor-pointer"
              >
                {copiedId === 'b' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Card 3: Percentage change */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
          Percent Change
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="pct-c-from" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              From
            </label>
            <input
              id="pct-c-from"
              type="number"
              step="any"
              value={cFrom}
              onChange={(e) => setCFrom(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
          <div>
            <label htmlFor="pct-c-to" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              To
            </label>
            <input
              id="pct-c-to"
              type="number"
              step="any"
              value={cTo}
              onChange={(e) => setCTo(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#7C5CFF]/40 bg-[#7C5CFF]/10 px-4 min-h-[46px]">
            <span className="font-mono text-lg font-bold text-[#5B21B6] dark:text-[#A78BFA]">
              {Number.isFinite(resC)
                ? `${resC > 0 ? '+' : ''}${fmt(resC)}%`
                : '—'}
            </span>
            {Number.isFinite(resC) && (
              <button
                type="button"
                aria-label="Copy change"
                onClick={() => copyVal('c', `${resC > 0 ? '+' : ''}${Number(resC.toFixed(4))}%`)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#5B21B6] dark:text-[#A78BFA] cursor-pointer"
              >
                {copiedId === 'c' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

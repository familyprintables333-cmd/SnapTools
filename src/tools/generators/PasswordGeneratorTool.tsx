import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const NUMS = '0123456789';
const SYMS = '!@#$%^&*()-_=+[]{};:,.<>?';
const AMBIGUOUS = /[0O1lI]/g;

function secureRandomInt(max: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

export const PasswordGeneratorTool: React.FC = () => {
  const [length, setLength] = useState(16);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = useCallback(() => {
    const clean = (s: string) => (excludeAmbiguous ? s.replace(AMBIGUOUS, '') : s);
    const sets: string[] = [];
    if (useUpper) sets.push(clean(UPPER));
    if (useLower) sets.push(clean(LOWER));
    if (useNumbers) sets.push(clean(NUMS));
    if (useSymbols) sets.push(SYMS);

    if (sets.length === 0) {
      sets.push(clean(LOWER));
    }

    const pool = sets.join('');
    const chars: string[] = [];

    // Ensure at least one from each selected set when length allows
    for (let i = 0; i < Math.min(length, sets.length); i++) {
      const set = sets[i];
      chars.push(set[secureRandomInt(set.length)]);
    }

    while (chars.length < length) {
      chars.push(pool[secureRandomInt(pool.length)]);
    }

    // Fisher-Yates shuffle with crypto RNG
    for (let i = chars.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    setPassword(chars.join(''));
    setCopied(false);
  }, [length, useUpper, useLower, useNumbers, useSymbols, excludeAmbiguous]);

  useEffect(() => {
    generate();
  }, [generate]);

  const strength = useMemo(() => {
    let poolSize = 0;
    if (useUpper) poolSize += excludeAmbiguous ? 24 : 26;
    if (useLower) poolSize += excludeAmbiguous ? 25 : 26;
    if (useNumbers) poolSize += excludeAmbiguous ? 8 : 10;
    if (useSymbols) poolSize += SYMS.length;
    if (poolSize === 0) poolSize = 26;

    const bits = Math.round(length * Math.log2(poolSize));
    if (bits < 45) return { label: 'Weak', pct: 25, color: 'bg-red-500', text: 'text-red-500' };
    if (bits < 65) return { label: 'Fair', pct: 50, color: 'bg-amber-500', text: 'text-amber-500' };
    if (bits < 90) return { label: 'Good', pct: 75, color: 'bg-[#22D3EE]', text: 'text-[#0E7490] dark:text-[#22D3EE]' };
    return { label: 'Strong', pct: 100, color: 'bg-[#C6F135]', text: 'text-[#3F6212] dark:text-[#C6F135]' };
  }, [length, useUpper, useLower, useNumbers, useSymbols, excludeAmbiguous]);

  const handleCopy = async () => {
    if (!password) return;
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const activeCount = [useUpper, useLower, useNumbers, useSymbols].filter(Boolean).length;

  return (
    <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-6">
      {/* Generated Output */}
      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="font-mono text-lg sm:text-xl font-bold text-[#111827] dark:text-[#F8FAFC] break-all select-all">
          {password}
        </p>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={generate}
            aria-label="Generate new password"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#151B2D] text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Strength Meter */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-[#64748B] dark:text-[#94A3B8]">Password Strength</span>
          <span className={`font-semibold ${strength.text}`}>{strength.label}</span>
        </div>
        <div className="h-2.5 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-200 ${strength.color}`}
            style={{ width: `${strength.pct}%` }}
          />
        </div>
      </div>

      {/* Length Slider */}
      <div>
        <label
          htmlFor="pw-length"
          className="flex items-center justify-between text-sm font-medium text-[#111827] dark:text-[#F8FAFC] mb-2"
        >
          <span>Length</span>
          <span className="font-mono text-base font-bold text-[#3F6212] dark:text-[#C6F135]">
            {length} characters
          </span>
        </label>
        <input
          id="pw-length"
          type="range"
          min={6}
          max={64}
          value={length}
          onChange={(e) => setLength(Number(e.target.value))}
          className="w-full"
        />
      </div>

      {/* Character Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {[
          { label: 'Uppercase (A–Z)', checked: useUpper, set: setUseUpper, onlyOne: activeCount === 1 && useUpper },
          { label: 'Lowercase (a–z)', checked: useLower, set: setUseLower, onlyOne: activeCount === 1 && useLower },
          { label: 'Numbers (0–9)', checked: useNumbers, set: setUseNumbers, onlyOne: activeCount === 1 && useNumbers },
          { label: 'Symbols (!@#$)', checked: useSymbols, set: setUseSymbols, onlyOne: activeCount === 1 && useSymbols },
          { label: 'Skip lookalike letters (0O1lI)', checked: excludeAmbiguous, set: setExcludeAmbiguous, onlyOne: false },
        ].map((opt) => (
          <label
            key={opt.label}
            className="flex items-center gap-3 min-h-[46px] rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 py-2 text-sm text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={opt.checked}
              disabled={opt.onlyOne}
              onChange={(e) => opt.set(e.target.checked)}
              className="h-4 w-4 accent-[#C6F135]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
};

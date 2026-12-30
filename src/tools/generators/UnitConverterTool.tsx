import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy } from 'lucide-react';

type UnitCategory = 'length' | 'weight' | 'temperature' | 'data' | 'speed' | 'area';

interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  toBase: (v: number) => number;
  fromBase: (b: number) => number;
}

const LINEAR = (factor: number): Pick<UnitDef, 'toBase' | 'fromBase'> => ({
  toBase: (v) => v * factor,
  fromBase: (b) => b / factor,
});

const UNIT_GROUPS: Record<UnitCategory, { label: string; units: UnitDef[] }> = {
  length: {
    label: 'Length',
    units: [
      { id: 'mm', label: 'Millimetre', symbol: 'mm', ...LINEAR(0.001) },
      { id: 'cm', label: 'Centimetre', symbol: 'cm', ...LINEAR(0.01) },
      { id: 'm', label: 'Metre', symbol: 'm', ...LINEAR(1) },
      { id: 'km', label: 'Kilometre', symbol: 'km', ...LINEAR(1000) },
      { id: 'in', label: 'Inch', symbol: 'in', ...LINEAR(0.0254) },
      { id: 'ft', label: 'Foot', symbol: 'ft', ...LINEAR(0.3048) },
      { id: 'yd', label: 'Yard', symbol: 'yd', ...LINEAR(0.9144) },
      { id: 'mi', label: 'Mile', symbol: 'mi', ...LINEAR(1609.344) },
    ],
  },
  weight: {
    label: 'Weight',
    units: [
      { id: 'mg', label: 'Milligram', symbol: 'mg', ...LINEAR(0.001) },
      { id: 'g', label: 'Gram', symbol: 'g', ...LINEAR(1) },
      { id: 'kg', label: 'Kilogram', symbol: 'kg', ...LINEAR(1000) },
      { id: 't', label: 'Metric Tonne', symbol: 't', ...LINEAR(1_000_000) },
      { id: 'oz', label: 'Ounce', symbol: 'oz', ...LINEAR(28.349523125) },
      { id: 'lb', label: 'Pound', symbol: 'lb', ...LINEAR(453.59237) },
      { id: 'st', label: 'Stone', symbol: 'st', ...LINEAR(6350.29318) },
    ],
  },
  temperature: {
    label: 'Temperature',
    units: [
      {
        id: 'c',
        label: 'Celsius',
        symbol: '°C',
        toBase: (v) => v,
        fromBase: (b) => b,
      },
      {
        id: 'f',
        label: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (b) => (b * 9) / 5 + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (b) => b + 273.15,
      },
    ],
  },
  data: {
    label: 'Data',
    units: [
      { id: 'b', label: 'Byte', symbol: 'B', ...LINEAR(1) },
      { id: 'kb', label: 'Kilobyte (1024 B)', symbol: 'KB', ...LINEAR(1024) },
      { id: 'mb', label: 'Megabyte', symbol: 'MB', ...LINEAR(1024 ** 2) },
      { id: 'gb', label: 'Gigabyte', symbol: 'GB', ...LINEAR(1024 ** 3) },
      { id: 'tb', label: 'Terabyte', symbol: 'TB', ...LINEAR(1024 ** 4) },
      { id: 'bit', label: 'Bit', symbol: 'bit', ...LINEAR(0.125) },
    ],
  },
  speed: {
    label: 'Speed',
    units: [
      { id: 'mps', label: 'Metres / second', symbol: 'm/s', ...LINEAR(1) },
      { id: 'kmh', label: 'Kilometres / hour', symbol: 'km/h', ...LINEAR(1 / 3.6) },
      { id: 'mph', label: 'Miles / hour', symbol: 'mph', ...LINEAR(0.44704) },
      { id: 'kn', label: 'Knot', symbol: 'kn', ...LINEAR(0.514444) },
    ],
  },
  area: {
    label: 'Area',
    units: [
      { id: 'sqm', label: 'Square Metre', symbol: 'm²', ...LINEAR(1) },
      { id: 'sqkm', label: 'Square Kilometre', symbol: 'km²', ...LINEAR(1_000_000) },
      { id: 'sqft', label: 'Square Foot', symbol: 'ft²', ...LINEAR(0.09290304) },
      { id: 'sqyd', label: 'Square Yard', symbol: 'yd²', ...LINEAR(0.83612736) },
      { id: 'acre', label: 'Acre', symbol: 'ac', ...LINEAR(4046.8564224) },
      { id: 'ha', label: 'Hectare', symbol: 'ha', ...LINEAR(10000) },
    ],
  },
};

export const UnitConverterTool: React.FC = () => {
  const [category, setCategory] = useState<UnitCategory>('length');
  const [fromId, setFromId] = useState('km');
  const [toId, setToId] = useState('mi');
  const [inputVal, setInputVal] = useState('10');
  const [copied, setCopied] = useState(false);

  const units = UNIT_GROUPS[category].units;

  const handleCategoryChange = (next: UnitCategory) => {
    setCategory(next);
    const list = UNIT_GROUPS[next].units;
    setFromId(list[0].id);
    setToId(list[Math.min(1, list.length - 1)].id);
  };

  const fromUnit = units.find((u) => u.id === fromId) || units[0];
  const toUnit = units.find((u) => u.id === toId) || units[1] || units[0];

  const numericVal = parseFloat(inputVal);
  const converted = useMemo(() => {
    if (!Number.isFinite(numericVal)) return NaN;
    const base = fromUnit.toBase(numericVal);
    return toUnit.fromBase(base);
  }, [numericVal, fromUnit, toUnit]);

  const formatNum = (n: number) => {
    if (!Number.isFinite(n)) return '—';
    if (Math.abs(n) >= 1e9 || (Math.abs(n) > 0 && Math.abs(n) < 1e-6)) {
      return n.toExponential(4);
    }
    return Number(n.toPrecision(8)).toLocaleString(undefined, { maximumFractionDigits: 6 });
  };

  const handleSwap = () => {
    setFromId(toUnit.id);
    setToId(fromUnit.id);
  };

  const handleCopy = async () => {
    if (!Number.isFinite(converted)) return;
    await navigator.clipboard.writeText(`${formatNum(converted)} ${toUnit.symbol}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <p className="text-xs text-[var(--text-secondary)]">For estimate only. Check important conversions against an authoritative source. Not medical or financial advice.</p>
      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(UNIT_GROUPS) as UnitCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategoryChange(cat)}
            className={`min-h-[44px] px-4 py-2 rounded-2xl text-sm font-medium transition cursor-pointer ${
              category === cat
                ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                : 'border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {UNIT_GROUPS[cat].label}
          </button>
        ))}
      </div>

      {/* Main Converter Card */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-end">
          <div className="space-y-2">
            <label htmlFor="unit-from-val" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              From
            </label>
            <input
              id="unit-from-val"
              type="number"
              step="any"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-4 font-mono text-lg text-[#111827] dark:text-[#F8FAFC]"
            />
            <select
              aria-label="From unit"
              value={fromUnit.id}
              onChange={(e) => setFromId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap units"
            className="min-w-[44px] min-h-[44px] self-center md:mb-1 flex items-center justify-center rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135] cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              To
            </span>
            <div className="w-full min-h-[48px] rounded-xl border border-[#C6F135]/40 bg-[#C6F135]/10 px-4 flex items-center justify-between">
              <span className="font-mono text-lg font-bold text-[#3F6212] dark:text-[#C6F135] truncate">
                {formatNum(converted)}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy converted value"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#3F6212] dark:text-[#C6F135] cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <select
              aria-label="To unit"
              value={toUnit.id}
              onChange={(e) => setToId(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label} ({u.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* All Equivalents */}
        {Number.isFinite(numericVal) && (
          <div className="pt-4 border-t border-black/8 dark:border-white/8">
            <h3 className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-3">
              All {UNIT_GROUPS[category].label} Equivalents
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {units.map((u) => {
                const val = u.fromBase(fromUnit.toBase(numericVal));
                return (
                  <div
                    key={u.id}
                    className="rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] p-3"
                  >
                    <span className="text-xs text-[#64748B] dark:text-[#94A3B8] block truncate">
                      {u.label}
                    </span>
                    <span className="font-mono text-sm font-bold text-[#111827] dark:text-[#F8FAFC]">
                      {formatNum(val)} {u.symbol}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

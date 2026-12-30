import React, { useMemo, useState } from 'react';

export const BmiCalculatorTool: React.FC = () => {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [cm, setCm] = useState('172');
  const [kg, setKg] = useState('68');
  const [feet, setFeet] = useState('5');
  const [inches, setInches] = useState('8');
  const [lbs, setLbs] = useState('150');

  const analysis = useMemo(() => {
    let heightM = 0;
    let weightKg = 0;

    if (unit === 'metric') {
      heightM = (parseFloat(cm) || 0) / 100;
      weightKg = parseFloat(kg) || 0;
    } else {
      const totalInches = (parseFloat(feet) || 0) * 12 + (parseFloat(inches) || 0);
      heightM = totalInches * 0.0254;
      weightKg = (parseFloat(lbs) || 0) * 0.45359237;
    }

    if (heightM <= 0 || weightKg <= 0) return null;

    const bmi = weightKg / (heightM * heightM);
    let category = 'Normal weight';
    let colorClass = 'text-[#3F6212] dark:text-[#C6F135]';

    if (bmi < 18.5) {
      category = 'Underweight';
      colorClass = 'text-[#0E7490] dark:text-[#22D3EE]';
    } else if (bmi < 25) {
      category = 'Normal weight';
      colorClass = 'text-[#3F6212] dark:text-[#C6F135]';
    } else if (bmi < 30) {
      category = 'Overweight';
      colorClass = 'text-[#B45309] dark:text-[#FBBF24]';
    } else {
      category = 'Obesity';
      colorClass = 'text-red-600 dark:text-red-400';
    }

    const minHealthyKg = 18.5 * heightM * heightM;
    const maxHealthyKg = 24.9 * heightM * heightM;
    const minHealthyDisp =
      unit === 'metric'
        ? `${minHealthyKg.toFixed(1)} kg`
        : `${(minHealthyKg / 0.45359237).toFixed(0)} lbs`;
    const maxHealthyDisp =
      unit === 'metric'
        ? `${maxHealthyKg.toFixed(1)} kg`
        : `${(maxHealthyKg / 0.45359237).toFixed(0)} lbs`;

    // Scale marker 15 to 40
    const markerPct = Math.max(0, Math.min(100, ((bmi - 15) / 25) * 100));

    return {
      bmi,
      category,
      colorClass,
      healthyRange: `${minHealthyDisp} – ${maxHealthyDisp}`,
      markerPct,
    };
  }, [unit, cm, kg, feet, inches, lbs]);

  return (
    <div className="space-y-6">
      <p className="text-xs text-[var(--text-secondary)]">For estimate only. Not medical advice.</p>
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
        <div className="inline-flex rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-1 border border-black/8 dark:border-white/8">
          <button
            type="button"
            onClick={() => setUnit('metric')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
              unit === 'metric'
                ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            Metric (kg / cm)
          </button>
          <button
            type="button"
            onClick={() => setUnit('imperial')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
              unit === 'imperial'
                ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            Imperial (lbs / ft)
          </button>
        </div>

        {unit === 'metric' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="bmi-cm" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Height (cm)
              </label>
              <input
                id="bmi-cm"
                type="number"
                min={1}
                step="any"
                value={cm}
                onChange={(e) => setCm(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="bmi-kg" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Weight (kg)
              </label>
              <input
                id="bmi-kg"
                type="number"
                min={1}
                step="any"
                value={kg}
                onChange={(e) => setKg(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="bmi-ft" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Height (ft)
              </label>
              <input
                id="bmi-ft"
                type="number"
                min={0}
                value={feet}
                onChange={(e) => setFeet(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="bmi-in" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Height (in)
              </label>
              <input
                id="bmi-in"
                type="number"
                min={0}
                max={11}
                step="any"
                value={inches}
                onChange={(e) => setInches(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="bmi-lbs" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
                Weight (lbs)
              </label>
              <input
                id="bmi-lbs"
                type="number"
                min={1}
                step="any"
                value={lbs}
                onChange={(e) => setLbs(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>
          </div>
        )}
      </div>

      {analysis && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">BMI</span>
              <p className={`mt-1 font-mono text-4xl sm:text-5xl font-bold ${analysis.colorClass}`}>
                {analysis.bmi.toFixed(1)}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Category</span>
              <p className={`mt-1 font-display text-xl font-bold ${analysis.colorClass}`}>
                {analysis.category}
              </p>
            </div>
          </div>

          {/* Scale Bar */}
          <div className="space-y-2">
            <div className="relative h-3 w-full rounded-full overflow-hidden flex">
              <div className="bg-[#22D3EE]" style={{ width: '14%' }} />
              <div className="bg-[#C6F135]" style={{ width: '26%' }} />
              <div className="bg-[#FBBF24]" style={{ width: '20%' }} />
              <div className="bg-red-500" style={{ width: '40%' }} />
              <div
                className="absolute top-0 bottom-0 w-1 bg-[#111827] dark:bg-white shadow"
                style={{ left: `calc(${analysis.markerPct}% - 2px)` }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              <span>&lt;18.5 Under</span>
              <span>18.5–24.9 Normal</span>
              <span>25–29.9 Over</span>
              <span>30+ Obese</span>
            </div>
          </div>

          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            Healthy weight range for your height:{' '}
            <strong className="font-mono text-[#111827] dark:text-[#F8FAFC]">
              {analysis.healthyRange}
            </strong>
          </p>
        </div>
      )}
    </div>
  );
};

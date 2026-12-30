import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface AmortizationRow {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

export const LoanEmiTool: React.FC = () => {
  const [principal, setPrincipal] = useState('25000');
  const [annualRate, setAnnualRate] = useState('7.5');
  const [tenureValue, setTenureValue] = useState('5');
  const [tenureUnit, setTenureUnit] = useState<'years' | 'months'>('years');
  const [showSchedule, setShowSchedule] = useState(false);

  const calc = useMemo(() => {
    const P = parseFloat(principal) || 0;
    const rate = parseFloat(annualRate) || 0;
    const rawTenure = parseFloat(tenureValue) || 0;
    const n = tenureUnit === 'years' ? Math.round(rawTenure * 12) : Math.round(rawTenure);

    if (P <= 0 || n <= 0 || rate < 0) return null;

    const r = rate / 12 / 100;
    let emi = 0;
    if (r === 0) {
      emi = P / n;
    } else {
      const factor = Math.pow(1 + r, n);
      emi = (P * r * factor) / (factor - 1);
    }

    const totalPayment = emi * n;
    const totalInterest = totalPayment - P;
    const principalPct = (P / totalPayment) * 100;
    const interestPct = 100 - principalPct;

    const schedule: AmortizationRow[] = [];
    let balance = P;
    for (let m = 1; m <= n; m++) {
      const interest = balance * r;
      let principalPart = emi - interest;
      if (m === n || principalPart > balance) {
        principalPart = balance;
      }
      balance = Math.max(0, balance - principalPart);
      schedule.push({
        month: m,
        emi: principalPart + interest,
        principal: principalPart,
        interest,
        balance,
      });
    }

    return {
      emi,
      totalInterest,
      totalPayment,
      months: n,
      principalPct,
      interestPct,
      schedule,
    };
  }, [principal, annualRate, tenureValue, tenureUnit]);

  const money = (v: number) =>
    v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="space-y-6">
      <p className="text-xs text-[var(--text-secondary)]">For estimate only. Actual rates, fees and terms may differ. Not financial advice.</p>
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="loan-amount" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Loan Amount
            </label>
            <input
              id="loan-amount"
              type="number"
              min={1}
              step="any"
              value={principal}
              onChange={(e) => setPrincipal(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label htmlFor="loan-rate" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Annual Interest Rate (%)
            </label>
            <input
              id="loan-rate"
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={annualRate}
              onChange={(e) => setAnnualRate(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label htmlFor="loan-tenure" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Loan Term
            </label>
            <div className="flex gap-2">
              <input
                id="loan-tenure"
                type="number"
                min={1}
                value={tenureValue}
                onChange={(e) => setTenureValue(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
              />
              <select
                aria-label="Tenure unit"
                value={tenureUnit}
                onChange={(e) => setTenureUnit(e.target.value as 'years' | 'months')}
                className="min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
              >
                <option value="years">Years</option>
                <option value="months">Months</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {calc && (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 border border-black/8 dark:border-white/8">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Monthly Payment</span>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-bold text-[#3F6212] dark:text-[#C6F135]">
                {money(calc.emi)}
              </p>
              <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                for {calc.months} months
              </span>
            </div>

            <div className="rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 border border-black/8 dark:border-white/8">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Interest</span>
              <p className="mt-1 font-mono text-2xl font-bold text-[#5B21B6] dark:text-[#A78BFA]">
                {money(calc.totalInterest)}
              </p>
              <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                {calc.interestPct.toFixed(1)}% of total
              </span>
            </div>

            <div className="rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 border border-black/8 dark:border-white/8">
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Cost</span>
              <p className="mt-1 font-mono text-2xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {money(calc.totalPayment)}
              </p>
              <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
                Principal + Interest
              </span>
            </div>
          </div>

          {/* Breakdown Bar */}
          <div className="space-y-2">
            <div className="h-3 w-full rounded-full overflow-hidden flex bg-black/10 dark:bg-white/10">
              <div className="bg-[#C6F135]" style={{ width: `${calc.principalPct}%` }} />
              <div className="bg-[#7C5CFF]" style={{ width: `${calc.interestPct}%` }} />
            </div>
            <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
              <span>Principal: {calc.principalPct.toFixed(1)}%</span>
              <span>Interest: {calc.interestPct.toFixed(1)}%</span>
            </div>
          </div>

          {/* Amortisation Schedule Section */}
          <div className="pt-4 border-t border-black/8 dark:border-white/8 space-y-4">
            <button
              type="button"
              onClick={() => setShowSchedule((v) => !v)}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] border border-black/8 dark:border-white/8 flex items-center justify-between text-sm font-semibold text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/50 transition cursor-pointer"
            >
              <span>Amortisation Schedule ({calc.months} Months)</span>
              {showSchedule ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showSchedule && (
              <div className="rounded-2xl border border-black/8 dark:border-white/8 overflow-hidden bg-[#F6F7FB] dark:bg-[#0B0F19]">
                <div className="max-h-96 overflow-y-auto">
                  <table className="w-full text-left text-xs sm:text-sm font-mono">
                    <thead className="sticky top-0 bg-white dark:bg-[#151B2D] text-[#64748B] dark:text-[#94A3B8] border-b border-black/8 dark:border-white/8">
                      <tr>
                        <th className="py-3 px-4 font-semibold">Month</th>
                        <th className="py-3 px-4 font-semibold">Payment</th>
                        <th className="py-3 px-4 font-semibold">Principal</th>
                        <th className="py-3 px-4 font-semibold">Interest</th>
                        <th className="py-3 px-4 font-semibold text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5 dark:divide-white/5 text-[#111827] dark:text-[#F8FAFC]">
                      {calc.schedule.map((row) => (
                        <tr key={row.month} className="hover:bg-black/5 dark:hover:bg-white/5">
                          <td className="py-2.5 px-4 text-[#64748B] dark:text-[#94A3B8]">#{row.month}</td>
                          <td className="py-2.5 px-4">{money(row.emi)}</td>
                          <td className="py-2.5 px-4 text-[#3F6212] dark:text-[#C6F135]">{money(row.principal)}</td>
                          <td className="py-2.5 px-4 text-[#7C5CFF]">{money(row.interest)}</td>
                          <td className="py-2.5 px-4 text-right font-bold">{money(row.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

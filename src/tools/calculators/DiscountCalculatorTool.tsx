import React, { useMemo, useState } from 'react';

export const DiscountCalculatorTool: React.FC = () => {
  const [price, setPrice] = useState('120');
  const [discount, setDiscount] = useState('25');
  const [tax, setTax] = useState('0');

  const calc = useMemo(() => {
    const p = Math.max(0, parseFloat(price) || 0);
    const d = Math.max(0, Math.min(100, parseFloat(discount) || 0));
    const t = Math.max(0, parseFloat(tax) || 0);

    const saved = (p * d) / 100;
    const discountedPrice = p - saved;
    const taxAmount = (discountedPrice * t) / 100;
    const finalPrice = discountedPrice + taxAmount;

    return { saved, discountedPrice, taxAmount, finalPrice };
  }, [price, discount, tax]);

  const fmt = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="space-y-6">
      <p className="text-xs text-[var(--text-secondary)]">For estimate only. Final prices, taxes and fees may differ. Not financial advice.</p>
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="disc-price" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Original Price
            </label>
            <input
              id="disc-price"
              type="number"
              min={0}
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label htmlFor="disc-pct" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Discount (%)
            </label>
            <input
              id="disc-pct"
              type="number"
              min={0}
              max={100}
              step="any"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label htmlFor="disc-tax" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5">
              Sales Tax (%, optional)
            </label>
            <input
              id="disc-tax"
              type="number"
              min={0}
              step="any"
              value={tax}
              onChange={(e) => setTax(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-base text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6">
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Final Price</span>
          <p className="mt-1 font-mono text-3xl sm:text-4xl font-bold text-[#3F6212] dark:text-[#C6F135]">
            {fmt(calc.finalPrice)}
          </p>
          {calc.taxAmount > 0 && (
            <p className="mt-1 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
              Subtotal {fmt(calc.discountedPrice)} + Tax {fmt(calc.taxAmount)}
            </p>
          )}
        </div>

        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6">
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">You Save</span>
          <p className="mt-1 font-mono text-3xl sm:text-4xl font-bold text-[#0E7490] dark:text-[#22D3EE]">
            {fmt(calc.saved)}
          </p>
          <p className="mt-1 text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
            {discount || 0}% off original price
          </p>
        </div>
      </div>
    </div>
  );
};

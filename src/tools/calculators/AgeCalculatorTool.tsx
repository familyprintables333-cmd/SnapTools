import React, { useMemo, useState } from 'react';
import { Cake } from 'lucide-react';

function toInputDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseLocalDate(str: string): Date | null {
  if (!str) return null;
  const parts = str.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function diffCalendar(start: Date, end: Date) {
  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

export const AgeCalculatorTool: React.FC = () => {
  const todayStr = useMemo(() => toInputDate(new Date()), []);
  const [dob, setDob] = useState('1998-06-15');
  const [targetDate, setTargetDate] = useState(todayStr);

  const result = useMemo(() => {
    const start = parseLocalDate(dob);
    const end = parseLocalDate(targetDate);
    if (!start || !end) return { error: 'Enter valid dates.' };
    if (start > end) {
      return { error: "Birth date can't be after the target date." };
    }

    const { years, months, days } = diffCalendar(start, end);
    const msPerDay = 1000 * 60 * 60 * 24;
    const totalDays = Math.round((end.getTime() - start.getTime()) / msPerDay);
    const totalWeeks = Math.floor(totalDays / 7);
    const totalMonths = years * 12 + months;
    const bornWeekday = start.toLocaleDateString(undefined, { weekday: 'long' });

    // Next birthday relative to targetDate
    let nextBday = new Date(end.getFullYear(), start.getMonth(), start.getDate());
    if (nextBday <= end) {
      nextBday = new Date(end.getFullYear() + 1, start.getMonth(), start.getDate());
    }
    const until = diffCalendar(end, nextBday);
    const daysUntilBday = Math.round((nextBday.getTime() - end.getTime()) / msPerDay);
    const nextBdayWeekday = nextBday.toLocaleDateString(undefined, { weekday: 'long' });

    return {
      error: null,
      years,
      months,
      days,
      totalDays,
      totalWeeks,
      totalMonths,
      bornWeekday,
      untilMonths: until.months,
      untilDays: until.days,
      daysUntilBday,
      nextBdayWeekday,
      isBirthdayToday: start.getMonth() === end.getMonth() && start.getDate() === end.getDate(),
    };
  }, [dob, targetDate]);

  return (
    <div className="space-y-6">
      <p className="text-xs text-[var(--text-secondary)]">For estimate only. Not medical or financial advice.</p>
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="age-dob"
              className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
            >
              Date of Birth
            </label>
            <input
              id="age-dob"
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label
              htmlFor="age-target"
              className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1.5"
            >
              Age On Date
            </label>
            <input
              id="age-target"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full min-h-[46px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
        </div>
      </div>

      {result.error ? (
        <p role="alert" className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
          {result.error}
        </p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Exact Age Card */}
          <div className="lg:col-span-2 rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 space-y-5">
            <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Exact Age
            </span>
            <div className="flex flex-wrap items-baseline gap-4">
              <div>
                <span className="font-mono text-4xl sm:text-5xl font-bold text-[#3F6212] dark:text-[#C6F135]">
                  {result.years}
                </span>
                <span className="ml-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">years</span>
              </div>
              <div>
                <span className="font-mono text-3xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {result.months}
                </span>
                <span className="ml-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">months</span>
              </div>
              <div>
                <span className="font-mono text-3xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {result.days}
                </span>
                <span className="ml-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">days</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-black/8 dark:border-white/8">
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Months</span>
                <p className="font-mono text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {result.totalMonths?.toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Weeks</span>
                <p className="font-mono text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {result.totalWeeks?.toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total Days</span>
                <p className="font-mono text-base font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {result.totalDays?.toLocaleString()}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Born On</span>
                <p className="text-base font-semibold text-[#0E7490] dark:text-[#22D3EE]">
                  {result.bornWeekday}
                </p>
              </div>
            </div>
          </div>

          {/* Next Birthday */}
          <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 flex flex-col justify-between space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#7C5CFF]/15 text-[#5B21B6] dark:text-[#A78BFA]">
                <Cake className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Next Birthday</span>
                <p className="font-display font-bold text-[#111827] dark:text-[#F8FAFC]">
                  {result.isBirthdayToday ? 'Happy Birthday!' : `In ${result.daysUntilBday} days`}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 space-y-1">
              <p className="font-mono text-lg font-bold text-[#111827] dark:text-[#F8FAFC]">
                {result.untilMonths}m {result.untilDays}d
              </p>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Falls on a <strong className="text-[#111827] dark:text-[#F8FAFC]">{result.nextBdayWeekday}</strong>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

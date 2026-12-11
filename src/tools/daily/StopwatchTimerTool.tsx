import React, { useEffect, useRef, useState } from 'react';
import { Flag, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { playChimeSound } from '../../utils/fileHelpers';

interface LapItem {
  lap: number;
  splitMs: number;
  totalMs: number;
}

function formatMs(ms: number): string {
  const totalCs = Math.floor(ms / 10);
  const cs = totalCs % 100;
  const totalSec = Math.floor(totalCs / 100);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60) % 60;
  const hr = Math.floor(totalSec / 3600);
  const pad = (n: number) => String(n).padStart(2, '0');
  return hr > 0
    ? `${pad(hr)}:${pad(min)}:${pad(sec)}.${pad(cs)}`
    : `${pad(min)}:${pad(sec)}.${pad(cs)}`;
}

function formatCountdown(secTotal: number): string {
  const s = Math.max(0, Math.ceil(secTotal));
  const hr = Math.floor(s / 3600);
  const min = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hr > 0 ? `${pad(hr)}:${pad(min)}:${pad(sec)}` : `${pad(min)}:${pad(sec)}`;
}

export const StopwatchTimerTool: React.FC = () => {
  const [mode, setMode] = useState<'stopwatch' | 'timer'>('stopwatch');

  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swElapsed, setSwElapsed] = useState(0);
  const [laps, setLaps] = useState<LapItem[]>([]);
  const swStartRef = useRef<number>(0);

  // Timer state
  const [presetMins, setPresetMins] = useState(5);
  const [customMin, setCustomMin] = useState('5');
  const [customSec, setCustomSec] = useState('0');
  const [timerTotalSec, setTimerTotalSec] = useState(300);
  const [timerRemainingSec, setTimerRemainingSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerDone, setTimerDone] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const timerEndRef = useRef<number>(0);

  // Stopwatch loop
  useEffect(() => {
    if (!swRunning) return;
    swStartRef.current = performance.now() - swElapsed;
    let raf = 0;
    const tick = () => {
      setSwElapsed(performance.now() - swStartRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [swRunning]);

  // Countdown Timer loop
  useEffect(() => {
    if (!timerRunning) return;
    timerEndRef.current = Date.now() + timerRemainingSec * 1000;
    const id = window.setInterval(() => {
      const rem = (timerEndRef.current - Date.now()) / 1000;
      if (rem <= 0) {
        setTimerRemainingSec(0);
        setTimerRunning(false);
        setTimerDone(true);
        if (soundEnabled) playChimeSound();
      } else {
        setTimerRemainingSec(rem);
      }
    }, 100);
    return () => clearInterval(id);
  }, [timerRunning, soundEnabled]);

  const handleLap = () => {
    const prevTotal = laps.length > 0 ? laps[0].totalMs : 0;
    setLaps((prev) => [
      { lap: prev.length + 1, splitMs: swElapsed - prevTotal, totalMs: swElapsed },
      ...prev,
    ]);
  };

  const applyTimerDuration = (mins: number, secs: number) => {
    const total = Math.max(1, mins * 60 + secs);
    setTimerRunning(false);
    setTimerDone(false);
    setTimerTotalSec(total);
    setTimerRemainingSec(total);
  };

  const progress = timerTotalSec > 0 ? Math.max(0, timerRemainingSec / timerTotalSec) : 0;

  return (
    <div className="space-y-6">
      {/* Mode Switch */}
      <div className="inline-flex rounded-2xl bg-white dark:bg-[#151B2D] p-1 border border-black/8 dark:border-white/8">
        <button
          type="button"
          onClick={() => setMode('stopwatch')}
          className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
            mode === 'stopwatch'
              ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          Stopwatch
        </button>
        <button
          type="button"
          onClick={() => setMode('timer')}
          className={`min-h-[44px] px-5 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
            mode === 'timer'
              ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
              : 'text-[#64748B] dark:text-[#94A3B8]'
          }`}
        >
          Countdown Timer
        </button>
      </div>

      {mode === 'stopwatch' ? (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 sm:p-8 space-y-6">
          <div className="text-center py-4">
            <p className="font-mono text-5xl sm:text-6xl font-bold text-[#111827] dark:text-[#F8FAFC] tracking-tight">
              {formatMs(swElapsed)}
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setSwRunning((r) => !r)}
              className="min-h-[48px] min-w-[130px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 cursor-pointer"
            >
              {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{swRunning ? 'Pause' : swElapsed > 0 ? 'Resume' : 'Start'}</span>
            </button>

            <button
              type="button"
              disabled={!swRunning && swElapsed === 0}
              onClick={handleLap}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#111827] dark:text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
            >
              <Flag className="w-4 h-4" />
              <span>Lap</span>
            </button>

            <button
              type="button"
              disabled={swElapsed === 0 && laps.length === 0}
              onClick={() => {
                setSwRunning(false);
                setSwElapsed(0);
                setLaps([]);
              }}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#64748B] dark:text-[#94A3B8] disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>

          {laps.length > 0 && (
            <div className="pt-4 border-t border-black/8 dark:border-white/8 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs text-[#64748B] dark:text-[#94A3B8] border-b border-black/8 dark:border-white/8">
                    <th className="py-2 font-medium">Lap</th>
                    <th className="py-2 font-medium">Split</th>
                    <th className="py-2 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {laps.map((l) => (
                    <tr key={l.lap} className="border-b border-black/5 dark:border-white/5 last:border-0">
                      <td className="py-2.5 text-[#64748B] dark:text-[#94A3B8]">#{l.lap}</td>
                      <td className="py-2.5 text-[#3F6212] dark:text-[#C6F135]">{formatMs(l.splitMs)}</td>
                      <td className="py-2.5 text-right text-[#111827] dark:text-[#F8FAFC]">
                        {formatMs(l.totalMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[1, 3, 5, 10, 15, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setPresetMins(m);
                    setCustomMin(String(m));
                    setCustomSec('0');
                    applyTimerDuration(m, 0);
                  }}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-mono font-medium cursor-pointer ${
                    presetMins === m && timerTotalSec === m * 60
                      ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                      : 'border border-black/10 dark:border-white/10 text-[#64748B] dark:text-[#94A3B8]'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-pressed={soundEnabled}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#C6F135]" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>
          </div>

          {/* Custom Min / Sec */}
          <div className="flex flex-wrap items-end justify-center gap-3">
            <div>
              <label htmlFor="timer-min" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                Minutes
              </label>
              <input
                id="timer-min"
                type="number"
                min={0}
                max={999}
                value={customMin}
                onChange={(e) => {
                  setCustomMin(e.target.value);
                  applyTimerDuration(parseInt(e.target.value || '0', 10), parseInt(customSec || '0', 10));
                }}
                className="w-24 min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="timer-sec" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
                Seconds
              </label>
              <input
                id="timer-sec"
                type="number"
                min={0}
                max={59}
                value={customSec}
                onChange={(e) => {
                  setCustomSec(e.target.value);
                  applyTimerDuration(parseInt(customMin || '0', 10), parseInt(e.target.value || '0', 10));
                }}
                className="w-24 min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
              />
            </div>
          </div>

          {/* Display */}
          <div className="text-center space-y-3 py-2">
            <p
              className={`font-mono text-5xl sm:text-6xl font-bold tracking-tight ${
                timerDone ? 'text-[#3F6212] dark:text-[#C6F135]' : 'text-[#111827] dark:text-[#F8FAFC]'
              }`}
            >
              {formatCountdown(timerRemainingSec)}
            </p>
            <div className="mx-auto max-w-sm h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#C6F135] transition-all duration-150"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
            {timerDone && (
              <p className="text-sm font-semibold text-[#3F6212] dark:text-[#C6F135]">
                Time is up!
              </p>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (timerDone || timerRemainingSec <= 0) {
                  setTimerRemainingSec(timerTotalSec);
                  setTimerDone(false);
                }
                setTimerRunning((r) => !r);
              }}
              className="min-h-[48px] min-w-[130px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 cursor-pointer"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timerRunning ? 'Pause' : 'Start'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerDone(false);
                setTimerRemainingSec(timerTotalSec);
              }}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#64748B] dark:text-[#94A3B8] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

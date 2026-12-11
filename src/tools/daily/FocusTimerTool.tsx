import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { playChimeSound } from '../../utils/fileHelpers';

type Phase = 'focus' | 'short' | 'long';

const SESSION_STORAGE_KEY = 'snaptools_focus_sessions';

export const FocusTimerTool: React.FC = () => {
  const [focusMins, setFocusMins] = useState(25);
  const [shortMins, setShortMins] = useState(5);
  const [longMins, setLongMins] = useState(15);
  const [phase, setPhase] = useState<Phase>('focus');
  const [remainingSec, setRemainingSec] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [sessions, setSessions] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const endAtRef = useRef<number>(0);

  const durationForPhase = (p: Phase) =>
    (p === 'focus' ? focusMins : p === 'short' ? shortMins : longMins) * 60;

  useEffect(() => {
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, String(sessions));
    } catch {
      // Ignore storage failures
    }
  }, [sessions]);

  const switchPhase = (next: Phase, autoRun = false) => {
    setRunning(autoRun);
    setPhase(next);
    setRemainingSec(durationForPhase(next));
  };

  useEffect(() => {
    if (!running) return;
    endAtRef.current = Date.now() + remainingSec * 1000;

    const id = window.setInterval(() => {
      const rem = (endAtRef.current - Date.now()) / 1000;
      if (rem <= 0) {
        setRunning(false);
        if (soundOn) playChimeSound();
        if (phase === 'focus') {
          setSessions((prev) => {
            const nextCount = prev + 1;
            const nextPhase: Phase = nextCount % 4 === 0 ? 'long' : 'short';
            setPhase(nextPhase);
            setRemainingSec(durationForPhase(nextPhase));
            return nextCount;
          });
        } else {
          setPhase('focus');
          setRemainingSec(focusMins * 60);
        }
      } else {
        setRemainingSec(rem);
      }
    }, 200);

    return () => clearInterval(id);
  }, [running, phase, soundOn, focusMins, shortMins, longMins]);

  const totalSec = Math.max(1, durationForPhase(phase));
  const pct = Math.max(0, Math.min(1, remainingSec / totalSec));
  const ceilSec = Math.max(0, Math.ceil(remainingSec));
  const mm = String(Math.floor(ceilSec / 60)).padStart(2, '0');
  const ss = String(ceilSec % 60).padStart(2, '0');

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - pct);

  return (
    <div className="space-y-6">
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-6 sm:p-8 space-y-6">
        {/* Phase Selector + Session Counter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-2xl bg-[#F6F7FB] dark:bg-[#0B0F19] p-1 border border-black/8 dark:border-white/8">
            {(
              [
                { id: 'focus', label: 'Focus' },
                { id: 'short', label: 'Short Break' },
                { id: 'long', label: 'Long Break' },
              ] as { id: Phase; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => switchPhase(item.id, false)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                  phase === item.id
                    ? 'bg-[#C6F135] text-[#0B0F19] font-semibold'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-xs sm:text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]">
              Sessions: <span className="text-[#3F6212] dark:text-[#C6F135]">{sessions}</span>
            </span>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label={soundOn ? 'Mute sound' : 'Enable sound'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-[#C6F135]" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Circular Timer Ring */}
        <div className="flex flex-col items-center justify-center py-2">
          <div className="relative flex items-center justify-center w-52 h-52">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 200 200" aria-hidden="true">
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="10"
                className="text-black/10 dark:text-white/10"
              />
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke={phase === 'focus' ? '#C6F135' : '#22D3EE'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-200"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {phase === 'focus' ? 'Focus' : phase === 'short' ? 'Short Break' : 'Long Break'}
              </span>
              <span className="font-mono text-4xl font-bold text-[#111827] dark:text-[#F8FAFC]">
                {mm}:{ss}
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="min-h-[48px] min-w-[140px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pause' : 'Start'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next: Phase = phase === 'focus' ? 'short' : 'focus';
              switchPhase(next, false);
            }}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
            <span>Skip</span>
          </button>

          <button
            type="button"
            onClick={() => switchPhase(phase, false)}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#64748B] dark:text-[#94A3B8] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>

        {/* Adjustable Intervals */}
        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-black/8 dark:border-white/8">
          <div>
            <label htmlFor="focus-dur" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
              Focus (min)
            </label>
            <input
              id="focus-dur"
              type="number"
              min={1}
              max={120}
              value={focusMins}
              onChange={(e) => {
                const v = Math.max(1, Math.min(120, Number(e.target.value) || 25));
                setFocusMins(v);
                if (phase === 'focus' && !running) setRemainingSec(v * 60);
              }}
              className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label htmlFor="short-dur" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
              Short Break
            </label>
            <input
              id="short-dur"
              type="number"
              min={1}
              max={60}
              value={shortMins}
              onChange={(e) => {
                const v = Math.max(1, Math.min(60, Number(e.target.value) || 5));
                setShortMins(v);
                if (phase === 'short' && !running) setRemainingSec(v * 60);
              }}
              className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>

          <div>
            <label htmlFor="long-dur" className="block text-xs text-[#64748B] dark:text-[#94A3B8] mb-1">
              Long Break
            </label>
            <input
              id="long-dur"
              type="number"
              min={1}
              max={90}
              value={longMins}
              onChange={(e) => {
                const v = Math.max(1, Math.min(90, Number(e.target.value) || 15));
                setLongMins(v);
                if (phase === 'long' && !running) setRemainingSec(v * 60);
              }}
              className="w-full min-h-[44px] rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 font-mono text-sm text-[#111827] dark:text-[#F8FAFC]"
            />
          </div>
        </div>

        {sessions > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setSessions(0)}
              className="text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-red-500 cursor-pointer"
            >
              Reset session count
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

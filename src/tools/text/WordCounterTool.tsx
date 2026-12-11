import React, { useMemo, useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';

const SAMPLE_TEXT =
  'SnapTools helps you count words, edit images, convert PDFs, and run quick math right in your browser without uploading files.';

export const WordCounterTool: React.FC = () => {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const charsWithSpaces = text.length;
    const charsNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
      : 0;
    const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
    const readingSec = Math.ceil((words / 200) * 60);
    const speakingSec = Math.ceil((words / 130) * 60);

    const formatDuration = (secs: number) => {
      if (secs === 0) return '0 sec';
      if (secs < 60) return `${secs} sec`;
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      return rem > 0 ? `${mins} min ${rem} sec` : `${mins} min`;
    };

    return {
      words,
      charsWithSpaces,
      charsNoSpaces,
      sentences,
      paragraphs,
      lines,
      readingTime: formatDuration(readingSec),
      speakingTime: formatDuration(speakingSec),
    };
  }, [text]);

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Words', value: stats.words.toLocaleString(), accent: 'text-[#3F6212] dark:text-[#C6F135]' },
          { label: 'Characters', value: stats.charsWithSpaces.toLocaleString(), accent: 'text-[#111827] dark:text-[#F8FAFC]' },
          { label: 'No Spaces', value: stats.charsNoSpaces.toLocaleString(), accent: 'text-[#111827] dark:text-[#F8FAFC]' },
          { label: 'Sentences', value: stats.sentences.toLocaleString(), accent: 'text-[#0E7490] dark:text-[#22D3EE]' },
          { label: 'Paragraphs', value: stats.paragraphs.toLocaleString(), accent: 'text-[#111827] dark:text-[#F8FAFC]' },
          { label: 'Lines', value: stats.lines.toLocaleString(), accent: 'text-[#111827] dark:text-[#F8FAFC]' },
          { label: 'Reading Time', value: stats.readingTime, accent: 'text-[#5B21B6] dark:text-[#A78BFA]' },
          { label: 'Speaking Time', value: stats.speakingTime, accent: 'text-[#111827] dark:text-[#F8FAFC]' },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-[20px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-4"
          >
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">{item.label}</span>
            <p className={`mt-1 font-mono text-xl sm:text-2xl font-bold ${item.accent}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Textarea */}
      <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="word-counter-input"
            className="text-sm font-semibold text-[#111827] dark:text-[#F8FAFC]"
          >
            Your Text
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setText(SAMPLE_TEXT)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] cursor-pointer"
            >
              Sample Text
            </button>
            <button
              type="button"
              disabled={!text}
              onClick={handleCopy}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-black/10 dark:border-white/10 text-xs font-medium text-[#111827] dark:text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#C6F135]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              disabled={!text}
              onClick={() => setText('')}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="word-counter-input"
          rows={10}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing or paste your text here..."
          className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 text-sm sm:text-base text-[#111827] dark:text-[#F8FAFC] leading-relaxed focus:outline-none focus:border-[#C6F135]"
        />
      </div>
    </div>
  );
};

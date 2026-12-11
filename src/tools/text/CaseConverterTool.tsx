import React, { useState } from 'react';
import { Check, Copy, Download, Trash2 } from 'lucide-react';
import { downloadBlob } from '../../utils/fileHelpers';

export const CaseConverterTool: React.FC = () => {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  const toTitleCase = (str: string) =>
    str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());

  const toSentenceCase = (str: string) =>
    str
      .toLowerCase()
      .replace(/(^\s*\w|[.!?]\s+\w)/g, (match) => match.toUpperCase());

  const toAlternatingCase = (str: string) => {
    let upper = false;
    return str
      .split('')
      .map((ch) => {
        if (/[a-z]/i.test(ch)) {
          const out = upper ? ch.toUpperCase() : ch.toLowerCase();
          upper = !upper;
          return out;
        }
        return ch;
      })
      .join('');
  };

  const applyTransform = (fn: (s: string) => string) => {
    setText((prev) => fn(prev));
  };

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-[24px] border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] p-5 sm:p-6 space-y-5">
      <div>
        <label
          htmlFor="case-converter-input"
          className="block text-sm font-semibold text-[#111827] dark:text-[#F8FAFC] mb-2"
        >
          Your Text
        </label>
        <textarea
          id="case-converter-input"
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste or type text, then pick a case option below..."
          className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 text-sm sm:text-base text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#C6F135]"
        />
      </div>

      {/* Case Action Buttons */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => applyTransform((s) => s.toUpperCase())}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 transition cursor-pointer"
        >
          UPPERCASE
        </button>
        <button
          type="button"
          onClick={() => applyTransform((s) => s.toLowerCase())}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
        >
          lowercase
        </button>
        <button
          type="button"
          onClick={() => applyTransform(toTitleCase)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
        >
          Title Case
        </button>
        <button
          type="button"
          onClick={() => applyTransform(toSentenceCase)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
        >
          Sentence case
        </button>
        <button
          type="button"
          onClick={() => applyTransform(toAlternatingCase)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 cursor-pointer"
        >
          aLtErNaTiNg cAsE
        </button>
      </div>

      {/* Utility Row */}
      <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-black/8 dark:border-white/8">
        <button
          type="button"
          disabled={!text}
          onClick={handleCopy}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7C5CFF] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied' : 'Copy Text'}</span>
        </button>

        <button
          type="button"
          disabled={!text}
          onClick={() =>
            downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'converted-case.txt')
          }
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#111827] dark:text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download .txt</span>
        </button>

        <button
          type="button"
          disabled={!text}
          onClick={() => setText('')}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear</span>
        </button>
      </div>
    </div>
  );
};

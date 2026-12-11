import React, { useState } from 'react';
import { Check, Copy, Download, Trash2 } from 'lucide-react';
import { downloadBlob } from '../../utils/fileHelpers';

export const TextCleanerTool: React.FC = () => {
  const [text, setText] = useState('');
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [trimSpaces, setTrimSpaces] = useState(true);
  const [removeEmptyLines, setRemoveEmptyLines] = useState(true);
  const [sortOrder, setSortOrder] = useState<'none' | 'asc' | 'desc'>('none');
  const [lastSummary, setLastSummary] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleClean = () => {
    const beforeLines = text ? text.split(/\r\n|\r|\n/).length : 0;
    let lines = text.split(/\r\n|\r|\n/);

    if (trimSpaces) {
      lines = lines.map((line) => line.trim().replace(/[ \t]{2,}/g, ' '));
    }

    if (removeEmptyLines) {
      lines = lines.filter((line) => line.length > 0);
    }

    if (removeDuplicates) {
      const seen = new Set<string>();
      lines = lines.filter((line) => {
        if (seen.has(line)) return false;
        seen.add(line);
        return true;
      });
    }

    if (sortOrder === 'asc') {
      lines.sort((a, b) => a.localeCompare(b));
    } else if (sortOrder === 'desc') {
      lines.sort((a, b) => b.localeCompare(a));
    }

    setText(lines.join('\n'));
    setLastSummary(`Done: ${beforeLines} line${beforeLines === 1 ? '' : 's'} trimmed to ${lines.length}.`);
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
          htmlFor="text-cleaner-input"
          className="block text-sm font-semibold text-[#111827] dark:text-[#F8FAFC] mb-2"
        >
          Your Lines
        </label>
        <textarea
          id="text-cleaner-input"
          rows={9}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setLastSummary(null);
          }}
          placeholder="Paste lists, logs, or messy text lines here..."
          className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-[#F6F7FB] dark:bg-[#0B0F19] p-4 font-mono text-sm text-[#111827] dark:text-[#F8FAFC] focus:outline-none focus:border-[#C6F135]"
        />
      </div>

      {/* Cleaning Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="flex items-center gap-2.5 min-h-[44px] rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 py-2 text-sm text-[#111827] dark:text-[#F8FAFC] cursor-pointer">
          <input
            type="checkbox"
            checked={removeDuplicates}
            onChange={(e) => setRemoveDuplicates(e.target.checked)}
            className="h-4 w-4 accent-[#C6F135]"
          />
          <span>Remove duplicates</span>
        </label>

        <label className="flex items-center gap-2.5 min-h-[44px] rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 py-2 text-sm text-[#111827] dark:text-[#F8FAFC] cursor-pointer">
          <input
            type="checkbox"
            checked={trimSpaces}
            onChange={(e) => setTrimSpaces(e.target.checked)}
            className="h-4 w-4 accent-[#C6F135]"
          />
          <span>Trim extra spaces</span>
        </label>

        <label className="flex items-center gap-2.5 min-h-[44px] rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3.5 py-2 text-sm text-[#111827] dark:text-[#F8FAFC] cursor-pointer">
          <input
            type="checkbox"
            checked={removeEmptyLines}
            onChange={(e) => setRemoveEmptyLines(e.target.checked)}
            className="h-4 w-4 accent-[#C6F135]"
          />
          <span>Remove empty lines</span>
        </label>

        <div>
          <label htmlFor="text-sort-order" className="sr-only">
            Sort lines
          </label>
          <select
            id="text-sort-order"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as 'none' | 'asc' | 'desc')}
            className="w-full min-h-[44px] rounded-xl border border-black/8 dark:border-white/8 bg-[#F6F7FB] dark:bg-[#0B0F19] px-3 text-sm text-[#111827] dark:text-[#F8FAFC]"
          >
            <option value="none">Keep original order</option>
            <option value="asc">Sort A → Z</option>
            <option value="desc">Sort Z → A</option>
          </select>
        </div>
      </div>

      {lastSummary && (
        <p className="text-xs font-mono text-[#3F6212] dark:text-[#C6F135]">{lastSummary}</p>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={!text}
          onClick={handleClean}
          className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#C6F135] text-[#0B0F19] font-semibold text-sm hover:brightness-95 disabled:opacity-40 cursor-pointer"
        >
          Clean Text
        </button>

        <button
          type="button"
          disabled={!text}
          onClick={handleCopy}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#111827] dark:text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4 text-[#C6F135]" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>

        <button
          type="button"
          disabled={!text}
          onClick={() =>
            downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'cleaned-text.txt')
          }
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-2xl border border-black/10 dark:border-white/10 text-sm font-medium text-[#111827] dark:text-[#F8FAFC] disabled:opacity-40 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download .txt</span>
        </button>

        <button
          type="button"
          disabled={!text}
          onClick={() => {
            setText('');
            setLastSummary(null);
          }}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear</span>
        </button>
      </div>
    </div>
  );
};

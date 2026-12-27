import React from 'react';
import { ArrowLeft, Heart, ShieldCheck } from 'lucide-react';
import { ToolDefinition } from '../types/tools';
import { ToolIcon } from './ToolIcon';
import { AdBannerSlot } from './AdBannerSlot';

interface ToolShellProps {
  tool: ToolDefinition;
  isFavourite: boolean;
  onToggleFavourite: () => void;
  onBack: () => void;
  children: React.ReactNode;
}

export const ToolShell: React.FC<ToolShellProps> = ({
  tool,
  isFavourite,
  onToggleFavourite,
  onBack,
  children,
}) => {
  return (
    <div className="mx-auto w-full max-w-4xl">
      {/* Top Tool Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-3.5 py-2 rounded-2xl border border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] text-sm font-medium text-[#111827] dark:text-[#F8FAFC] hover:border-[#C6F135]/60 transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onToggleFavourite}
          aria-pressed={isFavourite}
          aria-label={isFavourite ? `Remove ${tool.name} from favourites` : `Add ${tool.name} to favourites`}
          className={`inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-4 py-2 rounded-2xl border text-sm font-medium transition-colors cursor-pointer shrink-0 ${
            isFavourite
              ? 'border-[#C6F135]/60 bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135]'
              : 'border-black/8 dark:border-white/8 bg-white dark:bg-[#151B2D] text-[#64748B] dark:text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
          <span className="hidden sm:inline">{isFavourite ? 'Saved' : 'Favourite'}</span>
        </button>
      </div>

      {/* Tool Identity Banner */}
      <div className="mb-6 rounded-[24px] border border-black/8 dark:border-white/8 bg-white/90 dark:bg-[#151B2D]/90 backdrop-blur-md p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C6F135]/25 to-[#7C5CFF]/25 border border-black/8 dark:border-white/10 text-[#3F6212] dark:text-[#C6F135]">
              <ToolIcon id={tool.id} className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span>{tool.category}</span>
                <span aria-hidden="true">·</span>
                <span>Runs in your browser</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-bold text-[#111827] dark:text-[#F8FAFC] tracking-tight">
                {tool.name}
              </h1>
              <p className="mt-0.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
                {tool.description}
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* Main Tool Workspace */}
      <section aria-label={tool.name} className="space-y-6">
        {children} {(tool.id === 'loan-emi' || tool.id === 'bmi-calculator' || tool.id === 'age-calculator' || tool.id === 'percentage-calculator' || tool.id === 'discount-calculator') && (<p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">For estimate only. Not medical or financial advice. Loan results assume the interest rate and term you enter stay fixed and exclude fees, taxes and insurance unless you include them in the amount.</p>)} {tool.id === 'background-remover' && (<p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Background removal results may not be perfect. Please check edges, hair and transparent areas before using the image.</p>)}
      </section>

      {/* Reserved Slim Footer Banner Space */}
      <AdBannerSlot />
    </div>
  );
};

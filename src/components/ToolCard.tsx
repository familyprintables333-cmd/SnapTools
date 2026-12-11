import React from 'react';
import { Heart } from 'lucide-react';
import { ToolDefinition } from '../types/tools';
import { ToolIcon } from './ToolIcon';

interface ToolCardProps {
  tool: ToolDefinition;
  isFavourite: boolean;
  onOpen: (id: ToolDefinition['id']) => void;
  onToggleFavourite: (id: ToolDefinition['id']) => void;
}

const ACCENT_ICON_STYLES: Record<ToolDefinition['accent'], string> = {
  lime: 'bg-[#C6F135]/15 text-[#3F6212] dark:text-[#C6F135] border-[#C6F135]/25',
  violet: 'bg-[#7C5CFF]/15 text-[#5B21B6] dark:text-[#A78BFA] border-[#7C5CFF]/25',
  cyan: 'bg-[#22D3EE]/15 text-[#0E7490] dark:text-[#22D3EE] border-[#22D3EE]/25',
};

export const ToolCard: React.FC<ToolCardProps> = ({
  tool,
  isFavourite,
  onOpen,
  onToggleFavourite,
}) => {
  return (
    <div
      onClick={() => onOpen(tool.id)}
      className="group relative min-w-0 flex flex-col justify-between rounded-[18px] sm:rounded-[22px] border border-black/8 dark:border-white/8 bg-white/90 dark:bg-[#151B2D]/90 backdrop-blur-md p-3.5 sm:p-5 transition-all duration-150 hover:border-[#C6F135]/50 hover:-translate-y-0.5 shadow-sm cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(tool.id);
          }}
          aria-label={`Open ${tool.name}`}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6F135] rounded-2xl cursor-pointer shrink-0"
        >
          <div
            className={`inline-flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl border transition-transform duration-150 group-hover:scale-105 ${ACCENT_ICON_STYLES[tool.accent]}`}
          >
            <ToolIcon id={tool.id} className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavourite(tool.id);
          }}
          aria-pressed={isFavourite}
          aria-label={isFavourite ? `Remove ${tool.name} from favourites` : `Add ${tool.name} to favourites`}
          className={`min-w-[44px] min-h-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-2xl transition-colors cursor-pointer shrink-0 ${
            isFavourite
              ? 'text-[#3F6212] dark:text-[#C6F135] hover:bg-[#C6F135]/15'
              : 'text-[#94A3B8] hover:text-[#111827] dark:hover:text-[#F8FAFC] hover:bg-black/5 dark:hover:bg-white/5'
          }`}
        >
          <Heart className={`w-4 h-4 sm:w-4.5 sm:h-4.5 ${isFavourite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpen(tool.id);
        }}
        className="mt-3 sm:mt-4 w-full min-w-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C6F135] rounded-xl cursor-pointer"
      >
        <h3 className="font-display text-sm sm:text-base font-bold text-[#111827] dark:text-[#F8FAFC] leading-snug break-words">
          {tool.name}
        </h3>
        <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] leading-snug sm:leading-relaxed break-words">
          {tool.description}
        </p>
      </button>
    </div>
  );
};

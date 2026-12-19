'use client';

import { Info } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { CHART_PALETTE } from '@/constants/constants';

export const MILESTONE_LINE_COLOR = CHART_PALETTE.sky;

interface MilestoneLabelProps {
  viewBox?: { x?: number; y?: number };
  title: string;
  subtitle?: string;
}

/** SVG `foreignObject` label rendering an interactive blue `(i)` tooltip above a `ReferenceLine`. */
export function MilestoneLabel({ viewBox, title, subtitle }: MilestoneLabelProps) {
  const x = viewBox?.x;
  const y = viewBox?.y;
  if (typeof x !== 'number' || typeof y !== 'number') {
    return null;
  }

  return (
    <foreignObject x={x - 10} y={y - 20} width={20} height={20} className="overflow-visible">
      <div className="flex size-5 items-center justify-center">
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                aria-label={title}
                onClick={(event) => event.stopPropagation()}
                className="inline-flex size-4 cursor-help items-center justify-center rounded-full bg-background text-sky-400 transition-colors hover:text-sky-300"
              >
                <Info className="size-4" aria-hidden="true" />
              </button>
            }
          />
          <TooltipContent side="top" className="max-w-64 flex-col items-start gap-0.5 px-3 py-2 text-left">
            <span className="font-semibold text-sm">{title}</span>
            {subtitle && <span className="text-xs opacity-80">{subtitle}</span>}
          </TooltipContent>
        </Tooltip>
      </div>
    </foreignObject>
  );
}

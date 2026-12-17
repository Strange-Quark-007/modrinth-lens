'use client';

import { Clock, Info, type LucideIcon } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatDateTime } from '@/lib/format';

/** One stage rendered in the publication timeline stepper. */
export interface TimelineStep {
  key: string;
  icon: LucideIcon;
  iconClass: string;
  iconOffsetClass?: string;
  label: string;
  sublabel?: string;
  info?: ReactNode;
  infoLabel?: string;
  timestamp: string;
  connector: string | null;
  connectorNote?: string | null;
}

interface StepInfoTooltipProps {
  info: ReactNode;
  label: string;
}

function StepInfoTooltip({ info, label }: StepInfoTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            className="inline-flex cursor-help text-muted-foreground hover:text-foreground"
          >
            <Info className="size-3.5" aria-hidden="true" />
          </button>
        }
      />
      <TooltipContent className="max-w-xs">
        <div className="space-y-1.5">{info}</div>
      </TooltipContent>
    </Tooltip>
  );
}

interface TimelineStepRowProps {
  step: TimelineStep;
}

function TimelineStepRow({ step }: TimelineStepRowProps) {
  const Icon = step.icon;

  return (
    <div className="flex items-start gap-3.5">
      <div className={`flex size-9 shrink-0 items-center justify-center rounded-full border ${step.iconClass}`}>
        <Icon className={`size-5 ${step.iconOffsetClass ?? ''}`} aria-hidden="true" />
      </div>

      <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pt-1.5">
        <div className="min-w-0 flex-1">
          <span className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-foreground">
            {step.label}
            {step.info && <StepInfoTooltip info={step.info} label={step.infoLabel ?? step.label} />}
          </span>
          {step.sublabel && (
            <div className="mt-0.5 break-all font-mono text-xs text-muted-foreground">{step.sublabel}</div>
          )}
        </div>

        <span className="shrink-0 font-mono text-sm tabular-nums text-muted-foreground">
          {formatDateTime(step.timestamp)}
        </span>
      </div>
    </div>
  );
}

interface TimelineConnectorProps {
  connector: string | null;
  note?: string | null;
}

function TimelineConnector({ connector, note }: TimelineConnectorProps) {
  if (!connector && !note) {
    return (
      <div className="flex w-9 justify-center py-0.5">
        <div className="h-4 w-px bg-muted-foreground/60" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3.5 py-0.5">
      <div className="flex w-9 shrink-0 flex-col items-center">
        <div className="h-2.5 w-px bg-muted-foreground/60" />
        <Clock className="my-0.5 size-4 text-muted-foreground/75" aria-hidden="true" />
        <div className="h-2.5 w-px bg-muted-foreground/60" />
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-muted-foreground">
        {connector && <span>{connector}</span>}
        {connector && note && (
          <span className="text-muted-foreground/60" aria-hidden="true">
            |
          </span>
        )}
        {note && <span>{note}</span>}
      </div>
    </div>
  );
}

interface TimelineStepperProps {
  steps: TimelineStep[];
}

/**
 * Vertical timeline of publication stages with duration connectors.
 *
 * @param props - Ordered timeline stages.
 */
export function TimelineStepper({ steps }: TimelineStepperProps) {
  return (
    <div className="rounded-lg border border-border bg-secondary p-4">
      {steps.map((step, index) => (
        <Fragment key={step.key}>
          <TimelineStepRow step={step} />
          {index < steps.length - 1 && <TimelineConnector connector={step.connector} note={step.connectorNote} />}
        </Fragment>
      ))}
    </div>
  );
}

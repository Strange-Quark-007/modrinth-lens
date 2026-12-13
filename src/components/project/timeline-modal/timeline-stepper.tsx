'use client';

import { Clock, Info, type LucideIcon } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';

import { Text } from '@/components/typography/text';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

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

function formatDateTime(iso?: string | null): string {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  });
}

interface TimelineStepperProps {
  steps: TimelineStep[];
}

export function TimelineStepper({ steps }: TimelineStepperProps) {
  return (
    <div className="rounded-lg border border-border bg-secondary p-4">
      {steps.map((step, index) => {
        const Icon = step.icon;
        const isLast = index === steps.length - 1;
        return (
          <Fragment key={step.key}>
            <div className="flex items-start gap-3.5">
              <div className={`flex size-9 shrink-0 items-center justify-center rounded-full border ${step.iconClass}`}>
                <Icon className={`size-5 ${step.iconOffsetClass ?? ''}`} aria-hidden="true" />
              </div>

              <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pt-1.5">
                <div className="min-w-0 flex-1">
                  <Text
                    as="span"
                    variant="inherit"
                    className="inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-foreground"
                  >
                    {step.label}
                    {step.info && (
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <button
                              type="button"
                              aria-label={step.infoLabel ?? step.label}
                              className="inline-flex cursor-help text-muted-foreground hover:text-foreground"
                            >
                              <Info className="size-3.5" aria-hidden="true" />
                            </button>
                          }
                        />
                        <TooltipContent className="max-w-xs">
                          <div className="space-y-1.5">{step.info}</div>
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </Text>
                  {step.sublabel && (
                    <Text
                      as="div"
                      variant="inherit"
                      className="mt-0.5 break-all font-mono text-xs text-muted-foreground"
                    >
                      {step.sublabel}
                    </Text>
                  )}
                </div>
                <Text
                  as="span"
                  variant="inherit"
                  className="shrink-0 font-mono text-sm tabular-nums text-muted-foreground"
                >
                  {formatDateTime(step.timestamp)}
                </Text>
              </div>
            </div>

            {!isLast && (
              <div className="flex items-center gap-3.5 py-0.5">
                <div className="flex w-9 shrink-0 flex-col items-center">
                  <div className="h-2.5 w-px bg-border" />
                  <Clock className="my-0.5 size-4 text-muted-foreground/75" aria-hidden="true" />
                  <div className="h-2.5 w-px bg-border" />
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-muted-foreground">
                  {step.connector && (
                    <Text as="span" variant="inherit">
                      {step.connector}
                    </Text>
                  )}
                  {step.connectorNote && (
                    <>
                      <Text as="span" variant="inherit" className="text-border" aria-hidden="true">
                        |
                      </Text>
                      <Text as="span" variant="inherit" className="text-sm">
                        {step.connectorNote}
                      </Text>
                    </>
                  )}
                </div>
              </div>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

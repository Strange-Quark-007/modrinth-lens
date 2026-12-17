'use client';

import { Slider as SliderPrimitive } from '@base-ui/react/slider';
import { cn } from 'cn';

interface SliderProps {
  value: number[];
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  className?: string;
  onValueChange: (value: number[]) => void;
  onValueCommitted?: (value: number[]) => void;
  getAriaLabel?: (index: number) => string;
}

function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  disabled,
  className,
  onValueChange,
  onValueCommitted,
  getAriaLabel,
}: SliderProps) {
  return (
    <SliderPrimitive.Root
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      thumbAlignment="edge"
      className={cn('w-full', className)}
      onValueChange={(next) => onValueChange(Array.isArray(next) ? [...next] : [next])}
      onValueCommitted={
        onValueCommitted ? (next) => onValueCommitted(Array.isArray(next) ? [...next] : [next]) : undefined
      }
    >
      <SliderPrimitive.Control className="relative flex w-full cursor-pointer touch-none items-center py-2 select-none data-disabled:cursor-not-allowed data-disabled:opacity-50">
        <SliderPrimitive.Track className="relative h-1.5 w-full rounded-full bg-foreground/15 dark:bg-background">
          <SliderPrimitive.Indicator className="h-full rounded-full bg-primary" />
          {value.map((_, index) => (
            <SliderPrimitive.Thumb
              // Thumb count is fixed by the controlled value length.
              key={index}
              index={index}
              getAriaLabel={getAriaLabel}
              className="block size-4 shrink-0 cursor-grab rounded-full border-2 border-primary bg-background shadow-sm transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing disabled:pointer-events-none disabled:opacity-50"
            />
          ))}
        </SliderPrimitive.Track>
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  );
}

export { Slider };

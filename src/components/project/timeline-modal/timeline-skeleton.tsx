import { Skeleton } from '@/components/ui/skeleton';

const SUMMARY_CARD_CLASS = 'h-22 rounded-lg';
const STEPPER_CLASS = 'h-44 w-full rounded-lg';

export function TimelineSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Skeleton key={idx} className={SUMMARY_CARD_CLASS} />
        ))}
      </div>
      <Skeleton className={STEPPER_CLASS} />
    </div>
  );
}

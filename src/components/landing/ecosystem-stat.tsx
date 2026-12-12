import { Text } from '@/components/typography/text';
import { Skeleton } from '@/components/ui/skeleton';

interface EcosystemStatProps {
  label: string;
  value: string;
  sublabel: string;
  meta?: string;
  title?: string;
  isLoading?: boolean;
}

export function EcosystemStat({ label, value, sublabel, meta, title, isLoading = false }: EcosystemStatProps) {
  return (
    <div title={title} className="rounded-lg border border-border bg-(--surface) p-4 shadow-xs">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-foreground">
        {isLoading ? <Skeleton className="h-7 w-20" /> : value}
      </dd>
      <div className="mt-2 flex items-center justify-between gap-2 border-t border-foreground/15 pt-2">
        {isLoading ? (
          <Skeleton className="h-3.5 w-28" />
        ) : (
          <>
            <Text variant="small" muted className="text-xs leading-snug">
              {sublabel}
            </Text>
            {meta && (
              <Text variant="small" muted className="shrink-0 font-mono text-xs leading-snug">
                {meta}
              </Text>
            )}
          </>
        )}
      </div>
    </div>
  );
}

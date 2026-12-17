import { useQuery } from '@tanstack/react-query';

import { modrinthKeys } from '@/hooks/modrinth/query-keys';

/**
 * Shared client-side timestamp (refreshed every minute) for SSR-safe relative time formatting.
 *
 * @returns Current epoch milliseconds once hydrated, otherwise undefined.
 */
export function useNowMs(): number | undefined {
  const { data } = useQuery({
    queryKey: modrinthKeys.clientNow(),
    queryFn: () => Date.now(),
    staleTime: 60 * 1000,
  });

  return data;
}

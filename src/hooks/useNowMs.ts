import { useQuery } from '@tanstack/react-query';

/**
 * Shared client-side timestamp (refreshed every minute) for SSR-safe relative time formatting.
 */
export function useNowMs(): number | undefined {
  const { data } = useQuery({
    queryKey: ['client-now'],
    queryFn: () => Date.now(),
    staleTime: 60 * 1000,
  });

  return data;
}

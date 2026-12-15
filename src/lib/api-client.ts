import { QueryKey, useMutation, UseMutationOptions, useQuery, UseQueryOptions } from '@tanstack/react-query';

export interface ApiClientConfig {
  baseUrl?: string;
  defaultStaleTime?: number;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function createApiClient({ baseUrl = '', defaultStaleTime }: ApiClientConfig = {}) {
  async function fetcher<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
    const { method = 'GET', ...rest } = options || {};
    const res = await fetch(`${baseUrl}${endpoint}`, { method, ...rest });
    if (!res.ok) {
      let errorMsg = 'An error occurred';
      try {
        const errorData = await res.json();
        errorMsg = errorData.message || errorMsg;
      } catch {}
      throw new ApiError(errorMsg, res.status);
    }

    const text = await res.text();
    if (!text) {
      return null;
    }

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error('Invalid JSON response');
    }
  }

  function useApiQuery<TData, TError = Error, TQueryKey extends QueryKey = QueryKey>(
    queryKey: TQueryKey,
    endpoint: string,
    options?: Omit<UseQueryOptions<TData | null, TError, TData | null, TQueryKey>, 'queryKey' | 'queryFn'>,
    fetchOptions?: RequestInit
  ) {
    return useQuery<TData | null, TError, TData | null, TQueryKey>({
      queryKey,
      queryFn: () => fetcher<TData>(endpoint, { method: 'GET', ...fetchOptions }),
      staleTime: defaultStaleTime,
      ...options,
    });
  }

  function useApiMutation<TData, TError = Error, TVariables = void, TContext = unknown>(
    endpoint: string | ((variables: TVariables) => string),
    options?: Omit<UseMutationOptions<TData | null, TError, TVariables, TContext>, 'mutationFn'>,
    fetchOptions?: RequestInit
  ) {
    return useMutation<TData | null, TError, TVariables, TContext>({
      mutationFn: async (variables: TVariables) => {
        const url = typeof endpoint === 'function' ? endpoint(variables) : endpoint;
        const headers = new Headers(fetchOptions?.headers);

        if (!headers.has('Content-Type')) {
          headers.set('Content-Type', 'application/json');
        }
        return fetcher<TData>(url, {
          ...fetchOptions,
          method: fetchOptions?.method || 'POST',
          headers,
          body: variables === undefined ? undefined : JSON.stringify(variables),
        });
      },
      ...options,
    });
  }

  return {
    fetcher,
    useApiQuery,
    useApiMutation,
  };
}

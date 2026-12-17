import { QueryKey, useMutation, UseMutationOptions, useQuery, UseQueryOptions } from '@tanstack/react-query';

/** Configuration for {@link createApiClient}. */
export interface ApiClientConfig {
  /** Base URL prepended to every endpoint path. */
  baseUrl?: string;
  /** Default TanStack Query stale time in milliseconds. */
  defaultStaleTime?: number;
}

/** Error thrown when the API returns a non-2xx response. */
export class ApiError extends Error {
  /** HTTP status code of the failed response. */
  readonly status: number;

  /**
   * @param message - Error message from the response body or a fallback.
   * @param status - HTTP status code.
   */
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Create a typed JSON API client backed by TanStack Query hooks.
 *
 * @param config - Base URL and default cache settings.
 * @returns Fetch helper plus `useApiQuery` and `useApiMutation` hooks.
 */
export function createApiClient({ baseUrl = '', defaultStaleTime }: ApiClientConfig = {}) {
  /**
   * Fetch and parse a JSON endpoint.
   *
   * @param endpoint - Path appended to the configured base URL.
   * @param options - Standard `fetch` options.
   * @returns Parsed JSON body, or null for an empty response.
   * @throws {ApiError} When the response status is not OK.
   */
  async function fetcher<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
    const { method = 'GET', ...rest } = options || {};
    const res = await fetch(`${baseUrl}${endpoint}`, { method, ...rest });
    if (!res.ok) {
      let errorMsg = 'An error occurred';
      try {
        const errorData = (await res.json()) as { message?: string };
        errorMsg = errorData.message || errorMsg;
      } catch {
        // Non-JSON error body; keep the fallback message.
      }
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

  /**
   * Declarative GET query for an API endpoint.
   *
   * @param queryKey - TanStack Query key.
   * @param endpoint - API path.
   * @param options - Query options; `queryKey` and `queryFn` are managed here.
   * @param fetchOptions - Extra `fetch` options.
   */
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

  /**
   * Declarative JSON mutation for an API endpoint.
   *
   * @param endpoint - Static path or function deriving a path from mutation variables.
   * @param options - Mutation options; `mutationFn` is managed here.
   * @param fetchOptions - Extra `fetch` options.
   */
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

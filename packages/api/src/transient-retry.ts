import type { SWRConfiguration } from "swr";

const TRANSIENT_ERROR_CODES = new Set([
  "SERVICE_UNAVAILABLE",
  "INTERNAL_SERVER_ERROR",
  "TIMEOUT",
  "RATE_LIMIT_EXCEEDED",
]);

/**
 * True when a query failure is likely to succeed on its own a moment later:
 * network failures, gateway pages (nginx 502/503 are HTML, so openapi-fetch
 * hands back a string), 5xx/408/429 statuses and the server's transient codes.
 * Permission / not-found / validation failures are final and must not retry.
 */
export function isTransientQueryError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (typeof error === "string") return true;
  if (!error || typeof error !== "object") return false;
  if ("status" in error && typeof error.status === "number")
    return error.status >= 500 || error.status === 408 || error.status === 429;
  const detail = "error" in error ? error.error : error;
  if (!detail || typeof detail !== "object" || !("code" in detail)) return false;
  return TRANSIENT_ERROR_CODES.has(String(detail.code));
}

/** Backoff schedule (ms) for transient retries; covers roughly a one-minute backend restart. */
export const TRANSIENT_RETRY_DELAYS_MS = [2000, 4000, 8000, 16000, 32000] as const;

/** Delay before the next retry, or null when the failure is final or retries are used up. */
export function transientRetryDelay(error: unknown, retryCount: number): number | null {
  if (!isTransientQueryError(error)) return null;
  return TRANSIENT_RETRY_DELAYS_MS[retryCount - 1] ?? null;
}

/** SWR config that retries only transient failures, for pages whose whole view depends on one query. */
export const transientRetrySwrConfig: SWRConfiguration = {
  shouldRetryOnError: true,
  onErrorRetry: (error, _key, _config, revalidate, { retryCount }) => {
    const delay = transientRetryDelay(error, retryCount);
    if (delay === null) return;
    setTimeout(() => revalidate({ retryCount }), delay);
  },
};

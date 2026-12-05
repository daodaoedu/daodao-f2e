import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isTransientQueryError,
  TRANSIENT_RETRY_DELAYS_MS,
  transientRetryDelay,
  transientRetrySwrConfig,
} from "../transient-retry";

const nginx502 = "<html><head><title>502 Bad Gateway</title></head></html>";

describe("isTransientQueryError", () => {
  it.each([
    ["network failure", new TypeError("Failed to fetch")],
    ["nginx gateway page (non-JSON body)", nginx502],
    ["status 502", { status: 502 }],
    ["status 503", { status: 503 }],
    ["status 408", { status: 408 }],
    ["status 429", { status: 429 }],
    ["server code SERVICE_UNAVAILABLE", { success: false, error: { code: "SERVICE_UNAVAILABLE" } }],
    ["server code INTERNAL_SERVER_ERROR", { error: { code: "INTERNAL_SERVER_ERROR" } }],
  ])("retries %s", (_label, error) => {
    expect(isTransientQueryError(error)).toBe(true);
  });

  it.each([
    ["forbidden", { success: false, error: { code: "FORBIDDEN", message: "no access" } }],
    ["not found", { error: { code: "NOT_FOUND" } }],
    ["status 403", { status: 403 }],
    ["status 404", { status: 404 }],
    ["null", null],
    ["undefined", undefined],
  ])("does not retry %s", (_label, error) => {
    expect(isTransientQueryError(error)).toBe(false);
  });
});

describe("transientRetryDelay", () => {
  it("backs off on each transient retry and stops after the schedule", () => {
    const delays = TRANSIENT_RETRY_DELAYS_MS.map((_, i) => transientRetryDelay(nginx502, i + 1));
    expect(delays).toEqual([2000, 4000, 8000, 16000, 32000]);
    // Total wait covers a ~1 minute backend restart (the 12/02 outage was ~2 min end to end).
    expect(delays.reduce((a, b) => (a ?? 0) + (b ?? 0), 0)).toBeGreaterThanOrEqual(60000);
    expect(transientRetryDelay(nginx502, TRANSIENT_RETRY_DELAYS_MS.length + 1)).toBeNull();
  });

  it("never retries a final failure", () => {
    expect(transientRetryDelay({ error: { code: "FORBIDDEN" } }, 1)).toBeNull();
  });
});

describe("transientRetrySwrConfig.onErrorRetry", () => {
  afterEach(() => vi.useRealTimers());

  const run = (error: unknown, retryCount: number) => {
    const revalidate = vi.fn();
    transientRetrySwrConfig.onErrorRetry?.(
      error,
      "key",
      // biome-ignore lint/suspicious/noExplicitAny: SWR passes its full internal config; unused here
      {} as any,
      revalidate,
      { retryCount, dedupe: true }
    );
    return revalidate;
  };

  it("revalidates after the backoff delay for a gateway error", () => {
    vi.useFakeTimers();
    const revalidate = run(nginx502, 1);
    vi.advanceTimersByTime(1999);
    expect(revalidate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(revalidate).toHaveBeenCalledWith({ retryCount: 1 });
  });

  it("does not revalidate a forbidden response", () => {
    vi.useFakeTimers();
    const revalidate = run({ error: { code: "FORBIDDEN" } }, 1);
    vi.runAllTimers();
    expect(revalidate).not.toHaveBeenCalled();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock("@daodao/config", () => ({ getRequiredEnv: () => "https://api.example.test" }));
vi.mock("@daodao/shared", async () => import("../../../../../../packages/shared/src/lib/storage"));
vi.mock("next/navigation", () => ({ useSearchParams: () => fixture.params }));
vi.mock("react", async (original) => ({
  ...(await original<typeof import("react")>()),
  useEffect: (effect: () => void) => effect(),
  useRef: <T>(value: T) => ({ current: value }),
}));

import { useRedirectAfterLogin } from "../../../../../../packages/auth/src/hooks/use-redirect-after-login";
import {
  createOAuthState,
  encodeOAuthState,
  verifyAndConsumeOAuthState,
} from "../../../../../../packages/auth/src/lib/auth-client";
import {
  getStorage,
  getStorageScopes,
  StorageEnum,
} from "../../../../../../packages/shared/src/lib/storage";

beforeEach(() => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    get length() {
      return values.size;
    },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  });
  vi.stubGlobal("window", { location: { href: "" } });
  fixture.params = new URLSearchParams();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-05T14:00:00Z"));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("OAuth return paths with multiple pending logins", () => {
  it.each([
    false,
    true,
  ])("keeps each destination when callbacks complete in reverse order: %s", (reverse) => {
    const states = [createOAuthState("/challenges/185"), createOAuthState("/activities/159")];
    if (reverse) states.reverse();
    for (const state of states) {
      fixture.params.set("state", encodeOAuthState(state));
      useRedirectAfterLogin();
      expect(window.location.href).toBe(state.redirectUrl);
    }
    for (const state of states) expect(verifyAndConsumeOAuthState(state)).toBe(false);
  });

  it("rejects an unknown nonce without consuming a pending login", () => {
    const state = createOAuthState("/challenges/185");
    expect(verifyAndConsumeOAuthState({ ...state, nonce: "unknown" })).toBe(false);
    expect(verifyAndConsumeOAuthState(state)).toBe(true);
  });

  it("rejects expired and future state even while another login is pending", () => {
    const expired = createOAuthState("/challenges/185");
    vi.advanceTimersByTime(10 * 60 * 1000 + 1);
    const current = createOAuthState("/activities/159");
    expect(verifyAndConsumeOAuthState(expired)).toBe(false);
    expect(verifyAndConsumeOAuthState({ ...current, timestamp: Date.now() + 1 })).toBe(false);
    expect(verifyAndConsumeOAuthState(current)).toBe(true);
  });

  it("preserves an in-flight login created by the previous client version", () => {
    const legacy = {
      redirectUrl: "/challenges/185",
      source: "app" as const,
      nonce: "legacy-in-flight-fixture",
      timestamp: Date.now(),
    };
    getStorage<string>(StorageEnum.OAuthNonce).set(legacy.nonce);
    const next = createOAuthState("/activities/159");
    expect(verifyAndConsumeOAuthState(legacy)).toBe(true);
    expect(verifyAndConsumeOAuthState(legacy)).toBe(false);
    expect(verifyAndConsumeOAuthState(next)).toBe(true);
  });
  it("keeps new logins when an older bundle starts another login", () => {
    const current = createOAuthState("/challenges/185");
    const legacy = { ...current, nonce: "older-bundle-nonce", redirectUrl: "/activities/159" };
    getStorage<string>(StorageEnum.OAuthNonce).set(legacy.nonce);
    expect(verifyAndConsumeOAuthState(current)).toBe(true);
    expect(verifyAndConsumeOAuthState(current)).toBe(false);
    expect(verifyAndConsumeOAuthState(legacy)).toBe(true);
  });

  it("removes expired entries without invalidating a pending login", () => {
    const expired = createOAuthState("/challenges/185");
    vi.advanceTimersByTime(10 * 60 * 1000 + 1);
    const current = createOAuthState("/activities/159");
    expect(getStorageScopes(StorageEnum.OAuthNonce)).not.toContain(expired.nonce);
    expect(verifyAndConsumeOAuthState(current)).toBe(true);
    expect(getStorageScopes(StorageEnum.OAuthNonce)).toEqual([]);
  });

  it.each([
    undefined,
    "not-a-number",
    null,
  ])("rejects invalid timestamp %j even with a matching legacy nonce", (timestamp) => {
    const state = {
      redirectUrl: "/challenges/185",
      source: "app" as const,
      nonce: "legacy-timestamp-fixture",
      timestamp: Date.now(),
    };
    getStorage<string>(StorageEnum.OAuthNonce).set(state.nonce);
    const malformed = JSON.parse(JSON.stringify({ ...state, timestamp }));
    expect(verifyAndConsumeOAuthState(malformed)).toBe(false);
    expect(verifyAndConsumeOAuthState(state)).toBe(true);
  });

  it("does not delete another tab's nonce created after cleanup starts", () => {
    const otherTabState = {
      redirectUrl: "/challenges/185",
      source: "app" as const,
      nonce: "other-tab",
      timestamp: Date.now() + 1,
    };
    getStorage<number>(StorageEnum.OAuthNonce, otherTabState.nonce).set(otherTabState.timestamp);
    createOAuthState("/activities/159");
    vi.advanceTimersByTime(1);
    expect(verifyAndConsumeOAuthState(otherTabState)).toBe(true);
  });
});

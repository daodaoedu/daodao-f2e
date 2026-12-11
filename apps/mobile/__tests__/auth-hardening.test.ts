import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = vi.hoisted(() => new Map<string, string>());
vi.mock("expo-secure-store", () => ({
  getItemAsync: async (key: string) => store.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    store.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    store.delete(key);
  },
}));

// 只用到錯誤訊息抽取；避免載入整包 @daodao/api（需要 build 產生的 env 檔）
vi.mock("@daodao/api", () => ({
  extractApiErrorMessage: (_data: unknown, fallback: string) => fallback,
}));

import { aiApiClient } from "../services/ai-api-client";
import { AI_API_DEV_URL, AI_API_PROD_URL, resolveAiApiBaseUrl } from "../services/ai-api-config";
import { apiClient } from "../services/api-client";
import { refreshTokens } from "../services/auth-storage";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const isRefresh = (input: unknown) => String(input).endsWith("/api/v1/auth/refresh");

let refreshCalls = 0;
let rotation = 0;

beforeEach(() => {
  store.clear();
  store.set("daodao_access_token", "expired-access");
  store.set("daodao_refresh_token", "refresh-0");
  refreshCalls = 0;
  rotation = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 模擬輪替式 refresh token：舊的 refresh token 用過一次就失效。 */
function stubBackend(onApi: (auth: string | null, url: string) => Response | Promise<Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (isRefresh(input)) {
        refreshCalls += 1;
        const sent = JSON.parse(String(init?.body)).refreshToken;
        await new Promise((resolve) => setTimeout(resolve, 5));
        if (sent !== `refresh-${rotation}`) return json(401, { message: "refresh token reused" });
        rotation += 1;
        return json(200, {
          accessToken: `access-${rotation}`,
          refreshToken: `refresh-${rotation}`,
        });
      }
      const auth = new Headers(init?.headers).get("Authorization");
      return onApi(auth, String(input));
    })
  );
}

describe("mobile token refresh dedupe (daodao-f2e#783)", () => {
  it("shares one rotation when several requests hit 401 at the same time", async () => {
    stubBackend((auth) =>
      auth === "Bearer expired-access" ? json(401, {}) : json(200, { ok: true, auth })
    );

    const results = await Promise.all([
      apiClient<{ ok: boolean }>("/a"),
      apiClient<{ ok: boolean }>("/b"),
      apiClient<{ ok: boolean }>("/c"),
    ]);

    expect(results.every((r) => r.ok)).toBe(true);
    expect(refreshCalls).toBe(1);
    // 沒有因為重複使用舊 refresh token 而被清掉登入狀態
    expect(store.get("daodao_refresh_token")).toBe("refresh-1");
  });

  // server 暫時無法更新登入狀態（Redis 故障回 503、5xx）時不是 token 失效，不該把使用者登出
  it("keeps the stored tokens when the server answers refresh with 503", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json(503, { message: "暫時無法更新登入狀態，請稍後再試" }))
    );
    await expect(refreshTokens()).rejects.toThrow();
    expect(store.get("daodao_access_token")).toBe("expired-access");
    expect(store.get("daodao_refresh_token")).toBe("refresh-0");
  });

  it("signs the user out when the server rejects the refresh token", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json(401, { message: "refresh token reused" }))
    );
    await expect(refreshTokens()).rejects.toThrow();
    expect(store.has("daodao_access_token")).toBe(false);
    expect(store.has("daodao_refresh_token")).toBe(false);
  });

  it("starts a new refresh once the previous one has settled", async () => {
    stubBackend(() => json(200, {}));
    await refreshTokens();
    await refreshTokens();
    expect(refreshCalls).toBe(2);
    expect(store.get("daodao_access_token")).toBe("access-2");
  });
});

describe("mobile AI client retry timeout (daodao-f2e#1081)", () => {
  it("gives the post-refresh retry its own timeout instead of hanging forever", async () => {
    // 重試請求：backend 不回應，只有 abort 才會結束
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      if (isRefresh(input)) {
        refreshCalls += 1;
        rotation += 1;
        return json(200, { accessToken: "access-1", refreshToken: "refresh-1" });
      }
      const auth = new Headers(init?.headers).get("Authorization");
      if (auth === "Bearer expired-access") return json(401, {});
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () =>
          reject(Object.assign(new Error("aborted"), { name: "AbortError" }))
        );
      });
    });

    await expect(aiApiClient("/feed", { timeout: 30 })).rejects.toThrow("Request timeout");
    expect(refreshCalls).toBe(1);
  });
});

describe("AI backend base URL (daodao-f2e#872)", () => {
  it("never falls back to the dev backend in a release bundle", () => {
    expect(resolveAiApiBaseUrl(undefined, false)).toBe(AI_API_PROD_URL);
    expect(resolveAiApiBaseUrl("  ", false)).toBe(AI_API_PROD_URL);
  });

  it("uses the dev backend only for development bundles without configuration", () => {
    expect(resolveAiApiBaseUrl(undefined, true)).toBe(AI_API_DEV_URL);
  });

  it("honours the configured URL from the build profile and trims trailing slashes", () => {
    expect(resolveAiApiBaseUrl("https://ai-dev.daodao.so/", false)).toBe(
      "https://ai-dev.daodao.so"
    );
  });
});

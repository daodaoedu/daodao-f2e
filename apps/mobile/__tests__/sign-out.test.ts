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

import { signOutSession } from "../services/auth-storage";

const signedIn = () => {
  store.set("daodao_access_token", "access-1");
  store.set("daodao_refresh_token", "refresh-1");
  store.set("daodao_user", JSON.stringify({ id: "u1", email: "a@b.c", name: "A" }));
};

beforeEach(() => {
  store.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// daodao-server#338：登出要讓 server 作廢 refresh token，否則它在 30 天內仍能換新 access token
describe("signOutSession", () => {
  it("asks the server to revoke the refresh token, then clears local credentials", async () => {
    signedIn();
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await signOutSession();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/api\/v1\/auth\/logout$/);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer access-1");
    expect(JSON.parse(String(init.body))).toEqual({ refreshToken: "refresh-1" });
    expect(store.size).toBe(0);
  });

  it("still signs out locally when the network fails", async () => {
    signedIn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Network request failed");
      })
    );

    await expect(signOutSession()).resolves.toBeUndefined();
    expect(store.size).toBe(0);
  });

  it("still signs out locally when the server rejects the logout", async () => {
    signedIn();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 500 }))
    );

    await signOutSession();
    expect(store.size).toBe(0);
  });

  it("does not call the server when there is nothing to revoke", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await signOutSession();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOwnerConnectionCount } from "../connection";

vi.mock("@daodao/config", () => ({ getRequiredEnv: () => "https://api.example.test/" }));

const cookie = "auth_token_dev=synthetic";
const request = vi.fn<typeof fetch>();
const page = (count: number, firstId = 1) =>
  Response.json({
    success: true,
    data: Array.from({ length: count }, (_, i) => ({ connectionId: firstId + i })),
  });

describe("SSR owner connection count", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", request.mockReset());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("counts every page without exposing partner records or caching authenticated requests", async () => {
    request.mockResolvedValueOnce(page(100)).mockResolvedValueOnce(page(2, 101));
    expect(await getOwnerConnectionCount(cookie)).toBe(102);
    expect(request).toHaveBeenCalledTimes(2);
    for (const [index, [url, init]] of request.mock.calls.entries()) {
      expect(url).toBe(`https://api.example.test/api/v1/connections?page=${index + 1}&limit=100`);
      expect(new Headers(init?.headers).get("cookie")).toBe(cookie);
      expect(init?.cache).toBe("no-store");
    }
  });

  it("confirms an exact page boundary with an empty final page", async () => {
    request.mockResolvedValueOnce(page(100)).mockResolvedValueOnce(page(0));
    expect(await getOwnerConnectionCount(cookie)).toBe(100);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("returns a genuine zero for an empty list", async () => {
    request.mockResolvedValueOnce(page(0));
    expect(await getOwnerConnectionCount(cookie)).toBe(0);
  });

  it("does not send a request from a browser or without a single session cookie", async () => {
    for (const header of ["", "auth_token=", "auth_token=test; other=bad"]) {
      expect(await getOwnerConnectionCount(header)).toBeNull();
    }
    vi.stubGlobal("window", {});
    expect(await getOwnerConnectionCount(cookie)).toBeNull();
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    ["an unauthorized response", () => Response.json({}, { status: 401 })],
    ["a failed envelope", () => Response.json({ success: false, data: [] })],
    ["malformed rows", () => Response.json({ success: true, data: [{}] })],
    ["overlapping pages", () => page(2, 100)],
    ["a repeated full page", () => page(100)],
    ["invalid JSON", () => new Response("oops")],
  ] as const)("discards partial results after %s", async (_, failure) => {
    request.mockResolvedValueOnce(page(100)).mockResolvedValueOnce(failure());
    expect(await getOwnerConnectionCount(cookie)).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("does not interpret a failed request as zero", async () => {
    request.mockRejectedValueOnce(new TypeError("offline"));
    expect(await getOwnerConnectionCount(cookie)).toBeNull();
  });
});

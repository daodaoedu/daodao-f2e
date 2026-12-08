import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ lookup: vi.fn(), request: vi.fn() }));
vi.mock("node:dns/promises", () => ({ lookup: mocks.lookup }));
vi.mock("node:http", () => ({ request: mocks.request }));
vi.mock("node:https", () => ({ request: mocks.request }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { clearAllCachedOgImage } from "@/lib/og-image-cache";
import { ogFetchGlobalLimiter, ogFetchPerClientLimiter } from "@/lib/og-image-guard";
import { GET } from "../route";

const requestFor = (url: string, ip = "198.51.100.7") =>
  new Request(`http://localhost/api/og-image?url=${encodeURIComponent(url)}`, {
    headers: { "x-real-ip": ip },
  });

function respondWithOgImage() {
  mocks.request.mockImplementation((_url, _options, callback) =>
    Object.assign(new EventEmitter(), {
      end: () =>
        queueMicrotask(() =>
          callback(
            Object.assign(Readable.from(['<meta property="og:image" content="/i.png">']), {
              statusCode: 200,
              headers: {},
            })
          )
        ),
      destroy: vi.fn(),
    })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  clearAllCachedOgImage();
  ogFetchPerClientLimiter.reset();
  ogFetchGlobalLimiter.reset();
  mocks.lookup.mockResolvedValue([{ address: "8.8.8.8", family: 4 }]);
  respondWithOgImage();
});

describe("GET /api/og-image abuse limits (daodao-f2e#901)", () => {
  it("rejects an oversized target URL before any DNS lookup or outbound request", async () => {
    const response = await GET(requestFor(`https://example.com/${"a".repeat(2100)}`));
    expect(response.status).toBe(414);
    expect(mocks.lookup).not.toHaveBeenCalled();
    expect(mocks.request).not.toHaveBeenCalled();
  });

  it("stops one client after 20 outbound fetches a minute without blocking others", async () => {
    for (let i = 0; i < 20; i += 1) {
      const ok = await GET(requestFor(`https://example.com/page-${i}`));
      expect(ok.status).toBe(200);
    }
    const outboundBefore = mocks.request.mock.calls.length;
    const lookupsBefore = mocks.lookup.mock.calls.length;

    const limited = await GET(requestFor("https://example.com/page-21"));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(mocks.request.mock.calls.length).toBe(outboundBefore);
    expect(mocks.lookup.mock.calls.length).toBe(lookupsBefore);

    const otherClient = await GET(requestFor("https://example.com/page-21", "203.0.113.9"));
    expect(otherClient.status).toBe(200);
  });

  it("keeps serving cached previews to a client that hit the outbound limit", async () => {
    await GET(requestFor("https://example.com/cached"));
    for (let i = 0; i < 19; i += 1) await GET(requestFor(`https://example.com/fill-${i}`));
    expect((await GET(requestFor("https://example.com/new"))).status).toBe(429);

    const cached = await GET(requestFor("https://example.com/cached"));
    expect(cached.status).toBe(200);
    expect(await cached.json()).toMatchObject({ data: { cached: true } });
  });
});

describe("GET /api/og-image error responses (daodao-f2e#902)", () => {
  it("returns a fixed message on unexpected failures instead of the internal error text", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.request.mockImplementation(() => {
      throw new Error("connect ECONNREFUSED upstream-internal:8080");
    });
    const response = await GET(requestFor("https://example.com/broken"));
    const body = await response.text();
    expect(response.status).toBe(500);
    expect(body).not.toContain("ECONNREFUSED");
    expect(body).not.toContain("upstream-internal");
    expect(JSON.parse(body)).toEqual({ success: false, error: "Failed to retrieve OG image" });
  });
});

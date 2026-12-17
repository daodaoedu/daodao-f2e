import { describe, expect, it } from "vitest";
import { createFixedWindowLimiter, getClientKey } from "../og-image-guard";

describe("createFixedWindowLimiter", () => {
  it("allows up to the limit per window, then reports the wait until the window resets", () => {
    const limiter = createFixedWindowLimiter({ limit: 2, windowMs: 60_000 });
    expect(limiter.hit("a", 0)).toBe(0);
    expect(limiter.hit("a", 1_000)).toBe(0);
    expect(limiter.hit("a", 30_000)).toBe(30);
    expect(limiter.hit("b", 30_000)).toBe(0);
    expect(limiter.hit("a", 60_000)).toBe(0);
  });

  it("keeps memory bounded when many distinct keys arrive", () => {
    const limiter = createFixedWindowLimiter({ limit: 1, windowMs: 60_000, maxKeys: 3 });
    for (const key of ["k1", "k2", "k3", "k4"]) expect(limiter.hit(key, 0)).toBe(0);
    // k1 was evicted to make room, so it starts a fresh window
    expect(limiter.hit("k1", 0)).toBe(0);
    expect(limiter.hit("k4", 0)).toBe(60);
  });
});

describe("getClientKey", () => {
  it("prefers proxy-set client IP headers over the client-controlled forwarded chain", () => {
    expect(
      getClientKey(new Headers({ "x-real-ip": "198.51.100.1", "x-forwarded-for": "1.1.1.1" }))
    ).toBe("198.51.100.1");
    expect(getClientKey(new Headers({ "x-forwarded-for": " 203.0.113.5 , 10.0.0.1" }))).toBe(
      "203.0.113.5"
    );
    expect(getClientKey(new Headers())).toBe("unknown");
  });
});

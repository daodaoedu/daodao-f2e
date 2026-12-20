import { describe, expect, it } from "vitest";
import { programmeProgress } from "../programme-progress";

describe("programme timeline in Taiwan", () => {
  const start = "2026-12-07",
    end = "2027-02-28";
  it("counts calendar days remaining until the first day", () => {
    expect(programmeProgress(start, end, new Date("2026-12-01T16:00:00Z"))).toEqual({
      remaining: 5,
    });
    expect(programmeProgress(start, end, new Date("2026-12-06T15:59:59Z"))).toEqual({
      remaining: 1,
    });
  });
  it("counts both endpoints including the Taipei midnight transition", () => {
    expect(programmeProgress(start, end, new Date("2026-12-06T16:00:00Z"))).toEqual({
      day: 1,
      total: 84,
    });
    expect(programmeProgress(start, end, new Date("2026-12-19T16:00:00Z"))).toEqual({
      day: 14,
      total: 84,
    });
    expect(programmeProgress(start, end, new Date("2027-02-28T15:59:59Z"))).toEqual({
      day: 84,
      total: 84,
    });
    expect(programmeProgress(start, start, new Date("2026-12-06T16:00:00Z"))).toEqual({
      day: 1,
      total: 1,
    });
  });
  it("does not show progress on stale or invalid records", () => {
    const now = new Date("2027-02-28T16:00:00Z");
    expect(programmeProgress(start, end, now)).toBeNull();
    expect(programmeProgress("bad", end, now)).toBeNull();
    expect(programmeProgress("2027-05-01", end, now)).toBeNull();
  });
});

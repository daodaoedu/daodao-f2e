import { describe, expect, it } from "vitest";
import type { ApiMoodType } from "@/constants/mood";
import { buildMoodDistribution, moodSegmentPercent } from "../mood-distribution";

const records = (mood: ApiMoodType | null | undefined, times: number) =>
  Array.from({ length: times }, () => ({ mood }));

describe("buildMoodDistribution", () => {
  it("orders moods by count and omits moods without records", () => {
    const stats = buildMoodDistribution([
      ...records("neutral", 3),
      ...records("happy", 16),
      ...records("good", 5),
    ]);

    expect(stats).toEqual([
      { mood: "happy", count: 16 },
      { mood: "fine", count: 5 },
      { mood: "neutral", count: 3 },
    ]);
    const total = stats.reduce((sum, { count }) => sum + count, 0);
    expect(stats.map(({ count }) => moodSegmentPercent(count, total))).toEqual([
      (16 / 24) * 100,
      (5 / 24) * 100,
      (3 / 24) * 100,
    ]);
  });

  it("gives a single mood the full bar", () => {
    const stats = buildMoodDistribution(records("frustrated", 4));
    expect(stats).toEqual([{ mood: "frustrated", count: 4 }]);
    expect(moodSegmentPercent(4, 4)).toBe(100);
  });

  it("keeps historical bored separate and counts only explicitly selected neutral", () => {
    const stats = buildMoodDistribution([
      ...records("bored", 2),
      ...records(undefined, 2),
      ...records(null, 2),
      ...records("neutral", 1),
    ]);

    expect(stats).toEqual([
      { mood: "bored", count: 2 },
      { mood: "neutral", count: 1 },
    ]);
  });

  it("returns no segments when every check-in has no selected mood", () => {
    expect(buildMoodDistribution([{ mood: null }, { mood: undefined }, {}])).toEqual([]);
  });

  it("excludes missing moods from the percentage denominator", () => {
    const stats = buildMoodDistribution([
      ...records(null, 4),
      ...records(undefined, 4),
      ...records("happy", 3),
      ...records("neutral", 1),
    ]);
    expect(stats).toEqual([
      { mood: "happy", count: 3 },
      { mood: "neutral", count: 1 },
    ]);
    const total = stats.reduce((sum, { count }) => sum + count, 0);
    expect(total).toBe(4);
    expect(stats.map(({ count }) => moodSegmentPercent(count, total))).toEqual([75, 25]);
  });

  it("breaks ties with the mood display order regardless of record order", () => {
    const stats = buildMoodDistribution([
      { mood: "happy" },
      { mood: "give_up" },
      { mood: "bored" },
    ]);
    expect(stats.map(({ mood }) => mood)).toEqual(["hopeless", "bored", "happy"]);
  });

  it("returns no segments when there are no check-ins", () => {
    expect(buildMoodDistribution([])).toEqual([]);
    expect(buildMoodDistribution(undefined)).toEqual([]);
    expect(moodSegmentPercent(0, 0)).toBe(0);
  });
});

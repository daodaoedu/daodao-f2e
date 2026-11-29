import { describe, expect, it } from "vitest";
import { countMoodStats } from "../mood-stats";

const countOf = (stats: ReturnType<typeof countMoodStats>, mood: string) =>
  stats.find((stat) => stat.mood === mood)?.count;

describe("countMoodStats", () => {
  it("does not count check-ins without a mood as neutral", () => {
    const stats = countMoodStats([{ mood: null }, { mood: undefined }, { mood: "happy" }]);
    expect(countOf(stats, "neutral")).toBe(0);
    expect(countOf(stats, "happy")).toBe(1);
    expect(stats.reduce((sum, stat) => sum + stat.count, 0)).toBe(1);
  });

  it("counts every persisted mood, including historical bored records", () => {
    const stats = countMoodStats([
      { mood: "give_up" },
      { mood: "frustrated" },
      { mood: "bored" },
      { mood: "neutral" },
      { mood: "good" },
      { mood: "good" },
    ]);
    expect(stats.map((stat) => [stat.mood, stat.count])).toEqual([
      ["hopeless", 1],
      ["frustrated", 1],
      ["bored", 1],
      ["neutral", 1],
      ["fine", 2],
      ["happy", 0],
    ]);
  });
});

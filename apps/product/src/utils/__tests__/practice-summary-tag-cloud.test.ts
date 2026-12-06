import { describe, expect, it } from "vitest";
import { getSummaryTagCloud } from "../practice-summary-tag-cloud";

describe("summary tag cloud", () => {
  it("orders by frequency without mutating source data and keeps the input order for ties", () => {
    const tags = [
      { tag: "low", count: 1 },
      { tag: "high", count: 5 },
      { tag: "tie", count: 5 },
    ];
    const cloud = getSummaryTagCloud(tags);
    expect(cloud.entries.map(({ tag }) => tag)).toEqual(["high", "tie", "low"]);
    expect(tags.map(({ tag }) => tag)).toEqual(["low", "high", "tie"]);
    expect(cloud.entries.map(({ fontScale }) => fontScale)).toEqual([3, 3, 1]);
  });

  it("keeps equal-frequency tags equally sized and handles an empty cloud", () => {
    const cloud = getSummaryTagCloud([
      { tag: "a", count: 2 },
      { tag: "b", count: 2 },
    ]);
    expect(cloud.entries.map(({ fontScale }) => fontScale)).toEqual([1.5, 1.5]);
    expect(getSummaryTagCloud([]).entries).toEqual([]);
  });
});

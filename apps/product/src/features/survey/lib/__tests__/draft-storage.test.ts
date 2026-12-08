import { describe, expect, it } from "vitest";
import { parseSavedAnswers } from "../draft-storage";

describe("survey response answers restore (daodao-f2e#788)", () => {
  it("restores saved answers keyed by their question id", () => {
    const saved = {
      q1: { questionId: "q1", value: "每天", answeredAt: "2026-12-08T00:00:00.000Z" },
      q2: { questionId: "q2", value: [1, 2] },
      q3: { questionId: "q3", value: false },
    };
    expect(parseSavedAnswers(JSON.stringify(saved))).toEqual(saved);
  });

  it("restores a long free-text answer instead of discarding every saved answer", () => {
    const saved = { q1: { questionId: "q1", value: "字".repeat(20_000) } };
    expect(parseSavedAnswers(JSON.stringify(saved))).toEqual(saved);
  });

  it("rejects answers with foreign shapes or mismatched keys", () => {
    expect(
      parseSavedAnswers(JSON.stringify({ q1: { questionId: "q1", value: { $gt: 1 } } }))
    ).toBeNull();
    expect(parseSavedAnswers(JSON.stringify({ q1: { questionId: "q9", value: "x" } }))).toBeNull();
    expect(parseSavedAnswers(JSON.stringify(["q1"]))).toBeNull();
  });

  it("returns null for malformed JSON or an empty slot instead of throwing", () => {
    expect(parseSavedAnswers("{oops")).toBeNull();
    expect(parseSavedAnswers(null)).toBeNull();
    expect(parseSavedAnswers("null")).toBeNull();
  });
});

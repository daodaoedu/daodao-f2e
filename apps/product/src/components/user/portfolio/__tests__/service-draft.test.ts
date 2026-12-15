import { describe, expect, it } from "vitest";
import { readServiceDraft } from "../service-draft";

describe("portfolio service edits", () => {
  it("keeps each service paired with its own description in display order", () => {
    const fields = new FormData();
    fields.append("name", " 職涯 轉換 ");
    fields.append("description", "   A 工作坊\nB 工作坊 ");
    fields.append("name", " 1:1 ");
    fields.append("description", " 線上 ");
    expect(readServiceDraft(fields)).toEqual([
      { name: "職涯 轉換", description: "A 工作坊\nB 工作坊" },
      { name: "1:1", description: "線上" },
    ]);
  });
  it("allows removing the last service", () =>
    expect(readServiceDraft(new FormData())).toEqual([]));
  it.each<[string, string | undefined]>([
    [" ", "valid"],
    ["valid", "\n  "],
    ["valid", undefined],
  ])("rejects the entire edit if a single row is incomplete (%s, %s)", (name, description) => {
    const fields = new FormData();
    fields.append("name", "First");
    fields.append("description", "Already saved");
    fields.append("name", name);
    if (description !== undefined) fields.append("description", description);
    expect(readServiceDraft(fields)).toBeNull();
  });
});

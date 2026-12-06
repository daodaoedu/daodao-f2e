import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SWRConfig, unstable_serialize } from "swr";
import { describe, expect, it } from "vitest";
import { usePracticeSummaryPage } from "../../../../../packages/api/src/services/practice-summary-page-hooks";

const practiceId = "shared-practice";
const privateAnswer = "private-answer-belongs-to-A";
const owner = { viewer: "owner", owner: { reflection: privateAnswer } };
const guest = { viewer: "visitor", checkins: [{ note: "previously-public-note" }] };

function renderFor(viewerId: string, enabled = true) {
  const fallback = {
    [unstable_serialize(["practice-summary-page", practiceId])]: owner,
    [unstable_serialize(["practice-summary-page", practiceId, "A"])]: owner,
    [unstable_serialize(["practice-summary-page", practiceId, "anon"])]: guest,
  };
  function ReadSummary() {
    const { data } = usePracticeSummaryPage(practiceId, { viewerId, enabled });
    return createElement("pre", null, JSON.stringify(data));
  }
  return renderToStaticMarkup(
    createElement(
      SWRConfig,
      { value: { fallback, provider: () => new Map(), revalidateOnMount: false } },
      createElement(ReadSummary)
    )
  );
}

describe("summary cache partitions by current viewer", () => {
  it("shows the current owner's saved answer", () => {
    expect(renderFor("A")).toContain(privateAnswer);
  });
  it("does not reuse the former owner's answer for a guest or another account", () => {
    expect(renderFor("anon")).not.toContain(privateAnswer);
    expect(renderFor("B")).not.toContain(privateAnswer);
  });
  it("withholds old visitor content until its authorization is refreshed", () => {
    expect(renderFor("anon")).not.toContain("previously-public-note");
  });
  it("does not expose cached answers while authentication is unresolved", () => {
    expect(renderFor("A", false)).not.toContain(privateAnswer);
  });
});

import { describe, expect, it } from "vitest";
import {
  buildHomeFeedQuery,
  buildSpaceFilterOptions,
  getDefaultCohortFilters,
  getSpaceFilterSummary,
  MAX_SPACE_FILTERS,
  parseSpaceFilterParams,
  type SpaceFilterValue,
  sanitizeSpaceSelection,
  toggleSpaceFilter,
} from "../feed-space-filter";

describe("parseSpaceFilterParams", () => {
  it("keeps valid values in order and drops duplicates", () => {
    expect(parseSpaceFilterParams(["challenge", "personal", "cohort:12", "challenge"])).toEqual([
      "challenge",
      "personal",
      "cohort:12",
    ]);
  });

  it("drops unknown or malformed values so a bad URL never reaches the API", () => {
    expect(
      parseSpaceFilterParams(["all", "cohort:", "cohort:abc", "cohort:0", "Personal", ""])
    ).toEqual([]);
  });
});

describe("space filter limits (match ai-backend: ≤20 values, cohort id ≤19 digits)", () => {
  it("rejects cohort ids longer than 19 digits", () => {
    expect(
      parseSpaceFilterParams([`cohort:${"9".repeat(20)}`, `cohort:${"9".repeat(19)}`])
    ).toEqual([`cohort:${"9".repeat(19)}`]);
  });

  it("keeps at most MAX_SPACE_FILTERS values from the URL", () => {
    const values = Array.from({ length: 25 }, (_, i) => `cohort:${i + 1}`);
    expect(parseSpaceFilterParams(values)).toHaveLength(MAX_SPACE_FILTERS);
  });

  it("does not add beyond the limit but still allows removing", () => {
    const full = Array.from(
      { length: MAX_SPACE_FILTERS },
      (_, i) => `cohort:${i + 1}` as SpaceFilterValue
    );
    expect(toggleSpaceFilter(full, "personal")).toBe(full);
    expect(toggleSpaceFilter(full, "cohort:1")).toHaveLength(MAX_SPACE_FILTERS - 1);
  });
});

describe("buildSpaceFilterOptions", () => {
  it("offers personal, a challenge with practices, and each joined event course", () => {
    const options = buildSpaceFilterOptions([
      { kind: "personal", id: null, name: "個人實踐", practiceCount: 0 },
      { kind: "challenge", id: null, name: "共同挑戰", practiceCount: 1 },
      { kind: "event_course", id: "12", name: "自我覺察練習", practiceCount: 0 },
      { kind: "event_course", id: "3", name: "線上讀書會", practiceCount: 0 },
    ]);
    expect(options).toEqual([
      { value: "personal", kind: "personal" },
      { value: "challenge", kind: "challenge" },
      { value: "cohort:12", kind: "event_course", name: "自我覺察練習" },
      { value: "cohort:3", kind: "event_course", name: "線上讀書會" },
    ]);
  });

  it("offers only personal when the user has no spaces or is logged out", () => {
    expect(buildSpaceFilterOptions(undefined)).toEqual([{ value: "personal", kind: "personal" }]);
  });

  it("skips event courses without an id", () => {
    expect(
      buildSpaceFilterOptions([
        { kind: "event_course", id: null, name: "壞資料", practiceCount: 0 },
      ]).map((o) => o.value)
    ).toEqual(["personal"]);
  });
});

describe("home cohort defaults", () => {
  const now = new Date("2026-11-29T16:00:00Z");
  const cohort = {
    cohortId: 1,
    status: "published",
    timezone: "Asia/Taipei",
    startDate: "2026-11-30T00:00:00Z",
    endDate: "2026-11-30T00:00:00Z",
  };
  const options = buildSpaceFilterOptions(
    Array.from({ length: 7 }, (_, i) => ({
      kind: "event_course",
      id: String(i + 1),
      name: String(i + 1),
      practiceCount: 0,
    }))
  );

  it("selects all joined course spaces on their inclusive local dates", () => {
    expect(
      getDefaultCohortFilters(
        options,
        [
          cohort,
          { ...cohort, cohortId: 2, endDate: "2026-12-01" },
          { ...cohort, cohortId: 3, timezone: "Pacific/Honolulu" },
          { ...cohort, cohortId: 4, startDate: "2026-11-01", endDate: "2026-11-29" },
          { ...cohort, cohortId: 5, status: "archived" },
          { ...cohort, cohortId: 6, status: "draft" },
          { ...cohort, cohortId: 99 },
          cohort,
        ],
        now
      )
    ).toEqual(["cohort:1", "cohort:2"]);
  });

  it.each([
    MAX_SPACE_FILTERS,
    MAX_SPACE_FILTERS + 3,
  ])("keeps the first allowed courses in space order with %i current cohorts", (count) => {
    const ids = Array.from({ length: count }, (_, index) => index + 1);
    const spaces = buildSpaceFilterOptions(
      ids.map((id) => ({
        kind: "event_course",
        id: String(id),
        name: String(id),
        practiceCount: 0,
      }))
    );
    const memberships = ids.map((cohortId) => ({ ...cohort, cohortId })).reverse();
    expect(getDefaultCohortFilters(spaces, memberships, now)).toEqual(
      ids.slice(0, MAX_SPACE_FILTERS).map((id) => `cohort:${id}`)
    );
  });

  it("defaults to All when none qualify, even if the user manages course spaces", () => {
    expect(getDefaultCohortFilters(options, [], now)).toEqual([]);
    expect(getDefaultCohortFilters(options, [cohort], new Date("2026-11-30T16:00:00Z"))).toEqual(
      []
    );
  });
});

describe("toggleSpaceFilter", () => {
  it("adds an unselected space and removes a selected one", () => {
    expect(toggleSpaceFilter([], "personal")).toEqual(["personal"]);
    expect(toggleSpaceFilter(["personal", "cohort:3"], "personal")).toEqual(["cohort:3"]);
  });
});

describe("sanitizeSpaceSelection", () => {
  const options = buildSpaceFilterOptions([
    { kind: "event_course", id: "12", name: "A", practiceCount: 0 },
    { kind: "challenge", id: null, name: "共同挑戰", practiceCount: 0 },
  ]);

  it("hides an empty challenge and clears its selection while keeping other selections", () => {
    expect(options.map(({ value }) => value)).toEqual(["personal", "cohort:12"]);
    expect(sanitizeSpaceSelection(["challenge"], options)).toEqual([]);
    expect(sanitizeSpaceSelection(["challenge", "cohort:12"], options)).toEqual(["cohort:12"]);
  });

  it("drops courses the user no longer belongs to", () => {
    expect(sanitizeSpaceSelection(["personal", "cohort:99", "cohort:12"], options)).toEqual([
      "personal",
      "cohort:12",
    ]);
  });
});

describe("getSpaceFilterSummary", () => {
  const options = buildSpaceFilterOptions([
    { kind: "event_course", id: "12", name: "A", practiceCount: 0 },
    { kind: "challenge", id: null, name: "共同挑戰", practiceCount: 1 },
  ]);

  it("is 'all' when nothing is selected", () => {
    expect(getSpaceFilterSummary([], options)).toEqual({ type: "all" });
  });

  it("names the single selected option", () => {
    expect(getSpaceFilterSummary(["cohort:12"], options)).toEqual({
      type: "single",
      option: { value: "cohort:12", kind: "event_course", name: "A" },
    });
  });

  it("counts multiple selections", () => {
    expect(getSpaceFilterSummary(["personal", "challenge"], options)).toEqual({
      type: "multiple",
      count: 2,
    });
  });
});

describe("buildHomeFeedQuery", () => {
  it("serialises keyword, tags and spaces", () => {
    expect(
      buildHomeFeedQuery({ keyword: "讀書", tags: ["a"], spaces: ["personal", "cohort:3"] })
    ).toBe("keyword=%E8%AE%80%E6%9B%B8&tags%5B%5D=a&spaces=personal&spaces=cohort%3A3");
  });

  it("is empty when nothing is set", () => {
    expect(buildHomeFeedQuery({ keyword: "", tags: [] })).toBe("");
  });

  it("distinguishes an explicit All from a fresh visit, including when searching", () => {
    expect(buildHomeFeedQuery({ keyword: "abc", tags: [], spaces: [] })).toBe(
      "keyword=abc&spaces=all"
    );
    expect(buildHomeFeedQuery({ keyword: "abc", tags: [] })).toBe("keyword=abc");
  });
});

import { describe, expect, it } from "vitest";
import { getCohortScheduleStatus } from "../cohort-schedule-status";

const cohort = {
  status: "published",
  startDate: "2026-12-13",
  endDate: "2026-12-15",
  timezone: "UTC",
} as const;

describe("getCohortScheduleStatus", () => {
  it.each([
    ["2026-12-12T15:59:59Z", "upcoming"],
    ["2026-12-12T16:00:00Z", "in_progress"],
    ["2026-12-15T15:59:59Z", "in_progress"],
    ["2026-12-15T16:00:00Z", "ended"],
  ])("uses the organization calendar at %s", (time, expected) => {
    expect(getCohortScheduleStatus(cohort, "Asia/Taipei", new Date(time))).toBe(expected);
  });

  it("uses the cohort calendar when the organization zone is unavailable", () => {
    expect(getCohortScheduleStatus(cohort, undefined, new Date("2026-12-12T16:00:00Z"))).toBe(
      "upcoming"
    );
  });

  it.each(["draft", "archived"] as const)("keeps %s independent of the dates", (status) => {
    expect(
      getCohortScheduleStatus(
        { ...cohort, status },
        "Asia/Taipei",
        new Date("2026-12-14T00:00:00Z")
      )
    ).toBe(status);
  });
});

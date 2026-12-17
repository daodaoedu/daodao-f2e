import type { Locale } from "@daodao/i18n";
import { describe, expect, it, vi } from "vitest";
import { resolveCohortSharePath } from "../join-code";

vi.mock("@daodao/i18n/navigation", () => ({
  getPathname: ({ locale, href }: { locale: Locale; href: string }) =>
    locale === "en" ? `/en${href}` : href,
}));

const publicCohort = {
  id: 81,
  status: "published",
  visibility: "public",
  joinToken: "sample-invitation",
} as const;

describe("resolveCohortSharePath", () => {
  it.each([
    ["en", "/en/activities/81"],
    ["zh-TW", "/activities/81"],
  ] as const)("shares the public activity in %s", (locale, pathname) => {
    expect(resolveCohortSharePath(publicCohort, locale)).toEqual({ pathname, isEventPage: true });
  });

  it("shares a published public activity without a join token", () => {
    expect(resolveCohortSharePath({ ...publicCohort, joinToken: null }, "en").pathname).toBe(
      "/en/activities/81"
    );
  });

  it.each([
    { ...publicCohort, visibility: "private" },
    { ...publicCohort, status: "draft" },
    { ...publicCohort, status: "archived" },
  ] as const)("keeps the token route for %o", (cohort) => {
    expect(resolveCohortSharePath(cohort, "en")).toEqual({
      pathname: "/cohorts/join/sample-invitation",
      isEventPage: false,
    });
  });

  it("has no share path for a private cohort without a join token", () => {
    expect(
      resolveCohortSharePath({ ...publicCohort, visibility: "private", joinToken: null }, "en")
    ).toEqual({ pathname: "", isEventPage: false });
  });
});

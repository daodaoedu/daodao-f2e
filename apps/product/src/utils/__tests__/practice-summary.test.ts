import type { PracticeSummaryPageCheckIn, PracticeSummaryPageData } from "@daodao/api";
import { getSafeLoginRedirect } from "@daodao/auth/lib/safe-redirect";
import { describe, expect, it } from "vitest";
import {
  buildPreviewSummaryData,
  buildSummaryLoginPath,
  buildVisitorCheckIns,
  getNoteEntries,
  getReflectionAnswerError,
  isReflectionLoginRedirect,
  toggleId,
} from "../practice-summary";

const checkIn = (
  id: number,
  checkinDate: string,
  overrides: Partial<PracticeSummaryPageCheckIn> = {}
): PracticeSummaryPageCheckIn => ({
  id,
  checkinDate,
  mood: "good",
  note: `note-${id}`,
  imageUrls: [`https://img/${id}.png`],
  tags: [],
  createdAt: `${checkinDate}T09:00:00.000Z`,
  ...overrides,
});

const ownerData = (): PracticeSummaryPageData => ({
  viewer: "owner",
  practice: {
    id: "practice-1",
    title: "每天閱讀",
    startDate: "2026-10-01",
    endDate: "2026-10-30",
    status: "completed",
    expectedOutcome: "養成閱讀習慣",
    cohortName: null,
    organizationName: null,
    owner: { id: "user-1", name: "小島", avatar: null },
  },
  stats: {
    checkinCount: 3,
    checkinDays: 3,
    practiceDays: 30,
    moodCounts: { good: 3 },
    tagFrequencies: [],
  },
  checkins: [
    checkIn(1, "2026-10-01"),
    checkIn(2, "2026-10-02"),
    checkIn(3, "2026-10-03", { imageUrls: [] }),
  ],
  owner: {
    reflection: "SECRET-TAKEAWAY",
    nextIntent: "SECRET-NEXT",
    summaryPublic: true,
    hiddenPhotoCheckinIds: [1],
    hiddenNoteCheckinIds: [2, 3],
    hasViewedSummary: false,
  },
});

describe("visitor-visible check-ins", () => {
  it("removes a hidden photo but keeps that check-in's text", () => {
    const [first] = buildVisitorCheckIns([checkIn(1, "2026-10-01")], [1], []);
    expect(first?.imageUrls).toEqual([]);
    expect(first?.note).toBe("note-1");
  });

  it("drops a check-in entirely once nothing visible is left", () => {
    const result = buildVisitorCheckIns(
      [checkIn(1, "2026-10-01", { imageUrls: [] }), checkIn(2, "2026-10-02")],
      [],
      [1]
    );
    expect(result.map((item) => item.id)).toEqual([2]);
  });

  it("keeps a mood-only check-in the owner never hid", () => {
    const result = buildVisitorCheckIns(
      [checkIn(1, "2026-10-01", { imageUrls: [], note: null })],
      [],
      []
    );
    expect(result).toHaveLength(1);
  });
});

describe("owner preview data", () => {
  it("never carries the private reflection answers or hidden lists", () => {
    const preview = buildPreviewSummaryData(ownerData(), true);
    const serialized = JSON.stringify(preview);
    expect(serialized).not.toContain("SECRET-TAKEAWAY");
    expect(serialized).not.toContain("SECRET-NEXT");
    expect(preview.owner).toBeUndefined();
    expect(preview.viewer).toBe("visitor");
  });

  it("excludes hidden photos and hidden notes like the public page", () => {
    const preview = buildPreviewSummaryData(ownerData(), true);
    expect(preview.checkins.map((item) => item.id)).toEqual([1, 2]);
    expect(preview.checkins[0]?.imageUrls).toEqual([]);
    expect(preview.checkins[1]?.note).toBeNull();
    expect(getNoteEntries(preview.checkins).map((entry) => entry.checkInId)).toEqual([1]);
  });

  it("shows the original goal only when the owner shares it", () => {
    expect(buildPreviewSummaryData(ownerData(), false).practice.expectedOutcome).toBeNull();
    expect(buildPreviewSummaryData(ownerData(), true).practice.expectedOutcome).toBe(
      "養成閱讀習慣"
    );
  });
});

describe("note entries", () => {
  it("lists only check-ins with text, oldest first", () => {
    const entries = getNoteEntries([
      checkIn(5, "2026-10-05"),
      checkIn(4, "2026-10-04", { note: "   " }),
      checkIn(3, "2026-10-03"),
    ]);
    expect(entries.map((entry) => entry.checkInId)).toEqual([3, 5]);
  });
});

describe("toggleId", () => {
  it("hides then shows the same item again", () => {
    const hidden = toggleId([1], 2);
    expect(hidden).toEqual([1, 2]);
    expect(toggleId(hidden, 2)).toEqual([1]);
  });
});

describe("reflection answer validation", () => {
  it("rejects whitespace-only answers", () => {
    expect(getReflectionAnswerError("   \n ")).toBe("empty");
  });

  it("accepts exactly 2000 characters after trimming and rejects 2001", () => {
    expect(getReflectionAnswerError(`  ${"字".repeat(2000)}  `)).toBeNull();
    expect(getReflectionAnswerError("字".repeat(2001))).toBe("tooLong");
  });
});

describe("summary login redirect", () => {
  it("returns to the same summary's reflection section after login", () => {
    const loginPath = buildSummaryLoginPath("/en/practices/abc/summary", "?preview=1&utm=mail");
    const redirect = new URL(loginPath, "https://daodao.so").searchParams.get("redirect");
    expect(redirect).toBe(
      "/en/practices/abc/summary?utm=mail&writeReflection=1#practice-reflection"
    );
    // 登入頁只接受站內路徑；確認這個目的地不會被安全過濾改成首頁
    expect(getSafeLoginRedirect(redirect)).toBe(redirect);
  });

  it("does not duplicate writeReflection when the email link already has it", () => {
    const loginPath = buildSummaryLoginPath("/practices/abc/summary", "?writeReflection=1");
    const redirect = new URL(loginPath, "https://daodao.so").searchParams.get("redirect");
    expect(redirect).toBe("/practices/abc/summary?writeReflection=1#practice-reflection");
  });
});

describe("isReflectionLoginRedirect", () => {
  const redirectOf = (pathname: string, search: string) =>
    new URL(buildSummaryLoginPath(pathname, search), "https://daodao.so").searchParams.get(
      "redirect"
    );

  it("recognises the summary login redirect built for PE07/PE08 links", () => {
    expect(isReflectionLoginRedirect(redirectOf("/zh-TW/practices/abc/summary", ""))).toBe(true);
    expect(isReflectionLoginRedirect(redirectOf("/practices/abc/summary", "?utm=mail"))).toBe(true);
  });

  it("does not treat other login destinations as the reflection prompt", () => {
    expect(isReflectionLoginRedirect(null)).toBe(false);
    expect(isReflectionLoginRedirect("")).toBe(false);
    expect(isReflectionLoginRedirect("/zh-TW/practices/abc/summary")).toBe(false);
    expect(isReflectionLoginRedirect("/zh-TW/practices/abc?writeReflection=1")).toBe(false);
    expect(isReflectionLoginRedirect("/zh-TW/explore?writeReflection=1")).toBe(false);
    expect(
      isReflectionLoginRedirect("https://evil.example/practices/abc/summary?writeReflection=1")
    ).toBe(false);
  });
});

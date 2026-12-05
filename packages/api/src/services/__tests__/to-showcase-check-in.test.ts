import { describe, expect, it } from "vitest";
import type { CohortFeedItem } from "../cohort";
import { toShowcaseCheckIn } from "../cohort-feed-showcase";

const item = (overrides: Partial<CohortFeedItem> = {}): CohortFeedItem => ({
  id: "c1",
  checkinDate: "2026.11.30",
  mood: "happy",
  note: "今天讀完第三章",
  tags: [],
  imageUrls: ["https://img.example/1.jpg"],
  createdAt: "2026-11-30T10:00:00.000Z",
  practice: { id: "p1", title: "每天讀 20 頁" },
  user: { id: "u1", name: "小島", photoUrl: "https://img.example/a.jpg", customId: "island" },
  commentCount: 1,
  commentPreview: [
    {
      id: "m1",
      content: "加油",
      createdAt: "2026-11-30T11:00:00.000Z",
      user: { id: "u2", name: "阿學", photoUrl: null, customId: null },
    },
  ],
  ...overrides,
});

describe("toShowcaseCheckIn (cohort feed → showcase card)", () => {
  it("keeps the author so the preview card can show who posted", () => {
    const card = toShowcaseCheckIn(item());
    expect(card.user).toMatchObject({
      id: "u1",
      name: "小島",
      photo_url: "https://img.example/a.jpg",
    });
    expect(card.comment_preview?.[0]?.user).toMatchObject({ name: "阿學", photo_url: null });
  });

  it("does not show a check-in without a mood as 普通 (neutral)", () => {
    expect(toShowcaseCheckIn(item({ mood: null })).mood).toBeNull();
  });

  it("keeps date, note, photos and comment count for the preview", () => {
    const card = toShowcaseCheckIn(item());
    expect(card).toMatchObject({
      checkin_date: "2026.11.30",
      note: "今天讀完第三章",
      image_urls: ["https://img.example/1.jpg"],
      comment_count: 1,
      practice: { id: "p1" },
    });
  });
});

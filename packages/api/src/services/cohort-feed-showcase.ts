import type { CohortFeedItem } from "./cohort";
import type { ApiMoodType, IShowcaseCheckIn } from "./feed-hooks";

/** 把場次動態（cohort feed）的打卡轉成主頁打卡卡片的資料形狀 */
export function toShowcaseCheckIn(item: CohortFeedItem): IShowcaseCheckIn {
  return {
    id: item.id,
    checkin_date: item.checkinDate,
    created_at: item.createdAt,
    mood: (item.mood as ApiMoodType | null) ?? null,
    note: item.note,
    tags: item.tags,
    image_urls: item.imageUrls,
    practice: item.practice,
    user: item.user && { ...item.user, photo_url: item.user.photoUrl },
    comment_count: item.commentCount,
    comment_preview: item.commentPreview.map((comment) => ({
      id: comment.id,
      content: comment.content,
      created_at: comment.createdAt,
      user: comment.user && { ...comment.user, photo_url: comment.user.photoUrl },
    })),
  };
}

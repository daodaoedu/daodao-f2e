import { type ApiMoodType, MOOD_DISPLAY_OPTIONS, mapApiMoodToMoodType } from "@/constants/mood";
import type { IMoodStat } from "../types";

/**
 * 依顯示順序統計各心情的打卡次數。沒選心情（mood 為空）的打卡不計入任何心情，
 * 避免使用者沒選卻被算成「普通」（daodao#575）。
 */
export const countMoodStats = (checkIns: { mood?: ApiMoodType | null }[]): IMoodStat[] => {
  const counts = new Map(MOOD_DISPLAY_OPTIONS.map((option) => [option.id, 0]));
  for (const checkIn of checkIns) {
    const mood = mapApiMoodToMoodType(checkIn.mood ?? undefined);
    if (mood) counts.set(mood, (counts.get(mood) ?? 0) + 1);
  }
  return MOOD_DISPLAY_OPTIONS.map((option) => ({
    mood: option.id,
    count: counts.get(option.id) ?? 0,
  }));
};

import type { PracticeCheckInsResponse } from "@daodao/api";
import { MOOD_DISPLAY_OPTIONS, MoodType, mapApiMoodToMoodType } from "@/constants/mood";
import type { IMoodStat } from "../types";

type CheckInMoodRecord = Pick<NonNullable<PracticeCheckInsResponse["data"]>[number], "mood">;

const DISPLAY_ORDER = new Map(MOOD_DISPLAY_OPTIONS.map(({ id }, index) => [id, index]));

/**
 * Count check-in moods for the distribution chart.
 * Moods without records are omitted; records without a mood count as neutral.
 * Sorted by count descending, ties follow the mood display order.
 */
export function buildMoodDistribution(
  checkIns: readonly CheckInMoodRecord[] | undefined
): IMoodStat[] {
  const counts = new Map<MoodType, number>();
  for (const { mood } of checkIns ?? []) {
    const moodType = mapApiMoodToMoodType(mood) ?? MoodType.neutral;
    counts.set(moodType, (counts.get(moodType) ?? 0) + 1);
  }

  return Array.from(counts, ([mood, count]) => ({ mood, count })).sort(
    (first, second) =>
      second.count - first.count ||
      (DISPLAY_ORDER.get(first.mood) ?? 0) - (DISPLAY_ORDER.get(second.mood) ?? 0)
  );
}

/** Percentage width of one segment, relative to all counted check-ins. */
export function moodSegmentPercent(count: number, total: number): number {
  return total > 0 ? (count / total) * 100 : 0;
}

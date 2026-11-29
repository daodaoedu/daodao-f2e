"use client";

import type { PracticeCheckInsResponse } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { useMemo } from "react";
import { MOOD_DISPLAY_OPTIONS } from "@/constants/mood";
import type { IMoodStat } from "../types";
import { countMoodStats } from "./mood-stats";

interface ICheckInRecordCardProps {
  checkInsData?: PracticeCheckInsResponse;
  isLoading?: boolean;
  hideTitle?: boolean;
}

export const CheckInRecordCard = ({
  checkInsData,
  isLoading = false,
  hideTitle = false,
}: ICheckInRecordCardProps) => {
  const t = useTranslations("check_in");

  // 從打卡記錄計算心情統計（沒選心情的打卡不計入）
  const moodStats: IMoodStat[] = useMemo(
    () => countMoodStats(checkInsData?.data ?? []),
    [checkInsData]
  );

  if (isLoading) {
    return (
      <div>
        {!hideTitle && <h3 className="font-medium text-text-dark mb-3">{t("record_title")}</h3>}
        <div className="bg-white rounded-lg px-4 py-2">
          <div className="text-xs text-text-dark font-medium text-center py-4">{t("loading")}</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {!hideTitle && <h3 className="font-medium text-text-dark mb-3">{t("record_title")}</h3>}
      <div className="bg-white rounded-lg px-4 py-2">
        <div className="flex items-center justify-center gap-6">
          <div className="shrink-0 text-xs font-medium text-text-dark">{t("mood")}</div>
          <ul className="flex min-w-0 list-none items-center gap-1.5" aria-label={t("mood")}>
            {MOOD_DISPLAY_OPTIONS.map((moodOption, index) => {
              const stat = moodStats[index];
              const count = stat?.mood === moodOption.id ? stat.count : 0;
              const Emoji = moodOption.emoji;
              return (
                <li
                  key={moodOption.id}
                  className="flex shrink-0 flex-col items-center gap-0.5"
                  aria-label={`${t(`moods.${moodOption.id}`)}: ${count}`}
                >
                  <Emoji className="size-5" aria-hidden="true" />
                  <span
                    className="text-[10px] leading-none tabular-nums text-text-dark"
                    aria-hidden="true"
                  >
                    {count}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
};

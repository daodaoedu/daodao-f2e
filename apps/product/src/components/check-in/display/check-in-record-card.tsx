"use client";

import type { PracticeCheckInsResponse } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { useMemo } from "react";
import { buildMoodDistribution } from "./mood-distribution";
import { MoodDistributionChart } from "./mood-distribution-chart";

interface ICheckInRecordCardProps {
  /** Every check-in of the practice; a partial page would misstate the distribution. */
  checkInsData?: PracticeCheckInsResponse;
  isLoading?: boolean;
  /** Loading stopped before all pages arrived; show an error instead of a partial chart. */
  hasError?: boolean;
  hideTitle?: boolean;
}

export const CheckInRecordCard = ({
  checkInsData,
  isLoading = false,
  hasError = false,
  hideTitle = false,
}: ICheckInRecordCardProps) => {
  const t = useTranslations("check_in");

  const checkIns = checkInsData?.data;
  const moodStats = useMemo(() => buildMoodDistribution(checkIns), [checkIns]);

  return (
    <div>
      {!hideTitle && <h3 className="font-medium text-text-dark mb-3">{t("record_title")}</h3>}
      <section className="rounded-lg bg-white px-4 py-3">
        {isLoading ? (
          <p className="py-3 text-center text-xs font-medium text-text-dark">{t("loading")}</p>
        ) : (
          <>
            <h4 className="text-xs font-medium text-text-dark">{t("mood")}</h4>
            {hasError ? (
              <p className="mt-3 text-sm text-logo-gray">{t("checkin_history_error")}</p>
            ) : (
              <MoodDistributionChart moods={moodStats} />
            )}
          </>
        )}
      </section>
    </div>
  );
};

"use client";

import type { LighthouseCohortType } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { cn } from "@daodao/ui/lib/utils";
import { getCohortScheduleStatus } from "@/utils/cohort-schedule-status";
import { useLighthouseOrganization } from "./lighthouse-organization-context";

const STATUS_STYLES = {
  draft: "bg-[#F1F4F4] text-[#456B68]",
  published: "bg-[#EDF8F6] text-[#0D5B59]",
  archived: "bg-[#FDECEC] text-[#A62D2D]",
  upcoming: "bg-[#EAF1FC] text-[#294C7D]",
  in_progress: "bg-[#E7FAF7] text-[#0D5B59]",
  ended: "bg-[#F1F4F4] text-[#456B68]",
} as const;

interface ICohortStatusBadgeProps {
  cohort: Pick<LighthouseCohortType, "status" | "startDate" | "endDate" | "timezone">;
  showPublicationStatus?: boolean;
}

export function CohortStatusBadge({
  cohort,
  showPublicationStatus = false,
}: ICohortStatusBadgeProps) {
  const t = useTranslations("lighthouse");
  const { organization } = useLighthouseOrganization();
  const status = showPublicationStatus
    ? cohort.status
    : getCohortScheduleStatus(cohort, organization?.timezone);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs leading-none font-medium",
        STATUS_STYLES[status]
      )}
    >
      {t(`cohort_status_${status}`)}
    </span>
  );
}

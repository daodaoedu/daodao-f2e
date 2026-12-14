import type { LighthouseCohortType } from "@daodao/api";
import { getCohortCalendarDay } from "./cohort-meeting-calendar";

type CohortScheduleType = Pick<
  LighthouseCohortType,
  "status" | "startDate" | "endDate" | "timezone"
>;

/** Published cohorts are in progress through the end of their final calendar day. */
export function getCohortScheduleStatus(
  cohort: CohortScheduleType,
  organizationTimezone?: string,
  now = new Date()
) {
  if (cohort.status !== "published") return cohort.status;

  const today = getCohortCalendarDay(organizationTimezone ?? cohort.timezone, now);
  if (today < cohort.startDate.slice(0, 10)) return "upcoming";
  if (today > cohort.endDate.slice(0, 10)) return "ended";
  return "in_progress";
}

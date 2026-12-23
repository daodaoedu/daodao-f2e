import { differenceInCalendarDays, parseISO } from "date-fns";
import { todayInTaipei } from "@/utils/template-library";

export function programmeProgress(start: string, end: string, now: Date) {
  const first = parseISO(start);
  const total = differenceInCalendarDays(parseISO(end), first) + 1;
  const elapsed = differenceInCalendarDays(parseISO(todayInTaipei(now)), first);
  if (!Number.isFinite(total) || total < 1 || !Number.isFinite(elapsed) || elapsed >= total)
    return null;
  return elapsed < 0 ? { remaining: -elapsed } : { day: elapsed + 1, total };
}

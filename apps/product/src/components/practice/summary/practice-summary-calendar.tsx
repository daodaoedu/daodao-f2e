"use client";

import type { PracticeSummaryPageCheckIn } from "@daodao/api";
import { useLocale, useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { cn } from "@daodao/ui/lib/utils";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { enUS, zhTW } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { CheckInDescriptionText } from "@/components/check-in/display/check-in-description-text";
import { mapApiMoodToMoodType } from "@/constants/mood";
import { MoodIconMap } from "./mood-icon-map";

interface PracticeSummaryCalendarProps {
  startDate: string;
  endDate: string;
  /** 可見的打卡（訪客版已排除隱藏內容，被完整隱藏的打卡不在清單中） */
  checkIns: PracticeSummaryPageCheckIn[];
}

interface CalendarDay {
  date: Date;
  inRange: boolean;
  hasCheckIn: boolean;
}

/**
 * 總結頁的打卡足跡日曆：依練習的實際起訖日產生週格，天數短就少幾列，不強迫湊滿一整個月
 */
export function PracticeSummaryCalendar({
  startDate,
  endDate,
  checkIns,
}: PracticeSummaryCalendarProps) {
  const t = useTranslations("practice.summary_view");
  const checkInT = useTranslations("check_in");
  const locale = useLocale();
  const dateFnsLocale = locale === "en" ? enUS : zhTW;
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [expandedCheckIns, setExpandedCheckIns] = useState<Record<number, boolean>>({});
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const [displayedMonth, setDisplayedMonth] = useState(() => startOfMonth(start));

  const checkInsByDate = useMemo(() => {
    const grouped = new Map<string, PracticeSummaryPageCheckIn[]>();
    for (const checkIn of checkIns) {
      const entries = grouped.get(checkIn.checkinDate) ?? [];
      entries.push(checkIn);
      grouped.set(checkIn.checkinDate, entries);
    }
    return grouped;
  }, [checkIns]);

  const { weeks, weekdayLabels } = useMemo(() => {
    const gridStart = startOfWeek(startOfMonth(displayedMonth), { locale: dateFnsLocale });
    const gridEnd = endOfWeek(endOfMonth(displayedMonth), { locale: dateFnsLocale });
    const allDays = eachDayOfInterval({ start: gridStart, end: gridEnd });

    const days: CalendarDay[] = allDays.map((date) => {
      const inRange = date >= start && date <= end && isSameMonth(date, displayedMonth);
      const key = format(date, "yyyy-MM-dd");
      return {
        date,
        inRange,
        hasCheckIn: inRange && (checkInsByDate.get(key)?.length ?? 0) > 0,
      };
    });

    const chunked: CalendarDay[][] = [];
    for (let i = 0; i < days.length; i += 7) {
      chunked.push(days.slice(i, i + 7));
    }

    const labels = eachDayOfInterval({
      start: startOfWeek(new Date(), { locale: dateFnsLocale }),
      end: endOfWeek(new Date(), { locale: dateFnsLocale }),
    }).map((d) => format(d, "EEEEEE", { locale: dateFnsLocale }));

    return { weeks: chunked, weekdayLabels: labels };
  }, [start, end, displayedMonth, checkInsByDate, dateFnsLocale]);

  const selectedCheckIns = selectedDate
    ? (checkInsByDate.get(format(selectedDate, "yyyy-MM-dd")) ?? [])
    : [];

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-2 sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="sr-only">{t("summary_calendar_title")}</h2>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            animation="none"
            aria-label={t("summary_calendar_previous_month")}
            title={t("summary_calendar_previous_month")}
            disabled={isSameMonth(displayedMonth, start)}
            onClick={() => setDisplayedMonth((month) => subMonths(month, 1))}
            className="size-8 rounded-full text-logo-gray disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="min-w-[4.5rem] text-center text-xs text-logo-gray">
            {format(displayedMonth, "yyyy/MM")}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            animation="none"
            aria-label={t("summary_calendar_next_month")}
            title={t("summary_calendar_next_month")}
            disabled={isSameMonth(displayedMonth, end)}
            onClick={() => setDisplayedMonth((month) => addMonths(month, 1))}
            className="size-8 rounded-full text-logo-gray disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(220px,0.85fr)] md:items-stretch md:gap-6">
        <div className="mx-auto w-full max-w-[440px]">
          <div className="mb-1.5 grid grid-cols-7 gap-x-0.5 gap-y-1.5 sm:gap-1.5">
            {weekdayLabels.map((label, index) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: 固定 7 天的週標籤，順序不會變動
                key={index}
                className="pb-0.5 text-center text-xs font-semibold text-logo-gray"
              >
                {label}
              </div>
            ))}
          </div>

          {weeks.map((week, weekIndex) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 週格順序固定，不會重新排序或增刪
            <div key={weekIndex} className="mb-1.5 grid grid-cols-7 gap-x-0.5 gap-y-1.5 sm:gap-1.5">
              {week.map((day) => {
                const isSelected = selectedDate ? isSameDay(day.date, selectedDate) : false;
                const checked = day.hasCheckIn;

                if (!day.inRange) {
                  return (
                    <div
                      key={day.date.toISOString()}
                      className="aspect-square min-h-9 min-w-9 rounded-lg border border-dashed border-black/10 text-center text-xs leading-none text-black/20"
                    >
                      <span className="flex h-full items-center justify-center">
                        {format(day.date, "d")}
                      </span>
                    </div>
                  );
                }

                return (
                  <Button
                    key={day.date.toISOString()}
                    type="button"
                    variant="ghost"
                    animation="none"
                    onClick={() => {
                      setSelectedDate(day.date);
                      setExpandedCheckIns({});
                    }}
                    aria-label={format(day.date, "yyyy/MM/dd")}
                    aria-pressed={isSelected}
                    className={cn(
                      "aspect-square h-auto min-h-9 min-w-9 rounded-lg p-0 text-xs font-bold transition-[filter,outline] hover:brightness-95 active:scale-95",
                      checked
                        ? "bg-logo-cyan text-white hover:bg-logo-cyan hover:text-white"
                        : "border border-light-cyan/60 bg-white text-logo-gray hover:bg-white",
                      isSelected && "outline outline-2 outline-offset-2 outline-logo-orange"
                    )}
                  >
                    {format(day.date, "d")}
                  </Button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="min-h-[56px] border-t border-black/5 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          {selectedDate && selectedCheckIns.length > 0 ? (
            <ul className="space-y-4">
              {selectedCheckIns.map((checkIn) => {
                const moodType = mapApiMoodToMoodType(checkIn.mood ?? undefined);
                const MoodIcon = checkIn.mood && moodType ? MoodIconMap[checkIn.mood] : null;
                const isNoteExpanded = expandedCheckIns[checkIn.id] === true;

                return (
                  <li key={checkIn.id} className="flex min-w-0 items-start gap-3">
                    {MoodIcon && <MoodIcon className="size-7 shrink-0" />}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-text-dark">
                        {format(selectedDate, "yyyy/MM/dd")}
                        {MoodIcon && moodType && `．${checkInT(`moods.${moodType}`)}`}
                      </div>
                      {checkIn.note ? (
                        <>
                          <p
                            className={cn(
                              "mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-logo-gray",
                              !isNoteExpanded && "line-clamp-3"
                            )}
                          >
                            <CheckInDescriptionText content={checkIn.note} />
                          </p>
                          <Button
                            type="button"
                            variant="link"
                            animation="none"
                            className="mt-1 h-auto p-0 text-xs font-medium text-logo-cyan"
                            aria-expanded={isNoteExpanded}
                            onClick={() =>
                              setExpandedCheckIns((expanded) => ({
                                ...expanded,
                                [checkIn.id]: !expanded[checkIn.id],
                              }))
                            }
                          >
                            {t(
                              isNoteExpanded
                                ? "summary_calendar_show_less"
                                : "summary_calendar_show_more"
                            )}
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : selectedDate ? (
            <p className="text-sm text-logo-gray">
              {format(selectedDate, "yyyy/MM/dd")}．{t("summary_calendar_no_checkin")}
            </p>
          ) : (
            <p className="text-sm text-logo-gray">{t("summary_calendar_select_hint")}</p>
          )}
        </div>
      </div>
    </section>
  );
}

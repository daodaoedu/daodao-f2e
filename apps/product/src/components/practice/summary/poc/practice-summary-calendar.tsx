"use client";

import type { PracticeCheckIn } from "@daodao/api";
import { useLocale, useTranslations } from "@daodao/i18n";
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
  checkIns: PracticeCheckIn[];
  hiddenCheckInIds?: ReadonlySet<number>;
}

interface CalendarDay {
  date: Date;
  inRange: boolean;
  checkIn: PracticeCheckIn | null;
}

/**
 * 總結頁的打卡足跡日曆：依練習的實際起訖日產生週格，天數短就少幾列，不強迫湊滿一整個月
 */
export function PracticeSummaryCalendar({
  startDate,
  endDate,
  checkIns,
  hiddenCheckInIds = new Set(),
}: PracticeSummaryCalendarProps) {
  const t = useTranslations("practice.summary_poc");
  const checkInT = useTranslations("check_in");
  const locale = useLocale();
  const dateFnsLocale = locale === "en" ? enUS : zhTW;
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [isNoteExpanded, setIsNoteExpanded] = useState(false);
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  const [displayedMonth, setDisplayedMonth] = useState(() => startOfMonth(start));

  const { weeks, weekdayLabels } = useMemo(() => {
    const checkInsByDate = new Map(checkIns.map((c) => [c.checkinDate, c]));

    const gridStart = startOfWeek(startOfMonth(displayedMonth), { locale: dateFnsLocale });
    const gridEnd = endOfWeek(endOfMonth(displayedMonth), { locale: dateFnsLocale });
    const allDays = eachDayOfInterval({ start: gridStart, end: gridEnd });

    const days: CalendarDay[] = allDays.map((date) => {
      const inRange = date >= start && date <= end && isSameMonth(date, displayedMonth);
      const key = format(date, "yyyy-MM-dd");
      return {
        date,
        inRange,
        checkIn: inRange ? (checkInsByDate.get(key) ?? null) : null,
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
  }, [start, end, displayedMonth, checkIns, dateFnsLocale]);

  const selectedCheckIn = useMemo(() => {
    if (!selectedDate) return null;
    return checkIns.find((c) => isSameDay(parseISO(c.checkinDate), selectedDate)) ?? null;
  }, [selectedDate, checkIns]);

  const selectedMoodType = selectedCheckIn ? mapApiMoodToMoodType(selectedCheckIn.mood) : null;
  const SelectedMoodIcon =
    selectedCheckIn?.mood && selectedMoodType ? MoodIconMap[selectedCheckIn.mood] : null;
  const selectedCheckInIsHidden = selectedCheckIn
    ? hiddenCheckInIds.has(selectedCheckIn.id)
    : false;

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-2 sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="sr-only">{t("summary_calendar_title")}</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t("summary_calendar_previous_month")}
            title={t("summary_calendar_previous_month")}
            disabled={isSameMonth(displayedMonth, start)}
            onClick={() => setDisplayedMonth((month) => subMonths(month, 1))}
            className="inline-flex size-8 items-center justify-center rounded-full text-logo-gray transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[4.5rem] text-center text-xs text-logo-gray">
            {format(displayedMonth, "yyyy/MM")}
          </span>
          <button
            type="button"
            aria-label={t("summary_calendar_next_month")}
            title={t("summary_calendar_next_month")}
            disabled={isSameMonth(displayedMonth, end)}
            onClick={() => setDisplayedMonth((month) => addMonths(month, 1))}
            className="inline-flex size-8 items-center justify-center rounded-full text-logo-gray transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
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
                const checked = !!day.checkIn;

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
                  <button
                    key={day.date.toISOString()}
                    type="button"
                    onClick={() => {
                      setSelectedDate(day.date);
                      setIsNoteExpanded(false);
                    }}
                    aria-label={format(day.date, "yyyy/MM/dd")}
                    aria-pressed={isSelected}
                    className={cn(
                      "aspect-square min-h-9 min-w-9 rounded-lg text-xs font-bold transition-[filter,outline] hover:brightness-95 active:scale-95",
                      checked
                        ? "bg-logo-cyan text-white"
                        : "border border-light-cyan/60 bg-white text-logo-gray",
                      isSelected && "outline outline-2 outline-offset-2 outline-logo-orange"
                    )}
                  >
                    {format(day.date, "d")}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="min-h-[56px] border-t border-black/5 pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          {selectedDate && selectedCheckIn ? (
            <div className="flex items-start gap-3">
              {!selectedCheckInIsHidden && SelectedMoodIcon && (
                <SelectedMoodIcon className="size-7 shrink-0" />
              )}
              <div>
                <div className="text-sm font-bold text-text-dark">
                  {format(selectedDate, "yyyy/MM/dd")}
                  {!selectedCheckInIsHidden &&
                    SelectedMoodIcon &&
                    selectedMoodType &&
                    `．${checkInT(`moods.${selectedMoodType}`)}`}
                </div>
                {selectedCheckInIsHidden ? (
                  <p className="mt-1 text-sm text-logo-gray">
                    {t("summary_page_checkin_hidden_preview")}
                  </p>
                ) : selectedCheckIn.note ? (
                  <>
                    <p
                      className={cn(
                        "mt-1 break-words text-sm leading-relaxed text-logo-gray",
                        !isNoteExpanded && "line-clamp-3"
                      )}
                    >
                      <CheckInDescriptionText content={selectedCheckIn.note} />
                    </p>
                    {selectedCheckIn.note.length > 120 && (
                      <button
                        type="button"
                        className="mt-1 text-xs font-medium text-logo-cyan hover:underline"
                        aria-expanded={isNoteExpanded}
                        onClick={() => setIsNoteExpanded((expanded) => !expanded)}
                      >
                        {t(
                          isNoteExpanded
                            ? "summary_calendar_show_less"
                            : "summary_calendar_show_more"
                        )}
                      </button>
                    )}
                  </>
                ) : null}
              </div>
            </div>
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

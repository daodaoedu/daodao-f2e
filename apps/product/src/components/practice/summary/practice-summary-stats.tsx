"use client";

import type { PracticeSummaryPageCheckIn } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { cn } from "@daodao/ui/lib/utils";
import { format, parseISO } from "date-fns";
import { CalendarRange, Footprints, Smile } from "lucide-react";
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MoodDistributionChart } from "@/components/check-in/display/mood-distribution-chart";
import { type ApiMoodType, mapApiMoodToMoodType } from "@/constants/mood";
import type { PracticeSummaryView } from "@/utils/practice-summary";
import { MoodIconMap } from "./mood-icon-map";

interface PracticeSummaryStatsProps {
  summary: PracticeSummaryView;
  checkIns: PracticeSummaryPageCheckIn[];
}

function AnimatedCount({ value, reduceMotion }: { value: number; reduceMotion: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.8 });
  const count = useMotionValue(reduceMotion ? value : 0);
  const roundedCount = useTransform(count, Math.round);

  useEffect(() => {
    if (reduceMotion) {
      count.set(value);
      return;
    }
    if (!isInView) return;

    const controls = animate(count, value, { duration: 1.2, ease: "easeOut" });
    return () => controls.stop();
  }, [count, isInView, reduceMotion, value]);

  return <motion.span ref={ref}>{roundedCount}</motion.span>;
}

/**
 * 總結頁統計區塊：成長足跡數、練習期間、過程心情
 */
export function PracticeSummaryStats({ summary, checkIns }: PracticeSummaryStatsProps) {
  const t = useTranslations("practice.summary_view");
  const checkInT = useTranslations("check_in");
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [moodView, setMoodView] = useState<"distribution" | "timeline">("distribution");
  const moodTimelineRef = useRef<HTMLDivElement>(null);
  const moodTimelineDragRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
  } | null>(null);

  const { totalDays, dateRangeLabel } = useMemo(() => {
    const start = summary.startDate ? parseISO(summary.startDate) : null;
    const end = summary.endDate ? parseISO(summary.endDate) : null;
    const days = summary.practiceDays;
    const range =
      start && end
        ? `${format(start, "yyyy/MM/dd")} → ${format(end, "yyyy/MM/dd")}`
        : start
          ? format(start, "yyyy/MM/dd")
          : summary.startDate;

    return {
      totalDays: days,
      dateRangeLabel: range,
    };
  }, [summary.startDate, summary.endDate, summary.practiceDays]);

  const moodStats = useMemo(
    () =>
      Object.entries(summary.moodCounts)
        .map(([mood, count]) => ({ mood: mood as ApiMoodType, count }))
        .sort((first, second) => second.count - first.count),
    [summary.moodCounts]
  );
  const hasMoodDistribution = moodStats.some(({ mood, count }) => mood !== "bored" && count > 0);
  const moodTimeline = useMemo(
    () =>
      checkIns
        .filter((checkIn) => !!checkIn.mood && checkIn.mood !== "bored")
        .sort((first, second) => first.checkinDate.localeCompare(second.checkinDate)),
    [checkIns]
  );
  const tagCounts = summary.tagFrequencies;
  const tagCountValues = tagCounts.map(({ count }) => count);
  const minTagCount = Math.min(...tagCountValues);
  const maxTagCount = Math.max(...tagCountValues);
  const useFixedWordCloudLayout = tagCounts.length <= 4;
  const distributionMoods = moodStats.flatMap((stat) => {
    const mood = mapApiMoodToMoodType(stat.mood);
    return mood ? [{ ...stat, mood }] : [];
  });

  useEffect(() => {
    if (moodView !== "timeline" || moodTimeline.length === 0) return;
    const container = moodTimelineRef.current;
    if (!container) return;

    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

      const maxScrollLeft = container.scrollWidth - container.clientWidth;
      const nextScrollLeft = container.scrollLeft + event.deltaY;
      if (maxScrollLeft <= 0 || nextScrollLeft < 0 || nextScrollLeft > maxScrollLeft) return;

      event.preventDefault();
      container.scrollLeft = nextScrollLeft;
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [moodView, moodTimeline.length]);

  return (
    <section className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-2">
      <div className="rounded-2xl border border-black/5 bg-white p-6">
        <div className="flex items-start gap-4">
          <Footprints className="size-6 shrink-0 text-logo-cyan" />
          <div>
            <div className="font-inter text-4xl font-extrabold leading-none text-text-dark">
              <AnimatedCount value={summary.checkInCount} reduceMotion={prefersReducedMotion} />
              <span className="ml-1 text-sm font-semibold">{t("summary_stats_unit_count")}</span>
            </div>
            <div className="mt-1.5 text-sm text-logo-gray">{t("summary_stats_footprints")}</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-black/5 bg-white p-6">
        <div className="flex items-start gap-4">
          <CalendarRange className="size-6 shrink-0 text-logo-cyan" />
          <div>
            {totalDays !== null && (
              <div className="font-inter text-4xl font-extrabold leading-none text-text-dark">
                <AnimatedCount value={totalDays} reduceMotion={prefersReducedMotion} />
                <span className="ml-1 text-sm font-semibold">{t("summary_stats_unit_days")}</span>
              </div>
            )}
            <div className="mt-1.5 text-sm text-logo-gray">{dateRangeLabel}</div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-black/5 bg-white p-6 min-[480px]:col-span-2 lg:col-span-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-logo-gray">
            <Smile className="size-5 text-logo-cyan" />
            {t("summary_card_mood")}
          </div>
          {moodTimeline.length > 0 && (
            <fieldset
              className="flex items-center gap-1 rounded-full bg-black/5 p-0.5"
              aria-label={t("summary_stats_mood_view_label")}
            >
              <Button
                type="button"
                variant="ghost"
                animation="none"
                aria-pressed={moodView === "distribution"}
                onClick={() => setMoodView("distribution")}
                className={cn(
                  "h-auto rounded-full px-2 py-1 text-[10px] transition-colors",
                  moodView === "distribution"
                    ? "bg-white font-semibold text-text-dark shadow-sm hover:bg-white"
                    : "text-logo-gray hover:bg-transparent hover:text-text-dark"
                )}
              >
                {t("summary_stats_mood_distribution")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                animation="none"
                aria-pressed={moodView === "timeline"}
                onClick={() => setMoodView("timeline")}
                className={cn(
                  "h-auto rounded-full px-2 py-1 text-[10px] transition-colors",
                  moodView === "timeline"
                    ? "bg-white font-semibold text-text-dark shadow-sm hover:bg-white"
                    : "text-logo-gray hover:bg-transparent hover:text-text-dark"
                )}
              >
                {t("summary_stats_mood_timeline")}
              </Button>
            </fieldset>
          )}
        </div>
        {hasMoodDistribution ? (
          moodView === "distribution" || moodTimeline.length === 0 ? (
            <div className="mt-4 lg:translate-y-4">
              <MoodDistributionChart moods={distributionMoods} />
            </div>
          ) : (
            <section
              ref={moodTimelineRef}
              className="mt-4 cursor-grab overflow-x-auto scrollbar-hide active:cursor-grabbing"
              aria-label={t("summary_stats_mood_timeline")}
              onPointerDown={(event) => {
                if (event.pointerType !== "mouse" || event.button !== 0) return;
                moodTimelineDragRef.current = {
                  pointerId: event.pointerId,
                  startX: event.clientX,
                  startScrollLeft: event.currentTarget.scrollLeft,
                };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const drag = moodTimelineDragRef.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                event.currentTarget.scrollLeft =
                  drag.startScrollLeft - (event.clientX - drag.startX);
              }}
              onPointerUp={(event) => {
                const drag = moodTimelineDragRef.current;
                if (!drag || drag.pointerId !== event.pointerId) return;
                moodTimelineDragRef.current = null;
                if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                  event.currentTarget.releasePointerCapture(event.pointerId);
                }
              }}
              onPointerCancel={() => {
                moodTimelineDragRef.current = null;
              }}
            >
              <div className="relative flex w-max min-w-full select-none items-start px-1 pb-1 pt-1">
                <motion.div
                  aria-hidden="true"
                  className="absolute left-5 right-5 top-[17px] h-px bg-light-cyan"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: "easeOut" }}
                  style={{ transformOrigin: "left center" }}
                />
                <ul className="relative flex w-full min-w-max">
                  {moodTimeline.map((checkIn, index) => {
                    const moodType = mapApiMoodToMoodType(checkIn.mood ?? undefined);
                    const Icon = checkIn.mood ? MoodIconMap[checkIn.mood] : null;
                    if (!moodType || !Icon) return null;

                    return (
                      <motion.li
                        key={checkIn.id}
                        aria-label={`${format(parseISO(checkIn.checkinDate), "yyyy/MM/dd")} · ${checkInT(`moods.${moodType}`)}`}
                        className="relative z-10 flex min-w-[48px] flex-1 flex-col items-center gap-2"
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: prefersReducedMotion ? 0 : 0.32,
                          delay: prefersReducedMotion ? 0 : Math.min(index * 0.025, 0.3),
                          ease: "easeOut",
                        }}
                      >
                        <Icon className="size-8 rounded-full bg-white ring-2 ring-white" />
                        <time
                          dateTime={checkIn.checkinDate}
                          className="whitespace-nowrap text-[10px] text-logo-gray"
                        >
                          {format(parseISO(checkIn.checkinDate), "M/d")}
                        </time>
                      </motion.li>
                    );
                  })}
                </ul>
              </div>
            </section>
          )
        ) : (
          <div className="mt-4">
            <MoodDistributionChart moods={distributionMoods} />
          </div>
        )}
      </div>

      {tagCounts.length > 0 && (
        <section className="rounded-2xl border border-black/5 bg-white p-6 min-[480px]:col-span-2 lg:col-span-1">
          <h2 className="mb-4 text-sm font-semibold text-logo-gray">
            {t("summary_stats_tags_title")}
          </h2>
          <ul
            className={cn(
              "mx-auto w-full max-w-[560px]",
              useFixedWordCloudLayout
                ? "relative h-40"
                : "flex min-h-40 flex-wrap items-center justify-center gap-x-5 gap-y-3"
            )}
            aria-label={t("summary_stats_tags_title")}
          >
            {tagCounts.map(({ tag, count }, index) => (
              <motion.li
                key={tag}
                aria-label={tag}
                className={cn(
                  "inline-flex whitespace-nowrap font-bold leading-none",
                  useFixedWordCloudLayout && "absolute",
                  useFixedWordCloudLayout &&
                    (index === 0
                      ? "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-text-dark"
                      : index === 1
                        ? "left-[7%] top-[66%] -translate-y-1/2 text-[#6D8F27]"
                        : index === 2
                          ? "right-[7%] top-[22%] text-[#94651C]"
                          : "right-[25%] bottom-[12%] [writing-mode:vertical-rl] text-logo-cyan"),
                  !useFixedWordCloudLayout &&
                    (index % 3 === 0
                      ? "text-text-dark"
                      : index % 3 === 1
                        ? "text-[#6D8F27]"
                        : "text-[#94651C]")
                )}
                style={{
                  fontSize: `${minTagCount === maxTagCount ? 24 : 16 + ((count - minTagCount) / (maxTagCount - minTagCount)) * 32}px`,
                }}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 5, scale: 0.98 }}
                whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.32,
                  delay: prefersReducedMotion ? 0 : Math.min(index * 0.05, 0.2),
                  ease: "easeOut",
                }}
              >
                <span>{tag}</span>
              </motion.li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

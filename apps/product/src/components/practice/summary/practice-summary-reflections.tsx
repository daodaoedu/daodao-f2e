"use client";

import { useTranslations } from "@daodao/i18n";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@daodao/ui/components/animate-ui/components/radix/dialog";
import { Button } from "@daodao/ui/components/button";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import { CheckInDescriptionText } from "@/components/check-in/display/check-in-description-text";
import type { PracticeSummaryNoteEntry } from "@/utils/practice-summary";
import { PracticeSummaryQuoteMark, QUOTE_CARD_COLORS } from "./practice-summary-quote-card";
import { useHorizontalMouseDrag } from "./use-horizontal-mouse-drag";

interface PracticeSummaryReflectionsProps {
  entries: PracticeSummaryNoteEntry[];
  showEmpty?: boolean;
}

function needsFullReflection(text: string) {
  const containsCjk = /[\u3000-\u9fff]/.test(text);
  return Array.from(text).length > (containsCjk ? 110 : 220);
}

/**
 * 總結頁的印象深刻瞬間：打卡筆記以可橫向滑動的卡片呈現
 */
export function PracticeSummaryReflections({
  entries,
  showEmpty = false,
}: PracticeSummaryReflectionsProps) {
  const t = useTranslations("practice.summary_view");
  const commonT = useTranslations("common");
  const [activeEntry, setActiveEntry] = useState<PracticeSummaryNoteEntry | null>(null);
  const mouseDrag = useHorizontalMouseDrag();
  const scrollContainerRef = mouseDrag.containerRef;

  const hasItems = entries.length > 0;
  useEffect(() => {
    if (!hasItems) return;
    const container = scrollContainerRef.current;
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
  }, [hasItems, scrollContainerRef]);

  if (entries.length === 0 && !showEmpty) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-6 sm:p-8">
      <div className="mb-5 flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-text-dark">{t("summary_reflections_title")}</h2>
        <span className="text-xs text-logo-gray">{entries.length}</span>
      </div>
      {entries.length === 0 ? (
        <p className="py-5 text-center text-sm text-logo-gray">
          {t("summary_share_empty_reflections")}
        </p>
      ) : (
        <div className="group relative">
          <div
            ref={scrollContainerRef}
            className="flex cursor-grab select-none touch-pan-x snap-x snap-proximity gap-4 overflow-x-auto overscroll-x-contain scrollbar-hide pb-2 active:cursor-grabbing"
            onPointerDown={mouseDrag.onPointerDown}
            onClickCapture={mouseDrag.onClickCapture}
          >
            {entries.map((entry, index) => (
              <div
                key={entry.checkInId}
                className={`relative ${needsFullReflection(entry.note) ? "min-h-[190px]" : "min-h-[120px]"} w-[260px] shrink-0 snap-start touch-pan-x rounded-2xl ${QUOTE_CARD_COLORS[index % QUOTE_CARD_COLORS.length]}`}
              >
                <div className="size-full rounded-2xl p-5 pb-12 text-left">
                  <div className="mb-2 flex items-center justify-between">
                    <PracticeSummaryQuoteMark />
                    {entry.date && (
                      <time className="text-xs text-text-dark/60" dateTime={entry.date}>
                        {entry.date.replaceAll("-", "/")}
                      </time>
                    )}
                  </div>
                  <p className="line-clamp-4 break-words whitespace-pre-wrap text-sm leading-relaxed text-text-dark">
                    <CheckInDescriptionText content={entry.note} />
                  </p>
                </div>
                {needsFullReflection(entry.note) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute bottom-2 right-3 z-10 h-8 rounded-full bg-white/70 px-3 text-xs font-semibold text-text-dark hover:bg-white"
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => setActiveEntry(entry)}
                  >
                    {t("summary_reflections_read_full")}
                  </Button>
                )}
              </div>
            ))}
          </div>
          {entries.length > 1 && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                animation="none"
                aria-label={t("summary_reflections_previous")}
                onClick={() =>
                  scrollContainerRef.current?.scrollBy({ left: -292, behavior: "smooth" })
                }
                className="pointer-events-none absolute left-2 top-1/2 z-10 size-9 -translate-y-1/2 bg-white/90 opacity-0 shadow transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100"
              >
                <ChevronLeft className="size-5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                animation="none"
                aria-label={t("summary_reflections_next")}
                onClick={() =>
                  scrollContainerRef.current?.scrollBy({ left: 292, behavior: "smooth" })
                }
                className="pointer-events-none absolute right-2 top-1/2 z-10 size-9 -translate-y-1/2 bg-white/90 opacity-0 shadow transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100"
              >
                <ChevronRight className="size-5" />
              </Button>
            </>
          )}
        </div>
      )}
      <Dialog open={!!activeEntry} onOpenChange={(open) => !open && setActiveEntry(null)}>
        <DialogContent
          className="!bottom-0 !left-0 !top-auto !translate-x-0 !translate-y-0 max-h-[90dvh] w-full max-w-none overflow-hidden rounded-b-none rounded-t-3xl border-0 bg-[#F4F6F6] p-4 sm:!bottom-auto sm:!left-1/2 sm:!top-1/2 sm:!translate-x-[-50%] sm:!translate-y-[-50%] sm:max-h-[85vh] sm:w-[calc(100vw-2rem)] sm:max-w-[560px] sm:rounded-3xl sm:p-0"
          showCloseButton={false}
        >
          <div className="flex max-h-[90dvh] min-h-0 flex-col sm:max-h-[85vh]">
            <div className="flex items-center justify-between gap-4 px-1 pb-3 sm:px-6 sm:pt-5">
              <div className="min-w-0">
                <DialogTitle className="text-base font-bold text-text-dark">
                  {t("summary_reflections_full_title")}
                </DialogTitle>
                {activeEntry?.date && (
                  <time className="mt-1 block text-xs text-logo-gray" dateTime={activeEntry.date}>
                    {activeEntry.date.replaceAll("-", "/")}
                  </time>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 rounded-full bg-white text-text-dark"
                aria-label={commonT("close")}
                onClick={() => setActiveEntry(null)}
              >
                <X className="size-4" />
              </Button>
            </div>
            {activeEntry && (
              <div className="min-h-0 overflow-y-auto rounded-2xl bg-white p-4 sm:mx-6 sm:mb-6 sm:p-6">
                <p
                  className="min-h-24 whitespace-pre-wrap break-words pl-[22px] text-sm font-medium leading-[39px] text-text-dark"
                  style={{
                    backgroundImage:
                      "linear-gradient(to bottom, transparent 0px, transparent 38px, #99ECFF 38px, #99ECFF 39px)",
                    backgroundSize: "100% 39px",
                    backgroundPositionY: "-10px",
                  }}
                >
                  <CheckInDescriptionText content={activeEntry.note} />
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

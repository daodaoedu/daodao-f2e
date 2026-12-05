"use client";

import type { PracticeCheckIn } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@daodao/ui/components/animate-ui/components/radix/dialog";
import { Image } from "@daodao/ui/components/image";
import { format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CheckInDescriptionText } from "@/components/check-in/display/check-in-description-text";
import { useHorizontalMouseDrag } from "./use-horizontal-mouse-drag";

interface PracticeSummaryPhotosProps {
  checkIns: PracticeCheckIn[];
  showEmpty?: boolean;
}

interface PhotoMoment {
  checkIn: PracticeCheckIn;
  imageUrl: string;
}

/**
 * 總結頁照片足跡：僅在有人上傳打卡照片時顯示
 */
export function PracticeSummaryPhotos({ checkIns, showEmpty = false }: PracticeSummaryPhotosProps) {
  const t = useTranslations("practice.summary_poc");
  const commonT = useTranslations("common");
  const [activePhoto, setActivePhoto] = useState<PhotoMoment | null>(null);
  const mouseDrag = useHorizontalMouseDrag({ handleTouch: true });
  const scrollContainerRef = mouseDrag.containerRef;

  const photoMoments = useMemo<PhotoMoment[]>(
    () =>
      checkIns
        .map((c) => ({ checkIn: c, imageUrl: c.imageUrls[0] }))
        .filter((moment): moment is PhotoMoment => !!moment.imageUrl),
    [checkIns]
  );

  const hasItems = photoMoments.length > 0;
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

  if (photoMoments.length === 0 && !showEmpty) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-black/5 bg-white p-6 sm:p-8">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-text-dark">{t("summary_photos_title")}</h2>
        <span className="text-xs text-logo-gray">{photoMoments.length}</span>
      </div>

      {photoMoments.length === 0 ? (
        <p className="py-5 text-center text-sm text-logo-gray">{t("summary_share_empty_photos")}</p>
      ) : (
        <div className="group relative">
          <div
            ref={scrollContainerRef}
            className="flex cursor-grab select-none touch-pan-y snap-x snap-proximity gap-3 overflow-x-auto overscroll-x-contain scrollbar-hide pb-2 active:cursor-grabbing"
            onPointerDown={mouseDrag.onPointerDown}
            onClickCapture={mouseDrag.onClickCapture}
          >
            {photoMoments.map((moment) => (
              <div key={moment.checkIn.id} className="w-[180px] shrink-0 snap-start sm:w-[204px]">
                <button
                  type="button"
                  onClick={() => setActivePhoto(moment)}
                  aria-label={t("summary_photos_view_aria", {
                    date: format(parseISO(moment.checkIn.checkinDate), "yyyy/MM/dd"),
                  })}
                  className="relative aspect-square w-full touch-pan-y overflow-hidden rounded-xl transition-transform hover:scale-[1.04] active:scale-95"
                >
                  <Image
                    src={moment.imageUrl}
                    alt=""
                    fill
                    draggable={false}
                    sizes="(max-width: 640px) 180px, 204px"
                    className="object-cover"
                  />
                </button>
                <div className="mt-1.5 text-center text-xs text-logo-gray">
                  {format(parseISO(moment.checkIn.checkinDate), "yyyy/MM/dd")}
                </div>
              </div>
            ))}
          </div>
          {photoMoments.length > 1 && (
            <>
              <button
                type="button"
                aria-label={t("summary_photos_previous")}
                onClick={() =>
                  scrollContainerRef.current?.scrollBy({ left: -216, behavior: "smooth" })
                }
                className="pointer-events-none absolute left-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-text-dark opacity-0 shadow transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label={t("summary_photos_next")}
                onClick={() =>
                  scrollContainerRef.current?.scrollBy({ left: 216, behavior: "smooth" })
                }
                className="pointer-events-none absolute right-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-text-dark opacity-0 shadow transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 focus:pointer-events-auto focus:opacity-100"
              >
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </div>
      )}

      <Dialog open={!!activePhoto} onOpenChange={(open) => !open && setActivePhoto(null)}>
        <DialogContent
          className="max-w-[420px] rounded-[24px] border-none bg-transparent p-0 shadow-none"
          showCloseButton={false}
        >
          <DialogTitle className="sr-only">{t("summary_photos_title")}</DialogTitle>
          {activePhoto && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setActivePhoto(null)}
                aria-label={commonT("close")}
                className="absolute right-3 top-3 z-10 flex size-9 items-center justify-center rounded-full bg-white/90 text-text-dark"
              >
                <X className="size-4.5" />
              </button>
              <div className="relative aspect-square w-full overflow-hidden rounded-[24px]">
                <Image src={activePhoto.imageUrl} alt="" fill className="object-cover" />
              </div>
              {activePhoto.checkIn.note && (
                <div className="rounded-b-[24px] bg-white p-4 text-sm leading-relaxed text-text-dark">
                  <CheckInDescriptionText content={activePhoto.checkIn.note} />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

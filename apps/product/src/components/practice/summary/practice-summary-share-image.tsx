"use client";

import { useTranslations } from "@daodao/i18n";
import { dataUrlToFile } from "@daodao/shared";
import { Button } from "@daodao/ui/components/button";
import { Image } from "@daodao/ui/components/image";
import { Label } from "@daodao/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@daodao/ui/components/select";
import { toast } from "@daodao/ui/components/sonner";
import { Download, ImagePlus, LoaderCircle, Share2 } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { PracticeSummaryNoteEntry, PracticeSummaryView } from "@/utils/practice-summary";
import { usePracticeSummaryImage } from "./hooks";
import { PracticeSummaryCard } from "./practice-summary-card";

const NO_CHECK_IN = "none";

interface PracticeSummaryShareImageProps {
  summary: PracticeSummaryView;
  headerAction?: ReactNode;
  /** 可分享的打卡文字（已排除本人隱藏的打卡；不含私人回顧） */
  shareableNotes: PracticeSummaryNoteEntry[];
}

/**
 * 社群分享圖：直式／橫式 × 基本資訊／單筆打卡／標籤雲，可下載或用裝置分享
 */
export function PracticeSummaryShareImage({
  summary,
  headerAction,
  shareableNotes,
}: PracticeSummaryShareImageProps) {
  const t = useTranslations("practice.summary_view");
  const pickerId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [cardTemplate, setCardTemplate] = useState<"full" | "landscape">("full");
  const [cardContentMode, setCardContentMode] = useState<"reflection" | "tags">("reflection");
  const [selectedCheckInId, setSelectedCheckInId] = useState<string>(
    shareableNotes[0] ? String(shareableNotes[0].checkInId) : NO_CHECK_IN
  );
  const tags = summary.tagFrequencies;
  // 已選的打卡後來被隱藏時，不可再出現在圖片中
  const selectedNote =
    shareableNotes.find((entry) => String(entry.checkInId) === selectedCheckInId) ?? null;
  const showReflection = cardContentMode === "reflection" && !!selectedNote;

  const { summaryCardRef, isGenerating, generateImage, imageData, downloadImage } =
    usePracticeSummaryImage({
      practiceName: summary.practiceName,
      minScale: 4,
      retainImageOnError: false,
    });

  const refreshRequestRef = useRef(0);
  const refreshImage = async () => {
    const request = ++refreshRequestRef.current;
    const generatedImage = await generateImage();
    if (!generatedImage && request === refreshRequestRef.current) {
      toast.error(t("summary_image_error_generation_failed"), {
        action: { label: t("summary_image_retry"), onClick: () => void refreshImage() },
      });
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: Recapture the rendered card after presentation changes.
  useEffect(() => {
    if (!isOpen) return;
    void refreshImage();
  }, [isOpen, cardTemplate, cardContentMode, selectedNote?.checkInId]);

  const handleShareImage = async () => {
    if (!imageData) return;

    const safePracticeName = summary.practiceName.replace(/[/\\?%*:|"<>]/g, "-").slice(0, 50);
    const filename = `${safePracticeName || "practice"}_${t("summary_image_filename_suffix")}.png`;
    const imageFile = dataUrlToFile(imageData.src, filename);
    if (!imageFile) {
      toast.error(t("summary_image_error_generation_failed"));
      return;
    }

    if (!navigator.share || !navigator.canShare?.({ files: [imageFile] })) {
      await downloadImage();
      toast.info(t("summary_page_share_image_fallback"));
      return;
    }

    try {
      await navigator.share({
        title: t("summary_page_share_og_title", { userName: summary.ownerName }),
        text: t("summary_page_share_text", {
          practiceName: summary.practiceName,
          checkInCount: String(summary.checkInCount),
        }),
        files: [imageFile],
      });
    } catch (error) {
      // 使用者取消原生分享時直接回到頁面
      const isCancelled = error instanceof DOMException && error.name === "AbortError";
      if (!isCancelled) {
        toast.error(t("summary_page_share_failed"));
      }
    }
  };

  return (
    <section className="relative rounded-[28px] bg-very-light-blue p-6 sm:p-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-xl font-bold text-text-dark">{t("summary_share_title")}</h2>
          {headerAction}
          <Button
            type="button"
            variant="ctaOrange"
            className="h-9 whitespace-nowrap px-3 text-sm shadow-sm"
            disabled={isGenerating}
            onClick={() => (isOpen ? void refreshImage() : setIsOpen(true))}
          >
            {isGenerating ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <ImagePlus className="size-4" />
            )}
            {isGenerating ? t("summary_page_generating") : t("summary_page_generate_image")}
          </Button>
        </div>
        {isOpen && imageData && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 rounded-lg"
              onClick={handleShareImage}
              disabled={isGenerating}
              aria-label={t("summary_page_share_image")}
              title={t("summary_page_share_image")}
            >
              <Share2 className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-9 rounded-lg"
              onClick={() => void downloadImage()}
              disabled={isGenerating}
              aria-label={t("summary_page_download")}
              title={t("summary_page_download")}
            >
              <Download className="size-4" />
            </Button>
          </div>
        )}
      </div>

      {isOpen && (
        <div className="mt-4 flex w-full flex-col items-center gap-3">
          <fieldset
            className="flex flex-wrap items-center justify-center gap-2"
            aria-label={t("summary_card_customization_label")}
          >
            <Button
              type="button"
              size="sm"
              variant={cardTemplate === "full" ? "default" : "outline"}
              aria-pressed={cardTemplate === "full"}
              onClick={() => setCardTemplate("full")}
            >
              {t("summary_card_template_full")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={cardTemplate === "landscape" ? "default" : "outline"}
              aria-pressed={cardTemplate === "landscape"}
              onClick={() => setCardTemplate("landscape")}
            >
              {t("summary_card_template_landscape")}
            </Button>
          </fieldset>
          <fieldset
            className="flex flex-wrap items-center justify-center gap-2"
            aria-label={t("summary_card_content_label")}
          >
            <Button
              type="button"
              size="sm"
              variant={cardContentMode === "reflection" ? "default" : "outline"}
              aria-pressed={cardContentMode === "reflection"}
              onClick={() => setCardContentMode("reflection")}
            >
              {t("summary_card_content_reflection")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={cardContentMode === "tags" ? "default" : "outline"}
              aria-pressed={cardContentMode === "tags"}
              onClick={() => setCardContentMode("tags")}
              disabled={tags.length === 0}
            >
              {t("summary_card_content_tags")}
            </Button>
          </fieldset>
          {cardContentMode === "reflection" && (
            <div className="w-full max-w-xl space-y-1">
              <Label htmlFor={pickerId} className="text-xs font-semibold text-text-dark">
                {t("summary_reflections_picker_label")}
              </Label>
              <Select
                value={selectedNote ? String(selectedNote.checkInId) : NO_CHECK_IN}
                onValueChange={setSelectedCheckInId}
              >
                <SelectTrigger id={pickerId} className="min-w-0 w-full bg-white text-text-dark">
                  <span className="min-w-0 flex-1 truncate text-left">
                    <SelectValue />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CHECK_IN}>
                    {t("summary_reflections_picker_none")}
                  </SelectItem>
                  {shareableNotes.map((entry) => {
                    const note = entry.note.replace(/\s+/g, " ").trim();
                    const shortenedNote = note.length > 56 ? `${note.slice(0, 56)}...` : note;
                    return (
                      <SelectItem key={entry.checkInId} value={String(entry.checkInId)}>
                        {`${entry.date.replaceAll("-", "/")}　${shortenedNote}`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          )}
          {imageData && (
            <Image
              src={imageData.src}
              alt={summary.practiceName}
              width={imageData.width}
              height={imageData.height}
              unoptimized
              className={`mx-auto h-auto rounded-[22px] ${cardTemplate === "landscape" ? "w-full max-w-[640px]" : "w-[220px] sm:w-[240px]"}`}
            />
          )}
        </div>
      )}
      <div className="pointer-events-none absolute left-[-10000px] top-0" aria-hidden="true">
        <div ref={summaryCardRef}>
          <PracticeSummaryCard
            summary={summary}
            featuredNote={selectedNote?.note ?? ""}
            template={cardTemplate}
            showReflection={showReflection}
            featuredTags={cardContentMode === "tags" ? tags : []}
          />
        </div>
      </div>
    </section>
  );
}

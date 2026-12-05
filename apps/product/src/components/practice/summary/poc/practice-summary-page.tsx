"use client";

import type { PracticeCheckIn } from "@daodao/api";
import { ArrowLeftOutlineSvg, ArrowRightOutlineSvg } from "@daodao/assets";
// VerifiedSvg 不在 barrel 匯出，改用 path import
import VerifiedSvg from "@daodao/assets/images/landing-page/verified.svg";
import { useLocale, useTranslations } from "@daodao/i18n";
import { useRouter } from "@daodao/i18n/navigation";
import { dataUrlToFile, getStorage, StorageEnum } from "@daodao/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@daodao/ui/components/avatar";
import { Button } from "@daodao/ui/components/button";
import { ConfettiAnimation } from "@daodao/ui/components/confetti-animation";
import { Image } from "@daodao/ui/components/image";
import { toast } from "@daodao/ui/components/sonner";
import {
  Copy,
  Download,
  Eye,
  ImagePlus,
  LoaderCircle,
  Lock,
  RotateCcw,
  Share2,
  Unlock,
  X,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackgroundAnimation } from "@/components/layout";
import { WithLayoutFrame } from "@/components/layout/with-layout-frame";
import { usePracticeSummaryImage } from "../hooks";
import { PracticeSummaryCalendar } from "./practice-summary-calendar";
import { PracticeSummaryCard } from "./practice-summary-card";
import { PracticeSummaryPhotos } from "./practice-summary-photos";
import { PracticeSummaryReflectionForm } from "./practice-summary-reflection-form";
import {
  type PracticeSummaryReflectionEntry,
  PracticeSummaryReflections,
} from "./practice-summary-reflections";
import { PracticeSummaryStats } from "./practice-summary-stats";
import type { PracticeSummaryPocData } from "./types";

interface PracticeSummaryPocPageProps {
  summary: PracticeSummaryPocData;
  checkIns: PracticeCheckIn[];
  isPreview?: boolean;
  isCelebrationDemo?: boolean;
}

interface PracticeSummaryShareSettings {
  hiddenPhotoCheckInIds: number[];
  hiddenReflectionIds: string[];
}

function PracticeSummaryCelebration() {
  const [hasCompleted, setHasCompleted] = useState(false);

  if (hasCompleted) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-6 z-10 grid h-40 translate-y-1/2 place-items-center motion-reduce:hidden sm:bottom-8 sm:h-52 sm:translate-y-3/4"
    >
      <ConfettiAnimation
        className="absolute -inset-y-24"
        playbackRate={3}
        onComplete={() => setHasCompleted(true)}
      />
      <motion.div
        className="relative z-10"
        initial={{ opacity: 0, scale: 0.78, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 330, damping: 23, opacity: { duration: 0.18 } }}
      >
        <VerifiedSvg className="h-28 w-40 sm:h-40 sm:w-56" />
      </motion.div>
    </div>
  );
}

export function PracticeSummaryPocPage({
  summary,
  checkIns,
  isPreview = false,
  isCelebrationDemo = false,
}: PracticeSummaryPocPageProps) {
  const t = useTranslations("practice.summary_poc");
  const commonT = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const [isPublic, setIsPublic] = useState(false);
  const [featuredNote, setFeaturedNote] = useState(summary.topNotes[0] ?? "");
  const [selectedReflectionId, setSelectedReflectionId] = useState<string | null>(null);
  const [cardContentMode, setCardContentMode] = useState<"reflection" | "tags">("reflection");
  const [shareContentSettingsOpen, setShareContentSettingsOpen] = useState(false);
  const [hiddenPhotoCheckInIds, setHiddenPhotoCheckInIds] = useState<Set<number>>(() => new Set());
  const [hiddenReflectionIds, setHiddenReflectionIds] = useState<Set<string>>(() => new Set());
  const [hasLoadedShareSettings, setHasLoadedShareSettings] = useState(false);
  const [cardTemplate, setCardTemplate] = useState<"full" | "landscape">("full");
  const [isCardCustomizationOpen, setIsCardCustomizationOpen] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationReplayCount, setCelebrationReplayCount] = useState(0);
  const processedCelebrationPracticeRef = useRef<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { practiceId } = summary;

  useEffect(() => {
    if (isPreview || isCelebrationDemo) {
      setShowCelebration(!isPreview);
      return;
    }

    if (processedCelebrationPracticeRef.current === practiceId) return;
    processedCelebrationPracticeRef.current = practiceId;

    const visitsStorage = getStorage<Record<string, true>>(StorageEnum.PracticeSummaryPocVisited);
    const visits = visitsStorage.get() ?? {};
    if (visits[practiceId] === true) {
      setShowCelebration(false);
      return;
    }

    const previousVisits = getStorage<Record<string, true>>(
      StorageEnum.PracticeSummaryPocCelebrationSeen
    ).get();
    visitsStorage.set({ ...visits, [practiceId]: true });
    setShowCelebration(
      previousVisits?.[practiceId] !== true && visitsStorage.get()?.[practiceId] === true
    );
  }, [isCelebrationDemo, isPreview, practiceId]);

  const shareCardTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const checkIn of checkIns) {
      for (const rawTag of checkIn.tags ?? []) {
        const tag = rawTag.trim();
        if (tag) counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts, ([tag, count]) => ({ tag, count })).sort(
      (first, second) => second.count - first.count || first.tag.localeCompare(second.tag)
    );
  }, [checkIns]);
  const featuredTags = shareCardTags;
  useEffect(() => {
    const settings = getStorage<PracticeSummaryShareSettings>(
      StorageEnum.PracticeSummaryPocShare
    ).get();
    if (settings) {
      setHiddenPhotoCheckInIds(new Set(settings.hiddenPhotoCheckInIds));
      setHiddenReflectionIds(new Set(settings.hiddenReflectionIds));
    }
    setHasLoadedShareSettings(true);
  }, []);

  useEffect(() => {
    if (!hasLoadedShareSettings) return;

    getStorage<PracticeSummaryShareSettings>(StorageEnum.PracticeSummaryPocShare).set({
      hiddenPhotoCheckInIds: [...hiddenPhotoCheckInIds],
      hiddenReflectionIds: [...hiddenReflectionIds],
    });
  }, [hasLoadedShareSettings, hiddenPhotoCheckInIds, hiddenReflectionIds]);

  const reflectionEntries: PracticeSummaryReflectionEntry[] = checkIns
    .filter((checkIn) => !!checkIn.note?.trim())
    .sort((first, second) => first.checkinDate.localeCompare(second.checkinDate))
    .map((checkIn) => ({
      id: `checkin-${checkIn.id}`,
      checkInId: checkIn.id,
      date: checkIn.checkinDate,
      note: checkIn.note ?? "",
    }));
  const visibleReflectionEntries = reflectionEntries.filter(
    (entry) => !hiddenReflectionIds.has(entry.id)
  );
  const availableReflectionEntries: PracticeSummaryReflectionEntry[] =
    reflectionEntries.length > 0
      ? visibleReflectionEntries
      : summary.topNotes.map((note, index) => ({ id: `summary-${index}`, note }));
  const displayedReflectionEntries = isPreview
    ? availableReflectionEntries
    : reflectionEntries.length > 0
      ? reflectionEntries
      : summary.topNotes.map((note, index) => ({ id: `summary-${index}`, note }));
  const selectedReflection =
    selectedReflectionId === ""
      ? null
      : (availableReflectionEntries.find((entry) => entry.id === selectedReflectionId) ??
        availableReflectionEntries.find((entry) => entry.note === featuredNote) ??
        availableReflectionEntries[0] ??
        null);
  const photoCheckIns = checkIns.filter(
    (checkIn): checkIn is PracticeCheckIn & { imageUrls: [string, ...string[]] } =>
      Boolean(checkIn.imageUrls[0])
  );
  const visiblePhotoCheckIns = photoCheckIns.filter(
    (checkIn) => !hiddenPhotoCheckInIds.has(checkIn.id)
  );
  const hiddenCheckInIds = useMemo(
    () =>
      new Set(
        [...hiddenReflectionIds]
          .map((id) => Number(id.replace("checkin-", "")))
          .filter(Number.isFinite)
      ),
    [hiddenReflectionIds]
  );

  const toggleHiddenId = <T,>(current: Set<T>, setCurrent: (value: Set<T>) => void, id: T) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCurrent(next);
  };

  const setAllItemsHidden = <T,>(
    items: T[],
    setCurrent: (value: Set<T>) => void,
    hidden: boolean
  ) => setCurrent(hidden ? new Set(items) : new Set());

  // 使用摘要圖片生成 hook
  const { summaryCardRef, isGenerating, generateImage, imageData, downloadImage } =
    usePracticeSummaryImage({
      practiceName: summary.practiceName,
      minScale: 4,
      retainImageOnError: true,
    });

  // biome-ignore lint/correctness/useExhaustiveDependencies: Recapture the rendered card after presentation changes.
  useEffect(() => {
    if (!isCardCustomizationOpen) return;

    let isCurrent = true;
    const refreshImage = async () => {
      const generatedImage = await generateImage();
      if (!generatedImage && isCurrent) {
        toast.error(t("summary_image_error_generation_failed"));
      }
    };

    void refreshImage();
    return () => {
      isCurrent = false;
    };
  }, [
    isCardCustomizationOpen,
    featuredNote,
    cardContentMode,
    featuredTags,
    selectedReflection?.id,
    cardTemplate,
    generateImage,
    t,
  ]);

  const handleBackToHome = () => {
    router.push("/");
  };

  const handleBack = () => {
    router.back();
  };

  const handleClosePreview = () => {
    router.push("/current-summary");
  };

  const handleToggleVisibility = () => {
    setIsPublic(!isPublic);
    toast.success(
      t(isPublic ? "summary_page_visibility_private" : "summary_page_visibility_public")
    );
  };

  // 準備分享內容
  const shareText = t("summary_page_share_text", {
    practiceName: summary.practiceName,
    checkInCount: String(summary.checkInCount),
  });
  const previewPath = "/current-summary-preview";

  // 處理下載圖片
  const handleDownloadImage = async () => {
    await downloadImage();
  };

  const handleGenerateImage = () => {
    setIsCardCustomizationOpen(true);
  };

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
        title: t("summary_page_share_og_title", { userName: summary.userName }),
        text: shareText,
        files: [imageFile],
      });
    } catch (error) {
      const isCancelled = error instanceof DOMException && error.name === "AbortError";
      if (!isCancelled) {
        toast.error(t("summary_page_share_failed"));
      }
    }
  };

  const handleCopyShareLink = async () => {
    if (!isPublic) {
      toast.error(t("summary_page_share_publish_first"));
      return;
    }
    try {
      await navigator.clipboard.writeText(
        new URL(`/${locale}${previewPath}`, window.location.origin).href
      );
      toast.success(t("summary_page_link_copied"));
    } catch {
      toast.error(t("summary_page_copy_failed"));
    }
  };

  const handlePreviewDashboard = () => router.push(previewPath);

  if (isPreview && !hasLoadedShareSettings) {
    return <main aria-busy="true" className="min-h-screen" />;
  }

  return (
    <WithLayoutFrame showSidebarForGuests={!isPreview}>
      <div className="relative z-10 min-h-screen w-full overflow-hidden overflow-y-auto bg-white">
        <BackgroundAnimation />

        <main className="relative mx-auto max-w-5xl px-5 pb-24 pt-6 sm:px-8 sm:pt-8">
          <div
            className={`mb-2 flex items-center gap-3 ${isPreview ? "justify-end" : "justify-between"}`}
          >
            {!isPreview && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                animation="none"
                onClick={handleBack}
                aria-label={commonT("back")}
                className="size-10"
              >
                <ArrowLeftOutlineSvg className="size-6" />
              </Button>
            )}
            {isPreview ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClosePreview}
                aria-label={t("summary_page_close_preview")}
                className="h-8 gap-1.5 px-3 text-xs"
              >
                <X className="size-3.5" />
                {t("summary_page_close_preview")}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleToggleVisibility}
                  aria-label={
                    isPublic ? t("summary_page_make_private") : t("summary_page_make_public")
                  }
                  title={isPublic ? t("summary_page_make_private") : t("summary_page_make_public")}
                  className="size-10"
                >
                  {isPublic ? <Unlock className="size-4" /> : <Lock className="size-4" />}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handlePreviewDashboard}
                  aria-label={t("summary_page_preview")}
                  className="size-10"
                >
                  <Eye className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleCopyShareLink}
                  aria-label={t("summary_page_copy_link")}
                  className="size-10"
                >
                  <Copy className="size-4" />
                </Button>
              </div>
            )}
          </div>

          {isPreview && (
            <div className="mb-4 flex items-center justify-start gap-3">
              <Avatar className="size-11 ring-2 ring-white shadow-sm">
                {summary.userPhotoURL && (
                  <AvatarImage src={summary.userPhotoURL} alt={summary.userName} />
                )}
                <AvatarFallback className="bg-[#E8FAF9] text-sm font-semibold text-text-dark">
                  {Array.from(summary.userName.trim())[0] ?? "?"}
                </AvatarFallback>
              </Avatar>
              <span className="text-base font-semibold text-text-dark">{summary.userName}</span>
            </div>
          )}
          {!isPreview && (
            <section className="mb-6 rounded-2xl border border-black/5 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-text-dark">
                    {t("summary_page_share_content_title")}
                  </h2>
                  <p className="mt-1 text-sm text-logo-gray">
                    {t("summary_page_share_content_hint")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-expanded={shareContentSettingsOpen}
                  onClick={() => setShareContentSettingsOpen((open) => !open)}
                >
                  {shareContentSettingsOpen
                    ? t("summary_page_share_content_close")
                    : t("summary_page_share_content_edit")}
                </Button>
              </div>
              {shareContentSettingsOpen && (
                <div className="mt-4 grid gap-4 border-t border-black/5 pt-4 md:grid-cols-2">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-text-dark">
                        {t("summary_photos_title")}
                      </h3>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            setAllItemsHidden(
                              photoCheckIns.map((checkIn) => checkIn.id),
                              setHiddenPhotoCheckInIds,
                              false
                            )
                          }
                        >
                          {t("summary_page_share_show_all")}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            setAllItemsHidden(
                              photoCheckIns.map((checkIn) => checkIn.id),
                              setHiddenPhotoCheckInIds,
                              true
                            )
                          }
                        >
                          {t("summary_page_share_hide_all")}
                        </Button>
                      </div>
                    </div>
                    <div className="max-h-48 space-y-1 overflow-y-auto">
                      {photoCheckIns.map((checkIn) => (
                        <label
                          key={checkIn.id}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-text-dark hover:bg-very-light-blue"
                        >
                          <input
                            type="checkbox"
                            checked={!hiddenPhotoCheckInIds.has(checkIn.id)}
                            onChange={() =>
                              toggleHiddenId(
                                hiddenPhotoCheckInIds,
                                setHiddenPhotoCheckInIds,
                                checkIn.id
                              )
                            }
                            className="size-4 accent-logo-cyan"
                          />
                          <Image
                            src={checkIn.imageUrls[0]}
                            alt=""
                            width={36}
                            height={36}
                            unoptimized
                            className="size-9 rounded-md object-cover"
                          />
                          <span>{checkIn.checkinDate.replaceAll("-", "/")}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-text-dark">
                        {t("summary_reflections_title")}
                      </h3>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            setAllItemsHidden(
                              reflectionEntries.map((entry) => entry.id),
                              setHiddenReflectionIds,
                              false
                            )
                          }
                        >
                          {t("summary_page_share_show_all")}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() =>
                            setAllItemsHidden(
                              reflectionEntries.map((entry) => entry.id),
                              setHiddenReflectionIds,
                              true
                            )
                          }
                        >
                          {t("summary_page_share_hide_all")}
                        </Button>
                      </div>
                    </div>
                    <div className="max-h-48 space-y-1 overflow-y-auto">
                      {reflectionEntries.map((entry) => (
                        <label
                          key={entry.id}
                          className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-text-dark hover:bg-very-light-blue"
                        >
                          <input
                            type="checkbox"
                            checked={!hiddenReflectionIds.has(entry.id)}
                            onChange={() =>
                              toggleHiddenId(hiddenReflectionIds, setHiddenReflectionIds, entry.id)
                            }
                            className="mt-0.5 size-4 shrink-0 accent-logo-cyan"
                          />
                          <span className="min-w-0">
                            {entry.date && (
                              <span className="mr-2 text-xs text-logo-gray">
                                {entry.date.replaceAll("-", "/")}
                              </span>
                            )}
                            <span className="line-clamp-2 break-words">{entry.note}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
          <section className="relative mx-auto max-w-xl py-6 text-center">
            {!isPreview && isCelebrationDemo && !prefersReducedMotion && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCelebrationReplayCount((count) => count + 1)}
                className="relative z-10 mb-4 gap-1.5"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                {t("summary_page_replay_celebration")}
              </Button>
            )}
            <div>
              <h1 className="mb-2 text-xl font-bold text-text-dark sm:text-2xl">
                {summary.practiceName}
              </h1>
              {(summary.cohortName || summary.organizationName) && (
                <p className="mb-2 text-sm text-logo-gray">
                  {[summary.cohortName, summary.organizationName].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>

            {/* 其餘慶祝內容：每個實踐僅首次開啟總結時顯示 */}
            {!isPreview && showCelebration && (
              <>
                <div>
                  <p className="mb-4 text-text-dark">{t("summary_page_subtitle")}</p>
                </div>

                {!prefersReducedMotion && (
                  <PracticeSummaryCelebration key={`${practiceId}:${celebrationReplayCount}`} />
                )}

                {/* 鼓勵文字 */}
                <div>
                  <p className="font-inter text-center text-sm font-normal leading-loose text-text-dark">
                    {summary.encouragementText}
                  </p>
                  <p className="font-inter mt-1 text-center text-sm font-normal leading-loose text-text-dark">
                    {t("summary_page_journey")}
                  </p>
                </div>
              </>
            )}
          </section>

          {/* 統計區塊 */}
          <div className="mb-6">
            <PracticeSummaryStats summary={summary} checkIns={checkIns} />
          </div>

          {summary.practiceDescription?.trim() && (
            <section className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-black/5 bg-white p-6 sm:p-8 lg:grid-cols-[minmax(14rem,0.8fr)_minmax(0,2fr)] lg:items-center lg:gap-8">
              <h2 className="mb-0 text-lg font-bold text-text-dark">
                {t("summary_intentions_goal")}
              </h2>
              <p className="rounded-xl bg-very-light-blue p-4 text-sm leading-relaxed text-text-dark whitespace-pre-wrap break-words">
                {summary.practiceDescription}
              </p>
            </section>
          )}

          {/* 日曆足跡 */}
          {summary.startDate && summary.endDate && (
            <div className="mb-6">
              <PracticeSummaryCalendar
                startDate={summary.startDate}
                endDate={summary.endDate}
                checkIns={checkIns}
                hiddenCheckInIds={isPreview ? hiddenCheckInIds : undefined}
              />
            </div>
          )}

          {/* 照片足跡（僅在有打卡照片時顯示） */}
          <div className="mb-6">
            <PracticeSummaryPhotos
              checkIns={isPreview ? visiblePhotoCheckIns : photoCheckIns}
              showEmpty={!isPreview}
            />
          </div>

          {/* 印象深刻的瞬間 */}
          <div className="mb-6">
            <PracticeSummaryReflections
              entries={displayedReflectionEntries}
              showEmpty={!isPreview}
            />
          </div>

          {!isPreview && <PracticeSummaryReflectionForm />}

          {/* 分享區塊 */}
          {!isPreview && (
            <section className="rounded-[28px] bg-very-light-blue p-6 sm:p-10">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  <h2 className="text-xl font-bold text-text-dark">{t("summary_share_title")}</h2>
                  <Button
                    type="button"
                    variant="ctaOrange"
                    className="h-9 whitespace-nowrap px-3 text-sm shadow-sm"
                    disabled={isGenerating}
                    onClick={handleGenerateImage}
                    aria-label={
                      isGenerating ? t("summary_page_generating") : t("summary_page_generate_image")
                    }
                  >
                    {isGenerating ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <ImagePlus className="size-4" />
                    )}
                    {isGenerating ? t("summary_page_generating") : t("summary_page_generate_image")}
                  </Button>
                </div>
                {isCardCustomizationOpen && imageData && (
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
                      onClick={handleDownloadImage}
                      disabled={isGenerating}
                      aria-label={t("summary_page_download")}
                      title={t("summary_page_download")}
                    >
                      <Download className="size-4" />
                    </Button>
                  </div>
                )}
              </div>

              <div className="mt-4 flex w-full flex-col items-center gap-3">
                {isCardCustomizationOpen && (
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
                )}
                {isCardCustomizationOpen && (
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
                      disabled={availableReflectionEntries.length === 0}
                    >
                      {t("summary_card_content_reflection")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={cardContentMode === "tags" ? "default" : "outline"}
                      aria-pressed={cardContentMode === "tags"}
                      onClick={() => setCardContentMode("tags")}
                      disabled={shareCardTags.length === 0}
                    >
                      {t("summary_card_content_tags")}
                    </Button>
                  </fieldset>
                )}
                {isCardCustomizationOpen &&
                  cardContentMode === "reflection" &&
                  availableReflectionEntries.length > 0 && (
                    <div className="w-full max-w-xl space-y-1">
                      <label
                        htmlFor="summary-reflection-picker"
                        className="text-xs font-semibold text-text-dark"
                      >
                        {t("summary_reflections_picker_label")}
                      </label>
                      <select
                        id="summary-reflection-picker"
                        value={selectedReflection?.id ?? ""}
                        onChange={(event) => {
                          if (!event.target.value) {
                            setFeaturedNote("");
                            setSelectedReflectionId("");
                            return;
                          }
                          const entry = availableReflectionEntries.find(
                            (candidate) => candidate.id === event.target.value
                          );
                          if (!entry) return;
                          setFeaturedNote(entry.note);
                          setSelectedReflectionId(entry.id);
                        }}
                        className="h-9 w-full min-w-0 rounded-lg border border-black/10 bg-white px-3 text-sm text-text-dark outline-none transition-colors focus:border-logo-cyan focus:ring-2 focus:ring-logo-cyan/20"
                      >
                        <option value="">{t("summary_reflections_picker_none")}</option>
                        {availableReflectionEntries.map((entry) => {
                          const date = entry.date?.replaceAll("-", "/");
                          const note = entry.note.replace(/\s+/g, " ").trim();
                          const shortenedNote = note.length > 56 ? `${note.slice(0, 56)}...` : note;
                          return (
                            <option key={entry.id} value={entry.id}>
                              {[date, shortenedNote].filter(Boolean).join("　")}
                            </option>
                          );
                        })}
                      </select>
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
              <div
                className="pointer-events-none absolute left-[-10000px] top-0"
                aria-hidden="true"
              >
                <div ref={summaryCardRef}>
                  <PracticeSummaryCard
                    summary={summary}
                    featuredNote={selectedReflection?.note ?? featuredNote}
                    template={cardTemplate}
                    showReflection={cardContentMode === "reflection" && Boolean(selectedReflection)}
                    featuredTags={cardContentMode === "tags" ? featuredTags : []}
                  />
                </div>
              </div>
            </section>
          )}

          {/* 回到主頁 */}
          <div className="pt-6 text-center">
            <Button onClick={handleBackToHome} variant="ghost" animation="none">
              {t("summary_page_back_home")}
              <ArrowRightOutlineSvg className="size-4.5" />
            </Button>
          </div>
        </main>
      </div>
    </WithLayoutFrame>
  );
}

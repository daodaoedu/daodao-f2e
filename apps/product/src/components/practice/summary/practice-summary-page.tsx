"use client";

import {
  isApiError,
  type PracticeSummaryPageData,
  type PracticeSummarySettingsPatch,
  updatePracticeNextIntent,
  updatePracticeReflection,
  updatePracticeSummarySettings,
} from "@daodao/api";
import { ArrowLeftOutlineSvg, ArrowRightOutlineSvg, DefaultAvatarSvg } from "@daodao/assets";
// VerifiedSvg 不在 barrel 匯出，改用 path import
import VerifiedSvg from "@daodao/assets/images/landing-page/verified.svg";
import { useLocale, useTranslations } from "@daodao/i18n";
import { useRouter } from "@daodao/i18n/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@daodao/ui/components/avatar";
import { Button } from "@daodao/ui/components/button";
import { ConfettiAnimation } from "@daodao/ui/components/confetti-animation";
import { toast } from "@daodao/ui/components/sonner";
import { Copy, Eye, Lock, Unlock, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import type { KeyedMutator } from "swr";
import { BackgroundAnimation } from "@/components/layout";
import { WithLayoutFrame } from "@/components/layout/with-layout-frame";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
import {
  buildPreviewSummaryData,
  getNoteEntries,
  toPracticeSummaryView,
} from "@/utils/practice-summary";
import { createSummarySettingsQueue } from "@/utils/practice-summary-settings-queue";
import { PracticeSummaryCalendar } from "./practice-summary-calendar";
import { PracticeSummaryPhotos } from "./practice-summary-photos";
import { PracticeSummaryReflectionForm } from "./practice-summary-reflection-form";
import { PracticeSummaryReflections } from "./practice-summary-reflections";
import { PracticeSummaryShareImage } from "./practice-summary-share-image";
import { PracticeSummaryShareSettings } from "./practice-summary-share-settings";
import { PracticeSummaryStats } from "./practice-summary-stats";

/** owner：本人版；preview：本人開的訪客預覽；visitor：他人看公開總結 */
export type PracticeSummaryPageMode = "owner" | "preview" | "visitor";

interface PracticeSummaryPageProps {
  /** owner 模式為本人完整資料；preview／visitor 為已排除隱藏內容與私人欄位的訪客資料 */
  data: PracticeSummaryPageData;
  mode: PracticeSummaryPageMode;
  /** 本人版更新快取（分享設定、回顧答案） */
  mutate?: KeyedMutator<PracticeSummaryPageData>;
  /** 從結束信進入：載入後捲到實踐回顧 */
  focusReflection?: boolean;
  /** 本人首次開啟：播放慶祝動畫 */
  showCelebration?: boolean;
  onOpenPreview?: () => void;
  onClosePreview?: () => void;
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

/**
 * 實踐結束後總結頁（本人版／訪客預覽／訪客公開頁共用版面）
 */
export function PracticeSummaryPage({
  data,
  mode,
  mutate,
  focusReflection = false,
  showCelebration = false,
  onOpenPreview,
  onClosePreview,
}: PracticeSummaryPageProps) {
  const t = useTranslations("practice.summary_view");
  const commonT = useTranslations("common");
  const locale = useLocale();
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { errorMessage } = useServerErrorMessage();
  const isOwner = mode === "owner";
  const isPreview = mode === "preview";
  const owner = isOwner ? data.owner : undefined;
  const practiceId = data.practice.id;
  const summary = useMemo(() => toPracticeSummaryView(data), [data]);
  const checkIns = data.checkins;
  const noteEntries = useMemo(() => getNoteEntries(checkIns), [checkIns]);
  const photoCheckIns = useMemo(
    () => checkIns.filter((checkIn) => checkIn.imageUrls.length > 0),
    [checkIns]
  );
  // 分享圖只能選訪客也看得到的打卡文字（排除隱藏，私人回顧本來就不在打卡裡）
  const shareableNotes = useMemo(
    () => (isOwner ? getNoteEntries(buildPreviewSummaryData(data, false).checkins) : []),
    [data, isOwner]
  );
  const [isUpdatingVisibility, setIsUpdatingVisibility] = useState(false);
  const settingsQueueRef = useRef<{
    practiceId: string;
    queue: ReturnType<typeof createSummarySettingsQueue>;
  } | null>(null);

  const showServerError = (error: unknown, fallback: string, retry?: () => void) => {
    console.error("Practice summary request failed:", error);
    toast.error(
      errorMessage(error, fallback, { status: isApiError(error) ? error.status : undefined }),
      retry ? { action: { label: t("summary_page_retry"), onClick: retry } } : undefined
    );
  };

  /** 把設定變更就地套到快取（不重新請求） */
  const applyOwnerPatch = (patch: Partial<NonNullable<PracticeSummaryPageData["owner"]>>) =>
    mutate?.(
      (current) =>
        current?.owner ? { ...current, owner: { ...current.owner, ...patch } } : current,
      { revalidate: false }
    );

  const getSettingsQueue = () => {
    if (!owner) return null;
    if (!settingsQueueRef.current || settingsQueueRef.current.practiceId !== practiceId) {
      settingsQueueRef.current = {
        practiceId,
        queue: createSummarySettingsQueue({
          initial: {
            summaryPublic: owner.summaryPublic,
            hiddenPhotoCheckinIds: owner.hiddenPhotoCheckinIds,
            hiddenNoteCheckinIds: owner.hiddenNoteCheckinIds,
          },
          save: (patch) => updatePracticeSummarySettings(practiceId, patch),
          onChange: (settings) => {
            void applyOwnerPatch(settings);
          },
        }),
      };
    }
    return settingsQueueRef.current.queue;
  };

  /** 分享設定：保留後續的樂觀選擇，失敗只撤回該次變更並可重試 */
  const updateSettings = (patch: PracticeSummarySettingsPatch) => {
    void getSettingsQueue()
      ?.enqueue(patch)
      .catch((error) => {
        showServerError(error, t("summary_page_settings_failed"), () => updateSettings(patch));
      });
  };

  const handleToggleVisibility = async () => {
    if (!owner || isUpdatingVisibility) return;
    const nextPublic = !owner.summaryPublic;
    setIsUpdatingVisibility(true);
    try {
      const queue = getSettingsQueue();
      if (!queue) return;
      const saved = await queue.enqueue({ summaryPublic: nextPublic }, { optimistic: false });
      toast.success(
        t(
          saved.summaryPublic ? "summary_page_visibility_public" : "summary_page_visibility_private"
        )
      );
    } catch (error) {
      showServerError(error, t("summary_page_visibility_failed"), () => {
        void handleToggleVisibility();
      });
    } finally {
      setIsUpdatingVisibility(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!owner?.summaryPublic) {
      toast.error(t("summary_page_share_publish_first"));
      return;
    }
    try {
      await navigator.clipboard.writeText(
        new URL(`/${locale}/practices/${practiceId}/summary`, window.location.origin).href
      );
      toast.success(t("summary_page_link_copied"));
    } catch (error) {
      console.error("Failed to copy summary link:", error);
      toast.error(t("summary_page_copy_failed"), {
        action: {
          label: t("summary_page_retry"),
          onClick: () => {
            void handleCopyShareLink();
          },
        },
      });
    }
  };

  const saveReflection = async (value: string) => {
    const saved = await updatePracticeReflection(practiceId, value);
    void applyOwnerPatch({ reflection: saved });
    return saved;
  };

  const saveNextIntent = async (value: string) => {
    const saved = await updatePracticeNextIntent(practiceId, value);
    void applyOwnerPatch({ nextIntent: saved });
    return saved;
  };

  // 訪客版（含預覽）全部隱藏時收起空區塊；本人版保留空狀態
  const showVisitorLayout = !isOwner;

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
                onClick={() => router.back()}
                aria-label={commonT("back")}
                className="size-10"
              >
                <ArrowLeftOutlineSvg className="size-6" />
              </Button>
            )}
            {isPreview && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClosePreview}
                className="h-8 gap-1.5 px-3 text-xs"
              >
                <X className="size-3.5" aria-hidden="true" />
                {t("summary_page_close_preview")}
              </Button>
            )}
            {owner && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-logo-gray" aria-live="polite">
                  {t(
                    owner.summaryPublic
                      ? "summary_page_visibility_status_public"
                      : "summary_page_visibility_status_private"
                  )}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleToggleVisibility}
                  disabled={isUpdatingVisibility}
                  aria-label={
                    owner.summaryPublic
                      ? t("summary_page_make_private")
                      : t("summary_page_make_public")
                  }
                  title={
                    owner.summaryPublic
                      ? t("summary_page_make_private")
                      : t("summary_page_make_public")
                  }
                  className="size-10"
                >
                  {owner.summaryPublic ? (
                    <Unlock className="size-4" />
                  ) : (
                    <Lock className="size-4" />
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={onOpenPreview}
                  aria-label={t("summary_page_preview")}
                  title={t("summary_page_preview")}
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
                  title={t("summary_page_copy_link")}
                  className="size-10"
                >
                  <Copy className="size-4" />
                </Button>
              </div>
            )}
          </div>

          {showVisitorLayout && (
            <div className="mb-4 flex items-center justify-start gap-3">
              <Avatar className="size-11 shadow-sm ring-2 ring-white">
                {summary.ownerAvatar && (
                  <AvatarImage src={summary.ownerAvatar} alt={summary.ownerName} />
                )}
                <AvatarFallback className="bg-transparent">
                  <DefaultAvatarSvg className="size-full" />
                </AvatarFallback>
              </Avatar>
              <span className="text-base font-semibold text-text-dark">{summary.ownerName}</span>
            </div>
          )}
          {owner && (
            <PracticeSummaryShareSettings
              photoCheckIns={photoCheckIns}
              noteEntries={noteEntries}
              hiddenPhotoCheckinIds={owner.hiddenPhotoCheckinIds}
              hiddenNoteCheckinIds={owner.hiddenNoteCheckinIds}
              onChange={updateSettings}
            />
          )}
          <section className="relative mx-auto max-w-xl py-6 text-center">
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

            {/* 鼓勵文字固定顯示；慶祝動畫只在本人首次開啟時浮在上方播放一次，不推動版面 */}
            {isOwner && (
              <>
                <p className="mb-4 text-text-dark">{t("summary_page_subtitle")}</p>
                {showCelebration && !prefersReducedMotion && <PracticeSummaryCelebration />}
                <p className="font-inter text-center text-sm font-normal leading-loose text-text-dark">
                  {t("summary_page_journey")}
                </p>
              </>
            )}
          </section>

          <div className="mb-6">
            <PracticeSummaryStats summary={summary} checkIns={checkIns} />
          </div>

          {summary.expectedOutcome && (
            <section className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-black/5 bg-white p-6 sm:p-8 lg:grid-cols-[minmax(14rem,0.8fr)_minmax(0,2fr)] lg:items-center lg:gap-8">
              <h2 className="mb-0 text-lg font-bold text-text-dark">
                {t("summary_intentions_goal")}
              </h2>
              <p className="whitespace-pre-wrap break-words rounded-xl bg-very-light-blue p-4 text-sm leading-relaxed text-text-dark">
                {summary.expectedOutcome}
              </p>
            </section>
          )}

          {summary.startDate && summary.endDate && (
            <div className="mb-6">
              <PracticeSummaryCalendar
                startDate={summary.startDate}
                endDate={summary.endDate}
                checkIns={checkIns}
              />
            </div>
          )}

          {(isOwner || photoCheckIns.length > 0) && (
            <div className="mb-6">
              <PracticeSummaryPhotos checkIns={photoCheckIns} showEmpty={isOwner} />
            </div>
          )}

          {(isOwner || noteEntries.length > 0) && (
            <div className="mb-6">
              <PracticeSummaryReflections entries={noteEntries} showEmpty={isOwner} />
            </div>
          )}

          {owner && (
            <PracticeSummaryReflectionForm
              reflection={owner.reflection}
              nextIntent={owner.nextIntent}
              onSaveReflection={saveReflection}
              onSaveNextIntent={saveNextIntent}
              focusOnMount={focusReflection}
            />
          )}

          {owner && <PracticeSummaryShareImage summary={summary} shareableNotes={shareableNotes} />}

          {!isPreview && (
            <div className="pt-6 text-center">
              <Button onClick={() => router.push("/")} variant="ghost" animation="none">
                {t("summary_page_back_home")}
                <ArrowRightOutlineSvg className="size-4.5" />
              </Button>
            </div>
          )}
        </main>
      </div>
    </WithLayoutFrame>
  );
}

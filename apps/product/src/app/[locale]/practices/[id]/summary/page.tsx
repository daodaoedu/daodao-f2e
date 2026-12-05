"use client";

import {
  markPracticeSummaryFirstView,
  type PracticeSummarySettingsPatch,
  updatePracticeSummarySettings,
  usePracticeById,
  usePracticeSummaryPage,
} from "@daodao/api";
import { useAuth } from "@daodao/auth";
import { useTranslations } from "@daodao/i18n";
import { useParams, useRouter } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { BackgroundAnimation, PageHeader } from "@/components/layout";
import { PracticeSummaryPage } from "@/components/practice/summary";
import {
  buildPreviewSummaryData,
  buildSummaryLoginPath,
  SUMMARY_PREVIEW_PARAM,
  WRITE_REFLECTION_PARAM,
} from "@/utils/practice-summary";
import { createSummarySettingsQueue } from "@/utils/practice-summary-settings-queue";

/**
 * 頁面狀態 Shell（Loading / Error / 重新導向等共用外框）
 */
function PageShell({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div className="relative z-10 min-h-screen w-full overflow-hidden overflow-y-auto bg-white">
      <PageHeader leftAction="back" leftLabel="" title="" rightActionTo="/" />
      <BackgroundAnimation />
      <main aria-busy={!action} className="mx-auto max-w-[448px] px-5 pb-6 pt-4">
        <div className="text-center text-text-dark">{message}</div>
        {action && <div className="mt-4 flex justify-center">{action}</div>}
      </main>
    </div>
  );
}

/**
 * 實踐結束後總結頁
 * - 本人：完整總結、私人回顧、分享設定；`?preview=1` 為訪客預覽
 * - 他人：總結已公開才看得到（伺服器已移除隱藏內容與私人欄位）
 * - 未登入且總結未公開：導去登入，登入後回到實踐回顧區
 * - 不存在／不可讀：回實踐詳情；本人開啟未結束的實踐：回實踐詳情
 */
export default function PracticeSummaryPageRoute() {
  const t = useTranslations("practice.summary_view");
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const practiceId = params.id as string;
  const isPreviewRequested = searchParams.get(SUMMARY_PREVIEW_PARAM) === "1";
  const shouldFocusReflection = searchParams.get(WRITE_REFLECTION_PARAM) === "1";
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const viewerId = user?.id ?? "anon";
  const needsReflectionLogin = !isAuthLoading && shouldFocusReflection && !isAuthenticated;

  // 等登入狀態確定再請求，避免以未登入身分拿到 404 而誤導去登入
  const { data, errorKind, mutate } = usePracticeSummaryPage(practiceId, {
    enabled: !isAuthLoading && !needsReflectionLogin,
    viewerId,
  });
  const isOwner = data?.viewer === "owner";
  const isPreview = isOwner && isPreviewRequested;

  // 預覽需要知道本人是否分享「最初的目標」（與公開頁一致）
  const {
    data: practiceDetail,
    error: practiceDetailError,
    mutate: retryPracticeDetail,
  } = usePracticeById(isPreview ? practiceId : undefined);
  const isPreviewReady = !isPreview || (!!practiceDetail?.data && !practiceDetailError);
  const previewData = useMemo(
    () =>
      data && isPreview && isPreviewReady
        ? buildPreviewSummaryData(data, practiceDetail?.data?.expectedOutcomeShared === true)
        : null,
    [data, isPreview, isPreviewReady, practiceDetail]
  );

  // Owner content may unmount while preview detail loads. Keep one writer here,
  // scoped to the practice and authenticated viewer, until the route itself leaves.
  const settingsQueueRef = useRef<{
    key: string;
    queue: ReturnType<typeof createSummarySettingsQueue>;
  } | null>(null);
  const updateSettings = (
    patch: PracticeSummarySettingsPatch,
    options?: { optimistic?: boolean }
  ) => {
    if (!data?.owner || isAuthLoading)
      return Promise.reject(new Error("Summary owner unavailable"));
    const key = `${viewerId}:${practiceId}`;
    if (!settingsQueueRef.current || settingsQueueRef.current.key !== key) {
      settingsQueueRef.current = {
        key,
        queue: createSummarySettingsQueue({
          initial: {
            summaryPublic: data.owner.summaryPublic,
            hiddenPhotoCheckinIds: data.owner.hiddenPhotoCheckinIds,
            hiddenNoteCheckinIds: data.owner.hiddenNoteCheckinIds,
          },
          save: (settings) => updatePracticeSummarySettings(practiceId, settings),
          onChange: (settings) => {
            void mutate(
              (current) =>
                current?.owner ? { ...current, owner: { ...current.owner, ...settings } } : current,
              { revalidate: false }
            );
          },
        }),
      };
    }
    return settingsQueueRef.current.queue.enqueue(patch, options);
  };

  useEffect(() => {
    if (needsReflectionLogin) {
      router.replace(buildSummaryLoginPath(window.location.pathname, window.location.search));
    }
  }, [needsReflectionLogin, router]);

  useEffect(() => {
    if (!errorKind || isAuthLoading) return;
    if (errorKind === "notFound" && !isAuthenticated) {
      router.replace(buildSummaryLoginPath(window.location.pathname, window.location.search));
      return;
    }
    if (errorKind === "notFound" || errorKind === "notEnded") {
      router.replace(`/practices/${practiceId}`);
    }
  }, [errorKind, isAuthLoading, isAuthenticated, practiceId, router]);

  // 首次開啟慶祝：只在本人版、資料載入後記錄一次；預覽與訪客不消耗首次
  const [showCelebration, setShowCelebration] = useState(false);
  const firstViewRequestedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!data || data.viewer !== "owner" || isPreviewRequested) return;
    if (data.owner?.hasViewedSummary) return;
    if (firstViewRequestedRef.current === practiceId) return;
    firstViewRequestedRef.current = practiceId;
    markPracticeSummaryFirstView(practiceId)
      .then(({ shouldCelebrate }) => setShowCelebration(shouldCelebrate))
      .catch((error) => console.error("Failed to record summary first view:", error));
  }, [data, isPreviewRequested, practiceId]);

  if (isAuthLoading) return <PageShell message={t("summary_page_loading")} />;
  if (needsReflectionLogin) return <PageShell message={t("summary_page_redirecting")} />;

  if (isPreview && practiceDetailError) {
    return (
      <PageShell
        message={t("summary_page_load_failed")}
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Button type="button" variant="outline" onClick={() => void retryPracticeDetail()}>
              {t("summary_page_retry")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.replace(`/practices/${practiceId}/summary`)}
            >
              {t("summary_page_close_preview")}
            </Button>
          </div>
        }
      />
    );
  }

  if (errorKind === "notFound" || errorKind === "notEnded") {
    return <PageShell message={t("summary_page_redirecting")} />;
  }

  if (errorKind === "other") {
    return (
      <PageShell
        message={t("summary_page_load_failed")}
        action={
          <Button type="button" variant="outline" onClick={() => void mutate()}>
            {t("summary_page_retry")}
          </Button>
        }
      />
    );
  }

  // 資料（含預覽所需設定）載入完成前不渲染任何總結內容，避免閃現隱藏項目
  if (!data || (isPreview && !previewData)) {
    return <PageShell message={t("summary_page_loading")} />;
  }

  if (isPreview && previewData) {
    return (
      <PracticeSummaryPage
        data={previewData}
        mode="preview"
        onClosePreview={() => router.replace(`/practices/${practiceId}/summary`)}
      />
    );
  }

  return (
    <PracticeSummaryPage
      data={data}
      mode={isOwner ? "owner" : "visitor"}
      mutate={mutate}
      onUpdateSettings={updateSettings}
      focusReflection={isOwner && shouldFocusReflection}
      showCelebration={showCelebration}
      onCelebrationComplete={() => setShowCelebration(false)}
      onOpenPreview={() => {
        setShowCelebration(false);
        router.push(`/practices/${practiceId}/summary?${SUMMARY_PREVIEW_PARAM}=1`);
      }}
    />
  );
}

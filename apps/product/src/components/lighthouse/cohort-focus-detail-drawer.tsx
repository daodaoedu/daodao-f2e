"use client";

import {
  type LighthouseMessage,
  type LighthouseParticipantCheckin,
  useLighthouseParticipantCheckinPages,
  useLighthouseParticipantMessages,
} from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Link } from "@daodao/i18n/navigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@daodao/ui/components/animate-ui/components/radix/sheet";
import { Button } from "@daodao/ui/components/button";
import { Checkbox } from "@daodao/ui/components/checkbox";
import { Image } from "@daodao/ui/components/image";
import { cn } from "@daodao/ui/lib/utils";
import { MessageCircle } from "lucide-react";
import { useEffect, useMemo, useReducer } from "react";
import type { ICohortComposeTarget } from "./cohort-message-dialogs";
import {
  checkinSelectionReducer,
  formatDateInTimeZone,
  formatDateOnly,
  groupCommentsByCheckin,
  type ICommentThread,
  INITIAL_CHECKIN_SELECTION,
  resolveSelectedCheckin,
} from "./focus-comment-logic";

export type CohortFocusDetailTarget = {
  userId: number;
  nickname: string | null;
  practiceId: number;
  practiceTitle: string;
  /** 後端決定的預設留言目標（FR-004）；null＝對實踐留言 */
  defaultCheckinId: number | null;
  selectedCommentId?: number;
  summary?: string;
};

interface CohortFocusDetailDrawerProps {
  programId: number;
  cohortId: number;
  timeZone: string;
  target: CohortFocusDetailTarget | null;
  /** 場次已封存：只讀，不能開撰寫視窗 */
  readOnly?: boolean;
  onClose: () => void;
  onCompose: (target: ICohortComposeTarget) => void;
  allowReplies?: boolean;
}

/** FR-006／007／009／014：參與者 × 實踐的完整打卡與留言紀錄、單筆打卡選取 */
export function CohortFocusDetailDrawer({
  programId,
  cohortId,
  timeZone,
  target,
  readOnly = false,
  onClose,
  onCompose,
  allowReplies,
}: CohortFocusDetailDrawerProps) {
  const t = useTranslations("lighthouse");
  const checkins = useLighthouseParticipantCheckinPages(
    programId,
    cohortId,
    target?.userId,
    target?.practiceId
  );
  const messagesQuery = useLighthouseParticipantMessages(
    programId,
    cohortId,
    target?.userId,
    target?.practiceId
  );
  const messages = messagesQuery.data?.data;
  const [selection, dispatch] = useReducer(checkinSelectionReducer, INITIAL_CHECKIN_SELECTION);
  const contextKey = target ? `${target.userId}-${target.practiceId}` : null;

  // 開抽屜／換人／換實踐都回到後端預設目標，不沿用上一人的選取（FR-004、FR-009）
  useEffect(() => {
    if (!target || !contextKey) {
      dispatch({ type: "close" });
      return;
    }
    dispatch({ type: "open", contextKey, defaultCheckinId: target.defaultCheckinId });
  }, [contextKey, target]);

  const loadedCheckinIds = useMemo(
    () => new Set(checkins.items.map((item) => item.id)),
    [checkins.items]
  );
  const checkinsFailed = Boolean(checkins.error || checkins.validationError);
  // 打卡尚未完整載入（首頁未到、還有下一頁或讀取失敗）時，不把找不到的目標判成已失效
  const checkinsIncomplete = !checkins.first || checkins.hasMore || checkinsFailed;
  const groups = useMemo(
    () => groupCommentsByCheckin(messages?.items ?? [], loadedCheckinIds, checkinsIncomplete),
    [messages?.items, loadedCheckinIds, checkinsIncomplete]
  );
  const selectedCheckinId =
    selection.contextKey === contextKey ? selection.selectedCheckinId : null;
  const selected = resolveSelectedCheckin(selectedCheckinId, checkins.items, checkinsIncomplete);

  const name = target?.nickname || t("learner");
  const practice = checkins.first?.practice;
  const latestCheckinId = checkins.items[0]?.id;
  const cohortViewQuery = new URLSearchParams({
    view: "cohort-admin",
    programId: String(programId),
    cohortId: String(cohortId),
  }).toString();
  const messagesFailed = Boolean(messagesQuery.error || messagesQuery.validationError);
  const checkinTotal = checkins.first?.total ?? 0;

  let composeLabel = t("focus_comment_without_checkin");
  if (selected.status === "loaded")
    composeLabel = t("focus_comment_selected_checkin", {
      date: formatDateOnly(selected.checkin.checkinDate),
    });
  else if (selected.status !== "none") composeLabel = t("focus_comment_selected_checkin_generic");

  const renderComment = (item: LighthouseMessage, isReply = false) => {
    const isCoach = item.authorRole === "coach";
    const isSelected = item.commentId !== null && item.commentId === target?.selectedCommentId;
    return (
      <article
        key={item.id}
        className={cn(
          "rounded-xl border p-3",
          isCoach
            ? "border-l-4 border-[#B9E5E1] border-l-[#16B9B3] bg-[#EAF7F5]"
            : "border-[#E4EFEE] bg-white",
          isReply && "ml-4"
        )}
      >
        <p className="font-mono text-[11px] text-[#0D7773]">
          <span className="font-semibold">{item.senderNickname || t("learner")}</span>
          {isCoach && <span className="sr-only">{t("coach_comment_sr")}</span>}
          <span aria-hidden="true"> · </span>
          {item.sentAt ? formatDateInTimeZone(item.sentAt, timeZone) : t("comment_date_unknown")}
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#0D3036]">
          {item.body}
        </p>
        {isSelected && <p className="mt-2 text-xs font-medium">{t("activity_selected_comment")}</p>}
        {allowReplies &&
          !readOnly &&
          target &&
          item.commentId !== null &&
          item.targetAvailable &&
          item.visibility && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-2 min-h-11 text-[#0D7773]"
              onClick={() => {
                if (!item.visibility || item.commentId === null) return;
                onCompose({
                  userId: target.userId,
                  nickname: target.nickname,
                  practiceId: target.practiceId,
                  checkinId: item.checkinId,
                  reply: {
                    commentId: item.commentId,
                    visibility: item.visibility,
                    body: item.body,
                  },
                  onSent: () => void messagesQuery.mutate(),
                });
              }}
            >
              {isReply ? t("activity_reply_to_thread") : t("activity_reply")}
            </Button>
          )}
      </article>
    );
  };
  const renderThread = (thread: ICommentThread<LighthouseMessage>) => (
    <div key={thread.comment.id} className="grid gap-2">
      {renderComment(thread.comment)}
      {thread.replies.map((reply) => renderComment(reply, true))}
    </div>
  );
  const renderCheckin = (checkin: LighthouseParticipantCheckin) => {
    const date = formatDateOnly(checkin.checkinDate);
    const threads = groups.byCheckin.get(checkin.id) ?? [];
    const checkboxId = `focus-checkin-${checkin.id}`;
    return (
      <li key={checkin.id} className="rounded-2xl border border-[#DDEFED] bg-[#F9FDFC] p-4">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={checkboxId} className="font-mono text-xs text-[#0D7773]">
            {date}
          </label>
          <Checkbox
            id={checkboxId}
            checked={selectedCheckinId === checkin.id}
            onCheckedChange={(checked) =>
              dispatch({ type: "toggle", checkinId: checkin.id, checked: checked === true })
            }
            aria-label={t("checkin_select_for_comment", { date })}
            className="size-5 rounded-[5px] border-[#B9DCD8] data-[state=checked]:border-[#0D7773] data-[state=checked]:bg-[#0D7773]"
          />
        </div>
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-[#0D3036]">
          {checkin.note ? checkin.note : t("checkin_without_note")}
        </p>
        {checkin.imageUrls.length > 0 && (
          <div className="mt-3 grid gap-3">
            {checkin.imageUrls.map((imageUrl, index) => (
              <div
                key={imageUrl}
                className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#EAF7F5]"
              >
                <Image
                  src={imageUrl}
                  alt={t("checkin_image_alt", { date, number: index + 1 })}
                  fill
                  sizes="(max-width: 600px) 80vw, 488px"
                  loading="lazy"
                  className="object-contain"
                />
              </div>
            ))}
          </div>
        )}
        {threads.length > 0 && (
          <section
            aria-label={t("checkin_comments_heading")}
            className="mt-3 grid gap-2 border-l-2 border-[#CDEBE8] pl-3"
          >
            <p className="text-[11px] font-medium text-[#5A7B79]">
              {t("checkin_comments_heading")}
            </p>
            {threads.map(renderThread)}
          </section>
        )}
      </li>
    );
  };

  return (
    <Sheet open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex w-[min(560px,94vw)] flex-col overflow-hidden bg-white p-0"
      >
        <SheetHeader className="items-start border-b border-[#DDEFED] px-5 pt-5 text-left">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#0D7773]">
            {t("focus_detail_title")}
          </p>
          <SheetTitle className="text-left text-xl font-semibold text-[#0D3036]">{name}</SheetTitle>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <SheetDescription className="text-xs text-[#5A7B79]">
              {practice?.title ?? target?.practiceTitle}
            </SheetDescription>
            {practice?.externalId && latestCheckinId && (
              <Link
                href={`/practices/${practice.externalId}/check-ins/${latestCheckinId}?${cohortViewQuery}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-8 items-center text-xs font-semibold text-[#0D7773] underline underline-offset-4 hover:text-[#0D5B59]"
              >
                {t("checkin_open_for_comment")}
              </Link>
            )}
          </div>
          {target?.summary && <p className="text-sm text-[#456B68]">{target.summary}</p>}
        </SheetHeader>

        <section
          aria-label={t("focus_detail_title")}
          className="min-h-0 flex-1 overflow-y-auto px-5 pt-4"
        >
          {/* 留言紀錄與打卡紀錄是兩個請求，狀態各自呈現（FR-014） */}
          {messagesQuery.isLoading && !messages && (
            <p className="mb-3 text-sm text-[#78928F]">{t("comments_loading")}</p>
          )}
          {messagesFailed && (
            <LoadError
              message={t("comments_load_failed")}
              retryLabel={t("retry")}
              onRetry={() => void messagesQuery.mutate()}
            />
          )}

          {groups.practice.length > 0 && (
            <section aria-labelledby="focus-practice-comments" className="mb-4 grid gap-2">
              <h3 id="focus-practice-comments" className="text-xs font-semibold text-[#456B68]">
                {t("practice_comments_heading")}
              </h3>
              {groups.practice.map(renderThread)}
            </section>
          )}

          {checkins.isLoading && !checkins.items.length && (
            <p className="mb-3 text-sm text-[#78928F]">{t("loading")}</p>
          )}
          {!checkins.isLoading && !checkinsFailed && checkins.first && !checkins.items.length && (
            <p className="mb-3 rounded-2xl border border-dashed border-[#B9DCD8] px-4 py-6 text-center text-sm text-[#5A7B79]">
              {t("checkin_records_empty")}
            </p>
          )}
          <ul className="grid gap-3">{checkins.items.map(renderCheckin)}</ul>
          {checkinsFailed && (
            <LoadError
              message={t("checkin_records_load_failed")}
              retryLabel={t("retry")}
              onRetry={() => void checkins.mutate()}
            />
          )}
          {checkins.hasMore && !checkinsFailed && (
            <div className="mt-3 flex flex-col items-center gap-1">
              <p className="text-xs text-[#78928F]" aria-live="polite">
                {t("checkin_records_partial", {
                  loaded: checkins.items.length,
                  total: checkinTotal,
                })}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full border-[#CDEBE8]"
                disabled={checkins.isLoadingMore}
                onClick={() => void checkins.loadMore()}
              >
                {checkins.isLoadingMore ? t("loading") : t("checkin_load_more")}
              </Button>
            </div>
          )}

          {!checkins.isLoading && groups.pending.length > 0 && (
            <section aria-labelledby="focus-pending-comments" className="mt-4 grid gap-2">
              <h3 id="focus-pending-comments" className="text-xs font-semibold text-[#456B68]">
                {t("checkin_comments_pending")}
              </h3>
              {groups.pending.map(renderThread)}
            </section>
          )}
          {groups.unavailable.length > 0 && (
            <section aria-labelledby="focus-unavailable-comments" className="mt-4 grid gap-2 pb-2">
              <h3 id="focus-unavailable-comments" className="text-xs font-semibold text-[#456B68]">
                {t("checkin_target_unavailable")}
              </h3>
              {groups.unavailable.map(renderThread)}
            </section>
          )}
          <div className="h-4" />
        </section>

        <div className="mt-auto border-t border-[#DDEFED] p-5">
          {readOnly && (
            <p className="mb-2 text-xs text-[#5E7A7D]">{t("focus_comment_read_only_archived")}</p>
          )}
          {selected.status === "missing" && (
            <div className="mb-2 flex items-center justify-between gap-2">
              <p role="alert" className="text-xs text-[#A33A3A]">
                {t("focus_selected_checkin_missing")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0 rounded-full"
                onClick={() => dispatch({ type: "clear" })}
              >
                {t("focus_clear_selected_checkin")}
              </Button>
            </div>
          )}
          <Button
            type="button"
            className="w-full rounded-full"
            disabled={readOnly || !target || selected.status === "missing"}
            onClick={() => {
              if (readOnly || !target || selected.status === "missing") return;
              onCompose({
                userId: target.userId,
                nickname: target.nickname,
                practiceId: target.practiceId,
                checkinId: selectedCheckinId,
                onSent: () => {
                  void messagesQuery.mutate();
                },
              });
            }}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            {composeLabel}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function LoadError({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-[#F2C9C9] px-4 py-3 text-sm text-[#A33A3A]"
    >
      <span>{message}</span>
      <Button type="button" variant="outline" size="sm" className="rounded-full" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}

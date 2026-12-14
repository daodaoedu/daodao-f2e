"use client";

import { sendLighthouseMessage, useLighthouseCohort } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@daodao/ui/components/animate-ui/components/radix/dialog";
import { Button } from "@daodao/ui/components/button";
import { toast } from "@daodao/ui/components/sonner";
import { Textarea } from "@daodao/ui/components/textarea";
import { cn } from "@daodao/ui/lib/utils";
import { useEffect, useState } from "react";
import {
  canSubmitComment,
  commentTargetKey,
  countCommentLength,
  type ISubmissionState,
  LIGHTHOUSE_COMMENT_MAX_LENGTH,
  openSubmission,
  prepareSubmission,
  rotateSubmission,
} from "./focus-comment-logic";
import {
  useLighthouseOrganization,
  useLighthouseOrganizationGuard,
} from "./lighthouse-organization-context";
import { LIGHTHOUSE_SCOPE } from "./lighthouse-scope";
import { useLighthouseErrorMessage } from "./use-lighthouse-error-message";

export interface ICohortComposeTarget {
  userId: number;
  nickname: string | null;
  practiceId: number;
  /** null＝實踐留言；有值＝指定打卡（由抽屜的 checkbox 決定，撰寫中不會改變） */
  checkinId: number | null;
  /** 留言成功後刷新抽屜的留言紀錄 */
  onSent?: () => void;
  reply?: { commentId: number; visibility: "private" | "public"; body: string };
}

interface ComposeProps {
  programId: number;
  cohortId: number;
  target: ICohortComposeTarget | null;
  onClose: () => void;
  /** 留言成功後刷新焦點角標 */
  onSent: () => void;
}

const HTTP_CONFLICT = 409;
const SEND_TIMEOUT_MS = 25_000;
const createSubmissionId = () => crypto.randomUUID();

/**
 * FR-010／011／014 撰寫視窗：只有內容與「送出留言」；點送出即發送一次。
 * 同一次邏輯提交用同一個 submissionId，失敗重試由後端辨識，不會建立第二則留言。
 */
export function CohortMessageComposeDialog({
  programId,
  cohortId,
  target,
  onClose,
  onSent,
}: ComposeProps) {
  const t = useTranslations("lighthouse");
  const lighthouseErrorMessage = useLighthouseErrorMessage();
  const { organization } = useLighthouseOrganization();
  const cohort = useLighthouseCohort(programId, cohortId);
  const cohortName = cohort.data?.data.displayName;
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [submission, setSubmission] = useState<ISubmissionState | null>(null);
  useLighthouseOrganizationGuard(Boolean(target && body), busy);
  const name = target?.nickname || t("learner");
  const length = countCommentLength(body);
  const tooLong = length > LIGHTHOUSE_COMMENT_MAX_LENGTH;

  // 每次開啟清空上次內容並產生新的 submissionId
  useEffect(() => {
    if (!target) return;
    setBody("");
    setSubmission(openSubmission(createSubmissionId));
  }, [target]);

  async function send() {
    if (!target || !submission || busy || !canSubmitComment(body)) return;
    const prepared = prepareSubmission(
      submission,
      body,
      commentTargetKey(target.practiceId, target.checkinId),
      createSubmissionId
    );
    setSubmission(prepared);
    setBusy(true);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    let response: Awaited<ReturnType<typeof sendLighthouseMessage>>;
    try {
      response = await sendLighthouseMessage(
        programId,
        cohortId,
        target.userId,
        {
          practiceId: target.practiceId,
          ...(target.checkinId !== null ? { checkinId: target.checkinId } : {}),
          ...(target.reply
            ? {
                replyToCommentId: target.reply.commentId,
                replyToVisibility: target.reply.visibility,
              }
            : {}),
          body: body.trim(),
          submissionId: prepared.submissionId,
        },
        { signal: controller.signal }
      );
    } catch (error) {
      // 網路例外／逾時：結果不明，保留文字與目標；再按送出會帶同一個 submissionId，由後端回放既有結果
      console.error("Failed to send lighthouse message:", error);
      setBusy(false);
      toast.error(t("message_send_retryable"));
      return;
    } finally {
      clearTimeout(timeoutId);
    }
    setBusy(false);
    if (response.error) {
      console.error("Failed to send lighthouse message:", response.error);
      // 409：這個 submissionId 已用於不同內容；下一次送出視為新的提交
      if (response.response.status === HTTP_CONFLICT)
        setSubmission(rotateSubmission(createSubmissionId));
      toast.error(lighthouseErrorMessage(response, t("message_send_failed")));
      return;
    }
    toast.success(t(target.reply ? "activity_reply_sent" : "message_sent"));
    setSubmission(rotateSubmission(createSubmissionId));
    target.onSent?.();
    onSent();
    onClose();
  }

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !busy && !open && onClose()}>
      <DialogContent
        className={cn("w-[min(480px,92vw)] rounded-[28px] border-0 bg-white p-6", LIGHTHOUSE_SCOPE)}
      >
        <DialogHeader className="items-start text-left">
          <DialogTitle className="text-left text-xl font-semibold text-[#0D3036]">
            {target?.reply ? t("activity_reply") : t("message_compose_title", { name })}
          </DialogTitle>
          <DialogDescription className="text-left text-sm text-[#5A7B79]">
            {t("operation_destination", {
              organization: organization?.name ?? "",
              cohort: cohortName ?? "",
            })}
          </DialogDescription>
        </DialogHeader>

        {target?.reply && (
          <div id="lighthouse-reply-context" className="min-w-0 text-sm text-[#456B68]">
            <blockquote className="line-clamp-2 break-words">{target.reply.body}</blockquote>
            <p className="font-semibold">
              {t(`activity_reply_visibility_${target.reply.visibility}`)}
            </p>
          </div>
        )}
        <Textarea
          className="mt-3 min-h-[120px]"
          placeholder={t(target?.reply ? "activity_reply_placeholder" : "message_placeholder")}
          aria-label={t(target?.reply ? "activity_reply_placeholder" : "message_placeholder")}
          aria-describedby={
            target?.reply
              ? "lighthouse-message-length lighthouse-reply-context"
              : "lighthouse-message-length"
          }
          aria-invalid={tooLong || undefined}
          disabled={busy}
          value={body}
          onChange={(event) => setBody(event.target.value)}
        />
        <p
          id="lighthouse-message-length"
          className={cn("text-right text-xs", tooLong ? "text-[#A33A3A]" : "text-[#456B68]")}
          aria-live="polite"
        >
          {tooLong
            ? t("message_too_long", { max: LIGHTHOUSE_COMMENT_MAX_LENGTH })
            : t("message_length_counter", { count: length, max: LIGHTHOUSE_COMMENT_MAX_LENGTH })}
        </p>
        <DialogFooter className="mt-2">
          <Button
            type="button"
            className="rounded-full bg-[#0D7773] text-white hover:bg-[#0D5B59]"
            onClick={() => void send()}
            disabled={busy || !canSubmitComment(body) || !submission}
          >
            {busy
              ? t("message_sending")
              : t(target?.reply ? "activity_reply_send" : "message_send")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

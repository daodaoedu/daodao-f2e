"use client";

import { createComment, getComments, useComments } from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { Textarea } from "@daodao/ui/components/textarea";
import { useId, useRef, useState } from "react";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";

const MAX_REPLY_LENGTH = 5000;
const CommentVisibility = { public: "public", private: "private" } as const;
type CommentVisibilityType = (typeof CommentVisibility)[keyof typeof CommentVisibility];

interface IReplyComment {
  id: number;
  parent_id: number | null;
  visibility: CommentVisibilityType;
}

export interface ICommentReference {
  id?: number;
  senderUserId: number | null;
  body: string;
  sentAt: string | null;
}

// Linked Lighthouse messages have their own IDs and can be timestamped slightly later.
const LINKED_COMMENT_TIMESTAMP_TOLERANCE_MS = 1000;

export function isSameComment(reference: ICommentReference, candidate: ICommentReference): boolean {
  if (reference.id !== undefined && candidate.id !== undefined)
    return reference.id === candidate.id;
  return (
    reference.senderUserId !== null &&
    reference.senderUserId === candidate.senderUserId &&
    reference.body.trim() === candidate.body.trim() &&
    reference.sentAt !== null &&
    candidate.sentAt !== null &&
    Math.abs(Date.parse(reference.sentAt) - Date.parse(candidate.sentAt)) <=
      LINKED_COMMENT_TIMESTAMP_TOLERANCE_MS
  );
}

function isReplyComment(value: unknown): value is IReplyComment {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "number" &&
    "parent_id" in value &&
    (value.parent_id === null || typeof value.parent_id === "number") &&
    "visibility" in value &&
    (value.visibility === CommentVisibility.public ||
      value.visibility === CommentVisibility.private)
  );
}

function matchesComment(comment: IReplyComment, reference: ICommentReference): boolean {
  if (reference.id !== undefined) return comment.id === reference.id;
  if (!("userId" in comment) || typeof comment.userId !== "number") return false;
  if (!("content" in comment) || typeof comment.content !== "string") return false;
  if (!("createdAt" in comment) || typeof comment.createdAt !== "string") return false;
  return isSameComment(reference, {
    id: comment.id,
    senderUserId: comment.userId,
    body: comment.content,
    sentAt: comment.createdAt,
  });
}

function resolveReplyTarget(comments: unknown, reference: ICommentReference) {
  if (!Array.isArray(comments)) return null;

  for (const root of comments) {
    if (!isReplyComment(root) || root.parent_id !== null) continue;
    if (matchesComment(root, reference)) {
      return { parentId: root.id, visibility: root.visibility, isReply: false };
    }
    if (!("replies" in root) || !Array.isArray(root.replies)) continue;

    const reply = root.replies
      .filter(isReplyComment)
      .find((child) => child.parent_id === root.id && matchesComment(child, reference));
    if (!reply) continue;
    if (
      root.visibility === CommentVisibility.private &&
      reply.visibility === CommentVisibility.public
    )
      return null;
    return { parentId: root.id, visibility: reply.visibility, isReply: true };
  }

  return null;
}

interface ICohortActivityReplyProps {
  targetType: "checkin" | "practice";
  targetId: string;
  reference: ICommentReference;
  initiallyOpen?: boolean;
  onCancel?: () => void;
  onReplied: () => void;
}

export function CohortActivityReply({
  targetType,
  targetId,
  reference,
  initiallyOpen = false,
  onCancel,
  onReplied,
}: ICohortActivityReplyProps) {
  const t = useTranslations("lighthouse");
  const { errorMessage } = useServerErrorMessage();
  const params = { targetType, targetId };
  const comments = useComments(params);
  const target = resolveReplyTarget(comments.data?.data, reference);
  const fieldId = useId();
  const submitting = useRef(false);
  const [isOpen, setIsOpen] = useState(initiallyOpen);
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const replyLabel = target?.isReply ? t("activity_reply_to_thread") : t("activity_reply");

  async function submitReply() {
    const content = text.trim();
    if (!target || !content || submitting.current) return;
    submitting.current = true;
    setIsSending(true);
    setError(null);

    try {
      const current = await getComments(params);
      if (current.error || !current.data) {
        setError(
          errorMessage(current.error, t("activity_reply_failed"), {
            status: current.response.status,
          })
        );
        return;
      }
      const latestTarget = resolveReplyTarget(current.data.data, reference);
      if (
        latestTarget?.parentId !== target.parentId ||
        latestTarget.visibility !== target.visibility
      ) {
        setError(t("activity_reply_target_changed"));
        void comments.mutate(current.data, { revalidate: false });
        return;
      }

      const result = await createComment({
        ...params,
        parentId: latestTarget.parentId,
        visibility: latestTarget.visibility,
        content,
      });
      if (result.error || !result.data) {
        setError(
          errorMessage(result.error, t("activity_reply_failed"), { status: result.response.status })
        );
        return;
      }
      setText("");
      setIsOpen(false);
      setSent(true);
      onReplied();
    } catch {
      setError(t("activity_reply_failed"));
    } finally {
      submitting.current = false;
      setIsSending(false);
    }
  }

  if (!target && !isOpen) {
    return comments.isLoading ? null : (
      <p className="mt-2 text-xs text-[#456B68]">{t("activity_reply_unavailable")}</p>
    );
  }

  if (!isOpen) {
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="min-h-11 text-[#0D7773]"
          onClick={() => {
            setSent(false);
            setIsOpen(true);
          }}
        >
          {replyLabel}
        </Button>
        {sent && <output className="text-xs text-[#456B68]">{t("activity_reply_sent")}</output>}
      </div>
    );
  }

  return (
    <form
      className="mt-3 space-y-2 border-t border-[#CDEBE8] pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        void submitReply();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={fieldId} className="text-sm font-semibold">
          {replyLabel}
        </label>
        {target && (
          <span className="text-xs text-[#456B68]">
            {t(`activity_reply_visibility_${target.visibility}`)}
          </span>
        )}
      </div>
      <Textarea
        id={fieldId}
        value={text}
        maxLength={MAX_REPLY_LENGTH}
        disabled={isSending}
        onChange={(event) => setText(event.target.value)}
        placeholder={t("activity_reply_placeholder")}
      />
      {error && (
        <p role="alert" className="text-sm text-[#A33A3A]">
          {error}
        </p>
      )}
      {!target && !comments.isLoading && !error && (
        <p className="text-xs text-[#456B68]">{t("activity_reply_unavailable")}</p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          disabled={isSending}
          onClick={() => {
            setText("");
            setError(null);
            setIsOpen(false);
            onCancel?.();
          }}
        >
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={!target || !text.trim() || isSending}>
          {isSending ? t("loading") : t("activity_reply_send")}
        </Button>
      </div>
    </form>
  );
}

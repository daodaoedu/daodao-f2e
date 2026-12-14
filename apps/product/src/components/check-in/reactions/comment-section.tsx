"use client";

import type { ReactionTypeValue } from "@daodao/api";
import { removeReaction, upsertReaction, useReactions } from "@daodao/api";
import { DialogOutlineSvg } from "@daodao/assets";
import { useAuth } from "@daodao/auth";
import type { MentionCandidate } from "@daodao/features-mention";
import { MentionInput, useMentionInput } from "@daodao/features-mention";
import { useTranslations } from "@daodao/i18n";
import { usePathname, useRouter } from "@daodao/i18n/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@daodao/ui/components/avatar";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { toast } from "@daodao/ui/components/sonner";
import { useDialog } from "@daodao/ui/hooks/use-dialog";
import { cn } from "@daodao/ui/lib/utils";
import { MoreHorizontal, Pencil, Send, Trash2 } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { CopyLinkButton } from "@/components/copy-link-button";
import {
  PICKER_REACTIONS,
  REACTION_CONFIG,
  type ReactionTypeType,
} from "@/constants/reaction-type";
import { getCheckInCommentsHref } from "@/utils/check-in-comment-link";
import { tokenizeMentionContent } from "./comment-mentions";
import { extractCommentSegments } from "./comment-url-segments";
import { ReactionPickerButton } from "./reaction-picker-button";

const PREVIEW_COUNT = 5;

// ============================================================================
// Types
// ============================================================================

export interface ICommentAuthor {
  name: string;
  photoURL?: string;
  userId?: string;
  numericUserId?: number;
  customId?: string | null;
}

export interface ICommentReply {
  id: string;
  author: ICommentAuthor;
  content: string;
  reactions?: ReactionTypeType[];
  time: string;
  /** 組織帶領人留言（authorRole=coach）：淡綠背景＋側邊標示（FR-008） */
  isCoach?: boolean;
}

export interface IComment {
  id: string;
  author: ICommentAuthor;
  content: string;
  reactions?: ReactionTypeType[];
  time: string;
  /** 組織帶領人留言（authorRole=coach）：淡綠背景＋側邊標示（FR-008） */
  isCoach?: boolean;
  replies?: ICommentReply[];
}

// ============================================================================
// Avatar color
// ============================================================================

const AVATAR_COLORS = [
  "bg-[#FFD6C8]",
  "bg-[#C8FFE4]",
  "bg-[#C8DCFF]",
  "bg-[#FFC8F0]",
  "bg-[#FEFFC8]",
  "bg-[#C8FFF2]",
  "bg-[#E4C8FF]",
  "bg-[#FFE4C8]",
  "bg-[#C8F0FF]",
];

function getAvatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length] ?? "bg-[#C8FFF2]";
}

function getAuthorIslandHref(author: ICommentAuthor) {
  const identifier = author.customId || author.userId;
  return identifier ? `/users/${identifier}` : null;
}

// ============================================================================
// @mention helpers
// ============================================================================

/** Renders comment content with @mention tokens highlighted/linked and bare URLs as clickable links */
function renderContent(
  content: string,
  participants: MentionCandidate[],
  t: ReturnType<typeof useTranslations<"app_product">>
) {
  const segments = tokenizeMentionContent(content, participants);
  return (
    <>
      {segments.map((segment, i) => {
        if (segment.type === "text") {
          const urlSegments = extractCommentSegments(segment.text);
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: static parsed segments
            <span key={i}>
              {urlSegments.map((urlSeg, j) =>
                urlSeg.type === "url" ? (
                  <a
                    // biome-ignore lint/suspicious/noArrayIndexKey: static parsed segments
                    key={j}
                    href={urlSeg.value}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-logo-cyan underline"
                  >
                    {urlSeg.value}
                  </a>
                ) : (
                  // biome-ignore lint/suspicious/noArrayIndexKey: static parsed segments
                  <span key={j}>{urlSeg.value}</span>
                )
              )}
            </span>
          );
        }

        const className = "text-logo-cyan font-medium hover:underline";
        if (segment.href) {
          return (
            <CustomLink
              // biome-ignore lint/suspicious/noArrayIndexKey: static parsed segments
              key={i}
              href={segment.href}
              className={className}
              aria-label={t("showcase_user_island_aria", { userName: segment.text.slice(1) })}
            >
              {segment.text}
            </CustomLink>
          );
        }

        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: static parsed segments
          <span key={i} className="text-logo-cyan font-medium">
            {segment.text}
          </span>
        );
      })}
    </>
  );
}

// CommentBubble (single comment or reply)
// ============================================================================

interface CommentBubbleProps {
  copyHref?: string;
  comment: IComment | ICommentReply;
  isReply?: boolean;
  onReply?: () => void;
  isOwn?: boolean;
  onEdit?: (id: string, content: string, mentionedUserIds?: number[]) => Promise<unknown> | unknown;
  onDelete?: (id: string) => Promise<unknown> | unknown;
  participants: MentionCandidate[];
  onAuthRequired?: () => boolean;
}

function CommentBubble({
  copyHref,
  comment,
  isReply = false,
  onReply,
  isOwn = false,
  onEdit,
  onDelete,
  participants,
  onAuthRequired,
}: CommentBubbleProps) {
  const t = useTranslations("app_product");
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(comment.content);
  const menuRef = useRef<HTMLDivElement>(null);
  const renderedContent = useMemo(
    () => renderContent(comment.content, participants, t),
    [comment.content, participants, t]
  );
  const {
    handleMentionSelect: handleEditMentionSelect,
    getActiveMentionIds: getActiveEditMentionIds,
    reset: resetEditMentions,
  } = useMentionInput();

  const { data: reactionsData, mutate: mutateReactions } = useReactions({
    targetType: "comment",
    targetId: comment.id,
  });
  const [, startReactionTransition] = useTransition();
  const [pendingReaction, setPendingReaction] = useState<ReactionTypeType | null | undefined>(
    undefined
  );

  const currentUserReaction = (reactionsData?.data?.currentUserReaction ??
    null) as ReactionTypeType | null;
  const effectiveReaction = pendingReaction !== undefined ? pendingReaction : currentUserReaction;
  const commentReactions: ReactionTypeType[] = effectiveReaction ? [effectiveReaction] : [];
  const totalReactionCount = (reactionsData?.data?.reactions ?? []).reduce(
    (sum, r) => sum + r.count,
    0
  );
  const activeReactionTypes = (reactionsData?.data?.reactions ?? [])
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((r) => r.type as ReactionTypeType);
  const displayReactions = effectiveReaction
    ? [effectiveReaction, ...activeReactionTypes.filter((t) => t !== effectiveReaction)].slice(
        0,
        PICKER_REACTIONS.length
      )
    : activeReactionTypes.slice(0, PICKER_REACTIONS.length);

  const handleCommentReactionToggle = useCallback(
    (type: ReactionTypeType) => {
      if (onAuthRequired && !onAuthRequired()) return;
      const isSelected = currentUserReaction === type;
      setPendingReaction(isSelected ? null : type);
      startReactionTransition(async () => {
        if (isSelected) {
          await removeReaction({ targetType: "comment", targetId: comment.id });
        } else {
          await upsertReaction({
            targetType: "comment",
            targetId: comment.id,
            reactionType: type as ReactionTypeValue,
          });
        }
        await mutateReactions();
        setPendingReaction(undefined);
      });
    },
    [onAuthRequired, currentUserReaction, comment.id, mutateReactions]
  );
  const { openWarningDialog } = useDialog();

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const handleSaveEdit = async () => {
    const trimmed = editValue.trim();
    if (!trimmed) return;
    const result = await onEdit?.(comment.id, trimmed, getActiveEditMentionIds(trimmed));
    if (result === false) return; // page-level handler already shows the error toast
    toast.success(t("comments_updated"));
    resetEditMentions();
    setEditing(false);
  };

  const avatarSizeClass = isReply ? "size-8" : "size-10";
  const authorTextClass = "text-sm";
  const timeTextClass = isReply ? "text-[11px]" : "text-xs";
  const authorIslandHref = getAuthorIslandHref(comment.author);
  const avatar = (
    <Avatar className={avatarSizeClass}>
      {comment.author.photoURL && (
        <AvatarImage src={comment.author.photoURL} alt={comment.author.name} />
      )}
      <AvatarFallback
        className={cn("text-sm font-medium text-text-dark", getAvatarColor(comment.author.name))}
      >
        {comment.author.name.slice(0, 1)}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <div
      id={copyHref ? `comment-${comment.id}` : undefined}
      tabIndex={copyHref ? -1 : undefined}
      className={cn(
        "flex gap-[11px] items-start scroll-mt-20 focus:outline-2 focus:outline-offset-2 focus:outline-text-dark",
        isReply && "py-1",
        // FR-008：帶領人留言跨入口一致採淡綠背景＋側邊標示；學員與身分未知維持原樣
        comment.isCoach && "rounded-lg border-l-4 border-[#16B9B3] bg-[#EAF7F5] px-2 py-2"
      )}
      data-author-role={comment.isCoach ? "coach" : undefined}
    >
      {/* Avatar */}
      <div className="shrink-0">
        {authorIslandHref ? (
          <CustomLink
            href={authorIslandHref}
            aria-label={t("showcase_user_island_aria", { userName: comment.author.name })}
            className="block"
          >
            {avatar}
          </CustomLink>
        ) : (
          avatar
        )}
      </div>

      {/* Text content */}
      <div className="flex-1 min-w-0">
        {/* Author + time + own-comment menu */}
        <div className="flex items-center gap-2 mb-0.5">
          {authorIslandHref ? (
            <CustomLink
              href={authorIslandHref}
              className={cn("font-semibold text-[#295E5C] hover:underline", authorTextClass)}
            >
              {comment.author.name}
            </CustomLink>
          ) : (
            <span className={cn("font-semibold text-[#295E5C]", authorTextClass)}>
              {comment.author.name}
            </span>
          )}
          {comment.isCoach && <span className="sr-only">{t("comment_coach_sr")}</span>}
          <span className={cn("text-[#295E5C]/50", timeTextClass)}>{comment.time}</span>
          {copyHref && (
            <CopyLinkButton
              href={copyHref}
              className="ml-auto -my-2.5 text-light-gray bg-transparent hover:bg-transparent [&_svg]:size-4"
            />
          )}
          {isOwn && !editing && (
            <div ref={menuRef} className={cn("relative", !copyHref && "ml-auto")}>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMenuOpen((v) => !v)}
                className={cn(
                  "h-6 w-6 p-0.5 rounded transition-colors",
                  menuOpen ? "text-text-dark bg-[#E4EAE9]" : "text-[#9FB5B8] hover:text-text-dark"
                )}
              >
                <MoreHorizontal className="size-4" />
              </Button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-lg border border-[#E4EAE9] py-1 z-20 min-w-[100px]">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditing(true);
                    }}
                    className="w-full h-auto justify-start gap-2 px-3 py-2 text-xs text-[#295E5C] hover:bg-[#F0F9F8] transition-colors"
                  >
                    <Pencil className="size-3.5" />
                    <span>{t("comments_edit")}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={async () => {
                      setMenuOpen(false);
                      const result = await openWarningDialog({
                        title: t("comments_delete_confirm_title"),
                        message: t("comments_delete_confirm_message"),
                        textAlign: "left",
                        buttons: [
                          {
                            label: t("comments_delete_confirm"),
                            value: "confirm",
                            variant: "outline",
                          },
                          {
                            label: t("comments_delete_cancel"),
                            value: "cancel",
                            variant: "orange",
                          },
                        ],
                      });
                      if (result.value === "confirm") {
                        const deleteResult = await onDelete?.(comment.id);
                        if (deleteResult !== false) {
                          toast.success(t("comments_deleted"));
                        }
                      }
                    }}
                    className="w-full h-auto justify-start gap-2 px-3 py-2 text-xs text-red-500 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                    <span>{t("comments_delete")}</span>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Content or edit mode */}
        {editing ? (
          <div className="flex flex-col gap-2">
            <MentionInput
              value={editValue}
              onChange={setEditValue}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void handleSaveEdit();
                }
              }}
              rows={3}
              autoFocus
              participants={participants}
              onMentionSelect={handleEditMentionSelect}
              className="w-full resize-none rounded-lg border border-logo-cyan bg-white px-3 py-2 text-sm text-[#295E5C] focus:outline-none"
            />
            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setEditing(false);
                  setEditValue(comment.content);
                  resetEditMentions();
                }}
                className="text-xs px-3 py-1 rounded-full border-[#E4EAE9] text-[#9FB5B8] hover:bg-[#F0F9F8] transition-colors"
              >
                {t("comments_delete_cancel")}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  void handleSaveEdit();
                }}
                className="text-xs px-3 py-1 rounded-full bg-logo-cyan text-white hover:bg-logo-cyan/80 transition-colors"
              >
                {t("save")}
              </Button>
            </div>
          </div>
        ) : (
          <p className={cn("text-[#295E5C] leading-5 whitespace-pre-wrap break-words", "text-sm")}>
            {renderedContent}
          </p>
        )}

        {/* Actions: reaction + reply (hidden while editing) */}
        {!editing && (
          <div className="flex items-center gap-3 mt-1.5">
            <ReactionPickerButton
              selectedReactions={commentReactions}
              onToggle={handleCommentReactionToggle}
              variant="comment"
              totalCount={totalReactionCount > 0 ? totalReactionCount : undefined}
              displayReactions={displayReactions.length > 0 ? displayReactions : undefined}
            />
            {!isReply && onReply && (
              <Button
                type="button"
                variant="ghost"
                onClick={onReply}
                className={cn(
                  "h-auto px-0 flex items-center gap-1 text-xs transition-colors",
                  "text-[#9FB5B8] hover:text-logo-cyan"
                )}
              >
                <DialogOutlineSvg className="size-5" />
                {"replies" in comment && comment.replies && comment.replies.length > 0 && (
                  <span>{comment.replies.length}</span>
                )}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// CommentSection
// ============================================================================

interface CommentSectionProps {
  checkInHref?: string;
  focusedCommentId?: string;
  commentsLoading?: boolean;
  comments: IComment[];
  selectedReactions: ReactionTypeType[];
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  onSubmit: (
    content: string,
    reactions: ReactionTypeType[],
    parentId?: string,
    mentionedUserIds?: number[]
  ) => void;
  /** 是否顯示「更多留言」摺疊按鈕 */
  hasMoreComments?: boolean;
  /** Number of comments to show before expanding */
  previewCount?: number;
  /** 當前登入用戶的名稱（顯示用） */
  currentUserName?: string;
  /** 當前登入用戶的 ID，用於判斷是否為自己的留言 */
  currentUserId?: string;
  /** 當前登入用戶的頭像 URL */
  currentUserPhotoURL?: string;
  mentionCandidates?: MentionCandidate[];
  onEditComment?: (
    id: string,
    content: string,
    mentionedUserIds?: number[]
  ) => Promise<unknown> | unknown;
  onDeleteComment?: (id: string) => Promise<unknown> | unknown;
}

export function CommentSection({
  checkInHref,
  focusedCommentId,
  commentsLoading = false,
  comments,
  selectedReactions,
  inputRef: externalRef,
  onSubmit,
  hasMoreComments = false,
  previewCount = PREVIEW_COUNT,
  currentUserName,
  currentUserId,
  currentUserPhotoURL,
  mentionCandidates,
  onEditComment,
  onDeleteComment,
}: CommentSectionProps) {
  const t = useTranslations("app_product");
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const requireAuth = useCallback(() => {
    if (!isAuthenticated) {
      const search = typeof window !== "undefined" ? window.location.search : "";
      const redirectUrl = search ? `${pathname}${search}` : pathname;
      router.push(`/auth/login?redirect=${encodeURIComponent(redirectUrl)}`);
      return false;
    }
    return true;
  }, [isAuthenticated, router, pathname]);
  const [inputValue, setInputValue] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyInputs, setReplyInputs] = useState<Record<string, string>>({});
  const { handleMentionSelect, getActiveMentionIds, reset: resetMentions } = useMentionInput();
  const [replyMentionedIds, setReplyMentionedIds] = useState<Record<string, Map<number, string>>>(
    {}
  );
  const [expanded, setExpanded] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);
  const focusedTargetRef = useRef<string | null>(null);
  const previewComments = hasMoreComments ? comments.slice(0, previewCount) : comments;
  const hiddenComments = hasMoreComments ? comments.slice(previewCount) : [];
  const hiddenCount = hiddenComments.length;
  const targetIsHidden = hiddenComments.some(
    (comment) =>
      comment.id === focusedCommentId ||
      comment.replies?.some((reply) => reply.id === focusedCommentId)
  );
  const targetIsLoaded = comments.some(
    (comment) =>
      comment.id === focusedCommentId ||
      comment.replies?.some((reply) => reply.id === focusedCommentId)
  );
  const targetUnavailable = !!focusedCommentId && !commentsLoading && !targetIsLoaded;
  useEffect(() => {
    if (!focusedCommentId) {
      focusedTargetRef.current = null;
      return;
    }
    if (!targetIsLoaded || focusedTargetRef.current === focusedCommentId) return;
    if (targetIsHidden && !expanded) {
      setExpanded(true);
      return;
    }
    const frame = requestAnimationFrame(() => {
      const target = sectionRef.current?.querySelector<HTMLElement>(
        `[id="comment-${CSS.escape(focusedCommentId)}"]`
      );
      if (!target) return;
      focusedTargetRef.current = focusedCommentId;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusedCommentId, targetIsHidden, targetIsLoaded, expanded]);
  const internalRef = useRef<HTMLTextAreaElement>(null);
  const ref = externalRef ?? internalRef;

  const fallbackParticipants = useMemo<MentionCandidate[]>(() => {
    const seen = new Set<string>();
    const result: MentionCandidate[] = [];
    for (const comment of comments) {
      if (comment.author.userId && !seen.has(comment.author.userId)) {
        seen.add(comment.author.userId);
        result.push({
          userId: comment.author.userId,
          numericUserId: comment.author.numericUserId,
          name: comment.author.name,
          photoURL: comment.author.photoURL,
          customId: comment.author.customId,
        });
      }
      for (const reply of comment.replies ?? []) {
        if (reply.author.userId && !seen.has(reply.author.userId)) {
          seen.add(reply.author.userId);
          result.push({
            userId: reply.author.userId,
            numericUserId: reply.author.numericUserId,
            name: reply.author.name,
            photoURL: reply.author.photoURL,
            customId: reply.author.customId,
          });
        }
      }
    }
    return result.filter((p) => p.numericUserId !== undefined);
  }, [comments]);
  const participants = mentionCandidates?.length ? mentionCandidates : fallbackParticipants;

  // Track the previous set to detect newly added reactions
  const prevSelectedRef = useRef<ReactionTypeType[]>([]);

  // When reactions are added: append their placeholder text and scroll to input
  // biome-ignore lint/correctness/useExhaustiveDependencies: ref.current is intentionally excluded — it's stable and doesn't trigger re-renders
  useEffect(() => {
    const prev = prevSelectedRef.current;
    const newlyAdded = selectedReactions.filter((r) => !prev.includes(r));

    if (newlyAdded.length > 0) {
      setInputValue((current) => {
        const additions = newlyAdded.map((r) => t(REACTION_CONFIG[r].placeholder)).join(" ");
        return current.trim() ? `${current.trim()} ${additions}` : additions;
      });
      requestAnimationFrame(() => {
        const el = ref.current;
        if (!el) return;
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      });
    }

    prevSelectedRef.current = selectedReactions;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReactions]);

  const handleSubmit = () => {
    if (!requireAuth()) return;
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    onSubmit(trimmed, selectedReactions, undefined, getActiveMentionIds(trimmed));
    setInputValue("");
    resetMentions();
    setReplyTo(null);
  };

  const handleSetReplyTo = (id: string | null) => {
    // Clear any draft text for the reply box being closed
    if (replyTo && replyTo !== id) {
      setReplyInputs((prev) => ({ ...prev, [replyTo]: "" }));
    }
    setReplyTo(id);
  };

  const handleReplySubmit = (parentId: string) => {
    if (!requireAuth()) return;
    const replyValue = replyInputs[parentId] ?? "";
    const trimmed = replyValue.trim();
    if (!trimmed) return;

    const replyMentions = replyMentionedIds[parentId] ?? new Map<number, string>();
    const activeMentionIds = [...replyMentions.entries()]
      .filter(([, handle]) => trimmed.includes(`@${handle}`))
      .map(([id]) => id);

    onSubmit(trimmed, selectedReactions, parentId, activeMentionIds);
    setReplyInputs((prev) => ({ ...prev, [parentId]: "" }));
    setReplyMentionedIds((prev) => {
      const next = { ...prev };
      delete next[parentId];
      return next;
    });
    setReplyTo(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const renderCommentBlock = (comment: IComment) => (
    <div key={comment.id}>
      <CommentBubble
        copyHref={checkInHref ? getCheckInCommentsHref(checkInHref, comment.id) : undefined}
        comment={comment}
        onReply={() => handleSetReplyTo(comment.id)}
        isOwn={!!currentUserId && comment.author.userId === currentUserId}
        onEdit={onEditComment}
        onDelete={onDeleteComment}
        participants={participants}
        onAuthRequired={requireAuth}
      />
      {/* Replies */}
      {comment.replies?.map((reply) => (
        <div
          key={reply.id}
          className="mt-3 ml-6 pl-4 border-l border-[#E4EAE9] bg-[#F7FBFB] rounded-lg"
        >
          <CommentBubble
            copyHref={checkInHref ? getCheckInCommentsHref(checkInHref, reply.id) : undefined}
            comment={reply}
            isReply
            isOwn={!!currentUserId && reply.author.userId === currentUserId}
            onEdit={onEditComment}
            onDelete={onDeleteComment}
            participants={participants}
            onAuthRequired={requireAuth}
          />
        </div>
      ))}
      {/* Inline reply input */}
      {replyTo === comment.id && (
        <div className="pl-[40px] flex gap-2 items-end mt-3">
          <MentionInput
            value={replyInputs[comment.id] ?? ""}
            onChange={(v) => setReplyInputs((prev) => ({ ...prev, [comment.id]: v }))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleReplySubmit(comment.id);
              }
            }}
            placeholder={t("comments_placeholder")}
            rows={1}
            participants={participants}
            className="flex-1 resize-none overflow-hidden rounded-lg border border-[#E4EAE9] bg-white px-4 py-2 text-sm text-[#295E5C] placeholder:text-[#9FB5B8] focus:outline-none focus:border-logo-cyan transition-colors min-h-[40px] w-full supports-[field-sizing:content]:placeholder-shown:field-sizing-content supports-[field-sizing:content]:placeholder-shown:h-auto!"
            onMentionSelect={(candidate) => {
              if (!candidate.numericUserId) return;
              const pid = String(comment.id);
              setReplyMentionedIds((prev) => {
                const prevMap = prev[pid] ?? new Map<number, string>();
                const next = new Map(prevMap);
                next.set(candidate.numericUserId as number, candidate.customId || candidate.name);
                return { ...prev, [pid]: next };
              });
            }}
          />
          <Button
            size="icon"
            className="shrink-0 size-9 rounded-full bg-logo-cyan hover:bg-logo-cyan/80"
            onClick={() => handleReplySubmit(comment.id)}
          >
            <Send className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );

  return (
    <div ref={sectionRef} className="flex flex-col">
      {targetUnavailable && (
        <output className="mx-4 mt-3 rounded-lg bg-basic-100 px-3 py-2 text-sm text-text-dark">
          {t("comments_target_unavailable")}
        </output>
      )}
      {/* 主留言輸入框（置頂） */}
      <div className="relative z-10 bg-white border-b border-[#E4EAE9] flex gap-2 items-end px-4 py-3 rounded-t-xl">
        {/* User avatar */}
        <Avatar className="size-9 shrink-0">
          {currentUserPhotoURL && (
            <AvatarImage src={currentUserPhotoURL} alt={currentUserName || t("current_user_alt")} />
          )}
          <AvatarFallback className={cn(getAvatarColor("Me"))} />
        </Avatar>

        {/* Input with @mention support */}
        <MentionInput
          value={inputValue}
          onChange={setInputValue}
          onKeyDown={handleKeyDown}
          placeholder={selectedReactions.length === 0 ? t("comments_placeholder") : ""}
          rows={1}
          inputRef={ref}
          participants={participants}
          className="flex-1 resize-none overflow-hidden rounded-lg border border-[#E4EAE9] bg-white px-4 py-2 text-sm text-[#295E5C] placeholder:text-[#9FB5B8] focus:outline-none focus:border-logo-cyan transition-colors min-h-[40px] w-full supports-[field-sizing:content]:placeholder-shown:field-sizing-content supports-[field-sizing:content]:placeholder-shown:h-auto!"
          onMentionSelect={handleMentionSelect}
        />

        {/* Send */}
        <Button
          size="icon"
          onClick={handleSubmit}
          disabled={!inputValue.trim()}
          className="shrink-0 size-10 rounded-full bg-logo-cyan hover:bg-logo-cyan/80 disabled:opacity-40"
        >
          <Send className="size-4" />
        </Button>
      </div>

      {/* 留言列表 */}
      {comments.length > 0 ? (
        <div
          className={cn("flex flex-col gap-5 px-4 pt-4 pb-2", !hasMoreComments && "rounded-b-xl")}
        >
          {previewComments.map(renderCommentBlock)}
        </div>
      ) : (
        <div className="flex items-center justify-center px-4 py-8 text-sm text-[#9FB5B8] rounded-b-xl">
          {t("comments_empty")}
        </div>
      )}

      {/* 更多留言（帶動畫展開） */}
      {hasMoreComments && hiddenCount > 0 && (
        <>
          {/* 展開按鈕 */}
          <Button
            type="button"
            variant="ghost"
            onClick={() => setExpanded((v) => !v)}
            className="w-full h-auto py-3 text-sm text-[#9FB5B8] flex items-center justify-between px-4 border-t border-[#E4EAE9] hover:text-text-dark/60 transition-colors"
          >
            <span>{expanded ? t("comments_show_less") : t("comments_show_more")}</span>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={cn("transition-transform duration-300", expanded && "rotate-180")}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </Button>

          {/* 隱藏留言：用 grid-rows 做高度動畫 */}
          <div
            className={cn(
              "grid transition-all duration-300 ease-in-out",
              focusedCommentId && "transition-none",
              expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            )}
          >
            <div className="overflow-hidden rounded-b-xl">
              <div className="flex flex-col gap-5 px-4 pt-2 pb-4">
                {hiddenComments.map(renderCommentBlock)}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

"use client";

import type { ReactionTypeValue } from "@daodao/api";
import {
  createComment,
  deleteComment,
  removeReaction,
  updateComment,
  upsertReaction,
  useComments,
  useCurrentUser,
  useMentionCandidates,
  useReactions,
  useReactionsList,
} from "@daodao/api";
import { ChartColumnIncreasingSvg, DialogOutlineSvg, FlagOutlineSvg } from "@daodao/assets";
import type { MentionCandidate } from "@daodao/features-mention";
import { useLocale, useTranslations } from "@daodao/i18n";
import { Link, usePathname } from "@daodao/i18n/navigation";
import { useSheetManager } from "@daodao/ui/components/animate-ui/components/radix/sheet";
import { Button } from "@daodao/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@daodao/ui/components/dropdown-menu";
import { ImageLightbox } from "@daodao/ui/components/image-lightbox";
import { toast } from "@daodao/ui/components/sonner";
import { type Locale as DateFnsLocale, formatDistanceToNow, isValid, parseISO } from "date-fns";
import { enUS, zhTW } from "date-fns/locale";
import { ArrowLeft, Ellipsis, Pencil, Share2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { useCallback, useTransition } from "react";
import { createPortal } from "react-dom";
import {
  CommentSection,
  type IComment,
  type ICommentReply,
  ReactionPickerButton,
} from "@/components/check-in/reactions";
import { CopyLinkButton } from "@/components/copy-link-button";
import {
  BrowseActivityContent,
  type IBrowseActivityFollower,
} from "@/components/practice/shared/browse-activity-content";
import type { ReactionTypeType } from "@/constants/reaction-type";
import { useEditCheckInSheet } from "@/hooks/use-edit-check-in-sheet";
import { useShareCheckInSheet } from "@/hooks/use-share-check-in-sheet";
import { getCheckInCommentsHref } from "@/utils/check-in-comment-link";
import { countTotalComments } from "@/utils/count-comments";
import { formatRelativeTime } from "@/utils/format-time";
import type { ICheckInDisplayData, ICheckInFormData } from "../types";
import { type ApiCommentNode, isApiCommentNode } from "./api-comment-node";
import { CheckInCard } from "./check-in-card";

export type { ICheckInDisplayData as CheckInData };
export type { ApiCommentNode } from "./api-comment-node";
export { isApiCommentNode } from "./api-comment-node";

interface ICheckInDetailProps {
  checkInData: ICheckInDisplayData;
  headerActionsContainer?: HTMLDivElement | null;
  cohortName?: string;
  organizationName?: string;
  /** 編輯完成回調 */
  onEditComplete?: (data: ICheckInFormData) => Promise<void> | void;
  /** 標題下方額外內容（如同日打卡切換導航） */
  afterTitle?: React.ReactNode;
  /** 所屬實踐頁路徑 */
  parentPracticeHref?: string;
  /** Visitor-facing, read-only view with an explicit author label. */
  visitorView?: boolean;
  /**
   * 是否為本人的打卡（控制選單內容）
   * true（預設）→ 顯示「編輯打卡」+「瀏覽活動」
   * false → 顯示「檢舉」+「瀏覽活動」
   */
  isOwner?: boolean;
}

// ============================================================================
// Helpers
// ============================================================================

export function getDateFnsLocale(locale: string): DateFnsLocale {
  return locale === "en" ? enUS : zhTW;
}

export interface CommentFormatOptions {
  anonymousLabel?: string;
  justNowLabel?: string;
  locale?: DateFnsLocale;
}

export function formatCommentTime(createdAt?: string, options: CommentFormatOptions = {}): string {
  const justNowLabel =
    options.justNowLabel ??
    new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(0, "second");
  const locale = options.locale ?? zhTW;
  if (!createdAt) return justNowLabel;
  const parsed = parseISO(createdAt);
  if (!isValid(parsed)) return justNowLabel;
  return formatDistanceToNow(parsed, { addSuffix: true, locale });
}

export function mapReply(reply: ApiCommentNode, options: CommentFormatOptions = {}): ICommentReply {
  const anonymousLabel = options.anonymousLabel ?? "Anonymous user";
  return {
    id: String(reply.id),
    author: {
      name: reply.user?.name || anonymousLabel,
      photoURL: reply.user?.photoURL || undefined,
      userId: reply.user?.id || undefined,
      numericUserId: reply.userId ?? undefined,
      customId: reply.user?.customId ?? undefined,
    },
    content: reply.content || "",
    time: formatCommentTime(reply.createdAt, options),
    isCoach: reply.authorRole === "coach",
  };
}

export function mapComment(comment: ApiCommentNode, options: CommentFormatOptions = {}): IComment {
  const anonymousLabel = options.anonymousLabel ?? "Anonymous user";
  const rawReplies = Array.isArray(comment.replies) ? comment.replies : [];
  const mappedReplies = rawReplies.filter(isApiCommentNode).map((r) => mapReply(r, options));
  return {
    id: String(comment.id),
    author: {
      name: comment.user?.name || anonymousLabel,
      photoURL: comment.user?.photoURL || undefined,
      userId: comment.user?.id || undefined,
      numericUserId: comment.userId ?? undefined,
      customId: comment.user?.customId ?? undefined,
    },
    content: comment.content || "",
    time: formatCommentTime(comment.createdAt, options),
    isCoach: comment.authorRole === "coach",
    replies: mappedReplies,
  };
}

// ============================================================================
// CheckInCommentSheetContent — owns its own SWR state so it stays live in Sheet
// ============================================================================

export interface ICheckInCommentSheetContentProps {
  readonly checkInId: string;
  readonly checkInHref: string;
  readonly focusedCommentId?: string;
  readonly currentUserName?: string;
  readonly currentUserId?: string;
  readonly currentUserPhotoURL?: string;
}

export function CheckInCommentSheetContent({
  checkInId,
  checkInHref,
  focusedCommentId,
  currentUserName,
  currentUserId,
  currentUserPhotoURL,
}: ICheckInCommentSheetContentProps) {
  const t = useTranslations("check_in");
  const locale = useLocale();
  const dateFnsLocale = React.useMemo(() => getDateFnsLocale(locale), [locale]);
  const {
    data: commentsData,
    mutate: mutateComments,
    isLoading: commentsLoading,
    isValidating: commentsValidating,
  } = useComments({
    targetType: "checkin",
    targetId: checkInId,
  });
  const { data: mentionCandidatesData } = useMentionCandidates({
    targetType: "checkin",
    targetId: checkInId,
  });

  const comments: IComment[] = React.useMemo(() => {
    const raw = commentsData?.data;
    if (!Array.isArray(raw)) return [];
    return raw.filter(isApiCommentNode).map((c) =>
      mapComment(c, {
        anonymousLabel: t("anonymous_user"),
        justNowLabel: t("just_now"),
        locale: dateFnsLocale,
      })
    );
  }, [commentsData, t, dateFnsLocale]);

  const mentionCandidates = React.useMemo<MentionCandidate[]>(() => {
    const rawCandidates = (mentionCandidatesData as { data?: unknown[] } | undefined)?.data;
    if (!Array.isArray(rawCandidates)) return [];

    return rawCandidates
      .filter((candidate): candidate is MentionCandidate & { numericUserId: number } => {
        return (
          typeof candidate === "object" &&
          candidate !== null &&
          "userId" in candidate &&
          "numericUserId" in candidate &&
          "name" in candidate &&
          typeof candidate.userId === "string" &&
          typeof candidate.numericUserId === "number" &&
          typeof candidate.name === "string"
        );
      })
      .map((candidate) => ({
        userId: candidate.userId,
        numericUserId: candidate.numericUserId,
        name: candidate.name,
        photoURL: candidate.photoURL ?? undefined,
        customId: candidate.customId ?? undefined,
      }));
  }, [mentionCandidatesData]);

  const handleSubmitComment = useCallback(
    async (
      text: string,
      _reactions: ReactionTypeType[],
      parentId?: string,
      mentionedUserIds?: number[]
    ) => {
      const response = await createComment({
        targetType: "checkin",
        targetId: checkInId,
        content: text,
        visibility: "public",
        parentId: parentId ? Number(parentId) : undefined,
        mentionedUserIds: mentionedUserIds?.length ? mentionedUserIds : undefined,
      });
      if (response.error) {
        toast.error(t("comment_failed"));
        return;
      }
      toast.success(t("comment_success"));
      await mutateComments();
    },
    [checkInId, mutateComments, t]
  );

  const handleEditComment = useCallback(
    async (commentId: string, text: string) => {
      const id = Number(commentId);
      if (!Number.isFinite(id)) {
        toast.error(t("comment_id_invalid"));
        return false;
      }
      const response = await updateComment(id, { content: text });
      if (response.error) {
        toast.error(t("comment_update_failed"));
        return false;
      }
      await mutateComments();
      return true;
    },
    [mutateComments, t]
  );

  const handleDeleteComment = useCallback(
    async (commentId: string) => {
      const id = Number(commentId);
      if (!Number.isFinite(id)) {
        toast.error(t("comment_id_invalid"));
        return false;
      }
      const response = await deleteComment(id);
      if (response.error) {
        toast.error(t("comment_delete_failed"));
        return false;
      }
      await mutateComments();
      return true;
    },
    [mutateComments, t]
  );

  return (
    <CommentSection
      checkInHref={checkInHref}
      focusedCommentId={focusedCommentId}
      commentsLoading={commentsLoading || commentsValidating}
      comments={comments}
      selectedReactions={[]}
      onSubmit={handleSubmitComment}
      hasMoreComments={comments.length > 2}
      currentUserName={currentUserName}
      currentUserId={currentUserId}
      currentUserPhotoURL={currentUserPhotoURL}
      mentionCandidates={mentionCandidates}
      onEditComment={handleEditComment}
      onDeleteComment={handleDeleteComment}
    />
  );
}

// ============================================================================
// CheckInDetail
// ============================================================================

export const CheckInDetail = ({
  checkInData,
  headerActionsContainer,
  cohortName,
  organizationName,
  onEditComplete,
  afterTitle,
  parentPracticeHref,
  visitorView = false,
  isOwner = true,
}: ICheckInDetailProps) => {
  const t = useTranslations("check_in");
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { date, mood, content, tags, images, practiceTitle, authorName, viewCount } = checkInData;
  const checkInId = checkInData.id;

  const [lightboxOpen, setLightboxOpen] = React.useState(false);
  const [lightboxIndex, setLightboxIndex] = React.useState(0);
  const { open: openSheet } = useSheetManager();

  // ── Reactions ──────────────────────────────────────────────────────────────
  const { data: reactionsData, mutate: mutateReactions } = useReactions({
    targetType: "checkin",
    targetId: checkInId,
  });
  const [, startReactionTransition] = useTransition();
  const [pendingReaction, setPendingReaction] = React.useState<ReactionTypeType | null | undefined>(
    undefined
  );

  const currentUserReaction = (reactionsData?.data?.currentUserReaction ??
    null) as ReactionTypeType | null;
  const effectiveReaction = pendingReaction !== undefined ? pendingReaction : currentUserReaction;
  const selectedReactions: ReactionTypeType[] = effectiveReaction ? [effectiveReaction] : [];
  const totalReactionCount = (reactionsData?.data?.reactions ?? []).reduce(
    (sum, r) => sum + r.count,
    0
  );

  const handleReactionToggle = useCallback(
    (type: ReactionTypeType) => {
      const isSelected = currentUserReaction === type;
      setPendingReaction(isSelected ? null : type);
      startReactionTransition(async () => {
        if (isSelected) {
          await removeReaction({ targetType: "checkin", targetId: checkInId });
        } else {
          await upsertReaction({
            targetType: "checkin",
            targetId: checkInId,
            reactionType: type as ReactionTypeValue,
          });
        }
        await mutateReactions();
        setPendingReaction(undefined);
      });
    },
    [currentUserReaction, checkInId, mutateReactions]
  );

  // ── Reactions List（用於瀏覽活動）──────────────────────────────────────────
  const { data: reactionsListData } = useReactionsList({
    targetType: "checkin",
    targetId: checkInId,
  });

  // ── Comments ───────────────────────────────────────────────────────────────
  const { data: commentsData } = useComments({
    targetType: "checkin",
    targetId: checkInId,
  });
  const { data: currentUserData } = useCurrentUser();

  const commentCount = React.useMemo(() => {
    const raw = commentsData?.data;
    return Array.isArray(raw) ? countTotalComments(raw.filter(isApiCommentNode)) : 0;
  }, [commentsData]);

  const currentUser = currentUserData?.data;
  const currentUserId = currentUser?.id ?? undefined;
  const currentUserName = currentUser?.name ?? undefined;
  const currentUserPhotoURL =
    (currentUser as { photoURL?: string; photoUrl?: string } | undefined)?.photoURL ??
    (currentUser as { photoURL?: string; photoUrl?: string } | undefined)?.photoUrl ??
    undefined;

  const checkInHref = parentPracticeHref
    ? `${parentPracticeHref.split(/[?#]/)[0]}/check-ins/${checkInId}`
    : pathname;
  const handleOpenComments = useCallback(
    (focusedCommentId?: string) => {
      return openSheet({
        title: t("sheet_comment"),
        headerActions: (
          <CopyLinkButton href={getCheckInCommentsHref(checkInHref)} className="text-light-gray" />
        ),
        content: (
          <CheckInCommentSheetContent
            checkInId={checkInId}
            checkInHref={checkInHref}
            focusedCommentId={focusedCommentId}
            currentUserName={currentUserName}
            currentUserId={currentUserId}
            currentUserPhotoURL={currentUserPhotoURL}
          />
        ),
        dismissible: true,
        closeOnEscape: true,
        showCloseButton: true,
      });
    },
    [openSheet, t, checkInHref, checkInId, currentUserName, currentUserId, currentUserPhotoURL]
  );

  const focusedCommentId = searchParams.get("commentId") || undefined;
  const sharedCheckInId =
    searchParams.get("comments") === "1" || focusedCommentId ? checkInId : null;
  // Keep the current opener without reopening a dismissed sheet on profile refresh.
  const openSharedThread = React.useRef(handleOpenComments);
  React.useEffect(() => {
    openSharedThread.current = handleOpenComments;
  }, [handleOpenComments]);
  React.useEffect(() => {
    if (!sharedCheckInId) return;
    // The sheet provider outlives this route. Only dismiss the sheet this URL opened.
    let close: (() => void) | undefined;
    const frame = requestAnimationFrame(() => {
      close = openSharedThread.current(focusedCommentId).close;
    });
    return () => {
      cancelAnimationFrame(frame);
      close?.();
    };
  }, [sharedCheckInId, focusedCommentId]);

  // ── Browse Activity ────────────────────────────────────────────────────────
  const handleOpenBrowseActivity = useCallback(() => {
    const reactionItems = reactionsListData?.data?.items ?? [];
    const followers: IBrowseActivityFollower[] = reactionItems.map((item) => ({
      id: String(item.userId),
      name: item.name,
      photoURL: item.photoURL ?? undefined,
      time: formatRelativeTime(item.reactedAt, locale),
      reaction: item.reactionType as ReactionTypeType,
    }));
    openSheet({
      title: t("browse_activity"),
      content: (
        <BrowseActivityContent
          viewCount={viewCount ?? 0}
          commentCount={commentCount}
          followers={followers}
          onClose={() => {}}
        />
      ),
      dismissible: true,
      closeOnEscape: true,
      showCloseButton: true,
    });
  }, [reactionsListData, commentCount, openSheet, locale, t, viewCount]);

  // ── Edit / Share ───────────────────────────────────────────────────────────
  const { openEditCheckInSheet } = useEditCheckInSheet({
    taskTitle: practiceTitle,
    checkInData: { mood, tags, description: content, images },
    onComplete: async (data) => {
      await onEditComplete?.(data);
    },
  });

  const { openShareSheet } = useShareCheckInSheet({
    taskTitle: practiceTitle,
    checkInData: {
      mood,
      tags,
      description: content,
      media: [],
      date,
      authorName,
      cohortName,
      organizationName,
      images,
    } as ICheckInFormData & {
      date: string;
      images?: string[];
      authorName?: string;
      cohortName?: string;
      organizationName?: string;
    },
  });

  const handleImageClick = useCallback((index: number) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  }, []);

  // ── Bottom action bar (injected into card) ─────────────────────────────────
  const bottomActions = (
    <div className="flex items-center border-t border-[#E4EAE9] py-4 px-4">
      {/* Reaction button */}
      <div className="flex-1 flex justify-center rounded-xl hover:bg-gray-100 transition-colors py-1">
        <ReactionPickerButton
          selectedReactions={selectedReactions}
          onToggle={handleReactionToggle}
          variant="card"
          totalCount={totalReactionCount > 0 ? totalReactionCount : undefined}
        />
      </div>

      {/* Comment button */}
      <div className="flex-1 flex justify-center rounded-xl hover:bg-gray-100 transition-colors py-1">
        <button
          type="button"
          onClick={() => handleOpenComments()}
          aria-label={t("open_comments")}
          className="flex items-center gap-1.5 p-1.5 text-text-dark cursor-pointer"
        >
          <DialogOutlineSvg className="size-[22px]" />
          {commentCount > 0 && <span className="text-sm font-medium">{commentCount}</span>}
        </button>
      </div>
      <CopyLinkButton className="flex-1 rounded-xl hover:bg-gray-100" />
    </div>
  );

  const actionsMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("more_options")}
          className="size-9 rounded-full bg-primary-darker/60 text-white hover:bg-primary-darker/80 hover:text-white"
        >
          <Ellipsis className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {isOwner ? (
          <>
            {onEditComplete && (
              <DropdownMenuItem onClick={openEditCheckInSheet} className="gap-2 text-text-dark">
                <Pencil className="size-4 shrink-0" />
                {t("edit_check_in")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handleOpenBrowseActivity} className="gap-2 text-text-dark">
              <ChartColumnIncreasingSvg className="size-4 shrink-0" />
              {t("browse_activity")}
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem
              onClick={() => window.open("https://tally.so/r/BzGQy4", "_blank")}
              className="gap-2 text-text-dark"
            >
              <FlagOutlineSvg className="size-4 shrink-0" />
              {t("report")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleOpenBrowseActivity} className="gap-2 text-text-dark">
              <ChartColumnIncreasingSvg className="size-4 shrink-0" />
              {t("browse_activity")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="max-w-[350px] mx-auto">
      {headerActionsContainer ? (
        createPortal(actionsMenu, headerActionsContainer)
      ) : (
        <div className="mb-2 flex justify-end">{actionsMenu}</div>
      )}

      <CheckInCard
        taskTitle={practiceTitle}
        authorName={visitorView ? undefined : authorName}
        cohortName={visitorView ? undefined : cohortName}
        organizationName={visitorView ? undefined : organizationName}
        titleMeta={
          visitorView && authorName ? (
            <div className="mt-1">
              <p className="text-sm font-medium text-white">{authorName}</p>
              {(organizationName || cohortName) && (
                <p className="mx-auto mt-0.5 max-w-[280px] truncate text-xs text-white/80">
                  {[organizationName, cohortName].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          ) : undefined
        }
        paperFooterContent={
          !visitorView && (authorName || cohortName || organizationName) ? (
            <div className="min-w-0 pl-[22px] text-left text-logo-gray">
              {(cohortName || organizationName) && (
                <p className="max-w-[230px] truncate text-[10px] font-medium">
                  {[organizationName, cohortName].filter(Boolean).join(" · ")}
                </p>
              )}
              {authorName && !visitorView && (
                <p className="mt-0.5 max-w-[230px] truncate text-xs">{authorName}</p>
              )}
            </div>
          ) : undefined
        }
        titleClassName="text-white"
        date={date}
        mood={mood}
        content={content}
        tags={tags}
        images={images}
        onImageClick={handleImageClick}
        showTape={true}
        afterTitle={afterTitle}
        bottomActions={bottomActions}
        showEmptyHint={isOwner}
      />

      <section className="flex w-full items-stretch gap-2">
        {parentPracticeHref && (
          <Button
            variant="white"
            className="h-auto min-h-11 min-w-0 flex-1 gap-2 px-2 py-2 text-sm"
            asChild
          >
            <Link href={parentPracticeHref}>
              <ArrowLeft className="size-4" />
              <span className="min-w-0 whitespace-normal text-center">{t("view_practice")}</span>
            </Link>
          </Button>
        )}

        {/* 分享按鈕 */}
        <Button
          variant="white"
          className="h-auto min-h-11 min-w-0 flex-1 gap-2 px-2 py-2 text-sm"
          onClick={openShareSheet}
        >
          <Share2 className="size-4" />
          <span className="min-w-0 whitespace-normal text-center">{t("share_check_in")}</span>
        </Button>
      </section>

      {/* 圖片 Lightbox */}
      {images && images.length > 0 && (
        <ImageLightbox
          images={images}
          initialIndex={lightboxIndex}
          open={lightboxOpen}
          onOpenChange={setLightboxOpen}
        />
      )}
    </div>
  );
};

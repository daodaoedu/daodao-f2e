"use client";

import { ArrowRightOutlineSvg, MoreSvg } from "@daodao/assets";
import favicon256Png from "@daodao/assets/images/brand/favicon256.png";
import { useTranslations } from "@daodao/i18n";
import { Avatar, AvatarFallback, AvatarImage } from "@daodao/ui/components/avatar";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@daodao/ui/components/dropdown-menu";
import { cn } from "@daodao/ui/lib/utils";
import { Check, X } from "lucide-react";
import type React from "react";
import type { NotificationTypeType } from "@/constants/notification-type";
import { NotificationType } from "@/constants/notification-type";
import { getUserProfilePath } from "@/utils/notification-link";

// ============================================================================
// Types
// ============================================================================

export interface INotificationActor {
  id?: string;
  name: string;
  photoURL?: string;
  customId?: string | null;
}

export interface INotificationPractice {
  id: string;
  name: string;
}

export interface INotificationData {
  id: string;
  type: NotificationTypeType;
  actor: INotificationActor;
  practice?: INotificationPractice;
  /** 留言內容或打卡內容 */
  content?: string;
  entityTitle?: string;
  cohortName?: string;
  message?: string;
  hasDestination?: boolean;
  /** 反應 emoji */
  reaction?: string;
  /** 連結初衷（connect 類型專用） */
  connectMessage?: string;
  /** 聚合計數（多人互動） */
  aggregationCount?: number;
  time: string;
  isRead: boolean;
  /** 快速操作用的 connectionRequestId */
  connectionRequestId?: string;
  /** 快速操作用的 buddyRequestId */
  buddyRequestId?: string;
  chatNotificationKind?: "mention" | "general";
  chatRoomName?: string;
  workspaceLabel?: string;
}

export interface NotificationItemProps {
  notification: INotificationData;
  onConnectAgree?: (id: string) => void;
  onConnectReject?: (id: string) => void;
  onClick?: (notification: INotificationData) => void;
}

// ============================================================================
// Helper: avatar color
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

function getAvatarColor(name: string): string {
  const index = name.charCodeAt(0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index] ?? "bg-[#C8FFF2]";
}

// ============================================================================
// Helper: notification text
// ============================================================================

function NotificationText({ notification }: { notification: INotificationData }) {
  const t = useTranslations("notification");
  const { type, actor, practice, content, reaction, connectMessage, aggregationCount } =
    notification;
  const count = aggregationCount ?? 1;
  const name = <span className="font-semibold">{actor.name}</span>;
  const suffix =
    count > 1 ? (
      <span className="text-text-dark/60">{t("and_others", { count: count - 1 })}</span>
    ) : null;
  const practiceName = practice ? <span className="font-semibold">「{practice.name}」</span> : null;

  if (type === NotificationType.cohortInvitation || type === NotificationType.cohortMemberRemoved) {
    const isInvitation = type === NotificationType.cohortInvitation;
    let text: string;
    const cohortName = notification.cohortName?.trim();
    const message = notification.message?.trim();
    if (cohortName) {
      text = t(isInvitation ? "cohort_invitation" : "cohort_removed", {
        name: actor.name,
        title: cohortName,
      });
    } else {
      text = message || t(isInvitation ? "cohort_invitation_fallback" : "cohort_removed_fallback");
    }
    return <p className="text-sm leading-5 line-clamp-2">{text}</p>;
  }

  if (type === NotificationType.reaction) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name}
        {suffix && <> {suffix}</>} {t("reaction_text")}
        {practiceName}
        {t("reaction_gave")}：{reaction ?? "🙌"}
      </p>
    );
  }

  if (type === NotificationType.comment) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("comment_text")}
        {practiceName}：<span className="font-semibold">{content}</span>
      </p>
    );
  }

  if (type === NotificationType.commentReply) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("comment_reply_text")}
        {content && (
          <>
            ：<span className="font-semibold">{content}</span>
          </>
        )}
      </p>
    );
  }

  if (type === NotificationType.mention) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("mention_text")}
        {content && (
          <>
            ：<span className="font-semibold">{content}</span>
          </>
        )}
      </p>
    );
  }

  if (type === NotificationType.chatMessage) {
    const actionKey =
      notification.chatNotificationKind === "mention"
        ? "chat_message_mention"
        : "chat_message_general";
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t(actionKey, { roomName: notification.chatRoomName || t("group_chat") })}
      </p>
    );
  }

  if (type === NotificationType.followUser) {
    return (
      <p className="text-sm leading-5 truncate">
        {name} {t("follow_user_text")}
      </p>
    );
  }

  if (type === NotificationType.followPractice) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("follow_practice_text")}
        {practiceName}
      </p>
    );
  }

  if (type === NotificationType.connect) {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm leading-5">
          {name} {t("connect_request_text")}
        </p>
        {connectMessage && (
          <p className="text-sm leading-5 text-text-dark/70 bg-[#F2F7F7] rounded px-2 py-1 line-clamp-2">
            「{connectMessage}」
          </p>
        )}
      </div>
    );
  }

  if (type === NotificationType.agreeConnect) {
    return (
      <p className="text-sm leading-5 truncate">
        {t("agree_connect_prefix")}
        {name} {t("agree_connect_text")}
      </p>
    );
  }

  if (type === NotificationType.connectAgree || type === NotificationType.connectRejected) {
    return (
      <p className="text-sm leading-5 truncate">
        {name} {t("connect_request_text")}
      </p>
    );
  }

  if (type === NotificationType.updatePracticeCheckin) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("checkin_text")}
        {practiceName}
        {t("checkin_action")}
        {content && (
          <>
            ：<span className="font-semibold">{content}</span>
          </>
        )}
      </p>
    );
  }

  if (type === NotificationType.updatePracticeFinish) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("finish_text")}
        {practiceName}
      </p>
    );
  }

  if (type === NotificationType.practiceCreated) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("practice_created_text")}
        {practiceName}
      </p>
    );
  }

  if (type === NotificationType.updatePractice) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("update_practice_text")}
        {practiceName}
      </p>
    );
  }

  if (type === NotificationType.buddyRequest) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("buddy_request_text")}
        {practiceName}
        {t("buddy_request_suffix")}
      </p>
    );
  }

  if (type === NotificationType.buddyRequestFollower) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {name} {t("buddy_request_follower_text")}
        {practiceName}
        {t("buddy_request_follower_suffix")}
      </p>
    );
  }

  if (type === NotificationType.buddyAccepted) {
    return (
      <p className="text-sm leading-5 truncate">
        {name} {t("buddy_accepted_text")}
      </p>
    );
  }

  if (type === NotificationType.wishLinked || type === NotificationType.roadmapShipped) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {t(type === NotificationType.wishLinked ? "wish_linked" : "roadmap_shipped", {
          title: notification.entityTitle?.trim() || t("related_roadmap_item"),
        })}
      </p>
    );
  }
  if (type === NotificationType.feedbackReplied) {
    return (
      <p className="text-sm leading-5 line-clamp-2">
        {t("feedback_replied", {
          title: notification.entityTitle?.trim() || t("related_bug_report"),
        })}
      </p>
    );
  }
  if (notification.message?.trim()) {
    return <p className="text-sm leading-5 line-clamp-2">{notification.message.trim()}</p>;
  }

  // 未知類型的通用 fallback，避免通知卡片顯示空白
  return (
    <p className="text-sm leading-5 truncate">
      {name} {t("default_text")}
    </p>
  );
}

// ============================================================================
// Helper: right action element
// ============================================================================

function NotificationRightAction({
  notification,
  onConnectAgree,
  onConnectReject,
}: {
  notification: INotificationData;
  onConnectAgree?: (id: string) => void;
  onConnectReject?: (id: string) => void;
}) {
  const t = useTranslations("notification");
  const { type, id } = notification;

  if (type === NotificationType.connect) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0 rounded-full size-10 bg-[#E4EAE9] hover:bg-[#d0d8d7]"
            aria-label={t("more_options")}
          >
            <MoreSvg className="size-6" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => onConnectAgree?.(id)}>
            {t("agree_connect")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onConnectReject?.(id)}>{t("ignore")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (type === NotificationType.connectAgree) {
    return (
      <div className="flex items-center gap-1 shrink-0 text-sm text-text-dark px-2">
        <span>{t("agreed")}</span>
        <Check className="size-5" />
      </div>
    );
  }

  if (type === NotificationType.connectRejected) {
    return (
      <div className="flex items-center gap-1 shrink-0 text-sm text-text-dark px-2">
        <span>{t("ignored")}</span>
        <X className="size-5" />
      </div>
    );
  }

  if (notification.hasDestination === false) return null;
  return <ArrowRightOutlineSvg className="shrink-0 size-6 text-text-dark" />;
}

// ============================================================================
// Main Component
// ============================================================================

export function NotificationItem({
  notification,
  onConnectAgree,
  onConnectReject,
  onClick,
}: NotificationItemProps) {
  const { actor, time, isRead } = notification;
  // 團隊回覆錯誤回報：以島島團隊身分顯示，不連到任何個人頁（daodao#451）
  const isTeamNotification = notification.type === NotificationType.feedbackReplied;
  const actorProfileLink = isTeamNotification ? null : getUserProfilePath(actor);

  const isClickable =
    notification.type !== NotificationType.connect &&
    notification.type !== NotificationType.connectAgree &&
    notification.type !== NotificationType.connectRejected;

  const handleClick = () => {
    if (isClickable) {
      onClick?.(notification);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isClickable && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onClick?.(notification);
    }
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: role is conditionally set to "button" when the notification is clickable
    <div
      className={cn(
        "relative bg-white rounded flex items-center gap-2 p-3",
        isClickable && "cursor-pointer hover:bg-gray-50 transition-colors"
      )}
      onClick={isClickable ? handleClick : undefined}
      onKeyDown={isClickable ? handleKeyDown : undefined}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
    >
      {/* 未讀橘點 badge */}
      {!isRead && <div className="absolute left-3 top-3.5 size-1.5 rounded-full bg-[#FF6E0B]" />}

      {/* 頭像 */}
      {isTeamNotification ? (
        <Avatar className="size-[60px] shrink-0">
          <AvatarImage src={favicon256Png.src} alt={actor.name} />
          <AvatarFallback className="text-base font-medium text-text-dark">
            {actor.name.slice(0, 1)}
          </AvatarFallback>
        </Avatar>
      ) : actorProfileLink ? (
        <CustomLink
          href={actorProfileLink}
          className="shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <Avatar className="size-[60px]">
            {actor.photoURL && <AvatarImage src={actor.photoURL} alt={actor.name} />}
            <AvatarFallback
              className={cn("text-base font-medium text-text-dark", getAvatarColor(actor.name))}
            >
              {actor.name.slice(0, 1)}
            </AvatarFallback>
          </Avatar>
        </CustomLink>
      ) : (
        <Avatar className="size-[60px] shrink-0">
          {actor.photoURL && <AvatarImage src={actor.photoURL} alt={actor.name} />}
          <AvatarFallback
            className={cn("text-base font-medium text-text-dark", getAvatarColor(actor.name))}
          >
            {actor.name.slice(0, 1)}
          </AvatarFallback>
        </Avatar>
      )}

      {/* 文字區塊 */}
      <div className="flex-1 min-w-0 flex flex-col gap-1 text-text-dark">
        {notification.workspaceLabel && (
          <p className="mb-0.5 truncate text-[11px] font-medium text-[#456B68]">
            {notification.workspaceLabel}
          </p>
        )}
        <NotificationText notification={notification} />
        <p className="text-sm leading-5 text-text-dark/60">{time}</p>
      </div>

      {/* 右側動作 */}
      <NotificationRightAction
        notification={notification}
        onConnectAgree={onConnectAgree}
        onConnectReject={onConnectReject}
      />
    </div>
  );
}

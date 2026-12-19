"use client";

import {
  ApiError,
  followTarget,
  getConnections,
  getOutgoingConnectionRequests,
  sendConnectionRequest,
  unfollowTarget,
  useCurrentUser,
  useFollowStatus,
} from "@daodao/api";
import GithubSvg from "@daodao/assets/images/social-icons/github.svg";
import InstagramSvg from "@daodao/assets/images/social-icons/instagram-filled.svg";
import LinkedInSvg from "@daodao/assets/images/social-icons/linkedin-filled.svg";
import ThreadsSvg from "@daodao/assets/images/social-icons/threads-filled.svg";
import XSvg from "@daodao/assets/images/social-icons/x-filled.svg";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { toast } from "@daodao/ui/components/sonner";
import { Textarea } from "@daodao/ui/components/textarea";
import { useDialog } from "@daodao/ui/hooks/use-dialog";
import { Globe } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { SocialPlatform } from "@/constants/social-platform";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
import { copyToClipboard } from "@/utils/copy-to-clipboard";
import { toSafeHttpUrl } from "@/utils/safe-url";
import { getUserConnectionStatus, type UserConnectionStatus } from "./connection-status";

/**
 * 社群媒體連結物件
 */
export interface ISocialLinks {
  instagram?: string | null;
  threads?: string | null;
  x?: string | null;
  linkedin?: string | null;
  website?: string | null;
  github?: string | null;
}

// 只讀取允許公開的平台，舊版回應中的其他聯絡欄位不應出現在頁面。
const platforms = [
  { key: SocialPlatform.website, icon: Globe, label: null },
  { key: SocialPlatform.github, icon: GithubSvg, label: "GitHub" },
  { key: SocialPlatform.threads, icon: ThreadsSvg, label: "Threads" },
  { key: SocialPlatform.x, icon: XSvg, label: "X" },
  { key: SocialPlatform.instagram, icon: InstagramSvg, label: "Instagram" },
  { key: SocialPlatform.linkedin, icon: LinkedInSvg, label: "LinkedIn" },
] as const;

interface ProfileSocialLinksProps {
  socialLinks?: ISocialLinks | null;
}

export function ProfileSocialLinks({ socialLinks }: ProfileSocialLinksProps) {
  const t = useTranslations("user_profile");
  if (!socialLinks) return null;

  const handleCopy = async (value: string) => {
    if (await copyToClipboard(value)) toast.success(t("contact_copied_clipboard"));
    else toast.error(t("copy_failed"));
  };

  const icons = [];
  const accounts = [];
  for (const { key, icon: Icon, label } of platforms) {
    const value = socialLinks[key];
    if (typeof value !== "string" || !value.trim()) continue;
    const platform = label ?? t("platform_website");
    const href = toSafeHttpUrl(value);
    // 帳號或非 HTTP(S) 值只能以純文字呈現及複製（f2e#963）。
    if (href) {
      icons.push(
        <CustomLink
          key={key}
          href={href}
          prefetch={false}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("social_link_aria", { platform })}
          className="grid size-10 place-items-center rounded-full border border-[var(--line)] bg-white hover:border-[var(--accent)]"
        >
          <Icon aria-hidden="true" className="size-6 text-text-dark" />
        </CustomLink>
      );
    } else {
      accounts.push(
        <div key={key} className="flex min-w-0 items-center gap-2 text-sm">
          <span className="border-r border-[var(--line)] pr-2">{platform}</span>
          <Button
            variant="link"
            className="h-auto min-w-0 whitespace-normal break-all p-0 text-left text-sm text-[var(--ink)]"
            animation="none"
            onClick={() => handleCopy(value)}
          >
            {value}
          </Button>
        </div>
      );
    }
  }

  if (!icons.length && !accounts.length) return null;
  return (
    <div className="min-w-0 max-w-full space-y-2">
      {icons.length > 0 && <div className="flex flex-wrap items-center gap-2">{icons}</div>}
      {accounts}
    </div>
  );
}

interface ProfileInteractionsProps {
  targetUserId: string;
}

export function ProfileInteractions({ targetUserId }: ProfileInteractionsProps) {
  const t = useTranslations("user_profile");
  const { errorMessage } = useServerErrorMessage();
  const [followLoading, setFollowLoading] = useState(false);
  const [connectLoading, setConnectLoading] = useState(false);
  const [optimisticConnectionStatus, setOptimisticConnectionStatus] =
    useState<UserConnectionStatus | null>(null);
  const [isFollowing, setIsFollowing] = useState<boolean | null>(null);

  // Reset optimistic state when viewing a different user's profile
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally reset state when targetUserId changes
  useEffect(() => {
    setOptimisticConnectionStatus(null);
    setIsFollowing(null);
  }, [targetUserId]);
  const { openInfoDialog } = useDialog();
  const intentRef = useRef("");

  // 用 client-side hook 判斷登入狀態（server-side cookie 無法自動帶入）
  const { data: currentUserData } = useCurrentUser();
  const currentUserId = currentUserData?.data?.id ?? null;
  const clientIsAuthenticated = currentUserId !== null;
  const clientIsOwnProfile = targetUserId != null && currentUserId === targetUserId;

  // 查詢是否已關注（僅在已登入且非自己頁面時查詢）
  const { data: followStatusData } = useFollowStatus(
    "user",
    clientIsAuthenticated && !clientIsOwnProfile ? targetUserId : undefined
  );
  const currentIsFollowing = isFollowing ?? followStatusData?.data?.isFollowing ?? false;

  // 查詢是否已是夥伴（僅在已登入且非自己頁面時查詢）
  const shouldCheckConnection = clientIsAuthenticated && !clientIsOwnProfile;
  const {
    data: connectionsData,
    isLoading: isConnectionsLoading,
    mutate: mutateConnections,
  } = useSWR(
    shouldCheckConnection ? ["/api/v1/connections", "check", targetUserId] : null,
    () => getConnections({ limit: 100 }),
    { revalidateOnFocus: false }
  );
  const isAlreadyConnected = useMemo(() => {
    if (!connectionsData?.data || !targetUserId) return false;
    return connectionsData.data.some((c: { externalId: string }) => c.externalId === targetUserId);
  }, [connectionsData, targetUserId]);
  const {
    data: outgoingRequestsData,
    isLoading: isOutgoingLoading,
    mutate: mutateOutgoing,
  } = useSWR(
    shouldCheckConnection ? "/api/v1/connections/requests/outgoing" : null,
    () => getOutgoingConnectionRequests({ limit: 100 }),
    { revalidateOnFocus: false }
  );
  const hasOutgoingPendingRequest = useMemo(() => {
    if (!outgoingRequestsData?.data || !targetUserId) return false;
    return outgoingRequestsData.data.some(
      (request: { receiverExternalId: string }) => request.receiverExternalId === targetUserId
    );
  }, [outgoingRequestsData, targetUserId]);
  const connectionStatus = getUserConnectionStatus({
    isAlreadyConnected,
    hasOutgoingPendingRequest,
    optimisticStatus: optimisticConnectionStatus,
  });

  const handleFollow = useCallback(async () => {
    if (!targetUserId) return;
    setFollowLoading(true);
    try {
      if (currentIsFollowing) {
        await unfollowTarget("user", targetUserId);
        setIsFollowing(false);
        toast.success(t("unfollow_success"));
      } else {
        await followTarget({ targetType: "user", targetId: targetUserId });
        setIsFollowing(true);
        toast.success(t("follow_success"));
      }
    } catch (err) {
      toast.error(errorMessage(err, t("operation_failed")));
    } finally {
      setFollowLoading(false);
    }
  }, [targetUserId, currentIsFollowing, errorMessage, t]);

  const handleConnect = useCallback(async () => {
    if (!targetUserId) return;

    intentRef.current = "";
    const result = await openInfoDialog({
      title: t("conn_request_title"),
      content: (
        <div className="p-4">
          <p className="text-sm text-gray-600 mb-3">{t("conn_request_hint")}</p>
          <Textarea
            aria-label={t("conn_request_hint")}
            className="w-full border border-gray-300 rounded-lg p-3 text-base md:text-sm resize-none focus:outline-none focus:ring-2 focus:ring-teal-400"
            rows={3}
            maxLength={50}
            placeholder={t("conn_request_placeholder")}
            onChange={(e) => {
              intentRef.current = e.target.value;
            }}
          />
        </div>
      ),
      buttons: [
        { label: t("cancel"), value: "cancel", variant: "outline" },
        { label: t("conn_request_submit"), value: "confirm", variant: "default" },
      ],
    });

    if (result.value !== "confirm") return;

    setConnectLoading(true);
    try {
      await sendConnectionRequest({
        receiverExternalId: targetUserId,
        intent: intentRef.current.trim() || undefined,
      });
      setOptimisticConnectionStatus("pending");
      toast.success(t("conn_request_sent"));
      mutateOutgoing();
    } catch (err) {
      // 409 表示請求已存在（pending）或已連結，重新抓資料讓 SWR 決定實際狀態
      if (err instanceof ApiError && err.status === 409) {
        await Promise.all([mutateConnections(), mutateOutgoing()]);
        toast.success(t("conn_request_sent"));
        return;
      }
      toast.error(errorMessage(err, t("conn_request_failed")));
    } finally {
      setConnectLoading(false);
    }
  }, [targetUserId, openInfoDialog, errorMessage, t, mutateConnections, mutateOutgoing]);

  if (!shouldCheckConnection) return null;
  const connectionLabels = {
    connected: t("conn_status_connected"),
    pending: t("conn_status_pending"),
    none: t("conn_request_title"),
  };
  return (
    <div className="flex max-w-full flex-wrap gap-3">
      <Button
        variant={currentIsFollowing ? "outline" : "default"}
        className={`flex-1 h-12 text-base rounded-full ${currentIsFollowing ? "bg-primary-lightest border-primary-lighter text-primary-base hover:bg-primary-lightest" : ""}`}
        onClick={handleFollow}
        disabled={followLoading}
      >
        {currentIsFollowing ? t("following_btn") : t("follow_btn")}
      </Button>
      {isConnectionsLoading || isOutgoingLoading ? (
        <div className="flex-1 h-12 rounded-full bg-gray-100 animate-pulse" />
      ) : (
        <Button
          variant="outline"
          className={`flex-1 h-12 text-base rounded-full ${
            connectionStatus !== "none"
              ? "border-gray-300 text-gray-400"
              : "border-primary-base text-primary-base hover:bg-primary-base hover:text-white"
          }`}
          onClick={handleConnect}
          disabled={connectLoading || connectionStatus !== "none"}
        >
          {connectionLabels[connectionStatus]}
        </Button>
      )}
    </div>
  );
}

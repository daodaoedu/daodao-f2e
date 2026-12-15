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
import { useIsMobile } from "@daodao/shared";
import { Avatar, AvatarFallback, AvatarImage } from "@daodao/ui/components/avatar";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import MarkdownRenderer from "@daodao/ui/components/markdown-renderer";
import { toast } from "@daodao/ui/components/sonner";
import { useDialog } from "@daodao/ui/hooks/use-dialog";
import { Globe, Mail, MapPin, Pencil, Users } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import {
  SocialPlatform,
  type SocialPlatform as SocialPlatformType,
} from "@/constants/social-platform";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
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

/**
 * 社群媒體平台顯示順序
 */
const SOCIAL_PLATFORM_ORDER: SocialPlatformType[] = [
  SocialPlatform.website,
  SocialPlatform.github,
  SocialPlatform.threads,
  SocialPlatform.x,
  SocialPlatform.instagram,
  SocialPlatform.linkedin,
];

/**
 * 有圖示的社群媒體平台
 */
const PLATFORMS_WITH_ICON: SocialPlatformType[] = [
  SocialPlatform.website,
  SocialPlatform.github,
  SocialPlatform.x,
  SocialPlatform.instagram,
  SocialPlatform.threads,
  SocialPlatform.linkedin,
];

/**
 * 取得平台顯示名稱
 */
const getPlatformDisplayName = (platform: SocialPlatformType, websiteLabel: string): string => {
  const displayNames: Record<SocialPlatformType, string> = {
    [SocialPlatform.x]: "X",
    [SocialPlatform.instagram]: "Instagram",
    [SocialPlatform.threads]: "Threads",
    [SocialPlatform.linkedin]: "LinkedIn",
    [SocialPlatform.website]: websiteLabel,
    [SocialPlatform.github]: "GitHub",
  };
  return displayNames[platform] || platform;
};

const getSocialIcon = (platform: SocialPlatformType) => {
  const platformMap: Partial<
    Record<SocialPlatformType, React.ComponentType<{ className?: string }>>
  > = {
    [SocialPlatform.website]: Globe,
    [SocialPlatform.github]: GithubSvg,
    [SocialPlatform.x]: XSvg,
    [SocialPlatform.instagram]: InstagramSvg,
    [SocialPlatform.threads]: ThreadsSvg,
    [SocialPlatform.linkedin]: LinkedInSvg,
  };
  const Icon = platformMap[platform];
  if (!Icon) return null;
  return <Icon className="size-8 md:size-4" />;
};

interface UserInfoCardProps {
  name: string;
  professionalTitle?: string;
  publicEmail?: string | null;
  customId?: string;
  location?: string;
  selfIntroduction?: string;
  photoURL?: string;
  socialLinks?: ISocialLinks;
  personalSlogan?: string;
  connectionsCount?: number | null;
  followersCount?: number;
  hideConnectionsCount?: boolean;
  recentPracticeCount?: number;
  commonCirclesCount?: number | null;
  isOwnProfile?: boolean;
  isAuthenticated?: boolean;
  targetUserId?: string;
}

/**
 * 用戶個人資訊卡片組件
 */
export function UserInfoCard({
  name,
  professionalTitle,
  publicEmail,
  customId,
  location,
  selfIntroduction,
  photoURL,
  socialLinks,
  personalSlogan,
  connectionsCount,
  followersCount,
  hideConnectionsCount,
  recentPracticeCount,
  commonCirclesCount,
  isOwnProfile = false,
  isAuthenticated = false,
  targetUserId,
}: UserInfoCardProps) {
  const t = useTranslations("user_profile");
  const { errorMessage } = useServerErrorMessage();
  const isMobile = useIsMobile();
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

  // 複製文字到剪貼簿的處理函數
  const handleCopy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("contact_copied_clipboard"));
    } catch {
      toast.error(t("copy_failed"));
    }
  }, []);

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
  }, [targetUserId, currentIsFollowing, errorMessage]);

  const handleConnect = useCallback(async () => {
    if (!targetUserId) return;

    intentRef.current = "";
    const result = await openInfoDialog({
      title: t("conn_request_title"),
      content: (
        <div className="p-4">
          <p className="text-sm text-gray-600 mb-3">{t("conn_request_hint")}</p>
          <textarea
            className="w-full border border-gray-300 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-teal-400"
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
  }, [targetUserId, openInfoDialog, errorMessage]);

  // 按照定義的順序將物件轉換為陣列並分離有圖示和沒有圖示的連結
  const socialLinksArray = socialLinks
    ? SOCIAL_PLATFORM_ORDER.map((platform) => ({
        platform,
        value: socialLinks[platform],
      }))
        .filter((item): item is { platform: SocialPlatformType; value: string } =>
          Boolean(item.value)
        )
        .map(({ platform, value }) => ({ platform, value }))
    : [];

  // 社群連結由使用者輸入：只有 http(s) 網址做成可點圖示；帳號名稱等其他值改列在下方文字區、可複製（f2e#963）
  const isIconLink = ({ platform, value }: { platform: SocialPlatformType; value: string }) =>
    PLATFORMS_WITH_ICON.includes(platform) && Boolean(toSafeHttpUrl(value));
  const linksWithIcon = socialLinksArray.filter(isIconLink);
  const linksWithoutIcon = socialLinksArray.filter((link) => !isIconLink(link));

  const hasSocialLinks = linksWithIcon.length > 0 || linksWithoutIcon.length > 0;

  // 是否顯示 Connect/Follow 按鈕（用 client-side hook 判斷，避免 SSR cookie 問題）
  const showConnectionButtons = clientIsAuthenticated && !clientIsOwnProfile;
  const showConnectionsCount = !hideConnectionsCount && typeof connectionsCount === "number";

  const moreContent = (
    <>
      {/* About Me - 使用 MarkdownRenderer 渲染，未填寫時隱藏 */}
      {selfIntroduction && (
        <MarkdownRenderer
          source={selfIntroduction}
          className="text-xs text-text-dark mb-4 md:mb-3 prose prose-xs max-w-none"
        />
      )}

      {publicEmail && (
        <a
          href={`mailto:${encodeURIComponent(publicEmail).replaceAll("%40", "@")}`}
          className="mb-3 inline-flex max-w-full items-center gap-2 text-xs text-text-dark underline underline-offset-2"
        >
          <Mail aria-hidden="true" className="size-4 shrink-0" />
          <span className="break-all">{publicEmail}</span>
        </a>
      )}

      {/* 社群媒體連結 */}
      {hasSocialLinks && (
        <div className="space-y-3 md:space-y-2">
          {/* 有圖示的連結 - 橫向排列 */}
          {linksWithIcon.length > 0 && (
            <div className="flex items-center gap-3 md:gap-2">
              {linksWithIcon.map(({ platform, value }) => {
                const icon = getSocialIcon(platform);
                const href = toSafeHttpUrl(value);
                if (!icon || !href) return null;
                return (
                  <Button
                    key={platform}
                    variant="ghost"
                    size="icon"
                    asChild
                    className="size-8 md:size-4"
                    aria-label={t("social_link_aria", {
                      platform: getPlatformDisplayName(platform, t("platform_website")),
                    })}
                  >
                    <CustomLink
                      href={href}
                      prefetch={false}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {icon}
                    </CustomLink>
                  </Button>
                );
              })}
            </div>
          )}

          {/* 沒有圖示的連結 - 垂直排列 */}
          {linksWithoutIcon.length > 0 && (
            <div className="flex flex-col gap-2">
              {linksWithoutIcon.map(({ platform, value }) => {
                const platformName = getPlatformDisplayName(platform, t("platform_website"));
                if (!value) return null;

                return (
                  <div key={platform} className="flex items-center gap-2 text-xs text-text-dark">
                    <p className="border-r border-text-dark pr-2">{platformName}</p>
                    <Button
                      variant="link"
                      className="h-auto p-0 text-xs text-text-dark"
                      animation="none"
                      onClick={() => handleCopy(value)}
                    >
                      {value}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="relative bg-white rounded-2xl p-6 mb-6">
      {/* 編輯按鈕 - 自己的頁面 */}
      {clientIsOwnProfile && (
        <CustomLink
          href="/settings/public-info"
          prefetch={false}
          className="absolute top-5 right-5 z-10 size-10 flex items-center justify-center rounded-full bg-[#F4F6F6] text-text-dark/60 hover:text-text-dark transition-colors"
          aria-label={t("edit_profile_title")}
        >
          <Pencil className="size-[18px]" />
        </CustomLink>
      )}
      {/* 頭像和基本資訊 */}
      <div className="flex items-center md:items-start gap-4">
        <Avatar className="size-24 shrink-0">
          <AvatarImage src={photoURL} alt={name} className="bg-very-light-gray" />
          <AvatarFallback className="bg-very-light-gray text-text-dark text-xl">
            {name.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="mb-3">
            <h2 className="text-[22px] font-medium mb-1 text-bg-dark truncate">{name}</h2>
            {professionalTitle && (
              <p className="text-sm text-text-dark mb-1 break-words">{professionalTitle}</p>
            )}
            {customId && <p className="text-sm text-text-dark/60 mb-1">@{customId}</p>}
            {/* Headline (personalSlogan) - 未填寫時不顯示 */}
            {personalSlogan && <p className="text-sm text-text-dark mb-1">{personalSlogan}</p>}
            {location && (
              <div className="flex items-center gap-2">
                <MapPin className="size-4.5 text-text-dark" />
                <p className="text-xs text-text-dark">{location}</p>
              </div>
            )}
          </div>

          {/* Connections & Followers 數量 */}
          {(showConnectionsCount || followersCount !== undefined) && (
            <div className="flex items-center gap-4 mb-3 text-xs text-text-dark">
              {showConnectionsCount && (
                <div className="flex items-center gap-1">
                  <Users className="size-3.5" />
                  <span>
                    <span className="font-medium">{connectionsCount}</span> Connections
                  </span>
                </div>
              )}
              {followersCount !== undefined && (
                <div className="flex items-center gap-1">
                  <span>
                    <span className="font-medium">{followersCount}</span> Followers
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 近 7 天實踐次數 */}
          {recentPracticeCount !== undefined && (
            <p className="text-xs text-text-dark mb-3">
              {t("recent_practice_count", { count: recentPracticeCount })}
            </p>
          )}

          {/* 共同 Circle 數量 - 僅在已登入且非自己的頁面，且 commonCirclesCount > 0 */}
          {isAuthenticated &&
            !isOwnProfile &&
            commonCirclesCount != null &&
            commonCirclesCount > 0 && (
              <p className="text-xs text-text-dark mb-3">
                {t("common_circles_count", { count: commonCirclesCount })}
              </p>
            )}

          {!isMobile && moreContent}
        </div>
      </div>
      {isMobile && <div className="mt-4">{moreContent}</div>}

      {/* 關注 / 請求連結 按鈕 - 已登入且非自己的頁面 */}
      {showConnectionButtons && (
        <div className="flex gap-3 mt-5">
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
              {connectionStatus === "connected"
                ? t("conn_status_connected")
                : connectionStatus === "pending"
                  ? t("conn_status_pending")
                  : t("conn_request_title")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useLocale } from "@daodao/i18n";
import { useRouter } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { toast } from "@daodao/ui/components/sonner";
import { type ReactNode, useMemo, useState } from "react";
import { mutate as globalMutate } from "swr";
import { NotificationType } from "@/constants/notification-type";
import type { NotificationApiItem } from "@/hooks/use-notifications";
import {
  acceptConnectionRequest,
  ignoreConnectionRequest,
  markAllNotificationsRead,
  markNotificationRead,
  useNotifications,
} from "@/hooks/use-notifications";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
import { apiItemToDisplay } from "@/utils/notification-display";
import { buildNotificationDeepLink } from "@/utils/notification-link";
import type { INotificationData } from "./notification-item";
import { NotificationItem } from "./notification-item";

// ============================================================================
// Helpers
// ============================================================================

// ============================================================================
// Section Component
// ============================================================================

interface NotificationSectionProps {
  title: string;
  /** 顯示在區塊標題同一行右側的操作 */
  action?: ReactNode;
  notifications: INotificationData[];
  onConnectAgree: (id: string) => void;
  onConnectReject: (id: string) => void;
  onClick: (notification: INotificationData) => void;
}

function NotificationSection({
  title,
  action,
  notifications,
  onConnectAgree,
  onConnectReject,
  onClick,
}: NotificationSectionProps) {
  if (notifications.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-text-dark py-2">{title}</p>
        {action}
      </div>
      <div className="flex flex-col gap-1">
        {notifications.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onConnectAgree={onConnectAgree}
            onConnectReject={onConnectReject}
            onClick={onClick}
          />
        ))}
      </div>
    </section>
  );
}

// ============================================================================
// Main Component
// ============================================================================

// 讓所有 /api/v1/notifications 相關的 SWR cache 都失效（list + bell 不同 key）
const revalidateAllNotifications = () =>
  globalMutate(
    (key: unknown) => Array.isArray(key) && key[1] === "/api/v1/notifications",
    undefined,
    { revalidate: true }
  );

export function NotificationList() {
  const t = useTranslations("app_product");
  const { errorMessage } = useServerErrorMessage();
  const locale = useLocale();
  const router = useRouter();
  const { data, isLoading } = useNotifications();
  const [localOverrides, setLocalOverrides] = useState<Record<string, Partial<INotificationData>>>(
    {}
  );

  const apiItems = useMemo(
    () =>
      ((data?.data?.notifications ?? []) as unknown as NotificationApiItem[])
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data?.data?.notifications]
  );
  const notifications: INotificationData[] = apiItems.map((item) => {
    const base = apiItemToDisplay(item, locale);
    return { ...base, ...(localOverrides[base.id] ?? {}) };
  });

  const handleConnectAgree = async (id: string) => {
    const item = apiItems.find((n) => String(n.id) === id);
    const connectionRequestId = item?.connectionRequestId;

    setLocalOverrides((prev) => ({
      ...prev,
      [id]: { type: NotificationType.connectAgree },
    }));

    try {
      if (connectionRequestId) {
        await acceptConnectionRequest(connectionRequestId);
      }
      const n = notifications.find((n) => n.id === id);
      if (n) {
        toast.success(t("notifications_connect_accepted_toast", { name: n.actor.name }));
      }
      revalidateAllNotifications();
    } catch (err) {
      setLocalOverrides((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      toast.error(errorMessage(err, t("operation_failed_retry")));
    }
  };

  const handleConnectReject = async (id: string) => {
    const item = apiItems.find((n) => String(n.id) === id);
    const connectionRequestId = item?.connectionRequestId;
    const n = notifications.find((n) => n.id === id);

    setLocalOverrides((prev) => ({
      ...prev,
      [id]: { type: NotificationType.connectRejected },
    }));

    try {
      if (connectionRequestId) {
        await ignoreConnectionRequest(connectionRequestId);
      }
      toast.success(t("notifications_connect_ignored_toast", { name: n?.actor.name ?? "" }));
      revalidateAllNotifications();
    } catch (err) {
      setLocalOverrides((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      toast.error(errorMessage(err, t("operation_failed_retry")));
    }
  };

  const handleClick = (notification: INotificationData) => {
    // Open the destination before background read/cache requests can delay navigation.
    const apiItem = apiItems.find((n) => String(n.id) === notification.id);
    if (apiItem) {
      const link = buildNotificationDeepLink(apiItem);
      if (link) router.push(link);
    }

    if (!notification.isRead) {
      setLocalOverrides((prev) => ({
        ...prev,
        [notification.id]: { isRead: true },
      }));
      void markNotificationRead(Number(notification.id))
        .catch(() => {})
        .then(() => revalidateAllNotifications())
        .catch(() => {});
    }
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead().catch(() => {});
    // 同時讓 list 和 bell 的 SWR cache 都失效（兩者用不同 params，key 不同）
    await revalidateAllNotifications();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-1">
        {[...Array(5)].map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
          <div key={i} className="bg-white rounded h-[76px] animate-pulse" />
        ))}
      </div>
    );
  }

  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-dark/50">
        <p className="text-base">{t("notifications_empty")}</p>
      </div>
    );
  }

  const latest = notifications.filter((n) => !n.isRead);
  const earlier = notifications.filter((n) => n.isRead);
  const hasUnread = latest.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <NotificationSection
        title={t("notifications_latest")}
        action={
          hasUnread && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-text-dark/60 hover:text-text-dark"
              onClick={handleMarkAllRead}
            >
              {t("notifications_mark_all_read")}
            </Button>
          )
        }
        notifications={latest}
        onConnectAgree={handleConnectAgree}
        onConnectReject={handleConnectReject}
        onClick={handleClick}
      />
      <NotificationSection
        title={t("notifications_earlier")}
        notifications={earlier}
        onConnectAgree={handleConnectAgree}
        onConnectReject={handleConnectReject}
        onClick={handleClick}
      />
    </div>
  );
}

import { useTranslations } from "@daodao/i18n";

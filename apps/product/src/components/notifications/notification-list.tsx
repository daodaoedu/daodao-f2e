"use client";

import { getNotifications, selectChatRoomList, useMyChatRooms } from "@daodao/api";
import { useAuthContext } from "@daodao/auth";
import { useLocale } from "@daodao/i18n";
import { useRouter } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { toast } from "@daodao/ui/components/sonner";
import { useMemo, useState } from "react";
import { mutate as globalMutate } from "swr";
import { NotificationType } from "@/constants/notification-type";
import { useInboxWorkspaces } from "@/hooks/use-inbox-workspaces";
import type { NotificationApiItem } from "@/hooks/use-notifications";
import {
  acceptConnectionRequest,
  ignoreConnectionRequest,
  markAllNotificationsRead,
  markNotificationRead,
  useNotifications,
} from "@/hooks/use-notifications";
import { getInboxRoomOrganization, InboxScope, inboxHref } from "@/lib/inbox-workspace";
import {
  confirmNotificationRead,
  getNotificationWorkspace,
  isNotificationInScope,
  notificationHistoryKey,
} from "@/lib/notification-workspace";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
import { apiItemToDisplay } from "@/utils/notification-display";
import { buildNotificationDeepLink } from "@/utils/notification-link";
import { InboxWorkspaceTabs } from "../layout/inbox-workspace-tabs";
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
  notifications: INotificationData[];
  onConnectAgree: (id: string) => void;
  onConnectReject: (id: string) => void;
  onClick: (notification: INotificationData) => void;
}

function NotificationSection({
  title,
  notifications,
  onConnectAgree,
  onConnectReject,
  onClick,
}: NotificationSectionProps) {
  if (notifications.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <p className="text-sm text-text-dark py-2">{title}</p>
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
  const { user } = useAuthContext();
  const chatRooms = useMyChatRooms();
  const query = useNotifications();
  // 首頁邊界或存取權限改變時，舊頁游標和進行中的請求不能再接到新的清單。
  const key = notificationHistoryKey(
    user?.id,
    selectChatRoomList(chatRooms.data).items,
    query.data?.data?.nextCursor
  );
  return <NotificationHistory key={key} chatRooms={chatRooms} query={query} />;
}

function NotificationHistory({
  chatRooms,
  query,
}: {
  chatRooms: ReturnType<typeof useMyChatRooms>;
  query: ReturnType<typeof useNotifications>;
}) {
  const t = useTranslations("app_product");
  const { errorMessage } = useServerErrorMessage();
  const locale = useLocale();
  const router = useRouter();
  const { data, isLoading, error, mutate } = query;
  const workspace = useInboxWorkspaces();
  const rooms = selectChatRoomList(chatRooms.data).items;
  const scope = workspace.organization ? (workspace.scope ?? InboxScope.personal) : InboxScope.all;
  const [extraNotifications, setExtraNotifications] = useState<NotificationApiItem[]>([]);
  const [olderCursor, setOlderCursor] = useState<string | null>();
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [localOverrides, setLocalOverrides] = useState<Record<string, Partial<INotificationData>>>(
    {}
  );

  const apiItems = useMemo(() => {
    const firstPage = (data?.data?.notifications ?? []) as unknown as NotificationApiItem[];
    const unique = new Map(extraNotifications.map((item) => [item.id, item]));
    for (const item of firstPage) unique.set(item.id, item);
    return [...unique.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [data?.data?.notifications, extraNotifications]);
  const nextCursor = olderCursor === undefined ? data?.data?.nextCursor : olderCursor;
  const organizationByRoom = new Map(
    rooms.map((room) => [room.id, getInboxRoomOrganization(room, workspace.cohortOrganizations)])
  );
  const resolveWorkspace = (item: NotificationApiItem) =>
    getNotificationWorkspace(item, workspace.cohortOrganizations, organizationByRoom);
  const notifications: INotificationData[] = apiItems.flatMap((item) => {
    const attribution = resolveWorkspace(item);
    if (!isNotificationInScope(scope, attribution, workspace.organization?.id)) return [];

    const base = apiItemToDisplay(item, locale);
    const organization = workspace.organizations.find(({ id }) => id === attribution);
    const workspaceLabel =
      workspace.organization && attribution === InboxScope.personal
        ? t("inbox_scope_personal")
        : organization?.name;
    return [{ ...base, ...(localOverrides[base.id] ?? {}), workspaceLabel }];
  });

  async function loadOlder() {
    if (!nextCursor || isLoadingOlder) return;
    setIsLoadingOlder(true);
    try {
      const result = await getNotifications({ cursor: nextCursor });
      if (result.error || !result.data) throw new Error("Failed to load older notifications");
      setExtraNotifications((current) => [
        ...current,
        ...(result.data.data.notifications as unknown as NotificationApiItem[]),
      ]);
      setOlderCursor(result.data.data.nextCursor ?? null);
    } catch (err) {
      toast.error(errorMessage(err, t("inbox_load_failed")));
    } finally {
      setIsLoadingOlder(false);
    }
  }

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

  const handleClick = async (notification: INotificationData) => {
    // mark as read
    if (!notification.isRead) {
      try {
        const id = await confirmNotificationRead(notification.id, markNotificationRead);
        setLocalOverrides((prev) => ({
          ...prev,
          [id]: { ...prev[id], isRead: true },
        }));
      } catch (err) {
        toast.error(errorMessage(err, t("operation_failed_retry")));
      }
      await revalidateAllNotifications();
    }

    // navigate
    const apiItem = apiItems.find((n) => String(n.id) === notification.id);
    if (apiItem) {
      const link = buildNotificationDeepLink(apiItem);
      const organizationId = resolveWorkspace(apiItem);
      if (link)
        router.push(
          typeof organizationId === "number" && apiItem.entityType === "chat_message"
            ? inboxHref(link, InboxScope.lighthouse, organizationId, true)
            : link
        );
    }
  };

  const handleMarkAllRead = async () => {
    if (scope === InboxScope.all) {
      try {
        const response = await markAllNotificationsRead();
        if (response.error) throw response.error;
        setLocalOverrides((prev) => ({
          ...prev,
          ...Object.fromEntries(notifications.map(({ id }) => [id, { ...prev[id], isRead: true }])),
        }));
      } catch (err) {
        toast.error(errorMessage(err, t("operation_failed_retry")));
      }
    } else {
      const results = await Promise.allSettled(
        notifications
          .filter((item) => !item.isRead)
          .map((item) => confirmNotificationRead(item.id, markNotificationRead))
      );
      const read = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : []
      );
      setLocalOverrides((prev) => ({
        ...prev,
        ...Object.fromEntries(read.map((id) => [id, { ...prev[id], isRead: true }])),
      }));
      if (results.some(({ status }) => status === "rejected"))
        toast.error(t("operation_failed_retry"));
    }
    // 同時讓 list 和 bell 的 SWR cache 都失效（兩者用不同 params，key 不同）
    await revalidateAllNotifications();
  };

  const workspaceTabs = (
    <InboxWorkspaceTabs path="/notifications" scope={scope} workspace={workspace} allowAll />
  );

  if (
    isLoading ||
    workspace.isLoading ||
    (workspace.organization && !chatRooms.data && !chatRooms.error)
  ) {
    return (
      <div className="flex flex-col gap-1">
        {[...Array(5)].map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
          <div key={i} className="bg-white rounded h-[76px] animate-pulse" />
        ))}
      </div>
    );
  }

  if (error || workspace.error || (workspace.organization && chatRooms.error)) {
    return (
      <div className="space-y-4">
        {workspaceTabs}
        <p role="alert" className="text-sm text-[#456B68]">
          {t("inbox_load_failed")}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            workspace.retry();
            void Promise.allSettled([mutate(), chatRooms.mutate()]);
          }}
        >
          {t("inbox_retry")}
        </Button>
      </div>
    );
  }

  const latest = notifications.filter((n) => !n.isRead);
  const earlier = notifications.filter((n) => n.isRead);
  const hasUnread = latest.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">{t("nav_notifications")}</h1>
      {workspaceTabs}
      {notifications.length === 0 && (
        <p className="py-10 text-center text-sm text-[#456B68]">{t("notifications_empty")}</p>
      )}
      {hasUnread && (
        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-text-dark/60 hover:text-text-dark"
            onClick={handleMarkAllRead}
          >
            {t(
              workspace.organization && scope !== InboxScope.all
                ? "inbox_mark_visible_read"
                : "notifications_mark_all_read"
            )}
          </Button>
        </div>
      )}

      <NotificationSection
        title={t("notifications_latest")}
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
      {nextCursor && (
        <Button
          type="button"
          variant="outline"
          className="self-center"
          disabled={isLoadingOlder}
          onClick={() => void loadOlder()}
        >
          {t(isLoadingOlder ? "loading" : "inbox_load_older")}
        </Button>
      )}
    </div>
  );
}

import { useTranslations } from "@daodao/i18n";

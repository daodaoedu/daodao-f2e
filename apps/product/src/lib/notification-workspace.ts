import type { NotificationApiItem } from "@/hooks/use-notifications";
import { buildNotificationDeepLink } from "@/utils/notification-link";
import { InboxScope, type InboxScopeType } from "./inbox-workspace";

type NotificationWorkspaceType = typeof InboxScope.personal | number | undefined;

const personalEntityTypes = new Set([
  "user",
  "connection",
  "feedback",
  "roadmap_item",
  "persona_answer",
]);

export function getNotificationWorkspace(
  item: NotificationApiItem,
  cohortOrganizations: ReadonlyMap<number, number>,
  roomOrganizations: ReadonlyMap<number, number | undefined>
): NotificationWorkspaceType {
  if (personalEntityTypes.has(item.entityType)) return InboxScope.personal;

  if (item.entityType === "cohort" && /^[1-9]\d*$/.test(item.entityId)) {
    return cohortOrganizations.get(Number(item.entityId));
  }

  if (item.entityType === "chat_message") {
    const link = buildNotificationDeepLink(item);
    const roomId = link?.match(/^\/messages\/(\d+)$/)?.[1];
    if (roomId) return roomOrganizations.get(Number(roomId));
  }

  return undefined;
}

export function isNotificationInScope(
  scope: InboxScopeType,
  attribution: NotificationWorkspaceType,
  organizationId?: number
): boolean {
  if (scope === InboxScope.all) return true;
  if (scope === InboxScope.personal) return attribution === InboxScope.personal;
  return organizationId !== undefined && attribution === organizationId;
}

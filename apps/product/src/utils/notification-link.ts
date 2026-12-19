import type { NotificationApiItem } from "@/hooks/use-notifications";

/**
 * 使用者頁路徑：有設 customId 用 customId，否則 fallback 到 id（UUID）。
 * `/users/[identifier]` 兩種都能開，UUID 版會再 redirect 到 customId 版。
 */
export function getUserProfilePath(user: {
  id?: string | null;
  customId?: string | null;
}): string | null {
  const identifier = user.customId || user.id;
  return identifier ? `/users/${identifier}` : null;
}

/** 通知點擊後要導向的站內路徑；無對應頁面時回傳 null */
export function buildNotificationDeepLink(item: NotificationApiItem): string | null {
  if (item.type === "CohortMemberRemoved") return null;
  if (
    ["CohortInvitation", "CohortInviteEmailMismatch", "WishLinked", "RoadmapShipped"].includes(
      item.type
    )
  ) {
    if (!item.url) return null;
    try {
      const url = new URL(item.url, "https://app.daodao.so");
      if (url.protocol !== "https:" || !["app.daodao.so", "app-dev.daodao.so"].includes(url.host))
        return null;
      if (url.username || url.password || url.search || url.hash) return null;
      const pathPattern =
        item.type === "CohortInvitation"
          ? /^\/(?:en\/|zh-TW\/)?cohorts\/join\/[A-Za-z0-9_-]+$/
          : item.type === "CohortInviteEmailMismatch"
            ? // 邀請信箱不同（daodao#619）：導到該場次的燈塔名單頁
              /^\/(?:en\/|zh-TW\/)?lighthouse\/programs\/\d+\/cohorts\/\d+\/roster$/
            : /^\/(?:en\/|zh-TW\/)?roadmap$/;
      const validPath = pathPattern.test(url.pathname);
      return validPath ? url.pathname.replace(/^\/(?:en|zh-TW)(?=\/)/, "") : null;
    } catch {
      return null;
    }
  }
  const extId = item.entityId;

  switch (item.entityType) {
    case "chat_message":
      if (!item.url) return null;
      try {
        const url = new URL(item.url, "https://app.daodao.so");
        if (
          url.protocol !== "https:" ||
          !["app.daodao.so", "app-dev.daodao.so"].includes(url.host) ||
          url.username ||
          url.password ||
          url.search ||
          url.hash ||
          !/^\/(?:en\/|zh-TW\/)?messages\/\d+$/.test(url.pathname)
        ) {
          return null;
        }
        return url.pathname.replace(/^\/(?:en|zh-TW)(?=\/)/, "");
      } catch {
        return null;
      }
    case "comment":
      if (extId && item.checkinId) return `/practices/${extId}/check-ins/${item.checkinId}`;
      return extId ? `/practices/${extId}` : null;
    case "practice":
      if (extId && item.checkinId) return `/practices/${extId}/check-ins/${item.checkinId}`;
      return extId ? `/practices/${extId}` : null;
    case "checkin":
      if (extId && item.checkinId) return `/practices/${extId}/check-ins/${item.checkinId}`;
      return extId ? `/practices/${extId}` : null;
    case "user":
    case "connection":
      return getUserProfilePath(item.actor);
    case "buddy_request":
      return extId ? `/practices/${extId}` : null;
    case "persona_answer":
      // 跟其他帶 url 的通知一樣只接受站內網址，避免 router.push 導到外部網站（daodao#1330）
      if (!item.url) return null;
      try {
        const url = new URL(item.url, "https://app.daodao.so");
        if (
          url.protocol !== "https:" ||
          !["app.daodao.so", "app-dev.daodao.so"].includes(url.host) ||
          url.username ||
          url.password
        ) {
          return null;
        }
        return url.pathname.replace(/^\/(?:en|zh-TW)(?=\/)/, "") + url.search;
      } catch {
        return null;
      }
    case "feedback":
      // 團隊回覆了錯誤回報（daodao#451 AC-07）：進「我的回報」並捲到該則
      return extId && /^\d+$/.test(extId)
        ? `/settings/bug-report/mine?report=${extId}`
        : "/settings/bug-report/mine";
    default:
      return null;
  }
}

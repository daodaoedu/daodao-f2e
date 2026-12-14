import { describe, expect, it } from "vitest";
import { InboxScope } from "../inbox-workspace";
import { getNotificationWorkspace, isNotificationInScope } from "../notification-workspace";

const cohorts = new Map([[30, 16]]);
const rooms = new Map([
  [10, 16],
  [11, 17],
]);

describe("notification workspace", () => {
  it.each([
    ["user", "123", undefined, InboxScope.personal, true, false],
    ["connection", "123", undefined, InboxScope.personal, true, false],
    ["chat_message", "100", "/messages/10", 16, false, true],
    ["chat_message", "100", "/en/messages/11", 17, false, false],
    ["cohort", "30", undefined, 16, false, true],
    ["cohort", "31", undefined, undefined, false, false],
    ["cohort", "3e1", undefined, undefined, false, false],
    ["chat_message", "100", "/messages/99", undefined, false, false],
    ["chat_message", "100", "https://example.com/messages/10", undefined, false, false],
    ["practice", "30", undefined, undefined, false, false],
    ["checkin", "30", undefined, undefined, false, false],
    ["unknown", "123", undefined, undefined, false, false],
  ])("classifies %s with ID %s and link %s", (entityType, entityId, url, expected, personal, lighthouse) => {
    const attribution = getNotificationWorkspace(
      {
        id: 1,
        type: "Example",
        priority: "P2",
        isRead: false,
        aggregationCount: 1,
        createdAt: "2026-12-14T00:00:00Z",
        actor: { id: "person", name: "Person" },
        entityType,
        entityId,
        url,
      },
      cohorts,
      rooms
    );

    expect(attribution).toBe(expected);
    expect(isNotificationInScope(InboxScope.all, attribution, 16)).toBe(true);
    expect(isNotificationInScope(InboxScope.personal, attribution, 16)).toBe(personal);
    expect(isNotificationInScope(InboxScope.lighthouse, attribution, 16)).toBe(lighthouse);
  });

  it("keeps unknown notifications out of Lighthouse when no organization is selected", () => {
    expect(isNotificationInScope(InboxScope.lighthouse, undefined)).toBe(false);
  });
});

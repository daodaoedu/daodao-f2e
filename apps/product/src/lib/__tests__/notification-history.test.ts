import { describe, expect, it } from "vitest";
import { confirmNotificationRead, notificationHistoryKey } from "../notification-workspace";

describe("notification history", () => {
  const access = notificationHistoryKey("a", [{ id: 12 }, { id: 41 }]);
  it("discards loaded pages on room revocation, replacement or account change", () => {
    expect(notificationHistoryKey("a", [{ id: 12 }])).not.toBe(access);
    expect(notificationHistoryKey("a", [{ id: 12 }, { id: 42 }])).not.toBe(access);
    expect(notificationHistoryKey("b", [{ id: 12 }, { id: 41 }])).not.toBe(access);
  });
  it("invalidates the old last page when polling shifts the first page boundary", () => {
    const rooms = [{ id: 12 }];
    expect(notificationHistoryKey("a", rooms, "after-22")).not.toBe(
      notificationHistoryKey("a", rooms, "after-21")
    );
    expect(notificationHistoryKey("a", rooms, null)).not.toBe(
      notificationHistoryKey("a", rooms, "after-21")
    );
  });
  it("retains loaded pages when activity only changes room order", () => {
    expect(notificationHistoryKey("a", [{ id: 41 }, { id: 12 }])).toBe(access);
  });
  it("does not acknowledge read when the server returns an error", async () => {
    const error = { code: "NOT_FOUND" };
    await expect(confirmNotificationRead("91", async () => ({ error }))).rejects.toBe(error);
  });
  it("does not acknowledge read when offline", async () => {
    await expect(
      confirmNotificationRead("91", async () => {
        throw new Error("offline");
      })
    ).rejects.toThrow("offline");
  });
  it("acknowledges the requested notification after success", async () => {
    const requested: number[] = [];
    const result = await confirmNotificationRead("91", async (id) => {
      requested.push(id);
      return {};
    });
    expect(requested).toEqual([91]);
    expect(result).toBe("91");
  });
});

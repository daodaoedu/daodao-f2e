import { describe, expect, it } from "vitest";
import type { StoredUser } from "../../types";
import { hasSensitiveCachedFields, restoreCachedUser, toCachedUserInfo } from "../user-info-cache";

const fullUser: StoredUser = {
  id: "42",
  customId: "island-kid",
  email: "someone@example.com",
  name: "小島",
  photoUrl: "https://cdn.example/avatar.png",
  roles: ["admin"],
  permissions: ["survey:delete"],
};

describe("user info localStorage cache (daodao-f2e#775)", () => {
  it("persists only display fields, never email, roles or permissions", () => {
    const serialized = JSON.stringify(toCachedUserInfo(fullUser));
    expect(serialized).not.toContain("someone@example.com");
    expect(serialized).not.toContain("admin");
    expect(serialized).not.toContain("survey:delete");
    expect(JSON.parse(serialized)).toEqual({
      id: "42",
      customId: "island-kid",
      name: "小島",
      photoUrl: "https://cdn.example/avatar.png",
    });
  });

  it("restores a legacy entry without trusting its cached roles or email", () => {
    const legacy = JSON.parse(JSON.stringify(fullUser));
    expect(hasSensitiveCachedFields(legacy)).toBe(true);
    expect(restoreCachedUser(legacy)).toEqual({
      id: "42",
      customId: "island-kid",
      email: null,
      name: "小島",
      photoUrl: "https://cdn.example/avatar.png",
      roles: [],
      permissions: [],
    });
  });

  it("treats the compact format as clean and rejects entries without a user id", () => {
    expect(hasSensitiveCachedFields(toCachedUserInfo(fullUser))).toBe(false);
    expect(restoreCachedUser(undefined)).toBeNull();
    expect(restoreCachedUser("42")).toBeNull();
    expect(restoreCachedUser({ name: "no id", roles: ["admin"] })).toBeNull();
    expect(restoreCachedUser({ id: { nested: true } })).toBeNull();
  });
});

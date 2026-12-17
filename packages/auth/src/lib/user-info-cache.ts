import type { StoredUser } from "../types";

/**
 * localStorage 只放「重新整理後先畫出頭像與名稱」需要的顯示欄位。
 * email、roles、permissions 只從 /api/v1/auth/me 取得並留在記憶體，
 * 避免同源腳本（XSS、第三方 script）直接從 localStorage 讀走身份資料（daodao-f2e#775）。
 */
export type CachedUserInfo = Pick<StoredUser, "id" | "customId" | "name" | "photoUrl">;

export function toCachedUserInfo(user: StoredUser): CachedUserInfo {
  return {
    id: user.id,
    customId: user.customId ?? null,
    name: user.name ?? null,
    photoUrl: user.photoUrl ?? null,
  };
}

/**
 * 從 localStorage 讀回快取的使用者。舊版本寫入的資料可能還帶 email／roles／permissions，
 * 這裡一律丟掉，只還原顯示欄位；權限要等 /auth/me 回來才給。
 */
export function restoreCachedUser(raw: unknown): StoredUser | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const id = value.id;
  if ((typeof id !== "string" && typeof id !== "number") || id === "") return null;
  const optionalString = (field: unknown) => (typeof field === "string" ? field : null);
  return {
    id: String(id),
    customId: optionalString(value.customId),
    email: null,
    name: optionalString(value.name),
    photoUrl: optionalString(value.photoUrl),
    roles: [],
    permissions: [],
  };
}

/** 舊格式快取還帶著敏感欄位時回傳 true，呼叫端應改寫成精簡格式。 */
export function hasSensitiveCachedFields(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return false;
  return ["email", "roles", "permissions"].some((field) => field in (raw as object));
}

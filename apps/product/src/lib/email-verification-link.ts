/**
 * Email 驗證連結（daodao-server#205）
 *
 * 驗證信連結是 `/auth/verify-email#token=<token>`：fragment 不會送到任何 server，
 * 也不會出現在 Referer，所以 token 不會留在 proxy／CDN／nginx 存取紀錄。
 * 頁面讀出 token 後立刻從網址列移除，再以 POST body 送給 server 驗證。
 *
 * 舊版連結（server GET /api/v1/auth/verify-email?token=）驗證後會導回
 * `/auth/verify-email?status=&message=`，頁面仍沿用 query 顯示結果。
 */

/**
 * 驗證頁路徑（含語系前綴）。頁面載入到 JS 移除 fragment 之間網址帶著 token，
 * 分析腳本會先執行並讀取網址，所以這頁不載入分析腳本（比照組織邀請頁）。
 */
export const EMAIL_VERIFICATION_PATH = /^\/(?:(?:en|zh-TW)\/)?auth\/verify-email$/;

export type VerificationStatus = "success" | "error";

export type VerificationMessage =
  | "verified"
  | "already_verified"
  | "missing_token"
  | "invalid_token"
  | "user_not_found"
  | "verification_failed"
  | "unknown_error";

export interface VerificationOutcome {
  status: VerificationStatus;
  message: VerificationMessage;
}

/** 從 `location.hash` 讀出驗證 token；沒有時回傳 null。 */
export function readVerificationTokenFromHash(hash: string): string | null {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const token = params.get("token");
  return token ? token : null;
}

/** 去掉 fragment 後的網址（給 history.replaceState，讓 token 不留在網址列與瀏覽紀錄）。 */
export function urlWithoutFragment(location: { pathname: string; search: string }): string {
  return `${location.pathname}${location.search}`;
}

/**
 * 驗證完成後的網址：結果寫進 `?status=&message=`、不含 fragment。
 * token 已從網址移除，重新整理頁面時靠 query 顯示同樣的結果。
 */
export function urlWithOutcome(
  location: { pathname: string; search: string },
  outcome: VerificationOutcome
): string {
  const params = new URLSearchParams(location.search);
  params.set("status", outcome.status);
  params.set("message", outcome.message);
  return `${location.pathname}?${params.toString()}`;
}

/** 把 POST /api/v1/auth/verify-email 的結果轉成頁面顯示用的狀態。 */
export function classifyVerifyEmailResult(httpStatus: number, body: unknown): VerificationOutcome {
  if (httpStatus === 200) {
    const status = (body as { data?: { status?: unknown } } | undefined)?.data?.status;
    return {
      status: "success",
      message: status === "already_verified" ? "already_verified" : "verified",
    };
  }
  if (httpStatus === 400) return { status: "error", message: "invalid_token" };
  if (httpStatus === 404) return { status: "error", message: "user_not_found" };
  return { status: "error", message: "unknown_error" };
}

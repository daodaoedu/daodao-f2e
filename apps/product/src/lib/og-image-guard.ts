/**
 * /api/og-image 的輸入上限與對外請求頻率限制（daodao-f2e#901）。
 *
 * 只限制「快取沒命中、真的要對外抓網頁」的請求；命中快取的回應不計次。
 * 這是單一 Next.js process 內的記憶體計數，作為第一道防線；
 * 多實例或 CDN 層的限流仍需在 nginx／Cloudflare 設定。
 */

export const MAX_OG_TARGET_URL_LENGTH = 2048;

export interface FixedWindowLimiter {
  /** 計一次；超過上限時回傳需等待的秒數，未超過回傳 0。 */
  hit: (key: string, now?: number) => number;
  reset: () => void;
}

export function createFixedWindowLimiter({
  limit,
  windowMs,
  maxKeys = 10_000,
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
}): FixedWindowLimiter {
  const windows = new Map<string, { start: number; count: number }>();

  return {
    hit(key, now = Date.now()) {
      let entry = windows.get(key);
      if (!entry || now - entry.start >= windowMs) {
        if (!entry && windows.size >= maxKeys) {
          // 清掉過期的視窗；仍然滿了就淘汰最舊的 key，避免記憶體無限成長
          for (const [k, v] of windows) if (now - v.start >= windowMs) windows.delete(k);
          if (windows.size >= maxKeys) {
            const oldest = windows.keys().next().value;
            if (oldest !== undefined) windows.delete(oldest);
          }
        }
        entry = { start: now, count: 0 };
        windows.delete(key);
        windows.set(key, entry);
      }
      if (entry.count >= limit) {
        return Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000));
      }
      entry.count += 1;
      return 0;
    },
    reset() {
      windows.clear();
    },
  };
}

/**
 * 取得呼叫端 IP。nginx 以 $remote_addr 覆寫 X-Real-IP（daodao-infra nginx/snippets/proxy-headers.conf），
 * 經 Cloudflare 代理時改用 CF-Connecting-IP；都沒有才退回 X-Forwarded-For 第一段。
 */
export function getClientKey(headers: Headers): string {
  const candidates = [
    headers.get("cf-connecting-ip"),
    headers.get("x-real-ip"),
    headers.get("x-forwarded-for")?.split(",")[0],
  ];
  for (const value of candidates) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed.slice(0, 64);
  }
  return "unknown";
}

/** 每個來源每分鐘最多 20 次對外抓取。 */
export const ogFetchPerClientLimiter = createFixedWindowLimiter({ limit: 20, windowMs: 60_000 });
/** 整個 process 每分鐘最多 300 次對外抓取，偽造來源標頭也繞不過。 */
export const ogFetchGlobalLimiter = createFixedWindowLimiter({ limit: 300, windowMs: 60_000 });

/** 依序檢查單一來源與全域上限；回傳需等待秒數（0 代表放行）。 */
export function checkOgFetchAllowed(clientKey: string, now = Date.now()): number {
  const perClient = ogFetchPerClientLimiter.hit(clientKey, now);
  if (perClient > 0) return perClient;
  return ogFetchGlobalLimiter.hit("global", now);
}

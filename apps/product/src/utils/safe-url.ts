/**
 * 使用者提供的網址在畫面上使用前的過濾。
 * 只接受絕對的 http(s) 網址；`javascript:`、`data:`、相對路徑等一律丟掉。
 */
export function toSafeHttpUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!/^https?:\/\//i.test(trimmed)) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
    if (!parsed.hostname) return undefined;
    return trimmed;
  } catch {
    return undefined;
  }
}

const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtube-nocookie.com",
  "www.youtube-nocookie.com",
]);
const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID = /^\d+$/;
const VIMEO_HASH = /^[A-Za-z0-9]+$/;

function youtubeEmbed(id: string | null | undefined): string | undefined {
  return id && YOUTUBE_ID.test(id) ? `https://www.youtube.com/embed/${id}` : undefined;
}

/**
 * 把影片網址轉成可內嵌的播放器網址。
 * 只支援 YouTube 與 Vimeo 的單一影片；iframe src 一律由影片 ID 重組，不直接沿用使用者輸入。
 * 無法辨識（其他網站、頻道頁、非 https）時回傳 undefined，呼叫端改顯示一般外部連結。
 */
export function toVideoEmbedUrl(value: string | null | undefined): string | undefined {
  const safe = toSafeHttpUrl(value);
  if (!safe) return undefined;
  const url = new URL(safe);
  if (url.protocol !== "https:") return undefined;
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") return youtubeEmbed(segments[0]);

  if (YOUTUBE_HOSTS.has(host)) {
    if (segments[0] === "watch") return youtubeEmbed(url.searchParams.get("v"));
    if (["embed", "shorts", "live"].includes(segments[0] ?? "")) return youtubeEmbed(segments[1]);
    return undefined;
  }

  if (VIMEO_HOSTS.has(host)) {
    const [id, hash] = host === "player.vimeo.com" ? [segments[1], undefined] : segments;
    if (host === "player.vimeo.com" && segments[0] !== "video") return undefined;
    if (!id || !VIMEO_ID.test(id)) return undefined;
    const h = host === "player.vimeo.com" ? url.searchParams.get("h") : hash;
    return h && VIMEO_HASH.test(h)
      ? `https://player.vimeo.com/video/${id}?h=${h}`
      : `https://player.vimeo.com/video/${id}`;
  }

  return undefined;
}

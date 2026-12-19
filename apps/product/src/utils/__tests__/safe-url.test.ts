import { describe, expect, it } from "vitest";
import { toSafeHttpUrl, toVideoEmbedUrl } from "../safe-url";

describe("toSafeHttpUrl", () => {
  it.each([
    "https://example.com/path?q=1",
    "http://example.com",
  ])("keeps http(s) link %s", (url) => {
    expect(toSafeHttpUrl(url)).toBe(url);
  });

  it("trims surrounding whitespace from an http(s) link", () => {
    expect(toSafeHttpUrl("  https://example.com/a \n")).toBe("https://example.com/a");
  });

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    " JavaScript:alert(1)",
    "\n\tjavascript:alert(1)",
    "\u0000javascript:alert(1)",
    "\u001fjavascript:alert(1)",
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "data:text/html;base64,PHNjcmlwdD4=",
    "vbscript:msgbox(1)",
    "//evil.example.com",
    "/relative/path",
    "not a url",
    "",
    null,
    undefined,
  ])("drops non-http(s) value %s", (url) => {
    expect(toSafeHttpUrl(url)).toBeUndefined();
  });
});

describe("toVideoEmbedUrl", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ"],
    [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PLUBjAOpijtLl6hr2mKJ8yk_KhUlVTpX9o",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
    ],
    ["https://youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ"],
    ["https://m.youtube.com/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=abc", "https://www.youtube.com/embed/dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ"],
    ["https://www.youtube.com/shorts/dQw4w9WgXcQ", "https://www.youtube.com/embed/dQw4w9WgXcQ"],
    [
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
    ],
    ["https://vimeo.com/123456789", "https://player.vimeo.com/video/123456789"],
    [
      "https://vimeo.com/123456789/abcdef1234",
      "https://player.vimeo.com/video/123456789?h=abcdef1234",
    ],
    ["https://player.vimeo.com/video/123456789", "https://player.vimeo.com/video/123456789"],
  ])("embeds known video %s", (url, embed) => {
    expect(toVideoEmbedUrl(url)).toBe(embed);
  });

  it.each([
    // 不在白名單的網站，一律不內嵌
    "https://evil.example.com/fake-login",
    "https://youtube.com.evil.example.com/watch?v=dQw4w9WgXcQ",
    "https://evil.example.com/?u=https://www.youtube.com/embed/dQw4w9WgXcQ",
    // 白名單網域但不是單一影片（頻道頁無法內嵌）
    "https://www.youtube.com/@SITCONtw/featured",
    "https://www.youtube.com/watch?v=short",
    // 非 https
    "http://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "javascript:alert(1)",
    "",
    null,
    undefined,
  ])("does not embed %s", (url) => {
    expect(toVideoEmbedUrl(url)).toBeUndefined();
  });
});

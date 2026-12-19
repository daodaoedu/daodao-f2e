import type { SpaceBlockType } from "@daodao/api";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@daodao/i18n", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@daodao/ui/components/markdown-renderer", () => ({ default: () => null }));

import { SpaceBlockView } from "../space-block-view";

// 空間發起人可以把任意字串存成連結；成員與公開頁訪客點下去不能執行腳本（f2e#963）
const UNSAFE_URLS = [
  "javascript:alert(1)",
  "JAVASCRIPT:alert(1)",
  "  javascript:alert(1)",
  "\u0001javascript:alert(1)",
  "java\tscript:alert(1)",
  "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
  "vbscript:msgbox(1)",
];

const SAFE_URLS = ["https://docs.google.com/document/d/abc", "http://example.com/page"];

function baseBlock(overrides: Partial<SpaceBlockType>): SpaceBlockType {
  return {
    id: 1,
    blockType: "resources",
    title: "",
    body: null,
    position: 0,
    isPinned: false,
    publishStatus: "published",
    scheduledAt: null,
    links: [],
    events: [],
    ...overrides,
  };
}

function resourcesBlock(url: string): SpaceBlockType {
  return baseBlock({
    blockType: "resources",
    links: [{ id: 1, name: "課程講義", url, isNameCustomized: true, practices: [] }],
  });
}

function calendarBlock(url: string): SpaceBlockType {
  return baseBlock({
    blockType: "calendar",
    events: [
      {
        id: 1,
        title: "第一次線上聚會",
        startDate: "2026-09-01",
        endDate: null,
        startTime: null,
        endTime: null,
        location: null,
        url,
      },
    ],
  });
}

function hrefsOf(block: SpaceBlockType): string[] {
  const html = renderToStaticMarkup(createElement(SpaceBlockView, { block }));
  return [...html.matchAll(/href="([^"]*)"/g)].map((match) => match[1] ?? "");
}

describe("SpaceBlockView link safety", () => {
  describe.each([
    ["resources link", resourcesBlock],
    ["calendar event url", calendarBlock],
  ])("%s", (_name, makeBlock) => {
    it.each(UNSAFE_URLS)("does not render %j as a clickable href", (url) => {
      expect(hrefsOf(makeBlock(url))).toEqual([]);
    });

    it.each(SAFE_URLS)("keeps %s clickable", (url) => {
      expect(hrefsOf(makeBlock(url))).toEqual([url]);
    });
  });

  it("still shows the resource name when its url is unsafe", () => {
    const html = renderToStaticMarkup(
      createElement(SpaceBlockView, { block: resourcesBlock("javascript:alert(1)") })
    );
    expect(html).toContain("課程講義");
  });
});

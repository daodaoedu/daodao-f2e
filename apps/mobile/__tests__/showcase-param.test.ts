import { describe, expect, it } from "vitest";
import { parseShowcaseParam } from "../utils/showcase-param";

const valid = {
  id: "p-123",
  title: "每天讀書 30 分鐘",
  status: "active",
  privacy_status: "public",
  practice_action: "讀書",
  start_date: "2026-11-01",
  end_date: null,
  user: { id: "u-1", name: "小明", photo_url: null },
  frequency_min_days: 3,
  frequency_max_days: 5,
  session_duration_minutes: 30,
};

describe("parseShowcaseParam（靈感 tab 帶進實踐頁的 showcaseData）", () => {
  it("合法且 id 與路由一致時回傳實踐資料", () => {
    const result = parseShowcaseParam(JSON.stringify(valid), "p-123");
    expect(result?.title).toBe("每天讀書 30 分鐘");
    expect(result?.user?.name).toBe("小明");
  });

  it("沒有帶參數時回傳 null（走正常頁面）", () => {
    expect(parseShowcaseParam(undefined, "p-123")).toBeNull();
    expect(parseShowcaseParam("", "p-123")).toBeNull();
  });

  it("不是 JSON 時不丟例外，回傳 null", () => {
    expect(() => parseShowcaseParam("{not json", "p-123")).not.toThrow();
    expect(parseShowcaseParam("{not json", "p-123")).toBeNull();
  });

  it("JSON 格式不符（缺標題、型別錯、非物件）時回傳 null", () => {
    const { title: _omit, ...noTitle } = valid;
    expect(parseShowcaseParam(JSON.stringify(noTitle), "p-123")).toBeNull();
    expect(parseShowcaseParam(JSON.stringify({ ...valid, status: "hacked" }), "p-123")).toBeNull();
    expect(parseShowcaseParam(JSON.stringify({ ...valid, user: { id: 1 } }), "p-123")).toBeNull();
    expect(parseShowcaseParam("null", "p-123")).toBeNull();
    expect(parseShowcaseParam("[]", "p-123")).toBeNull();
    expect(parseShowcaseParam('"text"', "p-123")).toBeNull();
  });

  it("資料裡的實踐 id 和網址上的實踐不一致時回傳 null", () => {
    expect(parseShowcaseParam(JSON.stringify(valid), "other-id")).toBeNull();
  });

  it("超長字串直接忽略", () => {
    const huge = JSON.stringify({ ...valid, title: "x".repeat(50_000) });
    expect(parseShowcaseParam(huge, "p-123")).toBeNull();
  });
});

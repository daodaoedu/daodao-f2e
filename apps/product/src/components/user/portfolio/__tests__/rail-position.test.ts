import { describe, expect, it } from "vitest";
import { railStickyTop } from "../rail-position";

describe("railStickyTop", () => {
  it("右欄放得進視窗時沿用 CSS 的 sticky top", () => {
    expect(railStickyTop(960, 400)).toBe("");
    // 剛好放得下：88 + 848 + 24 = 960
    expect(railStickyTop(960, 848)).toBe("");
  });

  it("右欄比視窗高時以底部黏住，底緣停在視窗內 24px", () => {
    // 960 - 1200 - 24 = -264：往上捲 264px 後底部才固定，所有內容都捲得到
    expect(railStickyTop(960, 1200)).toBe("-264px");
    expect(railStickyTop(960, 849)).toBe("87px");
  });
});

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * daodao-f2e#827／#859 regression guard。
 *
 * 正式環境不留 debug 用的 `console.log`：曾把使用者的偏好設定、打卡內容印在瀏覽器 console。
 * 錯誤處理請用 `console.error`／`console.warn`，不在這個檢查範圍。
 */
const SRC = path.resolve(__dirname, "..");
const CONSOLE_LOG = /\bconsole\.log\s*\(/g;

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      return name === "node_modules" || name === "__tests__" ? [] : walk(full);
    }
    return /\.(ts|tsx)$/.test(name) ? [full] : [];
  });

/** 去掉註解，避免 JSDoc 範例被誤判 */
const stripComments = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const countConsoleLog = (source: string): number =>
  stripComments(source).match(CONSOLE_LOG)?.length ?? 0;

describe("判定規則", () => {
  it("程式碼裡的 console.log 會被抓到", () => {
    expect(countConsoleLog(`console.log("Check-in data:", data);`)).toBe(1);
    expect(countConsoleLog(`if (x) {\n  console.log(checkInId);\n}`)).toBe(1);
  });

  it("console.error／console.warn 與註解裡的範例不算", () => {
    expect(countConsoleLog(`console.error("儲存失敗", error);`)).toBe(0);
    expect(countConsoleLog(`console.warn("deprecated");`)).toBe(0);
    expect(countConsoleLog(`/**\n * console.log(result);\n */`)).toBe(0);
    expect(countConsoleLog(`// console.log(values);`)).toBe(0);
  });
});

describe("apps/product/src 不留 debug console.log", () => {
  it("沒有任何檔案呼叫 console.log", () => {
    const offenders = walk(SRC)
      .filter((file) => countConsoleLog(readFileSync(file, "utf8")) > 0)
      .map((file) => path.relative(SRC, file));
    expect(offenders).toEqual([]);
  });
});

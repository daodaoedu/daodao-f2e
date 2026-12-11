import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// 網站靜態站（daodao.so、blog-dev）由 docker/ 底下的 nginx 設定直接送出回應 header。
const dockerDir = path.resolve(__dirname, "../../../../docker");

const nginxConfigs = readdirSync(dockerDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(dockerDir, entry.name, "nginx.conf"))
  .filter((file) => {
    try {
      readFileSync(file);
      return true;
    } catch {
      return false;
    }
  });

/** 取出設定檔中實際生效的 add_header（忽略註解），回傳 [name, value] */
function addHeaders(file: string): Array<[string, string]> {
  return readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.replace(/#.*$/, "").trim())
    .map((line) => line.match(/^add_header\s+(\S+)\s+"([^"]*)"/))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match): [string, string] => [(match[1] ?? "").toLowerCase(), match[2] ?? ""]);
}

describe("nginx 安全 header", () => {
  it("找得到 production 與 blog-dev 的 nginx 設定", () => {
    const names = nginxConfigs.map((file) => path.basename(path.dirname(file)));
    expect(names).toEqual(expect.arrayContaining(["production", "blog-dev"]));
  });

  it.each(
    nginxConfigs.map((file) => [path.relative(dockerDir, file), file])
  )("%s 不送已淘汰的 X-XSS-Protection", (_label, file) => {
    const names = addHeaders(file).map(([name]) => name);
    expect(names).not.toContain("x-xss-protection");
  });

  it.each(["production", "blog-dev"])("%s 仍保留原有的安全 header", (env) => {
    const headers = addHeaders(path.join(dockerDir, env, "nginx.conf"));
    expect(headers).toEqual(
      expect.arrayContaining([
        ["x-frame-options", "SAMEORIGIN"],
        ["x-content-type-options", "nosniff"],
      ])
    );
  });

  it("blog-dev 仍保留禁止索引與不快取 header", () => {
    const headers = addHeaders(path.join(dockerDir, "blog-dev", "nginx.conf"));
    expect(headers).toEqual(
      expect.arrayContaining([
        ["x-robots-tag", "noindex, nofollow"],
        ["cache-control", "no-store, no-transform"],
      ])
    );
  });
});

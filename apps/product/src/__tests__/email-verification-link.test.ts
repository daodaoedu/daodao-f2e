import { describe, expect, it } from "vitest";
import {
  classifyVerifyEmailResult,
  readVerificationTokenFromHash,
  urlWithOutcome,
  urlWithoutFragment,
} from "../lib/email-verification-link";

// daodao-server#205：驗證信 token 放在網址 fragment（#token=），
// 瀏覽器不會把 fragment 送到 server、也不會帶進 Referer；頁面讀出後 POST 給 server。
describe("readVerificationTokenFromHash", () => {
  it("reads the token from the fragment", () => {
    expect(readVerificationTokenFromHash("#token=eyJhbGci.payload.sig")).toBe(
      "eyJhbGci.payload.sig"
    );
  });

  it("decodes a percent-encoded token", () => {
    expect(readVerificationTokenFromHash("#token=a%2Bb%3D")).toBe("a+b=");
  });

  it.each([
    "",
    "#",
    "#token=",
    "#other=1",
    "#token",
  ])("returns null when there is no token (%s)", (hash) => {
    expect(readVerificationTokenFromHash(hash)).toBeNull();
  });
});

describe("urlWithoutFragment", () => {
  it("keeps path and query but drops the token fragment", () => {
    expect(urlWithoutFragment({ pathname: "/zh-TW/auth/verify-email", search: "?a=1" })).toBe(
      "/zh-TW/auth/verify-email?a=1"
    );
  });
});

// 驗證完重新整理頁面時，token 已從網址移除；結果要寫進 query，才不會變成「發生錯誤」
describe("urlWithOutcome", () => {
  it("records the result in the query and drops the fragment", () => {
    expect(
      urlWithOutcome(
        { pathname: "/zh-TW/auth/verify-email", search: "" },
        { status: "success", message: "verified" }
      )
    ).toBe("/zh-TW/auth/verify-email?status=success&message=verified");
  });

  it("replaces an earlier result and keeps unrelated query params", () => {
    expect(
      urlWithOutcome(
        {
          pathname: "/auth/verify-email",
          search: "?email=a%40b.c&status=error&message=unknown_error",
        },
        { status: "success", message: "already_verified" }
      )
    ).toBe("/auth/verify-email?email=a%40b.c&status=success&message=already_verified");
  });
});

describe("classifyVerifyEmailResult", () => {
  it("treats a fresh verification as verified", () => {
    expect(classifyVerifyEmailResult(200, { success: true, data: { status: "verified" } })).toEqual(
      {
        status: "success",
        message: "verified",
      }
    );
  });

  it("treats an already verified address as success", () => {
    expect(
      classifyVerifyEmailResult(200, { success: true, data: { status: "already_verified" } })
    ).toEqual({
      status: "success",
      message: "already_verified",
    });
  });

  it("maps an invalid or expired token to invalid_token", () => {
    expect(classifyVerifyEmailResult(400, { success: false })).toEqual({
      status: "error",
      message: "invalid_token",
    });
  });

  it("maps a missing account to user_not_found", () => {
    expect(classifyVerifyEmailResult(404, { success: false })).toEqual({
      status: "error",
      message: "user_not_found",
    });
  });

  it.each([0, 429, 500, 503])("maps anything else (%s) to unknown_error", (status) => {
    expect(classifyVerifyEmailResult(status, undefined)).toEqual({
      status: "error",
      message: "unknown_error",
    });
  });
});

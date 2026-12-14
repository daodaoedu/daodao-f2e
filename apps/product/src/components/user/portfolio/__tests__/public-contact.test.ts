import { describe, expect, it } from "vitest";
import { publicProfileUrl, resolveContact } from "../public-contact";

describe("portfolio email privacy", () => {
  it("offers only a valid, explicitly public email for copying", () => {
    const email = "Owner+work@example.org";
    expect(resolveContact("available", email)).toEqual({ kind: "available", email });
  });

  it("omits the envelope only for an explicitly empty email", () => {
    expect(resolveContact("empty", null)).toEqual({ kind: "empty" });
  });

  it.each([
    ["private", null],
    ["private", "private@example.org"],
    ["empty", "private@example.org"],
    ["empty", undefined],
    ["empty", ""],
    ["available", undefined],
    ["available", null],
    ["available", ""],
    ["available", "invalid"],
    ["available", "private@example.org\nother@example.org"],
    ["available", " name@example.org "],
    [undefined, "private@example.org"],
    [undefined, undefined],
    ["unknown", "private@example.org"],
  ])("withholds address for status %s and value %s", (status, email) => {
    expect(resolveContact(status, email)).toEqual({ kind: "private" });
  });
});

describe("portfolio share link", () => {
  it.each([
    "/users/abc",
    "/en/users/abc",
    "/zh-TW/users/%E5%B3%B6",
  ])("retains the resolved public path %s and removes transient state", (path) => {
    const url = new URL(`https://example.org${path}?preview=1&source=owner#services`);
    expect(publicProfileUrl(url)).toBe(`https://example.org${path}`);
  });
});

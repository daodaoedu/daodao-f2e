import { describe, expect, it } from "vitest";
import { isPrivacyOnlyEdit, prepareContactUpdate } from "../utils/public-info-privacy";

describe("App contact edits", () => {
  const values = {
    isEmailPublic: true,
    hideConnectionsCount: false,
    x: "ftp://legacy.test/name",
    contactEmail: "invalid-legacy-email",
    personalUrl: "old link",
    instagram: "",
    linkedin: "",
    github: "",
    threads: "",
  };
  const messages = { x: "Invalid X URL", contactEmail: "Invalid email" };

  it.each([
    "ftp://x.com/user",
    "javascript:alert(1)",
    "https://",
    "x.com/user",
    `https://x.com/${"a".repeat(2035)}`,
  ])("rejects invalid or oversized X URL %s", (x) => {
    const result = prepareContactUpdate({ ...values, x }, ["x"], true, messages);
    expect(result.errors).toEqual({ x: messages.x });
  });
  it.each([
    "not-an-address",
    `${"a".repeat(244)}@example.org`,
  ])("rejects invalid or oversized email %s", (contactEmail) => {
    expect(
      prepareContactUpdate({ ...values, contactEmail }, ["contactEmail"], true, messages).errors
    ).toEqual({ contactEmail: messages.contactEmail });
  });
  it("shows both edited field errors at once", () => {
    expect(prepareContactUpdate(values, ["x", "contactEmail"], true, messages).errors).toEqual(
      messages
    );
  });
  it.each([
    "http://x.com/member",
    `https://x.com/${"a".repeat(2034)}`,
    "",
  ])("accepts valid or cleared X links without validating an old address", (x) => {
    const result = prepareContactUpdate({ ...values, x }, ["x"], true, messages);
    expect(result.errors).toEqual({});
    expect(result.contactList).toEqual({ x });
    expect(result.privacyUpdate).toEqual({});
  });
  it.each([
    " work@example.org ",
    `${"a".repeat(243)}@example.org`,
    "  ",
  ])("accepts valid or cleared addresses without validating an old X URL", (contactEmail) => {
    const result = prepareContactUpdate(
      { ...values, contactEmail },
      ["contactEmail"],
      true,
      messages
    );
    expect(result.errors).toEqual({});
    expect(result.privacyUpdate).toEqual({ contactEmail: contactEmail.trim() });
    expect(result.contactList).toBeUndefined();
  });
  it("omits unchanged malformed fields for privacy and unrelated saves", () => {
    expect(prepareContactUpdate(values, ["isEmailPublic"], true, messages)).toEqual({
      privacyUpdate: { isEmailPublic: true },
      errors: {},
    });
    expect(prepareContactUpdate(values, ["name"], true, messages)).toEqual({
      privacyUpdate: {},
      errors: {},
    });
    expect(prepareContactUpdate(values, ["github", "contactEmail"], false, messages)).toEqual({
      privacyUpdate: {},
      contactList: { github: "" },
      errors: {},
    });
  });
});

describe("partial profile saves", () => {
  it("allows the switches and contact address independently of profile completeness", () => {
    expect(isPrivacyOnlyEdit(["isEmailPublic"], false)).toBe(true);
    expect(isPrivacyOnlyEdit(["contactEmail", "hideConnectionsCount"], false)).toBe(true);
    expect(isPrivacyOnlyEdit(["x", "isEmailPublic"], false)).toBe(false);
    expect(isPrivacyOnlyEdit(["hideConnectionsCount"], true)).toBe(false);
    expect(isPrivacyOnlyEdit([], false)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { buildPrivacyUpdate } from "../utils/public-info-privacy";

describe("public profile privacy updates", () => {
  const values = {
    hideConnectionsCount: true,
    isEmailPublic: false,
    contactEmail: "original@example.test",
  };
  it("sends only the edited switch and never stores an unchanged default address", () => {
    expect(buildPrivacyUpdate(values, ["isEmailPublic"], true)).toEqual({ isEmailPublic: false });
    expect(buildPrivacyUpdate(values, ["hideConnectionsCount"], true)).toEqual({
      hideConnectionsCount: true,
    });
    expect(buildPrivacyUpdate(values, ["name"], true)).toEqual({});
  });

  it("preserves explicit clears and independent switch changes together", () => {
    expect(
      buildPrivacyUpdate({ ...values, contactEmail: "  " }, ["contactEmail", "isEmailPublic"], true)
    ).toEqual({
      contactEmail: "",
      isEmailPublic: false,
    });
  });

  it("trims a custom address only for servers with contact email support", () => {
    const input = { ...values, contactEmail: " work@example.test " };
    expect(buildPrivacyUpdate(input, ["contactEmail"], true)).toEqual({
      contactEmail: "work@example.test",
    });
    expect(buildPrivacyUpdate(input, ["contactEmail", "hideConnectionsCount"], false)).toEqual({
      hideConnectionsCount: true,
    });
  });
});

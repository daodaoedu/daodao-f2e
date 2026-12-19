import { describe, expect, it, vi } from "vitest";

const { wrapFetch } = vi.hoisted(() => ({ wrapFetch: vi.fn() }));
vi.mock("../client", () => ({
  getApiBaseUrl: () => "https://api.example.test",
  unauthorizedHandler: { wrapFetch },
}));

import { ApiError } from "../errors";
import { getUserProfileByIdentifier, updateCurrentUserWithFormData } from "../services/user";

describe("updateCurrentUserWithFormData contact email", () => {
  it.each([
    [undefined, null],
    ["", ""],
    ["custom@example.test", "custom@example.test"],
  ])("serializes contactEmail %j as %j", async (contactEmail, expected) => {
    wrapFetch.mockReset();
    wrapFetch.mockResolvedValue(Response.json({ success: true, data: {} }));

    await updateCurrentUserWithFormData({ contactEmail, isEmailPublic: false });

    expect(wrapFetch).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/users/me",
      expect.objectContaining({ method: "PUT" })
    );
    const body = wrapFetch.mock.calls[0]?.[1].body as FormData;
    expect(body.get("contactEmail")).toBe(expected);
    expect(body.get("isEmailPublic")).toBe("false");
  });

  it("rejects an invalid email response and preserves the caller draft and field errors", async () => {
    const draft = Object.freeze({ contactEmail: "not-an-email", isEmailPublic: false });
    const details = [{ path: "contactEmail", message: "Invalid email address" }];
    wrapFetch.mockReset();
    wrapFetch.mockResolvedValue(
      Response.json(
        { error: { code: "VALIDATION_ERROR", message: "Validation failed", details } },
        { status: 400 }
      )
    );

    const result = updateCurrentUserWithFormData(draft);

    await expect(result).rejects.toBeInstanceOf(ApiError);
    await expect(result).rejects.toMatchObject({
      status: 400,
      data: { code: "VALIDATION_ERROR" },
      details,
    });
    expect(wrapFetch).toHaveBeenCalledTimes(1);
    const body = wrapFetch.mock.calls[0]?.[1].body as FormData;
    expect(body.get("contactEmail")).toBe("not-an-email");
    expect(draft).toEqual({ contactEmail: "not-an-email", isEmailPublic: false });
  });

  it("propagates a network failure without clearing or retrying the custom address", async () => {
    const draft = Object.freeze({ contactEmail: "custom@example.test" });
    const networkError = new TypeError("Network unavailable");
    wrapFetch.mockReset();
    wrapFetch.mockRejectedValue(networkError);

    await expect(updateCurrentUserWithFormData(draft)).rejects.toBe(networkError);

    expect(wrapFetch).toHaveBeenCalledTimes(1);
    expect(draft.contactEmail).toBe("custom@example.test");
  });
});

describe("public profile contact privacy", () => {
  it("masks counts in a legacy response with hidden connections", async () => {
    wrapFetch.mockResolvedValueOnce(
      Response.json({ success: true, data: { hideConnectionsCount: true, connectionsCount: 42 } })
    );
    const { data } = await getUserProfileByIdentifier("example");
    expect(data.connectionsCount).toBeNull();
  });

  const address = "visible+work@example.test";
  it.each([
    [undefined, address, "private", null],
    ["private", address, "private", null],
    ["unknown", address, "private", null],
    ["empty", address, "private", null],
    ["empty", null, "empty", null],
    ["available", null, "private", null],
    ["available", "invalid", "private", null],
    ["available", address, "available", address],
  ])("handles status %j and address %j", async (publicEmailStatus, publicEmail, status, expected) => {
    wrapFetch.mockReset();
    wrapFetch.mockResolvedValue(
      Response.json({
        success: true,
        data: {
          id: "example",
          professionalTitle: "Career counsellor",
          hideConnectionsCount: false,
          connectionsCount: 12,
          email: "account@example.test",
          contactEmail: "owner@example.test",
          isEmailPublic: true,
          googleRegistrationEmail: "registration@example.test",
          publicEmailStatus,
          publicEmail,
          contactList: {
            x: "https://x.com/test",
            email: "account@example.test",
            line: "old",
            discord: "old",
            facebook: "old",
          },
        },
      })
    );
    const { data } = await getUserProfileByIdentifier("example");
    expect(data).toMatchObject({
      id: "example",
      professionalTitle: "Career counsellor",
      hideConnectionsCount: false,
      connectionsCount: 12,
    });
    expect(data).not.toHaveProperty("email");
    expect(data).not.toHaveProperty("contactEmail");
    expect(data).not.toHaveProperty("isEmailPublic");
    expect(data).not.toHaveProperty("googleRegistrationEmail");
    expect(data.publicEmail).toBe(expected);
    expect(data.publicEmailStatus).toBe(status);
    expect(data.contactList).toEqual({ x: "https://x.com/test" });
  });
});

describe("profile introduction updates", () => {
  it.each([
    [undefined, null],
    ["", ""],
    ["New introduction", "New introduction"],
  ])("sends an explicit edit and preserves omission for %j", async (selfIntroduction, expected) => {
    wrapFetch.mockReset();
    wrapFetch.mockResolvedValue(Response.json({ success: true, data: {} }));
    await updateCurrentUserWithFormData({ selfIntroduction });
    const body = wrapFetch.mock.calls[0]?.[1].body as FormData;
    expect(body.get("selfIntroduction")).toBe(expected);
  });
});

describe("public profile access", () => {
  it.each([401, 403, 404])("preserves the API refusal status %i", async (status) => {
    wrapFetch.mockReset();
    wrapFetch.mockResolvedValue(Response.json({ success: false }, { status }));
    await expect(getUserProfileByIdentifier("angie")).rejects.toMatchObject({ status });
    expect(wrapFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ cache: "no-store" })
    );
  });
});

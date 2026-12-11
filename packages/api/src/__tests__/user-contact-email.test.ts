import { describe, expect, it, vi } from "vitest";

const { wrapFetch } = vi.hoisted(() => ({ wrapFetch: vi.fn() }));
vi.mock("../client", () => ({
  getApiBaseUrl: () => "https://api.example.test",
  unauthorizedHandler: { wrapFetch },
}));

import { updateCurrentUserWithFormData } from "../services/user";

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
});

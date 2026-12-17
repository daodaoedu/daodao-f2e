import { updateCurrentUserWithFormData } from "@daodao/api";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPublicInfoUpdate } from "../profile-update";
import { publicInfoFormSchema } from "../schema";

describe("Web profile introduction multipart updates", () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    ["Existing introduction", "", ""],
    ["Existing introduction", "Updated introduction", "Updated introduction"],
    [null, "", null],
    ["Existing introduction", "Existing introduction", null],
  ] as const)("submits %j changed to %j", async (initial, selfIntroduction, expected) => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ success: true, data: {} }));
    vi.stubGlobal("fetch", fetchMock);
    const values = publicInfoFormSchema.parse({
      name: "Example",
      customId: "example",
      personalSlogan: "Hello",
      professionalTitle: "",
      isEmailPublic: false,
      contactEmail: "default@example.test",
      selfIntroduction,
    });

    await updateCurrentUserWithFormData(buildPublicInfoUpdate(values, initial));

    const call = fetchMock.mock.calls[0];
    if (!call) throw new Error("Expected a profile update request");
    const [url, init] = call;
    expect(new URL(url).pathname).toBe("/api/v1/users/me");
    expect(init.method).toBe("PUT");
    expect(init.body.get("selfIntroduction")).toBe(expected);
    expect(init.body.has("contactEmail")).toBe(false);
    expect(init.body.has("hideConnectionsCount")).toBe(false);
  });
});

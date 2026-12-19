import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAnonymousPersonaPrompt,
  getAnonymousPractices,
} from "../services/anonymous-participation";

vi.mock("../client", () => ({ getApiBaseUrl: () => "https://api.example.test" }));
afterEach(() => vi.unstubAllGlobals());

describe("anonymous portfolio participation", () => {
  it("never sends credentials or reuses browser cache for either public endpoint", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ success: true, data: [] }))
      .mockResolvedValueOnce(Response.json({ success: true, data: { questions: [] } }));
    vi.stubGlobal("fetch", request);
    await getAnonymousPractices("reader");
    expect(await getAnonymousPersonaPrompt("reader", "zh-TW", 3)).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
    const calls = request.mock.calls.map(([input]) => new Request(input));
    for (const call of calls) {
      expect(call.credentials).toBe("omit");
      expect(call.cache).toBe("no-store");
      expect(call.headers.has("Authorization")).toBe(false);
      expect(call.headers.has("Cookie")).toBe(false);
    }
    expect(calls[0]?.url).toBe("https://api.example.test/api/v1/practices/user/reader?status=all");
    expect(calls[1]?.url).toBe(
      "https://api.example.test/api/v1/persona/profile/reader?locale=zh-TW&exclude=3"
    );
  });
  it("only keeps public practices and completed delayed practices", async () => {
    const visible = { title: "Published", privacyStatus: "public", status: "active" };
    const completed = { title: "Finished", privacyStatus: "delayed", status: "completed" };
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          success: true,
          data: [
            visible,
            completed,
            { privacyStatus: "private" },
            { privacyStatus: "delayed", status: "active" },
            { title: "Unknown" },
          ],
        })
      )
    );
    expect(await getAnonymousPractices("reader")).toEqual([visible, completed]);
  });
  it("discards answers and viewer state even when returned", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json({
          success: true,
          data: {
            viewerIsLocked: false,
            questions: [{ id: 1, prompt: "Why?", answer: { textAnswer: "Private" } }],
          },
        })
      )
    );
    expect(await getAnonymousPersonaPrompt("reader", "en")).toEqual({ id: 1, prompt: "Why?" });
  });
  it("rejects inaccessible data", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => Response.json({ success: false, data: [] }, { status: 403 }))
    );
    await expect(getAnonymousPractices("reader")).rejects.toThrow();
    await expect(getAnonymousPersonaPrompt("reader", "en")).rejects.toThrow();
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAnonymousPersonaPrompt,
  getAnonymousPractices,
  getMemberPractices,
} from "../services/anonymous-participation";

vi.mock("../client", () => ({
  client: { GET: vi.fn() },
  getApiBaseUrl: () => "https://api.example.test",
}));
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
    const url = new URL(calls[0]?.url ?? "");
    expect(url.pathname).toBe("/api/v1/practices/user/reader");
    expect(url.searchParams.get("status")).toBe("all");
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

describe("profile practice counts", () => {
  const first = {
    success: true,
    data: [{ id: "a", privacyStatus: "public" }],
    pagination: { totalPages: 2, hasNext: true },
  };
  const second = {
    success: true,
    data: [
      { id: "b", privacyStatus: "private" },
      { id: "c", privacyStatus: "public" },
    ],
    pagination: { totalPages: 2, hasNext: false },
  };
  it("reads subsequent pages without credentials and filters each page", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(first))
      .mockResolvedValueOnce(Response.json(second));
    vi.stubGlobal("fetch", request);
    expect((await getAnonymousPractices("reader")).map((p) => p.id)).toEqual(["a", "c"]);
    const next = new Request(request.mock.calls[1]?.[0] ?? "");
    expect(next.credentials).toBe("omit");
    expect(new URL(next.url).searchParams.get("page")).toBe("2");
  });
  it("keeps all server-authorized entries for a signed in viewer", async () => {
    const { client } = await import("../client");
    const get = vi.mocked(client.GET);
    get
      .mockResolvedValueOnce({ data: first, response: Response.json(first) })
      .mockResolvedValueOnce({ data: second, response: Response.json(second) });
    expect((await getMemberPractices("reader")).map((p) => p.id)).toEqual(["a", "b", "c"]);
    expect(get).toHaveBeenLastCalledWith(
      "/api/v1/practices/user/{userId}",
      expect.objectContaining({
        params: expect.objectContaining({ query: expect.objectContaining({ page: 2 }) }),
      })
    );
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { activityDetailMetadata, activityListMetadata } from "../seo";

const request = vi.hoisted(() => ({
  host: "app.daodao.so",
  getIndex: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: request.host }),
}));

vi.mock("@daodao/api", () => ({
  getPublicActivityIndex: request.getIndex,
  apiErrorFromBody: (status: number) => new Error(`API status ${status}`),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  request.host = "app.daodao.so";
  request.getIndex.mockReset();
});

describe("public activity indexing", () => {
  it("includes both translated directories and only the canonical detail URLs", () => {
    expect(activityListMetadata("en", "Explore", "Public events", true).alternates).toEqual({
      canonical: "https://app.daodao.so/en/activities",
      languages: {
        "zh-TW": "https://app.daodao.so/activities",
        en: "https://app.daodao.so/en/activities",
      },
    });
    expect(
      activityDetailMetadata(
        { id: 52, displayName: "Reading group", tagline: " ", description: null },
        "Reading group, hosted by Dao Dao.",
        true
      )
    ).toMatchObject({
      title: "Reading group",
      description: "Reading group, hosted by Dao Dao.",
      alternates: { canonical: "https://app.daodao.so/activities/52" },
      openGraph: {
        url: "https://app.daodao.so/activities/52",
        images: [{ url: "https://app.daodao.so/icons/icon-256x256.png" }],
      },
    });
  });

  it("reads the entire public index and picks up removal on the next request", async () => {
    vi.stubEnv("NODE_ENV", "production");
    request.getIndex
      .mockResolvedValueOnce({
        response: { ok: true },
        data: { data: { ids: [2], nextAfterId: 2 } },
      })
      .mockResolvedValueOnce({
        response: { ok: true },
        data: { data: { ids: [71], nextAfterId: null } },
      })
      .mockResolvedValueOnce({
        response: { ok: true },
        data: { data: { ids: [71], nextAfterId: null } },
      });
    const first = await sitemap();
    expect(first.map(({ url }) => url)).toEqual([
      "https://app.daodao.so/activities",
      "https://app.daodao.so/en/activities",
      "https://app.daodao.so/activities/2",
      "https://app.daodao.so/activities/71",
    ]);
    expect(request.getIndex.mock.calls).toEqual([[undefined], [2]]);
    expect((await sitemap()).map(({ url }) => url)).not.toContain(
      "https://app.daodao.so/activities/2"
    );
    expect((await robots()).sitemap).toBe("https://app.daodao.so/sitemap.xml");
  });

  it("disallows indexing and skips all activity reads on a preview host", async () => {
    vi.stubEnv("NODE_ENV", "production");
    request.host = "app-dev.daodao.so";
    expect(await robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    expect(await sitemap()).toEqual([]);
    expect(request.getIndex).not.toHaveBeenCalled();
  });

  it("fails the sitemap response if an index page is unavailable", async () => {
    vi.stubEnv("NODE_ENV", "production");
    request.getIndex
      .mockResolvedValueOnce({
        response: { ok: true },
        data: { data: { ids: [2], nextAfterId: 2 } },
      })
      .mockResolvedValueOnce({ response: { ok: false, status: 503 } });
    await expect(sitemap()).rejects.toThrow("API status 503");
  });
});

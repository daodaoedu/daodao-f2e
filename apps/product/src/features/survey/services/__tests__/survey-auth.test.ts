import { afterEach, describe, expect, it, vi } from "vitest";
import { createSurvey, deleteSurvey, listSurveys, trackPartial, trackView } from "../survey";

const okList = { success: true, data: [], pagination: { total: 0 } };

afterEach(() => {
  vi.unstubAllGlobals();
});

function lastInit(fetchMock: ReturnType<typeof vi.fn>): RequestInit {
  const call = fetchMock.mock.calls.at(-1);
  return (call?.[1] ?? {}) as RequestInit;
}

describe("問卷管理 API 帶登入狀態（#870／#817）", () => {
  it("列出問卷時以 cookie 帶登入狀態", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(okList)));
    vi.stubGlobal("fetch", fetchMock);

    await listSurveys();

    expect(lastInit(fetchMock).credentials).toBe("include");
  });

  it("建立與刪除問卷也帶 cookie", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { id: 1, title: "t", status: "draft", questions: [] },
          })
        )
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await createSurvey({ title: "t", questions: [] } as never).catch(() => undefined);
    expect(lastInit(fetchMock).credentials).toBe("include");

    await deleteSurvey("1");
    expect(lastInit(fetchMock).credentials).toBe("include");
  });

  it("公開問卷的瀏覽／填寫進度紀錄不帶 cookie（匿名計數）", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await trackView("share-1");
    expect(lastInit(fetchMock).credentials).toBe("omit");

    await trackPartial("share-1", "session-1", 2);
    expect(lastInit(fetchMock).credentials).toBe("omit");
  });

  it("公開問卷計數失敗（網路錯誤或 5xx）時不丟錯，填答頁不受影響", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(trackView("share-1")).resolves.toBeUndefined();

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("oops", { status: 500 })));
    await expect(trackPartial("share-1", "session-1", 2)).resolves.toBeUndefined();
  });

  it("不從 localStorage 讀 token 放進 Authorization header", async () => {
    // 模擬瀏覽器裡剛好有人放了 accessToken
    const store = new Map([["accessToken", "leaked-token"]]);
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", { getItem: (key: string) => store.get(key) ?? null });
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(okList)));
    vi.stubGlobal("fetch", fetchMock);

    await listSurveys();

    const headers = new Headers(lastInit(fetchMock).headers);
    expect(headers.get("Authorization")).toBeNull();
  });
});

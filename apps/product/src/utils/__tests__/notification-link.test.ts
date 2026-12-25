import { describe, expect, it } from "vitest";
import type { NotificationApiItem } from "@/hooks/use-notifications";
import { buildNotificationDeepLink, getUserProfilePath } from "../notification-link";

const USER_UUID = "3f6b2c1e-8a4d-4f2b-9c7e-1d2a3b4c5d6e";

function makeItem(overrides: Partial<NotificationApiItem> = {}): NotificationApiItem {
  return {
    id: 1,
    type: "UserFollowed",
    priority: "P2",
    isRead: false,
    aggregationCount: 1,
    createdAt: "2026-10-22T00:00:00Z",
    actor: { id: USER_UUID, name: "小島", customId: "island_kid" },
    entityType: "user",
    entityId: USER_UUID,
    ...overrides,
  };
}

describe("buildNotificationDeepLink — 使用者頁連結（daodao#22）", () => {
  it("關注通知：actor 有 customId 時連到 /users/<customId>", () => {
    expect(buildNotificationDeepLink(makeItem())).toBe("/users/island_kid");
  });

  it("連結通知：actor 有 customId 時連到 /users/<customId>", () => {
    expect(buildNotificationDeepLink(makeItem({ type: "Connect", entityType: "connection" }))).toBe(
      "/users/island_kid"
    );
  });

  it("actor 沒有 customId（null）時 fallback 到 /users/<id>", () => {
    const item = makeItem({ actor: { id: USER_UUID, name: "小島", customId: null } });
    expect(buildNotificationDeepLink(item)).toBe(`/users/${USER_UUID}`);
  });

  it("actor customId 為空字串時 fallback 到 /users/<id>", () => {
    const item = makeItem({ actor: { id: USER_UUID, name: "小島", customId: "" } });
    expect(buildNotificationDeepLink(item)).toBe(`/users/${USER_UUID}`);
  });

  it("actor 沒有 id 也沒有 customId 時不導向", () => {
    const item = makeItem({ actor: { id: "", name: "有人", customId: null } });
    expect(buildNotificationDeepLink(item)).toBeNull();
  });
});

describe("buildNotificationDeepLink — 非使用者類通知不受影響", () => {
  it("打卡通知連到打卡頁", () => {
    const item = makeItem({ type: "Comment", entityType: "comment", entityId: "p1", checkinId: 9 });
    expect(buildNotificationDeepLink(item)).toBe("/practices/p1/check-ins/9");
  });

  it("實踐通知連到實踐頁", () => {
    const item = makeItem({ type: "PracticeFollowed", entityType: "practice", entityId: "p1" });
    expect(buildNotificationDeepLink(item)).toBe("/practices/p1");
  });
});

describe("getUserProfilePath", () => {
  it("優先 customId，否則 id，兩者都沒有回 null", () => {
    expect(getUserProfilePath({ id: USER_UUID, customId: "island_kid" })).toBe("/users/island_kid");
    expect(getUserProfilePath({ id: USER_UUID, customId: undefined })).toBe(`/users/${USER_UUID}`);
    expect(getUserProfilePath({ id: undefined, customId: null })).toBeNull();
  });
});

describe("buildNotificationDeepLink — 群組聊天室通知（daodao#555）", () => {
  const chat = (url: string | undefined) =>
    makeItem({ type: "ChatMessage", entityType: "chat_message", entityId: "99", url });

  it("後端給的正式站、dev 聊天室網址都導到站內聊天室", () => {
    expect(buildNotificationDeepLink(chat("https://app.daodao.so/messages/12"))).toBe(
      "/messages/12"
    );
    expect(buildNotificationDeepLink(chat("https://app-dev.daodao.so/en/messages/12"))).toBe(
      "/messages/12"
    );
  });

  it("外部網域、非聊天室路徑、帶查詢參數或缺網址時沒有目的地", () => {
    expect(buildNotificationDeepLink(chat("https://evil.example/messages/12"))).toBeNull();
    expect(buildNotificationDeepLink(chat("https://app.daodao.so/settings"))).toBeNull();
    expect(buildNotificationDeepLink(chat("https://app.daodao.so/messages/12?x=1"))).toBeNull();
    expect(buildNotificationDeepLink(chat(undefined))).toBeNull();
  });
});

describe("buildNotificationDeepLink — 邀請信箱不同通知（daodao#619）", () => {
  const mismatch = (url: string | undefined) =>
    makeItem({ type: "CohortInviteEmailMismatch", entityType: "cohort", entityId: "8", url });

  it("帶領人點通知會到該場次的名單頁", () => {
    expect(buildNotificationDeepLink(mismatch("/lighthouse/programs/3/cohorts/8/roster"))).toBe(
      "/lighthouse/programs/3/cohorts/8/roster"
    );
    expect(
      buildNotificationDeepLink(
        mismatch("https://app-dev.daodao.so/zh-TW/lighthouse/programs/3/cohorts/8/roster")
      )
    ).toBe("/lighthouse/programs/3/cohorts/8/roster");
  });

  it("外部網域、其他路徑、帶查詢參數或缺網址時沒有目的地", () => {
    expect(
      buildNotificationDeepLink(
        mismatch("https://evil.example/lighthouse/programs/3/cohorts/8/roster")
      )
    ).toBeNull();
    expect(buildNotificationDeepLink(mismatch("/settings"))).toBeNull();
    expect(
      buildNotificationDeepLink(mismatch("/lighthouse/programs/3/cohorts/8/roster?x=1"))
    ).toBeNull();
    expect(buildNotificationDeepLink(mismatch(undefined))).toBeNull();
  });
});

describe("buildNotificationDeepLink — 人物誌回答通知只導向站內（daodao#1330）", () => {
  const answer = (url: string | undefined) =>
    makeItem({ type: "PersonaAnswered", entityType: "persona_answer", entityId: "7", url });

  it("正式站、dev 與站內相對網址導到站內路徑，保留查詢參數", () => {
    expect(buildNotificationDeepLink(answer("https://app.daodao.so/persona/7"))).toBe("/persona/7");
    expect(
      buildNotificationDeepLink(answer("https://app-dev.daodao.so/en/persona/7?answer=3"))
    ).toBe("/persona/7?answer=3");
    expect(buildNotificationDeepLink(answer("/zh-TW/persona/7"))).toBe("/persona/7");
  });

  it("外部網域、協定相對、非 https、帶帳密或缺網址時沒有目的地", () => {
    for (const url of [
      "https://evil.example/persona/7",
      "//evil.example/persona/7",
      "/\\evil.example/persona/7",
      "http://app.daodao.so/persona/7",
      "javascript:alert(1)",
      "data:text/html,hi",
      "https://user:pass@app.daodao.so/persona/7",
      "https://app.daodao.so.evil.example/persona/7",
      undefined,
      "",
    ]) {
      expect(buildNotificationDeepLink(answer(url)), String(url)).toBeNull();
    }
  });
});

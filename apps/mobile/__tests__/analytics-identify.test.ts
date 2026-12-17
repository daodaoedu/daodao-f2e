import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// daodao-f2e#781：登入識別交給第三方 analytics（Firebase / PostHog / Clarity）時
// 只能帶內部 user id，不得帶 email 或姓名。這裡把三個 SDK 換成記錄器，
// 斷言真正交給 SDK 的參數裡找不到 email / name 的哨兵值。

const sdk = vi.hoisted(() => {
  const posthog = { identify: vi.fn(), reset: vi.fn(), capture: vi.fn() };
  const firebase = {
    setAnalyticsCollectionEnabled: vi.fn(async () => undefined),
    setUserId: vi.fn(),
    setUserProperty: vi.fn(),
    setUserProperties: vi.fn(),
  };
  const clarity = { initialize: vi.fn(), setCustomUserId: vi.fn(), setCustomTag: vi.fn() };
  return { posthog, firebase, clarity };
});

vi.mock("expo-constants", () => ({ default: { appOwnership: null } }));
vi.mock("posthog-react-native", () => ({
  default: vi.fn(function PostHogMock() {
    return sdk.posthog;
  }),
}));
vi.mock("@react-native-firebase/app", () => ({ getApps: () => [{ name: "[DEFAULT]" }] }));
vi.mock("@react-native-firebase/analytics", () => ({ default: () => sdk.firebase }));
vi.mock("@microsoft/react-native-clarity", () => sdk.clarity);

const EMAIL = "sentinel-781@example.invalid";
const NAME = "SentinelName781";
const USER_ID = "user-internal-781";
// 模擬呼叫端把整個登入使用者（含 email／姓名）直接丟進 identify 的情況
const loggedInUser = { id: USER_ID, email: EMAIL, name: NAME };

type AnalyticsModuleType = typeof import("../services/analytics");
let analyticsService: AnalyticsModuleType["analyticsService"];

/** 把某個 SDK mock 收到的所有呼叫參數攤平成字串，方便搜尋 PII。 */
const allArgs = (...mocks: ReturnType<typeof vi.fn>[]) =>
  JSON.stringify(mocks.flatMap((mock) => mock.mock.calls));

beforeAll(async () => {
  vi.stubGlobal("__DEV__", false);
  vi.stubEnv("EXPO_PUBLIC_POSTHOG_KEY", "phc_test");
  vi.stubEnv("EXPO_PUBLIC_CLARITY_PROJECT_ID", "clarity_test");
  vi.stubEnv("EXPO_PUBLIC_ENABLE_ANALYTICS", "true");
  ({ analyticsService } = await import("../services/analytics"));
  await analyticsService.initialize();
});

beforeEach(() => {
  for (const group of [sdk.posthog, sdk.firebase, sdk.clarity]) {
    for (const mock of Object.values(group)) mock.mockClear();
  }
});

describe("analyticsService.identify", () => {
  it("does not send email or name to any analytics SDK", () => {
    analyticsService.identify(loggedInUser);

    const sent = allArgs(
      sdk.posthog.identify,
      sdk.firebase.setUserId,
      sdk.firebase.setUserProperty,
      sdk.firebase.setUserProperties,
      sdk.clarity.setCustomUserId,
      sdk.clarity.setCustomTag
    );
    expect(sent).not.toContain(EMAIL);
    expect(sent).not.toContain(NAME);
  });

  it("identifies the user by the internal user id in every SDK", () => {
    analyticsService.identify(loggedInUser);

    expect(sdk.posthog.identify).toHaveBeenCalledTimes(1);
    expect(sdk.posthog.identify.mock.calls[0][0]).toBe(USER_ID);
    expect(sdk.firebase.setUserId).toHaveBeenCalledWith(USER_ID);
    expect(sdk.clarity.setCustomUserId).toHaveBeenCalledWith(USER_ID);
  });

  it("clears email/name user properties persisted by older app versions on login", () => {
    analyticsService.identify(loggedInUser);

    // 舊版已把 email／name 存成 Firebase user property，SDK 會一直附在之後的事件上，
    // 升級後必須主動清成 null 才會停止送出
    expect(sdk.firebase.setUserProperty).toHaveBeenCalledWith("email", null);
    expect(sdk.firebase.setUserProperty).toHaveBeenCalledWith("name", null);
  });

  it("clears the user id in every SDK on logout (reset)", () => {
    analyticsService.identify(loggedInUser);
    analyticsService.reset();

    expect(sdk.posthog.reset).toHaveBeenCalledTimes(1);
    expect(sdk.firebase.setUserId).toHaveBeenLastCalledWith(null);
    expect(sdk.firebase.setUserProperty).toHaveBeenCalledWith("email", null);
    expect(sdk.firebase.setUserProperty).toHaveBeenCalledWith("name", null);
    expect(sdk.clarity.setCustomUserId).toHaveBeenLastCalledWith("");
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getStorage, getStorageKey, getStorageScopes, StorageEnum } from "../storage";

const expectedStorageKeys: Record<keyof typeof StorageEnum, string> = {
  LighthouseDashboardReturn: "_lighthousedashboardreturn",
  ProfileTheme: "_profiletheme",
  Quiz: "_quiz",
  UserInfo: "_userinfo",
  Whitelist: "_whitelist",
  OAuthNonce: "_oauthnonce",
  ManualPracticeDraft: "_manualpracticedraft",
  PracticeWizardDraft: "_practicewizarddraft",
  ActionMaker: "_actionmaker",
  AuthSignal: "_authsignal",
  HomeFeedAnchor: "_homefeedanchor",
  RegistrationFlow: "_registrationflow",
  PwaInstallDismissedAt: "_pwainstalldismissedat",
  LighthouseSidebarCollapsed: "_lighthousesidebarcollapsed",
  LighthouseSampleTemplatesCollapsed: "_lighthousesampletemplatescollapsed",
  LighthouseDemoHidden: "_lighthousedemohidden",
  ChatPinBannerDismissed: "_chatpinbannerdismissed",
  PracticeExpectationHintSeen: "_practiceexpectationhintseen",
};

describe("getStorageKey", () => {
  it.each(
    Object.entries(expectedStorageKeys)
  )("maps %s to its stable browser-storage key", (enumKey, expectedKey) => {
    expect(getStorageKey(StorageEnum[enumKey as keyof typeof StorageEnum])).toBe(expectedKey);
  });
});

describe("StorageEnum", () => {
  it("contains all expected keys", () => {
    expect(Object.keys(StorageEnum)).toEqual(Object.keys(expectedStorageKeys));
  });
});

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
    clear: () => values.clear(),
  };
}

describe("scoped storage", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", createMemoryStorage());
    vi.stubGlobal("sessionStorage", createMemoryStorage());
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps scoped values and the legacy value independent", () => {
    const first = getStorage<string>(StorageEnum.OAuthNonce, "first");
    const second = getStorage<string>(StorageEnum.OAuthNonce, "second");
    const legacy = getStorage<string>(StorageEnum.OAuthNonce);
    first.set("one");
    second.set("two");
    legacy.set("old-client");
    expect(localStorage.getItem("_oauthnonce:first")).toBe('"one"');
    expect(first.get()).toBe("one");
    expect(second.get()).toBe("two");
    legacy.remove();
    expect(getStorageScopes(StorageEnum.OAuthNonce).sort()).toEqual(["first", "second"]);
    first.remove();
    expect(first.get()).toBeUndefined();
    expect(second.get()).toBe("two");
    expect(getStorageScopes(StorageEnum.OAuthNonce)).toEqual(["second"]);
  });

  it("lists only this enum's scoped suffixes in its configured storage", () => {
    getStorage<string>(StorageEnum.OAuthNonce).set("legacy");
    getStorage<string>(StorageEnum.OAuthNonce, "first:child").set("nonce");
    getStorage<string>(StorageEnum.AuthSignal, "other").set("signal");
    getStorage<string>(StorageEnum.Quiz, "session-only").set("quiz");
    sessionStorage.setItem("_oauthnonce:wrong-storage", "null");
    localStorage.setItem("_oauthnonce-extra:wrong-enum", "null");
    localStorage.setItem("_oauthnonce:", "null");
    expect(getStorageScopes(StorageEnum.OAuthNonce)).toEqual(["first:child"]);
    expect(getStorageScopes(StorageEnum.Quiz)).toEqual(["session-only"]);
    expect(localStorage.getItem("_quiz:session-only")).toBeNull();
  });

  it("keeps an empty scope equivalent to the original key", () => {
    getStorage<string>(StorageEnum.OAuthNonce, "").set("legacy");
    expect(getStorage<string>(StorageEnum.OAuthNonce).get()).toBe("legacy");
    expect(getStorageScopes(StorageEnum.OAuthNonce)).toEqual([]);
  });

  it("is a no-op without a browser", () => {
    vi.stubGlobal("window", undefined);
    const storage = getStorage<string>(StorageEnum.OAuthNonce, "first");
    storage.set("ignored");
    expect(storage.get()).toBeUndefined();
    expect(storage.remove()).toBeUndefined();
    expect(getStorageScopes(StorageEnum.OAuthNonce)).toEqual([]);
  });

  it("returns safe defaults when browser storage access is denied", () => {
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("Storage access denied");
      },
    });
    const storage = getStorage<string>(StorageEnum.OAuthNonce, "first");
    expect(storage.get()).toBeUndefined();
    expect(storage.set("ignored")).toBeUndefined();
    expect(storage.remove()).toBeUndefined();
    expect(getStorageScopes(StorageEnum.OAuthNonce)).toEqual([]);
  });

  it("returns no scopes when enumeration is denied", () => {
    vi.stubGlobal("localStorage", {
      get length() {
        throw new Error("Storage enumeration denied");
      },
    });
    expect(getStorageScopes(StorageEnum.OAuthNonce)).toEqual([]);
  });
});

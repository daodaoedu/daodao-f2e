import { describe, expect, it, vi } from "vitest";
import { getStorage, getStorageKey, StorageEnum } from "../storage";

const expectedStorageKeys: Record<keyof typeof StorageEnum, string> = {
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
  ChatPinBannerDismissed: "_chatpinbannerdismissed",
  PracticeExpectationHintSeen: "_practiceexpectationhintseen",
  PracticeSummaryPocCelebrationSeen: "_practicesummarypoccelebrationseen",
  PracticeSummaryPocVisited: "_practicesummarypocvisited",
  PracticeSummaryPocReflection: "_practicesummarypocreflection",
  PracticeSummaryPocShare: "_practicesummarypocshare",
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

it("keeps summary visits in local storage across tabs", () => {
  const setItem = vi.fn();
  const setSessionItem = vi.fn();
  vi.stubGlobal("window", {});
  vi.stubGlobal("localStorage", { setItem });
  vi.stubGlobal("sessionStorage", { setItem: setSessionItem });

  try {
    getStorage<Record<string, true>>(StorageEnum.PracticeSummaryPocVisited).set({
      "practice-1": true,
    });
    expect(setItem).toHaveBeenCalledExactlyOnceWith(
      expectedStorageKeys.PracticeSummaryPocVisited,
      '{"practice-1":true}'
    );
    expect(setSessionItem).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

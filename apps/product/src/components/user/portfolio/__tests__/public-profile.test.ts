import type { UserProfileData } from "@daodao/api";
import { describe, expect, it } from "vitest";
import { projectPublicProfile } from "../public-profile";

const basic = {
  id: "abc",
  name: "Ada",
  professionalTitle: "Old",
  email: "secret",
  contactEmail: "secret",
  isOpenLocation: true,
  locationNameZh: "台北",
  locationNameEn: "Taipei",
  selfIntroduction: "Hi",
};
const data: UserProfileData = {
  id: "abc",
  name: null,
  customId: "ada",
  photoURL: null,
  location: null,
  locationNameEn: null,
  locationNameZh: null,
  selfIntroduction: null,
  personalSlogan: null,
  latestQuizResult: null,
  connectionsCount: 12,
  hideConnectionsCount: true,
  followersCount: 1,
  recentPracticeCount: 0,
  commonCirclesCount: null,
  contactList: { website: "https://example.org" },
  publicEmail: "secret@example.org",
  professionalTitle: null,
};
describe("public projection", () => {
  it("hides the city without explicit consent even on legacy responses", () => {
    for (const isOpenLocation of [false, undefined]) {
      for (const language of ["zh-TW", "en"]) {
        const result = projectPublicProfile(
          { ...basic, isOpenLocation },
          data,
          language,
          "Unknown"
        );
        expect(result?.profile.location).toBeUndefined();
      }
    }
  });
  it("refuses to combine different identities", () => {
    expect(projectPublicProfile(basic, { ...data, id: "other" }, "en", "Unknown")).toBeNull();
  });
  it("strips private fields, hidden counts and cleared titles before serialization", () => {
    const result = projectPublicProfile(basic, data, "zh-TW", "未命名");
    expect(result?.profile).toMatchObject({
      location: "台北",
      connectionsCount: null,
      professionalTitle: null,
      publicEmail: null,
      partner: false,
    });
    expect(JSON.stringify(result)).not.toContain("secret");
  });
  it("uses the current public introduction even when the basic profile is stale", () => {
    expect(
      projectPublicProfile(basic, data, "en", "Unknown")?.profile.introduction
    ).toBeUndefined();
    expect(
      projectPublicProfile(basic, { ...data, selfIntroduction: "New" }, "en", "Unknown")?.profile
        .introduction
    ).toBe("New");
  });
  it("keeps the basic introduction when the profile endpoint omits the field", () => {
    const legacy = { ...data };
    Reflect.deleteProperty(legacy, "selfIntroduction");
    expect(projectPublicProfile(basic, legacy, "en", "Unknown")?.profile.introduction).toBe("Hi");
  });
  it("uses published partner data and never restores a cleared headline", () => {
    const portfolio = {
      partner: true as const,
      services: [{ name: "Office hours", description: "Weekly" }],
      recent: [],
      past: [{ id: 12, title: "Writing", start: "2025-12-10", end: "2025-12-12" }],
      joined: 0,
    };
    const result = projectPublicProfile(
      { ...basic, personalSlogan: "stale" },
      { ...data, headline: null, portfolio },
      "en",
      "Unknown"
    );
    expect(result?.profile).toMatchObject(portfolio);
    expect(result?.profile.slogan).toBeUndefined();
  });
  it("preserves visible zero, localized name and an approved address", () => {
    const result = projectPublicProfile(
      basic,
      {
        ...data,
        connectionsCount: 0,
        hideConnectionsCount: false,
        publicEmailStatus: "available",
        publicEmail: "ada@example.org",
      },
      "en",
      "Unknown"
    );
    expect(result?.profile).toMatchObject({
      name: "Ada",
      identifier: "ada",
      location: "Taipei",
      connectionsCount: 0,
      publicEmail: "ada@example.org",
    });
  });
});

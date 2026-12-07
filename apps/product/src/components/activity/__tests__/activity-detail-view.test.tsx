import type { ActivityDetailType } from "@daodao/api";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { buildActivityPreview } from "@/utils/activity-preview";
import cohortMessages from "../../../../../../packages/i18n/src/locales/zh-TW/cohort.json";
import activityMessages from "../../../../../../packages/i18n/src/locales/zh-TW/explore-activities.json";
import { ActivityDetailView } from "../activity-detail-view";

vi.mock("@daodao/i18n", () => ({
  useTranslations: (namespace: string) => (key: string) => {
    const messages: Record<string, string> =
      namespace === "cohort" ? cohortMessages : activityMessages;
    return messages[key] ?? key;
  },
}));

vi.mock("@daodao/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children?: ReactNode }) =>
    createElement("a", { href }, children),
}));

vi.mock("@daodao/assets", () => ({ DefaultAvatarSvg: () => null }));

const activity = buildActivityPreview(
  {
    displayName: "線上讀書會",
    tagline: "",
    startDate: "2026-12-12",
    endDate: "2026-12-18",
    timezone: "Asia/Taipei",
    interactionModes: ["sync"],
    sessions: [],
    location: "",
    hasMeetingUrl: true,
    feeType: "free",
    feeAmount: "",
    signupMethod: "island_form",
    externalSignupUrl: "",
    templateCount: 1,
  },
  {
    programName: "讀書會",
    programDescription: null,
    organization: { name: "島島阿學", bio: null, externalLink: null },
    host: { userId: null, name: "島島阿學", avatar: null, identifier: null },
    untitledName: "未命名場次",
  },
  "2026-12-07"
);

const meetingUrl = "https://example.com/meeting";

const render = (overrides: Partial<ActivityDetailType> = {}) =>
  renderToStaticMarkup(<ActivityDetailView activity={{ ...activity, ...overrides }} />);

describe("ActivityDetailView location row", () => {
  it("shows the meeting-link hint before joining", () => {
    const html = render({ meetingUrl });
    expect(html).toContain(activityMessages.detail_meeting_link_locked);
    expect(html).not.toContain(activityMessages.detail_location_na);
    expect(html).not.toContain(meetingUrl);
  });

  it("renders the meeting link after joining", () => {
    const html = render({ isJoined: true, meetingUrl });
    expect(html).toContain('href="https://example.com/meeting"');
    expect(html).toContain(cohortMessages.session_schedule_join_online);
    expect(html).not.toContain(activityMessages.detail_location_na);
    expect(html).not.toContain(activityMessages.detail_meeting_link_locked);
  });

  it("shows both venue and meeting link to members of a hybrid activity", () => {
    const html = render({
      isJoined: true,
      meetingUrl,
      interactionModes: ["sync", "physical"],
      location: "台北市大安區",
    });
    expect(html).toContain("台北市大安區");
    expect(html).toContain(meetingUrl);
  });

  it("keeps N/A when neither a venue nor a meeting link is configured", () => {
    expect(render({ hasMeetingUrl: false })).toContain(activityMessages.detail_location_na);
  });
});

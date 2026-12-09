import { describe, expect, it, vi } from "vitest";
import {
  cohortJoinInfoResponseSchema,
  cohortMemberHomeResponseSchema,
  learnerCohortFeedResponseSchema,
  lighthouseActivityResponseSchema,
  lighthouseCoachFeedResponseSchema,
  lighthouseCohortEnrollmentsResponseSchema,
  lighthouseCohortListResponseSchema,
  lighthouseCohortMembersResponseSchema,
  lighthouseDashboardResponseSchema,
  lighthouseFocusResponseSchema,
  lighthouseOrganizationListResponseSchema,
  lighthouseOrganizationMembersResponseSchema,
  lighthouseOutcomeResponseSchema,
  lighthousePreferencesResponseSchema,
  lighthouseProgramListResponseSchema,
  lighthouseTemplatesResponseSchema,
  myCohortsResponseSchema,
} from "../services/cohort";

// Schema tests must run before config generation in a clean CI checkout.
vi.mock("@daodao/config", () => ({
  getRequiredEnv: (key: string) => {
    if (key === "NEXT_PUBLIC_API_URL") return "https://api.example.com";
    throw new Error(`Unexpected config key: ${key}`);
  },
}));

const timestamp = "2026-07-22T08:00:00.000Z";

const organizationSummary = { name: "島島", bio: null, externalLink: null };
const privacy = {
  isPrivate: true,
  checkinDefaultPrivate: false,
  hostCommentDefaultPrivate: false,
};

const validOutcome = {
  cohortId: 20,
  cohort: {
    displayName: "夏季同行",
    programName: "持續行動系列",
    startDate: timestamp,
    endDate: timestamp,
  },
  phase: "in_progress",
  finalizedAt: null,
  overview: { participants: 10, activatedPractices: 8, checkins: 12, comments: 5 },
  ai: {
    platformAvailable: true,
    ownKey: { status: "unset", provider: "gemini", keyLast4: null },
    platformDailyLimit: 3,
    platformUsedToday: 1,
  },
  summary: {
    current: {
      id: 1,
      version: 1,
      source: "platform_ai",
      content: "本期學員穩定行動。",
      provider: "gemini",
      modelName: "gemini-2.5-flash",
      generatedAt: timestamp,
      createdBy: { id: 7, nickname: "教練" },
      createdAt: timestamp,
      isCurrent: true,
    },
    versions: [],
  },
  practiceOutcomes: [
    {
      key: "template:1",
      templateId: 1,
      practiceId: null,
      title: "每日覆盤",
      startDate: "2026-07-01",
      endDate: "2026-07-28",
      participants: 10,
      started: 8,
      completed: 3,
      checkins: 12,
      comments: 5,
    },
  ],
  participantProgress: [
    {
      userId: 7,
      nickname: "小島",
      avatar: null,
      practiceId: 100,
      practiceGroup: "template:1",
      practiceTitle: "每日覆盤",
      practiceStatus: "active",
      progressPercentage: 66.67,
      checkinCount: 6,
      minimumTargetCount: 16,
      receivedCommentCount: 1,
      publishedCommentCount: 0,
      lastActivityAt: timestamp,
    },
  ],
  generatedAt: timestamp,
};

describe("Lighthouse API runtime schemas", () => {
  it("parses an organization list response", () => {
    const result = lighthouseOrganizationListResponseSchema.safeParse({
      success: true,
      data: [
        {
          id: 1,
          name: "島島學習社群",
          bio: "陪伴學習者持續行動",
          externalLink: "https://example.com",
          status: "active",
          approvedBy: 42,
          approvedAt: timestamp,
          timezone: "Asia/Taipei",
          createdAt: timestamp,
          updatedAt: null,
        },
      ],
      timestamp,
    });

    expect(result.success).toBe(true);
  });

  it("rejects an unknown organization status", () => {
    const result = lighthouseOrganizationListResponseSchema.safeParse({
      success: true,
      data: [
        {
          id: 1,
          name: "島島學習社群",
          bio: null,
          externalLink: null,
          status: "pending",
          approvedBy: null,
          approvedAt: null,
          timezone: "Asia/Taipei",
          createdAt: timestamp,
          updatedAt: null,
        },
      ],
      timestamp,
    });

    expect(result.success).toBe(false);
  });

  it("parses program and cohort list responses", () => {
    const programResult = lighthouseProgramListResponseSchema.safeParse({
      success: true,
      data: [
        {
          id: 10,
          organizationId: 1,
          name: "持續行動系列",
          description: null,
          archivedAt: null,
          deletedAt: null,
          createdAt: timestamp,
          updatedAt: null,
        },
      ],
      timestamp,
    });
    const cohortResult = lighthouseCohortListResponseSchema.safeParse({
      success: true,
      data: [
        {
          id: 20,
          programId: 10,
          organizationId: 2,
          organizationName: "組織二",
          slug: "summer-2026",
          timezone: "Asia/Tokyo",
          displayName: "夏季同行",
          tagline: null,
          startDate: "2026-07-01",
          endDate: "2026-08-31",
          joinToken: null,
          joinPaused: false,
          joinDeadline: null,
          capacity: 30,
          inviteMessage: null,
          showInviteMessageOnSignup: false,
          interactionModes: ["async"],
          meetingUrl: null,
          location: null,
          sessions: [
            {
              id: 1,
              sessionDate: "2026-07-05",
              startTime: "19:00",
              endTime: null,
              recurrenceGroupId: "34700000-0000-4000-8000-000000000001",
              recurrenceRule: { startDate: "2026-07-05", weeks: 4, weekdays: [7] },
            },
          ],
          feeType: "free",
          feeAmount: null,
          signupMethod: "island_form",
          externalSignupUrl: null,
          isPrivate: true,
          checkinDefaultPrivate: false,
          hostCommentDefaultPrivate: false,
          hasHomePage: false,
          signupQuestionCount: 0,
          status: "published",
          visibility: "private",
          createdAt: timestamp,
          updatedAt: null,
        },
      ],
      timestamp,
    });

    expect(programResult.success).toBe(true);
    expect(cohortResult.success).toBe(true);
    if (!cohortResult.success) throw cohortResult.error;
    expect(cohortResult.data.data[0]).toMatchObject({
      timezone: "Asia/Tokyo",
      sessions: [
        {
          recurrenceGroupId: "34700000-0000-4000-8000-000000000001",
          recurrenceRule: { startDate: "2026-07-05", weeks: 4, weekdays: [7] },
        },
      ],
    });
  });

  it("requires the real pending-response count in a cohort feed", () => {
    const feed = {
      success: true,
      data: {
        perspective: "coach",
        items: [],
        total: 12,
        pendingResponseCount: 3,
      },
      timestamp,
    };

    expect(lighthouseCoachFeedResponseSchema.safeParse(feed).success).toBe(true);
    expect(learnerCohortFeedResponseSchema.safeParse(feed).success).toBe(true);
    expect(
      lighthouseCoachFeedResponseSchema.safeParse({
        ...feed,
        data: { perspective: "coach", items: [], total: 12 },
      }).success
    ).toBe(false);
  });

  it("validates dashboard, focus, outcome, template, and participant responses", () => {
    const responses = [
      lighthouseDashboardResponseSchema.safeParse({
        success: true,
        data: {
          computedAt: timestamp,
          range: {
            from: "2026-07-01",
            to: "2026-07-22",
            isDefault: true,
            notStarted: false,
            timezone: "Asia/Taipei",
          },
          practiceGroup: null,
          practices: [
            {
              key: "template:1",
              templateId: 1,
              practiceId: null,
              title: "每日覆盤",
              startDate: "2026-07-01",
              endDate: "2026-07-28",
              practiceCount: 8,
            },
          ],
          kpi: { enrolled: 10, activated: 8, activeThisWeek: 7 },
          checkins: 12,
          practiceOverview: [
            {
              key: "template:1",
              templateId: 1,
              practiceId: null,
              title: "每日覆盤",
              startDate: "2026-07-01",
              endDate: null,
              startedCount: 8,
              checkinCount: 12,
              avgCheckinPeople: 1.5,
              avgCheckinLength: 42.5,
            },
          ],
          heatmap: { "2026-07-22": 2 },
          tagDistribution: [{ tag: "行動", count: 2 }],
          moodDistribution: [{ mood: "happy", count: 3 }],
          trend: {
            days: [{ date: "2026-07-22", count: 2 }],
            thisWeek: 5,
            lastWeek: 7,
            delta: -2,
          },
          hourHistogram: { "08": 2 },
          dataIssues: { practicesWithoutValidPeriod: [] },
        },
        timestamp,
      }),
      lighthouseFocusResponseSchema.safeParse({
        success: true,
        data: {
          evaluatedAt: timestamp,
          timezone: "Asia/Taipei",
          items: [
            {
              userId: 7,
              nickname: "小島",
              avatar: null,
              practiceId: 100,
              practiceTitle: "每日覆盤",
              templateId: 1,
              reason: "no_recent_checkin",
              lastCheckinAt: timestamp,
              lastCheckinDate: "2026-07-18T00:00:00.000Z",
              hoursSinceLastCheckin: 96,
              events: [],
              defaultCheckinId: null,
              commentCount: 0,
            },
            {
              userId: 8,
              nickname: null,
              avatar: null,
              practiceId: 101,
              practiceTitle: "每日覆盤",
              templateId: 1,
              reason: "recent_progress",
              lastCheckinAt: timestamp,
              lastCheckinDate: "2026-07-22T00:00:00.000Z",
              hoursSinceLastCheckin: 2,
              events: [
                {
                  kind: "first_checkin",
                  checkinId: 55,
                  occurredAt: timestamp,
                  firstCheckinAt: timestamp,
                },
              ],
              defaultCheckinId: 55,
              commentCount: 1,
            },
          ],
        },
        timestamp,
      }),
      lighthouseOutcomeResponseSchema.safeParse({
        success: true,
        data: validOutcome,
        timestamp,
      }),
      lighthouseTemplatesResponseSchema.safeParse({
        success: true,
        data: [
          {
            id: 1,
            externalId: "550e8400-e29b-41d4-a716-446655440000",
            organizationId: 1,
            title: "每日覆盤",
            practiceAction: null,
            durationDays: 30,
            frequencyMinDays: 3,
            frequencyMaxDays: 5,
            sessionDurationMinutes: 10,
            practiceTimePeriods: ["evening"],
            timingOther: null,
            status: "ready",
            archivedAt: null,
            tags: ["覆盤"],
            boundCohortIds: [20],
            bindings: [
              {
                cohortId: 20,
                cohortName: "夏季同行",
                cohortStatus: "published",
                cohortStartDate: timestamp,
                startDate: timestamp,
                endDate: null,
                locked: false,
              },
            ],
            resources: [{ id: "r1", name: "覆盤模板", url: "https://example.com", dayNumber: 1 }],
            generatedDraftCount: 4,
            createdAt: timestamp,
            updatedAt: null,
          },
        ],
        timestamp,
      }),
      cohortJoinInfoResponseSchema.safeParse({
        success: true,
        data: {
          cohortId: 20,
          displayName: "夏季同行",
          startDate: timestamp,
          endDate: timestamp,
          tagline: null,
          interactionModes: ["async"],
          location: null,
          sessions: [],
          feeType: "free",
          feeAmount: null,
          signupMethod: "island_form",
          externalSignupUrl: null,
          capacity: 30,
          joinDeadline: null,
          participantCount: 8,
          inviteMessage: null,
          canJoin: true,
          unavailableReason: null,
          privacy,
          visibilityNotice: "打卡對教練與同期學員可見",
          organization: organizationSummary,
        },
        timestamp,
      }),
      cohortMemberHomeResponseSchema.safeParse({
        success: true,
        data: {
          cohortId: 20,
          displayName: "夏季同行",
          startDate: timestamp,
          endDate: timestamp,
          tagline: null,
          interactionModes: ["async"],
          meetingUrl: null,
          location: null,
          sessions: [],
          feeType: "free",
          privacy,
          exportOptIn: false,
          organization: organizationSummary,
          practices: [
            {
              id: "550e8400-e29b-41d4-a716-446655440000",
              title: "每日覆盤",
              practiceAction: null,
              status: "draft",
              creationSource: "cohort_template",
            },
          ],
        },
        timestamp,
      }),
    ];

    expect(responses.every((result) => result.success)).toBe(true);
  });

  it("keeps every unavailable reason on the join info and defaults it for older servers", () => {
    const joinInfo = {
      cohortId: 20,
      displayName: "夏季同行",
      startDate: timestamp,
      endDate: timestamp,
      tagline: null,
      interactionModes: ["async"],
      location: null,
      sessions: [],
      feeType: "free",
      feeAmount: null,
      signupMethod: "island_form",
      externalSignupUrl: null,
      capacity: null,
      joinDeadline: timestamp,
      participantCount: 0,
      inviteMessage: null,
      canJoin: false,
      unavailableReason: "expired",
      privacy,
      visibilityNotice: "打卡對教練與同期學員可見",
      organization: organizationSummary,
    };
    const both = cohortJoinInfoResponseSchema.parse({
      success: true,
      data: { ...joinInfo, unavailableReasons: ["expired", "paused"] },
      timestamp,
    });
    expect(both.data.unavailableReasons).toEqual(["expired", "paused"]);
    const older = cohortJoinInfoResponseSchema.parse({ success: true, data: joinInfo, timestamp });
    expect(older.data.unavailableReasons).toEqual([]);
  });

  it("parses a full outcome payload and rejects null outcome data", () => {
    const valid = lighthouseOutcomeResponseSchema.safeParse({
      success: true,
      data: validOutcome,
      timestamp,
    });
    const nullData = lighthouseOutcomeResponseSchema.safeParse({
      success: true,
      data: null,
      timestamp,
    });

    expect(valid.success).toBe(true);
    expect(nullData.success).toBe(false);
  });

  it("parses a cohort activity feed response", () => {
    const result = lighthouseActivityResponseSchema.safeParse({
      success: true,
      data: {
        range: {
          from: "2026-07-01",
          to: "2026-07-22",
          min: "2026-07-01",
          max: "2026-08-31",
          timezone: "Asia/Taipei",
        },
        filters: { type: null, practiceGroup: null, q: null, hasText: false },
        practices: [
          {
            key: "practice:100",
            templateId: null,
            practiceId: 100,
            title: "每日覆盤",
            startDate: "2026-07-01",
            endDate: "2026-07-28",
            practiceCount: 1,
          },
        ],
        stats: { checkins: 2, comments: 1, rhythm: 1, total: 4 },
        total: 3,
        items: [
          {
            id: "checkin:1",
            type: "checkin",
            typeLabel: "打卡",
            occurredAt: timestamp,
            member: { userId: 7, nickname: "小島", avatar: null },
            practice: { id: 100, title: "每日覆盤" },
            summary: "今天先做十分鐘",
            hasText: true,
            meta: {},
          },
          {
            id: "comment:1",
            type: "comment",
            typeLabel: "留言回應",
            occurredAt: timestamp,
            member: { userId: 8, nickname: null, avatar: null },
            practice: { id: 100, title: "每日覆盤" },
            summary: "加油！",
            hasText: true,
            meta: { checkinId: 1 },
          },
          {
            id: "rhythm:1",
            type: "rhythm",
            typeLabel: "節奏變化",
            occurredAt: timestamp,
            member: { userId: 7, nickname: "小島", avatar: null },
            practice: { id: 100, title: "每日覆盤" },
            summary: "連續 3 天未打卡",
            hasText: false,
            meta: { interruptedDays: 3 },
          },
        ],
      },
      timestamp,
    });

    expect(result.success).toBe(true);
    expect(
      lighthouseActivityResponseSchema.safeParse({
        success: true,
        data: { range: { from: "2026-07-01" }, items: [] },
        timestamp,
      }).success
    ).toBe(false);
  });

  it("keeps the invitation email-mismatch time on the roster and defaults it for older servers (daodao#619)", () => {
    const base = {
      id: 9,
      email: "invited@example.com",
      userId: 7,
      nickname: "小島",
      role: "member",
      status: "joined",
      invitedAt: timestamp,
      joinedAt: timestamp,
      exitedAt: null,
      exportOptIn: false,
    };
    const roster = lighthouseCohortEnrollmentsResponseSchema.parse({
      success: true,
      data: [
        { ...base, emailMismatchAt: timestamp },
        { ...base, id: 10 },
      ],
      timestamp,
    });
    expect(roster.data.map((item) => item.emailMismatchAt)).toEqual([timestamp, null]);
  });

  it("whitelists learner and organization-member response fields", () => {
    const learners = lighthouseCohortMembersResponseSchema.parse({
      success: true,
      data: [
        {
          id: 7,
          nickname: "小島",
          avatar: null,
          joinedAt: timestamp,
          email: "private@example.com",
        },
      ],
      timestamp,
    });
    const organizationMembers = lighthouseOrganizationMembersResponseSchema.parse({
      success: true,
      data: [
        {
          id: 1,
          userId: 7,
          nickname: "教練",
          role: "owner",
          createdAt: timestamp,
          email: "private@example.com",
        },
      ],
      timestamp,
    });

    expect(learners.data[0]).not.toHaveProperty("email");
    expect(organizationMembers.data[0]).not.toHaveProperty("email");
  });
});

describe("Lighthouse account preference contract", () => {
  it("accepts the account preference and an unset preference", () => {
    for (const organizationId of [2, null]) {
      expect(
        lighthousePreferencesResponseSchema.safeParse({
          success: true,
          data: { organizationId },
          timestamp: "2026-10-23T00:00:00.000Z",
        }).success
      ).toBe(true);
    }
  });
  it("rejects invalid organization IDs rather than selecting a different organization", () => {
    for (const organizationId of [0, -1, "2", 2.5]) {
      expect(
        lighthousePreferencesResponseSchema.safeParse({
          success: true,
          data: { organizationId },
          timestamp: "2026-10-23T00:00:00.000Z",
        }).success
      ).toBe(false);
    }
  });
});

describe("member cohort quick access contract", () => {
  const cohort = {
    cohortId: 27,
    displayName: "測試場次",
    startDate: timestamp,
    endDate: timestamp,
    status: "published",
    joinedAt: timestamp,
    programName: "系列",
    organizationName: "島島",
    timezone: "Pacific/Honolulu",
  };
  it("retains the cohort zone used for homepage start-date eligibility", () => {
    const result = myCohortsResponseSchema.parse({ success: true, data: [cohort], timestamp });
    expect(result.data[0]).toHaveProperty("timezone", "Pacific/Honolulu");
  });
  it("rejects a response without the timezone required by quick access", () => {
    const missingTimezone = { ...cohort, timezone: undefined };
    expect(
      myCohortsResponseSchema.safeParse({ success: true, data: [missingTimezone], timestamp })
        .success
    ).toBe(false);
  });
});

import { z } from "zod";
import { client } from "../client";
import type { paths } from "../types";

type OrganizationListResponse =
  paths["/api/v1/lighthouse/organizations"]["get"]["responses"][200]["content"]["application/json"];
type ProgramListResponse =
  paths["/api/v1/lighthouse/programs"]["get"]["responses"][200]["content"]["application/json"];
type CohortListResponse =
  paths["/api/v1/lighthouse/programs/{programId}/cohorts"]["get"]["responses"][200]["content"]["application/json"];
type CreateProgramBody = NonNullable<
  paths["/api/v1/lighthouse/programs"]["post"]["requestBody"]
>["content"]["application/json"];
type UpdateProgramBody = NonNullable<
  paths["/api/v1/lighthouse/programs/{programId}"]["patch"]["requestBody"]
>["content"]["application/json"];
type CreateCohortBody = NonNullable<
  paths["/api/v1/lighthouse/programs/{programId}/cohorts"]["post"]["requestBody"]
>["content"]["application/json"];
type UpdateCohortBody = NonNullable<
  paths["/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}"]["patch"]["requestBody"]
>["content"]["application/json"];
type InviteCohortMembersBody = NonNullable<
  paths["/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/invitations"]["post"]["requestBody"]
>["content"]["application/json"];
type UpdateOrganizationBody = NonNullable<
  paths["/api/v1/lighthouse/organizations/{organizationId}"]["patch"]["requestBody"]
>["content"]["application/json"];
export type CreateOrganizationTemplateBody = NonNullable<
  paths["/api/v1/lighthouse/organizations/{organizationId}/templates"]["post"]["requestBody"]
>["content"]["application/json"];
export type UpdateOrganizationTemplateBody = NonNullable<
  paths["/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}"]["patch"]["requestBody"]
>["content"]["application/json"];
type AddOrganizationMemberBody = NonNullable<
  paths["/api/v1/lighthouse/organizations/{organizationId}/members"]["post"]["requestBody"]
>["content"]["application/json"];

export type LighthouseOrganizationType = OrganizationListResponse["data"][number];
export type LighthouseProgramType = ProgramListResponse["data"][number];
type ApiLighthouseCohortType = CohortListResponse["data"][number];
export type LighthouseCohortType = Omit<
  ApiLighthouseCohortType,
  "organizationId" | "organizationName"
> &
  Partial<Pick<ApiLighthouseCohortType, "organizationId" | "organizationName">>;
type LighthouseCohortListResponse = Omit<CohortListResponse, "data"> & {
  data: LighthouseCohortType[];
};

const nullableDateTimeSchema = z.string().datetime().nullable();
const responseMetaSchema = z.record(z.string(), z.unknown()).optional();
const apiSuccessSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({
    success: z.literal(true),
    data,
    timestamp: z.string().datetime(),
    meta: responseMetaSchema,
  });

export const lighthouseOrganizationSchema: z.ZodType<LighthouseOrganizationType> = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  bio: z.string().nullable(),
  externalLink: z.string().nullable(),
  status: z.enum(["active", "suspended"]),
  approvedBy: z.number().int().nullable(),
  approvedAt: nullableDateTimeSchema,
  timezone: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: nullableDateTimeSchema,
});

export const lighthouseProgramSchema: z.ZodType<LighthouseProgramType> = z.object({
  id: z.number().int().positive(),
  organizationId: z.number().int().positive(),
  name: z.string(),
  description: z.string().nullable(),
  archivedAt: nullableDateTimeSchema,
  deletedAt: nullableDateTimeSchema,
  createdAt: z.string().datetime(),
  updatedAt: nullableDateTimeSchema,
});

const cohortSessionShape = {
  id: z.number().int(),
  sessionDate: z.string(),
  startTime: z.string().nullable(),
  endTime: z.string().nullable(),
  recurrenceGroupId: z
    .string()
    .uuid()
    .nullish()
    .transform((value) => value ?? null),
  recurrenceRule: z
    .object({
      startDate: z.string(),
      weeks: z.number().int().min(1).max(52),
      weekdays: z.array(z.number().int().min(1).max(7)),
    })
    .nullish()
    .transform((value) => value ?? null),
} satisfies z.ZodRawShape;

const lighthouseCohortShape = {
  id: z.number().int().positive(),
  programId: z.number().int().positive(),
  organizationId: z.number().int().positive().optional(),
  organizationName: z.string().optional(),
  slug: z.string(),
  displayName: z.string(),
  tagline: z.string().nullable(),
  startDate: z.string(),
  endDate: z.string(),
  timezone: z.string().default("Asia/Taipei"),
  joinToken: z.string().nullable(),
  joinPaused: z.boolean(),
  joinDeadline: z.string().nullable(),
  capacity: z.number().int().nullable(),
  inviteMessage: z.string().nullable(),
  showInviteMessageOnSignup: z.boolean(),
  interactionModes: z.array(z.enum(["sync", "async", "physical"])),
  meetingUrl: z.string().nullable(),
  location: z.string().nullable(),
  sessions: z.array(z.object(cohortSessionShape)),
  feeType: z.enum(["free", "paid"]),
  feeAmount: z.number().nullable(),
  signupMethod: z.enum(["island_form", "external"]),
  externalSignupUrl: z.string().nullable(),
  isPrivate: z.boolean(),
  checkinDefaultPrivate: z.boolean(),
  hostCommentDefaultPrivate: z.boolean(),
  hasHomePage: z.boolean(),
  signupQuestionCount: z.number().int(),
  status: z.enum(["draft", "published", "archived"]),
  visibility: z.enum(["private", "public"]),
  createdAt: z.string().datetime(),
  updatedAt: nullableDateTimeSchema,
} satisfies z.ZodRawShape;
export const lighthouseCohortSchema: z.ZodType<LighthouseCohortType, z.ZodTypeDef, unknown> =
  z.object(lighthouseCohortShape);

export const lighthouseOrganizationListResponseSchema: z.ZodType<OrganizationListResponse> =
  apiSuccessSchema(z.array(lighthouseOrganizationSchema));

export const lighthouseProgramListResponseSchema: z.ZodType<ProgramListResponse> = apiSuccessSchema(
  z.array(lighthouseProgramSchema)
);

export const lighthouseCohortListResponseSchema: z.ZodType<
  LighthouseCohortListResponse,
  z.ZodTypeDef,
  unknown
> = apiSuccessSchema(z.array(lighthouseCohortSchema));

export const lighthouseCohortResponseSchema = apiSuccessSchema(lighthouseCohortSchema);
/** 總覽用：組織底下所有系列的全部場次，附系列名稱、已加入人數與焦點摘要（FR-OV-02） */
export const lighthouseOrganizationCohortSchema = z.object({
  ...lighthouseCohortShape,
  programName: z.string(),
  joinedCount: z.number().int().nonnegative(),
});
export const lighthouseOrganizationCohortListResponseSchema = apiSuccessSchema(
  z.array(lighthouseOrganizationCohortSchema)
);
export type LighthouseOrganizationCohortType = z.infer<typeof lighthouseOrganizationCohortSchema>;

export const lighthouseCohortMembersResponseSchema = apiSuccessSchema(
  z.array(
    z.object({
      id: z.number().int().positive(),
      nickname: z.string().nullable(),
      avatar: z.string().nullable(),
      joinedAt: z.string().datetime(),
    })
  )
);

export const lighthouseCohortEnrollmentsResponseSchema = apiSuccessSchema(
  z.array(
    z.object({
      id: z.number().int().positive(),
      email: z.string().email().nullable(),
      userId: z.number().int().positive().nullable(),
      nickname: z.string().nullable(),
      role: z.enum(["owner", "assistant", "member"]),
      status: z.enum(["invited", "joined", "exited", "removed"]),
      invitedAt: z.string().datetime(),
      joinedAt: nullableDateTimeSchema,
      exitedAt: nullableDateTimeSchema,
      exportOptIn: z.boolean(),
      /** 用個人邀請連結加入、但帳號信箱與受邀信箱不同的時間（daodao#619）；舊版 server 不回傳時視為 null */
      emailMismatchAt: nullableDateTimeSchema.optional().transform((value) => value ?? null),
    })
  )
);

const dateOnlySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const nonNegativeInt = z.number().int().nonnegative();
/**
 * 實踐分組識別（FR-027）：`template:<templateId>` 或 `practice:<practiceId>`。
 * 同名不同模板仍是不同組；標題只作顯示。
 */
const practiceGroupKeySchema = z.string().min(1);
/** 儀表板、動態共用的實踐篩選選項 */
export const lighthousePracticeGroupSchema = z.object({
  key: practiceGroupKeySchema,
  templateId: z.number().int().nullable(),
  practiceId: z.number().int().nullable(),
  title: z.string(),
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  practiceCount: nonNegativeInt,
});
export type LighthousePracticeGroup = z.infer<typeof lighthousePracticeGroupSchema>;
/** 統計區間（FR-016）：isDefault＝實踐預設區間；notStarted＝範圍內實踐皆未開始，區間為預定期間 */
const lighthouseStatsRangeSchema = z.object({
  from: dateOnlySchema,
  to: dateOnlySchema,
  isDefault: z.boolean(),
  notStarted: z.boolean(),
  timezone: z.string(),
});
export type LighthouseStatsRange = z.infer<typeof lighthouseStatsRangeSchema>;

/** 儀表板（FRD 3.3）：即時查詢，所有區塊都吃 practiceGroup / from / to 篩選 */
export const lighthouseDashboardResponseSchema = apiSuccessSchema(
  z.object({
    computedAt: z.string().datetime(),
    range: lighthouseStatsRangeSchema,
    practiceGroup: practiceGroupKeySchema.nullable(),
    practices: z.array(lighthousePracticeGroupSchema),
    kpi: z.object({
      enrolled: nonNegativeInt,
      activated: nonNegativeInt,
      activeThisWeek: nonNegativeInt,
    }),
    checkins: nonNegativeInt,
    practiceOverview: z.array(
      z.object({
        key: practiceGroupKeySchema,
        templateId: z.number().int().nullable(),
        practiceId: z.number().int().nullable(),
        title: z.string(),
        startDate: z.string().nullable(),
        endDate: z.string().nullable(),
        startedCount: nonNegativeInt,
        checkinCount: nonNegativeInt,
        avgCheckinPeople: z.number().nonnegative(),
        avgCheckinLength: z.number().nonnegative(),
      })
    ),
    heatmap: z.record(z.string(), nonNegativeInt),
    tagDistribution: z.array(z.object({ tag: z.string(), count: nonNegativeInt })),
    moodDistribution: z.array(
      z.object({
        mood: z.enum(["happy", "good", "neutral", "bored", "frustrated", "give_up"]),
        count: nonNegativeInt,
      })
    ),
    trend: z.object({
      days: z.array(z.object({ date: dateOnlySchema, count: nonNegativeInt })),
      thisWeek: nonNegativeInt,
      lastWeek: nonNegativeInt,
      delta: z.number().int(),
    }),
    hourHistogram: z.record(z.string(), nonNegativeInt),
    dataIssues: z.object({ practicesWithoutValidPeriod: z.array(z.number().int()) }),
  })
);
export type LighthouseDashboardQuery = { practiceGroup?: string; from?: string; to?: string };
export type LighthouseParticipantsSort =
  | "nickname"
  | "firstCheckinDate"
  | "checkinCount"
  | "receivedCommentCount"
  | "publishedCommentCount"
  | "viewCount"
  | "reactionCount";
export type LighthouseParticipantsQuery = LighthouseDashboardQuery & {
  search?: string;
  sort?: LighthouseParticipantsSort;
  order?: "asc" | "desc";
};
/** 參與者明細表（FR-DB-09）：一列＝參與者 × 實踐 */
export const lighthouseParticipantsResponseSchema = apiSuccessSchema(
  z.object({
    range: lighthouseStatsRangeSchema,
    total: nonNegativeInt,
    items: z.array(
      z.object({
        userId: z.number().int(),
        nickname: z.string().nullable(),
        email: z.string().nullable(),
        practiceId: z.number().int(),
        practiceGroup: practiceGroupKeySchema,
        practiceTitle: z.string(),
        /** 該實踐完整歷史第一筆打卡日（FR-018），不隨篩選改變；null＝未打卡 */
        firstCheckinDate: dateOnlySchema.nullable(),
        checkinCount: nonNegativeInt,
        receivedCommentCount: nonNegativeInt,
        publishedCommentCount: nonNegativeInt,
        viewCount: nonNegativeInt,
        reactionCount: nonNegativeInt,
      })
    ),
  })
);

export const LIGHTHOUSE_FOCUS_REASONS = ["no_recent_checkin", "recent_progress"] as const;
export type LighthouseFocusReason = (typeof LIGHTHOUSE_FOCUS_REASONS)[number];
export const LIGHTHOUSE_FOCUS_EVENT_KINDS = [
  "first_checkin",
  "return_after_break",
  "month_milestone",
] as const;
export type LighthouseFocusEventKind = (typeof LIGHTHOUSE_FOCUS_EVENT_KINDS)[number];
const lighthouseFocusItemSchema = z.object({
  userId: z.number().int().positive(),
  nickname: z.string().nullable(),
  avatar: z.string().nullable(),
  practiceId: z.number().int().positive(),
  practiceTitle: z.string(),
  templateId: z.number().int().nullable(),
  reason: z.enum(LIGHTHOUSE_FOCUS_REASONS),
  lastCheckinAt: z.string().datetime(),
  /** checkin_date（DATE 欄位，序列化為 UTC 午夜 ISO）；顯示取日期部分 */
  lastCheckinDate: z.string(),
  hoursSinceLastCheckin: z.number().nonnegative(),
  events: z.array(
    z.object({
      kind: z.enum(LIGHTHOUSE_FOCUS_EVENT_KINDS),
      checkinId: z.number().int().positive(),
      occurredAt: z.string().datetime(),
      firstCheckinAt: z.string().datetime(),
    })
  ),
  /** 後端決定的預設留言目標（FR-004）；null＝對實踐留言 */
  defaultCheckinId: z.number().int().positive().nullable(),
  /** 該參與者 × 實踐完整可見留言數（FR-013） */
  commentCount: nonNegativeInt,
});
export type LighthouseFocusItem = z.infer<typeof lighthouseFocusItemSchema>;

/** 今日焦點（FR-001～005）：以參與者 × 實踐為列，日期依 evaluatedAt + timezone 顯示 */
export const lighthouseFocusResponseSchema = apiSuccessSchema(
  z.object({
    evaluatedAt: z.string().datetime(),
    timezone: z.string(),
    items: z.array(lighthouseFocusItemSchema),
  })
);

const lighthouseParticipantSchema = z.object({
  userId: z.number().int().positive(),
  nickname: z.string().nullable(),
  avatar: z.string().nullable(),
});
/** 參與者 × 實踐的打卡紀錄（FR-006）：新到舊、cursor 分頁 */
export const lighthouseParticipantCheckinsResponseSchema = apiSuccessSchema(
  z.object({
    participant: lighthouseParticipantSchema,
    practice: z.object({
      id: z.number().int(),
      externalId: z.string().uuid().nullable(),
      title: z.string(),
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
    }),
    total: z.number().int().nonnegative(),
    items: z.array(
      z.object({
        id: z.number().int(),
        /** checkin_date（DATE 欄位，序列化為 UTC 午夜 ISO）；顯示取日期部分 */
        checkinDate: z.string(),
        createdAt: z.string().datetime().nullable(),
        note: z.string().nullable(),
        mood: z.string().nullable(),
        imageUrls: z.array(z.string()),
      })
    ),
    nextCursor: z.string().nullable(),
  })
);
export type LighthouseParticipantCheckinsPage = z.infer<
  typeof lighthouseParticipantCheckinsResponseSchema
>["data"];
export type LighthouseParticipantCheckin = LighthouseParticipantCheckinsPage["items"][number];

export const LIGHTHOUSE_MESSAGE_SOURCES = ["practice", "checkin", "lighthouse"] as const;
export const LIGHTHOUSE_AUTHOR_ROLES = ["coach", "participant", "unknown"] as const;
export type LighthouseAuthorRole = (typeof LIGHTHOUSE_AUTHOR_ROLES)[number];
/** 參與者 × 實踐的整合留言（FR-007／008／013） */
export const lighthouseMessageSchema = z.object({
  /** 'c:<commentId>' 或 'm:<messageId>'，跨來源不會撞號 */
  id: z.string(),
  commentId: z.number().int().nullable(),
  messageId: z.number().int().nullable(),
  source: z.enum(LIGHTHOUSE_MESSAGE_SOURCES),
  practiceId: z.number().int(),
  checkinId: z.number().int().nullable(),
  /** 回覆的父留言 commentId */
  parentId: z.number().int().nullable(),
  body: z.string(),
  senderUserId: z.number().int().nullable(),
  senderNickname: z.string().nullable(),
  sentAt: nullableDateTimeSchema,
  authorRole: z.enum(LIGHTHOUSE_AUTHOR_ROLES),
  /** checkinId 指向的打卡已無法查看時為 false；仍保留 checkinId，不改成實踐留言 */
  targetAvailable: z.boolean(),
  visibility: z.enum(["private", "public"]).nullish(),
});
export type LighthouseMessage = z.infer<typeof lighthouseMessageSchema>;
export const lighthouseMessageListResponseSchema = apiSuccessSchema(
  z.object({
    participant: lighthouseParticipantSchema,
    practiceId: z.number().int(),
    total: z.number().int().nonnegative(),
    items: z.array(lighthouseMessageSchema),
  })
);
export const lighthouseMessageResponseSchema = apiSuccessSchema(lighthouseMessageSchema);

const cohortFeedCommentPreviewUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  photoUrl: z.string().nullable(),
  customId: z.string().nullable(),
});

const cohortFeedCommentPreviewSchema = z.object({
  id: z.string(),
  content: z.string(),
  createdAt: z.string(),
  user: cohortFeedCommentPreviewUserSchema.optional(),
});

const cohortFeedItemSchema = z.object({
  id: z.string(),
  checkinDate: z.string(),
  mood: z.string().nullable(),
  note: z.string().nullable(),
  tags: z.array(z.string()),
  imageUrls: z.array(z.string()),
  createdAt: z.string(),
  practice: z.object({ id: z.string(), title: z.string() }),
  user: z
    .object({
      id: z.string(),
      name: z.string(),
      photoUrl: z.string().nullable(),
      customId: z.string().nullable(),
    })
    .optional(),
  commentCount: z.number().int().nonnegative(),
  commentPreview: z.array(cohortFeedCommentPreviewSchema),
});

export type CohortFeedItem = z.infer<typeof cohortFeedItemSchema>;

const cohortFeedDataSchema = z.object({
  perspective: z.enum(["coach", "learner"]),
  items: z.array(cohortFeedItemSchema),
  total: z.number().int().nonnegative(),
  pendingResponseCount: z.number().int().nonnegative(),
});

export const lighthouseCoachFeedResponseSchema = apiSuccessSchema(cohortFeedDataSchema);
export const learnerCohortFeedResponseSchema = apiSuccessSchema(cohortFeedDataSchema);

export const lighthouseOrganizationResponseSchema = apiSuccessSchema(lighthouseOrganizationSchema);

export const lighthouseOrganizationMembersResponseSchema = apiSuccessSchema(
  z.array(
    z.object({
      id: z.number().int().positive(),
      userId: z.number().int().positive(),
      nickname: z.string().nullable(),
      role: z.literal("owner"),
      createdAt: z.string().datetime(),
    })
  )
);

export const LIGHTHOUSE_TEMPLATE_STATUSES = ["draft", "ready"] as const;
export type LighthouseTemplateStatus = (typeof LIGHTHOUSE_TEMPLATE_STATUSES)[number];
export const lighthouseTemplateBindingSchema = z.object({
  cohortId: z.number().int().positive(),
  cohortName: z.string(),
  cohortStatus: z.string(),
  cohortStartDate: z.string().datetime(),
  startDate: nullableDateTimeSchema,
  endDate: nullableDateTimeSchema,
  locked: z.boolean(),
});
export const lighthouseTemplateSchema = z.object({
  id: z.number().int().positive(),
  externalId: z.string().uuid(),
  organizationId: z.number().int().positive(),
  title: z.string(),
  practiceAction: z.string().nullable(),
  durationDays: z.number().int().nullable(),
  frequencyMinDays: z.number().int().nullable(),
  frequencyMaxDays: z.number().int().nullable(),
  sessionDurationMinutes: z.number().int().nullable(),
  practiceTimePeriods: z.array(z.string()),
  timingOther: z.string().nullable(),
  status: z.enum(LIGHTHOUSE_TEMPLATE_STATUSES),
  archivedAt: nullableDateTimeSchema,
  tags: z.array(z.string()),
  boundCohortIds: z.array(z.number().int().positive()),
  bindings: z.array(lighthouseTemplateBindingSchema),
  resources: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      url: z.string().nullable(),
      dayNumber: z.number().int().nullish(),
    })
  ),
  generatedDraftCount: z.number().int().nonnegative(),
  createdAt: nullableDateTimeSchema,
  updatedAt: nullableDateTimeSchema,
});
export type LighthouseTemplate = z.infer<typeof lighthouseTemplateSchema>;
export type LighthouseTemplateBinding = z.infer<typeof lighthouseTemplateBindingSchema>;
export const lighthouseTemplatesResponseSchema = apiSuccessSchema(
  z.array(lighthouseTemplateSchema)
);
export const lighthouseTemplateResponseSchema = apiSuccessSchema(lighthouseTemplateSchema);

export const cohortJoinInfoResponseSchema = apiSuccessSchema(
  z.object({
    cohortId: z.number().int().positive(),
    displayName: z.string(),
    timezone: z.string().default("Asia/Taipei"),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    tagline: z.string().nullable(),
    interactionModes: z.array(z.enum(["sync", "async", "physical"])),
    location: z.string().nullable(),
    sessions: z.array(z.object(cohortSessionShape)),
    feeType: z.enum(["free", "paid"]),
    feeAmount: z.number().nullable(),
    signupMethod: z.enum(["island_form", "external"]),
    externalSignupUrl: z.string().nullable(),
    capacity: z.number().int().nullable(),
    joinDeadline: z.string().datetime().nullable(),
    participantCount: z.number().int(),
    inviteMessage: z.string().nullable(),
    canJoin: z.boolean(),
    unavailableReason: z.enum(["not_published", "expired", "full", "paused"]).nullable(),
    // 所有成立的原因（daodao#281）；server 尚未部署此欄位時視為空陣列，前端退回 unavailableReason
    unavailableReasons: z
      .array(z.enum(["not_published", "expired", "full", "paused"]))
      .optional()
      .default([]),
    privacy: z.object({
      isPrivate: z.boolean(),
      checkinDefaultPrivate: z.boolean(),
      hostCommentDefaultPrivate: z.boolean(),
    }),
    visibilityNotice: z.string(),
    organization: z.object({
      name: z.string(),
      bio: z.string().nullable(),
      externalLink: z.string().nullable(),
    }),
  })
);

export const myCohortsResponseSchema = apiSuccessSchema(
  z.array(
    z.object({
      cohortId: z.number().int().positive(),
      displayName: z.string(),
      timezone: z.string(),
      startDate: z.string().datetime(),
      endDate: z.string().datetime(),
      status: z.string(),
      joinedAt: z.string().datetime().nullable(),
      programName: z.string(),
      organizationName: z.string(),
    })
  )
);

export const cohortMemberHomeResponseSchema = apiSuccessSchema(
  z.object({
    cohortId: z.number().int().positive(),
    displayName: z.string(),
    timezone: z.string().default("Asia/Taipei"),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
    tagline: z.string().nullable(),
    interactionModes: z.array(z.enum(["sync", "async", "physical"])),
    meetingUrl: z.string().nullable(),
    location: z.string().nullable(),
    sessions: z.array(z.object(cohortSessionShape)),
    feeType: z.enum(["free", "paid"]),
    privacy: z.object({
      isPrivate: z.boolean(),
      checkinDefaultPrivate: z.boolean(),
      hostCommentDefaultPrivate: z.boolean(),
    }),
    exportOptIn: z.boolean(),
    organization: z.object({
      name: z.string(),
      bio: z.string().nullable(),
      externalLink: z.string().nullable(),
    }),
    practices: z.array(
      z.object({
        id: z.string().uuid(),
        title: z.string(),
        practiceAction: z.string().nullable(),
        status: z.enum(["draft", "not_started", "active", "completed", "archived"]),
        creationSource: z.string().nullable(),
        // 共用打卡連結以 cohortId＋templateId 找出本人實踐；server 尚未回傳時視為沒有模板
        templateId: z.number().int().nullable().optional(),
        startDate: nullableDateTimeSchema.optional(),
        endDate: nullableDateTimeSchema.optional(),
        progressPercentage: z.number().optional(),
        checkInCount: z.number().int().nonnegative().optional(),
        lastCheckinAt: nullableDateTimeSchema.optional(),
        themeColor: z.string().nullable().optional(),
      })
    ),
  })
);

export const getLighthouseOrganizations = async () =>
  client.GET("/api/v1/lighthouse/organizations");

export const getLighthousePrograms = async (organizationId: number) =>
  client.GET("/api/v1/lighthouse/programs", {
    params: { query: { organizationId } },
  });

export const getLighthouseCohorts = async (programId: number) =>
  client.GET("/api/v1/lighthouse/programs/{programId}/cohorts", {
    params: { path: { programId } },
  });

export const createLighthouseProgram = async (body: CreateProgramBody) =>
  client.POST("/api/v1/lighthouse/programs", { body });

export const updateLighthouseProgram = async (programId: number, body: UpdateProgramBody) =>
  client.PATCH("/api/v1/lighthouse/programs/{programId}", {
    params: { path: { programId } },
    body,
  });

export const archiveLighthouseProgram = async (programId: number) =>
  client.DELETE("/api/v1/lighthouse/programs/{programId}", {
    params: { path: { programId } },
  });

export const duplicateLighthouseProgram = async (programId: number) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/duplicate", {
    params: { path: { programId } },
  });

export const createLighthouseCohort = async (programId: number, body: CreateCohortBody) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/cohorts", {
    params: { path: { programId } },
    body,
  });

export const updateLighthouseCohort = async (
  programId: number,
  cohortId: number,
  body: UpdateCohortBody
) =>
  client.PATCH("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}", {
    params: { path: { programId, cohortId } },
    body,
  });

export const archiveLighthouseCohort = async (programId: number, cohortId: number) =>
  client.DELETE("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}", {
    params: { path: { programId, cohortId } },
  });

/** 複製場次為草稿（含模板綁定，不含名單；FR-OV-03） */
export const duplicateLighthouseCohort = async (programId: number, cohortId: number) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/duplicate", {
    params: { path: { programId, cohortId } },
  });

/** 重新開放透過連結加入；沿用原連結（FR-RS-02） */
export const resumeLighthouseJoining = async (programId: number, cohortId: number) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/join-token/resume", {
    params: { path: { programId, cohortId } },
  });

export type SendLighthouseMessageBody = NonNullable<
  paths["/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/messages"]["post"]["requestBody"]
>["content"]["application/json"];

/**
 * 送出留言給參與者（FR-010／011／023）：省略 checkinId＝實踐留言。
 * submissionId 識別同一次邏輯提交；重試沿用同一個，後端回 200 重放既有結果。
 */
export const sendLighthouseMessage = async (
  programId: number,
  cohortId: number,
  userId: number,
  body: SendLighthouseMessageBody,
  options?: { signal?: AbortSignal }
) =>
  client.POST(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/messages",
    { params: { path: { programId, cohortId, userId } }, body, signal: options?.signal }
  );

/** Resolve the clicked dashboard row without reusing a previous lookup's error or stale URL. */
export async function getLighthouseParticipantPracticeId(
  programId: number,
  cohortId: number,
  userId: number,
  practiceId: number,
  signal?: AbortSignal
) {
  const response = await client.GET(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/practices/{practiceId}/checkins",
    { params: { path: { programId, cohortId, userId, practiceId } }, signal }
  );
  if (response.error) return null;
  const parsed = lighthouseParticipantCheckinsResponseSchema.safeParse(response.data);
  if (!parsed.success) return null;
  const { participant, practice } = parsed.data.data;
  return participant.userId === userId && practice.id === practiceId ? practice.externalId : null;
}

export const getLighthouseOrganizationCohorts = async (organizationId: number) =>
  client.GET("/api/v1/lighthouse/organizations/{organizationId}/cohorts", {
    params: { path: { organizationId } },
  });

export const inviteLighthouseCohortMembers = async (
  programId: number,
  cohortId: number,
  body: InviteCohortMembersBody
) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/invitations", {
    params: { path: { programId, cohortId } },
    body,
  });

export const resendLighthouseCohortInvitation = async (
  programId: number,
  cohortId: number,
  enrollmentId: number
) =>
  client.POST(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/invitations/{enrollmentId}/resend",
    { params: { path: { programId, cohortId, enrollmentId } } }
  );

export const removeLighthouseCohortMember = async (
  programId: number,
  cohortId: number,
  enrollmentId: number
) =>
  client.DELETE(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/members/{enrollmentId}",
    { params: { path: { programId, cohortId, enrollmentId } } }
  );

export const rotateLighthouseJoinToken = async (programId: number, cohortId: number) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/join-token/rotate", {
    params: { path: { programId, cohortId } },
  });

export const pauseLighthouseJoining = async (programId: number, cohortId: number) =>
  client.DELETE("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/join-token", {
    params: { path: { programId, cohortId } },
  });

export const updateLighthouseOrganization = async (
  organizationId: number,
  body: UpdateOrganizationBody
) =>
  client.PATCH("/api/v1/lighthouse/organizations/{organizationId}", {
    params: { path: { organizationId } },
    body,
  });

export const exportLighthouseOutcome = async (programId: number, cohortId: number) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/outcome/export", {
    params: { path: { programId, cohortId } },
  });

export const createLighthouseEncouragementDraft = async (
  programId: number,
  cohortId: number,
  checkinId: number
) =>
  client.POST(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/checkins/{checkinId}/encouragement-draft",
    { params: { path: { programId, cohortId, checkinId } } }
  );

export const sendLighthouseEncouragement = async (
  programId: number,
  cohortId: number,
  checkinId: number,
  content: string
) =>
  client.POST(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/checkins/{checkinId}/encouragement",
    { params: { path: { programId, cohortId, checkinId } }, body: { content } }
  );

export const createLighthouseTemplate = async (
  organizationId: number,
  body: CreateOrganizationTemplateBody
) =>
  client.POST("/api/v1/lighthouse/organizations/{organizationId}/templates", {
    params: { path: { organizationId } },
    body,
  });

export const updateLighthouseTemplate = async (
  organizationId: number,
  templateId: number,
  body: UpdateOrganizationTemplateBody
) =>
  client.PATCH("/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}", {
    params: { path: { organizationId, templateId } },
    body,
  });

export const deleteLighthouseTemplate = async (organizationId: number, templateId: number) =>
  client.DELETE("/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}", {
    params: { path: { organizationId, templateId } },
  });

export const setLighthouseTemplateBinding = async (
  organizationId: number,
  templateId: number,
  cohortId: number,
  bound: boolean,
  /** 該期草稿的開始日（YYYY-MM-DD）；不帶就沿用既有值，null 則清除改用期程開始日 */
  startDate?: string | null
) => {
  const params = { params: { path: { organizationId, templateId, cohortId } } };
  return bound
    ? client.PUT(
        "/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}/cohorts/{cohortId}",
        { ...params, body: startDate === undefined ? {} : { startDate } }
      )
    : client.DELETE(
        "/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}/cohorts/{cohortId}",
        params
      );
};

export const addLighthouseOrganizationMember = async (
  organizationId: number,
  body: AddOrganizationMemberBody
) =>
  client.POST("/api/v1/lighthouse/organizations/{organizationId}/members", {
    params: { path: { organizationId } },
    body,
  });

export const removeLighthouseOrganizationMember = async (organizationId: number, userId: number) =>
  client.DELETE("/api/v1/lighthouse/organizations/{organizationId}/members/{userId}", {
    params: { path: { organizationId, userId } },
  });

export const joinCohort = async (joinToken: string) =>
  client.POST("/api/v1/cohorts/join/{joinToken}", {
    params: { path: { joinToken } },
    body: { consent: true },
  });

export const exitCohort = async (cohortId: number) =>
  client.POST("/api/v1/cohorts/{cohortId}/exit", { params: { path: { cohortId } } });

export const setCohortExportConsent = async (cohortId: number, consent: boolean) =>
  client.PUT("/api/v1/cohorts/{cohortId}/export-consent", {
    params: { path: { cohortId } },
    body: { consent },
  });

// ---------------------------------------------------------------------------
// 封存區（FRD frd-templates-org-archive.md §3.3）
// ---------------------------------------------------------------------------
export const LIGHTHOUSE_ARCHIVE_TYPES = ["templates", "cohorts", "programs"] as const;
export type LighthouseArchiveType = (typeof LIGHTHOUSE_ARCHIVE_TYPES)[number];

export const lighthouseArchiveItemSchema = z.object({
  type: z.enum(["template", "cohort", "program"]),
  id: z.number().int().positive(),
  name: z.string(),
  archivedAt: nullableDateTimeSchema,
  archivedBy: z.object({ id: z.number().int(), name: z.string() }).nullable(),
  archivedFromStatus: z.string().nullable(),
  archivedReason: z.string().nullable(),
  parentName: z.string().nullable(),
  parentArchived: z.boolean(),
});
export type LighthouseArchiveItem = z.infer<typeof lighthouseArchiveItemSchema>;
export const lighthouseArchiveResponseSchema = apiSuccessSchema(
  z.object({ type: z.enum(LIGHTHOUSE_ARCHIVE_TYPES), items: z.array(lighthouseArchiveItemSchema) })
);

export const getLighthouseArchive = async (organizationId: number, type: LighthouseArchiveType) =>
  client.GET("/api/v1/lighthouse/organizations/{organizationId}/archive", {
    params: { path: { organizationId }, query: { type } },
  });

export const restoreLighthouseArchiveItem = async (
  organizationId: number,
  type: LighthouseArchiveType,
  itemId: number
) =>
  client.POST("/api/v1/lighthouse/organizations/{organizationId}/archive/{type}/{itemId}/restore", {
    params: { path: { organizationId, type, itemId } },
  });

export const deleteLighthouseArchiveItem = async (
  organizationId: number,
  type: LighthouseArchiveType,
  itemId: number
) =>
  client.DELETE("/api/v1/lighthouse/organizations/{organizationId}/archive/{type}/{itemId}", {
    params: { path: { organizationId, type, itemId } },
  });

export const duplicateLighthouseTemplate = async (organizationId: number, templateId: number) =>
  client.POST(
    "/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}/duplicate",
    { params: { path: { organizationId, templateId } } }
  );

export const archiveLighthouseTemplate = async (organizationId: number, templateId: number) =>
  client.POST("/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}/archive", {
    params: { path: { organizationId, templateId } },
  });

// ---------------------------------------------------------------------------
// 組織自帶 AI API key（FR-ORG-03、FR-OUT-02/08）；API 永遠不回明文 key
// ---------------------------------------------------------------------------
export const LIGHTHOUSE_AI_PROVIDERS = [
  "openai",
  "anthropic",
  "gemini",
  "groq",
  "openrouter",
] as const;
export type LighthouseAiProvider = (typeof LIGHTHOUSE_AI_PROVIDERS)[number];
export const lighthouseAiCredentialStatusSchema = z.enum([
  "unset",
  "set",
  "verified",
  "invalid",
  "disabled",
]);
export type LighthouseAiCredentialStatus = z.infer<typeof lighthouseAiCredentialStatusSchema>;

export const lighthouseAiCredentialSchema = z.object({
  organizationId: z.number().int().positive(),
  provider: z.enum(LIGHTHOUSE_AI_PROVIDERS),
  status: lighthouseAiCredentialStatusSchema,
  keyLast4: z.string().nullable(),
  lastTestedAt: nullableDateTimeSchema,
  lastTestError: z.string().nullable(),
  updatedAt: nullableDateTimeSchema,
  updatedBy: z.number().int().nullable(),
});
export type LighthouseAiCredential = z.infer<typeof lighthouseAiCredentialSchema>;
export const lighthouseAiCredentialResponseSchema = apiSuccessSchema(lighthouseAiCredentialSchema);
export const lighthouseAiCredentialTestResponseSchema = apiSuccessSchema(
  lighthouseAiCredentialSchema.extend({ ok: z.boolean(), message: z.string() })
);

export const LIGHTHOUSE_OUTCOME_PHASES = ["not_started", "in_progress", "ended"] as const;
export type LighthouseOutcomePhase = (typeof LIGHTHOUSE_OUTCOME_PHASES)[number];
export const LIGHTHOUSE_SUMMARY_MODES = ["platform", "own"] as const;
export type LighthouseSummaryMode = (typeof LIGHTHOUSE_SUMMARY_MODES)[number];
export const lighthouseOutcomeSummaryVersionSchema = z.object({
  id: z.number().int(),
  version: z.number().int().positive(),
  source: z.enum(["platform_ai", "own_ai", "manual"]),
  content: z.string(),
  provider: z.string().nullable(),
  modelName: z.string().nullable(),
  generatedAt: nullableDateTimeSchema,
  createdBy: z.object({ id: z.number().int(), nickname: z.string().nullable() }).nullable(),
  createdAt: z.string().datetime(),
  isCurrent: z.boolean(),
});
export type LighthouseOutcomeSummaryVersion = z.infer<typeof lighthouseOutcomeSummaryVersionSchema>;
export const lighthouseOutcomeSchema = z.object({
  cohortId: z.number().int().positive(),
  cohort: z.object({
    displayName: z.string(),
    programName: z.string(),
    startDate: z.string().datetime(),
    endDate: z.string().datetime(),
  }),
  phase: z.enum(LIGHTHOUSE_OUTCOME_PHASES),
  finalizedAt: nullableDateTimeSchema,
  overview: z.object({
    participants: z.number().int().nonnegative(),
    activatedPractices: z.number().int().nonnegative(),
    checkins: z.number().int().nonnegative(),
    comments: z.number().int().nonnegative(),
  }),
  ai: z.object({
    platformAvailable: z.boolean(),
    ownKey: z.object({
      status: lighthouseAiCredentialStatusSchema,
      provider: z.enum(LIGHTHOUSE_AI_PROVIDERS),
      keyLast4: z.string().nullable(),
    }),
    platformDailyLimit: z.number().int().positive(),
    platformUsedToday: z.number().int().nonnegative(),
  }),
  summary: z.object({
    current: lighthouseOutcomeSummaryVersionSchema.nullable(),
    versions: z.array(lighthouseOutcomeSummaryVersionSchema),
  }),
  practiceOutcomes: z.array(
    z.object({
      key: z.string().min(1),
      templateId: z.number().int().nullable(),
      practiceId: z.number().int().nullable(),
      title: z.string(),
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
      participants: z.number().int().nonnegative(),
      started: z.number().int().nonnegative(),
      completed: z.number().int().nonnegative(),
      checkins: z.number().int().nonnegative(),
      comments: z.number().int().nonnegative(),
    })
  ),
  participantProgress: z.array(
    z.object({
      userId: z.number().int(),
      nickname: z.string().nullable(),
      avatar: z.string().nullable(),
      practiceId: z.number().int(),
      practiceGroup: z.string().min(1),
      practiceTitle: z.string(),
      practiceStatus: z.string(),
      /** 與實踐詳情頁相同的既有進度值（FR-019），可能非整數、可能超過 100 */
      progressPercentage: z.number().nonnegative(),
      checkinCount: z.number().int().nonnegative(),
      minimumTargetCount: z.number().int().nonnegative(),
      receivedCommentCount: z.number().int().nonnegative(),
      publishedCommentCount: z.number().int().nonnegative(),
      lastActivityAt: nullableDateTimeSchema,
    })
  ),
  generatedAt: z.string().datetime(),
});
export type LighthouseOutcome = z.infer<typeof lighthouseOutcomeSchema>;
export const lighthouseOutcomeResponseSchema = apiSuccessSchema(lighthouseOutcomeSchema);
export const lighthouseOutcomeSummaryResponseSchema = apiSuccessSchema(
  lighthouseOutcomeSummaryVersionSchema
);

export const getLighthouseAiCredential = async (organizationId: number) =>
  client.GET("/api/v1/lighthouse/organizations/{organizationId}/ai-credentials", {
    params: { path: { organizationId } },
  });

export const setLighthouseAiCredential = async (
  organizationId: number,
  body: { provider: LighthouseAiProvider; apiKey: string }
) =>
  client.PUT("/api/v1/lighthouse/organizations/{organizationId}/ai-credentials", {
    params: { path: { organizationId } },
    body,
  });

export const clearLighthouseAiCredential = async (organizationId: number) =>
  client.DELETE("/api/v1/lighthouse/organizations/{organizationId}/ai-credentials", {
    params: { path: { organizationId } },
  });

export const testLighthouseAiCredential = async (organizationId: number) =>
  client.POST("/api/v1/lighthouse/organizations/{organizationId}/ai-credentials/test", {
    params: { path: { organizationId } },
  });

// ---------------------------------------------------------------------------
// 成果摘要與匯出稽核（FR-OUT-03/04/07）
// ---------------------------------------------------------------------------
export const generateLighthouseOutcomeSummary = async (
  programId: number,
  cohortId: number,
  mode: LighthouseSummaryMode
) =>
  client.POST("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/outcome/summary", {
    params: { path: { programId, cohortId } },
    body: { mode },
  });

export const saveLighthouseOutcomeSummary = async (
  programId: number,
  cohortId: number,
  content: string
) =>
  client.PUT("/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/outcome/summary", {
    params: { path: { programId, cohortId } },
    body: { content },
  });

export const recordLighthouseOutcomeExport = async (
  programId: number,
  cohortId: number,
  filename?: string
) =>
  client.POST(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/outcome/report-exported",
    { params: { path: { programId, cohortId } }, body: filename ? { filename } : {} }
  );

// ---------------------------------------------------------------------------
// 場次動態（FRD frd-activity-outcome-org.md §3.1）：打卡／留言回應／節奏變化合併
// ---------------------------------------------------------------------------
export const LIGHTHOUSE_ACTIVITY_TYPES = ["checkin", "comment", "rhythm"] as const;
export type LighthouseActivityType = (typeof LIGHTHOUSE_ACTIVITY_TYPES)[number];
export type LighthouseActivityQuery = {
  from?: string;
  to?: string;
  type?: LighthouseActivityType;
  practiceGroup?: string;
  q?: string;
  hasText?: boolean;
  limit?: number;
  offset?: number;
};
export const lighthouseActivityItemSchema = z.object({
  id: z.string(),
  type: z.enum(LIGHTHOUSE_ACTIVITY_TYPES),
  typeLabel: z.string(),
  occurredAt: z.string().datetime(),
  member: z.object({
    userId: z.number().int(),
    nickname: z.string().nullable(),
    avatar: z.string().nullable(),
  }),
  practice: z.object({ id: z.number().int(), title: z.string() }),
  summary: z.string(),
  hasText: z.boolean(),
  meta: z.record(z.string(), z.unknown()),
});
export type LighthouseActivityItem = z.infer<typeof lighthouseActivityItemSchema>;
export const lighthouseActivityResponseSchema = apiSuccessSchema(
  z.object({
    range: z.object({
      from: z.string(),
      to: z.string(),
      min: z.string(),
      max: z.string(),
      timezone: z.string(),
    }),
    filters: z.object({
      type: z.enum(LIGHTHOUSE_ACTIVITY_TYPES).nullable(),
      practiceGroup: z.string().nullable(),
      q: z.string().nullable(),
      hasText: z.boolean(),
    }),
    practices: z.array(lighthousePracticeGroupSchema),
    stats: z.object({
      checkins: z.number().int().nonnegative(),
      comments: z.number().int().nonnegative(),
      rhythm: z.number().int().nonnegative(),
      total: z.number().int().nonnegative(),
    }),
    total: z.number().int().nonnegative(),
    items: z.array(lighthouseActivityItemSchema),
  })
);
export type LighthouseActivityFeed = z.infer<typeof lighthouseActivityResponseSchema>["data"];
export const lighthouseActivityDetailSchema = lighthouseActivityItemSchema.extend({
  detail: z.string().nullable(),
  images: z.array(z.string()),
  target: z
    .object({ checkinId: z.number().int(), summary: z.string(), occurredAt: z.string().datetime() })
    .nullable(),
});
export type LighthouseActivityDetail = z.infer<typeof lighthouseActivityDetailSchema>;
export const lighthouseActivityDetailResponseSchema = apiSuccessSchema(
  lighthouseActivityDetailSchema
);

export const getLighthouseActivityDetail = async (
  programId: number,
  cohortId: number,
  type: LighthouseActivityType,
  activityId: string
) =>
  client.GET(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/activities/{type}/{activityId}",
    { params: { path: { programId, cohortId, type, activityId } } }
  );

/** Account-scoped Lighthouse preference, persisted by the authenticated backend. */
export const lighthousePreferencesResponseSchema = apiSuccessSchema(
  z.object({ organizationId: z.number().int().positive().nullable() })
);

/** Save the current account's organization; the backend validates membership and status. */
export const updateLighthousePreferences = async (organizationId: number) =>
  client.PATCH("/api/v1/lighthouse/preferences", { body: { organizationId } });
const cohortResourcesPath =
  "/api/v1/lighthouse/organizations/{organizationId}/templates/{templateId}/cohorts/{cohortId}/resources";
type CohortResourcesResponse =
  paths[typeof cohortResourcesPath]["get"]["responses"][200]["content"]["application/json"];
export type CohortTemplateResource = CohortResourcesResponse["data"][number];
export type CohortTemplateResourceInput = NonNullable<
  paths[typeof cohortResourcesPath]["put"]["requestBody"]
>["content"]["application/json"]["resources"][number];
export type CoachResourceBinding =
  paths["/api/v1/lighthouse/my-cohort-resource-bindings"]["get"]["responses"][200]["content"]["application/json"]["data"][number];

export const getCoachResourceBindings = () =>
  client.GET("/api/v1/lighthouse/my-cohort-resource-bindings");

export const getCohortTemplateResources = (
  organizationId: number,
  templateId: number,
  cohortId: number
) =>
  client.GET(cohortResourcesPath, { params: { path: { organizationId, templateId, cohortId } } });

export const saveCohortTemplateResources = (
  organizationId: number,
  templateId: number,
  cohortId: number,
  resources: CohortTemplateResourceInput[]
) =>
  client.PUT(cohortResourcesPath, {
    params: { path: { organizationId, templateId, cohortId } },
    body: { resources },
  });

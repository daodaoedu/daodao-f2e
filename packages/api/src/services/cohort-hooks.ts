"use client";

import { useMemo } from "react";
import type { z } from "zod";
import { EMPTY_QUERY_INIT, useInfinite, useQuery } from "../hooks";
import type {
  LighthouseActivityQuery,
  LighthouseArchiveType,
  LighthouseDashboardQuery,
  LighthouseParticipantsQuery,
} from "./cohort";
import {
  cohortJoinInfoResponseSchema,
  cohortMemberHomeResponseSchema,
  learnerCohortFeedResponseSchema,
  lighthouseActivityResponseSchema,
  lighthouseAiCredentialResponseSchema,
  lighthouseArchiveResponseSchema,
  lighthouseCoachFeedResponseSchema,
  lighthouseCohortEnrollmentsResponseSchema,
  lighthouseCohortListResponseSchema,
  lighthouseCohortMembersResponseSchema,
  lighthouseCohortResponseSchema,
  lighthouseDashboardResponseSchema,
  lighthouseFocusResponseSchema,
  lighthouseMessageListResponseSchema,
  lighthouseOrganizationCohortListResponseSchema,
  lighthouseOrganizationListResponseSchema,
  lighthouseOrganizationMembersResponseSchema,
  lighthouseOrganizationResponseSchema,
  lighthouseOutcomeResponseSchema,
  lighthouseParticipantCheckinsResponseSchema,
  lighthouseParticipantsResponseSchema,
  lighthousePreferencesResponseSchema,
  lighthouseProgramListResponseSchema,
  lighthouseTemplatesResponseSchema,
  myCohortsResponseSchema,
} from "./cohort";

function useValidatedResponse<TQuery extends { data?: unknown }, TSchema extends z.ZodTypeAny>(
  query: TQuery,
  schema: TSchema
): Omit<TQuery, "data"> & {
  data: z.output<TSchema> | undefined;
  validationError: z.ZodError | undefined;
} {
  const parsed = useMemo(
    () => (query.data ? schema.safeParse(query.data) : null),
    [query.data, schema]
  );
  return {
    ...query,
    data: parsed?.success ? (parsed.data as z.output<TSchema>) : undefined,
    validationError: parsed && !parsed.success ? parsed.error : undefined,
  };
}

export const useLighthouseOrganizations = (enabled = true) => {
  const query = useQuery("/api/v1/lighthouse/organizations", enabled ? EMPTY_QUERY_INIT : null);
  const validated = useValidatedResponse(query, lighthouseOrganizationListResponseSchema);
  return {
    ...validated,
    organizations: validated.data?.data,
  };
};

export const useLighthousePrograms = (organizationId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs",
    organizationId ? { params: { query: { organizationId } } } : null
  );
  const validated = useValidatedResponse(query, lighthouseProgramListResponseSchema);
  return {
    ...validated,
    programs: validated.data?.data,
  };
};

export const useLighthouseCohorts = (programId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts",
    programId ? { params: { path: { programId } } } : null
  );
  const validated = useValidatedResponse(query, lighthouseCohortListResponseSchema);
  return {
    ...validated,
    cohorts: validated.data?.data,
  };
};

/** 總覽卡片：組織底下所有場次（含草稿與封存），一次取回不必逐系列 N+1 */
export const useLighthouseOrganizationCohorts = (organizationId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/organizations/{organizationId}/cohorts",
    organizationId ? { params: { path: { organizationId } } } : null
  );
  const validated = useValidatedResponse(query, lighthouseOrganizationCohortListResponseSchema);
  return {
    ...validated,
    cohorts: validated.data?.data,
  };
};

export const useLighthouseCohort = (programId?: number, cohortId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}",
    programId && cohortId ? { params: { path: { programId, cohortId } } } : null
  );
  return useValidatedResponse(query, lighthouseCohortResponseSchema);
};

export const useLighthouseCohortMembers = (programId?: number, cohortId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/members",
    programId && cohortId ? { params: { path: { programId, cohortId } } } : null
  );
  return useValidatedResponse(query, lighthouseCohortMembersResponseSchema);
};

export const useLighthouseCohortEnrollments = (programId?: number, cohortId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/enrollments",
    programId && cohortId ? { params: { path: { programId, cohortId } } } : null
  );
  return useValidatedResponse(query, lighthouseCohortEnrollmentsResponseSchema);
};

const compactQuery = <T extends Record<string, unknown>>(query: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== "")
  ) as Partial<T>;

export const useLighthouseDashboard = (
  programId?: number,
  cohortId?: number,
  query: LighthouseDashboardQuery = {}
) => {
  const result = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/dashboard",
    programId && cohortId
      ? { params: { path: { programId, cohortId }, query: compactQuery(query) } }
      : null
  );
  return useValidatedResponse(result, lighthouseDashboardResponseSchema);
};

export const useLighthouseParticipants = (
  programId?: number,
  cohortId?: number,
  query: LighthouseParticipantsQuery = {}
) => {
  const result = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants",
    programId && cohortId
      ? { params: { path: { programId, cohortId }, query: compactQuery(query) } }
      : null
  );
  return useValidatedResponse(result, lighthouseParticipantsResponseSchema);
};

export const useLighthouseFocus = (programId?: number, cohortId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/focus",
    programId && cohortId ? { params: { path: { programId, cohortId } } } : null
  );
  return useValidatedResponse(query, lighthouseFocusResponseSchema);
};

/** 參與者 × 實踐打卡紀錄的第一頁（FR-006）；userId / practiceId 未定時不打 */
export const useLighthouseParticipantCheckins = (
  programId?: number,
  cohortId?: number,
  userId?: number,
  practiceId?: number
) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/practices/{practiceId}/checkins",
    programId && cohortId && userId && practiceId
      ? { params: { path: { programId, cohortId, userId, practiceId } } }
      : null
  );
  return useValidatedResponse(query, lighthouseParticipantCheckinsResponseSchema);
};

const LIGHTHOUSE_CHECKIN_PAGE_SIZE = 20;
type CheckinsPage = z.output<typeof lighthouseParticipantCheckinsResponseSchema>["data"];

/**
 * 參與者 × 實踐打卡紀錄的「載入更多」分頁（FR-006）：新到舊、cursor 由後端提供。
 * 已載入的頁面不會因載入下一頁而重排，抽屜的選取與捲動位置得以保留。
 * 任一頁 schema 不符即回報 validationError，不把已載入的頁數當成全部。
 */
export const useLighthouseParticipantCheckinPages = (
  programId?: number,
  cohortId?: number,
  userId?: number,
  practiceId?: number
) => {
  const enabled = Boolean(programId && cohortId && userId && practiceId);
  const result = useInfinite(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/practices/{practiceId}/checkins",
    (index, previousPage) => {
      if (!enabled || !programId || !cohortId || !userId || !practiceId) return null;
      if (index > 0 && !previousPage?.data?.nextCursor) return null;
      return {
        params: {
          path: { programId, cohortId, userId, practiceId },
          query: {
            limit: LIGHTHOUSE_CHECKIN_PAGE_SIZE,
            cursor: index === 0 ? undefined : (previousPage?.data?.nextCursor ?? undefined),
          },
        },
      };
    },
    { revalidateOnFocus: false, revalidateFirstPage: false }
  );
  const parsed = useMemo(() => {
    const pages: CheckinsPage[] = [];
    let validationError: z.ZodError | undefined;
    for (const raw of result.data ?? []) {
      const page = lighthouseParticipantCheckinsResponseSchema.safeParse(raw);
      if (!page.success) {
        validationError = page.error;
        break;
      }
      pages.push(page.data.data);
    }
    return { pages, validationError };
  }, [result.data]);
  const lastPage = parsed.pages.at(-1);
  const items = useMemo(() => {
    const byId = new Map<number, CheckinsPage["items"][number]>();
    for (const item of parsed.pages.flatMap((page) => page.items)) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
    return [...byId.values()];
  }, [parsed.pages]);
  return {
    first: parsed.pages[0],
    items,
    hasMore: Boolean(lastPage?.nextCursor),
    isLoading: enabled && result.isLoading,
    isLoadingMore: result.isValidating && result.size > parsed.pages.length,
    error: result.error,
    validationError: parsed.validationError,
    loadMore: () => result.setSize(result.size + 1),
    mutate: result.mutate,
  };
};

/** 參與者 × 實踐的整合留言紀錄（FR-006／007）；practiceId 必填，不混入其他實踐 */
export const useLighthouseParticipantMessages = (
  programId?: number,
  cohortId?: number,
  userId?: number,
  practiceId?: number
) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/participants/{userId}/messages",
    programId && cohortId && userId && practiceId
      ? { params: { path: { programId, cohortId, userId }, query: { practiceId } } }
      : null
  );
  return useValidatedResponse(query, lighthouseMessageListResponseSchema);
};

export const useLighthouseOutcome = (programId?: number, cohortId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/outcome",
    programId && cohortId ? { params: { path: { programId, cohortId } } } : null
  );
  return useValidatedResponse(query, lighthouseOutcomeResponseSchema);
};

export const useLighthouseCoachFeed = (programId?: number, cohortId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/feed",
    programId && cohortId
      ? { params: { path: { programId, cohortId }, query: { limit: 50 } } }
      : null
  );
  return useValidatedResponse(query, lighthouseCoachFeedResponseSchema);
};

export const useLighthouseOrganization = (organizationId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/organizations/{organizationId}",
    organizationId ? { params: { path: { organizationId } } } : null
  );
  return useValidatedResponse(query, lighthouseOrganizationResponseSchema);
};

export const useLighthouseOrganizationMembers = (organizationId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/organizations/{organizationId}/members",
    organizationId ? { params: { path: { organizationId } } } : null
  );
  return useValidatedResponse(query, lighthouseOrganizationMembersResponseSchema);
};

export const useLighthouseTemplates = (organizationId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/organizations/{organizationId}/templates",
    organizationId ? { params: { path: { organizationId } } } : null
  );
  return useValidatedResponse(query, lighthouseTemplatesResponseSchema);
};

export const useMyCohorts = (enabled = true) => {
  const query = useQuery("/api/v1/me/cohorts", enabled ? EMPTY_QUERY_INIT : null);
  return useValidatedResponse(query, myCohortsResponseSchema);
};

export const useCohortJoinInfo = (joinToken?: string | null) => {
  // 回到分頁時重新取：教練可能在頁面開著期間設了截止或暫停加入（daodao#281）
  const query = useQuery(
    "/api/v1/cohorts/join/{joinToken}",
    joinToken ? { params: { path: { joinToken } } } : null,
    { revalidateOnFocus: true }
  );
  return useValidatedResponse(query, cohortJoinInfoResponseSchema);
};

export const useCohortMemberHome = (cohortId?: number) => {
  const query = useQuery(
    "/api/v1/cohorts/{cohortId}",
    cohortId ? { params: { path: { cohortId } } } : null,
    { keepPreviousData: false, revalidateOnFocus: true }
  );
  return useValidatedResponse(query, cohortMemberHomeResponseSchema);
};

export const useLearnerCohortFeed = (cohortId: number, limit = 50) => {
  const query = useQuery(
    "/api/v1/cohorts/{cohortId}/feed",
    { params: { path: { cohortId }, query: { limit } } },
    { keepPreviousData: false }
  );
  return useValidatedResponse(query, learnerCohortFeedResponseSchema);
};

export const useLighthouseArchive = (
  organizationId?: number,
  type: LighthouseArchiveType = "templates"
) => {
  const query = useQuery(
    "/api/v1/lighthouse/organizations/{organizationId}/archive",
    organizationId ? { params: { path: { organizationId }, query: { type } } } : null
  );
  return useValidatedResponse(query, lighthouseArchiveResponseSchema);
};

export const useLighthouseAiCredential = (organizationId?: number) => {
  const query = useQuery(
    "/api/v1/lighthouse/organizations/{organizationId}/ai-credentials",
    organizationId ? { params: { path: { organizationId } } } : null
  );
  return useValidatedResponse(query, lighthouseAiCredentialResponseSchema);
};

export const useLighthouseActivities = (
  programId?: number,
  cohortId?: number,
  query: LighthouseActivityQuery = {}
) => {
  const result = useQuery(
    "/api/v1/lighthouse/programs/{programId}/cohorts/{cohortId}/activities",
    programId && cohortId
      ? { params: { path: { programId, cohortId }, query: compactQuery(query) } }
      : null
  );
  return useValidatedResponse(result, lighthouseActivityResponseSchema);
};

/** Restore this account's saved Lighthouse organization. */
export const useLighthousePreferences = () => {
  const query = useQuery("/api/v1/lighthouse/preferences", EMPTY_QUERY_INIT);
  return useValidatedResponse(query, lighthousePreferencesResponseSchema);
};

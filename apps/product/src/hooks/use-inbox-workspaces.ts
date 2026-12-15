"use client";

import {
  getLighthouseOrganizationCohorts,
  lighthouseOrganizationCohortListResponseSchema,
  useLighthouseOrganizations,
} from "@daodao/api";
import { useAuthContext } from "@daodao/auth";
import { useSearchParams } from "@daodao/i18n/navigation";
import useSWR from "swr";
import {
  InboxScope,
  InboxWorkspaceQuery,
  readInboxOrganizationId,
  readInboxScope,
} from "@/lib/inbox-workspace";

export function useInboxWorkspaces() {
  const search = useSearchParams();
  const { isAuthenticated, isLoading: authLoading, user } = useAuthContext();
  const memberships = useLighthouseOrganizations(isAuthenticated);
  const organizations = (memberships.organizations ?? []).filter(
    ({ status }) => status === "active"
  );
  const organizationIds = organizations.map(({ id }) => id);
  const scope = readInboxScope(search);
  const organization =
    organizations.find(({ id }) => id === readInboxOrganizationId(search)) ?? organizations[0];
  const fromLighthouse = search.get(InboxWorkspaceQuery.entry) === InboxScope.lighthouse;

  const cohorts = useSWR(
    user && organizationIds.length
      ? (["inbox-cohort-organizations", user.id, organizationIds] as const)
      : null,
    async ([, , ids]) => {
      const groups = await Promise.all(
        ids.map(async (id) => {
          const result = await getLighthouseOrganizationCohorts(id);
          const parsed = lighthouseOrganizationCohortListResponseSchema.safeParse(result.data);
          if (result.error || !parsed.success) throw new Error("Unable to resolve inbox cohorts");
          return parsed.data.data.map(({ id: cohortId }) => [cohortId, id] as const);
        })
      );
      return new Map(groups.flat());
    }
  );

  return {
    organizations,
    organization,
    scope,
    fromLighthouse,
    cohortOrganizations: cohorts.data ?? new Map<number, number>(),
    isLoading:
      authLoading ||
      memberships.isLoading ||
      (organizationIds.length > 0 && !cohorts.data && !cohorts.error),
    error: memberships.error || memberships.validationError || cohorts.error,
    retry: () => void Promise.allSettled([memberships.mutate(), cohorts.mutate()]),
  };
}

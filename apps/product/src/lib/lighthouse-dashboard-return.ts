import type { LighthouseParticipantsSort } from "@daodao/api";
import { getStorage, StorageEnum } from "@daodao/shared";

export const LIGHTHOUSE_DASHBOARD_RETURN_KEY = "cohortReturn";
export const LIGHTHOUSE_DASHBOARD_RETURN_VALUE = "dashboard";
export const LIGHTHOUSE_PARTICIPANTS_HEADING = "dashboard-participants-title";

export interface ILighthouseDashboardScope {
  userId: number | string;
  programId: number;
  cohortId: number;
}

export interface ILighthouseDashboardReturnFilters {
  practiceGroup?: string;
  range: { from?: string; to?: string };
  selectedHeatDate?: string;
  table: {
    searchInput: string;
    practice: string;
    from: string;
    to: string;
    sort: LighthouseParticipantsSort;
    order: "asc" | "desc";
  };
}

type DashboardReturnSnapshotType = ILighthouseDashboardScope & {
  filters: ILighthouseDashboardReturnFilters;
};

export function saveLighthouseDashboardFilters(
  scope: ILighthouseDashboardScope,
  filters: ILighthouseDashboardReturnFilters
) {
  getStorage<DashboardReturnSnapshotType>(StorageEnum.LighthouseDashboardReturn).set({
    ...scope,
    filters,
  });
}

export function readLighthouseDashboardFilters(scope: ILighthouseDashboardScope) {
  const snapshot = getStorage<DashboardReturnSnapshotType>(
    StorageEnum.LighthouseDashboardReturn
  ).get();
  if (
    snapshot?.userId === scope.userId &&
    snapshot.programId === scope.programId &&
    snapshot.cohortId === scope.cohortId
  )
    return snapshot.filters;
  return undefined;
}

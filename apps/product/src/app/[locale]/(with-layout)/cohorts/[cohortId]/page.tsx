import { CohortAdminHomePage } from "@/components/cohort/cohort-admin-home-page";
import { CohortMemberPage } from "@/components/cohort/cohort-member-page";
import { CohortParticipantPreview } from "@/components/cohort/cohort-participant-preview";
import { CohortQueryScope } from "@/components/cohort/cohort-query-scope";

export default async function CohortHomePage({
  params,
  searchParams,
}: PageProps<"/[locale]/cohorts/[cohortId]">) {
  const { cohortId } = await params;
  const { programId, view } = await searchParams;
  const parsedProgramId = Number(Array.isArray(programId) ? programId[0] : programId);
  if (Number.isSafeInteger(parsedProgramId) && parsedProgramId > 0) {
    if (view === "participant") {
      return (
        <CohortQueryScope key={`${parsedProgramId}/${cohortId}`}>
          <CohortParticipantPreview programId={parsedProgramId} cohortId={Number(cohortId)} />
        </CohortQueryScope>
      );
    }
    return <CohortAdminHomePage programId={parsedProgramId} cohortId={Number(cohortId)} />;
  }
  return <CohortMemberPage cohortId={Number(cohortId)} />;
}

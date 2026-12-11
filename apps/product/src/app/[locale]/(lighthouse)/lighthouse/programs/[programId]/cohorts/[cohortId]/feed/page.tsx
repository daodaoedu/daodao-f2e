import { CohortActivity } from "@/components/lighthouse/cohort-activity";

export default async function LighthouseCohortFeedPage({
  params,
  searchParams,
}: PageProps<"/[locale]/lighthouse/programs/[programId]/cohorts/[cohortId]/feed">) {
  const [{ programId, cohortId }, { checkinId }] = await Promise.all([params, searchParams]);
  const initialCheckinId =
    typeof checkinId === "string" && /^[1-9]\d{0,9}$/.test(checkinId) ? checkinId : undefined;
  return (
    <CohortActivity
      key={`${programId}/${cohortId}/${initialCheckinId ?? ""}`}
      programId={Number(programId)}
      cohortId={Number(cohortId)}
      initialCheckinId={initialCheckinId}
    />
  );
}

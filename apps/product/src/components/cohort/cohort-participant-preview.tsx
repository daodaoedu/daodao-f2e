"use client";

import {
  useCohortJoinInfo,
  useLighthouseCohort,
  useLighthouseCohortEnrollments,
  useLighthouseParticipantCheckins,
  useLighthouseParticipants,
  usePracticeById,
} from "@daodao/api";
import { useTranslations } from "@daodao/i18n";
import { Spinner } from "@daodao/ui/components/spinner";
import { InProgressTaskCard } from "@/components/dashboard";
import { CohortErrorState } from "@/components/lighthouse/cohort-error-state";
import { mapPracticeStatusToTaskStatus } from "@/constants/task-status";
import { CohortMemberView } from "./cohort-member-page";

interface CohortPreviewProps {
  programId: number;
  cohortId: number;
}

export function CohortParticipantPreview({ programId, cohortId }: CohortPreviewProps) {
  const t = useTranslations("cohort");
  const cohortQuery = useLighthouseCohort(programId, cohortId);
  const enrollments = useLighthouseCohortEnrollments(programId, cohortId);
  const participants = useLighthouseParticipants(programId, cohortId);
  const cohort = cohortQuery.data?.data;
  const joinInfo = useCohortJoinInfo(cohort?.organizationName ? undefined : cohort?.joinToken);
  const queries = [cohortQuery, enrollments, participants];

  if (queries.some((query) => query.isLoading)) return <Spinner aria-label={t("loading")} />;
  if (!cohort || queries.some((query) => query.error || query.validationError)) {
    return (
      <CohortErrorState
        message={t("load_failed")}
        retryLabel={t("retry")}
        onRetry={() => {
          for (const query of queries) void query.mutate();
        }}
      />
    );
  }

  const records = participants.data?.data.items ?? [];
  const activeMembers = new Set(records.map((record) => record.userId));
  const members =
    enrollments.data?.data.filter(
      (member) => member.status === "joined" && member.role === "member" && member.userId != null
    ) ?? [];
  const member =
    members.find((member) => member.userId != null && activeMembers.has(member.userId)) ??
    members[0];
  const practices = records.filter((record) => record.userId === member?.userId);
  const organizationName = cohort.organizationName ?? joinInfo.data?.data.organization.name;
  return (
    <CohortMemberView
      cohortId={cohortId}
      cohort={cohort}
      organizationName={organizationName}
      exportOptIn={member?.exportOptIn ?? true}
      practiceCount={practices.length}
      rosterHref={`/cohorts/${cohortId}?programId=${programId}`}
    >
      {practices.map((record) => (
        <PreviewPracticeCard
          key={record.practiceId}
          programId={programId}
          cohortId={cohortId}
          userId={record.userId}
          practiceId={record.practiceId}
        />
      ))}
    </CohortMemberView>
  );
}

function PreviewPracticeCard({
  programId,
  cohortId,
  userId,
  practiceId,
}: CohortPreviewProps & {
  userId: number;
  practiceId: number;
}) {
  const t = useTranslations("cohort");
  const record = useLighthouseParticipantCheckins(programId, cohortId, userId, practiceId);
  const detail = record.data?.data;
  const externalId = detail?.practice.externalId;
  const query = usePracticeById(externalId ?? undefined);
  const practice = query.data?.data;
  if (record.isLoading || query.isLoading) return <Spinner aria-label={t("loading")} />;
  if (record.error || !detail || !externalId || query.error || !practice) {
    return (
      <CohortErrorState
        message={t("load_failed")}
        retryLabel={t("retry")}
        onRetry={() => {
          void record.mutate();
          if (externalId) void query.mutate();
        }}
      />
    );
  }
  const params = new URLSearchParams({
    view: "cohort-admin",
    programId: String(programId),
    cohortId: String(cohortId),
    members: [userId, practiceId].join(":"),
    memberIndex: "0",
    from: "participant-preview",
  });
  return (
    <InProgressTaskCard
      id={externalId}
      title={practice.title}
      description={practice.practiceAction ?? ""}
      checkInCount={practice.checkInCount ?? detail.total}
      progress={practice.progressPercentage ?? 0}
      messagesCount={0}
      isUnreadMessages={false}
      theme={practice.themeColor || "#FCDD84"}
      status={mapPracticeStatusToTaskStatus(practice.status)}
      presentation="cohort"
      cohortId={cohortId}
      previewHref={`/practices/${externalId}?${params}`}
      startDate={practice.startDate}
      endDate={practice.endDate}
    />
  );
}

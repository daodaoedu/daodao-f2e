export interface CohortParticipantPracticeRef {
  userId: number;
  practiceId: number;
}

/** Invalid lists are rejected intact so the caller's index never shifts to another person. */
export function parseCohortParticipantRefs(value: string | null): CohortParticipantPracticeRef[] {
  if (!value) return [];
  const result: CohortParticipantPracticeRef[] = [];
  const seenUsers = new Set<number>();
  for (const entry of value.split(",")) {
    if (!/^[1-9]\d*:[1-9]\d*$/.test(entry)) return [];
    const [userId, practiceId] = entry.split(":").map(Number);
    if (
      userId === undefined ||
      practiceId === undefined ||
      !Number.isSafeInteger(userId) ||
      !Number.isSafeInteger(practiceId) ||
      seenUsers.has(userId)
    )
      return [];
    seenUsers.add(userId);
    result.push({ userId, practiceId });
  }
  return result;
}

/** The dashboard lists practices, but previous/next navigation steps through people. */
export function dashboardParticipantContext(
  rows: readonly CohortParticipantPracticeRef[],
  selected: CohortParticipantPracticeRef
) {
  const practices = new Map<number, number>();
  for (const { userId, practiceId } of rows) {
    if (!practices.has(userId)) practices.set(userId, practiceId);
  }
  practices.set(selected.userId, selected.practiceId);
  return {
    members: Array.from(practices, ([userId, practiceId]) => `${userId}:${practiceId}`).join(","),
    memberIndex: Array.from(practices.keys()).indexOf(selected.userId),
  };
}

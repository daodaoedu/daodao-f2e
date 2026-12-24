import {
  type ActivityDetailType,
  type ActivitySummaryType,
  ApiError,
  getPublicActivities,
  getPublicActivityDetail,
  getServerActivityApiUrl,
} from "@daodao/api";
import { cache } from "react";

/** Explicitly pick the fields the public view needs before serialization to the browser. */
function publicSummary(activity: ActivitySummaryType): ActivitySummaryType {
  return {
    id: activity.id,
    displayName: activity.displayName,
    tagline: activity.tagline,
    programName: activity.programName,
    description: activity.description,
    organizationName: activity.organizationName,
    host: {
      userId: activity.host.userId,
      name: activity.host.name,
      avatar: activity.host.avatar,
      identifier: activity.host.identifier,
    },
    startDate: activity.startDate,
    endDate: activity.endDate,
    joinDeadline: activity.joinDeadline,
    capacity: activity.capacity,
    participantCount: activity.participantCount,
    interactionModes: activity.interactionModes,
    location: null,
    hasLocation: activity.hasLocation ?? Boolean(activity.location?.trim()),
    feeType: activity.feeType,
    feeAmount: activity.feeAmount,
    signupMethod: activity.signupMethod,
    templateCount: activity.templateCount,
    runStatus: activity.runStatus,
    canJoin: activity.canJoin,
    unavailableReason: activity.unavailableReason,
    isJoined: false,
    joinToken: activity.joinToken,
  };
}

// Next dev can serialize a resolved API response for Flight diagnostics. Replace the
// response data with the projected data too, so the diagnostic sees the same public fields.
export async function loadPublicActivities() {
  const result = await getPublicActivities(undefined, getServerActivityApiUrl());
  const { response, data } = result;
  if (!response.ok || !data) {
    delete result.error;
    throw new ApiError(response.status, "Unable to load public activities");
  }
  data.data = data.data.map(publicSummary);
  data.meta = { endedTruncated: data.meta?.endedTruncated === true };
  return { data: data.data, meta: data.meta };
}

/** Metadata and the page share this read within the same request. */
export const loadPublicActivity = cache(async (id: number): Promise<ActivityDetailType | null> => {
  const result = await getPublicActivityDetail(id, getServerActivityApiUrl());
  const { response, data } = result;
  if (!response.ok || !data) {
    delete result.error;
    if (response.status === 404) return null;
    throw new ApiError(response.status, "Unable to load public activity");
  }
  const activity = data.data;
  data.data = {
    ...publicSummary(activity),
    timezone: activity.timezone,
    sessions: activity.sessions.map(({ id, sessionDate, startTime, endTime }) => ({
      id,
      sessionDate,
      startTime,
      endTime,
    })),
    hasMeetingUrl: activity.hasMeetingUrl,
    meetingUrl: null,
    externalSignupUrl: activity.externalSignupUrl,
    organization: {
      name: activity.organization.name,
      bio: activity.organization.bio,
      externalLink: activity.organization.externalLink,
    },
    inviteMessage: null,
  };
  return data.data;
});

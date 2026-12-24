"use client";

import { type ActivityDetailType, isApiError, useActivityDetail } from "@daodao/api";
import { useAuthContext } from "@daodao/auth";
import { useRouter } from "@daodao/i18n/navigation";
import { useEffect } from "react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { ActivityDetailView } from "./activity-detail-view";

export function ActivityDetail({ initialActivity }: { initialActivity: ActivityDetailType }) {
  const router = useRouter();
  const { user, isLoading, authCheckUnavailable } = useAuthContext();
  const viewer = isLoading || authCheckUnavailable ? undefined : (user?.id ?? null);
  const { data, error } = useActivityDetail(initialActivity.id, viewer);
  const removed = isApiError(error) && error.status === 404;

  useEffect(() => {
    if (removed) router.refresh();
  }, [removed, router]);

  return (
    <ActivityDetailView
      activity={error ? initialActivity : (data?.data ?? initialActivity)}
      headerActions={<CopyLinkButton href={`/activities/${initialActivity.id}`} />}
    />
  );
}

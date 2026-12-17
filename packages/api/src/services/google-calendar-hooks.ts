"use client";

import useSWR from "swr";
import { getGoogleCalendar } from "./google-calendar";
import { useCurrentUser } from "./user-hooks";

export function useGoogleCalendar() {
  const user = useCurrentUser();
  const id = user.data?.data.id;
  const calendar = useSWR(id ? ["google-calendar", id] : null, getGoogleCalendar, {
    keepPreviousData: false,
    revalidateOnFocus: true,
    refreshInterval: (data) =>
      data?.status === "pending"
        ? 10000
        : data?.linked && data.status === "idle" && data.enabled
          ? 60000
          : 0,
  });
  return {
    data: calendar.data,
    error: user.error || calendar.error,
    refresh: id ? calendar.mutate : user.mutate,
  };
}

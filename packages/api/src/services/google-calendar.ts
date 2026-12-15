"use client";

import { client } from "../client";
import { apiErrorFromBody } from "../errors";

const path = "/api/v1/me/google-calendar";

export async function getGoogleCalendar() {
  const result = await client.GET(path, { cache: "no-store" });
  const { response, error } = result;
  if (error || !result.data) throw apiErrorFromBody(response.status, error, "無法載入 Google 日曆");
  return result.data.data;
}

export async function authorizeGoogleCalendar() {
  const result = await client.POST("/api/v1/me/google-calendar/connect", {
    body: { consent: true },
  });
  const { response, error } = result;
  if (error || !result.data) throw apiErrorFromBody(response.status, error, "無法連結 Google 日曆");
  const url = new URL(result.data.data.url);
  if (url.origin !== "https://accounts.google.com" || url.username || url.password)
    throw new Error("Invalid Google authorization URL");
  return url.href;
}

export async function changeGoogleCalendar(
  change: { enabled: boolean } | { calendarId: string } | "retry" | "disconnect"
) {
  const result =
    change === "retry"
      ? await client.POST("/api/v1/me/google-calendar/retry", { body: {} })
      : change === "disconnect"
        ? await client.DELETE(path)
        : await client.PATCH(path, { body: change });
  if (result.error || !result.data?.data.ok)
    throw apiErrorFromBody(result.response.status, result.error, "無法更新 Google 日曆");
}

import createClient from "openapi-fetch";
import { getApiBaseUrl } from "../client";
import type { paths } from "../types";

// The shared client injects credentials (including a mobile bearer token). Keep
// both anonymous visitors and owner previews outside that middleware entirely.
function anonymousClient() {
  return createClient<paths>({
    baseUrl: getApiBaseUrl(),
    credentials: "omit",
    cache: "no-store",
  });
}

export async function getAnonymousPractices(userId: string) {
  const { data, error, response } = await anonymousClient().GET("/api/v1/practices/user/{userId}", {
    params: { path: { userId }, query: { status: "all" } },
  });
  if (error || !response.ok || !data?.success || !Array.isArray(data.data)) {
    throw new Error("Unable to load public practices");
  }
  return data.data.filter(
    (item) =>
      item.privacyStatus === "public" ||
      (item.privacyStatus === "delayed" && item.status === "completed")
  );
}

export async function getAnonymousPersonaPrompt(
  userId: string,
  locale: "en" | "zh-TW",
  exclude?: number
) {
  const { data, error, response } = await anonymousClient().GET(
    "/api/v1/persona/profile/{userId}",
    {
      params: { path: { userId }, query: { locale, exclude } },
    }
  );
  if (error || !response.ok || !data?.success || !Array.isArray(data.data?.questions)) {
    throw new Error("Unable to load public persona");
  }
  // Anonymous viewers see the locked question only. Do not cache the answers,
  // reaction IDs, or viewer-specific unlock state returned by older servers.
  const question = data.data.questions[0];
  return question ? { id: question.id, prompt: question.prompt } : null;
}

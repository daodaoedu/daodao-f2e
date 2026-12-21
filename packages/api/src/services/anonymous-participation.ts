import createClient from "openapi-fetch";
import { client, getApiBaseUrl } from "../client";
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

// Compute filter totals from the visible rows, never from an unfiltered server total.
async function readPractices(api: ReturnType<typeof anonymousClient>, userId: string) {
  const items = [];
  for (let page = 1; ; page++) {
    const { data, error, response } = await api.GET("/api/v1/practices/user/{userId}", {
      params: { path: { userId }, query: { status: "all", limit: 100, page } },
    });
    if (error || !response.ok || !data?.success || !Array.isArray(data.data)) {
      throw new Error("Unable to load practices");
    }
    items.push(...data.data);
    if (!data.pagination?.hasNext || page >= data.pagination.totalPages) return items;
  }
}

export function getMemberPractices(userId: string) {
  return readPractices(client, userId);
}

export async function getAnonymousPractices(userId: string) {
  const items = await readPractices(anonymousClient(), userId);
  return items.filter(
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

import { z } from "zod";
import { getApiBaseUrl, unauthorizedHandler } from "../client";
import { apiErrorFromBody } from "../errors";

const service = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
});
const programme = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  start: z.string(),
  end: z.string(),
  description: z.string().optional(),
  format: z.string().optional(),
});
const portfolio = z.object({
  partner: z.literal(true),
  recent: z.array(programme),
  past: z.array(programme),
  services: z.array(service),
  joined: z.number().int().nonnegative().optional(),
});
export type ProfilePortfolio = z.infer<typeof portfolio>;

// Only partner payloads with complete public collections may reach the page.
// Never forward extra API fields (e.g. participants or owner-only drafts) to the client.
export function readProfilePortfolio(value: unknown): ProfilePortfolio | undefined {
  const parsed = portfolio.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

const saved = z.object({
  success: z.literal(true),
  data: z.object({ services: z.array(service) }),
});
export async function saveProfileServices(profileId: string, services: z.infer<typeof service>[]) {
  const response = await unauthorizedHandler.wrapFetch(
    `${getApiBaseUrl()}/api/v1/users/me/portfolio/services`,
    {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profileId, services: z.array(service).parse(services) }),
    }
  );
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw apiErrorFromBody(response.status, body, "Failed to save profile services");
  }
  return saved.parse(await response.json()).data.services;
}

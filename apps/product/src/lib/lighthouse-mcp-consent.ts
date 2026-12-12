const OPAQUE_ID = /^[A-Za-z0-9_-]{43}$/;

export function isLighthouseMcpTransaction(value: unknown): value is string {
  return typeof value === "string" && OPAQUE_ID.test(value);
}

export type LighthouseMcpAccess = "read" | "manage";

/** Worker 只在 ChatGPT 申請寫入範圍時帶 access=manage；其他值一律視為唯讀。 */
export function parseLighthouseMcpAccess(value: unknown): LighthouseMcpAccess {
  return value === "manage" ? "manage" : "read";
}

export function getLighthouseMcpCallback(origin: string | undefined): string | null {
  if (!origin) return null;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || (origin !== url.origin && origin !== `${url.origin}/`)) {
      return null;
    }
    return `${url.origin}/oauth/complete`;
  } catch {
    return null;
  }
}

function postLighthouseMcpRequest(
  apiOrigin: string,
  action: "consent" | "revoke-all",
  body: object
) {
  return fetch(new URL(`/api/v1/lighthouse-mcp/${action}`, apiOrigin), {
    method: "POST",
    credentials: "include",
    redirect: "error",
    cache: "no-store",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function requestLighthouseMcpCode(
  apiOrigin: string,
  transactionId: string,
  access: LighthouseMcpAccess = "read"
): Promise<string | null> {
  const response = await postLighthouseMcpRequest(
    apiOrigin,
    "consent",
    access === "manage"
      ? { transactionId, scopes: ["checkins:read", "lighthouse:manage"] }
      : { transactionId }
  );
  if (!response.ok) return null;

  const payload: { success?: unknown; data?: { code?: unknown } } = await response.json();
  return payload?.success === true && isLighthouseMcpTransaction(payload.data?.code)
    ? payload.data.code
    : null;
}

export async function revokeLighthouseMcpAccess(apiOrigin: string): Promise<boolean> {
  const response = await postLighthouseMcpRequest(apiOrigin, "revoke-all", {});
  return response.status === 204;
}

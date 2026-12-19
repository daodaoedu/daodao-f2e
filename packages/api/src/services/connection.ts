import { getRequiredEnv } from "@daodao/config";
import { client, getApiBaseUrl, unauthorizedHandler } from "../client";
import { apiErrorFromBody } from "../errors";

// ============================================================================
// Types
// (Follow/Connection API は types.ts 生成前のため手動定義)
// ============================================================================

export interface IConnectionRequest {
  requestId: number;
  requesterExternalId: string;
  requesterNickname: string | null;
  requesterPhotoUrl: string | null;
  receiverExternalId: string;
  receiverNickname: string | null;
  receiverPhotoUrl: string | null;
  intent: string | null;
  interactionCount: number;
  createdAt: string;
}

export interface IConnectionItem {
  connectionId: number;
  userId: number;
  externalId: string;
  nickname: string | null;
  photoUrl: string | null;
  connectedAt: string;
}

export interface IConnectionStatus {
  status: "none" | "incoming" | "outgoing" | "connected";
  isConnected: boolean;
  requestId: number | null;
  interactionCount: number;
  hasBypass: boolean;
}

export interface IApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export type IPaginatedConnectionRequests = IApiResponse<IConnectionRequest[]>;
export type IPaginatedConnections = IApiResponse<IConnectionItem[]>;
export type IConnectionStatusResponse = IApiResponse<IConnectionStatus>;

export interface ISendConnectionRequestBody {
  receiverExternalId: string;
  intent?: string;
  contextPracticeExternalId?: string;
}

export interface IPaginationParams {
  page?: number;
  limit?: number;
}

// ============================================================================
// API Functions
// ============================================================================

const getBaseUrl = () => getApiBaseUrl();

export const sendConnectionRequest = async (
  body: ISendConnectionRequestBody
): Promise<IConnectionRequest> => {
  const res = await unauthorizedHandler.wrapFetch(`${getBaseUrl()}/api/v1/connections/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw apiErrorFromBody(res.status, err, "發送連結請求失敗");
  }
  return res.json();
};

export const respondConnectionRequest = async (
  requestId: string,
  action: "accept" | "reject"
): Promise<void> => {
  const res = await unauthorizedHandler.wrapFetch(
    `${getBaseUrl()}/api/v1/connections/request/${requestId}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
      credentials: "include",
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw apiErrorFromBody(res.status, err, "操作失敗");
  }
};

export const withdrawConnectionRequest = async (requestId: string): Promise<void> => {
  const res = await unauthorizedHandler.wrapFetch(
    `${getBaseUrl()}/api/v1/connections/request/${requestId}`,
    { method: "DELETE", credentials: "include" }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw apiErrorFromBody(res.status, err, "撤回失敗");
  }
};

export const disconnectUser = async (userId: string): Promise<void> => {
  const res = await unauthorizedHandler.wrapFetch(`${getBaseUrl()}/api/v1/connections/${userId}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw apiErrorFromBody(res.status, err, "解除連結失敗");
  }
};

export const getConnectionStatus = async (userId: string): Promise<IConnectionStatusResponse> => {
  const res = await unauthorizedHandler.wrapFetch(
    `${getBaseUrl()}/api/v1/connections/status/${userId}`,
    { credentials: "include" }
  );
  if (!res.ok) throw new Error("載入連結狀態失敗");
  return res.json();
};

export const getConnections = async (
  params?: IPaginationParams
): Promise<IPaginatedConnections> => {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const res = await unauthorizedHandler.wrapFetch(`${getBaseUrl()}/api/v1/connections?${query}`, {
    credentials: "include",
  });
  if (!res.ok) throw new Error("載入夥伴列表失敗");
  return res.json();
};

/** SSR only. Call after verifying that the session owns the requested profile. */
export async function getOwnerConnectionCount(cookieHeader: string): Promise<number | null> {
  if (typeof window !== "undefined" || !/^[\w-]+=[^;\s]+$/.test(cookieHeader)) return null;

  try {
    // Use the same Web API origin as the session lookup, never a mobile or default origin.
    const baseUrl = getRequiredEnv("NEXT_PUBLIC_API_URL").replace(/\/$/, "");
    const limit = 100;
    const ids = new Set<number>();
    const signal = AbortSignal.timeout(5000);
    // The public profile hides the owner's total too. The list response omits pagination.
    for (let page = 1; !signal.aborted; page++) {
      const { data, error, response } = await client.GET("/api/v1/connections", {
        baseUrl,
        params: { query: { page, limit } },
        headers: { Cookie: cookieHeader },
        cache: "no-store",
        signal,
      });
      if (error || !response.ok || data?.success !== true || !Array.isArray(data.data)) return null;
      if (data.data.length > limit) return null;
      for (const { connectionId } of data.data) {
        if (!Number.isSafeInteger(connectionId) || connectionId < 1 || ids.has(connectionId)) {
          return null;
        }
        ids.add(connectionId);
      }
      if (data.data.length < limit) return ids.size;
    }
  } catch {
    // An unavailable count must never appear as zero or as a partial total.
    return null;
  }
  return null;
}

export const getIncomingConnectionRequests = async (
  params?: IPaginationParams
): Promise<IPaginatedConnectionRequests> => {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const res = await unauthorizedHandler.wrapFetch(
    `${getBaseUrl()}/api/v1/connections/requests/incoming?${query}`,
    { credentials: "include" }
  );
  if (!res.ok) throw new Error("載入收到的請求失敗");
  return res.json();
};

export const getOutgoingConnectionRequests = async (
  params?: IPaginationParams
): Promise<IPaginatedConnectionRequests> => {
  const query = new URLSearchParams();
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const res = await unauthorizedHandler.wrapFetch(
    `${getBaseUrl()}/api/v1/connections/requests/outgoing?${query}`,
    { credentials: "include" }
  );
  if (!res.ok) throw new Error("載入發出的請求失敗");
  return res.json();
};

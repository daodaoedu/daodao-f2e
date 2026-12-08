import { resolveAiApiBaseUrl } from "./ai-api-config";
import { authStorage, refreshTokens } from "./auth-storage";

const AI_API_BASE_URL = resolveAiApiBaseUrl(
  process.env.EXPO_PUBLIC_AI_API_URL,
  typeof __DEV__ !== "undefined" && __DEV__
);
const REQUEST_TIMEOUT = 30000;

interface IAiApiRequestOptions extends RequestInit {
  skipAuth?: boolean;
  timeout?: number;
}

function getUrl(path: string) {
  return path.startsWith("http") ? path : `${AI_API_BASE_URL}${path}`;
}

async function refreshAccessToken() {
  // refreshTokens 本身已合併同時發生的刷新
  await refreshTokens();
  const accessToken = await authStorage.getAccessToken();
  if (!accessToken) {
    throw new Error("Authentication required");
  }

  return accessToken;
}

async function getHeaders(options: RequestInit, skipAuth: boolean) {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (!skipAuth) {
    const accessToken = await authStorage.getAccessToken();
    if (accessToken) {
      (headers as Record<string, string>).Authorization = `Bearer ${accessToken}`;
    }
  }

  return headers;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type");
  if (contentType?.includes("application/json")) {
    return response.json();
  }

  return undefined as T;
}

export async function aiApiClient<T>(path: string, options: IAiApiRequestOptions = {}): Promise<T> {
  const { skipAuth = false, timeout = REQUEST_TIMEOUT, ...fetchOptions } = options;
  const headers = await getHeaders(fetchOptions, skipAuth);
  const url = getUrl(path);

  try {
    let response = await fetchWithTimeout(url, { ...fetchOptions, headers }, timeout);

    if (response.status === 401 && !skipAuth) {
      let newToken: string;
      try {
        newToken = await refreshAccessToken();
      } catch {
        throw new Error("Authentication required");
      }
      (headers as Record<string, string>).Authorization = `Bearer ${newToken}`;
      // 重試也要有自己的 timeout，否則 backend 不回應時畫面會一直轉圈（daodao-f2e#1081）
      response = await fetchWithTimeout(url, { ...fetchOptions, headers }, timeout);
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Request failed: ${response.status}`);
    }

    return parseResponse<T>(response);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Request timeout");
    }

    throw error;
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, timeout: number) {
  const controller = new AbortController();
  const callerSignal = init.signal;
  const abortFromCaller = () => controller.abort();
  if (callerSignal?.aborted) controller.abort();
  callerSignal?.addEventListener("abort", abortFromCaller);
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
    callerSignal?.removeEventListener("abort", abortFromCaller);
  }
}

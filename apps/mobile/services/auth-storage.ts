import * as SecureStore from "expo-secure-store";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://api.daodao.so";
const REQUEST_TIMEOUT = 30000;

const KEYS = {
  ACCESS_TOKEN: "daodao_access_token",
  REFRESH_TOKEN: "daodao_refresh_token",
  USER: "daodao_user",
} as const;

export interface IStoredUser {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

let inFlightRefresh: Promise<void> | null = null;

/**
 * 刷新 token。同時有多個請求拿到 401 時共用同一次刷新（daodao-f2e#783）：
 * refresh token 會輪替，平行送出多次刷新會讓彼此失效、把使用者登出。
 */
export function refreshTokens(): Promise<void> {
  if (!inFlightRefresh) {
    inFlightRefresh = performRefresh().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

async function performRefresh(): Promise<void> {
  const refreshToken = await authStorage.getRefreshToken();
  if (!refreshToken) {
    throw new Error("No refresh token available");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken }),
      signal: controller.signal,
    });

    if (!response.ok) {
      // 只有 server 明確拒絕 refresh token（失效、重用、已登出、帳號停用）才登出；
      // 503／5xx／429 是暫時性失敗，保留 token 讓之後的請求重試（daodao-server#338）
      if (response.status === 401 || response.status === 403) {
        await authStorage.clearAll();
      }
      throw new Error(`Token refresh failed: ${response.status}`);
    }

    const data = (await response.json()) as Partial<IAuthTokens>;
    if (!data.accessToken || !data.refreshToken) {
      await authStorage.clearAll();
      throw new Error("Token refresh response is invalid");
    }

    await authStorage.setTokens({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

const LOGOUT_TIMEOUT = 10000;

/**
 * 登出：先請 server 作廢這組 refresh token（daodao-server#338），再清掉本機憑證。
 * server 呼叫是盡力而為：網路失敗、逾時或 server 回錯誤都照樣清除本機狀態，不拋錯。
 */
export async function signOutSession(): Promise<void> {
  try {
    const [accessToken, refreshToken] = await Promise.all([
      authStorage.getAccessToken(),
      authStorage.getRefreshToken(),
    ]);
    if (accessToken || refreshToken) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), LOGOUT_TIMEOUT);
      try {
        await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify(refreshToken ? { refreshToken } : {}),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
      }
    }
  } catch {
    // 盡力而為：server 端作廢失敗不阻擋登出
  } finally {
    await authStorage.clearAll();
  }
}

export const authStorage = {
  async getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.ACCESS_TOKEN);
  },

  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(KEYS.REFRESH_TOKEN);
  },

  async getTokens(): Promise<IAuthTokens | null> {
    const [accessToken, refreshToken] = await Promise.all([
      this.getAccessToken(),
      this.getRefreshToken(),
    ]);

    if (!accessToken || !refreshToken) {
      return null;
    }

    return { accessToken, refreshToken };
  },

  async setTokens(tokens: IAuthTokens): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, tokens.accessToken),
      SecureStore.setItemAsync(KEYS.REFRESH_TOKEN, tokens.refreshToken),
    ]);
  },

  async getUser(): Promise<IStoredUser | null> {
    const userJson = await SecureStore.getItemAsync(KEYS.USER);
    if (!userJson) return null;

    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  },

  async setUser(user: IStoredUser): Promise<void> {
    await SecureStore.setItemAsync(KEYS.USER, JSON.stringify(user));
  },

  async clearAll(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN),
      SecureStore.deleteItemAsync(KEYS.REFRESH_TOKEN),
      SecureStore.deleteItemAsync(KEYS.USER),
    ]);
  },

  async isAuthenticated(): Promise<boolean> {
    const token = await this.getAccessToken();
    return !!token;
  },
};

/**
 * User API Service
 * 提供用戶相關的 API 調用函數和 Hooks
 */

import { z } from "zod";
import { client, getApiBaseUrl, unauthorizedHandler } from "../client";
import { type ApiError, apiErrorFromBody } from "../errors";
import type { components, paths } from "../types";
import { type ProfilePortfolio, readProfilePortfolio } from "./profile-portfolio";

// ============================================================================
// Types
// ============================================================================

/**
 * 個人檔案頁 API 回應型別
 * 對應後端 GET /api/v1/users/profile/:identifier
 */
export interface UserProfileData {
  portfolio?: ProfilePortfolio;
  id: string;
  name: string | null;
  headline?: string | null;
  educationStage?: string | null;
  professionalTitle?: string | null;
  publicEmailStatus?: "private" | "empty" | "available";
  publicEmail?: string | null;
  photoURL: string | null;
  customId: string | null;
  location: string | null;
  locationNameZh: string | null;
  locationNameEn: string | null;
  selfIntroduction: string | null;
  personalSlogan: string | null;
  contactList: {
    instagram?: string | null;
    threads?: string | null;
    x?: string | null;
    linkedin?: string | null;
    website?: string | null;
    github?: string | null;
  } | null;
  latestQuizResult: {
    id: number;
    resultType: string;
    scores: Record<string, number>;
    completedAt: string;
  } | null;
  connectionsCount: number | null;
  followersCount: number;
  recentPracticeCount: number;
  commonCirclesCount: number | null;
  hideConnectionsCount: boolean;
}

export interface UserProfileResponse {
  success: true;
  data: UserProfileData;
}

type UserResponse =
  paths["/api/v1/users/{id}"]["get"]["responses"]["200"]["content"]["application/json"];
type UserListResponse =
  paths["/api/v1/users"]["get"]["responses"]["200"]["content"]["application/json"];
type CreateUserRequest = paths["/api/v1/users"]["post"]["requestBody"] extends {
  content: { "application/json": infer T };
}
  ? T
  : never;
type UpdateUserRequest =
  NonNullable<paths["/api/v1/users/{id}"]["put"]["requestBody"]> extends {
    content: { "application/json": infer T };
  }
    ? T
    : never;
type UpdatePreferencesRequest = components["schemas"]["UpdatePreferencesRequest"];
type UserPreferencesResponse =
  paths["/api/v1/users/me/preferences"]["get"]["responses"]["200"]["content"]["application/json"];
type AvailablePreferencesResponse =
  paths["/api/v1/users/preferences/available"]["get"]["responses"]["200"]["content"]["application/json"];

// 明確定義偏好設定的型別
// 從 API 回應中提取 preferences 陣列的元素型別
type UserPreference = NonNullable<
  NonNullable<UserPreferencesResponse["data"]>["preferences"]
>[number];
// 明確定義 PreferenceCategory 型別
type PreferenceCategory = NonNullable<
  NonNullable<UserPreferencesResponse["data"]>["categories"]
>[number];
type PreferenceType = NonNullable<AvailablePreferencesResponse["data"]>[number];
type PreferenceOption = PreferenceType["options"][number];

// API 定義中 query 參數是 string 類型，但使用時需要 number，所以定義一個轉換層
export interface IGetUsersParams {
  page?: number;
  pageSize?: number;
  educationStage?: string | null;
  positionList?: string | null;
  location?: string | null;
  search?: string | null;
  hasPractices?: boolean;
}

// ============================================================================
// Client Functions (用於 Server Components 或直接調用)
// ============================================================================

/**
 * 獲取用戶列表
 */
export const getUsers = async (params?: IGetUsersParams) => {
  return client.GET("/api/v1/users", {
    params: {
      query: {
        page: params?.page ? String(params.page) : undefined,
        pageSize: params?.pageSize ? String(params.pageSize) : undefined,
        educationStage: params?.educationStage ?? undefined,
        positionList: params?.positionList ?? undefined,
        location: params?.location ?? undefined,
        search: params?.search ?? undefined,
        hasPractices: params?.hasPractices !== undefined ? String(params.hasPractices) : undefined,
      },
    },
  });
};

/**
 * 根據 ID 獲取用戶資訊
 */
export const getUserById = async (id: string) => {
  return client.GET("/api/v1/users/{id}", {
    params: {
      path: { id },
    },
  });
};

/**
 * 根據 customId 獲取用戶資訊
 */
export const getUserByCustomId = async (customId: string) => {
  return client.GET("/api/v1/users/custom-id/{customId}", {
    params: {
      path: { customId },
    },
  });
};

/**
 * 獲取用戶資訊（自動判斷是 ID 還是 customId）
 * 先嘗試 customId，失敗後嘗試 ID
 */
export const getUserByIdentifier = async (identifier: string) => {
  // 先嘗試用 customId 查詢
  const customIdResponse = await getUserByCustomId(identifier);
  if (customIdResponse.data && customIdResponse.response.ok) {
    return customIdResponse;
  }

  // 如果 customId 查詢失敗，嘗試用 ID 查詢
  return getUserById(identifier);
};

/**
 * 透過 identifier 取得個人檔案頁資料（新版 profile endpoint）
 * 若傳入 token 則附加 Authorization header，以便取得登入相關欄位
 * （connectionsCount、followersCount、commonCirclesCount、hideConnectionsCount 等）
 */
export const getUserProfileByIdentifier = async (
  identifier: string,
  token?: string
): Promise<UserProfileResponse> => {
  const baseUrl = getApiBaseUrl();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await unauthorizedHandler.wrapFetch(
    `${baseUrl}/api/v1/users/profile/${encodeURIComponent(identifier)}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers,
    }
  );
  if (!response.ok) {
    const errorData = await response
      .json()
      .catch(() => ({ error: { message: "Failed to fetch user profile" } }));
    throw apiErrorFromBody(response.status, errorData, "Failed to fetch user profile");
  }
  const result: UserProfileResponse = await response.json();
  // Copy only public fields. A legacy response may also contain the account email
  // and owner-only settings, even when the contact address is public.
  const { data } = result;
  const available =
    data.publicEmailStatus === "available" &&
    z.string().max(255).email().safeParse(data.publicEmail).success;
  const empty = data.publicEmailStatus === "empty" && data.publicEmail === null;
  const links = data.contactList;
  result.data = {
    portfolio: readProfilePortfolio(data.portfolio),
    id: data.id,
    name: data.name,
    professionalTitle: data.professionalTitle,
    headline: data.headline,
    educationStage: data.educationStage,
    photoURL: data.photoURL,
    customId: data.customId,
    location: data.location,
    locationNameZh: data.locationNameZh,
    locationNameEn: data.locationNameEn,
    selfIntroduction: data.selfIntroduction,
    personalSlogan: data.personalSlogan,
    latestQuizResult: data.latestQuizResult,
    connectionsCount: data.hideConnectionsCount ? null : data.connectionsCount,
    followersCount: data.followersCount,
    recentPracticeCount: data.recentPracticeCount,
    commonCirclesCount: data.commonCirclesCount,
    hideConnectionsCount: data.hideConnectionsCount,
    publicEmailStatus: available ? "available" : empty ? "empty" : "private",
    publicEmail: available ? data.publicEmail : null,
    contactList: links
      ? {
          instagram: links.instagram,
          threads: links.threads,
          x: links.x,
          linkedin: links.linkedin,
          website: links.website,
          github: links.github,
        }
      : null,
  };
  return result;
};

/**
 * 獲取當前用戶資訊
 */
export const getCurrentUser = async () => {
  return client.GET("/api/v1/users/me");
};

/**
 * 更新當前用戶資訊（JSON 格式，不支援檔案上傳）
 */
export const updateCurrentUser = async (data: UpdateUserRequest) => {
  return client.PUT("/api/v1/users/me", {
    body: data,
  });
};

/**
 * 更新用戶 API 回應類型
 */
type UpdateUserResponse =
  paths["/api/v1/users/me"]["put"]["responses"]["200"]["content"]["application/json"];

/**
 * FormData 版本的更新用戶請求類型
 * 支援直接傳送檔案
 */
export interface UpdateUserFormDataRequest {
  name?: string;
  professionalTitle?: string;
  contactEmail?: string;
  customId?: string;
  location?: string;
  gender?: string;
  birthDay?: string;
  selfIntroduction?: string;
  personalSlogan?: string;
  isOpenLocation?: boolean;
  isOpenProfile?: boolean;
  hideConnectionsCount?: boolean;
  isEmailPublic?: boolean;
  isSubscribeEmail?: boolean;
  tagList?: string[];
  roleList?: string[];
  interestList?: string[];
  contactList?: {
    instagram?: string;
    discord?: string;
    line?: string;
    facebook?: string;
    threads?: string;
    x?: string;
    linkedin?: string;
    website?: string;
    github?: string;
  };
  wantToDoList?: string[];
  professionalField?: string[];
  educationStage?: string;
  share?: string | string[];
  preferences?: Record<string, string[]>;
  referralSource?: string;
  registrationFlow?: "landing_page" | "quiz" | "action_maker";
}

/**
 * 建立用戶資料的 FormData
 * 將 UpdateUserFormDataRequest 轉換為 FormData 格式
 */
const buildUserFormData = (data: UpdateUserFormDataRequest, photoFile?: File): FormData => {
  const formData = new FormData();

  // 基本欄位（string）
  if (data.name) formData.append("name", data.name);
  if (data.professionalTitle !== undefined) {
    formData.append("professionalTitle", data.professionalTitle);
  }
  // An empty string clears the contact email. Omitting the part preserves it.
  if (data.contactEmail !== undefined) {
    formData.append("contactEmail", data.contactEmail);
  }
  if (data.customId) formData.append("customId", data.customId);
  if (data.location) formData.append("location", data.location);
  if (data.gender) formData.append("gender", data.gender);
  if (data.birthDay) formData.append("birthDay", data.birthDay);
  if (data.selfIntroduction !== undefined) {
    formData.append("selfIntroduction", data.selfIntroduction);
  }
  if (data.personalSlogan) formData.append("personalSlogan", data.personalSlogan);

  // Boolean 欄位需轉成字串
  if (data.isOpenLocation !== undefined) {
    formData.append("isOpenLocation", String(data.isOpenLocation));
  }
  if (data.isOpenProfile !== undefined) {
    formData.append("isOpenProfile", String(data.isOpenProfile));
  }
  if (data.hideConnectionsCount !== undefined) {
    formData.append("hideConnectionsCount", String(data.hideConnectionsCount));
  }
  if (data.isEmailPublic !== undefined) {
    formData.append("isEmailPublic", String(data.isEmailPublic));
  }
  if (data.isSubscribeEmail !== undefined) {
    formData.append("isSubscribeEmail", String(data.isSubscribeEmail));
  }

  // 其他 string 欄位
  if (data.educationStage) formData.append("educationStage", data.educationStage);
  if (data.referralSource) formData.append("referralSource", data.referralSource);
  if (data.registrationFlow) formData.append("registrationFlow", data.registrationFlow);

  // 陣列/物件欄位需轉成 JSON 字串
  if (data.tagList) formData.append("tagList", JSON.stringify(data.tagList));
  if (data.roleList) formData.append("roleList", JSON.stringify(data.roleList));
  if (data.interestList) formData.append("interestList", JSON.stringify(data.interestList));
  if (data.contactList) formData.append("contactList", JSON.stringify(data.contactList));
  if (data.wantToDoList) formData.append("wantToDoList", JSON.stringify(data.wantToDoList));
  if (data.professionalField)
    formData.append("professionalField", JSON.stringify(data.professionalField));
  if (data.share) formData.append("share", JSON.stringify(data.share));
  if (data.preferences) formData.append("preferences", JSON.stringify(data.preferences));

  // 圖片檔案（後端期望欄位名為 'avatar'）
  if (photoFile) formData.append("avatar", photoFile);

  return formData;
};

/**
 * 發送用戶 FormData 請求的共用邏輯
 */
const sendUserFormDataRequest = async <T>(
  method: "POST" | "PUT",
  formData: FormData,
  errorMessage: string,
  headers?: Record<string, string>
): Promise<T> => {
  const baseUrl = getApiBaseUrl();
  const response = await unauthorizedHandler.wrapFetch(`${baseUrl}/api/v1/users/me`, {
    method,
    headers,
    body: formData,
    credentials: "include",
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({
      error: { message: errorMessage },
    }));
    const error = apiErrorFromBody(response.status, errorData, errorMessage) as ApiError & {
      details?: Array<{ path?: string; message?: string }>;
    };
    // 附加驗證錯誤詳情（供表單使用）
    if (
      errorData &&
      typeof errorData === "object" &&
      "error" in errorData &&
      errorData.error &&
      typeof errorData.error === "object" &&
      "details" in errorData.error &&
      Array.isArray((errorData.error as { details?: unknown }).details)
    ) {
      error.details = (
        errorData.error as { details: Array<{ path?: string; message?: string }> }
      ).details;
    }
    throw error;
  }

  return response.json();
};

/**
 * 更新當前用戶資訊（FormData 格式，支援圖片上傳）
 * @param data 用戶資料
 * @param photoFile 可選的頭像圖片檔案
 * @returns 更新結果
 */
export const updateCurrentUserWithFormData = async (
  data: UpdateUserFormDataRequest,
  photoFile?: File
): Promise<UpdateUserResponse> => {
  const formData = buildUserFormData(data, photoFile);
  return sendUserFormDataRequest<UpdateUserResponse>("PUT", formData, "更新失敗");
};

/**
 * 創建用戶 API 回應類型
 */
type CreateUserResponse =
  paths["/api/v1/users/me"]["post"]["responses"]["201"]["content"]["application/json"];

/**
 * 創建當前用戶（用於臨時用戶完成 onboarding）
 * @param data 用戶資料
 * @param photoFile 可選的頭像圖片檔案
 * @returns 創建結果
 */
export const createCurrentUserWithFormData = async (
  data: UpdateUserFormDataRequest,
  photoFile?: File,
  headers?: Record<string, string>
): Promise<CreateUserResponse> => {
  const formData = buildUserFormData(data, photoFile);
  return sendUserFormDataRequest<CreateUserResponse>("POST", formData, "創建失敗", headers);
};

/**
 * 更新指定用戶資訊
 */
export const updateUser = async (id: string, data: UpdateUserRequest) => {
  return client.PUT("/api/v1/users/{id}", {
    params: {
      path: { id },
    },
    body: data,
  });
};

/**
 * 創建新用戶
 */
export const createUser = async (data: CreateUserRequest) => {
  return client.POST("/api/v1/users", {
    body: data,
  });
};

/**
 * 刪除用戶
 */
export const deleteUser = async (id: string) => {
  return client.DELETE("/api/v1/users/{id}", {
    params: {
      path: { id },
    },
  });
};

/** Check name availability before submitting onboarding. */
export const checkNameAvailability = async (name: string) => {
  return client.GET("/api/v1/users/name/check", {
    params: { query: { name } },
  });
};

/**
 * 檢查 customId 是否可用
 */
export const checkCustomIdAvailability = async (customId: string) => {
  return client.GET("/api/v1/users/custom-id/check/{customId}", {
    params: {
      path: { customId },
    },
  });
};

/**
 * 設置當前用戶的 customId
 */
export const setCurrentUserCustomId = async (customId: string) => {
  return client.POST("/api/v1/users/me/custom-id", {
    body: { customId },
  });
};

/**
 * 刪除當前用戶的 customId
 */
export const deleteCurrentUserCustomId = async () => {
  return client.DELETE("/api/v1/users/me/custom-id");
};

/**
 * 獲取當前用戶的偏好設定
 */
export const getCurrentUserPreferences = async (options?: {
  category?: string | null;
  includeSystem?: boolean;
}) => {
  return client.GET("/api/v1/users/me/preferences", {
    params: {
      query: {
        category: options?.category ?? undefined,
        includeSystem: options?.includeSystem ?? false,
      },
    },
  });
};

/**
 * 更新當前用戶的偏好設定
 */
export const updateCurrentUserPreferences = async (preferences: UpdatePreferencesRequest) => {
  return client.PUT("/api/v1/users/me/preferences", {
    body: preferences,
  });
};

/**
 * 獲取可用的偏好設定選項
 */
export const getAvailablePreferences = async () => {
  return client.GET("/api/v1/users/preferences/available");
};

/**
 * 獲取當前登入用戶的最新測驗結果
 */
export const getLatestQuizResult = async () => {
  return client.GET("/api/v1/quiz/latest");
};

/**
 * 保存測驗結果請求類型
 */
type SaveQuizResultRequest = components["schemas"]["SaveQuizResultRequest"];

/**
 * 保存測驗結果回應類型
 */
type SaveQuizResultResponse =
  paths["/api/v1/quiz"]["post"]["responses"]["201"]["content"]["application/json"];

/**
 * 保存當前用戶的測驗結果
 * @param data 測驗結果數據，包括 resultType、scores 和 answers
 */
export const saveQuizResult = async (data: SaveQuizResultRequest) => {
  return client.POST("/api/v1/quiz", {
    body: data,
  });
};

/**
 * 暫存測驗結果（匿名用戶，不需認證）
 * 後端會設定 quiz_claim cookie，登入後可自動認領
 */
export const saveQuizPending = async (data: SaveQuizResultRequest) => {
  const baseUrl = getApiBaseUrl();
  const res = await fetch(`${baseUrl}/api/v1/quiz/pending`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save pending quiz result");
  return res.json() as Promise<{ success: true; data: { claimToken: string } }>;
};

export interface SettingsSummary {
  completed: number;
  total: number;
  sections: {
    onboarding: boolean;
    preferences: boolean;
    account: boolean;
    publicInfo: boolean;
  };
}

/**
 * 獲取設定頁完整度摘要
 */
export const getSettingsSummary = async (): Promise<SettingsSummary> => {
  const baseUrl = getApiBaseUrl();
  const response = await unauthorizedHandler.wrapFetch(`${baseUrl}/api/v1/users/settings-summary`, {
    method: "GET",
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error("Failed to fetch settings summary");
  }
  const data = await response.json();
  return data.data as SettingsSummary;
};

// ============================================================================
// Export Types
// ============================================================================

export type {
  UserResponse,
  UserListResponse,
  CreateUserRequest,
  UpdateUserRequest,
  UpdateUserResponse,
  UpdatePreferencesRequest,
  UserPreferencesResponse,
  AvailablePreferencesResponse,
  UserPreference,
  PreferenceCategory,
  PreferenceType,
  PreferenceOption,
  SaveQuizResultRequest,
  SaveQuizResultResponse,
};

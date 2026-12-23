import {
  getOwnerConnectionCount,
  getUserByIdentifier,
  getUserProfileByIdentifier,
  isApiError,
} from "@daodao/api";
import { getEnv } from "@daodao/config";
import { getTranslations, setRequestLocale } from "@daodao/i18n/server";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { PageShell } from "@/components/layout";
import { ProfileView } from "@/components/user/portfolio/profile-view";
import { projectPublicProfile } from "@/components/user/portfolio/public-profile";
import { authCookieHeader, getAuthCookieName } from "@/lib/auth/auth-cookie";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 個人頁面
 * 支援 userId 和 customId 兩種識別符
 *
 * 路由範例：
 * - /users/123 (userId)
 * - /users/john-doe (customId)
 */

// SSR 需手動轉發登入 cookie，否則 fetch 不會帶入認證資訊
const fetchCurrentUserSSR = cache(async (authToken: string) => {
  try {
    const baseUrl = (getEnv("NEXT_PUBLIC_API_URL") ?? "").replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/api/v1/users/me`, {
      headers: { Cookie: authCookieHeader(authToken) },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const body = await response.json();
    return { data: body };
  } catch {
    return null;
  }
});

// React cache is request-scoped. Preview is a new server request, without forwarding the owner's credentials.
const readPublic = cache(async (identifier: string, locale: string) => {
  const [response, profile, t] = await Promise.all([
    getUserByIdentifier(identifier),
    getUserProfileByIdentifier(identifier).catch((error) => {
      if (isApiError(error) && [401, 403, 404].includes(error.status)) return null;
      throw error;
    }),
    getTranslations({ locale, namespace: "user_profile" }),
  ]);
  if (!response.response.ok || !response.data || !profile?.data) return null;
  const basic = response.data?.data ?? response.data;
  return projectPublicProfile(basic, profile.data, locale, t("unnamed_user"));
});

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/users/[identifier]">): Promise<Metadata> {
  const { identifier, locale } = await params;
  const t = await getTranslations({ locale, namespace: "user_profile" });

  // 獲取用戶資料以生成 metadata（使用緩存版本）
  const result = await readPublic(identifier, locale).catch(() => null);

  // 如果請求失敗或沒有資料，返回預設 metadata
  if (!result) {
    return {
      title: t("meta_page_title_default"),
      description: t("meta_page_description"),
    };
  }

  const userData = result.profile;
  const userName = userData?.name || t("unnamed_user");
  const userDescription = userData?.introduction || t("meta_page_description");
  const userPhotoURL = userData?.photoURL;

  return {
    title: t("meta_page_title", { name: userName }),
    description: userDescription,
    openGraph: {
      title: t("meta_page_title", { name: userName }),
      description: userDescription,
      ...(userPhotoURL && {
        images: [
          {
            url: userPhotoURL,
            width: 1200,
            height: 630,
            alt: t("meta_avatar_alt", { name: userName }),
          },
        ],
      }),
      type: "profile",
    },
    twitter: {
      card: "summary",
      title: t("meta_page_title", { name: userName }),
      description: userDescription,
      ...(userPhotoURL && {
        images: [userPhotoURL],
      }),
    },
  };
}

export default async function UserProfilePage({
  params,
}: PageProps<"/[locale]/users/[identifier]">) {
  const { identifier, locale } = await params;
  setRequestLocale(locale);

  const authToken = (await cookies()).get(getAuthCookieName())?.value ?? "";
  const [data, current] = await Promise.all([
    readPublic(identifier, locale),
    authToken ? fetchCurrentUserSSR(authToken) : null,
  ]);
  if (!data) notFound();
  if (UUID_REGEX.test(identifier) && data.profile.identifier !== identifier)
    redirect(`/${locale}/users/${encodeURIComponent(data.profile.identifier)}`);
  const viewerId = current?.data?.data?.id;
  const owner = viewerId === data.id;
  let displayed = data;
  if (owner) {
    // The signed-in owner can manage services even when the public page hides them.
    // Metadata and visitor previews always use readPublic without this overlay.
    const [count, own] = await Promise.all([
      data.profile.connectionsCount ?? getOwnerConnectionCount(authCookieHeader(authToken)),
      data.profile.partner ? null : getUserProfileByIdentifier(identifier, authToken),
    ]);
    const portfolio = own?.data.id === data.id ? own.data.portfolio : undefined;
    displayed = { ...data, profile: { ...data.profile, ...portfolio, connectionsCount: count } };
  }
  async function previewAction() {
    "use server";
    return readPublic(identifier, locale).catch(() => null);
  }
  const role = viewerId ? "member" : "visitor";
  return (
    <PageShell background={false} mainClassName="max-w-none p-0" className="overflow-visible">
      <ProfileView
        locale={locale === "en" ? "en" : "zh-TW"}
        data={displayed}
        role={owner ? "owner" : role}
        previewAction={owner ? previewAction : undefined}
      />
    </PageShell>
  );
}

"use client";

import { saveProfileServices } from "@daodao/api";
import { ProfileInteractions, ProfileSocialLinks } from "../user-info-card";
import { UserProfileTabs } from "../user-profile-tabs";
import { Portfolio } from "./portfolio";
import type { PublicProfileType } from "./public-profile";

interface ProfileViewProps {
  data: PublicProfileType;
  locale: "zh-TW" | "en";
  role: "owner" | "member" | "visitor";
  previewAction?: () => Promise<PublicProfileType | null>;
}

export function ProfileView({ data, locale, role, previewAction }: ProfileViewProps) {
  const content = (value: PublicProfileType, visitor: boolean) => ({
    profile: value.profile,
    socialLinks: <ProfileSocialLinks socialLinks={value.links} />,
    participation: (
      <UserProfileTabs
        key={visitor ? "anonymous" : "signed-in"}
        targetUserId={value.id}
        isOwnProfile={!visitor && role === "owner"}
        anonymous={visitor}
      />
    ),
  });
  const initial = content(data, role === "visitor");
  if (role === "owner" && previewAction) {
    return (
      <Portfolio
        locale={locale}
        {...initial}
        viewer={{
          role,
          saveServices: (items) => saveProfileServices(data.id, items),
          loadAnonymous: async (signal) => {
            const result = await previewAction();
            if (signal.aborted || !result || result.id !== data.id)
              throw new Error("Profile unavailable");
            return content(result, true);
          },
        }}
      />
    );
  }
  if (role === "member")
    return (
      <Portfolio
        locale={locale}
        {...initial}
        viewer={{ role, interactions: <ProfileInteractions targetUserId={data.id} /> }}
      />
    );
  return <Portfolio locale={locale} {...initial} viewer={{ role: "visitor" }} />;
}

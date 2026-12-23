import type { UserProfileData } from "@daodao/api";
import type { IPortfolio } from "./model";
import { resolveContact } from "./public-contact";

interface IBasicProfile {
  id: string;
  name?: string | null;
  customId?: string | null;
  photoURL?: string | null;
  isOpenLocation?: boolean | null;
  locationNameZh?: string | null;
  locationNameEn?: string | null;
  personalSlogan?: string | null;
  selfIntroduction?: string | null;
  professionalTitle?: string | null;
}

// Both the route and the preview use this allowlist. Never serialize the legacy user object.
export function projectPublicProfile(
  basic: IBasicProfile,
  data: UserProfileData,
  locale: string,
  unnamed: string
) {
  if (!basic.id || basic.id !== data.id) return null;
  const contact = resolveContact(data.publicEmailStatus, data.publicEmail);
  const links = data.contactList;
  const profile: IPortfolio = {
    identifier: data.customId || basic.customId || data.id,
    name: data.name || basic.name || unnamed,
    photoURL: data.photoURL || basic.photoURL || undefined,
    location:
      basic.isOpenLocation === true
        ? (locale === "en" ? basic.locationNameEn : basic.locationNameZh) || undefined
        : undefined,
    slogan:
      data.headline === undefined
        ? (data.personalSlogan ?? basic.personalSlogan ?? undefined)
        : (data.headline ?? undefined),
    introduction:
      (data.selfIntroduction === undefined ? basic.selfIntroduction : data.selfIntroduction) ??
      undefined,
    professionalTitle:
      data.professionalTitle === undefined ? basic.professionalTitle : data.professionalTitle,
    hideConnectionsCount: data.hideConnectionsCount !== false,
    connectionsCount: data.hideConnectionsCount === false ? data.connectionsCount : null,
    publicEmailStatus: contact.kind,
    publicEmail: contact.kind === "available" ? contact.email : null,
    partner: false,
    services: [],
    recent: [],
    past: [],
    ...(data.portfolio?.partner ? data.portfolio : {}),
  };
  return {
    id: data.id,
    profile,
    links: links
      ? {
          instagram: links.instagram,
          threads: links.threads,
          x: links.x,
          linkedin: links.linkedin,
          github: links.github,
          website: links.website,
        }
      : null,
  };
}
export type PublicProfileType = NonNullable<ReturnType<typeof projectPublicProfile>>;

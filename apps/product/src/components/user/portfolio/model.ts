import { compareDesc, parseISO } from "date-fns";
import type { IService } from "./services";

// Presentation data only. The API determines public eligibility, groups and distinct membership.
export interface IProgramme {
  title: string;
  start: string;
  end: string;
  id: number;
  description?: string;
  format?: string;
}

export interface IPortfolio {
  name: string;
  identifier: string;
  photoURL?: string;
  professionalTitle?: string | null;
  introduction?: string;
  slogan?: string;
  location?: string;
  publicEmailStatus?: string | null;
  publicEmail?: string | null;
  connectionsCount?: number | null;
  hideConnectionsCount?: boolean;
  partner: boolean;
  services: IService[];
  recent: IProgramme[];
  past: IProgramme[];
  joined?: number | null;
}

export function portfolioView(data: IPortfolio, owner: boolean) {
  const recent = data.partner ? data.recent : [];
  const past = data.partner
    ? [...data.past].sort((a, b) => compareDesc(parseISO(a.end), parseISO(b.end)))
    : [];
  const services = data.partner ? data.services : [];
  const count = data.connectionsCount;
  return {
    recent,
    past,
    services,
    showServices: data.partner && (owner || services.length > 0),
    joined:
      past.length && data.joined != null && Number.isSafeInteger(data.joined) && data.joined >= 0
        ? data.joined
        : null,
    connections:
      (owner || data.hideConnectionsCount === false) &&
      count != null &&
      Number.isSafeInteger(count) &&
      count >= 0
        ? count
        : null,
    title: data.professionalTitle?.trim() || null,
  };
}

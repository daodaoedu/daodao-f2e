"use client";

import { useLighthouseOrganizations } from "@daodao/api";
import { useAuthContext } from "@daodao/auth";

export function useHasLighthouseAccess(enabled = true): boolean {
  const { isAuthenticated } = useAuthContext();
  const { organizations } = useLighthouseOrganizations(enabled && isAuthenticated);
  return (
    enabled &&
    isAuthenticated &&
    (organizations?.some(({ status }) => status === "active") ?? false)
  );
}

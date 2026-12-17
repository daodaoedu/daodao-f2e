"use client";

import { useAuth } from "@daodao/auth";
import { useLocale, useTranslations } from "@daodao/i18n";
import { getPathname, Link } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { useRef, useState } from "react";
import { revokeLighthouseMcpAccess } from "@/lib/lighthouse-mcp-consent";

type Revocation = "idle" | "confirm" | "pending" | "done" | "failed";

export function LighthouseMcpAccess({ apiOrigin }: { apiOrigin: string | null }) {
  const { user, isAuthenticated, isLoading, authCheckUnavailable, refreshAuth } = useAuth();
  const locale = useLocale();
  const t = useTranslations("auth.lighthouseMcp");
  const [revocation, setRevocation] = useState<Revocation>("idle");
  const submitting = useRef(false);

  const revoke = async () => {
    if (!apiOrigin || !isAuthenticated || !user || revocation !== "confirm" || submitting.current) {
      return;
    }
    submitting.current = true;
    setRevocation("pending");
    try {
      setRevocation((await revokeLighthouseMcpAccess(apiOrigin)) ? "done" : "failed");
    } catch {
      setRevocation("failed");
    } finally {
      submitting.current = false;
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-5 px-5 py-12">
      <h1 className="text-2xl font-semibold text-text-dark">{t("manageAccess")}</h1>
      <p className="text-text-dark">{t("accessSummary")}</p>
      {!apiOrigin ? (
        <p role="alert">{t("accessUnavailable")}</p>
      ) : isLoading ? (
        <output>{t("loading")}</output>
      ) : authCheckUnavailable ? (
        <>
          <p role="alert">{t("authUnavailable")}</p>
          <div>
            <Button onClick={() => void refreshAuth()} variant="outline">
              {t("retryAuth")}
            </Button>
          </div>
        </>
      ) : !isAuthenticated || !user ? (
        <div>
          <Button asChild variant="orange">
            <Link
              href={{
                pathname: "/auth/login",
                query: {
                  redirect: getPathname({ locale, href: "/auth/lighthouse-mcp/access" }),
                },
              }}
            >
              {t("signIn")}
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <p className="break-words text-sm text-text-dark">
            {t("account", { name: user.name || user.email || t("accountFallback") })}
          </p>
          {revocation === "done" && <output>{t("accessRevoked")}</output>}
          {revocation === "failed" && <p role="alert">{t("revokeFailed")}</p>}
          {revocation === "pending" && <output>{t("pending")}</output>}
          {revocation === "confirm" ? (
            <>
              <p>{t("revokeConfirmDescription")}</p>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => void revoke()}
                  variant="alert"
                  className="bg-red-700 text-white hover:bg-red-800"
                >
                  {t("revokeConfirm")}
                </Button>
                <Button onClick={() => setRevocation("idle")} variant="outline">
                  {t("cancel")}
                </Button>
              </div>
            </>
          ) : (
            revocation !== "done" && (
              <div>
                <Button
                  onClick={() => setRevocation("confirm")}
                  variant="outline"
                  disabled={revocation === "pending"}
                >
                  {t("revokeAll")}
                </Button>
              </div>
            )
          )}
        </>
      )}
    </main>
  );
}

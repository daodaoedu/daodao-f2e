"use client";

import { useAuth } from "@daodao/auth";
import { useLocale, useTranslations } from "@daodao/i18n";
import { getPathname, Link } from "@daodao/i18n/navigation";
import { Button } from "@daodao/ui/components/button";
import { type ReactNode, useRef, useState } from "react";
import { type LighthouseMcpAccess, requestLighthouseMcpCode } from "@/lib/lighthouse-mcp-consent";

interface Props {
  transactionId: string | null;
  access: LighthouseMcpAccess;
  callback: string | null;
  apiOrigin: string | null;
}

export function LighthouseMcpConsent({
  transactionId,
  access,
  callback,
  apiOrigin,
}: Readonly<Props>) {
  const t = useTranslations("auth.lighthouseMcp");
  const locale = useLocale();
  const { user, isAuthenticated, isLoading, authCheckUnavailable, refreshAuth } = useAuth();
  // Which action is being submitted, so "pending" shows on the button the user actually pressed.
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [failed, setFailed] = useState(false);
  const submission = useRef(false);

  const callbackForm = (fields: Record<string, string>) => {
    if (!callback) return;
    const form = document.createElement("form");
    form.method = "POST";
    form.action = callback;
    form.hidden = true;
    for (const [name, value] of Object.entries(fields)) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    }
    document.body.append(form);
    try {
      form.submit();
    } finally {
      form.remove();
    }
  };

  const approve = async (granted: LighthouseMcpAccess) => {
    if (
      !transactionId ||
      !callback ||
      !apiOrigin ||
      !isAuthenticated ||
      !user ||
      submission.current
    ) {
      return;
    }
    submission.current = true;
    setPending(granted);
    setFailed(false);
    try {
      const code = await requestLighthouseMcpCode(apiOrigin, transactionId, granted);
      if (code) {
        callbackForm({ transactionId, code });
        return;
      }
    } catch {
      // Use local copy for backend errors so credentials and upstream messages never appear.
    }
    submission.current = false;
    setPending(null);
    setFailed(true);
  };

  const deny = () => {
    if (!transactionId || !callback || submission.current) return;
    submission.current = true;
    setPending("deny");
    callbackForm({ transactionId, error: "access_denied" });
  };

  const loginDestination = getPathname({
    locale,
    href: {
      pathname: "/auth/lighthouse-mcp",
      query: {
        transactionId: transactionId ?? "",
        ...(access === "manage" ? { access } : {}),
      },
    },
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-5 px-5 py-12">
      <h1 className="text-2xl font-semibold text-text-dark">{t("title")}</h1>
      {transactionId && callback && apiOrigin ? (
        <>
          <p className="text-text-gray">{access === "manage" ? t("scopeRead") : t("scope")}</p>
          {access === "manage" && <p className="text-text-dark">{t("scopeManage")}</p>}
          {isAuthenticated && user && (
            <p className="break-words text-sm text-text-dark">
              {t("account", { name: user.name || user.email || t("accountFallback") })}
            </p>
          )}
          {isLoading && <output>{t("loading")}</output>}
          {failed && <p role="alert">{t("failed")}</p>}
          {authCheckUnavailable && <p role="alert">{t("authUnavailable")}</p>}
          <ConsentActions
            access={access}
            pending={pending}
            isLoading={isLoading}
            needsSignIn={!isLoading && (!isAuthenticated || !user)}
            authCheckUnavailable={authCheckUnavailable === true}
            loginDestination={loginDestination}
            onRetryAuth={() => void refreshAuth()}
            onApprove={(granted) => void approve(granted)}
            onDeny={deny}
          />
        </>
      ) : (
        <p role="alert" className="text-text-dark">
          {t("invalid")}
        </p>
      )}
      <Link href="/auth/lighthouse-mcp/access" className="self-start underline text-text-dark">
        {t("manageAccess")}
      </Link>
    </main>
  );
}

type PendingAction = LighthouseMcpAccess | "deny";

interface ConsentActionsProps {
  access: LighthouseMcpAccess;
  pending: PendingAction | null;
  isLoading: boolean;
  needsSignIn: boolean;
  authCheckUnavailable: boolean;
  loginDestination: string;
  onRetryAuth: () => void;
  onApprove: (granted: LighthouseMcpAccess) => void;
  onDeny: () => void;
}

function ConsentActions({
  access,
  pending,
  isLoading,
  needsSignIn,
  authCheckUnavailable,
  loginDestination,
  onRetryAuth,
  onApprove,
  onDeny,
}: Readonly<ConsentActionsProps>) {
  const t = useTranslations("auth.lighthouseMcp");
  const busy = pending !== null || isLoading;
  const approveLabel = access === "manage" ? t("approveManage") : t("approve");
  const label = (action: PendingAction, idle: string) => (pending === action ? t("pending") : idle);

  let primary: ReactNode;
  if (authCheckUnavailable) {
    primary = (
      <Button onClick={onRetryAuth} variant="outline" disabled={pending !== null}>
        {t("retryAuth")}
      </Button>
    );
  } else if (needsSignIn) {
    primary = (
      <Button asChild variant="orange">
        <Link href={{ pathname: "/auth/login", query: { redirect: loginDestination } }}>
          {t("signIn")}
        </Link>
      </Button>
    );
  } else {
    primary = (
      <>
        <Button onClick={() => onApprove(access)} variant="orange" disabled={busy}>
          {label(access, approveLabel)}
        </Button>
        {access === "manage" && (
          <Button onClick={() => onApprove("read")} variant="outline" disabled={busy}>
            {label("read", t("approveReadOnly"))}
          </Button>
        )}
      </>
    );
  }

  return (
    <div className="flex flex-wrap gap-3">
      {primary}
      <Button onClick={onDeny} variant="outline" disabled={busy}>
        {label("deny", t("deny"))}
      </Button>
    </div>
  );
}

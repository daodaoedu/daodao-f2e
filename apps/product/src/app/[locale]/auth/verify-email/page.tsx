"use client";

import { resendVerificationEmail, verifyEmail } from "@daodao/api";
import { useAuth } from "@daodao/auth";
import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { toast } from "@daodao/ui/components/sonner";
import { CheckCircle, Loader2, Mail, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackgroundAnimation, PageHeader } from "@/components/layout";
import {
  classifyVerifyEmailResult,
  readVerificationTokenFromHash,
  urlWithOutcome,
  urlWithoutFragment,
  type VerificationMessage,
  type VerificationOutcome,
  type VerificationStatus,
} from "@/lib/email-verification-link";

interface VerificationResult {
  type: "success" | "error";
  title: string;
  description: string;
}

/**
 * 郵件驗證頁面
 * - 驗證信連結 `#token=`：讀出 token、從網址列移除，再 POST 給 server 驗證（daodao-server#205）
 * - 舊版連結：後端 GET 驗證後以 `?status=&message=` 重定向到這個頁面
 */
export default function VerifyEmailPage() {
  const t = useTranslations("auth.verifyEmail");
  const router = useRouter();
  const { refreshAuth } = useAuth();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

  // undefined：尚未檢查 fragment；null：網址沒有 token，沿用 query 的結果
  const [fragmentOutcome, setFragmentOutcome] = useState<
    VerificationOutcome | "verifying" | null
  >();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const token = readVerificationTokenFromHash(window.location.hash);
    if (!token) {
      setFragmentOutcome(null);
      return;
    }
    // token 不留在網址列與瀏覽紀錄
    window.history.replaceState(window.history.state, "", urlWithoutFragment(window.location));
    setFragmentOutcome("verifying");

    const finish = (outcome: VerificationOutcome) => {
      // 結果寫進 query：重新整理頁面時仍顯示同樣結果（token 已不在網址上）
      window.history.replaceState(
        window.history.state,
        "",
        urlWithOutcome(window.location, outcome)
      );
      setFragmentOutcome(outcome);
    };
    verifyEmail({ token })
      .then(({ data, error, response }) =>
        finish(classifyVerifyEmailResult(response.status, data ?? error))
      )
      .catch(() => finish(classifyVerifyEmailResult(0, undefined)));
  }, []);

  const status =
    fragmentOutcome && fragmentOutcome !== "verifying"
      ? fragmentOutcome.status
      : (searchParams.get("status") as VerificationStatus | null);
  const message =
    fragmentOutcome && fragmentOutcome !== "verifying"
      ? fragmentOutcome.message
      : (searchParams.get("message") as VerificationMessage | null);

  const [isResending, setIsResending] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  // 驗證成功後，先刷新認證狀態再導航到首頁
  const handleGoToHome = useCallback(async () => {
    setIsNavigating(true);
    try {
      // 先刷新認證狀態，確保 isEmailVerified 更新
      await refreshAuth();
      router.push("/settings");
    } catch (error) {
      console.error("Failed to refresh auth:", error);
      router.push("/settings");
    }
  }, [refreshAuth, router]);

  const getResult = (): VerificationResult => {
    if (status === "success") {
      switch (message) {
        case "verified":
          return {
            type: "success",
            title: t("success.verified.title"),
            description: t("success.verified.description"),
          };
        case "already_verified":
          return {
            type: "success",
            title: t("success.alreadyVerified.title"),
            description: t("success.alreadyVerified.description"),
          };
        default:
          return {
            type: "success",
            title: t("success.default.title"),
            description: t("success.default.description"),
          };
      }
    } else {
      switch (message) {
        case "missing_token":
          return {
            type: "error",
            title: t("error.missingToken.title"),
            description: t("error.missingToken.description"),
          };
        case "invalid_token":
          return {
            type: "error",
            title: t("error.invalidToken.title"),
            description: t("error.invalidToken.description"),
          };
        case "user_not_found":
          return {
            type: "error",
            title: t("error.userNotFound.title"),
            description: t("error.userNotFound.description"),
          };
        case "verification_failed":
          return {
            type: "error",
            title: t("error.verificationFailed.title"),
            description: t("error.verificationFailed.description"),
          };
        default:
          return {
            type: "error",
            title: t("error.unknown.title"),
            description: t("error.unknown.description"),
          };
      }
    }
  };

  const handleResendVerification = async () => {
    if (!email) {
      toast.error(t("resend.noEmail"));
      return;
    }

    setIsResending(true);
    try {
      const response = await resendVerificationEmail({ email });
      if (response.data?.success) {
        toast.success(t("resend.success"));
      } else {
        toast.error(t("resend.failed"));
      }
    } catch (error) {
      console.error("Failed to resend verification email:", error);
      toast.error(t("resend.failed"));
    } finally {
      setIsResending(false);
    }
  };

  // 驗證中（或還沒讀 fragment 且不是舊版導回）：不先顯示錯誤畫面
  const isVerifying =
    fragmentOutcome === "verifying" ||
    (fragmentOutcome === undefined && !searchParams.get("status"));

  if (isVerifying) {
    return (
      <div className="relative w-full min-h-screen z-10 overflow-hidden overflow-y-auto">
        <PageHeader leftAction={null} rightActionTo="/" />
        <BackgroundAnimation />
        <main className="max-w-[448px] mx-auto px-5 pb-[128px] pt-12 md:pt-24">
          <div className="flex flex-col items-center text-center space-y-6" aria-live="polite">
            <div className="w-20 h-20 rounded-full flex items-center justify-center bg-gray-100">
              <Loader2 className="w-10 h-10 text-text-gray animate-spin" />
            </div>
            <h1 className="text-2xl font-bold text-text-dark">{t("verifying.title")}</h1>
            <p className="text-text-gray">{t("verifying.description")}</p>
          </div>
        </main>
      </div>
    );
  }

  const result = getResult();
  const isSuccess = result.type === "success";
  const showResendButton = status === "error" && message === "invalid_token" && email;

  return (
    <div className="relative w-full min-h-screen z-10 overflow-hidden overflow-y-auto">
      <PageHeader leftAction={null} rightActionTo="/" />

      <BackgroundAnimation />

      <main className="max-w-[448px] mx-auto px-5 pb-[128px] pt-12 md:pt-24">
        <div className="flex flex-col items-center text-center space-y-6">
          {/* Icon */}
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center ${
              isSuccess ? "bg-green-100" : "bg-red-100"
            }`}
          >
            {isSuccess ? (
              <CheckCircle className="w-10 h-10 text-green-600" />
            ) : (
              <XCircle className="w-10 h-10 text-red-600" />
            )}
          </div>

          {/* Title */}
          <h1 className="text-2xl font-bold text-text-dark">{result.title}</h1>

          {/* Description */}
          <p className="text-text-gray">{result.description}</p>

          {/* Actions */}
          <div className="flex flex-col gap-3 w-full mt-8">
            {isSuccess && (
              <Button
                variant="orange"
                className="w-full"
                onClick={handleGoToHome}
                disabled={isNavigating}
              >
                {isNavigating ? "..." : t("actions.goToHome")}
              </Button>
            )}

            {showResendButton && (
              <Button
                variant="orange"
                className="w-full"
                onClick={handleResendVerification}
                disabled={isResending}
              >
                <Mail className="w-4 h-4 mr-2" />
                {isResending ? t("resend.sending") : t("resend.button")}
              </Button>
            )}

            {!isSuccess && (
              <Button variant="ghost" className="w-full" asChild>
                <Link href="/">{t("actions.backToHome")}</Link>
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

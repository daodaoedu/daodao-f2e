import { getEnv } from "@daodao/config";
import type { Metadata } from "next";
import {
  getLighthouseMcpCallback,
  isLighthouseMcpTransaction,
  parseLighthouseMcpAccess,
} from "@/lib/lighthouse-mcp-consent";
import { LighthouseMcpConsent } from "./lighthouse-mcp-consent";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "origin",
};

export default async function LighthouseMcpConsentPage({
  searchParams,
}: PageProps<"/[locale]/auth/lighthouse-mcp">) {
  const { transactionId, access } = await searchParams;
  return (
    <LighthouseMcpConsent
      key={typeof transactionId === "string" ? transactionId : undefined}
      transactionId={isLighthouseMcpTransaction(transactionId) ? transactionId : null}
      access={parseLighthouseMcpAccess(access)}
      callback={getLighthouseMcpCallback(getEnv("NEXT_PUBLIC_LIGHTHOUSE_MCP_ORIGIN"))}
      apiOrigin={getEnv("NEXT_PUBLIC_API_URL") ?? null}
    />
  );
}

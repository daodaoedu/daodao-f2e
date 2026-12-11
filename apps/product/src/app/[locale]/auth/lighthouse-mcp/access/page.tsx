import { getEnv } from "@daodao/config";
import type { Metadata } from "next";
import { LighthouseMcpAccess } from "./lighthouse-mcp-access";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function LighthouseMcpAccessPage() {
  return <LighthouseMcpAccess apiOrigin={getEnv("NEXT_PUBLIC_API_URL") ?? null} />;
}

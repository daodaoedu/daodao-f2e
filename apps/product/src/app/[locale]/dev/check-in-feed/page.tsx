import { getEnv } from "@daodao/config";
import { notFound } from "next/navigation";
import CheckInFeedDemo from "./preview";

export default function CheckInFeedDemoPage() {
  if (getEnv("NODE_ENV") !== "development") notFound();
  return <CheckInFeedDemo />;
}

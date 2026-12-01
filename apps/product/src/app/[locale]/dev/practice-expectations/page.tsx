import { getEnv } from "@daodao/config";
import { notFound } from "next/navigation";
import { ExpectationPreview } from "./preview";

export default function PracticeExpectationsPreviewPage() {
  if (getEnv("NODE_ENV") !== "development") notFound();
  return <ExpectationPreview />;
}

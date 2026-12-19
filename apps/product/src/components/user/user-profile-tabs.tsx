"use client";

import { PracticeSection } from "@/components/practice";

interface UserProfileTabsProps {
  targetUserId: string;
  isOwnProfile: boolean;
  anonymous?: boolean;
}

export function UserProfileTabs({ targetUserId, anonymous }: UserProfileTabsProps) {
  return (
    <div className="mt-4">
      <PracticeSection userId={targetUserId} anonymous={anonymous} />
    </div>
  );
}

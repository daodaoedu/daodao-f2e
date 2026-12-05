"use client";

import celebrateJson from "@daodao/assets/images/emotion/celebrate.json";
import Lottie, { type LottieRefCurrentProps } from "lottie-react";
import { useCallback, useRef } from "react";
import { cn } from "../lib/utils";

interface ConfettiAnimationProps {
  className?: string;
  playbackRate?: number;
  onComplete?: () => void;
}

export const ConfettiAnimation = ({
  className,
  playbackRate = 1,
  onComplete,
}: ConfettiAnimationProps) => {
  const lottieRef = useRef<LottieRefCurrentProps>(null);
  const setPlaybackRate = useCallback(() => {
    lottieRef.current?.setSpeed(playbackRate);
  }, [playbackRate]);

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none fixed inset-0 z-5 overflow-hidden", className)}
    >
      <Lottie
        animationData={celebrateJson}
        className="w-full h-full"
        lottieRef={lottieRef}
        loop={false}
        autoplay={true}
        onDOMLoaded={setPlaybackRate}
        onComplete={onComplete}
      />
    </div>
  );
};

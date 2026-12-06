"use client";

import { useEffect, useRef, useState } from "react";

function formatIdNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

export default function AnimatedCount({
  value,
  durationMs = 420,
}: {
  value: number;
  durationMs?: number;
}) {
  const [displayValue, setDisplayValue] = useState(value);
  const previousValueRef = useRef(value);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || value < 0) {
      previousValueRef.current = value;
      setDisplayValue(value);
      return;
    }

    const startValue = hasMountedRef.current ? previousValueRef.current : 0;
    hasMountedRef.current = true;
    previousValueRef.current = value;

    if (startValue === value) {
      setDisplayValue(value);
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    function step(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      // Cubic ease-out for a subtle, natural deceleration
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextValue = Math.round(startValue + (value - startValue) * eased);

      setDisplayValue(nextValue);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    }

    frameId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [value, durationMs]);

  return <>{formatIdNumber(displayValue)}</>;
}

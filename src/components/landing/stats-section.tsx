"use client";

import { useEffect, useRef, useState } from "react";
import { institutionalStats } from "./landing-data";

function StatNumber({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || hasAnimated.current) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduce || !("IntersectionObserver" in window)) {
      setDisplay(value);
      hasAnimated.current = true;
      return;
    }

    let frame = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || hasAnimated.current) return;

        hasAnimated.current = true;
        observer.disconnect();

        const start = performance.now();
        const duration = 750;
        setDisplay(0);

        const tick = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(eased * value));

          if (progress < 1) {
            frame = window.requestAnimationFrame(tick);
          }
        };

        frame = window.requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [value]);

  return <span ref={ref}>{display}</span>;
}

export default function StatsSection() {
  return (
    <div
      aria-label="Struktur sistem SIPERFA-PNL"
      className="lp-stats-grid"
      id="statistik"
    >
      {institutionalStats.map((item) => (
        <div className="lp-stat-box" key={item.label}>
          <p className="lp-stat-box__num">
            <StatNumber value={item.value} />
          </p>
          <p className="lp-stat-box__label">{item.label}</p>
          <p className="lp-stat-box__caption">{item.caption}</p>
        </div>
      ))}
    </div>
  );
}

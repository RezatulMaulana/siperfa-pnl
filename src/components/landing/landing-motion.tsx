"use client";

import { useEffect } from "react";

export default function LandingMotion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".landing-page");
    if (!root) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const revealTargets = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]")
    );
    const timelineTarget = root.querySelector<HTMLElement>("[data-timeline]");

    if (reduce || !("IntersectionObserver" in window)) {
      revealTargets.forEach((el) => {
        el.dataset.revealed = "true";
      });
      if (timelineTarget) {
        timelineTarget.dataset.revealed = "true";
      }
      return;
    }

    root.classList.add("lp-motion-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target as HTMLElement;
          target.dataset.revealed = "true";
          observer.unobserve(target);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.1 }
    );

    revealTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.dataset.revealed = "true";
      } else {
        observer.observe(el);
      }
    });

    if (timelineTarget) {
      const rect = timelineTarget.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        timelineTarget.dataset.revealed = "true";
      } else {
        observer.observe(timelineTarget);
      }
    }

    return () => observer.disconnect();
  }, []);

  return null;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { motion, type Variants } from "motion/react";
import { getScrollDirection } from "@/lib/scroll-direction";
import { useMediaQuery } from "@/lib/use-media-query";

type ScrollWordRevealProps = {
  text: string;
  className?: string;
  baseOpacity?: number;
  baseColor?: string;
  fullColor?: string;
  highlight?: readonly string[];
  highlightClassName?: string;
  stagger?: number;
  replay?: boolean;
  scrub?: boolean;
  as?: "p" | "span" | "h2" | "h3" | "h4" | "div";
  "aria-label"?: string;
};

function useFinePointer(): boolean {
  return useMediaQuery("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
}

export default function ScrollWordReveal({
  text,
  className = "",
  baseOpacity = 0.25,
  baseColor,
  fullColor,
  highlight = [],
  highlightClassName = "",
  stagger = 0.04,
  replay = false,
  scrub = false,
  as: Tag = "p",
  "aria-label": ariaLabel,
}: ScrollWordRevealProps) {
  const tier = globalThis.document?.documentElement.dataset.tier === "high" ? "high" : "low";
  const rootRef = useRef<HTMLSpanElement>(null);
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [entryDirection, setEntryDirection] = useState<"from-top" | "from-bottom">("from-bottom");

  const fine = useFinePointer();

  useEffect(() => {
    if (replay) getScrollDirection();
  }, [replay]);

  useEffect(() => {
    const node = rootRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const next = Boolean(entry?.isIntersecting);
        if (next && replay) {
          setEntryDirection(
            getScrollDirection() === "up" ? "from-top" : "from-bottom",
          );
        }
        setIsIntersecting(next);
        if (next) setHasEntered(true);
      },
      { threshold: 0.01, rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fine]);

  const words = text.split(/\s+/).filter(Boolean).map((w) => w.trim());
  const norm = (w: string) => w.toLowerCase().replace(/[.,!?;:)]+$/, "");
  const highlightSet = new Set(highlight.map(norm));
  const hasColorRamp = Boolean(baseColor && fullColor);

  const Component = Tag as React.ElementType;

  const nativeScrub =
    fine &&
    scrub &&
    CSS.supports("view-timeline-name: --reading") &&
    CSS.supports("animation-timeline: --reading") &&
    CSS.supports("animation-range: cover 14vh cover 45vh");
  if (!fine || nativeScrub) {
    const revealed = replay ? isIntersecting : hasEntered;

    return (
      <Component
        className={nativeScrub ? `${className} sw-scrub` : className}
        aria-label={ariaLabel ?? text}
      >
        <span
          ref={nativeScrub ? undefined : rootRef}
          className={nativeScrub ? undefined : `inline sw-cascade ${revealed ? "is-revealed" : ""}`}
          style={{
            "--sw-base": baseOpacity,
            "--sw-step": nativeScrub ? `${20 / Math.max(1, words.length - 1)}vh` : undefined,
            color: nativeScrub ? fullColor : undefined,
          } as React.CSSProperties}
        >
          {words.map((word, i) => (
            <span key={`${word}-${i}`} aria-hidden="true" className="scroll-word">
              <span
                className={`scroll-word-inner ${highlightSet.has(norm(word)) ? highlightClassName : ""}`.trim()}
                style={{ "--sw-i": nativeScrub ? i : Math.min(i, 24) } as React.CSSProperties}
              >
                {word}
                {i < words.length - 1 ? "\u00A0" : ""}
              </span>
            </span>
          ))}
        </span>
      </Component>
    );
  }

  const lift = tier === "high" ? 18 : 8;
  const tilt = tier === "high" ? 1.6 : 0.6;
  const revealDuration = tier === "high" ? (replay ? 0.36 : 0.55) : replay ? 0.55 : 0.9;

  const container: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: replay
          ? Math.min(stagger, 0.018)
          : tier === "high"
            ? stagger
            : stagger * 0.6,
      },
    },
  };

  const word: Variants = {
    hidden: {
      opacity: baseOpacity,
      y: replay && entryDirection === "from-top" ? -lift : lift,
      rotateZ: replay && entryDirection === "from-top" ? -tilt : tilt,
      ...(hasColorRamp ? { color: baseColor } : {}),
    },
    visible: {
      opacity: 1,
      y: 0,
      rotateZ: 0,
      ...(hasColorRamp ? { color: fullColor } : {}),
      transition: {
        duration: revealDuration,
        ease: [0.16, 1, 0.3, 1],
      },
    },
  };

  return (
    <Component className={className} aria-label={ariaLabel ?? text}>
      <span ref={rootRef} className="inline">
        <motion.span
          key={`${text}-${replay ? "replay" : "once"}`}
          className={`inline scroll-word-cascade ${replay ? `cascade-${entryDirection}` : ""}`}
          initial="hidden"
          animate={(replay ? isIntersecting : hasEntered) ? "visible" : "hidden"}
          variants={container}
        >
        {words.map((w, i) => {
          const isHighlighted = highlightSet.has(norm(w));
          return (
            <span key={`${w}-${i}`} aria-hidden="true" className="scroll-word">
              <motion.span
                className={`scroll-word-inner ${isHighlighted ? highlightClassName : ""}`.trim()}
                variants={word}
              >
                {w}
                {i < words.length - 1 ? "\u00A0" : ""}
              </motion.span>
            </span>
          );
          })}
        </motion.span>
      </span>
    </Component>
  );
}

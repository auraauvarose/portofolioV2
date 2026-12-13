"use client";

import { useEffect, useState } from "react";
import { motion, useScroll } from "motion/react";

const bar =
  "scroll-progress pointer-events-none fixed left-0 top-0 z-[100] h-[2.5px] w-full origin-left bg-accent";

function ProgressFallback() {
  const { scrollYProgress } = useScroll();
  return <motion.div aria-hidden="true" className={bar} style={{ scaleX: scrollYProgress }} />;
}

export default function ScrollProgress() {
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (CSS.supports("animation-timeline: scroll(root block)")) return;
    const mq = window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const update = () => setFallback(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (fallback) return <ProgressFallback />;
  return <div aria-hidden="true" className={bar} />;
}

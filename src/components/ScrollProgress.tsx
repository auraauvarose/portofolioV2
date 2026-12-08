"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";

export default function ScrollProgress() {
  const reduceMotion = useReducedMotion();
  const [coarse, setCoarse] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 32,
    mass: 0.4,
  });

  // Di HP, `body::after` (CSS scroll-driven, compositor) sudah menggambar
  // garis baca yang sama. Menampilkan dua-duanya berarti dua lapisan fixed
  // plus satu spring yang dihitung tiap frame — buang yang JS.
  useEffect(() => {
    const mq = window.matchMedia("(hover: none), (pointer: coarse)");
    const update = () => setCoarse(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (reduceMotion || coarse) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="scroll-progress pointer-events-none fixed left-0 top-0 z-[100] h-[2.5px] w-full origin-left bg-accent"
      style={{ scaleX }}
    />
  );
}

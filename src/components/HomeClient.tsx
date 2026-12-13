"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Nav from "@/components/Nav";
import SiteConstellation from "@/components/SiteConstellation";
import SmoothScroll, { getLenis } from "@/components/SmoothScroll";
import { EASE_INOUT } from "@/lib/motion";
import Hero from "@/components/Hero";
import About from "@/components/About";
import WhatIDo from "@/components/WhatIDo";
import Education from "@/components/Education";
import Certifications from "@/components/Certifications";
import TechStack from "@/components/TechStack";
import Showcase from "@/components/Showcase";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Marquee from "@/components/Marquee";
import Sidebars from "@/components/Sidebars";
import CustomCursor from "@/components/CustomCursor";
import GlassGlow from "@/components/GlassGlow";
import SpiderWalker from "@/components/SpiderWalker";
import ScrollProgress from "@/components/ScrollProgress";
import Magnetic from "@/components/Magnetic";
import ExperienceTimeline from "@/components/ExperienceTimeline";
import Testimonials from "@/components/Testimonials";
import type {
  Project,
  Certification,
  GalleryPhoto,
  Experience,
  Testimonial,
} from "@/types";

const GREETINGS = ["Hello", "Hola"];
const GREET_MS = 320;
const HOLD_MS = 250;
const INTRO_KEY = "aura:intro-shown";
type Phase = "enter" | "show" | "exit" | "done";

function introAlreadyShown(): boolean {
  try {
    return sessionStorage.getItem(INTRO_KEY) === "1";
  } catch {
    return false;
  }
}

function markIntroShown(): void {
  try {
    sessionStorage.setItem(INTRO_KEY, "1");
  } catch {
    return;
  }
}

function LoadingCurtain({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      onDone();
      return;
    }

    let i = 0;
    const total = GREETINGS.length;
    const iv = setInterval(() => {
      i += 1;
      if (i < total) setIndex(i);
    }, GREET_MS);

    const go = setTimeout(() => {
      clearInterval(iv);
      onDone();
    }, GREET_MS * total + HOLD_MS);

    return () => {
      clearInterval(iv);
      clearTimeout(go);
    };
  }, [onDone, reduceMotion]);

  return (
    <motion.div
      key="loading-curtain"
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-ink"
      aria-hidden="true"
      initial={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: 0.7, ease: EASE_INOUT }}
    >
      <div className="relative flex flex-col items-center">
        <span
          key={GREETINGS[index]}
          className="text-display animate-preloader-word text-6xl uppercase tracking-tight text-white md:text-8xl"
        >
          {GREETINGS[index]}
          <span className="text-accent">.</span>
        </span>

      </div>
    </motion.div>
  );
}

export default function HomeClient({
  projects,
  certifications,
  gallery,
  experience,
  testimonials,
}: {
  projects: Project[];
  certifications: Certification[];
  gallery: GalleryPhoto[];
  experience: Experience[];
  testimonials: Testimonial[];
}) {
  const [phase, setPhase] = useState<Phase>("enter");
  const [atTop, setAtTop] = useState(true);
  const [atBottom, setAtBottom] = useState(false);
  const scrollRAF = useRef(0);
  const scrollEndTimer = useRef<number | null>(null);
  const scrollState = useRef({ top: true, bottom: false });

  useEffect(() => {
    const isTouchDevice = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    // Tier perangkat (data-tier pra-paint) hanya menyetel kehalusan transisi
    // kelas scroll: tier lemah = jendela lebih panjang supaya tidak berkedip.
    const tier = document.documentElement.getAttribute("data-tier");
    const scrollEndDelay = tier === "high" ? 110 : 220;
    const markScrolling = () => {
      if (!isTouchDevice) return;
      if (scrollEndTimer.current) window.clearTimeout(scrollEndTimer.current);
      else document.documentElement.classList.add("is-scrolling");
      scrollEndTimer.current = window.setTimeout(() => {
        document.documentElement.classList.remove("is-scrolling");
        scrollEndTimer.current = null;
      }, scrollEndDelay);
    };

    const onScroll = (event?: Event) => {
      if (event?.type === "scroll") markScrolling();
      if (scrollRAF.current) return;
      scrollRAF.current = requestAnimationFrame(() => {
        scrollRAF.current = 0;
        const top = window.scrollY <= 40;
        const bottom =
          window.scrollY > 40 &&
          window.innerHeight + window.scrollY >=
            document.documentElement.scrollHeight - 120;
        if (top === scrollState.current.top && bottom === scrollState.current.bottom)
          return;
        scrollState.current = { top, bottom };
        setAtTop(top);
        setAtBottom(bottom);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(scrollRAF.current);
      if (scrollEndTimer.current) window.clearTimeout(scrollEndTimer.current);
      document.documentElement.classList.remove("is-scrolling");
    };
  }, []);

  useEffect(() => {
    if (introAlreadyShown() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }
    const raf = requestAnimationFrame(() => {
      markIntroShown();
      setPhase("show");
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <SmoothScroll>
      <main className="relative min-h-screen overflow-x-clip bg-ink" data-intro={phase}>
        {phase === "enter" && (
          <div className="fixed inset-0 z-[99999] bg-ink" aria-hidden="true" />
        )}

        <AnimatePresence>
          {phase === "show" && <LoadingCurtain onDone={() => setPhase("exit")} />}
        </AnimatePresence>

      <Sidebars />
      <CustomCursor />
      <GlassGlow />
      <SpiderWalker />
      <ScrollProgress />
      <div className="tv-static pointer-events-none fixed inset-0 z-[90]" />

      <Magnetic className="m-scroll-btn fixed right-6 bottom-8 z-[95] lg:right-12" strength={0.3}>
      <button
        type="button"
        onClick={() => {
          const lenis = getLenis();
          if (atBottom) {
            if (lenis) lenis.scrollTo(0);
            else window.scrollTo({ top: 0, behavior: "smooth" });
          } else {
            if (lenis) lenis.scrollTo("#about");
            else
              document
                .getElementById("about")
                ?.scrollIntoView({ behavior: "smooth" });
          }
        }}
        aria-label={atBottom ? "Scroll ke atas" : "Scroll ke bawah"}
        className={`flex cursor-pointer flex-col items-center gap-3 transition-opacity max-md:min-h-11 max-md:min-w-11 max-md:justify-center ${
          atTop || atBottom
            ? "opacity-100 duration-300 ease-out"
            : "opacity-0 duration-150 ease-out pointer-events-none"
        }`}
      >
          <span className="text-[13px] uppercase tracking-[0.4em] text-[#6b6b6b] [writing-mode:vertical-rl] dark:text-[#b7ab98]">
            {atBottom ? "TOP" : "SCROLL"}
          </span>
          <span
            className={`block ${
              atTop && !atBottom
                ? "animate-[scroll-hint-bob_1.4s_ease-in-out_infinite_alternate] motion-reduce:animate-none"
                : ""
            }`}
          >
            <svg
              width="18"
              height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`text-accent transition-transform duration-500 ease-out ${
              atBottom ? "rotate-180" : ""
            }`}
          >
            <path d="M12 5v14M5 12l7 7 7-7" />
          </svg>
        </span>
      </button>
      </Magnetic>

      <Nav />
      <SiteConstellation />
      <div
        className="sticky top-0 z-0 h-screen max-md:h-[100svh]"
        onAnimationEnd={(event) => {
          if (event.animationName === "hero-float") setPhase("done");
        }}
      >
        <Hero />
      </div>

      <div className="relative z-[10] bg-ink">
        <div className="hidden md:block">
          <Marquee label="AUROSE" />
        </div>

        <div className="relative z-10 -mt-4 w-full rounded-t-[2rem] bg-ink shadow-[0_-40px_80px_rgba(0,0,0,0.5)] dark:shadow-[0_-40px_80px_rgba(255,255,255,0.5)] [clip-path:inset(-130px_0_0_0)]">
          <About />
          <WhatIDo />
          <Education />
          <ExperienceTimeline items={experience} />
        </div>

        <Certifications items={certifications} />
        <TechStack />

        <Showcase projects={projects} gallery={gallery} />
        <Testimonials items={testimonials} />
        <Contact />
        <Footer />
      </div>
      </main>
    </SmoothScroll>
  );
}

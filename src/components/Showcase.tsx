"use client";

import { useState } from "react";
import Projects from "@/components/Projects";
import Gallery from "@/components/Gallery";
import Reveal from "@/components/Reveal";
import { useLanguage } from "@/components/providers";
import { showcase } from "@/lib/config";
import type { Project, GalleryPhoto } from "@/types";

type Tab = "work" | "gallery";

export default function Showcase({
  projects,
  gallery,
}: {
  projects: Project[];
  gallery: GalleryPhoto[];
}) {
  const { t } = useLanguage();
  const [active, setActive] = useState<Tab>("work");

  const tabs: { id: Tab; label: string }[] = [
    { id: "work", label: t(showcase.workTab) },
    { id: "gallery", label: t(showcase.galleryTab) },
  ];

  return (
    <section id="work" className="relative px-6 py-16 md:px-10 md:py-32">
      <div className="relative mx-auto max-w-7xl">
        <Reveal variant="zoom">
          <div className="flex items-center gap-4 text-sm uppercase tracking-widest text-gray-400">
            <span className="sh-kicker">{t(showcase.kicker)}</span>
            <span className="sh-line h-px flex-1 bg-white/10" />
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-16">
            <h2
              className="select-none font-display font-extrabold uppercase leading-[0.9] tracking-[-0.02em] text-[clamp(2.6rem,6.4vw,5rem)]"
              aria-label={t(showcase.heading)}
            >
              {t(showcase.heading)
                .split(/\s+/)
                .filter(Boolean)
                .map((word, i, arr) => (
                  <span key={`${word}-${i}`} aria-hidden="true" className="sh-mask">
                    <span
                      className="sh-word"
                      style={{ transitionDelay: `${140 + i * 70}ms` }}
                    >
                      {word}
                      {i < arr.length - 1 ? "\u00A0" : ""}
                    </span>
                  </span>
                ))}
            </h2>

            <nav
              aria-label={t({ en: "Choose a view", id: "Pilih tampilan" })}
              className="wk-index md:justify-self-end"
            >
              {tabs.map((tab, i) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActive(tab.id)}
                  aria-pressed={active === tab.id}
                  className="wk-index-tab"
                >
                  <span className="wk-index-num" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="wk-index-label">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </Reveal>

        <div className="mt-10 md:mt-14">
          <div key={active} className={`showcase-panel showcase-panel--${active}`}>
            {active === "work" ? (
              <Projects items={projects} embedded />
            ) : (
              <Gallery items={gallery} embedded />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import { useLanguage } from "@/components/providers";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { gallery } from "@/lib/config";
import type { GalleryPhoto } from "@/types";

export default function Gallery({
  items,
  embedded = false,
}: {
  items: GalleryPhoto[];
  embedded?: boolean;
}) {
  const { t, lang } = useLanguage();
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [isLandscape, setIsLandscape] = useState(false);
  const [active, setActive] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set(items.map((p) => p.category).filter(Boolean));
    return [...set];
  }, [items]);

  const filtered = useMemo(
    () => (active === "all" ? items : items.filter((p) => p.category === active)),
    [items, active],
  );

  const filteredRef = useRef(filtered);
  useEffect(() => {
    filteredRef.current = filtered;
  }, [filtered]);

  useEffect(() => {
    if (active !== "all" && !categories.includes(active)) setActive("all");
  }, [active, categories]);

  useEffect(() => {
    setLightbox(null);
  }, [active]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightbox === null) return;

      if (e.key === "Escape") {
        closeLightbox();
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const step = e.key === "ArrowLeft" ? -1 : 1;
        setLightbox((cur) => {
          if (cur === null) return cur;
          const total = filteredRef.current.length;
          if (total === 0) return cur;
          return (cur + step + total) % total;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = lightbox !== null ? "hidden" : "";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(orientation: landscape)");
    const handler = (e: MediaQueryListEvent | MediaQueryList) =>
      setIsLandscape(e.matches);
    handler(mql);
    mql.addEventListener("change", handler);
    return () => mql.removeEventListener("change", handler);
  }, []);

  async function rotateToLandscape() {
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (o: "landscape") => Promise<void>;
      };
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      if (orientation?.lock) {
        await orientation.lock("landscape");
      }
    } catch {
    }
  }

  async function rotateToPortrait() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      screen.orientation?.unlock?.();
    } catch {
    }
  }

  function closeLightbox() {
    setLightbox(null);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    screen.orientation?.unlock?.();
  }

  const lightboxOpen = lightbox !== null && Boolean(filtered[lightbox]);
  const lightboxRef = useFocusTrap<HTMLDivElement>(lightboxOpen);

  const titleOf = (photo: GalleryPhoto) =>
    (lang === "en"
      ? photo.title_en ?? photo.title_id
      : photo.title_id ?? photo.title_en) ?? "";

  const shot = (photo: GalleryPhoto, i: number) => {
    const title = titleOf(photo).trim();
    return (
      <Reveal key={photo.id} delay={Math.min(i, 4) * 60} media>
        <button
          type="button"
          onClick={() => setLightbox(i)}
          className="wk-shot max-md:min-h-11"
          aria-label={title || `Photo ${i + 1}`}
        >
          <span className="wk-shot-frame">
            <img
              src={photo.image_url}
              alt={photo.alt_text || title || `Photo ${i + 1}`}
              className="wk-shot-img"
              loading="lazy"
              decoding="async"
            />
          </span>
          <span className="wk-shot-cap">
            <span className="wk-shot-num">Fig. {String(i + 1).padStart(2, "0")}</span>
            {title && <span className="wk-shot-title">{title}</span>}
          </span>
        </button>
      </Reveal>
    );
  };

  const body = (
    <>
      <Reveal className="mb-8 max-w-xl text-sm leading-relaxed text-gray-400 md:mb-10 md:text-base">
        {t(gallery.description)}
      </Reveal>

      {categories.length > 1 && (
        <Reveal className="mb-8 md:mb-10">
          <div
            role="group"
            aria-label={t({ en: "Filter by category", id: "Saring menurut kategori" })}
            className="wk-filters"
          >
            {["all", ...categories].map((cat) => {
              const on = active === cat;
              const count =
                cat === "all"
                  ? items.length
                  : items.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActive(cat)}
                  aria-pressed={on}
                  className="wk-filter max-md:min-h-11"
                >
                  <span className="wk-filter-label">
                    {cat === "all"
                      ? t(gallery.allLabel)
                      : t(gallery.categoryLabels[cat]) || cat.replace(/[-_]/g, " ")}
                  </span>
                  <span className="wk-filter-count" aria-hidden="true">
                    {String(count).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>
        </Reveal>
      )}

      {filtered.length === 0 ? (
        <Reveal>
          <p className="wk-empty">
            {active === "all"
              ? t({ en: "No photos yet — check back soon.", id: "Belum ada foto — nantikan segera." })
              : t(gallery.emptyFiltered)}
          </p>
        </Reveal>
      ) : (
        <div className={`wk-sheet${filtered.length > 2 ? " wk-sheet--3" : ""}`}>
          {filtered.map(shot)}
        </div>
      )}
    </>
  );

  const modal = lightbox !== null && filtered[lightbox] && createPortal(
    <div
      ref={lightboxRef}
      className="wk-lightbox fixed inset-0 z-[110] flex flex-col bg-[var(--color-ink)] text-[var(--color-fg)]"
      role="dialog"
      aria-modal="true"
      aria-label={titleOf(filtered[lightbox]) || "Photo"}
    >
      <header className="flex items-center justify-between gap-4 border-b border-[var(--color-a-line)] px-4 py-3 md:px-6">
        <span className="wk-mono" aria-hidden="true">
          {String(lightbox + 1).padStart(2, "0")} /{" "}
          {String(filtered.length).padStart(2, "0")}
        </span>
        <span className="wk-mono hidden sm:block">
          {t({ en: "← → browse · Esc close", id: "← → pindah · Esc tutup" })}
        </span>
        <div className="flex items-center gap-2">
          {isLandscape && (
            <button
              type="button"
              className="wk-ctrl wk-ctrl--mobile"
              onClick={rotateToPortrait}
              aria-label="Portrait mode"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="5" y="2" width="14" height="20" rx="2" />
              </svg>
            </button>
          )}
          <button
            type="button"
            className="wk-ctrl"
            onClick={closeLightbox}
            aria-label="Close"
          >
            ✕
          </button>
        </div>
      </header>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center p-4 md:p-8"
        onClick={closeLightbox}
      >
        {filtered.length > 1 && (
          <>
            <button
              type="button"
              className="wk-ctrl absolute left-3 top-1/2 z-10 -translate-y-1/2 md:left-6"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((cur) =>
                  cur === null ? cur : (cur - 1 + filtered.length) % filtered.length,
                );
              }}
              aria-label="Foto sebelumnya"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="wk-ctrl absolute right-3 top-1/2 z-10 -translate-y-1/2 md:right-6"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((cur) => (cur === null ? cur : (cur + 1) % filtered.length));
              }}
              aria-label="Foto berikutnya"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </>
        )}

        <img
          key={`${lightbox}-${filtered[lightbox].image_url}`}
          src={filtered[lightbox].image_url}
          alt={
            filtered[lightbox].alt_text ||
            titleOf(filtered[lightbox]) ||
            "Photo"
          }
          className="wk-lightbox-img max-h-full max-w-full object-contain"
          decoding="async"
          onClick={(e) => e.stopPropagation()}
          onLoad={(e) => {
            const el = e.currentTarget;
            if (el.naturalWidth && el.naturalWidth < 300) el.dataset.small = "true";
          }}
        />
      </div>

      <footer className="flex items-center justify-between gap-4 border-t border-[var(--color-a-line)] px-4 py-3 md:px-6">
        <p className="wk-mono min-w-0 truncate">
          {titleOf(filtered[lightbox]) ||
            `Photo ${String(lightbox + 1).padStart(2, "0")}`}
        </p>
        <button
          type="button"
          className="wk-ctrl wk-ctrl--mobile"
          onClick={rotateToLandscape}
          aria-label="Rotate to landscape"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            <path d="M21 3v5h-5" />
          </svg>
        </button>
      </footer>
    </div>,
    document.body,
  );

  if (embedded) {
    return (
      <>
        {body}
        {modal}
      </>
    );
  }

  return (
    <section className="px-6 py-16 md:px-10 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeading kicker={gallery.kicker} heading={gallery.heading} />
        {body}
      </div>
      {modal}
    </section>
  );
}

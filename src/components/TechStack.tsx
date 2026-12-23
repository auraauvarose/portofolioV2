"use client";

import { useEffect, useMemo, useRef, useState, type FocusEvent } from "react";
import {
  cubicBezier,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

import { useLanguage } from "@/components/providers";
import { useSiteContent } from "@/components/site-content-provider";
import { getLenis } from "@/components/SmoothScroll";
import { techDescriptions, techLinks } from "@/lib/config";
import { EASE_EXPO } from "@/lib/motion";
import type { Localized } from "@/types";

type TechCategory = { title: Localized; items: readonly string[] };

const UI: Record<string, Localized> = {
  sheet: { en: "Sheet", id: "Lembar" },
  entries: { en: "entries", id: "entri" },
};

/* Timeline koreografi: judul di tengah, mengecil ke pojok, tumpukan lembar
   bergeser satu per satu, lalu judul pulih. Satu lembar = satu kategori. */
const KEY_IN = 0.02;
const KEY_END = 0.08;
const TITLE_OUT = [0.1, 0.17] as const;
const RAIL_IN = [0.19, 0.23] as const;
/* Semua perpindahan lembar terjadi di jendela ini; tiap lembar punya jeda
   baca sendiri (lihat railKeys). */
const PAGE_MOVE = [0.3, 0.82] as const;
const RAIL_OUT = [0.86, 0.9] as const;
const TITLE_RESTORE = [0.9, 0.98] as const;

const SPRING = {
  stiffness: 120,
  damping: 34,
  mass: 0.45,
  restDelta: 0.0005,
} as const;

/* Lembar dossier dicetak di atas kertas ecru; warna dikunci (bukan token
   tema) supaya kontras tinta tetap sama di mode gelap dan terang. */
const SHEET_CSS = `
.ts-bg {
  background-image: none;
}
.ts-grain {
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");
}
.ts-sheet {
  background: #d9d3c6;
  color: #0d0e13;
  border-radius: 2px;
  box-shadow: 0 46px 90px -44px rgba(0, 0, 0, 0.9), 0 2px 0 rgba(0, 0, 0, 0.3);
}
.ts-layer {
  position: absolute;
  inset: 0;
  border-radius: 2px;
  z-index: 0;
}
.ts-layer-a {
  background: #c9c2b4;
  transform: rotate(1.4deg) translate(9px, 11px);
}
.ts-layer-b {
  background: #aea798;
  transform: rotate(-0.4deg) translate(-8px, 18px);
}
.ts-row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.15rem;
  padding: 0.62rem 0.5rem;
  margin-inline: -0.5rem;
  min-height: 44px;
  border-bottom: 1px solid rgba(13, 14, 19, 0.22);
  transition: background-color 0.2s ease, color 0.2s ease;
  cursor: pointer;
}
.ts-rtop {
  display: flex;
  align-items: baseline;
  gap: 0.55rem;
}
.ts-idx {
  font-family: var(--font-data);
  font-size: 0.68rem;
  letter-spacing: 0.05em;
  opacity: 0.7;
}
.ts-nm {
  font-family: var(--font-hero);
  font-weight: 400;
  text-transform: uppercase;
  line-height: 0.9;
  letter-spacing: 0.005em;
  font-size: 1.08rem;
}
.ts-ds {
  font-family: var(--font-instrument), Georgia, serif;
  font-style: italic;
  font-size: 0.88rem;
  line-height: 1.3;
  color: rgba(13, 14, 19, 0.84);
  transition: color 0.2s ease;
}
.ts-ldr {
  display: none;
}
.ts-tab {
  width: 2.7rem;
  height: 2.35rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #c9c2b4;
  color: #0d0e13;
  font-family: var(--font-data);
  font-size: 0.72rem;
  letter-spacing: 0.05em;
  border-radius: 0 2px 2px 0;
  box-shadow: 1px 2px 0 rgba(0, 0, 0, 0.18);
  transition: background-color 0.3s ease;
}
.ts-tab[data-on="true"] {
  background: #eb5939;
  font-weight: 700;
}
@media (max-width: 1023px) {
  .ts-layer-a {
    transform: rotate(0.8deg) translate(4px, 6px);
  }
  .ts-layer-b {
    display: none;
  }
  .ts-row {
    padding-block: 0.45rem;
    gap: 0.05rem;
  }
}
/* Layar pendek (SE 667px): satu baris deskripsi agar 6 lembar entri muat. */
@media (max-width: 1023px) and (max-height: 740px) {
  .ts-row {
    padding-block: 0.35rem;
  }
  .ts-ds {
    display: -webkit-box;
    -webkit-line-clamp: 1;
    line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}
@media (min-width: 1024px) {
  .ts-row {
    grid-template-columns: 2.2rem auto 1fr minmax(0, 30ch);
    align-items: baseline;
    column-gap: 1rem;
    padding: 0.55rem 0.6rem;
    margin-inline: -0.6rem;
  }
  .ts-rtop {
    display: contents;
  }
  .ts-nm {
    font-size: clamp(1.6rem, 3.2vw, 2.7rem);
    white-space: nowrap;
  }
  .ts-idx {
    font-size: 0.72rem;
  }
  .ts-ds {
    display: block;
    overflow: visible;
  }
  .ts-ds {
    font-size: 1rem;
    text-align: right;
    line-height: 1.25;
  }
  .ts-ldr {
    display: block;
    border-bottom: 1px dotted rgba(13, 14, 19, 0.45);
    transform: translateY(-0.36em);
  }
}
@media (hover: hover) {
  .ts-row:hover,
  .ts-row:focus-visible {
    background: #eb5939;
  }
  .ts-row:hover .ts-ds,
  .ts-row:focus-visible .ts-ds {
    color: #0d0e13;
  }
  .ts-row:hover .ts-ldr,
  .ts-row:focus-visible .ts-ldr {
    border-bottom-color: rgba(13, 14, 19, 0.7);
  }
  .ts-row:hover .ts-idx,
  .ts-row:focus-visible .ts-idx {
    opacity: 1;
  }
}
.ts-row:active {
  background: #eb5939;
}
.ts-row:active .ts-ds {
  color: #0d0e13;
}
.ts-row:focus-visible {
  outline: 2px solid #0d0e13;
  outline-offset: 2px;
}
/* Judul absolut: anchor kecil di kiri-atas; x0/y0 hasil ukur membawanya ke tengah. */
.ts-head {
  left: 24px;
  top: clamp(3.5rem, 9vh, 5rem);
}
.ts-rail-wrap,
.ts-head {
  will-change: transform, opacity;
}
@media (min-width: 768px) {
  .ts-head {
    left: clamp(1.5rem, 6vw, 6rem);
    top: clamp(4.5rem, 11vh, 9rem);
  }
}
/* Mask huruf K: garis dasar selalu tampak, lapisan aksen naik dari bawah. */
.ts-k {
  position: relative;
  display: inline-block;
  overflow: hidden;
  padding-block: 0.06em;
  margin-block: -0.06em;
  vertical-align: bottom;
}
.ts-k-base {
  display: block;
}
.ts-k-accent {
  position: absolute;
  inset: 0;
  display: block;
  color: var(--color-accent);
}
/* Fallback: pin dilepas total, semua lembar tampil statis bertumpuk. */
@media (prefers-reduced-motion: reduce) {
  .ts-track {
    height: auto;
  }
  .ts-dyn {
    display: none;
  }
  .ts-static {
    display: block;
  }
}
:where(html:not(.js)) .ts-track {
  height: auto;
}
:where(html:not(.js)) .ts-dyn {
  display: none;
}
:where(html:not(.js)) .ts-static {
  display: block;
}
`;

function Sheet({
  category,
  index,
  total,
  offset,
  idPrefix,
}: {
  category: TechCategory;
  index: number;
  total: number;
  offset: number;
  idPrefix: string;
}) {
  const { t } = useLanguage();
  const titleId = `${idPrefix}-title-${index}`;

  return (
    <div className="relative w-full">
      <article
        aria-labelledby={titleId}
        className="ts-stack relative mx-auto w-full max-w-[66rem] rotate-[-0.6deg] lg:rotate-[-1.1deg]"
      >
        <span aria-hidden className="ts-layer ts-layer-b" />
        <span aria-hidden className="ts-layer ts-layer-a" />

        <div className="ts-sheet relative z-10 px-4 py-4 lg:px-12 lg:py-10">
          <div className="flex items-baseline justify-between gap-4 border-b-[1.5px] border-[#0d0e13] pb-2 font-data text-xs uppercase tracking-[0.16em]">
            <span className="min-w-0 truncate">Aurose / {t(UI.sheet)}</span>
            <span className="shrink-0">
              {t(UI.sheet)} {String(index + 1).padStart(2, "0")} /{" "}
              {String(total).padStart(2, "0")}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-4 lg:mt-6">
            <h3
              id={titleId}
              className="font-hero text-[clamp(1.55rem,7.5vw,2.15rem)] uppercase leading-[0.84] tracking-[0.005em] lg:text-[clamp(2.2rem,5.5vw,4.6rem)]"
            >
              {t(category.title)}
            </h3>
            <span className="shrink-0 pb-1 font-data text-xs uppercase tracking-[0.12em] opacity-80">
              {String(category.items.length).padStart(2, "0")} {t(UI.entries)}
            </span>
          </div>

          <ul role="list" className="mt-5 lg:mt-7">
            {category.items.map((label, i) => {
              const description = techDescriptions[label];
              const link = techLinks[label];
              const body = (
                <>
                  <span className="ts-rtop">
                    <span className="ts-idx">
                      {String(offset + i + 1).padStart(2, "0")}
                    </span>
                    <span className="ts-nm">{label}</span>
                  </span>
                  <span aria-hidden className="ts-ldr" />
                  {description ? <span className="ts-ds">{t(description)}</span> : null}
                </>
              );

              return (
                <li key={label}>
                  {link ? (
                    <a href={link} target="_blank" rel="noreferrer" className="ts-row max-md:min-h-11">
                      {body}
                    </a>
                  ) : (
                    <div className="ts-row max-md:min-h-11 cursor-default">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Tab arsip di tepi kanan: indikator lembar, bukan kontrol. */}
        <div
          aria-hidden
          className="absolute top-10 -right-[2.7rem] z-10 hidden flex-col gap-1.5 lg:flex"
        >
          {Array.from({ length: total }, (_, ti) => (
            <span key={ti} data-on={ti === index} className="ts-tab">
              {String(ti + 1).padStart(2, "0")}
            </span>
          ))}
        </div>
      </article>
    </div>
  );
}

export default function TechStack() {
  const { t } = useLanguage();
  const { techStack } = useSiteContent();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLUListElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const lastRailFocus = useRef<Element | null>(null);

  const categories = useMemo(
    () => techStack.categories as readonly TechCategory[],
    [techStack.categories],
  );

  /* Satu lembar = satu kategori; offset = nomor urut global item. */
  const pages = useMemo(() => {
    let next = 0;
    return categories.map((category) => {
      const start = next;
      next += category.items.length;
      return { category, offset: start };
    });
  }, [categories]);

  const pageCount = Math.max(1, pages.length);
  const moves = pageCount - 1;

  const heading = t(techStack.heading);
  const words = useMemo(() => heading.split(/\s+/).filter(Boolean), [heading]);

  // x0/y0 = geseran dari anchor ke tengah stage; pageW = lebar satu lembar rail.
  const [metrics, setMetrics] = useState({ x0: 0, y0: 0, pageW: 0 });
  const [ready, setReady] = useState(false);
  const [railActive, setRailActive] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  const sp = useSpring(scrollYProgress, SPRING);

  useEffect(() => {
    const stage = stageRef.current;
    const head = headRef.current;
    if (!stage || !head) return;

    let alive = true;
    const measure = () => {
      if (!alive) return;
      const stageW = stage.clientWidth;
      const stageH = stage.clientHeight;
      setMetrics((prev) => {
        const next = {
          x0: Math.round((stageW - head.offsetWidth) / 2 - head.offsetLeft),
          y0: Math.round((stageH - head.offsetHeight) / 2 - head.offsetTop),
          pageW: Math.round(stageW),
        };
        if (
          prev.x0 === next.x0 &&
          prev.y0 === next.y0 &&
          prev.pageW === next.pageW
        ) {
          return prev;
        }
        return next;
      });
      setReady(true);
    };

    measure();
    // Font lokal (Tanker/Cabinet) mengubah lebar judul setelah swap.
    document.fonts?.ready.then(measure).catch(() => {});

    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(head);

    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [categories, t]);

  /* Keyframes railX: tiap lintasan punya jeda baca (30%) lalu geser (70%),
     jadi tiap lembar sempat berhenti sejenak di tengah stage. */
  const railKeys = useMemo(() => {
    const input: number[] = [0];
    const output: number[] = [0];
    const span = PAGE_MOVE[1] - PAGE_MOVE[0];
    if (moves > 0) {
      const unit = span / moves;
      const hold = unit * 0.3;
      for (let k = 0; k < moves; k += 1) {
        const a = PAGE_MOVE[0] + k * unit;
        input.push(a, a + hold);
        output.push(-k * metrics.pageW, -k * metrics.pageW);
        input.push(a + unit);
        output.push(-(k + 1) * metrics.pageW);
      }
    }
    input.push(1);
    output.push(-moves * metrics.pageW);
    return { input, output };
  }, [moves, metrics.pageW]);

  /* Rail menjadi inert saat fase scroll bergeser. Fokus dipindah ke judul
     SEBELUM inert dipasang supaya pengguna keyboard tidak terlempar ke
     document.body; kalau fokus sudah pindah sendiri, jangan diambil alih. */
  const moveFocusOutOfRail = () => {
    const last = lastRailFocus.current;
    lastRailFocus.current = null;
    if (!last || !railRef.current?.contains(last)) return;
    const active = document.activeElement;
    if (active && active !== document.body && !railRef.current?.contains(active)) {
      return;
    }
    titleRef.current?.focus({ preventScroll: true });
  };

  const railActiveRef = useRef(false);
  useMotionValueEvent(sp, "change", (value) => {
    const tPage =
      ((value - PAGE_MOVE[0]) / (PAGE_MOVE[1] - PAGE_MOVE[0])) * moves;
    const nextPage = Math.min(
      Math.max(0, pageCount - 1),
      Math.max(0, Math.round(tPage)),
    );
    setPageIndex((prev) => (prev === nextPage ? prev : nextPage));

    const active = value >= RAIL_IN[0] && value <= RAIL_OUT[1];
    if (active === railActiveRef.current) return;
    if (!active) moveFocusOutOfRail();
    railActiveRef.current = active;
    setRailActive(active);
  });

  const keyY = useTransform(
    sp,
    [0, KEY_IN, 0.085, KEY_END, 1],
    ["102%", "102%", "-8%", "0%", "0%"],
    { ease: cubicBezier(...EASE_EXPO) },
  );
  const railX = useTransform(sp, railKeys.input, railKeys.output);
  const railY = useTransform(
    sp,
    [0, RAIL_IN[0], RAIL_IN[1], RAIL_OUT[0], RAIL_OUT[1], 1],
    ["3%", "3%", "0%", "0%", "2%", "2%"],
  );
  const railOpacity = useTransform(
    sp,
    [0, RAIL_IN[0], RAIL_IN[1], RAIL_OUT[0], RAIL_OUT[1], 1],
    [0, 0, 1, 1, 0, 0],
  );
  const titleScale = useTransform(
    sp,
    [0, TITLE_OUT[0], TITLE_OUT[1], RAIL_OUT[0], TITLE_RESTORE[1], 1],
    [1, 1, 0.34, 0.34, 1, 1],
  );
  const titleX = useTransform(
    sp,
    [0, TITLE_OUT[0], TITLE_OUT[1], RAIL_OUT[0], TITLE_RESTORE[1], 1],
    [metrics.x0, metrics.x0, 0, 0, metrics.x0, metrics.x0],
  );
  const titleY = useTransform(
    sp,
    [0, TITLE_OUT[0], TITLE_OUT[1], RAIL_OUT[0], TITLE_RESTORE[1], 1],
    [metrics.y0, metrics.y0, 0, 0, metrics.y0, metrics.y0],
  );
  const titleOpacity = useTransform(
    sp,
    [0, TITLE_OUT[0], TITLE_OUT[1], RAIL_OUT[0], 0.95, 1],
    [1, 1, 0, 0, 1, 1],
  );
  const kickerOpacity = useTransform(
    sp,
    [0, TITLE_OUT[0], TITLE_OUT[1], RAIL_OUT[0], TITLE_RESTORE[1], 1],
    [1, 1, 0.55, 0.55, 1, 1],
  );

  const lastWord = words[words.length - 1] ?? "";
  const lastChar = lastWord.slice(-1);
  const lastPrefix = lastWord.slice(0, -1);

  /* Lembar di luar layar tidak boleh difokus tak terlihat: saat fokus keyboard
     masuk, geser halaman ke progress di mana lembar itu ada di tengah stage.
     Klik/tap tidak menggeser halaman — kalau bergeser sebelum mouseup, link
     di bawah kursor berpindah dan aktivasi klik gagal. */
  const onRailFocus = (event: FocusEvent<HTMLUListElement>) => {
    const target = event.target as HTMLElement;
    lastRailFocus.current = target;

    /* Pilih lembar (bukan baris): baris di dalam lembar juga memakai <li>. */
    const sheet = target.closest<HTMLElement>(".ts-page");
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!sheet || !track || !stage) return;
    if (!target.closest("a")?.matches(":focus-visible")) return;

    const sheetRect = sheet.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    if (sheetRect.left >= stageRect.left && sheetRect.right <= stageRect.right) {
      return;
    }

    const pageW = metrics.pageW || stage.clientWidth;
    const pagePos = Math.min(
      Math.max(0, pageCount - 1),
      Math.max(0, Math.round(sheet.offsetLeft / Math.max(1, pageW))),
    );
    const span = PAGE_MOVE[1] - PAGE_MOVE[0];
    const pageProgress =
      moves > 0 ? PAGE_MOVE[0] + (pagePos / moves) * span : PAGE_MOVE[0];
    // Pin useScroll berakhir di (track - tinggi viewport), bukan (track - stage):
    // di mobile 100svh bisa lebih pendek dari innerHeight.
    const viewportH =
      window.innerHeight || document.documentElement.clientHeight;
    const top =
      track.getBoundingClientRect().top +
      window.scrollY +
      pageProgress * (track.offsetHeight - viewportH);

    const lenis = getLenis();
    if (lenis) lenis.scrollTo(top, { immediate: true });
    else window.scrollTo({ top, behavior: "auto" });
  };

  return (
    <section className="relative bg-ink px-6 py-24 max-md:py-16 text-ecru md:px-10 md:py-32">
      <style>{SHEET_CSS}</style>

      <div aria-hidden className="ts-bg pointer-events-none absolute inset-0" />
      <div
        aria-hidden
        className="ts-grain pointer-events-none absolute inset-0 opacity-5"
      />

      <div
        ref={trackRef}
        className="ts-track relative -mx-6 -my-16 h-[600vh] max-md:-my-16 md:-mx-10 md:-my-32 max-md:h-[560vh]"
      >
        <div
          ref={stageRef}
          style={{ visibility: ready ? "visible" : "hidden" }}
          className="ts-stage ts-dyn sticky top-0 z-10 h-[100svh] overflow-clip bg-ink"
        >
          <motion.div
            ref={headRef}
            style={{ x: titleX, y: titleY }}
            className="ts-head pointer-events-none absolute z-10 w-fit"
          >
            <motion.p
              style={{ opacity: kickerOpacity }}
              className="flex items-center justify-center gap-3 font-data text-xs uppercase tracking-[0.28em] text-ecru/75"
            >
              <span>{t(techStack.kicker)}</span>
            </motion.p>

            <motion.h2
              ref={titleRef}
              tabIndex={-1}
              aria-label={heading}
              aria-hidden={railActive || undefined}
              style={{
                scale: titleScale,
                opacity: titleOpacity,
                transformOrigin: "left top",
              }}
              className="mt-4 text-center font-hero uppercase leading-[0.86] tracking-[-0.01em] text-ecru text-[clamp(3rem,17vw,4.75rem)] md:text-[clamp(4rem,11vw,12rem)] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent"
            >
              {words.map((word, wi) => (
                <span key={`${word}-${wi}`} aria-hidden className="block">
                  {wi === words.length - 1 && lastChar ? (
                    <>
                      {lastPrefix}
                      <span className="ts-k">
                        <span className="ts-k-base">{lastChar}</span>
                        <motion.span style={{ y: keyY }} className="ts-k-accent">
                          {lastChar}
                        </motion.span>
                      </span>
                    </>
                  ) : (
                    word
                  )}
                </span>
              ))}
            </motion.h2>
          </motion.div>

          <motion.div
            aria-hidden={!railActive}
            inert={!railActive}
            style={{ x: railX, y: railY, opacity: railOpacity }}
            className="ts-rail-wrap absolute inset-0 z-20 flex items-center"
          >
            <ul
              ref={railRef}
              role="list"
              onFocusCapture={onRailFocus}
              className="ts-rail flex w-full items-stretch"
            >
              {pages.map((page, pi) => (
                <li
                  key={page.category.title.en}
                  className="ts-page flex w-full shrink-0 items-center px-4 md:px-10"
                >
                  <Sheet
                    category={page.category}
                    index={pi}
                    total={pageCount}
                    offset={page.offset}
                    idPrefix="ts-live"
                  />
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div
            aria-hidden
            style={{ opacity: railOpacity }}
            className="ts-foot pointer-events-none absolute inset-x-0 bottom-[4vh] z-30 px-6 md:px-10"
          >
            <div className="mx-auto flex max-w-7xl items-center gap-3">
              <div className="flex items-center gap-1.5 font-data text-xs tabular-nums text-ecru/75">
                {pages.map((_, pi) => (
                  <span
                    key={pi}
                    className="h-1.5 w-1.5 rounded-full bg-accent transition-opacity duration-300"
                    style={{ opacity: pi === pageIndex ? 1 : 0.3 }}
                  />
                ))}
                <span className="ms-2">
                  {String(pageIndex + 1).padStart(2, "0")} /{" "}
                  {String(pageCount).padStart(2, "0")}
                </span>
              </div>
              <div className="h-px flex-1 bg-ecru/15">
                <motion.div
                  style={{ scaleX: sp }}
                  className="h-full origin-left bg-accent"
                />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Fallback statis: satu-satunya isi yang terbaca saat reduced-motion / tanpa JS. */}
        <div className="ts-static hidden px-6 py-24 max-md:py-16 md:px-10 md:py-32">
          <div className="mx-auto max-w-7xl">
            <p className="font-data text-xs uppercase tracking-[0.28em] text-ecru/75">
              {t(techStack.kicker)}
            </p>
            <h2 className="mt-4 font-hero uppercase leading-[0.84] tracking-[-0.01em] text-ecru text-[clamp(3.25rem,17vw,4.75rem)] md:text-[clamp(4rem,12vw,10rem)]">
              {heading}
            </h2>

            <div className="mt-10 flex flex-col gap-8 md:mt-14 md:gap-10">
              {pages.map((page, pi) => (
                <Sheet
                  key={page.category.title.en}
                  category={page.category}
                  index={pi}
                  total={pageCount}
                  offset={page.offset}
                  idPrefix="ts-static"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

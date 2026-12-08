"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import { useLanguage } from "@/components/providers";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { caseStudy, work } from "@/lib/config";
import type { Project } from "@/types";

export default function Projects({
  items,
  embedded = false,
}: {
  items: Project[];
  embedded?: boolean;
}) {
  const { t, lang } = useLanguage();
  const [active, setActive] = useState<string>("all");
  const [selected, setSelected] = useState<Project | null>(null);
  const modalRef = useFocusTrap<HTMLDivElement>(selected !== null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [selected]);

  const categories = useMemo(() => {
    const set = new Set(items.map((p) => p.category).filter(Boolean));
    return Array.from(set);
  }, [items]);

  const filtered =
    active === "all" ? items : items.filter((p) => p.category === active);

  useEffect(() => {
    if (active !== "all" && !categories.includes(active)) setActive("all");
  }, [active, categories]);

  const markTiny = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const el = e.currentTarget;
    if (el.naturalWidth && el.naturalWidth < 300) el.dataset.small = "true";
  };

  const titleOf = (project: Project) =>
    (lang === "en"
      ? project.title_en ?? project.title_id
      : project.title_id ?? project.title_en) ?? "";
  const descriptionOf = (project: Project) =>
    (lang === "en"
      ? project.description_en ?? project.description_id
      : project.description_id ?? project.description_en) ?? "";
  const categoryOf = (project: Project) =>
    (project.category || "").replace(/[-_]/g, " ").trim();

  // Entri tidak pernah tampil tanpa nama: judul kosong jatuh ke kategori,
  // supaya baris pertama tetap terbaca sebagai satu karya, bukan baris kosong.
  const labelOf = (project: Project) =>
    titleOf(project).trim() ||
    categoryOf(project) ||
    t({ en: "Untitled work", id: "Karya tanpa judul" });

  const projectEntry = (project: Project, i: number) => {
    const label = labelOf(project);
    const description = descriptionOf(project).trim();
    const category = categoryOf(project);
    // kategori hanya masuk meta kalau judulnya ada — kalau tidak, judul dan
    // kategori akan tercetak dua kali di baris yang sama.
    const meta = [project.year, titleOf(project).trim() ? category : ""]
      .filter(Boolean)
      .join(" · ");
    const hasBody = Boolean(
      description || project.tech_stack.length > 0 || project.slug || project.link,
    );

    return (
      <Reveal key={project.id} delay={Math.min(i, 4) * 60}>
        <article
          role="button"
          tabIndex={0}
          aria-haspopup="dialog"
          aria-label={label}
          onClick={() => setSelected(project)}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSelected(project);
            }
          }}
          className="wk-entry"
        >
          <header className="wk-entry-head">
            <div className="wk-entry-top">
              <span className="wk-entry-num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              {meta && <span className="wk-entry-meta">{meta}</span>}
            </div>
            <h3 className="wk-entry-title">
              <span className="wk-entry-name">{label}</span>
              <span className="wk-entry-arrow" aria-hidden="true">
                ↗
              </span>
            </h3>
          </header>

          {project.image_url && (
            <figure className="wk-entry-plate">
              <img
                src={project.image_url}
                alt={project.alt_text || label}
                className="wk-entry-img"
                loading="lazy"
                decoding="async"
                onLoad={markTiny}
              />
            </figure>
          )}

          {hasBody && (
            <div className="wk-entry-foot">
              {description && <p className="wk-entry-desc">{description}</p>}
              <div className="wk-entry-side">
                {project.tech_stack.length > 0 && (
                  <p className="wk-entry-tech">{project.tech_stack.join(" / ")}</p>
                )}
                {(project.slug || project.link) && (
                  <div className="wk-entry-links">
                    {project.slug && (
                      <a
                        href={`/work/${project.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="wk-link max-md:min-h-11"
                      >
                        {t(caseStudy.readCaseStudy)}
                      </a>
                    )}
                    {project.link && (
                      <a
                        href={project.link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="wk-link max-md:min-h-11"
                      >
                        {t(caseStudy.liveDemo)} ↗
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </article>
      </Reveal>
    );
  };

  const body = (
    <>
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
                    {cat === "all" ? t(work.allLabel) : cat.replace(/[-_]/g, " ")}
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
            {t({
              en: "No projects yet — check back soon.",
              id: "Belum ada proyek — nantikan segera.",
            })}
          </p>
        </Reveal>
      ) : (
        <div className="wk-list">{filtered.map(projectEntry)}</div>
      )}
    </>
  );

  const modal = selected && createPortal(
    <div
      ref={modalRef}
      className="wk-modal-veil fixed inset-0 z-[110] flex items-center justify-center bg-black/95 p-4 md:p-8"
      onClick={() => setSelected(null)}
      role="dialog"
      aria-modal="true"
      aria-label={labelOf(selected)}
    >
      <button
        type="button"
        onClick={() => setSelected(null)}
        aria-label="Close"
        className="wk-close"
      >
        ✕
      </button>
      <div
        className="wk-dialog wk-modal-panel"
        onClick={(e) => e.stopPropagation()}
      >
        {selected.image_url ? (
          <img
            src={selected.image_url}
            alt={selected.alt_text || labelOf(selected)}
            className="wk-dialog-img"
            decoding="async"
            onLoad={markTiny}
          />
        ) : null}
        <div className="wk-dialog-body">
          <p className="wk-dialog-meta">
            {[selected.year, titleOf(selected).trim() ? categoryOf(selected) : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <h3 className="wk-dialog-title">{labelOf(selected)}</h3>
          {descriptionOf(selected).trim() && (
            <p className="wk-dialog-desc">{descriptionOf(selected)}</p>
          )}
          {selected.tech_stack.length > 0 && (
            <p className="wk-entry-tech">{selected.tech_stack.join(" / ")}</p>
          )}
          {(selected.slug || selected.link) && (
            <div className="wk-entry-links">
              {selected.slug && (
                <a href={`/work/${selected.slug}`} className="wk-link">
                  {t(caseStudy.readCaseStudy)}
                </a>
              )}
              {selected.link && (
                <a
                  href={selected.link}
                  target="_blank"
                  rel="noreferrer"
                  className="wk-link"
                >
                  {t(caseStudy.liveDemo)} ↗
                </a>
              )}
            </div>
          )}
        </div>
      </div>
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
    <section id="work" className="px-6 py-16 md:px-10 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeading kicker={work.kicker} heading={work.heading} />
        {body}
      </div>
      {modal}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import Reveal from "@/components/Reveal";
import SectionHeading from "@/components/SectionHeading";
import { useLanguage } from "@/components/providers";
import { useFocusTrap } from "@/lib/use-focus-trap";
import { certifications } from "@/lib/config";
import type { Certification } from "@/types";

const CATEGORY_ORDER = ["internship", "professional", "technical"];

type Translate = ReturnType<typeof useLanguage>["t"];

export default function Certifications({ items }: { items: Certification[] }) {
  const { t } = useLanguage();
  const [active, setActive] = useState<string>("all");
  const [selected, setSelected] = useState<Certification | null>(null);
  // Satu pratinjau untuk seluruh daftar. Baris yang disorot (atau difokus
  // keyboard) menunjuk scan yang tampil di panel kanan; tidak ada tiga gambar
  // yang saling berebut perhatian.
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const modalRef = useFocusTrap<HTMLDivElement>(selected !== null);

  // Izin disimpan di cookie perangkat ini. Dicek saat halaman dibuka dan saat
  // tab kembali aktif, jadi begitu admin menekan "Setuju" sertifikat terbuka
  // tanpa reload.
  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const res = await fetch("/api/certificate-request", {
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (alive && data?.status === "approved") setUnlocked(true);
      } catch {
        // offline / jaringan gagal → tetap terkunci
      }
    };
    void check();
    const onWake = () => {
      if (document.visibilityState === "visible") void check();
    };
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("focus", check);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("focus", check);
    };
  }, []);

  useEffect(() => {
    setPreviewId(null);
  }, [active]);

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

  const filtered =
    active === "all" ? items : items.filter((c) => c.category === active);
  const preview =
    filtered.find((c) => c.id === previewId) ?? filtered[0] ?? null;
  const previewIndex = preview ? filtered.indexOf(preview) : -1;

  const filters = [
    { key: "all", label: t({ en: "All", id: "Semua" }), count: items.length },
    ...CATEGORY_ORDER.map((key) => ({
      key,
      label: t(certifications.categories[key]),
      count: items.filter((c) => c.category === key).length,
    })),
  ];

  return (
    <section
      id="certifications"
      className="relative px-6 py-20 md:px-10 md:py-32"
    >
      <div className="relative mx-auto max-w-7xl">
        <SectionHeading
          kicker={certifications.kicker}
          heading={certifications.heading}
        />

        <div className="mt-1 flex flex-col gap-7 md:mt-2 md:flex-row md:items-end md:justify-between md:gap-12">
          <Reveal className="max-w-xl text-sm leading-relaxed text-gray-400 md:text-base">
            {t(certifications.description)}
          </Reveal>

          <div
            role="group"
            aria-label={t({
              en: "Filter by category",
              id: "Saring menurut kategori",
            })}
            className="cert-filters grid grid-cols-2 gap-x-6 gap-y-1 md:flex md:flex-wrap md:items-baseline md:gap-x-5"
          >
            {filters.map((filter) => {
              const on = active === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setActive(filter.key)}
                  aria-pressed={on}
                  aria-label={`${filter.label} (${filter.count})`}
                  className="cert-filter max-md:min-h-11"
                >
                  <span className="cert-filter-label">{filter.label}</span>
                  <span className="cert-filter-count" aria-hidden="true">
                    {String(filter.count).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid gap-10 md:mt-14 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div>
            {filtered.length === 0 ? (
              <p className="cert-empty">
                {t({
                  en: "No certifications yet — check back soon.",
                  id: "Belum ada sertifikasi — nantikan segera.",
                })}
              </p>
            ) : (
              <ul className="cert-list">
                {filtered.map((cert, i) => {
                  const isPreview = preview?.id === cert.id;
                  return (
                    <li key={cert.id}>
                      <button
                        type="button"
                        aria-haspopup="dialog"
                        onMouseEnter={() => setPreviewId(cert.id)}
                        onFocus={() => setPreviewId(cert.id)}
                        onClick={() => setSelected(cert)}
                        className={`cert-row${isPreview ? " is-preview" : ""}`}
                      >
                        <span className="cert-row-index" aria-hidden="true">
                          {String(i + 1).padStart(2, "0")}
                        </span>

                        <span className="cert-row-body">
                          <span className="cert-row-title">
                            {langTitle(cert, t)}
                          </span>
                          {cert.issuer && (
                            <span className="cert-row-issuer">{cert.issuer}</span>
                          )}
                        </span>

                        <span className="cert-row-side">
                          <span className="cert-row-cat">
                            {categoryLabel(cert, t)}
                          </span>
                          {cert.date && (
                            <span className="cert-row-date">{cert.date}</span>
                          )}
                          <span
                            className={`cert-row-status${unlocked && cert.image_url ? " is-open" : ""}`}
                          >
                            {scanStatus(cert, unlocked, t)}
                            <span className="cert-row-arrow" aria-hidden="true">
                              ↗
                            </span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <aside
            className="hidden lg:block"
            aria-label={t({
              en: "Certificate preview",
              id: "Pratinjau sertifikat",
            })}
          >
            {preview && (
              <div className="lg:sticky lg:top-28">
                <ScanPlate
                  key={preview.id}
                  cert={preview}
                  index={previewIndex + 1}
                  total={filtered.length}
                  unlocked={unlocked}
                  t={t}
                />
              </div>
            )}
          </aside>
        </div>
      </div>

      {selected &&
        createPortal(
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cert-dialog-title"
            className="cert-dialog-veil fixed inset-0 z-[110] overflow-y-auto bg-black/95 px-4 py-8 backdrop-blur-sm md:px-8 md:py-12"
            onClick={() => setSelected(null)}
          >
            <div className="cert-dialog-panel mx-auto flex min-h-full w-full max-w-5xl flex-col justify-center">
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label={t({ en: "Close", id: "Tutup" })}
                  className="cert-dialog-close"
                >
                  {t({ en: "Close", id: "Tutup" })}
                  <span aria-hidden="true">✕</span>
                </button>
              </div>

              <div
                className="grid gap-6 md:grid-cols-[minmax(0,1fr)_19rem] md:items-start md:gap-10"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="cert-dialog-scan">
                  {selected.image_url ? (
                    <img
                      src={selected.image_url}
                      alt={selected.alt_text || langTitle(selected, t)}
                      decoding="async"
                      className={`max-h-[72vh] w-auto max-w-full object-contain transition-[filter] duration-500 ${
                        unlocked ? "" : "blur-lg brightness-[0.42]"
                      }`}
                    />
                  ) : (
                    <span className="cert-dialog-placeholder">
                      {t({ en: "No scan attached", id: "Tanpa berkas scan" })}
                    </span>
                  )}
                  {selected.image_url && !unlocked && <ScanLock />}
                </div>

                <div>
                  <p className="cert-dialog-meta">
                    {categoryLabel(selected, t)}
                    {selected.date ? ` · ${selected.date}` : ""}
                  </p>
                  <h2 id="cert-dialog-title" className="cert-dialog-title">
                    {langTitle(selected, t)}
                  </h2>
                  {selected.issuer && (
                    <p className="cert-dialog-issuer">{selected.issuer}</p>
                  )}

                  {(selected.description_en || selected.description_id) && (
                    <p className="cert-dialog-desc">
                      {t({
                        en: selected.description_en ?? "",
                        id: selected.description_id ?? selected.description_en ?? "",
                      })}
                    </p>
                  )}

                  {!unlocked && (
                    <Link href="/izin-sertifikat" className="cert-dialog-cta">
                      {t({
                        en: "Request permission to view",
                        id: "Minta izin untuk melihat",
                      })}
                      <span aria-hidden="true">↗</span>
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}

/**
 * Panel pratinjau scan di kanan daftar. Bukan kartu: bingkai tipis tanpa sudut
 * membulat, label arsip di luar bingkai, dan keterangan di bawahnya. Di balik
 * blur, sertifikat menampilkan nama lengkap — izinnya diminta lewat tautan,
 * bukan tombol mengambang di atas gambar.
 */
function ScanPlate({
  cert,
  index,
  total,
  unlocked,
  t,
}: {
  cert: Certification;
  index: number;
  total: number;
  unlocked: boolean;
  t: Translate;
}) {
  const description = t({
    en: cert.description_en ?? "",
    id: cert.description_id ?? cert.description_en ?? "",
  });

  return (
    <figure className="cert-plate-in m-0">
      <div className="cert-plate-head">
        <span>
          {t({ en: "Fig.", id: "Gbr." })} {pad(index)} / {pad(total)}
        </span>
        <span
          className={`cert-plate-status${unlocked || !cert.image_url ? " is-open" : ""}`}
        >
          {scanStatus(cert, unlocked, t)}
        </span>
      </div>

      <div className="cert-plate-frame">
        {cert.image_url ? (
          <img
            key={cert.id}
            src={cert.image_url}
            alt={cert.alt_text || langTitle(cert, t)}
            loading="eager"
            decoding="async"
            draggable={false}
            className={`cert-plate-img${unlocked ? "" : " is-locked"}`}
          />
        ) : (
          <div className="cert-plate-placeholder">
            <span>{categoryLabel(cert, t)}</span>
            <span>{t({ en: "No scan", id: "Tanpa scan" })}</span>
          </div>
        )}

        {cert.image_url && !unlocked && <ScanLock withLink />}
      </div>

      <figcaption>
        <p className="cert-plate-title">{langTitle(cert, t)}</p>
        <div className="cert-plate-meta">
          <span>{categoryLabel(cert, t)}</span>
          {cert.date && <span>{cert.date}</span>}
        </div>
        {cert.issuer && <p className="cert-plate-issuer">{cert.issuer}</p>}
        {description && <p className="cert-plate-desc">{description}</p>}
      </figcaption>
    </figure>
  );
}

/**
 * Gembok di atas foto sertifikat. Fotonya tetap di-blur karena sertifikat
 * memuat nama lengkap; pengunjung harus minta izin dulu lewat /izin-sertifikat.
 */
function ScanLock({ withLink = false }: { withLink?: boolean }) {
  const { t } = useLanguage();
  return (
    <div className="cert-scan-lock">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="cert-scan-lock-icon"
      >
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
      <p className="cert-scan-lock-title">
        {t({ en: "Scan locked", id: "Scan terkunci" })}
      </p>
      <p className="cert-scan-lock-note">
        {t({ en: "Permission required", id: "Perlu izin" })}
      </p>
      {withLink && (
        <Link href="/izin-sertifikat" className="cert-scan-lock-link">
          {t({ en: "Request permission", id: "Minta izin" })}
          <span aria-hidden="true">↗</span>
        </Link>
      )}
    </div>
  );
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function scanStatus(cert: Certification, unlocked: boolean, t: Translate) {
  if (!cert.image_url) return t({ en: "No scan", id: "Tanpa scan" });
  return unlocked
    ? t({ en: "Open", id: "Terbuka" })
    : t({ en: "Locked", id: "Terkunci" });
}

function categoryLabel(cert: Certification, t: Translate) {
  return t(
    certifications.categories[cert.category] ?? {
      en: cert.category,
      id: cert.category,
    },
  );
}

function langTitle(cert: Certification, t: Translate) {
  return t({ en: cert.title_en, id: cert.title_id });
}

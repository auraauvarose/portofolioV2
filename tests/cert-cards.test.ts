import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const src = (p: string) => readFileSync(resolve(root, p), "utf8");

const CERT = src("src/components/Certifications.tsx");
const CAROUSEL = src("src/components/MobileCarousel.tsx");
const SH = src("src/components/SectionHeading.tsx");
const TECH = src("src/components/TechStack.tsx");

describe("Tech Stack — baris sisa halaman dipusatkan", () => {
  test("kartu selebar satu kolom; baris sisa di tengah, bukan col-start", () => {
    assert.match(
      TECH,
      /flex flex-wrap justify-center/,
      "baris kartu harus flex-wrap + justify-center",
    );
    assert.ok(
      !TECH.includes("lg:col-start-2"),
      "col-start-2 masih dipakai: kartu jatuh di kolom 2, bukan tengah",
    );
    assert.ok(
      TECH.includes("-3.75rem") && TECH.includes("-0.625rem"),
      "lebar kartu memakai kalkulasi 1/4 (desktop) dan 1/2 (HP)",
    );
  });
});

describe("Sertifikasi — arsip baris + satu panel pratinjau", () => {
  test("bukan lagi deretan kartu kaca", () => {
    assert.ok(!CERT.includes("Tilt3D"), "Tilt3D kartu masih dipakai");
    assert.ok(!CERT.includes("MobileCarousel"), "carousel kartu masih dipakai");
    assert.ok(!CERT.includes("liquid-glass"), "gaya kartu kaca masih dipakai");
    assert.ok(!CERT.includes("rounded-full"), "kapsul/tombol bulat masih dipakai");
    assert.ok(!CERT.includes("aspect-[4/3]"), "kotak gambar kartu lama masih ada");
  });

  test("daftar memakai baris bernomor dan garis rambut", () => {
    for (const klass of [
      "cert-list",
      "cert-row",
      "cert-row-index",
      "cert-row-title",
      "cert-row-issuer",
      "cert-row-status",
    ]) {
      assert.ok(CERT.includes(klass), `kelas ${klass} belum ada`);
    }
    assert.match(CERT, /String\(i \+ 1\)\.padStart\(2, "0"\)/, "nomor baris belum ada");
  });

  test("baris menampilkan judul, penerbit, kategori, tanggal, dan status", () => {
    assert.ok(CERT.includes("cert-row-title"), "judul baris");
    assert.ok(CERT.includes("cert-row-issuer"), "penerbit baris");
    assert.ok(CERT.includes("cert-row-cat"), "kategori baris");
    assert.ok(CERT.includes("cert-row-date"), "tanggal baris");
    assert.ok(CERT.includes("scanStatus("), "status terkunci/terbuka");
  });

  test("filter berupa teks + jumlah, bukan pil bersegmen", () => {
    assert.ok(CERT.includes("cert-filters"), "wadah filter");
    assert.ok(CERT.includes("aria-pressed={on}"), "filter butuh aria-pressed");
    assert.ok(CERT.includes("cert-filter-count"), "jumlah per kategori belum ada");
    assert.match(CERT, /padStart\(2, "0"\)/, "jumlah dua digit");
    assert.ok(CERT.includes("max-md:min-h-11"), "target sentuh 44px di HP");
  });

  test("satu panel pratinjau mengikuti baris yang disorot", () => {
    assert.match(
      CERT,
      /onMouseEnter=\{\(\) => setPreviewId\(cert\.id\)\}/,
      "hover belum menunjuk pratinjau",
    );
    assert.match(
      CERT,
      /onFocus=\{\(\) => setPreviewId\(cert\.id\)\}/,
      "fokus keyboard belum menunjuk pratinjau",
    );
    assert.ok(CERT.includes("hidden lg:block"), "panel pratinjau harus desktop-only");
    assert.ok(CERT.includes("lg:sticky lg:top-28"), "panel pratinjau belum menempel");
    assert.ok(CERT.includes("<ScanPlate"), "komponen panel pratinjau belum dipakai");
  });

  test("scan terkunci tetap blur dan menautkan izin", () => {
    assert.ok(CERT.includes("cert-scan-lock"), "gembok scan belum ada");
    assert.ok(CERT.includes("/izin-sertifikat"), "tautan izin hilang");
    assert.ok(
      CERT.includes('{ en: "Locked", id: "Terkunci" }'),
      "label terkunci hilang",
    );
    assert.ok(CERT.includes("blur-lg brightness-[0.42]"), "blur modal hilang");
  });

  test("modal detail: scan + metadata, bisa ditutup", () => {
    const modal = CERT.slice(CERT.indexOf("createPortal"));
    assert.ok(modal.includes("max-h-[72vh]"), "scan modal belum dibatasi 72vh");
    assert.ok(modal.includes("cert-dialog-title"), "judul modal belum ada");
    assert.ok(modal.includes('aria-modal="true"'), "modal butuh aria-modal");
    assert.match(modal, /e\.key === "Escape"/, "Escape belum menutup modal");
  });
});

describe("Sertifikasi HP — baris langsung membuka detail", () => {
  test("tidak ada lagi dua langkah foto→detail", () => {
    assert.ok(!CERT.includes("matchMedia"), "deteksi viewport lama masih ada");
    assert.ok(!CERT.includes("mobileDetails"), "state detail mobile masih ada");
    assert.ok(!CERT.includes("swipeOnly"), "carousel sertifikasi masih ada");
  });

  test("ketukan baris membuka modal yang sama dengan desktop", () => {
    assert.match(
      CERT,
      /onClick=\{\(\) => setSelected\(cert\)\}/,
      "baris belum membuka modal",
    );
  });
});

describe("MobileCarousel — panah bisa dimatikan", () => {
  test("prop opt-in swipeOnly tetap tersedia", () => {
    assert.match(CAROUSEL, /swipeOnly\?: boolean/, "prop swipeOnly belum ada");
    assert.match(
      CAROUSEL,
      /total > 1 && !swipeOnly && \(/,
      "tombol panah belum tunduk pada swipeOnly",
    );
  });

  test("geser jempol tetap aktif saat panah disembunyikan", () => {
    assert.ok(
      CAROUSEL.includes("onTouchEnd") && CAROUSEL.includes("endDrag"),
      "handler swipe hilang",
    );
    assert.match(CAROUSEL, /onTouchCancel/, "swipe butuh onTouchCancel");
  });
});

describe("Heading section — rata kiri", () => {
  test("default tetap rata kiri dan Certifications tidak lagi memusatkan", () => {
    assert.match(SH, /align = "left"/, "default align bukan left");
    assert.ok(!CERT.includes('align="center"'), "Certifications masih rata tengah");
  });

  test("varian center tetap opt-in", () => {
    assert.match(SH, /align === "center" &&/, "cabang center belum ada");
    assert.ok(
      SH.includes('transformOrigin: "right center"'),
      "garis kiri belum melebar dari arah tengah",
    );
    for (const other of [
      "CommentsClient",
      "ExperienceTimeline",
      "Gallery",
      "Projects",
      "Testimonials",
    ]) {
      assert.ok(
        !src(`src/components/${other}.tsx`).includes('align="center"'),
        `${other} ikut center — seharusnya opt-in`,
      );
    }
  });
});

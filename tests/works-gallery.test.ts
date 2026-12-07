import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const src = (p: string) => readFileSync(resolve(root, p), "utf8");

const SHOWCASE = src("src/components/Showcase.tsx");
const PROJECTS = src("src/components/Projects.tsx");
const GALLERY = src("src/components/Gallery.tsx");
const CSS = src("src/app/globals.css");

describe("Works & Gallery — spread editorial, bukan kartu kaca", () => {
  test("tab memakai index teks bernomor, bukan pil kaca bersegmen", () => {
    assert.ok(SHOWCASE.includes("wk-index"), "index tab .wk-index belum ada");
    assert.ok(!SHOWCASE.includes("glass-segmented"), "pil kaca glass-segmented masih ada");
    assert.ok(!SHOWCASE.includes("liquid-glass"), "liquid-glass masih ada di header");
  });

  test("proyek tampil sebagai entri bergaris rambut, tanpa tilt/kartu/pager", () => {
    assert.ok(PROJECTS.includes("wk-entry"), "entri proyek .wk-entry belum ada");
    assert.ok(PROJECTS.includes("wk-entry-plate"), "plate gambar proyek belum ada");
    assert.ok(!PROJECTS.includes("Tilt3D"), "Tilt3D masih dipakai");
    assert.ok(!PROJECTS.includes("MobileCarousel"), "carousel/pager 01/01 masih dipakai");
    assert.ok(!PROJECTS.includes("liquid-glass"), "kartu kaca masih dipakai");
    assert.ok(!PROJECTS.includes("clickToExpand"), "label 'Click to expand' masih dipakai");
    assert.ok(!PROJECTS.includes("bg-accent px-2.5"), "badge 'Professional Work' ganda masih ada");
  });

  test("galeri menjadi contact sheet tanpa frame kaca", () => {
    assert.ok(GALLERY.includes("wk-sheet"), "grid .wk-sheet belum ada");
    assert.ok(!GALLERY.includes("Tilt3D"), "Tilt3D masih dipakai di galeri");
    assert.ok(!GALLERY.includes("MobileCarousel"), "carousel galeri masih dipakai");
    assert.ok(!GALLERY.includes("liquid-glass"), "frame kaca galeri masih dipakai");
    assert.ok(GALLERY.includes("filtered.length > 2") || GALLERY.includes("lg:grid-cols-3"),
      "grid galeri harus menyesuaikan jumlah foto");
  });

  test("CSS menyediakan token tema untuk index/entri/sheet", () => {
    for (const cls of [".wk-index", ".wk-entry", ".wk-shot", ".wk-filter"]) {
      assert.ok(CSS.includes(cls), `${cls} belum didefinisikan di globals.css`);
    }
    assert.ok(CSS.includes("--color-a-line"), "hairline harus memakai token tema");
  });
});

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import {
  techStack,
  techDescriptions,
  techLinks,
} from "../src/lib/config.ts";

const here = dirname(fileURLToPath(import.meta.url));
const src = (p: string) => readFileSync(resolve(here, "..", p), "utf8");

const TECH = src("src/components/TechStack.tsx");
const CONFIG = src("src/lib/config.ts");

const stripComments = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

const CODE = stripComments(TECH);

const SC_CODE = stripComments(src("src/components/SiteConstellation.tsx"));

/* Isolasi blok CSS lokal komponen. */
function cssBlock(selector: string): string | null {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*(?:,[^{]*)?\\{([^}]*)\\}`, "g");
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(CODE))) out.push(m[1]);
  return out.length ? out.join("\n") : null;
}

const items = techStack.categories.flatMap((cat) => cat.items);

describe("A. stage scroll-pinned, satu lembar = satu kategori", () => {
  test("track 600vh desktop, 560vh mobile memberi waktu baca per lembar", () => {
    const desktop = Number(CODE.match(/h-\[(\d+)vh\]/)?.[1] ?? 0);
    const mobile = Number(CODE.match(/max-md:h-\[(\d+)vh\]/)?.[1] ?? 0);
    assert.equal(desktop, 600);
    assert.equal(mobile, 560);
    assert.ok((desktop - 100) * 0.52 >= 3 * 75, "3 perpindahan desktop butuh jeda cukup");
    assert.ok((mobile - 100) * 0.52 >= 3 * 75, "3 perpindahan mobile butuh jeda cukup");
  });

  test("tiap lintasan punya jeda baca (30%) lalu geser", () => {
    assert.match(CODE, /const hold = unit \* 0\.3/);
    assert.match(CODE, /const railKeys = useMemo\(/);
    assert.match(CODE, /const railX = useTransform\(sp, railKeys\.input, railKeys\.output\)/);
  });

  test("stage sticky 100svh di dalam track", () => {
    const stage = CODE.match(/className="[^"]*\bsticky\b[^"]*"/)?.[0] ?? "";
    assert.ok(stage, "tidak ada stage sticky");
    assert.match(stage, /\btop-0\b/);
    assert.match(stage, /h-\[100svh\]/, "stage harus setinggi viewport dinamis");
    assert.match(stage, /overflow-clip/, "overflow-clip mencegah stage di-scroll native saat fokus");
  });

  test("track & section tidak mematikan sticky lewat overflow/transform", () => {
    const section = CODE.match(/<section className="[^"]*"/)?.[0] ?? "";
    const track = CODE.match(/className="ts-track[^"]*"/)?.[0] ?? "";
    for (const [name, tag] of [
      ["section", section],
      ["track", track],
    ] as const) {
      assert.doesNotMatch(
        tag,
        /overflow-hidden|overflow-clip|\btransform\b|contain-|will-change/,
        `${name} memakai properti yang mematikan position: sticky: ${tag}`,
      );
    }
  });
});

describe("B. layar judul", () => {
  test("kicker: label dari config, kecil & uppercase", () => {
    assert.match(CODE, /t\(techStack\.kicker\)/, "label kicker dari config");
    const kicker = CODE.match(/className="[^"]*tracking-\[0\.28em\][^"]*"/)?.[0] ?? "";
    assert.match(kicker, /uppercase/);
    assert.match(kicker, /text-xs/, "kicker maksimal 0.875rem");
  });

  test("judul 'Tech Stack' besar & terpusat, dua baris", () => {
    assert.match(
      CODE,
      /text-\[clamp\(3rem,17vw,4\.75rem\)\] md:text-\[clamp\(4rem,11vw,12rem\)\]/,
      "ukuran judul harus clamp 4rem..12rem di desktop",
    );
    assert.match(CODE, /words\.map/, "judul dipecah per kata untuk dua baris");
    assert.match(CODE, /className="block"/, "tiap baris judul adalah block (2 baris)");
  });

  test("heading asli tetap a11y: aria-label utuh + kata aria-hidden", () => {
    assert.match(CODE, /<motion\.h2[\s\S]{0,120}aria-label=\{heading\}/);
    assert.match(
      CODE,
      /<span key=\{`\$\{word\}-\$\{wi\}`\} aria-hidden className="block">/,
      "kata pembentuk judul harus aria-hidden agar nama aksesibel tetap utuh",
    );
  });

  test("posisi tengah diukur runtime, bukan hard-code", () => {
    assert.match(
      CODE,
      /\(stageW - head\.offsetWidth\) \/ 2 - head\.offsetLeft/,
      "x0 harus hasil ukur stage vs head",
    );
    assert.match(
      CODE,
      /\(stageH - head\.offsetHeight\) \/ 2 - head\.offsetTop/,
      "y0 harus hasil ukur stage vs head",
    );
    assert.match(CODE, /document\.fonts\?\.ready\.then\(measure\)/, "ukur ulang setelah font swap");
    assert.match(CODE, /new ResizeObserver\(measure\)/, "ukur ulang saat ukuran berubah");
  });
});

describe("C. animasi masuk satu huruf digerakkan scroll", () => {
  test("hanya satu huruf (huruf terakhir) dibungkus .ts-k", () => {
    assert.equal(
      (CODE.match(/className="ts-k"/g) ?? []).length,
      1,
      "hanya satu huruf judul yang punya mask sendiri",
    );
    assert.match(CODE, /const lastChar = lastWord\.slice\(-1\)/, "huruf yang dianimasikan = huruf terakhir");
    assert.match(CODE, /className="ts-k-base"/);
    assert.match(CODE, /className="ts-k-accent"/);
  });

  test("nilai huruf dari scrollYProgress/spring, bukan hover", () => {
    assert.match(CODE, /useScroll\(\{/, "progress harus dari useScroll");
    assert.match(CODE, /offset: \["start start", "end end"\]/, "pin penuh sepanjang track");
    assert.match(CODE, /useSpring\(scrollYProgress, SPRING\)/);
    assert.match(
      CODE,
      /const keyY = useTransform\(\s*sp,\s*\[0, KEY_IN, 0\.085, KEY_END, 1\],\s*\["102%", "102%", "-8%", "0%", "0%"\]/,
      "huruf naik 102% -> -8% -> 0% mengikuti progress",
    );
    assert.match(CODE, /style=\{\{ y: keyY \}\}/, "nilai itu dipakai sebagai transform huruf");
    assert.doesNotMatch(CODE, /whileHover/, "animasi huruf tidak boleh hover-driven");
  });
});

describe("D. rail lembar dossier", () => {
  test("satu halaman per kategori, offset nomor global", () => {
    assert.match(CODE, /const pages = useMemo\(/, "halaman disusun dari data");
    assert.match(CODE, /return categories\.map\(\(category\) => \{/, "tiap kategori jadi satu lembar");
    assert.match(CODE, /next \+= category\.items\.length/, "offset = nomor urut global");
    assert.match(CODE, /pages\.map\(\(page, pi\)/, "setiap lembar dirender");
    assert.match(CODE, /category\.items\.map\(\(label, i\)/, "item diiterasi dari data");
    assert.match(CODE, /useMemo\(\s*\(\) => techStack\.categories/);
    for (const name of ["React", "TypeScript", "PostgreSQL", "Docker"]) {
      assert.ok(!CODE.includes(`"${name}"`), `nama teknologi tidak boleh hard-code: ${name}`);
    }
  });

  test("lembar kertas ecru, tumpukan layer, tab arsip", () => {
    assert.match(CODE, /\.ts-sheet\s*\{[\s\S]*?background: #d9d3c6/);
    assert.match(CODE, /\.ts-layer-a\s*\{/);
    assert.match(CODE, /\.ts-layer-b\s*\{/);
    assert.match(CODE, /ts-layer ts-layer-b/);
    assert.match(CODE, /ts-layer ts-layer-a/);
    assert.match(CODE, /Array\.from\(\{ length: total \}/, "tab mengikuti jumlah lembar");
    assert.match(CODE, /data-on=\{ti === index\}/, "tab aktif = lembar aktif");
    assert.match(CODE, /className="ts-tab"/);
  });

  test("indikator bawah: titik per lembar + progress", () => {
    assert.match(CODE, /pages\.map\(\(_, pi\) =>/, "titik mengikuti jumlah lembar");
    assert.match(CODE, /pi === pageIndex \? 1 : 0\.3/, "hanya satu titik menyala");
    assert.match(CODE, /style=\{\{ scaleX: sp \}\}/, "garis progress digerakkan scroll");
    assert.match(CODE, /String\(pageIndex \+ 1\)\.padStart\(2, "0"\)/, "nomor lembar aktif");
  });

  test("baris dossier: indeks, nama hero, leader, deskripsi serif", () => {
    const row = cssBlock(".ts-row") ?? "";
    assert.match(row, /min-height: 44px/, "target sentuh minimal 44px");
    assert.match(row, /cursor: pointer/);
    assert.match(CODE, /className="ts-rtop"/);
    assert.match(CODE, /className="ts-idx"/);
    assert.match(CODE, /className="ts-nm"/);
    assert.match(CODE, /className="ts-ldr"/);
    assert.match(CODE, /className="ts-ds"/);
    assert.match(CODE, /\{label\}/, "nama item dirender");
    assert.match(CODE, /t\(description\)/, "deskripsi dirender langsung, bukan hover-only");
    assert.match(
      CODE,
      /@media \(max-width: 1023px\) and \(max-height: 740px\)[\s\S]*?\.ts-ds[\s\S]*?-webkit-line-clamp: 1/,
      "hanya layar pendek yang memotong deskripsi ke 1 baris",
    );
    assert.match(CODE, /@media \(min-width: 1024px\)[\s\S]*?\.ts-ds\s*\{\s*display: block;\s*overflow: visible;/, "desktop membatalkan clamp");
    assert.ok(!CODE.includes("techIcon"), "ikon kartu lama hilang");
    assert.ok(!CODE.includes("rounded-3xl"), "kartu rounded lama hilang");
  });

  test("link eksternal hanya untuk item yang punya entri techLinks", () => {
    assert.match(CODE, /const link = techLinks\[label\]/);
    const anchor = CODE.match(/<a href=\{link\}[\s\S]{0,140}/)?.[0] ?? "";
    assert.match(anchor, /target="_blank"/);
    assert.match(anchor, /rel="noreferrer"/);
    assert.match(anchor, /className="ts-row max-md:min-h-11"/);
    assert.match(CODE, /<div className="ts-row max-md:min-h-11 cursor-default">/);
  });

  test("rail bisa difokus: lembar di luar layar digeser ke tengah saat fokus", () => {
    assert.match(CODE, /onFocusCapture=\{onRailFocus\}/);
    assert.match(CODE, /getLenis\(\)/, "pakai Lenis yang sudah ada");
    assert.match(CODE, /scrollTo\(top, \{ immediate: true \}\)/);
    assert.match(
      CODE,
      /\.matches\(":focus-visible"\)/,
      "klik/tap tidak boleh menggeser halaman sebelum link aktif",
    );
    assert.match(
      CODE,
      /sheetRect\.left >= stageRect\.left && sheetRect\.right <= stageRect\.right/,
      "lembar yang sudah utuh terlihat tidak perlu digeser",
    );
    assert.match(
      CODE,
      /window\.innerHeight \|\| document\.documentElement\.clientHeight/,
      "rentang pin memakai tinggi viewport, bukan tinggi stage 100svh",
    );
  });
});

describe("E. rewind ke layar judul lalu lepas pin", () => {
  test("rail keluar di akhir: opacity 1 -> 0", () => {
    assert.match(
      CODE,
      /const railOpacity = useTransform\(\s*sp,\s*\[0, RAIL_IN\[0\], RAIL_IN\[1\], RAIL_OUT\[0\], RAIL_OUT\[1\], 1\],\s*\[0, 0, 1, 1, 0, 0\]/,
      "rail harus memudar di fase rewind",
    );
  });

  test("judul pulih utuh: scale & posisi kembali ke nilai awal", () => {
    assert.match(
      CODE,
      /const titleScale = useTransform\([\s\S]*?\[1, 1, 0\.34, 0\.34, 1, 1\]/,
      "scale judul harus kembali ke 1 di ujung track",
    );
    for (const axis of ["titleX", "titleY"]) {
      assert.match(
        CODE,
        new RegExp(
          `const ${axis} = useTransform\\([\\s\\S]*?\\[metrics\\.(x0|y0), metrics\\.(x0|y0), 0, 0, metrics\\.(x0|y0), metrics\\.(x0|y0)\\]`,
        ),
        `${axis} harus kembali ke titik awal`,
      );
    }
    assert.match(
      CODE,
      /const titleOpacity = useTransform\([\s\S]*?\[1, 1, 0, 0, 1, 1\]/,
      "opacity judul kembali terlihat",
    );
  });

  test("tidak ada lompatan saat lepas pin (state akhir konstan)", () => {
    const outputsOf = (name: string) => {
      const start = CODE.indexOf(`const ${name} = useTransform(`);
      assert.ok(start >= 0, `transform ${name} tidak ditemukan`);
      const block = CODE.slice(start, CODE.indexOf(");", start));
      const arrays = [...block.matchAll(/\[([^[\]]*)\]/g)].map((m) => m[1]);
      const last = arrays[arrays.length - 1] ?? "";
      return last.split(",").map((v) => v.trim());
    };
    for (const name of ["railOpacity", "titleScale", "titleX", "titleY", "titleOpacity"]) {
      const outputs = outputsOf(name);
      assert.ok(outputs.length > 1, `output range ${name} tidak terbaca`);
      assert.equal(
        outputs[0],
        outputs[outputs.length - 1],
        `${name} berubah nilai antara awal dan akhir track sehingga melompat saat unpin`,
      );
    }
    assert.match(CODE, /output\.push\(-moves \* metrics\.pageW\)/, "rail berhenti di lembar terakhir");
    assert.match(CODE, /railOpacity/);
  });
});

describe("F. fallback reduced-motion & tanpa JS", () => {
  test("prefers-reduced-motion melepas pin dan menampilkan versi statis", () => {
    const fallback =
      CODE.match(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}/)?.[0] ?? "";
    assert.ok(fallback, "blok reduced-motion tidak ditemukan");
    assert.match(fallback, /\.ts-track\s*\{\s*height:\s*auto/);
    assert.match(fallback, /\.ts-dyn\s*\{\s*display:\s*none/);
    assert.match(fallback, /\.ts-static\s*\{\s*display:\s*block/);
  });

  test("tanpa JS (html:not(.js)) memakai fallback statis yang sama", () => {
    for (const sel of [".ts-track", ".ts-dyn", ".ts-static"]) {
      assert.match(
        CODE,
        new RegExp(`:where\\(html:not\\(\\.js\\)\\)\\s*${sel.replace(".", "\\.")}\\s*\\{`),
        `fallback no-JS untuk ${sel} hilang`,
      );
    }
  });

  test("fallback statis memuat semua lembar + deskripsi + link", () => {
    const start = CODE.indexOf('className="ts-static hidden');
    const staticBlock = start >= 0 ? CODE.slice(start) : "";
    assert.ok(staticBlock, "blok .ts-static tidak ditemukan");
    assert.match(staticBlock, /pages\.map\(/, "semua kategori dirender");
    assert.match(staticBlock, /<Sheet/, "lembar memakai komponen Sheet");
    assert.match(staticBlock, /<h2/, "judul tetap heading asli saat tanpa JS");
  });
});

describe("G. data tetap dari sumber yang sama", () => {
  test("kategori dibaca dari useSiteContent agar override dashboard tetap jalan", () => {
    assert.match(CODE, /useSiteContent\(\)/);
    assert.match(CODE, /\{ techStack \} = useSiteContent\(\)/);
  });

  test("16 item punya deskripsi & link di config", () => {
    assert.equal(items.length, 16, "jumlah item techStack berubah");
    const described = items.filter(
      (item) => techDescriptions[item as keyof typeof techDescriptions],
    );
    const linked = items.filter((item) => techLinks[item as keyof typeof techLinks]);
    assert.equal(described.length, 16, "setiap item butuh deskripsi");
    assert.equal(linked.length, 16, "setiap item butuh link");
  });

  test("techDescriptions & techLinks tetap diekspor lib/config", () => {
    assert.match(CODE, /import \{ techDescriptions, techLinks \} from "@\/lib\/config"/);
    assert.match(CONFIG, /export const techDescriptions/);
    assert.match(CONFIG, /export const techLinks/);
  });
});

describe("H. kontrak yang masih berlaku", () => {
  test("section memakai gutter & padding yang sama", () => {
    assert.match(CODE, /className="relative bg-ink px-6 py-24 max-md:py-16/);
  });

  test("latar .ts-bg tetap kontur tanpa gambar", () => {
    assert.match(TECH, /\.ts-bg\s*\{\s*background-image:\s*none/);
  });

  test("target sentuh 44px & larangan markup lama", () => {
    assert.ok(TECH.includes("max-md:min-h-11"));
    for (const banned of [
      "text-[10px]",
      "text-[11px]",
      "pointer: coarse",
      "md:hidden",
      "TechStackMobile",
      "TechStackMindMap",
      "requestAnimationFrame",
    ]) {
      assert.ok(!TECH.includes(banned), `markup terlarang muncul lagi: ${banned}`);
    }
  });

  test("animasi hanya transform/opacity, tanpa properti layout", () => {
    const styles = [...CODE.matchAll(/style=\{\{([\s\S]*?)\}\}/g)].map((m) => m[1]);
    assert.ok(styles.length >= 5, "tidak ada style animasi yang ditemukan");
    /* visibility hanya dipakai sebagai gerbang anti-flash sebelum ukur;
       ia tidak memicu layout dan bukan bagian animasi. */
    const allowed = new Set([
      "x",
      "y",
      "opacity",
      "scale",
      "scaleX",
      "transformOrigin",
      "visibility",
    ]);
    for (const style of styles) {
      for (const [, key] of style.matchAll(/([A-Za-z]+)\s*:/g)) {
        assert.ok(
          allowed.has(key),
          `style animasi memakai properti non-transform: ${key} (${style.replace(/\s+/g, " ").trim()})`,
        );
      }
    }
  });
});

describe("J. reveal bersama tetap bervariasi dan ringan", () => {
  test("replay tidak menimpa varian atau delay, mobile tanpa blur", () => {
    const css = src("src/app/globals.css");
    const revealCss = css.slice(css.indexOf("html.js .reveal"), css.indexOf(".spotlight-glow"));
    assert.doesNotMatch(revealCss, /!important/, "replay tidak boleh mengunci animation");
    assert.doesNotMatch(revealCss, /:not\(\.replay-from-/, "varian harus tetap berlaku saat replay");
    assert.match(revealCss, /--reveal-y:\s*-/, "replay ke atas perlu arah masuk negatif");
    assert.match(revealCss, /@media \(max-width: 767px\)/, "gerakan HP perlu lebih kecil");
    const mobile = revealCss.match(/@media \(max-width: 767px\)\s*\{[\s\S]*?\n\}/)?.[0] ?? "";
    assert.doesNotMatch(mobile, /blur\(/, "jangan memakai blur berat di HP");
    const reveal = src("src/components/Reveal.tsx");
    assert.match(reveal, /DEFAULT_VARIANTS/, "kartu perlu variasi dari helper bersama");
    assert.match(reveal, /animationDelay: `\$\{delay\}ms`/, "delay kartu tetap dipertahankan");
    assert.match(reveal, /threshold: 0\.01/, "blok tinggi harus masuk tanpa menunggu 12% terlihat");
  });
});

describe("I. a11y rail & dekorasi", () => {
  test("rail non-aktif tidak bisa difokus/dibaca screen reader", () => {
    assert.match(CODE, /aria-hidden=\{!railActive\}/);
    assert.match(CODE, /inert=\{!railActive\}/);
    assert.match(
      CODE,
      /aria-hidden=\{railActive \|\| undefined\}/,
      "judul disembunyikan saat rail aktif agar tidak dobel dengan lembar",
    );
  });

  test("fokus dipindah ke judul sebelum rail dinonaktifkan (inert)", () => {
    const disable = CODE.indexOf("if (!active) moveFocusOutOfRail();");
    const setOff = CODE.indexOf("setRailActive(active);");
    assert.ok(disable > -1, "pemindah fokus dipanggil saat rail mau non-aktif");
    assert.ok(setOff > disable, "fokus dipindah sebelum inert dipasang");
    assert.match(CODE, /titleRef\.current\?\.focus\(\{ preventScroll: true \}\)/);
    assert.match(CODE, /tabIndex=\{-1\}/, "judul bisa menerima fokus programatik");
  });

  test("layer dekoratif aria-hidden dan tidak menadah klik", () => {
    const bg = CODE.match(/className="ts-bg[^"]*"/)?.[0] ?? "";
    assert.match(bg, /pointer-events-none/);
    assert.match(
      CODE,
      /<div aria-hidden className="ts-bg pointer-events-none absolute inset-0"/,
    );
    assert.match(CODE, /aria-hidden\s+className="ts-grain pointer-events-none/, "grain dekoratif");
    assert.match(CODE, /\n          aria-hidden\n          className="absolute top-10/, "tab arsip dekoratif");
    const section = CODE.match(/<section className="[^"]*"/)?.[0] ?? "";
    assert.doesNotMatch(section, /aria-hidden/, "section asli tidak boleh aria-hidden");
  });

  test("baris dossier punya hover/fokus accent, tanpa kartu rounded", () => {
    const hover = CODE.slice(CODE.indexOf("@media (hover: hover)"));
    assert.match(hover, /\.ts-row:hover,\s*\.ts-row:focus-visible\s*\{\s*background: #eb5939/);
    assert.match(CODE, /\.ts-row:focus-visible\s*\{[\s\S]*?outline: 2px solid #0d0e13/);
    assert.match(CODE, /\.ts-row:active\s*\{\s*background: #eb5939/);
    assert.ok(!CODE.includes("rounded-3xl"), "kartu rounded lama hilang");
    assert.ok(!CODE.includes(".ts-card::before"), "pseudo kartu lama hilang");
  });

  test("latar tidak memakai warna accent dan konstelasi netral", () => {
    const bg = cssBlock(".ts-bg");
    assert.ok(bg, "blok .ts-bg tidak ditemukan");
    assert.doesNotMatch(bg, /235\s*,\s*89\s*,\s*57/i);
    assert.doesNotMatch(SC_CODE, /text-accent/);
  });
});

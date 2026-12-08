export const CELL = 12;
export const STEP = 1.9 / 14;
export const EDGES = [[], [3, 2], [2, 1], [3, 1], [0, 1], [0, 1, 2, 3], [0, 2], [0, 3], [0, 3], [0, 2], [0, 3, 1, 2], [0, 1], [3, 1], [2, 1], [3, 2], []];

const permutation = (() => {
  const values = Array.from({ length: 256 }, (_, i) => i);
  let seed = 1013;
  for (let i = 255; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [values[i], values[j]] = [values[j], values[i]];
  }
  return [...values, ...values];
})();

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

function gradient(hash: number, x: number, y: number, z: number) {
  const h = hash & 15;
  const u = h < 8 ? x : y;
  const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
  return (h & 1 ? -u : u) + (h & 2 ? -v : v);
}

function noise(x: number, y: number, z: number): number {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
  const u = fade(x), v = fade(y), w = fade(z), p = permutation;
  const a = p[X] + Y, aa = p[a] + Z, ab = p[a + 1] + Z;
  const b = p[X + 1] + Y, ba = p[b] + Z, bb = p[b + 1] + Z;
  return mix(
    mix(mix(gradient(p[aa], x, y, z), gradient(p[ba], x - 1, y, z), u),
      mix(gradient(p[ab], x, y - 1, z), gradient(p[bb], x - 1, y - 1, z), u), v),
    mix(mix(gradient(p[aa + 1], x, y, z - 1), gradient(p[ba + 1], x - 1, y, z - 1), u),
      mix(gradient(p[ab + 1], x, y - 1, z - 1), gradient(p[bb + 1], x - 1, y - 1, z - 1), u), v), w,
  );
}

export function sampleTopography(
  x: number, y: number, time: number,
  hill: { x: number; y: number; lift: number },
): number {
  const nx = x / 280, ny = y / 280;
  return noise(nx, ny, time) * 1.1 + noise(nx * 2.1, ny * 2.1, time * 1.7) * 0.45
    + hill.lift * 1.275 * Math.exp(-Math.hypot(x - hill.x, y - hill.y) / 90);
}

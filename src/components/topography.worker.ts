/// <reference lib="webworker" />

import { CELL, EDGES, STEP, sampleTopography } from "../lib/topography";

type Scope = {
  onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null;
  requestAnimationFrame(callback: FrameRequestCallback): number;
  cancelAnimationFrame(handle: number): void;
};

type InitMessage = {
  type: "init";
  canvas: OffscreenCanvas;
  width: number;
  height: number;
  dpr: number;
  color: string;
  high: boolean;
  enabled: boolean;
  clipTop: number;
};

type WorkerMessage =
  | InitMessage
  | { type: "resize"; width: number; height: number; dpr: number }
  | { type: "enabled"; enabled: boolean }
  | { type: "pointer"; x?: number; y?: number; lift?: number }
  | { type: "clip"; top: number }
  | { type: "color"; color: string };

const scope = self as unknown as Scope;
let canvas: OffscreenCanvas | null = null;
let ctx: OffscreenCanvasRenderingContext2D | null = null;
let width = 0, height = 0, dpr = 1, cols = 0, rows = 0;
let field = new Float32Array(0);
let color = "#0f0f0e";
let enabled = false;
let high = false;
let clipTop = -1;
let raf = 0, last = 0, time = 0;
const hill = { x: 0, y: 0, lift: 0 };
const target = { ...hill };
let velocityX = 0, velocityY = 0;
const xs = new Float64Array(4), ys = new Float64Array(4);

function draw() {
  if (!ctx || !width || !height) return;
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      field[y * (cols + 1) + x] = sampleTopography(x * CELL, y * CELL, time, hill);
    }
  }
  const minor = new Path2D(), major = new Path2D();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * (cols + 1) + x;
      const a = field[i], b = field[i + 1], c = field[i + cols + 2], d = field[i + cols + 1];
      const end = Math.floor((Math.max(a, b, c, d) + 0.95) / STEP);
      for (let level = Math.ceil((Math.min(a, b, c, d) + 0.95) / STEP); level <= end; level++) {
        const iso = level * STEP - 0.95;
        const mask = (a > iso ? 8 : 0) | (b > iso ? 4 : 0) | (c > iso ? 2 : 0) | (d > iso ? 1 : 0);
        if (mask === 0 || mask === 15) continue;
        let edges = EDGES[mask];
        if (mask === 5 || mask === 10) {
          edges = EDGES[(mask === 5) === ((a + b + c + d) / 4 > iso) ? 10 : 5];
        }
        const left = x * CELL, top = y * CELL;
        xs[0] = left + (iso - a) / (b - a) * CELL; ys[0] = top;
        xs[1] = left + CELL; ys[1] = top + (iso - b) / (c - b) * CELL;
        xs[2] = left + (iso - d) / (c - d) * CELL; ys[2] = top + CELL;
        xs[3] = left; ys[3] = top + (iso - a) / (d - a) * CELL;
        const path = level % 5 === 0 ? major : minor;
        for (let e = 0; e < edges.length; e += 2) {
          path.moveTo(xs[edges[e]], ys[edges[e]]);
          path.lineTo(xs[edges[e + 1]], ys[edges[e + 1]]);
        }
      }
    }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = 0.4; ctx.lineWidth = 1; ctx.stroke(minor);
  ctx.globalAlpha = 0.85; ctx.lineWidth = 1.5; ctx.stroke(major);
  ctx.globalAlpha = 1;
}

function resize(nextWidth: number, nextHeight: number, nextDpr: number) {
  width = nextWidth; height = nextHeight; dpr = nextDpr;
  if (!canvas) return;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  cols = Math.ceil(width / CELL); rows = Math.ceil(height / CELL);
  field = new Float32Array((cols + 1) * (rows + 1));
  draw();
}

function frame(now: number) {
  raf = 0;
  if (!enabled) return;
  const delta = Math.min(last ? now - last : 16.7, 50);
  last = now;
  const dt = delta / 1000;
  time += delta * 0.00003;
  if (hill.lift < 0.02) { hill.x = target.x; hill.y = target.y; velocityX = velocityY = 0; }
  const stiffness = high ? 150 : 118, damping = high ? 22 : 30;
  velocityX += (stiffness * (target.x - hill.x) - damping * velocityX) * dt;
  velocityY += (stiffness * (target.y - hill.y) - damping * velocityY) * dt;
  hill.x += velocityX * dt;
  hill.y += velocityY * dt;
  hill.lift += (target.lift - hill.lift) * (1 - Math.exp(-delta / 220));
  if (clipTop < height - 1) draw();
  raf = scope.requestAnimationFrame(frame);
}

function sync() {
  scope.cancelAnimationFrame(raf);
  raf = 0;
  last = 0;
  if (!enabled) draw();
  else raf = scope.requestAnimationFrame(frame);
}

scope.onmessage = (event: MessageEvent<WorkerMessage>) => {
  const data = event.data;
  switch (data.type) {
    case "init":
      canvas = data.canvas;
      ctx = canvas.getContext("2d");
      width = data.width; height = data.height; dpr = data.dpr;
      color = data.color; high = data.high; enabled = data.enabled; clipTop = data.clipTop;
      hill.x = target.x = width / 2;
      hill.y = target.y = height / 2;
      resize(width, height, dpr);
      sync();
      break;
    case "resize":
      resize(data.width, data.height, data.dpr);
      break;
    case "enabled":
      enabled = data.enabled;
      sync();
      break;
    case "pointer":
      if (!data.lift) target.lift = 0;
      else {
        target.x = data.x ?? target.x;
        target.y = data.y ?? target.y;
        target.lift = 1;
      }
      break;
    case "clip":
      clipTop = data.top;
      break;
    case "color":
      color = data.color;
      draw();
      break;
  }
};

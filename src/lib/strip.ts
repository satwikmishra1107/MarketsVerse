export const DEFAULT_W = 1440;
export const DEFAULT_H = 620;

// Centre lines as fractions of the curve area (x of width, y of curve height).
// Wide screens: a broad S that leaves through the top at about 70% of the width.
const wideSpine: [number, number][] = [
  // Enters off-screen at the bottom-left, under the buttons, drifting gently right…
  [-0.14, 1.0],
  [0.0, 0.91],
  [0.12, 0.86],
  [0.24, 0.8],
  [0.33, 0.72],
  // …climbs steeply through the middle (the sketch's S, flipped to rise)…
  [0.4, 0.57],
  [0.45, 0.38],
  [0.51, 0.23],
  // …softens into a shoulder, then lifts out through the top at about 70% of the width.
  [0.59, 0.14],
  [0.66, 0.07],
  [0.71, -0.05],
  [0.75, -0.23],
];

// Phones: the same S, spread wider so it doesn't stand upright, leaving at the top-right corner.
const narrowSpine: [number, number][] = [
  [-0.25, 1.04],
  [0.0, 0.96],
  [0.2, 0.9],
  [0.38, 0.79],
  [0.5, 0.62],
  [0.58, 0.45],
  [0.66, 0.3],
  [0.77, 0.18],
  [0.89, 0.09],
  [0.99, -0.03],
  [1.1, -0.18],
];

const NARROW_BELOW = 640;

const SAMPLES = 160;

function pointAt(spine: [number, number][], t: number, w: number, h: number) {
  const n = spine.length - 1;
  const f = Math.min(t * n, n - 1e-6);
  const i = Math.floor(f);
  const u = f - i;
  const p0 = spine[Math.max(i - 1, 0)];
  const p1 = spine[i];
  const p2 = spine[i + 1];
  const p3 = spine[Math.min(i + 2, n)];
  const axis = (k: 0 | 1, scale: number) => {
    const a = -0.5 * p0[k] + 1.5 * p1[k] - 1.5 * p2[k] + 0.5 * p3[k];
    const b = p0[k] - 2.5 * p1[k] + 2 * p2[k] - 0.5 * p3[k];
    const c = -0.5 * p0[k] + 0.5 * p2[k];
    return { v: (((a * u + b) * u + c) * u + p1[k]) * scale, d: ((3 * a * u + 2 * b) * u + c) * scale };
  };
  const x = axis(0, w);
  const y = axis(1, h);
  const len = Math.hypot(x.d, y.d) || 1;
  return { x: x.v, y: y.v, nx: -y.d / len, ny: x.d / len };
}

const fmt = (n: number) => n.toFixed(1);

export interface DupattaFrame {
  front: string;
  back: string;
  outline: string;
  rim: string;
  hem: string;
}

/** Ribbon shape at a moment in time (seconds) for a box of w × h pixels. */
/**
 * Ribbon shape at a moment in time (seconds) for a box of w × h pixels.
 * `curveH` is how far down the S reaches (defaults to the full box height).
 */
export function dupattaFrame(time: number, w = DEFAULT_W, h = DEFAULT_H, curveH = h): DupattaFrame {
  const spine = w < NARROW_BELOW ? narrowSpine : wideSpine;
  // Fabric width follows the screen, within sensible limits.
  const fabric = Math.min(Math.max(w * 0.032, 20), 46);
  const twist = 0.55 + time * 0.22;
  const sway = time * 0.38;
  const swayAmp = Math.min(w, h) * (0.012 + 0.004 * Math.sin(time * 0.27));

  const a: [number, number][] = [];
  const b: [number, number][] = [];
  const facing: number[] = [];

  for (let s = 0; s <= SAMPLES; s++) {
    const t = s / SAMPLES;
    const p = pointAt(spine, t, w, curveH);
    // One slow, soft twist travelling along the cloth. Both ends are off-screen, so no taper.
    const turn = Math.cos(t * Math.PI * 1.15 + twist);
    const half = fabric * Math.sign(turn) * Math.abs(turn) ** 0.8;
    const drift = swayAmp * Math.sin(t * Math.PI * 2.2 + sway) * (0.3 + 0.7 * t);
    const cx = p.x + p.nx * drift;
    const cy = p.y + p.ny * drift;
    a.push([cx + p.nx * half, cy + p.ny * half]);
    b.push([cx - p.nx * half, cy - p.ny * half]);
    facing.push(turn);
  }

  // Split into runs where the same face is towards the viewer; neighbouring runs share
  // their boundary sample so the fold closes cleanly.
  const front: string[] = [];
  const back: string[] = [];
  let start = 0;
  for (let i = 1; i <= SAMPLES; i++) {
    const flips = Math.sign(facing[i]) !== Math.sign(facing[i - 1]);
    if (flips || i === SAMPLES) {
      const run = polygon(a.slice(start, i + 1), b.slice(start, i + 1));
      (facing[start] >= 0 ? front : back).push(run);
      start = i;
    }
  }

  return {
    front: front.join(''),
    back: back.join(''),
    outline: polygon(a, b),
    rim: line(a),
    hem: line(b),
  };
}

function polygon(top: [number, number][], bottom: [number, number][]) {
  const pts = [...top, ...[...bottom].reverse()];
  return `M${pts.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join('L')}Z`;
}

function line(pts: [number, number][]) {
  return `M${pts.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join('L')}`;
}

import { loadFont } from "@remotion/google-fonts/Geist";
import { Easing, interpolate, Interactive, useCurrentFrame } from "remotion";

// Shared look for the product loops: same font, colours, easing and pointer as the website.

export const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});

export const C = {
  paper: "oklch(0.966 0.016 90)",
  card: "oklch(0.985 0.008 92)",
  line: "oklch(0.88 0.024 88)",
  ink: "oklch(0.25 0.03 165)",
  faint: "oklch(0.52 0.028 165)",
  accent: "oklch(0.43 0.08 158)",
  wash: "oklch(0.9 0.035 152)",
  olive: "oklch(0.56 0.1 118)",
};

export const ease = Easing.bezier(0.23, 1, 0.32, 1);
export const inOut = Easing.bezier(0.77, 0, 0.175, 1);
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const PAD = 72;
export const OFFSCREEN = { x: 1260, y: 860 };

export const cardShadow = `0 1px 0 ${C.line}, 0 10px 30px -18px oklch(0.25 0.03 165 / 0.25)`;

export const mix = (a: string, b: string, t: number) =>
  `color-mix(in oklch, ${a} ${Math.round(Math.min(1, Math.max(0, t)) * 100)}%, ${b})`;

export const Label: React.FC<{ children: React.ReactNode; top?: number }> = ({ children, top = 64 }) => (
  <Interactive.Div
    name="Label"
    style={{
      position: "absolute",
      left: PAD,
      top,
      fontSize: 22,
      fontWeight: 600,
      letterSpacing: "0.12em",
      textTransform: "uppercase",
      color: C.faint,
    }}
  >
    {children}
  </Interactive.Div>
);

/** A check mark that draws itself as `progress` goes 0 → 1. */
export const Check: React.FC<{ color?: string; size?: number; progress?: number }> = ({
  color = C.accent,
  size = 22,
  progress = 1,
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - progress} />
  </svg>
);

export const Avatar: React.FC<{ initials: string; size?: number; bg?: string; color?: string; style?: React.CSSProperties }> = ({
  initials,
  size = 56,
  bg = C.wash,
  color = C.accent,
  style,
}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: "50%",
      backgroundColor: bg,
      color,
      display: "grid",
      placeItems: "center",
      fontSize: size * 0.34,
      fontWeight: 600,
      flexShrink: 0,
      ...style,
    }}
  >
    {initials}
  </div>
);

/**
 * Pointer that moves through keyframes and dips on each click.
 * Start and end the keys OFFSCREEN so the loop is seamless.
 */
export const Cursor: React.FC<{ keys: number[]; xs: number[]; ys: number[]; presses?: number[] }> = ({ keys, xs, ys, presses = [] }) => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, keys, xs, { ...clamp, easing: inOut });
  const y = interpolate(frame, keys, ys, { ...clamp, easing: inOut });
  const press = Math.min(1, ...presses.map((p) => interpolate(frame, [p, p + 5, p + 12], [1, 0.82, 1], clamp)));

  return (
    <Interactive.Div name="Cursor" style={{ position: "absolute", left: x, top: y, scale: String(press), transformOrigin: "0 0", zIndex: 50 }}>
      <svg width="34" height="34" viewBox="0 0 24 24" style={{ filter: "drop-shadow(0 3px 6px rgb(0 0 0 / 0.25))" }}>
        <path d="M4 2.5l15 8.2-6.6 1.6-3.2 6.2z" fill={C.ink} stroke="white" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </Interactive.Div>
  );
};

import { loadFont } from "@remotion/google-fonts/Geist";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Interactive,
  useCurrentFrame,
} from "remotion";

// 8-second seamless loop for the Learn preview on the MarketsVerse home page.
// The last second eases everything back to the first frame so it loops cleanly.

const { fontFamily } = loadFont("normal", {
  weights: ["400", "500", "600"],
  subsets: ["latin"],
});

const C = {
  paper: "oklch(0.966 0.016 90)",
  card: "oklch(0.985 0.008 92)",
  line: "oklch(0.88 0.024 88)",
  ink: "oklch(0.25 0.03 165)",
  faint: "oklch(0.52 0.028 165)",
  accent: "oklch(0.43 0.08 158)",
  wash: "oklch(0.9 0.035 152)",
  olive: "oklch(0.56 0.1 118)",
};

const ease = Easing.bezier(0.23, 1, 0.32, 1);
const inOut = Easing.bezier(0.77, 0, 0.175, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Layout (px, 1280 × 800 frame)
const PAD = 72;
const CARD_H = 108;
const CARD_GAP = 18;
const CARD_TOP = 124;
const cardY = (i: number) => CARD_TOP + i * (CARD_H + CARD_GAP);

const modules = [
  "Money and markets 101",
  "How the stock market works",
  "Reading financial statements",
  "Valuation basics",
];

export const LearnLoop: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, fontFamily, color: C.ink }}>
      <Interactive.Div
        name="Label"
        style={{
          position: "absolute",
          left: PAD,
          top: 64,
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: C.faint,
        }}
      >
        Module path · Foundations
      </Interactive.Div>

      <DoneCard index={0} />
      <DoneCard index={1} />
      <ProgressCard />
      <UnlockCard />
      <Chips />
      <Cursor />
    </AbsoluteFill>
  );
};

const cardBase = (i: number): React.CSSProperties => ({
  position: "absolute",
  left: PAD,
  right: PAD,
  top: cardY(i),
  height: CARD_H,
  borderRadius: 18,
  backgroundColor: C.card,
  boxShadow: "0 1px 0 oklch(0.88 0.024 88), 0 10px 30px -18px oklch(0.25 0.03 165 / 0.25)",
  padding: "0 32px",
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  gap: 16,
});

const Row: React.FC<{ i: number; status: React.ReactNode }> = ({ i, status }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30 }}>
    <span style={{ letterSpacing: "-0.01em" }}>
      <span style={{ color: C.faint }}>{i + 1}. </span>
      {modules[i]}
    </span>
    <span style={{ fontSize: 24, color: C.faint, display: "flex", alignItems: "center", gap: 8 }}>{status}</span>
  </div>
);

const Bar: React.FC<{ pct: number }> = ({ pct }) => (
  <div style={{ height: 8, borderRadius: 99, backgroundColor: C.line, overflow: "hidden" }}>
    <div style={{ height: "100%", width: `${pct}%`, borderRadius: 99, backgroundColor: C.accent }} />
  </div>
);

const Check: React.FC<{ color?: string }> = ({ color = C.accent }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

const DoneCard: React.FC<{ index: number }> = ({ index }) => (
  <Interactive.Div name={`Module ${index + 1}`} style={cardBase(index)}>
    <Row i={index} status={<>Done <Check /></>} />
    <Bar pct={100} />
  </Interactive.Div>
);

// Module 3 completes: 45% → 100%, flashes green, then resets during the last second.
const ProgressCard: React.FC = () => {
  const frame = useCurrentFrame();
  const pct = interpolate(frame, [30, 90, 204, 236], [45, 100, 100, 45], { ...clamp, easing: inOut });
  const done = pct >= 99.5;
  const flash = interpolate(frame, [88, 98, 130], [0, 1, 0], clamp);

  return (
    <Interactive.Div
      name="Module 3"
      style={{
        ...cardBase(2),
        backgroundColor: `color-mix(in oklch, ${C.wash} ${Math.round(flash * 70)}%, ${C.card})`,
      }}
    >
      <Row
        i={2}
        status={
          done ? (
            <span style={{ color: C.accent, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
              Done <Check />
            </span>
          ) : (
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(pct)}%</span>
          )
        }
      />
      <Bar pct={pct} />
    </Interactive.Div>
  );
};

// Module 4 unlocks, gets clicked and selected, then goes back to locked.
const UnlockCard: React.FC = () => {
  const frame = useCurrentFrame();
  const unlocked = interpolate(frame, [92, 126, 206, 236], [0, 1, 1, 0], { ...clamp, easing: ease });
  const press = interpolate(frame, [134, 139, 146], [1, 0.985, 1], clamp);
  const selected = interpolate(frame, [139, 152, 204, 226], [0, 1, 1, 0], { ...clamp, easing: ease });

  return (
    <Interactive.Div
      name="Module 4"
      style={{
        ...cardBase(3),
        opacity: 0.5 + unlocked * 0.5,
        scale: String(press),
        backgroundColor: `color-mix(in oklch, ${C.wash} ${Math.round(selected * 55)}%, ${C.card})`,
        boxShadow: `inset ${selected * 5}px 0 0 ${C.olive}, 0 1px 0 ${C.line}, 0 10px 30px -18px oklch(0.25 0.03 165 / 0.25)`,
      }}
    >
      <Row
        i={3}
        status={
          <span style={{ position: "relative", display: "grid" }}>
            <span style={{ gridArea: "1 / 1", opacity: 1 - unlocked, display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end" }}>
              <Lock /> Locked
            </span>
            <span
              style={{
                gridArea: "1 / 1",
                opacity: unlocked,
                translate: `0 ${(1 - unlocked) * 8}px`,
                padding: "4px 14px",
                borderRadius: 99,
                backgroundColor: C.wash,
                color: C.accent,
                fontWeight: 600,
                fontSize: 21,
                whiteSpace: "nowrap",
              }}
            >
              Up next
            </span>
          </span>
        }
      />
      <Bar pct={0} />
    </Interactive.Div>
  );
};

const Lock: React.FC = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.faint} strokeWidth="2" strokeLinecap="round">
    <rect x="5" y="11" width="14" height="9" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

const CHIP_TOP = cardY(4) + 24;
const chips = ["Equity research", "Investment banking", "Fintech"];

// The first career path lights up as a recommendation.
const Chips: React.FC = () => {
  const frame = useCurrentFrame();
  const lit = interpolate(frame, [165, 185, 206, 232], [0, 1, 1, 0], { ...clamp, easing: ease });

  return (
    <Interactive.Div name="Career paths" style={{ position: "absolute", left: PAD, top: CHIP_TOP, display: "flex", gap: 14 }}>
      {chips.map((c, i) => (
        <div
          key={c}
          style={{
            padding: "12px 22px",
            borderRadius: 99,
            fontSize: 22,
            border: `1.5px solid ${i === 0 ? `color-mix(in oklch, ${C.olive} ${Math.round(lit * 100)}%, ${C.line})` : C.line}`,
            backgroundColor: i === 0 ? `color-mix(in oklch, ${C.wash} ${Math.round(lit * 100)}%, ${C.card})` : C.card,
            color: i === 0 && lit > 0.5 ? C.accent : C.ink,
          }}
        >
          Career path · {c}
        </div>
      ))}
    </Interactive.Div>
  );
};

// Pointer: glides in, rests on module 3, clicks module 4, points at the chip, then leaves.
const Cursor: React.FC = () => {
  const frame = useCurrentFrame();
  const keys = [0, 28, 96, 124, 160, 180, 204, 238];
  const xs = [1260, 900, 900, 820, 820, 260, 260, 1260];
  const ys = [860, cardY(2) + 70, cardY(2) + 70, cardY(3) + 66, cardY(3) + 66, CHIP_TOP + 34, CHIP_TOP + 34, 860];
  const x = interpolate(frame, keys, xs, { ...clamp, easing: inOut });
  const y = interpolate(frame, keys, ys, { ...clamp, easing: inOut });
  const press = interpolate(frame, [134, 139, 146], [1, 0.82, 1], clamp);

  return (
    <Interactive.Div name="Cursor" style={{ position: "absolute", left: x, top: y, scale: String(press), transformOrigin: "0 0" }}>
      <svg width="34" height="34" viewBox="0 0 24 24" style={{ filter: "drop-shadow(0 3px 6px rgb(0 0 0 / 0.25))" }}>
        <path d="M4 2.5l15 8.2-6.6 1.6-3.2 6.2z" fill={C.ink} stroke="white" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </Interactive.Div>
  );
};

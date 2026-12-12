import { AbsoluteFill, interpolate, Interactive, useCurrentFrame } from "remotion";
import { Avatar, C, Check, clamp, Cursor, ease, fontFamily, Label, mix, OFFSCREEN, PAD, cardShadow } from "./shared";

// 8-second loop: you join a study trio (the "power of three"), then book a slot with a mentor.

const MENTOR_TOP = 116;
const TRIO_TOP = 296;
const TRIO_H = 300;
const SLOTS_TOP = 676;
const SLOT_W = 200;
const SLOT_GAP = 14;
const slotX = (i: number) => PAD + i * (SLOT_W + SLOT_GAP);

// Trio seats (centre points, frame coordinates)
const seats = [
  { x: 520, y: TRIO_TOP + 118, initials: "RK", name: "Riya" },
  { x: 880, y: TRIO_TOP + 118, initials: "SP", name: "Sahil" },
  { x: 700, y: TRIO_TOP + 228, initials: "You", name: "You" },
];

export const MarketsMateLoop: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, fontFamily, color: C.ink }}>
      <Label top={52}>Markets Mate</Label>
      <Interactive.Div
        name="Coming soon"
        style={{
          position: "absolute",
          right: PAD,
          top: 44,
          padding: "8px 18px",
          borderRadius: 99,
          backgroundColor: C.ink,
          color: C.card,
          fontSize: 20,
          fontWeight: 600,
        }}
      >
        Coming soon
      </Interactive.Div>

      <MentorCard />
      <Trio />
      <Slots />

      <Cursor
        keys={[0, 110, 140, 176, 212, 239]}
        xs={[OFFSCREEN.x, OFFSCREEN.x, slotX(1) + 120, slotX(1) + 120, OFFSCREEN.x, OFFSCREEN.x]}
        ys={[OFFSCREEN.y, OFFSCREEN.y, SLOTS_TOP + 34, SLOTS_TOP + 34, OFFSCREEN.y, OFFSCREEN.y]}
        presses={[144]}
      />
    </AbsoluteFill>
  );
};

const MentorCard: React.FC = () => (
  <Interactive.Div
    name="Mentor"
    style={{
      position: "absolute",
      left: PAD,
      right: PAD,
      top: MENTOR_TOP,
      height: 150,
      borderRadius: 18,
      backgroundColor: C.card,
      boxShadow: cardShadow,
      padding: "0 36px",
      display: "flex",
      alignItems: "center",
      gap: 24,
    }}
  >
    <Avatar initials="AM" size={84} />
    <div>
      <div style={{ fontSize: 32, fontWeight: 500, letterSpacing: "-0.015em" }}>Aditi Menon</div>
      <div style={{ marginTop: 4, fontSize: 22, color: C.faint }}>Mentor · Equity research · 8 years</div>
    </div>
    <div style={{ marginLeft: "auto", display: "flex", gap: 10 }}>
      {["Valuation", "Career guidance"].map((t) => (
        <span key={t} style={{ padding: "8px 16px", borderRadius: 99, border: `1.5px solid ${C.line}`, fontSize: 20 }}>
          {t}
        </span>
      ))}
    </div>
  </Interactive.Div>
);

const Trio: React.FC = () => {
  const frame = useCurrentFrame();
  const join = interpolate(frame, [40, 70, 206, 226], [0, 1, 1, 0], { ...clamp, easing: ease });
  const lines = interpolate(frame, [72, 110, 196, 214], [0, 1, 1, 0], { ...clamp, easing: ease });
  const goal = interpolate(frame, [104, 124, 198, 212], [0, 1, 1, 0], { ...clamp, easing: ease });
  const [a, b, c] = seats;

  return (
    <Interactive.Div
      name="Study trio"
      style={{
        position: "absolute",
        left: PAD,
        right: PAD,
        top: TRIO_TOP,
        height: TRIO_H,
        borderRadius: 18,
        backgroundColor: C.card,
        boxShadow: cardShadow,
      }}
    >
      <div style={{ position: "absolute", left: 36, top: 30, fontSize: 20, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: C.faint }}>
        Your study trio
      </div>
      <div style={{ position: "absolute", left: 36, top: 62, fontSize: 26, fontWeight: 500 }}>Power of three</div>

      {/* Connecting lines between the three seats */}
      <svg style={{ position: "absolute", left: -PAD, top: -TRIO_TOP, width: 1280, height: 800, overflow: "visible" }}>
        <path
          d={`M${a.x} ${a.y} L${b.x} ${b.y} L${c.x} ${c.y} Z`}
          fill="none"
          stroke={C.olive}
          strokeWidth={3}
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - lines}
          opacity={0.7}
        />
      </svg>

      {seats.map((s, i) => {
        const isYou = i === 2;
        return (
          <div
            key={s.initials}
            style={{
              position: "absolute",
              left: s.x - PAD - 48,
              top: s.y - TRIO_TOP - 48,
              width: 96,
              textAlign: "center",
            }}
          >
            <div style={{ position: "relative", width: 96, height: 96 }}>
              {isYou && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    border: `2.5px dashed ${C.line}`,
                    backgroundColor: C.card,
                    display: "grid",
                    placeItems: "center",
                    fontSize: 40,
                    color: C.faint,
                    opacity: 1 - join,
                  }}
                >
                  +
                </div>
              )}
              <Avatar
                initials={s.initials}
                size={96}
                bg={isYou ? C.accent : C.wash}
                color={isYou ? C.card : C.accent}
                style={{
                  position: "absolute",
                  inset: 0,
                  border: `4px solid ${C.card}`,
                  opacity: isYou ? join : 1,
                  scale: String(isYou ? 0.7 + 0.3 * join : 1),
                }}
              />
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 36,
          bottom: 30,
          fontSize: 22,
          color: C.faint,
          opacity: goal,
          translate: `0 ${(1 - goal) * 10}px`,
        }}
      >
        Goal this week: <span style={{ color: C.ink, fontWeight: 500 }}>finish Valuation basics</span>
      </div>
    </Interactive.Div>
  );
};

const slots = ["Mon 6:00 pm", "Wed 7:30 pm", "Sat 11:00 am"];

const Slots: React.FC = () => {
  const frame = useCurrentFrame();
  const picked = interpolate(frame, [149, 160, 202, 222], [0, 1, 1, 0], { ...clamp, easing: ease });
  const booked = interpolate(frame, [164, 178, 198, 210], [0, 1, 1, 0], { ...clamp, easing: ease });

  return (
    <>
      <Interactive.Div name="Slots label" style={{ position: "absolute", left: PAD, top: SLOTS_TOP - 46, fontSize: 22, color: C.faint }}>
        Book a session with Aditi
      </Interactive.Div>
      {slots.map((t, i) => {
        const on = i === 1 ? picked : 0;
        return (
          <Interactive.Div
            key={t}
            name={`Slot ${t}`}
            style={{
              position: "absolute",
              left: slotX(i),
              top: SLOTS_TOP,
              width: SLOT_W,
              height: 64,
              borderRadius: 99,
              border: `1.5px solid ${mix(C.accent, C.line, on)}`,
              backgroundColor: mix(C.accent, C.card, on),
              color: on > 0.5 ? C.card : C.ink,
              fontSize: 22,
              fontWeight: 500,
              display: "grid",
              placeItems: "center",
            }}
          >
            {t}
          </Interactive.Div>
        );
      })}
      <Interactive.Div
        name="Booked"
        style={{
          position: "absolute",
          left: slotX(3) + 10,
          top: SLOTS_TOP + 14,
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontSize: 24,
          fontWeight: 600,
          color: C.accent,
          opacity: booked,
          translate: `${(1 - booked) * -12}px 0`,
        }}
      >
        <Check progress={booked} size={26} /> Session booked
      </Interactive.Div>
    </>
  );
};

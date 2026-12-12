import { AbsoluteFill, interpolate, Interactive, useCurrentFrame } from "remotion";
import { Avatar, C, Check, clamp, Cursor, ease, fontFamily, Label, mix, OFFSCREEN, PAD, cardShadow } from "./shared";

// 8-second loop: you save a seat for a live session, the count ticks up and a
// calendar reminder slides in. Then it all resets.

const CARD_TOP = 110;
const CARD_H = 410;
const CONTENT_X = PAD + 44 + 132 + 44;
const BUTTON = { x: CONTENT_X, y: CARD_TOP + CARD_H - 44 - 68, w: 250, h: 68 };

export const WebinarsLoop: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, fontFamily, color: C.ink }}>
      <Label top={52}>Webinars · Live on Google Meet</Label>
      <EventCard />
      <Toast />
      <Cursor
        keys={[0, 24, 56, 92, 124, 239]}
        xs={[OFFSCREEN.x, OFFSCREEN.x, BUTTON.x + 150, BUTTON.x + 150, OFFSCREEN.x, OFFSCREEN.x]}
        ys={[OFFSCREEN.y, OFFSCREEN.y, BUTTON.y + 38, BUTTON.y + 38, OFFSCREEN.y, OFFSCREEN.y]}
        presses={[60]}
      />
    </AbsoluteFill>
  );
};

const EventCard: React.FC = () => {
  const frame = useCurrentFrame();
  const saved = interpolate(frame, [66, 80, 206, 224], [0, 1, 1, 0], { ...clamp, easing: ease });
  const tick = interpolate(frame, [74, 84, 206, 216], [0, 1, 1, 0], { ...clamp, easing: ease });
  const press = interpolate(frame, [60, 65, 72], [1, 0.96, 1], clamp);
  // Four pulses per 240-frame loop, so the dot is in the same state at both ends
  const live = 0.45 + 0.55 * ((Math.cos((frame / 60) * 2 * Math.PI) + 1) / 2);

  return (
    <Interactive.Div
      name="Event"
      style={{
        position: "absolute",
        left: PAD,
        right: PAD,
        top: CARD_TOP,
        height: CARD_H,
        borderRadius: 20,
        backgroundColor: C.card,
        boxShadow: cardShadow,
        padding: 44,
        display: "flex",
        gap: 44,
      }}
    >
      <div style={{ width: 132, height: 156, borderRadius: 16, backgroundColor: C.accent, color: C.card, textAlign: "center", paddingTop: 16, flexShrink: 0 }}>
        <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: "0.08em" }}>SAT</div>
        <div style={{ fontSize: 64, fontWeight: 500, lineHeight: 1.05 }}>20</div>
        <div style={{ fontSize: 22 }}>Dec</div>
      </div>

      <div style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 21, fontWeight: 600, color: C.accent }}>
          <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: C.accent, opacity: live }} />
          Live session
        </div>
        <div style={{ marginTop: 8, fontSize: 42, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.15 }}>
          AI in finance: what changes for analysts
        </div>
        <div style={{ marginTop: 10, fontSize: 23, color: C.faint }}>7:00 pm IST · 60 min + open Q&amp;A</div>

        <div style={{ marginTop: 28, display: "flex", gap: 36 }}>
          {[
            ["MS", "Meera Shah", "Portfolio manager"],
            ["DP", "Dev Patel", "AI researcher"],
          ].map(([i, n, r]) => (
            <div key={n} style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <Avatar initials={i} size={56} />
              <div>
                <div style={{ fontSize: 22, fontWeight: 500 }}>{n}</div>
                <div style={{ fontSize: 19, color: C.faint }}>{r}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Button and live count, positioned on the card's bottom row */}
      <div
        style={{
          position: "absolute",
          left: BUTTON.x - PAD,
          top: BUTTON.y - CARD_TOP,
          width: BUTTON.w,
          height: BUTTON.h,
          borderRadius: 99,
          backgroundColor: mix(C.accent, C.ink, saved),
          color: C.card,
          fontSize: 24,
          fontWeight: 600,
          display: "grid",
          placeItems: "center",
          scale: String(press),
        }}
      >
        <span style={{ gridArea: "1 / 1", opacity: 1 - saved }}>Save my seat</span>
        <span style={{ gridArea: "1 / 1", opacity: saved, display: "flex", alignItems: "center", gap: 8 }}>
          <Check color={C.card} progress={saved} size={24} /> Seat saved
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          left: BUTTON.x - PAD + BUTTON.w + 28,
          top: BUTTON.y - CARD_TOP + 20,
          fontSize: 22,
          color: C.faint,
          display: "flex",
          gap: 6,
        }}
      >
        <span style={{ display: "inline-grid", overflow: "hidden", height: 28, color: C.ink, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
          <span style={{ gridArea: "1 / 1", translate: `0 ${-tick * 28}px`, opacity: 1 - tick }}>248</span>
          <span style={{ gridArea: "1 / 1", translate: `0 ${(1 - tick) * 28}px`, opacity: tick }}>249</span>
        </span>
        registered
      </div>
    </Interactive.Div>
  );
};

const Toast: React.FC = () => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [100, 122, 186, 204], [0, 1, 1, 0], { ...clamp, easing: ease });

  return (
    <Interactive.Div
      name="Calendar toast"
      style={{
        position: "absolute",
        left: PAD,
        top: CARD_TOP + CARD_H + 36,
        width: 640,
        padding: "22px 28px",
        borderRadius: 18,
        backgroundColor: C.ink,
        color: C.card,
        display: "flex",
        alignItems: "center",
        gap: 20,
        opacity: t,
        translate: `0 ${(1 - t) * 24}px`,
      }}
    >
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={C.wash} strokeWidth="1.8" strokeLinecap="round">
        <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
        <path d="M3.5 10h17M8 3v4M16 3v4" />
      </svg>
      <div>
        <div style={{ fontSize: 24, fontWeight: 600 }}>Added to your calendar</div>
        <div style={{ marginTop: 2, fontSize: 20, opacity: 0.75 }}>Sat 20 Dec, 7:00 pm · Email reminder on the day</div>
      </div>
    </Interactive.Div>
  );
};

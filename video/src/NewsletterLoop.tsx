import { AbsoluteFill, interpolate, Interactive, useCurrentFrame } from "remotion";
import { C, Check, clamp, Cursor, ease, fontFamily, inOut, Label, OFFSCREEN, PAD, cardShadow } from "./shared";

// 8-second loop: a new issue lands on top of the stack, gets opened, then everything settles back.

const FRONT_TOP = 190;
const COLLAPSED = 200;
const EXPANDED = 510;

const issues = [
  { n: 40, date: "24 Nov 2026", headline: "Gold, again", base: 2 },
  { n: 41, date: "1 Dec 2026", headline: "What a falling rupee means for you", base: 1 },
  { n: 42, date: "8 Dec 2026", headline: "Why the RBI held rates this week", base: 0 },
  { n: 43, date: "15 Dec 2026", headline: "Budget week: what to watch", base: -1 },
];

const sections = ["What happened", "Why it happened", "Why it matters"];

export const NewsletterLoop: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, fontFamily, color: C.ink }}>
      <Label>The MarketsVerse newsletter · Every Monday</Label>
      {issues.map((issue) => (
        <IssueCard key={issue.n} {...issue} />
      ))}
      <Cursor
        keys={[0, 70, 100, 176, 210, 239]}
        xs={[OFFSCREEN.x, OFFSCREEN.x, 980, 980, OFFSCREEN.x, OFFSCREEN.x]}
        ys={[OFFSCREEN.y, OFFSCREEN.y, FRONT_TOP + 90, FRONT_TOP + 90, OFFSCREEN.y, OFFSCREEN.y]}
        presses={[104]}
      />
    </AbsoluteFill>
  );
};

const IssueCard: React.FC<{ n: number; date: string; headline: string; base: number }> = ({ n, date, headline, base }) => {
  const frame = useCurrentFrame();
  // The whole stack shifts back one place when the new issue arrives, and forward again at the end.
  const shift = interpolate(frame, [30, 66, 206, 238], [0, 1, 1, 0], { ...clamp, easing: inOut });
  const depth = base + shift;
  const isNew = n === 43;

  const y = depth < 0 ? -depth * 70 : -24 * depth;
  const scale = depth < 0 ? 1 : 1 - 0.05 * depth;
  const opacity = depth < 0 ? 1 + depth : interpolate(depth, [0, 2, 3], [1, 0.55, 0], clamp);
  const contentOpacity = interpolate(depth, [0, 0.6], [1, 0], clamp);

  const open = isNew ? interpolate(frame, [112, 150, 184, 204], [0, 1, 1, 0], { ...clamp, easing: ease }) : 0;
  const badge = isNew ? interpolate(frame, [62, 78, 200, 210], [0, 1, 1, 0], clamp) : 0;

  return (
    <Interactive.Div
      name={`Issue ${n}`}
      style={{
        position: "absolute",
        left: PAD,
        right: PAD,
        top: FRONT_TOP,
        height: COLLAPSED + (EXPANDED - COLLAPSED) * open,
        translate: `0 ${y}px`,
        scale: String(scale),
        transformOrigin: "top center",
        opacity,
        zIndex: Math.round(10 - depth * 2),
        borderRadius: 18,
        backgroundColor: C.card,
        border: `1.5px solid ${C.line}`,
        boxShadow: cardShadow,
        padding: "34px 40px",
        overflow: "hidden",
      }}
    >
      <div style={{ opacity: contentOpacity }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 22, color: C.faint }}>
          Issue {n} · {date}
          {isNew && (
            <span
              style={{
                opacity: badge,
                padding: "3px 12px",
                borderRadius: 99,
                backgroundColor: C.wash,
                color: C.accent,
                fontWeight: 600,
                fontSize: 19,
              }}
            >
              New
            </span>
          )}
        </div>
        <div style={{ marginTop: 10, fontSize: 38, fontWeight: 500, letterSpacing: "-0.02em" }}>{headline}</div>
        <div style={{ marginTop: 10, fontSize: 24, color: C.faint }}>A five-minute read on what moved, and why it matters.</div>

        {isNew && (
          <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 26 }}>
            {sections.map((title, i) => (
              <Section key={title} title={title} start={124 + i * 12} />
            ))}
          </div>
        )}
      </div>
    </Interactive.Div>
  );
};

const Section: React.FC<{ title: string; start: number }> = ({ title, start }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [start, start + 18, 184, 196], [0, 1, 1, 0], { ...clamp, easing: ease });

  return (
    <div style={{ opacity: t, translate: `0 ${(1 - t) * 12}px`, display: "flex", gap: 20, alignItems: "flex-start" }}>
      <div style={{ marginTop: 3 }}>
        <Check progress={t} />
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 24, fontWeight: 600, color: C.accent }}>{title}</div>
        <div style={{ marginTop: 10, height: 10, width: "88%", borderRadius: 99, backgroundColor: C.line }} />
        <div style={{ marginTop: 8, height: 10, width: "62%", borderRadius: 99, backgroundColor: C.line }} />
      </div>
    </div>
  );
};

import { AbsoluteFill, interpolate, Interactive, useCurrentFrame } from "remotion";
import { Avatar, C, clamp, ease, fontFamily, Label, PAD } from "./shared";

// 8-second loop: a question gets asked, a mentor answers, a classmate joins in and
// the answer collects "helpful" reactions. Everything clears at the end so the loop restarts empty.

export const CommunityLoop: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, fontFamily, color: C.ink }}>
      <Label top={52}>Community · #markets-101</Label>
      <Interactive.Div
        name="Challenge"
        style={{
          position: "absolute",
          left: PAD,
          top: 96,
          padding: "10px 20px",
          borderRadius: 99,
          backgroundColor: C.wash,
          color: C.accent,
          fontSize: 22,
          fontWeight: 600,
        }}
      >
        This week’s challenge · Value a listed bank
      </Interactive.Div>

      <div style={{ position: "absolute", left: PAD, right: PAD, top: 176, display: "flex", flexDirection: "column", gap: 22 }}>
        <Message
          name="Message question"
          from="Rhea · B.Com, 2nd year"
          initials="RS"
          appear={16}
          text="Why did the market fall today when the results looked good?"
        />
        <Answer />
        <Message
          name="Message reply"
          from="Arjun · Economics, final year"
          initials="AK"
          appear={128}
          text="Same thing happened with IT stocks last quarter. Expectations were just too high."
        />
      </div>
    </AbsoluteFill>
  );
};

/** Visibility for a message that appears at `start` and clears with the rest at the end. */
const useAppear = (start: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [start, start + 16, 206, 226], [0, 1, 1, 0], { ...clamp, easing: ease });
};

const Message: React.FC<{ name: string; from: string; initials: string; text: string; appear: number }> = ({ name, from, initials, text, appear }) => {
  const t = useAppear(appear);
  return (
    <Interactive.Div name={name} style={{ display: "flex", gap: 16, alignItems: "flex-end", opacity: t, translate: `0 ${(1 - t) * 16}px` }}>
      <Avatar initials={initials} size={52} />
      <div style={{ maxWidth: 840, padding: "16px 24px", borderRadius: "24px 24px 24px 6px", backgroundColor: C.card, boxShadow: `0 1px 0 ${C.line}` }}>
        <div style={{ fontSize: 19, fontWeight: 600, color: C.faint }}>{from}</div>
        <div style={{ marginTop: 4, fontSize: 26, lineHeight: 1.4 }}>{text}</div>
      </div>
    </Interactive.Div>
  );
};

const Answer: React.FC = () => {
  const frame = useCurrentFrame();
  const typing = interpolate(frame, [40, 50, 74, 82], [0, 1, 1, 0], clamp);
  const t = useAppear(80);
  const helpful = Math.round(interpolate(frame, [150, 190], [12, 24], { ...clamp, easing: ease }));
  const reactions = useAppear(140);

  return (
    <Interactive.Div name="Answer" style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
      {/* Typing dots sit where the answer will land */}
      <div
        style={{
          position: "absolute",
          right: 0,
          top: 0,
          display: "flex",
          gap: 8,
          padding: "20px 24px",
          borderRadius: 24,
          backgroundColor: C.card,
          opacity: typing,
        }}
      >
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              backgroundColor: C.faint,
              opacity: 0.35 + 0.65 * ((Math.sin(frame * 0.35 - i * 0.9) + 1) / 2),
            }}
          />
        ))}
      </div>

      <div style={{ display: "flex", gap: 16, alignItems: "flex-end", opacity: t, translate: `0 ${(1 - t) * 16}px` }}>
        <div style={{ maxWidth: 780, padding: "16px 24px", borderRadius: "24px 24px 6px 24px", backgroundColor: C.accent, color: C.card }}>
          <div style={{ fontSize: 19, fontWeight: 600, opacity: 0.8 }}>Kabir · Community mentor</div>
          <div style={{ marginTop: 4, fontSize: 26, lineHeight: 1.4 }}>
            Prices move on expectations, not just results. If profits rose but missed what analysts expected, the stock can still fall.
          </div>
        </div>
        <Avatar initials="KS" size={52} bg={C.accent} color={C.card} />
      </div>

      <div
        style={{
          marginTop: 10,
          marginRight: 68,
          padding: "6px 16px",
          borderRadius: 99,
          border: `1.5px solid ${C.line}`,
          backgroundColor: C.card,
          fontSize: 20,
          color: C.accent,
          fontWeight: 600,
          opacity: reactions,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        Helpful · {helpful}
      </div>
    </Interactive.Div>
  );
};

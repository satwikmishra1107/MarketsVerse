import { AbsoluteFill, interpolate, Interactive, useCurrentFrame } from "remotion";
import { Avatar, C, Check, clamp, Cursor, ease, fontFamily, mix, OFFSCREEN, PAD } from "./shared";

// 8-second loop: two of this week's tasks get ticked off, week 3 completes and week 4 unlocks.

const WEEKS_TOP = 250;
const WEEK_GAP = 14;
const WEEK_W = (1280 - PAD * 2 - WEEK_GAP * 5) / 6;
const TASKS_TOP = 440;
const TASK_H = 84;
const TASK_GAP = 14;
const taskY = (i: number) => TASKS_TOP + i * (TASK_H + TASK_GAP);
const boxCenter = (i: number) => ({ x: PAD + 30 + 18, y: taskY(i) + TASK_H / 2 });

const tasks = [
  { title: "Lesson · The three-statement model", tag: "Video", doneAt: null },
  { title: "Case study · Value an FMCG company", tag: "Case study", doneAt: 120 },
  { title: "Project · Build a DCF with an AI assistant", tag: "Project", doneAt: 160 },
];

export const CoursesLoop: React.FC = () => {
  const b = boxCenter(1);
  const c = boxCenter(2);
  return (
    <AbsoluteFill style={{ backgroundColor: C.paper, fontFamily, color: C.ink }}>
      <Header />
      <Weeks />
      {tasks.map((t, i) => (
        <Task key={t.title} index={i} {...t} />
      ))}
      <Cursor
        keys={[0, 88, 114, 134, 154, 180, 214, 239]}
        xs={[OFFSCREEN.x, OFFSCREEN.x, b.x, b.x, c.x, c.x, OFFSCREEN.x, OFFSCREEN.x]}
        ys={[OFFSCREEN.y, OFFSCREEN.y, b.y, b.y, c.y, c.y, OFFSCREEN.y, OFFSCREEN.y]}
        presses={[115, 155]}
      />
    </AbsoluteFill>
  );
};

const Header: React.FC = () => (
  <Interactive.Div name="Course header" style={{ position: "absolute", left: PAD, right: PAD, top: 52 }}>
    <span style={{ display: "inline-block", padding: "7px 16px", borderRadius: 99, backgroundColor: C.wash, color: C.accent, fontSize: 20, fontWeight: 600 }}>
      Taught by industry professionals
    </span>
    <div style={{ marginTop: 14, fontSize: 46, fontWeight: 500, letterSpacing: "-0.025em" }}>Financial modelling with AI</div>
    <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 12, fontSize: 22, color: C.faint }}>
      <Avatar initials="NR" size={40} />
      Nikhil Rao, VP Corporate Finance · 6 weeks · case studies · projects
    </div>
  </Interactive.Div>
);

const Weeks: React.FC = () => {
  const frame = useCurrentFrame();
  // Week 3 goes 33% → 66% → 100% as tasks are ticked, then everything resets.
  const pct = interpolate(frame, [122, 136, 162, 176, 206, 230], [33, 66, 66, 100, 100, 33], { ...clamp, easing: ease });
  const done3 = interpolate(frame, [176, 186, 206, 220], [0, 1, 1, 0], clamp);
  const open4 = interpolate(frame, [182, 196, 206, 220], [0, 1, 1, 0], { ...clamp, easing: ease });

  return (
    <>
      {Array.from({ length: 6 }, (_, w) => {
        const isDone = w < 2;
        const is3 = w === 2;
        const is4 = w === 3;
        const filled = isDone ? 1 : is3 ? done3 : 0;
        const outline = is3 ? 1 - done3 : is4 ? open4 : 0;

        return (
          <Interactive.Div
            key={w}
            name={`Week ${w + 1}`}
            style={{
              position: "absolute",
              left: PAD + w * (WEEK_W + WEEK_GAP),
              top: WEEKS_TOP,
              width: WEEK_W,
              height: 112,
              borderRadius: 16,
              backgroundColor: mix(C.accent, C.card, filled),
              boxShadow: `inset 0 0 0 ${2.5 * outline}px ${C.olive}`,
              color: filled > 0.5 ? C.card : C.ink,
              padding: "18px 20px",
              opacity: w > 3 ? 0.55 : is4 ? 0.55 + 0.45 * open4 : 1,
            }}
          >
            <div style={{ fontSize: 20, opacity: 0.75 }}>Week {w + 1}</div>
            <div style={{ marginTop: 4, fontSize: 22, fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}>
              {isDone || (is3 && done3 > 0.5) ? (
                <>
                  Done <Check color={C.card} size={20} />
                </>
              ) : is3 ? (
                <span style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(pct)}%</span>
              ) : is4 && open4 > 0.5 ? (
                <span style={{ color: C.olive }}>Up next</span>
              ) : (
                <span style={{ color: C.faint, fontWeight: 400 }}>Locked</span>
              )}
            </div>
            {is3 && done3 < 0.5 && (
              <div style={{ marginTop: 10, height: 6, borderRadius: 99, backgroundColor: C.line, overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, backgroundColor: C.olive }} />
              </div>
            )}
          </Interactive.Div>
        );
      })}
      <Interactive.Div name="This week label" style={{ position: "absolute", left: PAD, top: TASKS_TOP - 44, fontSize: 22, color: C.faint }}>
        This week · Valuation
      </Interactive.Div>
    </>
  );
};

const Task: React.FC<{ index: number; title: string; tag: string; doneAt: number | null }> = ({ index, title, tag, doneAt }) => {
  const frame = useCurrentFrame();
  const done = doneAt === null ? 1 : interpolate(frame, [doneAt, doneAt + 12, 206, 222], [0, 1, 1, 0], { ...clamp, easing: ease });

  return (
    <Interactive.Div
      name={`Task ${index + 1}`}
      style={{
        position: "absolute",
        left: PAD,
        right: PAD,
        top: taskY(index),
        height: TASK_H,
        borderRadius: 16,
        backgroundColor: C.card,
        boxShadow: `0 1px 0 ${C.line}`,
        padding: "0 30px",
        display: "flex",
        alignItems: "center",
        gap: 22,
      }}
    >
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          border: `2px solid ${mix(C.accent, C.line, done)}`,
          backgroundColor: mix(C.accent, C.card, done),
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
      >
        <Check color={C.card} size={24} progress={done} />
      </div>
      <span style={{ fontSize: 26, color: done > 0.5 ? C.faint : C.ink }}>{title}</span>
      <span style={{ marginLeft: "auto", padding: "5px 14px", borderRadius: 99, border: `1.5px solid ${C.line}`, fontSize: 19, color: C.faint }}>{tag}</span>
    </Interactive.Div>
  );
};

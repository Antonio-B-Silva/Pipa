import { AbsoluteFill, Easing, Img, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { Flight } from "./Flight";
import video from "./guide/video.jpg";
import { type Moment, type OnTv, SHOT, STEPS, type Step } from "./steps";

const INK = "#232427", SAND = "#E6DED0", PAPAYA = "#FF5A1A", PAPER = "#FBF8F2";
const DISPLAY = "Space Grotesk", BODY = "IBM Plex Sans";
const INTRO = 4.5;
const FADE = 0.3;
/** Before the next screen: when the cursor leaves and when it presses. */
const MOVE = 1.7, PRESS = 0.45;
const ZOOM = 0.9;

const lasts = (s: Step) => s.moments.reduce((all, m) => all + m.seconds, 0);
export const GUIDE_SECONDS = INTRO + STEPS.reduce((all, s) => all + lasts(s), 0);

const during = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const clear = (t: number) => interpolate(t, [0, FADE], [0, 1], during);

/** The first run from start to end: the app on the left, the TV on the right and one
    numbered caption per step, with time to read it before anything moves. */
export function Guide() {
  const { fps } = useVideoConfig();
  let at = INTRO;
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER, color: INK, fontFamily: BODY }}>
      <Sequence durationInFrames={INTRO * fps}><Intro /></Sequence>
      {STEPS.map((step, i) => {
        const from = at;
        at += lasts(step);
        return <Sequence key={step.text} from={Math.round(from * fps)} durationInFrames={Math.round(lasts(step) * fps)}><Screen step={step} number={i + 1} /></Sequence>;
      })}
    </AbsoluteFill>
  );
}

function Intro() {
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 12 }}>
      <Flight width={640} height={400} />
      <h1 style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 500, fontSize: 48, letterSpacing: "-0.02em" }}>Primeiro acesso ao Pipa</h1>
      <p style={{ margin: 0, fontSize: 26, color: "#5F5B54" }}>Como vincular a sua TV, passo a passo</p>
    </AbsoluteFill>
  );
}

function Screen({ step, number }: { step: Step; number: number }) {
  const { fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  let start = 0;
  const now = step.moments.map((m) => { const from = start; start += m.seconds; return { ...m, from }; }).filter((m) => t >= m.from).slice(-2);
  const m = now[now.length - 1];
  const before = now.length > 1 ? now[0] : STEPS[number - 2]?.moments.at(-1);
  const shown = clear(t - m.from);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 24, top: 24, width: SHOT.width * ZOOM, height: SHOT.height * ZOOM, borderRadius: 14, overflow: "hidden", border: `2px solid ${INK}`, boxShadow: "0 12px 32px rgba(35,36,39,.16)" }}>
        {before && <Img src={before.shot} style={{ position: "absolute", width: "100%" }} />}
        <Img src={m.shot} style={{ position: "absolute", width: "100%", opacity: before ? shown : 1 }} />
        <Cursor moment={m} t={t - m.from} from={before?.at ?? [480, 690]} />
      </div>
      <Tv on={m.tv} before={before?.tv ?? m.tv} t={t - m.from} />
      <Caption number={number} text={step.text} t={t} />
    </AbsoluteFill>
  );
}

function Cursor({ moment: { at, seconds }, t, from }: { moment: Moment; t: number; from: [number, number] }) {
  const to = at ?? from;
  const way = interpolate(t, [seconds - MOVE, seconds - PRESS - 0.25], [0, 1], { ...during, easing: Easing.inOut(Easing.cubic) });
  const x = (from[0] + (to[0] - from[0]) * way) * ZOOM, y = (from[1] + (to[1] - from[1]) * way) * ZOOM;
  const press = at ? interpolate(t, [seconds - PRESS, seconds], [0, 1], during) : 0;
  return (
    <>
      {press > 0 && <div style={{ position: "absolute", left: x - 30, top: y - 30, width: 60, height: 60, borderRadius: 30, border: `4px solid ${INK}`, opacity: 1 - press, scale: String(0.3 + press * 0.7) }} />}
      <svg viewBox="0 0 24 24" width={34} height={34} style={{ position: "absolute", left: x - 6, top: y - 4, scale: press > 0 && press < 0.5 ? "0.88" : "1" }}>
        <path d="M4 2.5v17l4.6-4.3 2.9 6.6 3-1.3-2.9-6.5h6.3Z" fill={INK} stroke="#fff" strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </>
  );
}

function Caption({ number, text, t }: { number: number; text: string; t: number }) {
  const shown = interpolate(t, [0, 0.45], [0, 1], { ...during, easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 24, right: 24, bottom: 24, height: 80, display: "flex", alignItems: "center", gap: 20, padding: "0 24px", borderRadius: 14, backgroundColor: INK, color: PAPER }}>
      <span style={{ display: "grid", placeItems: "center", width: 48, height: 48, flexShrink: 0, borderRadius: 12, backgroundColor: PAPAYA, color: INK, fontFamily: DISPLAY, fontWeight: 600, fontSize: 28 }}>{number}</span>
      <span style={{ flex: 1, fontSize: 28, opacity: shown, translate: `0 ${(1 - shown) * 10}px` }}>{text}</span>
      <span style={{ fontSize: 20, color: SAND }}>{number} de {STEPS.length}</span>
    </div>
  );
}

function Tv({ on, before, t }: { on: OnTv; before: OnTv; t: number }) {
  return (
    <div style={{ position: "absolute", left: 912, top: 210, width: 344 }}>
      <p style={{ margin: "0 0 12px", textAlign: "center", fontFamily: DISPLAY, fontWeight: 500, fontSize: 24 }}>Na TV</p>
      <div style={{ position: "relative", height: 204, border: `8px solid ${INK}`, borderRadius: 12, overflow: "hidden", backgroundColor: INK }}>
        <Picture on={before} t={99} />
        <div style={{ position: "absolute", inset: 0, opacity: on === before ? 1 : clear(t) }}><Picture on={on} t={t} /></div>
      </div>
      <div style={{ width: 120, height: 10, margin: "0 auto", backgroundColor: INK, borderRadius: "0 0 8px 8px" }} />
    </div>
  );
}

function Picture({ on, t }: { on: OnTv; t: number }) {
  const full = { position: "absolute", inset: 0 } as const;
  if (on === "video") return <Img src={video} style={{ ...full, width: "100%", height: "100%", objectFit: "cover" }} />;
  if (on === "youtube") return (
    <div style={{ ...full, backgroundColor: "#0F0F0F", color: "#fff", padding: 16 }}>
      <p style={{ margin: "0 0 12px", fontSize: 18, fontWeight: 600 }}>YouTube</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>{Array.from({ length: 6 }, (_, i) => <div key={i} style={{ height: 54, borderRadius: 6, backgroundColor: i ? "#303136" : PAPAYA }} />)}</div>
    </div>
  );
  return (
    <div style={{ ...full, background: "linear-gradient(160deg, #35506B, #1B2A3A)" }}>
      <div style={{ position: "absolute", left: 16, right: 16, bottom: 16, display: "flex", gap: 10 }}>{Array.from({ length: 5 }, (_, i) => <div key={i} style={{ flex: 1, height: 34, borderRadius: 6, backgroundColor: "rgba(255,255,255,.22)" }} />)}</div>
      {on === "ask" && <Ask t={t} />}
    </div>
  );
}

/** What the TV asks: the remote goes to "Permitir" and presses it. */
function Ask({ t }: { t: number }) {
  const allow = t > 3.4, pressed = t > 4.8;
  if (t > 5.4) return null;
  const button = (on: boolean) => ({ flex: 1, padding: "8px 0", textAlign: "center", borderRadius: 6, fontSize: 17, fontWeight: 600, backgroundColor: on ? "#fff" : "rgba(255,255,255,.16)", color: on ? INK : "#fff", scale: on && pressed ? "0.94" : "1" }) as const;
  return (
    <div style={{ position: "absolute", left: 20, right: 20, top: 26, padding: 16, borderRadius: 10, backgroundColor: INK, color: "#fff", opacity: clear(t - 0.4) }}>
      <p style={{ margin: "0 0 14px", fontSize: 18, lineHeight: 1.35 }}>Permitir que <b>Pipa</b> se conecte a esta TV?</p>
      <div style={{ display: "flex", gap: 10 }}><span style={button(allow)}>Permitir</span><span style={button(!allow)}>Negar</span></div>
    </div>
  );
}

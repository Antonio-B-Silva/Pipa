import type { ReactNode } from "react";
import { INK, Kite, PAPAYA, SAND } from "./Kite";

/** The six videos on the screen, by column and row. */
const VIDEOS = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 38 + (i % 3) * 52, y: 46 + Math.floor(i / 3) * 42 }));
const BLOCKED = 2;
const ALLOWED = [1, 3];

/** What each filter does to the TV, with Rabiola beside it. The text next to the drawing
    says the same, so screen readers skip it. */
export function ModeScene({ mode, dark, className }: { mode: "record" | "filter" | "strict" | "stop"; dark: boolean; className?: string }) {
  const line = dark ? SAND : INK;
  const tile = dark ? "#55565D" : SAND;
  const screen = dark ? "#303136" : "#FBF8F2";
  const thread = { fill: "none", stroke: line, strokeWidth: 2.5, strokeLinecap: "round" } as const;

  const video = (i: number) => {
    const { x, y } = VIDEOS[i];
    if (mode === "strict" && !ALLOWED.includes(i)) return <rect key={i} x={x + 1} y={y + 1} width="42" height="32" rx="5" fill="none" stroke={tile} strokeWidth="2.5" strokeDasharray="5 5" />;
    const blocked = mode === "filter" && i === BLOCKED;
    return (
      <g key={i} transform={`translate(${x} ${y})`}>
        <rect width="44" height="34" rx="5" fill={blocked ? PAPAYA : tile} />
        {blocked ? <path d="M22 8a9 9 0 1 0 .01 0M15.7 10.7l12.6 12.6" fill="none" stroke={INK} strokeWidth="3.5" /> : <path d="M18 10.5v13l11-6.5Z" fill={line} stroke={line} strokeWidth="2" strokeLinejoin="round" />}
        {mode === "strict" && <><circle cx="42" cy="3" r="9.5" fill={PAPAYA} /><path d="m37.5 3 3.2 3.2 5.8-6" fill="none" stroke={INK} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></>}
      </g>
    );
  };

  const beside: Record<typeof mode, ReactNode> = {
    record: (
      <>
        <At x={260} y={62} turn={-6} size={0.42}><Kite dark={dark} /></At>
        <rect x="224" y="118" width="72" height="46" rx="6" fill={screen} stroke={line} strokeWidth="4" />
        <path d="M246 131h38M246 141h30M246 151h34" {...thread} stroke={tile} strokeWidth="4" />
        <path d="M236 131h.1M236 141h.1M236 151h.1" {...thread} stroke={PAPAYA} strokeWidth="6" />
      </>
    ),
    filter: <><path d="M255 129Q236 156 186 74" {...thread} /><At x={258} y={76} turn={8} size={0.5}><Kite dark={dark} /></At></>,
    strict: <><path d="M255 129Q250 172 204 158" {...thread} /><At x={258} y={76} turn={8} size={0.5}><Kite dark={dark} /></At></>,
    stop: (
      <>
        <path d="M262 142Q248 170 204 158" {...thread} />
        <At x={252} y={92} turn={-14} size={0.5}><Kite dark={dark} asleep /></At>
        <path d="M276 40h12l-12 13h12M293 18h9l-9 10h9" {...thread} strokeWidth="3.5" strokeLinejoin="round" />
      </>
    ),
  };

  return (
    <svg viewBox="0 0 320 180" className={className} aria-hidden="true">
      <path d="M112 142v14M78 158h68" {...thread} strokeWidth="6" />
      <rect x="25" y="33" width="174" height="106" rx="10" fill={mode === "stop" ? INK : screen} stroke={line} strokeWidth="6" />
      {mode === "stop" ? <path d="M101 68v36M123 68v36" stroke={PAPAYA} strokeWidth="13" strokeLinecap="round" /> : VIDEOS.map((_, i) => video(i))}
      {beside[mode]}
    </svg>
  );
}

const At = ({ x, y, turn, size, children }: { x: number; y: number; turn: number; size: number; children: ReactNode }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>{children}</g>;

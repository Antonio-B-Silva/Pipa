import { cancelFrame, frame, type FrameData } from "motion";
import { type ReactNode, type Ref, useLayoutEffect, useRef } from "react";
import { ARRIVAL, flight } from "./flight";
import { around, INK, Kite, PAPAYA, SAND } from "./Kite";

export type Motion = "full" | "reduced" | "none";

/** Rabiola receiving whoever opens Pipa for the first time. With less motion she is
    already there, still. */
export function Welcome({ dark, motion, className }: { dark: boolean; motion: Motion; className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const draw = flight(root.current!);
    const still = motion !== "full";
    draw(still ? ARRIVAL : 0);
    if (still) return;
    let start: number | undefined;
    const step = ({ timestamp }: FrameData) => draw((timestamp - (start ??= timestamp)) / 1000);
    frame.render(step, true);
    return () => cancelFrame(step);
  }, [motion]);
  return <Scene ref={root} dark={dark} className={className} />;
}

/** The drawing alone. `flight` places and moves every `data-part`. */
export function Scene({ dark, className, ref }: { dark: boolean; className?: string; ref?: Ref<SVGSVGElement> }) {
  const cloud = dark ? "#303136" : "#EFE9DD";
  return (
    <svg ref={ref} viewBox="0 0 640 400" className={className} role="img" aria-label="Rabiola, a pipa do Pipa, chega voando e diz oi">
      <Cloud fill={cloud}><path d="M58 116a26 26 0 0 1 48-14 20 20 0 0 1 30 14 16 16 0 0 1-2 32H62a16 16 0 0 1-4-32Z" /></Cloud>
      <Cloud fill={cloud}><path d="M508 266a30 30 0 0 1 56-14 22 22 0 0 1 32 16 17 17 0 0 1-3 34h-82a18 18 0 0 1-3-36Z" /></Cloud>
      <g fill="none" stroke={dark ? "#47484E" : "#D8CFBF"} strokeWidth="5" strokeLinecap="round" strokeDasharray="200">
        <path data-part="gust" d="M432 318q50-26 92-4t88-12" />
        <path data-part="gust" d="M52 236q40-20 76-2t70-10" />
      </g>
      <path data-part="line" fill="none" stroke={dark ? SAND : INK} strokeWidth="3" strokeLinecap="round" />
      <g data-part="kite"><Kite dark={dark} /></g>
      <g data-part="hello" style={around("0% 100%")}>
        <path d="M436 56h96a24 24 0 0 1 24 24v20a24 24 0 0 1-24 24h-74l-30 24 6-28a24 24 0 0 1-22-20V80a24 24 0 0 1 24-24Z" fill={PAPAYA} />
        <text x="484" y="101" textAnchor="middle" fontSize="32" fontWeight="600" fill={INK} style={{ fontFamily: "var(--as-font-display, sans-serif)" }}>Oi!</text>
      </g>
    </svg>
  );
}

const Cloud = ({ fill, children }: { fill: string; children: ReactNode }) => <g data-part="cloud" fill={fill}>{children}</g>;

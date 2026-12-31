import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { type ReactNode, type Ref, useRef } from "react";
import { welcome } from "./flight";

gsap.registerPlugin(useGSAP);

export type Motion = "full" | "reduced" | "none";

/** Rabiola receiving whoever opens Pipa for the first time. With less motion she is
    already there, still. */
export function Welcome({ dark, motion, className }: { dark: boolean; motion: Motion; className?: string }) {
  const root = useRef<SVGSVGElement>(null);
  useGSAP(() => {
    const flight = welcome(root.current!);
    if (motion === "full") flight.play();
    else flight.seek("idle", false);
  }, { scope: root, dependencies: [motion], revertOnUpdate: true });
  return <Scene ref={root} dark={dark} className={className} />;
}

/** The drawing alone. The timeline places and moves every `data-part`. */
export function Scene({ dark, className, ref }: { dark: boolean; className?: string; ref?: Ref<SVGSVGElement> }) {
  const ink = "#232427", sand = "#E6DED0", papaya = "#FF5A1A";
  const cloud = dark ? "#303136" : "#EFE9DD";
  return (
    <svg ref={ref} viewBox="0 0 640 400" className={className} role="img" aria-label="Rabiola, a pipa do Pipa, chega voando e diz oi">
      <Cloud fill={cloud}><path d="M58 116a26 26 0 0 1 48-14 20 20 0 0 1 30 14 16 16 0 0 1-2 32H62a16 16 0 0 1-4-32Z" /></Cloud>
      <Cloud fill={cloud}><path d="M508 266a30 30 0 0 1 56-14 22 22 0 0 1 32 16 17 17 0 0 1-3 34h-82a18 18 0 0 1-3-36Z" /></Cloud>
      <g fill="none" stroke={dark ? "#47484E" : "#D8CFBF"} strokeWidth="5" strokeLinecap="round">
        <path data-part="gust" d="M432 318q50-26 92-4t88-12" />
        <path data-part="gust" d="M52 236q40-20 76-2t70-10" />
      </g>
      <path data-part="line" fill="none" stroke={dark ? sand : ink} strokeWidth="3" strokeLinecap="round" />
      <g data-part="kite">
        {/* The logo's drawing, with its middle at the origin. */}
        <g transform="translate(-128 -120)">
          <path data-part="bow" d="M130 232L102 217V247ZM130 232L158 217V247Z" fill={papaya} stroke={papaya} strokeWidth="8" strokeLinejoin="round" />
          <path d="M128 26Q180 54 220 104Q188 168 128 210Q68 168 36 104Q76 54 128 26Z" fill="#fff" />
          <path d="M128 26Q180 54 220 104Q188 168 128 210Z" fill={sand} />
          <path d="M128 26Q180 54 220 104Q188 168 128 210Q68 168 36 104Q76 54 128 26Z" fill="none" stroke={dark ? sand : ink} strokeWidth="13" strokeLinejoin="round" />
          <g data-part="eye"><ellipse cx="98" cy="100" rx="15" ry="19" fill={ink} /><circle cx="103" cy="92" r="6.5" fill="#fff" /></g>
          <g data-part="eye"><ellipse cx="158" cy="100" rx="15" ry="19" fill={ink} /><circle cx="163" cy="92" r="6.5" fill="#fff" /></g>
          <g data-part="mouth">
            <path d="M102 136H154Q152 170 128 170Q104 170 102 136Z" fill={ink} stroke={ink} strokeWidth="6" strokeLinejoin="round" />
            <path d="M109 160Q128 146 147 160Q141 170 128 170Q115 170 109 160Z" fill={papaya} />
          </g>
        </g>
      </g>
      <g data-part="hello">
        <path d="M436 56h96a24 24 0 0 1 24 24v20a24 24 0 0 1-24 24h-74l-30 24 6-28a24 24 0 0 1-22-20V80a24 24 0 0 1 24-24Z" fill={papaya} />
        <text x="484" y="101" textAnchor="middle" fontSize="32" fontWeight="600" fill={ink} style={{ fontFamily: "var(--as-font-display, sans-serif)" }}>Oi!</text>
      </g>
    </svg>
  );
}

const Cloud = ({ fill, children }: { fill: string; children: ReactNode }) => <g data-part="cloud" fill={fill}>{children}</g>;

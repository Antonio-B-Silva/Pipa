import type { CSSProperties } from "react";

export const INK = "#232427", SAND = "#E6DED0", PAPAYA = "#FF5A1A";

/** Turns and grows around a point of the part itself, not of the scene. */
export const around = (transformOrigin: string): CSSProperties => ({ transformBox: "fill-box", transformOrigin });

/** Rabiola: the logo's drawing, with its middle at the origin. */
export function Kite({ dark, asleep }: { dark: boolean; asleep?: boolean }) {
  return (
    <g transform="translate(-128 -120)">
      <path data-part="bow" style={around("50% 50%")} d="M130 232L102 217V247ZM130 232L158 217V247Z" fill={PAPAYA} stroke={PAPAYA} strokeWidth="8" strokeLinejoin="round" />
      <path d="M128 26Q180 54 220 104Q188 168 128 210Q68 168 36 104Q76 54 128 26Z" fill="#fff" />
      <path d="M128 26Q180 54 220 104Q188 168 128 210Z" fill={SAND} />
      <path d="M128 26Q180 54 220 104Q188 168 128 210Q68 168 36 104Q76 54 128 26Z" fill="none" stroke={dark ? SAND : INK} strokeWidth="13" strokeLinejoin="round" />
      {asleep ? <path d="M82 102q16 14 32 0M142 102q16 14 32 0M116 146q12 8 24 0" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" /> : (
        <>
          <g data-part="eye" style={around("50% 50%")}><ellipse cx="98" cy="100" rx="15" ry="19" fill={INK} /><circle cx="103" cy="92" r="6.5" fill="#fff" /></g>
          <g data-part="eye" style={around("50% 50%")}><ellipse cx="158" cy="100" rx="15" ry="19" fill={INK} /><circle cx="163" cy="92" r="6.5" fill="#fff" /></g>
          <g data-part="mouth" style={around("50% 0%")}>
            <path d="M102 136H154Q152 170 128 170Q104 170 102 136Z" fill={INK} stroke={INK} strokeWidth="6" strokeLinejoin="round" />
            <path d="M109 160Q128 146 147 160Q141 170 128 170Q115 170 109 160Z" fill={PAPAYA} />
          </g>
        </>
      )}
    </g>
  );
}

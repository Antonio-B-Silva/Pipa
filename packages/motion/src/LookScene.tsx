import { INK, Kite, PAPAYA, SAND } from "./Kite";

const PAINT = {
  light: { page: "#FBF8F2", side: "#EFE9DD", edge: "#D8CFBF", text: INK, soft: "#B5AC9C" },
  dark: { page: INK, side: "#303136", edge: "#47484E", text: SAND, soft: "#77787F" },
  easy: { page: "#FBF8F2", side: "#EFE9DD", edge: "#857E72", text: INK, soft: "#3A372F" },
};

/** Pipa's own window in each look. The text next to the drawing says the same. */
export function LookScene({ look, className }: { look: keyof typeof PAINT; className?: string }) {
  const { page, side, edge, text, soft } = PAINT[look];
  const big = look === "easy";
  return (
    <svg viewBox="0 0 320 180" className={className} aria-hidden="true">
      <rect x="22" y="18" width="276" height="144" rx="12" fill={page} />
      <path d="M34 18h50v144H34a12 12 0 0 1-12-12V30a12 12 0 0 1 12-12Z" fill={side} />
      <g transform="translate(53 42) scale(.15)"><Kite dark={look === "dark"} /></g>
      <g stroke={soft} strokeWidth={big ? 8 : 5} strokeLinecap="round">
        <path d="M38 74h30" stroke={PAPAYA} />
        <path d={big ? "M38 98h30M38 122h30" : "M38 90h30M38 106h22M38 122h27"} />
      </g>
      {big ? (
        <text x="100" y="74" fontSize="42" fontWeight="600" fill={text} style={{ fontFamily: "var(--as-font-display, sans-serif)" }}>Aa</text>
      ) : <path d="M102 44h64" stroke={text} strokeWidth="9" strokeLinecap="round" />}
      <path d={big ? "M172 48h104M172 68h72" : "M102 62h108"} stroke={soft} strokeWidth={big ? 8 : 5} strokeLinecap="round" />
      <g fill={PAPAYA}>
        {(big ? [[102, 40], [150, 54], [198, 30], [246, 48]] : [[102, 40], [131, 58], [160, 30], [189, 48], [218, 64], [247, 38]]).map(([x, h]) => <rect key={x} x={x} y={146 - h} width={big ? 34 : 20} height={h} rx="4" />)}
      </g>
      <rect x="22" y="18" width="276" height="144" rx="12" fill="none" stroke={edge} strokeWidth={big ? 5 : 3} />
    </svg>
  );
}

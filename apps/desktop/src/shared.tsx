/** Pieces shared by the card and the board. */
import { SlidingNumber, Tooltip, useMotionTransitions } from "@antoniobsilva/ui";
import { AnimatePresence, motion } from "motion/react";
import rabiolaDark from "@pipa/brand/rabiola-dark.svg";
import rabiolaLight from "@pipa/brand/rabiola-light.svg";
import type { ReactNode } from "react";
import type { Pipa } from "./state";
import { modeOf } from "./rules";
import { midway, TV, type Tone } from "./tv";

const isDark = () => document.documentElement.dataset.theme === "dark";

/** The mascot sways like a kite in the wind while the TV plays. */
export function Rabiola({ flying, className }: { flying: boolean; className: string }) {
  const { preference } = useMotionTransitions();
  const sway = preference === "full" ? 7 : preference === "reduced" ? 2 : 0;
  return (
    <motion.img
      src={isDark() ? rabiolaDark : rabiolaLight} alt="" draggable={false} className={`origin-[50%_20%] ${className}`}
      // A whole `transform` runs on the graphics card, away from the processor.
      animate={{ transform: flying && sway ? [0, sway, 0, -sway, 0].map((d) => `rotate(${d}deg)`) : "rotate(0deg)" }}
      transition={flying && sway ? { duration: preference === "full" ? 3.6 : 6, ease: "easeInOut", repeat: Infinity } : { duration: 0.24 }}
    />
  );
}

const LIGHT: Record<Tone, string> = { success: "bg-success", neutral: "bg-input", warning: "bg-warning", destructive: "bg-destructive" };

/** A color never goes alone: the word is always beside it. */
export function Light({ tone, live, children }: { tone: Tone; live?: boolean; children: ReactNode }) {
  const { isDisabled } = useMotionTransitions();
  return (
    <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground" role="status">
      <span className="relative flex size-2 shrink-0">
        {live && !isDisabled && (
          <motion.span className={`absolute inset-0 rounded-full ${LIGHT[tone]}`} animate={{ transform: ["scale(1)", "scale(2.4)"], opacity: [0.5, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} />
        )}
        <span className={`relative size-2 rounded-full ${LIGHT[tone]}`} />
      </span>
      <span className="truncate">{children}</span>
    </span>
  );
}

/** The light of the TV in question: only recording, out of touch, or how it is. */
export function TvLight({ p }: { p: Pipa }) {
  const off = !!p.main && modeOf(p.settings, p.main) === "record" && TV[p.state].tone === "success";
  return <Light tone={off ? "warning" : TV[p.state].tone} live={p.state === "playing" && !off}>{inWords(p)}</Light>;
}

/** Also what the tray icon says when the mouse is over it. */
export function inWords(p: Pipa) {
  const off = !!p.main && modeOf(p.settings, p.main) === "record";
  return [p.main, off && TV[p.state].tone === "success" ? "só gravando" : midway(p.state)].filter(Boolean).join(", ");
}

export function Hint({ text, children }: { text: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Content collisionPadding={12}>{text}</Tooltip.Content>
    </Tooltip.Root>
  );
}

/** Opens and closes pushing the rest. */
export function Fold({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  const t = useMotionTransitions();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div key={id} className="-mt-3 overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1, transition: t.smooth }} exit={{ height: 0, opacity: 0, transition: t.exit }}>
          <div className="pt-3">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A duration with rolling digits. */
export function Duration({ ms, className }: { ms: number; className: string }) {
  const m = Math.floor(ms / 6e4);
  return (
    <p className={`flex items-baseline gap-1 font-display leading-none tabular-nums ${className}`}>
      {m >= 60 && (<><SlidingNumber number={Math.floor(m / 60)} /><span className="text-base">h</span></>)}
      <SlidingNumber number={m % 60} />
      <span className="text-base">min</span>
    </p>
  );
}

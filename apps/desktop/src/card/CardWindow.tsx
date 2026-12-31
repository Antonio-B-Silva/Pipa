import { AlertDialog, Button, ErrorBoundary, useMotionTransitions } from "@antoniobsilva/ui";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { inWords } from "../shared";
import { usePipa, useShell } from "../state";
import { TrayCard } from "./TrayCard";

/** The transparent window around the card: opening, closing, dragging and quitting. */
export function CardWindow() {
  const shell = useShell();
  const t = useMotionTransitions();
  // Here and not in the card: the news keep coming while it is closed.
  const p = usePipa();
  const words = p.beat ? `${inWords(p)}\n${p.beat.title || p.beat.channel}` : inWords(p);
  useEffect(() => window.pipa.tip(`Pipa: ${words}`), [words]);
  const card = useRef<HTMLDivElement>(null);
  const open = !!shell?.open;
  // The dialog lives inside the card: a short card grows to show all of it.
  const [room, setRoom] = useState(0);

  useEffect(() => {
    if (!open || !card.current) return;
    const el = card.current;
    const seen = new ResizeObserver(() => {
      document.body.style.setProperty("--card-height", `${el.offsetHeight}px`);
      window.pipa.size(el.offsetWidth, el.offsetHeight);
    });
    seen.observe(el);
    return () => seen.disconnect();
  }, [open]);

  useEffect(() => {
    const drop = () => window.pipa.drop();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[role=alertdialog]")) window.pipa.hide(); };
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerup", drop); window.removeEventListener("pointercancel", drop); window.removeEventListener("keydown", esc); };
  }, []);

  return (
    <AnimatePresence onExitComplete={() => window.pipa.hidden()}>
      {open && (
        <motion.div
          key="card"
          ref={card}
          className="absolute right-0 bottom-0 max-h-[calc(100vh-24px)] w-full overflow-x-hidden overflow-y-auto rounded-[var(--as-radius-container)] border border-border bg-background text-foreground shadow-[var(--as-shadow-md)]"
          style={{ minHeight: room || undefined }}
          initial={{ opacity: 0, y: t.distance * 3 }}
          animate={{ opacity: 1, y: 0, transition: t.smooth }}
          exit={{ opacity: 0, y: t.distance * 2, transition: t.exit }}
          onPointerDown={(e) => {
            if (e.button !== 0 || (e.target as Element).closest("button, a, [role=alertdialog]")) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            window.pipa.grab();
          }}
        >
          <ErrorBoundary><TrayCard p={p} pinned={shell.pinned} /></ErrorBoundary>
          <LeaveDialog open={shell.leaving} onRoom={setRoom} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const EDGE = 32;

function LeaveDialog({ open, onRoom }: { open: boolean; onRoom: (height: number) => void }) {
  const measure = useCallback((el: HTMLElement | null) => {
    if (!el) return onRoom(0);
    const seen = new ResizeObserver(() => onRoom(el.offsetHeight + EDGE));
    seen.observe(el);
    return () => { seen.disconnect(); onRoom(0); };
  }, [onRoom]);
  return (
    <AlertDialog.Root open={open} onOpenChange={(on: boolean) => { if (!on) window.pipa.stay(); }}>
      <AlertDialog.Content ref={measure} className="mx-auto w-[19.5rem]">
        <AlertDialog.Header>
          <AlertDialog.Title>Sair do Pipa?</AlertDialog.Title>
          <AlertDialog.Description>Saindo, as TVs deixam de ser acompanhadas e nada mais é bloqueado. Em segundo plano, tudo continua funcionando.</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel onClick={() => window.pipa.stay()}>Deixar em segundo plano</AlertDialog.Cancel>
          <Button size="sm" variant="destructive" onClick={() => window.pipa.quit()}>Sair</Button>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

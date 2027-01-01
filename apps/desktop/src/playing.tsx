/** The video on the TV and what can be done with it. The card stacks it; the board puts
    the picture beside it. */
import { Badge, Button, IconButton, Image, Progress, Skeleton, Spinner, useMotionTransitions } from "@antoniobsilva/ui";
import { BanIcon, ChevronsLeftIcon, ChevronsRightIcon, PauseIcon, PlayIcon, PlusIcon, SwapIcon, UndoIcon, VideoIcon } from "@antoniobsilva/icons";
import rabiolaInverted from "@pipa/brand/rabiola-inverted.svg";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Hint, Fold, Rabiola } from "./shared";
import { clock } from "./stats";
import { ADD, go, type Pipa, position, titleOf } from "./state";
import { MODE, modeOf, RULE, ruleOf } from "./rules";
import { type Beat, TV } from "./tv";

/** The title arrives a few seconds after the video, and sometimes never. */
const NAME_MS = 20000;

export function NowPlaying({ p, beat, wide, onSwap }: { p: Pipa; beat: Beat; wide?: boolean; onSwap?: () => void }) {
  const t = useMotionTransitions();
  const [choosing, setChoosing] = useState(false);
  // The side the next video comes in from.
  const side = useRef(1);
  const rule = ruleOf(p.settings, beat);
  const recording = modeOf(p.settings, beat.tv) === "record";
  const stopped = modeOf(p.settings, beat.tv) === "stop";
  // The note stays with the video: once it plays again, a goal no longer stops it.
  const held = beat.note === "goal" && !beat.playing;
  const cut = stopped || held || (rule !== "" && rule !== "allow");
  const usable = !beat.for_kids || beat.remote;
  const before = p.news?.before.find((b) => b.tv === beat.tv);
  const waiting = p.state === "loading";
  useEffect(() => setChoosing(false), [beat.video_id, rule]);

  const go = (act: "next" | "prev") => { side.current = act === "next" ? 1 : -1; p.press(beat, act, before); };

  return (
    <section aria-label={`Na TV ${beat.tv}`} className={wide ? "grid items-center gap-5 @xl:grid-cols-[min(38%,20rem)_minmax(0,1fr)]" : "flex flex-col gap-3"}>
      <div className="relative aspect-video overflow-hidden rounded-[var(--as-radius)] bg-muted">
        <AnimatePresence initial={false} custom={side.current}>
          <motion.div
            key={beat.video_id} className="absolute inset-0" custom={side.current}
            variants={{ in: (d: number) => ({ opacity: 0, x: t.distance ? `${d * 100}%` : 0 }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: t.distance ? `${d * -40}%` : 0 }) }}
            initial="in" animate="on" exit="out" transition={t.smooth}
          >
            <Thumbnail id={beat.video_id} className={`transition-[filter] duration-[var(--as-motion-240)] ${cut ? "grayscale" : ""}`} />
          </motion.div>
        </AnimatePresence>
        <AnimatePresence>
          {cut ? (
            <motion.div key="cut" className="absolute inset-0 flex items-end bg-background/60 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t.overlay}>
              <motion.img src={rabiolaInverted} alt="" className="absolute right-2 bottom-1 h-3/4" initial={{ y: t.distance * 4, rotate: 0 }} animate={{ y: 0, rotate: t.distance ? [0, -8, 6, 0] : 0 }} transition={{ ...t.smooth, rotate: { duration: 0.7, ease: "easeInOut" } }} />
              <Badge variant="destructive">{stopped ? MODE.stop.name : rule && rule !== "allow" ? RULE[rule] : "Pausado por uma meta"}</Badge>
            </motion.div>
          ) : p.state !== "playing" && (
            <motion.div key={p.state} className="absolute inset-0 flex items-end bg-background/40 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={t.overlay}>
              {(!wide || waiting) && <Badge variant="secondary">{waiting && <Spinner size="xs" label="" />}{TV[p.state].label}</Badge>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex min-w-0 flex-col gap-3">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={beat.video_id} initial={{ opacity: 0, y: t.distance }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={t.overlay}>
            <Name beat={beat} wide={wide} />
          </motion.div>
        </AnimatePresence>

        <PlayProgress beat={beat} />

        <div className="flex flex-wrap items-center gap-x-1 gap-y-2">
          {!beat.for_kids && (
            <Hint text={before ? `Voltar para ${before.title}` : "Nada antes deste"}>
              <IconButton variant="ghost" aria-label="Vídeo anterior do histórico" disabled={!before} onClick={() => go("prev")}><ChevronsLeftIcon /></IconButton>
            </Hint>
          )}
          <IconButton variant="primary" size="lg" rounded="full" disabled={!usable || waiting || p.state === "ad"} aria-label={beat.playing ? "Pausar" : "Tocar"} onClick={() => p.press(beat, beat.playing ? "pause" : "play")}>
            <span className="relative block size-5">
              <AnimatePresence initial={false}>
                <motion.span key={String(beat.playing)} className="absolute inset-0" initial={{ opacity: 0, rotate: t.distance ? -90 : 0, scale: 0.4 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: t.distance ? 90 : 0, scale: 0.4 }} transition={t.snappy}>
                  {beat.playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />}
                </motion.span>
              </AnimatePresence>
            </span>
          </IconButton>
          {!beat.for_kids && <IconButton variant="ghost" aria-label="Próximo vídeo" onClick={() => go("next")}><ChevronsRightIcon /></IconButton>}
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            {onSwap && !beat.for_kids && beat.channel_id && <Button variant="outline" leadingIcon={<SwapIcon className="size-4" />} onClick={onSwap}>Trocar</Button>}
            {rule === "video" || rule === "block" ? (
              <Button variant="outline" leadingIcon={<UndoIcon className="size-4" />} onClick={() => p.unblock(beat)}>Desbloquear</Button>
            ) : (
              <Button variant="outline" leadingIcon={<BanIcon className="size-4" />} aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>Bloquear</Button>
            )}
          </div>
        </div>

        <Fold open={choosing} id="escolha">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" fullWidth onClick={() => p.block(beat, "video")}>Só este vídeo</Button>
            <Button variant="secondary" fullWidth disabled={!beat.channel_id} onClick={() => p.block(beat, "channel")}>O canal inteiro</Button>
          </div>
        </Fold>
        {beat.for_kids && <p className="text-xs text-muted-foreground">{usable ? "Perfil infantil: a TV só aceita pausar e tocar." : "Perfil infantil: falta autorizar o controle desta TV."}</p>}
      {recording && <Stopped p={p} tv={beat.tv} />}
      </div>
    </section>
  );
}

export function Thumbnail({ id, className = "" }: { id: string; className?: string }) {
  return <Image src={`pipa://thumbnail/${id}`} alt="" ratio="video" draggable={false} fallback={<VideoIcon className="size-1/4 max-h-8 text-muted-foreground" />} className={`size-full object-cover ${className}`} />;
}

function Name({ beat, wide }: { beat: Beat; wide?: boolean }) {
  const named = !!beat.title;
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (named) return;
    const t = setTimeout(() => setLate(true), NAME_MS);
    return () => clearTimeout(t);
  }, [named]);
  if (!named && !late) return <div className="flex flex-col gap-2 py-1" aria-label="Buscando o nome do vídeo"><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-1/2" /></div>;
  return (
    <>
      <p className={`line-clamp-2 leading-snug ${wide ? "font-display text-xl" : "text-sm font-semibold"}`}>{titleOf(beat)}</p>
      <p className={`truncate text-muted-foreground ${wide ? "text-sm" : "text-xs"}`}>{beat.channel || "Canal não informado"}</p>
    </>
  );
}

function PlayProgress({ beat }: { beat: Beat }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    if (!beat.playing) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [beat]);
  const at = position(beat, now);
  return (
    <div className="flex items-center gap-2 font-mono text-xs tabular-nums text-muted-foreground">
      <span>{clock(at)}</span>
      <Progress className="h-1.5" aria-label="Andamento do vídeo" value={beat.duration_ms ? (at / beat.duration_ms) * 100 : 0} />
      <span className="whitespace-nowrap">{beat.duration_ms ? clock(beat.duration_ms) : "--:--"}</span>
    </div>
  );
}

/** No video on screen: why, and what happens now. */
export function NoVideo({ p }: { p: Pipa }) {
  const say = TV[p.state];
  const recording = !!p.main && modeOf(p.settings, p.main) === "record" && !["offline", "down", "stuck"].includes(p.state);
  return (
    <div className="flex flex-col gap-3">
      <section className="flex items-center gap-3 rounded-[var(--as-radius)] bg-card p-3" aria-live="polite">
        <span className="relative shrink-0">
          <Rabiola flying={p.state === "warming" || p.state === "idle"} className={`size-16 ${say.tone === "success" || p.state === "warming" ? "" : "opacity-50 grayscale"}`} />
        </span>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold">{(p.state === "warming" || p.state === "down" || p.state === "lost") && <Spinner size="xs" label="" />}{say.title}</p>
          <p className="text-xs text-muted-foreground">{say.text}</p>
        </div>
      </section>
      {p.state === "notv" && <Button leadingIcon={<PlusIcon className="size-4" />} onClick={() => { go("tvs", ADD); window.pipa.board(); }}>Adicionar TV</Button>}
      {recording && <Stopped p={p} tv={p.main} />}
    </div>
  );
}

function Stopped({ p, tv }: { p: Pipa; tv: string }) {
  const { master } = p.settings;
  return (
    <div className="flex items-center justify-between gap-2 rounded-[var(--as-radius)] bg-card p-3 text-xs">
      <span>{master ? "A chave geral está em só gravar: nada é bloqueado." : `Nada é bloqueado na TV ${tv}.`}</span>
      <Button size="sm" onClick={() => (master ? p.master("") : p.mode([tv], "filter"))}>{master ? "Desligar a chave" : "Ligar o filtro"}</Button>
    </div>
  );
}

import { Badge, Button, Drawer, Empty, IconButton, Separator } from "@antoniobsilva/ui";
import { ArrowLeftIcon } from "@antoniobsilva/icons";
import { type ReactNode, useEffect, useState } from "react";
import { between, dayName, dayOf, distinct, type Entry, hourOf, only, spell, total } from "../stats";
import { type Pipa, titleOf } from "../state";
import { type Choice, choiceFor, MODE, modeOf } from "../rules";
import { Thumbnail } from "../playing";
import { Pick } from "./Filters";
import { VideoCell } from "./VideoCell";
import { PROFILE } from "./VideosPage";

const NOTE: Record<string, string> = { blocked: "Foi cortado por estar bloqueado.", stopped: "Foi pausado pela regra de parar tudo.", swapped: "Foi trocado por outro vídeo.", goal: "Foi pausado por uma meta.", waiting: "Foi cortado porque o canal ainda não foi liberado." };

/** One video of the history and what to decide about it. */
export function VideoSheet({ p, seen, close }: { p: Pipa; seen: { e: Entry; swap: boolean } | null; close: () => void }) {
  // Keeps the last one while the sheet leaves.
  const [kept, setKept] = useState(seen);
  const [picking, setPicking] = useState(false);
  const [everywhere, setEverywhere] = useState(true);
  useEffect(() => { if (seen) { setKept(seen); setPicking(seen.swap); setEverywhere(true); } }, [seen]);
  const e = kept?.e;
  return (
    <Drawer.Root open={!!seen} onOpenChange={(on: boolean) => { if (!on) close(); }}>
      <Drawer.Content side="right">
        {e && (
          <>
            <Drawer.Header>
              {picking && <IconButton variant="ghost" size="sm" aria-label="Voltar ao vídeo" className="-ml-2" onClick={() => setPicking(false)}><ArrowLeftIcon /></IconButton>}
              <Drawer.Title className="line-clamp-2">{picking ? "O que passa no lugar" : titleOf(e)}</Drawer.Title>
              <Drawer.Description>{picking ? `Quando ${e.channel} começar, passa o vídeo escolhido.` : e.channel || "Canal não informado"}</Drawer.Description>
            </Drawer.Header>
            <Drawer.Body className="flex flex-col gap-5">
              {picking
                ? <SwapPicker p={p} e={e} pick={(v) => { p.choose({ tv: everywhere ? "" : e.tv, channel_id: e.channel_id, channel: e.channel, choice: "swap", video_id: v.video_id, video_title: v.title }); setPicking(false); }} />
                : <Decide p={p} e={e} everywhere={everywhere} setEverywhere={setEverywhere} swap={() => setPicking(true)} />}
            </Drawer.Body>
          </>
        )}
      </Drawer.Content>
    </Drawer.Root>
  );
}

function Decide({ p, e, everywhere, setEverywhere, swap }: { p: Pipa; e: Entry; everywhere: boolean; setEverywhere: (on: boolean) => void; swap: () => void }) {
  const today = dayOf(Date.now());
  const past = p.past ?? [];
  const now = choiceFor(p.settings, e.tv, e.channel_id);
  const banned = p.settings.videos.some((v) => v.video_id === e.video_id);
  const mode = modeOf(p.settings, e.tv);
  const kids = p.news?.beats.find((b) => b.tv === e.tv)?.for_kids;
  const several = (p.news?.tvs.length ?? 0) > 1;
  const decide = (what: string) => {
    if (what === "swap") return swap();
    if (what === "none") return now && p.forget(now.tv, now.channel_id);
    p.choose({ tv: everywhere ? "" : e.tv, channel_id: e.channel_id, channel: e.channel, choice: what });
  };
  return (
    <>
      <div className="aspect-video overflow-hidden rounded-[var(--as-radius)] bg-muted"><Thumbnail id={e.video_id} /></div>
      {NOTE[e.note] && <Badge variant="destructive" className="self-start">{NOTE[e.note]}</Badge>}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <Fact name="Quando">{dayName(dayOf(e.started_ms), today)}, {hourOf(e.started_ms)}</Fact>
        <Fact name="Assistido">{spell(e.watched_ms)}</Fact>
        <Fact name="TV e perfil">{[e.tv, PROFILE[e.profile]].filter(Boolean).join(", ")}</Fact>
        <Fact name="Formato">{e.short === null ? "Ainda não se sabe" : e.short ? "Short" : "Vídeo"}</Fact>
        <Fact name="Vezes visto">{past.filter((o) => o.video_id === e.video_id).length}</Fact>
        <Fact name="Canal em 7 dias">{spell(total(between(past.filter((o) => o.channel_id === e.channel_id), today - 6, today)))}</Fact>
      </dl>
      <Separator />
      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">O canal inteiro</h3>
        {e.channel_id ? (
          <>
            {several && <Pick label="Onde vale" value={everywhere ? "all" : "one"} onChange={(v) => setEverywhere(v === "all")} options={[["all", "Todas as TVs"], ["one", `Só ${e.tv}`]]} />}
            <Pick label="Regra do canal" value={now?.choice ?? "none"} onChange={decide} options={[["none", "Sem regra"], ["allow", "Liberar"], ["block", "Bloquear"], ["swap", "Trocar"]]} />
            <p className="text-xs text-muted-foreground">{means(now, mode === "strict", !!kids)}</p>
            {now?.choice === "swap" && <Button variant="outline" size="sm" className="self-start" onClick={swap}>Escolher outro vídeo</Button>}
          </>
        ) : <p className="text-xs text-muted-foreground">O YouTube não informou o canal deste vídeo, então só dá para bloquear o vídeo.</p>}
      </section>
      <Separator />
      <section className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold">Só este vídeo</h3>
          <p className="text-xs text-muted-foreground">{banned ? "Não passa em nenhuma TV, mesmo com o canal liberado." : "Os outros vídeos do canal continuam como estão."}</p>
        </div>
        <Button variant="outline" onClick={() => (banned ? p.unban(e.video_id) : p.ban({ video_id: e.video_id, title: e.title, channel: e.channel }))}>{banned ? "Desbloquear" : "Bloquear"}</Button>
      </section>
      {mode === "record" && (
        <section className="flex items-center justify-between gap-4 rounded-[var(--as-radius)] bg-card p-3 text-xs">
          <span>A TV {e.tv} está em “{MODE.record.name}”: as escolhas ficam guardadas, mas ainda não agem.</span>
          <Button size="sm" onClick={() => p.mode([e.tv], "filter")}>Ligar o filtro</Button>
        </section>
      )}
    </>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-xs text-muted-foreground">{name}</dt><dd className="font-medium">{children}</dd></div>;
}

/** The rule in force, in words. */
function means(c: Choice | undefined, strict: boolean, kids: boolean) {
  if (!c) return strict ? "Não passa até você liberar." : "Passa normalmente.";
  const where = c.tv ? `só na TV ${c.tv}` : "em todas as TVs";
  if (c.choice === "allow") return `Liberado ${where}.`;
  if (c.choice === "block") return `Bloqueado ${where}: entra um vídeo de um canal liberado ou, sem nenhum, a TV pausa.`;
  return kids ? `A TV está no perfil infantil, que não aceita trocar: este canal pausa. No YouTube normal passa “${c.video_title}”.` : `No lugar passa “${c.video_title}”, ${where}.`;
}

/** Videos already watched, one of each, except this channel's and the banned ones. */
function SwapPicker({ p, e, pick }: { p: Pipa; e: Entry; pick: (v: Entry) => void }) {
  const list = distinct(only(p.past ?? [], "", ""), (o) => o.video_id).filter((o) => {
    if (!o.channel_id || o.channel_id === e.channel_id || p.settings.videos.some((v) => v.video_id === o.video_id)) return false;
    const rule = choiceFor(p.settings, e.tv, o.channel_id);
    return !rule || rule.choice === "allow";
  }).slice(0, 40);
  if (!list.length) return <Empty compact title="Ainda não há o que pôr no lugar" description="A troca usa vídeos de outros canais que já passaram na TV." />;
  return (
    <ul className="flex flex-col divide-y divide-border">
      {list.map((v) => (
        <li key={v.video_id}>
          <VideoCell e={v} onClick={() => pick(v)} />
        </li>
      ))}
    </ul>
  );
}

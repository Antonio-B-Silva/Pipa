import { Button, type ColumnDef, DataTable } from "@antoniobsilva/ui";
import { useMemo, useState } from "react";
import { byChannel, distinct, only, spell } from "../stats";
import { type Pipa, titleOf } from "../state";
import type { Banned, Choice } from "../rules";
import { Thumbnail } from "../playing";
import { Chips, Left, Pick } from "./Filters";
import { PageLayout } from "./Layout";
import type { PageProps } from "./Board";

interface Row { tv: string; id: string; name: string; choice?: Choice; ms: number }

export function RulesPage({ p, shell }: PageProps) {
  const channels = useMemo(() => rowsOf(p, shell.tv), [p.past, p.settings, shell.tv]);
  const videos = p.settings.videos;
  const [what, setWhat] = useState("canais");
  return (
    <PageLayout
      name="Regras" about="O que passa e o que não passa. Cada mudança chega à TV em até 10 segundos."
      bar={<>
        <Chips label="O que mostrar" value={what} onChange={setWhat} options={[["canais", "Canais"], ["videos", "Vídeos bloqueados"]]} />
        {what === "canais" ? <Left n={channels.filter((c) => c.choice).length} all={channels.length} what="canais com regra" /> : <Left n={videos.length} all={videos.length} what="vídeos" />}
      </>}
    >
      {what === "canais" ? (
        <DataTable key="canais" columns={channelColumns(p)} data={channels} loading={!p.past} searchable searchPlaceholder="Buscar canal" pageSize={10} emptyTitle="Nenhum canal ainda" emptyDescription="Os canais aparecem aqui depois que passam em uma TV." />
      ) : (
        <DataTable key="videos" columns={videoColumns(p)} data={videos} searchable searchPlaceholder="Buscar vídeo" pageSize={10} emptyTitle="Nenhum vídeo bloqueado" emptyDescription="Para bloquear um, abra-o na página Vídeos ou use o cartão enquanto ele toca." />
      )}
    </PageLayout>
  );
}

/** Channels with a rule first, then the others, from most to least watched. With a TV
    picked, only what holds or was seen there. */
function rowsOf(p: Pipa, tv: string): Row[] {
  const seen = only(p.past ?? [], tv, "");
  const time = new Map(byChannel(seen).map((c) => [c.id, c.ms]));
  const ruled = p.settings.choices.filter((c) => !tv || !c.tv || c.tv === tv).sort((a, b) => a.channel.localeCompare(b.channel, "pt-BR"));
  const free = distinct(seen, (e) => e.channel_id).filter((e) => e.channel_id && !ruled.some((c) => c.channel_id === e.channel_id));
  return [
    ...ruled.map((c) => ({ tv: c.tv, id: c.channel_id, name: c.channel, choice: c, ms: time.get(c.channel_id) ?? 0 })),
    ...free.map((e) => ({ tv: "", id: e.channel_id, name: e.channel, ms: time.get(e.channel_id) ?? 0 })).sort((a, b) => b.ms - a.ms),
  ];
}

function channelColumns(p: Pipa): ColumnDef<Row, unknown>[] {
  return [
    {
      id: "channel", header: "Canal", accessorFn: (r) => r.name,
      cell: ({ row: { original: r } }) => (
        <div className="min-w-40">
          <p className="text-sm font-medium">{r.name}</p>
          {(r.tv || r.choice?.choice === "swap") && <p className="text-xs text-muted-foreground">{[r.tv && `Só na TV ${r.tv}`, r.choice?.choice === "swap" && `No lugar passa “${r.choice.video_title}”`].filter(Boolean).join(". ")}</p>}
        </div>
      ),
    },
    { id: "time", header: "Assistido", accessorFn: (r) => r.ms, enableGlobalFilter: false, cell: ({ row: { original: r } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{spell(r.ms)}</span> },
    {
      id: "rule", header: "Regra", accessorFn: (r) => r.choice?.choice ?? "", enableGlobalFilter: false,
      cell: ({ row: { original: r } }) => (
        <Pick
          label={`Regra de ${r.name}`} value={r.choice?.choice ?? "none"}
          onChange={(what) => { if (what === "none") p.forget(r.tv, r.id); else if (what !== "swap") p.choose({ tv: r.tv, channel_id: r.id, channel: r.name, choice: what }); }}
          options={[["none", "Sem regra"], ["allow", "Liberar"], ["block", "Bloquear"], ...(r.choice?.choice === "swap" ? [["swap", "Trocado"] as [string, string]] : [])]}
        />
      ),
    },
  ];
}

function videoColumns(p: Pipa): ColumnDef<Banned, unknown>[] {
  return [
    {
      id: "video", header: "Vídeo", accessorFn: (v) => v.title,
      cell: ({ row: { original: v } }) => (
        <div className="flex min-w-56 items-center gap-3">
          <span className="aspect-video w-24 shrink-0 overflow-hidden rounded-[var(--as-radius)] bg-muted"><Thumbnail id={v.video_id} /></span>
          <span className="min-w-0"><span className="line-clamp-2 text-sm font-medium">{titleOf(v)}</span><span className="block truncate text-xs text-muted-foreground">{v.channel}</span></span>
        </div>
      ),
    },
    { id: "action", header: "", enableSorting: false, cell: ({ row: { original: v } }) => <div className="flex justify-end"><Button variant="outline" size="sm" onClick={() => p.unban(v.video_id)}>Desbloquear</Button></div> },
  ];
}

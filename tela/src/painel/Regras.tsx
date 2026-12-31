import { Button, type ColumnDef, DataTable } from "@antoniobsilva/ui";
import { useMemo, useState } from "react";
import { byChannel, distinct, only, spell } from "../contas";
import type { Pipa } from "../estado";
import type { Banned, Choice } from "../regras";
import { Miniatura } from "../tocando";
import { Escolha } from "./Filtros";
import { Pagina } from "./Pagina";
import type { PageProps } from "./Painel";

interface Row { tv: string; id: string; name: string; choice?: Choice; ms: number }

export function Regras({ p }: PageProps) {
  const channels = useMemo(() => rowsOf(p), [p.past, p.settings]);
  const videos = p.settings.videos;
  const [what, setWhat] = useState("canais");
  return (
    <Pagina
      name="Regras" about="O que passa e o que não passa. Cada mudança chega à TV em até 10 segundos."
      controls={<Escolha label="O que mostrar" value={what} onChange={setWhat} options={[["canais", "Canais"], ["videos", `Vídeos bloqueados (${videos.length})`]]} />}
    >
      {what === "canais" ? (
        <DataTable key="canais" columns={channelColumns(p)} data={channels} loading={!p.past} searchable searchPlaceholder="Buscar canal" pageSize={10} emptyTitle="Nenhum canal ainda" emptyDescription="Os canais aparecem aqui depois que passam em uma TV." />
      ) : (
        <DataTable key="videos" columns={videoColumns(p)} data={videos} searchable searchPlaceholder="Buscar vídeo" pageSize={10} emptyTitle="Nenhum vídeo bloqueado" emptyDescription="Para bloquear um, abra-o na página Vídeos ou use o cartão enquanto ele toca." />
      )}
    </Pagina>
  );
}

/** Os canais com regra primeiro, depois os outros, do mais visto ao menos visto. */
function rowsOf(p: Pipa): Row[] {
  const time = new Map(byChannel(p.past ?? []).map((c) => [c.id, c.ms]));
  const ruled = [...p.settings.choices].sort((a, b) => a.channel.localeCompare(b.channel, "pt-BR"));
  const free = distinct(only(p.past ?? [], "", ""), (e) => e.channel_id).filter((e) => e.channel_id && !ruled.some((c) => c.channel_id === e.channel_id));
  return [
    ...ruled.map((c) => ({ tv: c.tv, id: c.channel_id, name: c.channel, choice: c, ms: time.get(c.channel_id) ?? 0 })),
    ...free.map((e) => ({ tv: "", id: e.channel_id, name: e.channel, ms: time.get(e.channel_id) ?? 0 })).sort((a, b) => b.ms - a.ms),
  ];
}

function channelColumns(p: Pipa): ColumnDef<Row, unknown>[] {
  return [
    {
      id: "canal", header: "Canal", accessorFn: (r) => r.name,
      cell: ({ row: { original: r } }) => (
        <div className="min-w-40">
          <p className="text-sm font-medium">{r.name}</p>
          {(r.tv || r.choice?.choice === "swap") && <p className="text-xs text-muted-foreground">{[r.tv && `Só na TV ${r.tv}`, r.choice?.choice === "swap" && `No lugar passa “${r.choice.video_title}”`].filter(Boolean).join(". ")}</p>}
        </div>
      ),
    },
    { id: "tempo", header: "Assistido", accessorFn: (r) => r.ms, enableGlobalFilter: false, cell: ({ row: { original: r } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{spell(r.ms)}</span> },
    {
      id: "regra", header: "Regra", accessorFn: (r) => r.choice?.choice ?? "", enableGlobalFilter: false,
      cell: ({ row: { original: r } }) => (
        <Escolha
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
          <span className="aspect-video w-24 shrink-0 overflow-hidden rounded-[var(--as-radius)] bg-muted"><Miniatura id={v.video_id} /></span>
          <span className="min-w-0"><span className="line-clamp-2 text-sm font-medium">{v.title}</span><span className="block truncate text-xs text-muted-foreground">{v.channel}</span></span>
        </div>
      ),
    },
    { id: "acao", header: "", enableSorting: false, cell: ({ row: { original: v } }) => <div className="flex justify-end"><Button variant="outline" size="sm" onClick={() => p.unban(v.video_id)}>Desbloquear</Button></div> },
  ];
}

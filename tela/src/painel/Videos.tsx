import { Badge, type ColumnDef, DataTable } from "@antoniobsilva/ui";
import { useMemo } from "react";
import { dayName, dayOf, type Entry, hourOf, only, spell } from "../contas";
import { RULE, type Rule, ruleOf, type Settings } from "../regras";
import { Filtros } from "./Filtros";
import { Pagina } from "./Pagina";
import type { PageProps } from "./Painel";
import { Video } from "./Video";

export const PROFILE: Record<string, string> = { kids: "Infantil", normal: "Normal" };

export function Regra({ rule }: { rule: Rule }) {
  if (!rule) return <span className="text-xs text-muted-foreground">Sem regra</span>;
  return <Badge variant={rule === "allow" ? "success" : rule === "swap" ? "info" : rule === "wait" ? "warning" : "destructive"}>{RULE[rule]}</Badge>;
}

export function Videos({ p, shell, open }: PageProps) {
  const rows = useMemo(() => only(p.past ?? [], shell.tv, shell.profile), [p.past, shell.tv, shell.profile]);
  const several = (p.news?.tvs.length ?? 0) > 1;
  const columns = useMemo(() => columnsOf(p.settings, open, several), [p.settings, several]);
  return (
    <Pagina name="Vídeos" about="Tudo o que passou no YouTube das TVs, do mais novo ao mais antigo." controls={<Filtros p={p} shell={shell} />}>
      <DataTable
        columns={columns} data={rows} loading={!p.past} searchable searchPlaceholder="Buscar vídeo ou canal" pageSize={10}
        emptyTitle="Nenhum vídeo aqui" emptyDescription={shell.profile || shell.tv ? "Mude o perfil ou a TV para ver os outros." : "Quando uma TV tocar algo, aparece aqui."}
      />
    </Pagina>
  );
}

function columnsOf(s: Settings, open: PageProps["open"], several: boolean): ColumnDef<Entry, unknown>[] {
  const today = dayOf(Date.now());
  return [
    {
      id: "video", header: "Vídeo", accessorFn: (e) => `${e.title} ${e.channel}`,
      cell: ({ row: { original: e } }) => <div className="-ml-2 min-w-56"><Video e={e} onClick={() => open(e)} /></div>,
    },
    {
      id: "quando", header: "Quando", accessorFn: (e) => e.started_ms, enableGlobalFilter: false,
      cell: ({ row: { original: e } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{dayName(dayOf(e.started_ms), today)}<br /><span className="text-muted-foreground">{hourOf(e.started_ms)}{several && ` · ${e.tv}`}</span></span>,
    },
    { id: "tempo", header: "Assistido", accessorFn: (e) => e.watched_ms, enableGlobalFilter: false, cell: ({ row: { original: e } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{spell(e.watched_ms)}</span> },
    { id: "perfil", header: "Perfil", accessorFn: (e) => PROFILE[e.profile] ?? "", enableGlobalFilter: false, cell: ({ row: { original: e } }) => <span className="text-xs text-muted-foreground">{PROFILE[e.profile] ?? "Não informado"}</span> },
    { id: "regra", header: "Regra", accessorFn: (e) => ruleOf(s, e), enableGlobalFilter: false, cell: ({ row: { original: e } }) => <Regra rule={ruleOf(s, e)} /> },
  ];
}

import { Badge, Button, type ColumnDef, DataTable } from "@antoniobsilva/ui";
import { useMemo } from "react";
import { partOf, reachOf, within } from "../habits";
import { dayName, dayOf, type Entry, hourOf, only, spell } from "../stats";
import { RULE, type Rule, ruleOf, type Settings } from "../rules";
import { percent } from "./Charts";
import { ListFilters } from "./Filters";
import { PageLayout } from "./Layout";
import type { PageProps } from "./Board";
import { VideoCell } from "./VideoCell";

export const PROFILE: Record<string, string> = { kids: "Infantil", normal: "Normal" };

export function RuleBadge({ rule }: { rule: Rule }) {
  if (!rule) return <span className="text-xs text-muted-foreground">Sem regra</span>;
  return <Badge variant={rule === "allow" ? "success" : rule === "swap" ? "info" : rule === "wait" ? "warning" : "destructive"}>{RULE[rule]}</Badge>;
}

export function VideosPage({ p, shell, open }: PageProps) {
  const all = p.past ?? [];
  const rows = useMemo(() => {
    const some = only(all, shell.tv, shell.profile, shell.format).filter((e) => !shell.seen || reachOf(e) === shell.seen);
    return shell.since ? within(some, shell.since, Date.now()) : some;
  }, [p.past, shell.tv, shell.profile, shell.format, shell.seen, shell.since]);
  const here = useMemo(() => only(all, shell.tv, "").length, [p.past, shell.tv]);
  const several = (p.news?.tvs.length ?? 0) > 1;
  const columns = useMemo(() => columnsOf(p.settings, open, several), [p.settings, several]);
  return (
    <PageLayout name="Vídeos" about="Tudo o que passou no YouTube das TVs, do mais novo ao mais antigo." bar={<ListFilters shell={shell} left={rows.length} all={here} />}>
      <DataTable
        columns={columns} data={rows} loading={!p.past} searchable searchPlaceholder="Buscar vídeo ou canal" pageSize={10}
        emptyTitle="Nenhum vídeo aqui" emptyDescription={all.length ? "Mude os filtros ou a TV para ver os outros." : "Quando uma TV tocar algo, aparece aqui."}
      />
    </PageLayout>
  );
}

/** How much of it was watched; a video that repeats says how many times. */
function part(e: Entry) {
  const p = partOf(e);
  return p === null ? "sem duração" : p >= 1.5 ? `${Math.round(p)} vezes` : percent(Math.min(1, p));
}

function columnsOf(s: Settings, open: PageProps["open"], several: boolean): ColumnDef<Entry, unknown>[] {
  const today = dayOf(Date.now());
  return [
    {
      id: "video", header: "Vídeo", accessorFn: (e) => `${e.title} ${e.channel}`,
      cell: ({ row: { original: e } }) => <div className="-ml-2 min-w-56"><VideoCell e={e} onClick={() => open(e)} /></div>,
    },
    {
      id: "when", header: "Quando", accessorFn: (e) => e.started_ms, enableGlobalFilter: false,
      cell: ({ row: { original: e } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{dayName(dayOf(e.started_ms), today)}<br /><span className="text-muted-foreground">{hourOf(e.started_ms)}{several && ` · ${e.tv}`}</span></span>,
    },
    { id: "time", header: "Assistido", accessorFn: (e) => e.watched_ms, enableGlobalFilter: false, cell: ({ row: { original: e } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{spell(e.watched_ms)}<br /><span className="text-muted-foreground">{part(e)}</span></span> },
    { id: "profile", header: "Perfil", accessorFn: (e) => PROFILE[e.profile] ?? "", enableGlobalFilter: false, cell: ({ row: { original: e } }) => <span className="text-xs text-muted-foreground">{PROFILE[e.profile] ?? "Não informado"}</span> },
    { id: "rule", header: "Regra", accessorFn: (e) => ruleOf(s, e), enableGlobalFilter: false, cell: ({ row: { original: e } }) => <RuleBadge rule={ruleOf(s, e)} /> },
    { id: "action", header: "", enableSorting: false, enableGlobalFilter: false, cell: ({ row: { original: e } }) => <div className="flex justify-end"><Button variant="outline" size="sm" aria-label={`Abrir ${e.title}`} onClick={() => open(e)}>Abrir</Button></div> },
  ];
}

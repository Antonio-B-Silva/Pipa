import { Badge, Button, type ColumnDef, DataTable } from "@antoniobsilva/ui";
import { useMemo } from "react";
import { between, byChannel, dayOf, only, spell, total } from "../contas";
import { go, type Pipa } from "../estado";
import { MODE, ownMode, RULE, type Rule } from "../regras";
import { stateOf, TV } from "../tv";
import { Escolha } from "./Filtros";
import { Modos } from "./Modos";
import { Faixa, Grade, Linha, Pagina, Secao } from "./Pagina";
import { BADGE, type PageProps } from "./Painel";

interface Row { id: string; name: string; ms: number; own: string; general: Rule }

/** A configuração de uma TV, sem mexer nas outras. */
export function Tv({ p, tv }: PageProps & { tv: string }) {
  const state = stateOf(p.news, tv, p.at);
  const beat = p.news?.beats.find((b) => b.tv === tv);
  const today = dayOf(Date.now());
  const seen = useMemo(() => only(p.past ?? [], tv, ""), [p.past, tv]);
  const rows = useMemo(() => rowsOf(p, tv, seen), [p.settings, seen, tv]);
  const { master } = p.settings;
  return (
    <Pagina name={tv} about="O que vale só nesta TV." controls={<Badge variant={BADGE[TV[state].tone]}>{TV[state].label}</Badge>}>
      {master && (
        <Faixa action={<Button size="sm" variant="outline" onClick={() => go("config", "chave")}>Abrir a chave geral</Button>}>
          A chave geral está ligada em “{MODE[master].name}” e vale por cima do filtro desta TV.
        </Faixa>
      )}
      <Grade>
        <Secao name="Filtro" about={master ? "Fica guardado e volta a valer quando a chave geral desligar." : "O que o Pipa faz quando um vídeo começa."}>
          <Modos label={`Filtro da TV ${tv}`} value={ownMode(p.settings, tv)} onChange={(m) => p.mode(tv, m)} />
        </Secao>
        <Secao name="Conexão" about={TV[state].text || beat?.title}>
          <Linha name="Estado"><Dado>{TV[state].label}</Dado></Linha>
          <Linha name="Perfil do YouTube"><Dado>{!beat || ["off", "away"].includes(state) ? "Não informado" : beat.for_kids ? "Infantil" : "Normal"}</Dado></Linha>
          <Linha name="Controle da TV" about="Necessário para pausar no perfil infantil."><Dado>{!beat ? "Não informado" : beat.remote ? "Autorizado" : "Não autorizado"}</Dado></Linha>
          <Linha name="Assistido em 7 dias"><Dado>{spell(total(between(seen, today - 6, today)))}</Dado></Linha>
        </Secao>
      </Grade>
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="font-display text-xl font-medium">Canais nesta TV</h2>
          <p className="text-sm text-muted-foreground">A escolha daqui vence a regra geral, só nesta TV.</p>
        </div>
        <DataTable columns={columnsOf(p, tv)} data={rows} loading={!p.past} searchable searchPlaceholder="Buscar canal" pageSize={10} emptyTitle="Nenhum canal ainda" emptyDescription="Os canais aparecem aqui depois que passam nesta TV." />
      </section>
    </Pagina>
  );
}

const Dado = ({ children }: { children: string }) => <span className="text-sm text-muted-foreground">{children}</span>;

/** Os canais vistos nesta TV e os que têm regra só dela. */
function rowsOf(p: Pipa, tv: string, seen: Parameters<typeof byChannel>[0]): Row[] {
  const { choices } = p.settings;
  const seenHere = byChannel(seen).filter((c) => c.id);
  const others = choices.filter((c) => c.tv === tv && !seenHere.some((s) => s.id === c.channel_id)).map((c) => ({ id: c.channel_id, name: c.channel, ms: 0 }));
  return [...seenHere, ...others].map((c) => ({
    id: c.id, name: c.name, ms: c.ms,
    own: choices.find((o) => o.channel_id === c.id && o.tv === tv)?.choice ?? "none",
    general: (choices.find((o) => o.channel_id === c.id && !o.tv)?.choice ?? "") as Rule,
  }));
}

function columnsOf(p: Pipa, tv: string): ColumnDef<Row, unknown>[] {
  return [
    { id: "canal", header: "Canal", accessorFn: (r) => r.name, cell: ({ row: { original: r } }) => <span className="text-sm font-medium">{r.name}</span> },
    { id: "tempo", header: "Tempo total", accessorFn: (r) => r.ms, enableGlobalFilter: false, cell: ({ row: { original: r } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{spell(r.ms)}</span> },
    { id: "geral", header: "Em todas as TVs", accessorFn: (r) => r.general, enableGlobalFilter: false, cell: ({ row: { original: r } }) => <span className="text-xs text-muted-foreground">{r.general ? RULE[r.general] : "Sem regra"}</span> },
    {
      id: "regra", header: "Só nesta TV", accessorFn: (r) => r.own, enableGlobalFilter: false,
      cell: ({ row: { original: r } }) => (
        <Escolha
          label={`${r.name} na TV ${tv}`} value={r.own}
          onChange={(what) => { if (what === "none") p.forget(tv, r.id); else if (what !== "swap") p.choose({ tv, channel_id: r.id, channel: r.name, choice: what }); }}
          options={[["none", "Igual às outras"], ["allow", "Liberar"], ["block", "Bloquear"], ...(r.own === "swap" ? [["swap", "Trocado"] as [string, string]] : [])]}
        />
      ),
    },
  ];
}

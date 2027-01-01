import { AlertDialog, Badge, Button, type ColumnDef, DataTable } from "@antoniobsilva/ui";
import { useMemo, useState } from "react";
import { between, byChannel, dayOf, only, spell, total } from "../stats";
import { allowSub, go, type Pipa } from "../state";
import { MODE, ownMode, RULE, type Rule } from "../rules";
import { stateOf, TV } from "../tv";
import { Pick } from "./Filters";
import { ModePicker } from "./ModePicker";
import { Notice, PageLayout, Rows, Setting, TabPages } from "./Layout";
import { BADGE, type PageProps } from "./Board";

interface Row { id: string; name: string; ms: number; own: string; general: Rule }

/** The settings of one TV, leaving the others alone. */
export function TvPage({ p, tv }: PageProps & { tv: string }) {
  const state = stateOf(p.news, tv, p.at);
  const beat = p.news?.beats.find((b) => b.tv === tv);
  const today = dayOf(Date.now());
  const seen = useMemo(() => only(p.past ?? [], tv, ""), [p.past, tv]);
  const rows = useMemo(() => rowsOf(p, tv, seen), [p.settings, seen, tv]);
  const { master } = p.settings;
  const [tab, setTab] = useState("filter");
  return (
    <PageLayout name={tv} about="O que vale só nesta TV." controls={<Badge variant={BADGE[TV[state].tone]}>{TV[state].label}</Badge>}>
      {master && (
        <Notice action={<Button size="sm" variant="outline" onClick={() => go("settings", "master")}>Abrir a chave geral</Button>}>
          A chave geral está ligada em “{MODE[master].name}” e vale por cima do filtro desta TV.
        </Notice>
      )}
      {beat?.trouble && (
        <Notice action={<Button size="sm" variant="outline" onClick={() => go("tvs", allowSub(tv))}>Autorizar de novo</Button>}>
          A TV não obedeceu ao controle do Pipa. No perfil infantil, os bloqueios não estão valendo.
        </Notice>
      )}
      <TabPages value={tab} onChange={setTab} tabs={[
        { id: "filter", name: "Filtro", body: (
          <Rows>
            <div className="flex flex-col gap-4">
              <div><p className="text-sm font-medium">O que o Pipa faz quando um vídeo começa</p>{master && <p className="text-xs text-muted-foreground">Fica guardado e volta a valer quando a chave geral desligar.</p>}</div>
              <ModePicker label={`Filtro da TV ${tv}`} value={ownMode(p.settings, tv)} onChange={(m) => p.mode([tv], m)} />
            </div>
          </Rows>
        ) },
        { id: "channels", name: "Canais", body: (
          <div className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">A escolha daqui vence a regra geral, só nesta TV.</p>
            <DataTable columns={columnsOf(p, tv)} data={rows} loading={!p.past} searchable searchPlaceholder="Buscar canal" pageSize={10} emptyTitle="Nenhum canal ainda" emptyDescription="Os canais aparecem aqui depois que passam nesta TV." />
          </div>
        ) },
        { id: "link", name: "Conexão", body: (
          <Rows>
            <Setting name="Estado" about={TV[state].text || beat?.title}><Value>{TV[state].label}</Value></Setting>
            <Setting name="Perfil do YouTube"><Value>{!beat || ["off", "away"].includes(state) ? "Não informado" : beat.for_kids ? "Infantil" : "Normal"}</Value></Setting>
            <Setting name="Controle da TV" about="Necessário para pausar no perfil infantil.">{!beat || (beat.remote && !beat.trouble) ? <Value>{beat ? "Autorizado" : "Não informado"}</Value> : <Button size="sm" variant="outline" onClick={() => go("tvs", allowSub(tv))}>{beat.remote ? "Autorizar de novo" : "Autorizar"}</Button>}</Setting>
            <Setting name="Assistido em 7 dias"><Value>{spell(total(between(seen, today - 6, today)))}</Value></Setting>
            <Setting name="Desvincular" about="O histórico e as regras ficam guardados."><Unlink tv={tv} /></Setting>
          </Rows>
        ) },
      ]} />
    </PageLayout>
  );
}

const Value = ({ children }: { children: string }) => <span className="text-sm text-muted-foreground">{children}</span>;

/** The channels watched on this TV and those with a rule only here. */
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
    { id: "channel", header: "Canal", accessorFn: (r) => r.name, cell: ({ row: { original: r } }) => <span className="text-sm font-medium">{r.name}</span> },
    { id: "time", header: "Tempo total", accessorFn: (r) => r.ms, enableGlobalFilter: false, cell: ({ row: { original: r } }) => <span className="whitespace-nowrap font-mono text-xs tabular-nums">{spell(r.ms)}</span> },
    { id: "general", header: "Em todas as TVs", accessorFn: (r) => r.general, enableGlobalFilter: false, cell: ({ row: { original: r } }) => <span className="text-xs text-muted-foreground">{r.general ? RULE[r.general] : "Sem regra"}</span> },
    {
      id: "rule", header: "Só nesta TV", accessorFn: (r) => r.own, enableGlobalFilter: false,
      cell: ({ row: { original: r } }) => (
        <Pick
          label={`${r.name} na TV ${tv}`} value={r.own}
          onChange={(what) => { if (what === "none") p.forget(tv, r.id); else if (what !== "swap") p.choose({ tv, channel_id: r.id, channel: r.name, choice: what }); }}
          options={[["none", "Igual às outras"], ["allow", "Liberar"], ["block", "Bloquear"], ...(r.own === "swap" ? [["swap", "Trocado"] as [string, string]] : [])]}
        />
      ),
    },
  ];
}

function Unlink({ tv }: { tv: string }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild><Button size="sm" variant="outline">Desvincular</Button></AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Title>Desvincular a TV {tv}?</AlertDialog.Title>
          <AlertDialog.Description>Ela deixa de ser acompanhada, e nada mais é bloqueado nela. O histórico e as regras ficam guardados, e você pode vincular de novo com o mesmo nome.</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>Manter</AlertDialog.Cancel>
          <Button variant="destructive" onClick={() => { window.pipa.ask({ act: "unlink", tv }); window.pipa.save({ page: "tvs", sub: "", tv: "" }); }}>Desvincular</Button>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

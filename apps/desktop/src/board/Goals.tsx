import { AlertDialog, Badge, type BadgeVariant, Button, type ColumnDef, DataTable, Drawer, Empty, FunnelChart, Progress, RadioGroup, Select, Skeleton, Switch } from "@antoniobsilva/ui";
import { type ReactNode, useMemo, useState } from "react";
import { amountOf, funnel, type Goal, keptOf, type Kind, KINDS, measure, scopeOf, standing, type State } from "../goals";
import { within } from "../habits";
import type { Pipa, Shell } from "../state";
import { byChannel, only, spell } from "../stats";
import type { PageProps } from "./Board";
import { drawn } from "./Charts";
import { Pick, ProfilePick, PROFILES, SpanPick } from "./Filters";
import { Rows, Setting } from "./Layout";

const STATE: Record<State, { name: string; badge: BadgeVariant; tone: "primary" | "success" | "warning" | "destructive" }> = {
  ok: { name: "Dentro", badge: "success", tone: "success" }, near: { name: "No limite", badge: "warning", tone: "warning" }, over: { name: "Passou", badge: "destructive", tone: "destructive" },
  open: { name: "Em andamento", badge: "secondary", tone: "primary" }, met: { name: "Cumprida", badge: "success", tone: "success" },
};
const ALL = "all";
export const newGoal = (): Goal => ({ id: crypto.randomUUID(), kind: "day", amount: KINDS.day.first, tv: "", profile: "" });

/** What was agreed at home and how it goes. It only measures. */
export function Goals({ p, shell, edit }: PageProps & { edit: (g: Goal) => void }) {
  const [marking, setMarking] = useState(false);
  const now = Date.now();
  const all = p.past ?? [];
  const { goals, useful } = shell;
  const stages = funnel(within(only(all, shell.tv, shell.profile), shell.span, now), goals, useful, shell.agreed);
  const marked = useful.length === 1 ? "1 canal marcado" : `${useful.length} canais marcados`;
  const key = shell.key === "ok" ? "Educação e Ciência do YouTube já contam." : "Com a chave do YouTube, as categorias Educação e Ciência também contam.";

  if (!goals.length) return (
    <Empty title="Nenhuma meta ainda" description="Combine um limite de tela, um teto de Shorts ou uma parte educativa. O Pipa mede e avisa; ele não bloqueia nada por causa de uma meta." action={<Button onClick={() => edit(newGoal())}>Criar a primeira meta</Button>} />
  );
  return (
    <div className="flex flex-col gap-6">
      <Rows>
        {goals.map((g) => {
          if (!p.past) return <div key={g.id}><Skeleton className="h-16 w-full" /></div>;
          const progress = measure(g, all, now, useful);
          const kept = keptOf(g, all, now);
          const { name, badge, tone } = STATE[progress.state];
          return (
            <div key={g.id} className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0"><p className="text-sm font-medium">{KINDS[g.kind].name}: {amountOf(g.kind, g.amount)}</p><p className="text-xs text-muted-foreground">{scopeOf(g)}</p></div>
                <span className="flex shrink-0 items-center gap-3"><Badge variant={badge}>{name}</Badge><Button variant="outline" size="sm" aria-label={`Editar ${KINDS[g.kind].name}`} onClick={() => edit(g)}>Editar</Button></span>
              </div>
              <Progress aria-label={`${KINDS[g.kind].name}: ${standing(g, progress)}`} value={progress.part * 100} tone={tone} />
              <p className="flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground"><span className="text-foreground">{standing(g, progress)}</span>{!!kept?.days && <span>Nos últimos 7 dias, {kept.kept} de {kept.days} com tela ficaram dentro</span>}</p>
            </div>
          );
        })}
      </Rows>
      {stages.length > 2 ? <section aria-label="Tempo nas metas" className="flex flex-col gap-4">
        <div className="flex flex-wrap justify-end gap-2"><ProfilePick shell={shell} /><SpanPick shell={shell} /></div>
        <FunnelChart
          key={drawn(!p.past, stages[0].ms > 0)}
          title="Quanto do tempo seguiu o combinado" hintLabel="Passe ou foque em uma etapa" emptyLabel="Nada neste período" loading={!p.past} conversionBase="first" className="relative overflow-hidden"
          stages={stages[0].ms ? stages.map((s) => ({ id: s.id, label: s.label, value: s.ms, formattedValue: spell(s.ms) })) : []}
          caption="Cada etapa é uma parte da anterior. O percentual é sobre todo o tempo assistido no período escolhido."
        />
      </section> : <Empty compact title="O funil aparece com duas metas ou mais" description="Junte um limite de tempo com um de horário, de repetição ou de conteúdo educativo." />}
      <Rows>
        <Setting name="Avisar pelo Windows" about="Uma vez ao chegar perto do limite e outra ao passar. O aviso aparece neste computador, não na TV."><Switch aria-label="Avisar pelo Windows" checked={shell.notices} onCheckedChange={(notices: boolean) => window.pipa.save({ notices })} /></Setting>
        <Setting name="Canais educativos" about={`${useful.length ? marked : "Nenhum canal marcado"}. ${key}`}><Button variant="outline" onClick={() => setMarking(true)}>Escolher</Button></Setting>
      </Rows>
      <UsefulChannels p={p} shell={shell} open={marking} close={() => setMarking(false)} />
    </div>
  );
}

const Field = ({ name, children }: { name: string; children: ReactNode }) => <div className="flex flex-col gap-2"><p className="text-sm font-medium">{name}</p>{children}</div>;

/** Creates a goal or changes one. Nothing is kept before "Salvar". */
export function GoalEditor({ p, shell, goal, close }: { p: Pipa; shell: Shell; goal: Goal; close: () => void }) {
  const [draft, setDraft] = useState(goal);
  const old = shell.goals.some((g) => g.id === goal.id);
  const tvs = p.news?.tvs ?? [];
  const save = (goals: Goal[]) => { window.pipa.save({ goals }); close(); };
  const label = { night: "Hora de dormir", useful: "Pelo menos", again: "No máximo", pause: "Tempo seguido", day: "No máximo", week: "No máximo", shorts: "No máximo" }[draft.kind];
  return (
    <Drawer.Root open onOpenChange={(on: boolean) => { if (!on) close(); }}>
      <Drawer.Content side="right">
        <Drawer.Header>
          <Drawer.Title>{old ? "Editar meta" : "Nova meta"}</Drawer.Title>
          <Drawer.Description>O Pipa mede e avisa. A TV continua como está.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body className="flex flex-col gap-6">
          <Field name="O que combinar">
            <RadioGroup.Root aria-label="O que combinar" value={draft.kind} onValueChange={(kind: string) => setDraft({ ...draft, kind: kind as Kind, amount: KINDS[kind as Kind].first })}>
              {Object.entries(KINDS).map(([id, k]) => <RadioGroup.Item key={id} value={id} label={k.name} description={k.about} />)}
            </RadioGroup.Root>
          </Field>
          <Field name={label}>
            <Select.Root value={String(draft.amount)} onValueChange={(v: string) => setDraft({ ...draft, amount: Number(v) })}>
              <Select.Trigger aria-label={label}><Select.Value /></Select.Trigger>
              <Select.Content>{KINDS[draft.kind].amounts.map((n) => <Select.Item key={n} value={String(n)}>{amountOf(draft.kind, n)}</Select.Item>)}</Select.Content>
            </Select.Root>
            {draft.kind === "night" && <p className="text-xs text-muted-foreground">As telas desligam 1 hora antes.</p>}
          </Field>
          <Field name="Perfil do YouTube"><Pick label="Perfil do YouTube" value={draft.profile || ALL} onChange={(v) => setDraft({ ...draft, profile: (v === ALL ? "" : v) as Goal["profile"] })} options={PROFILES} /></Field>
          {tvs.length > 1 && (
            <Field name="TV">
              <Select.Root value={draft.tv || ALL} onValueChange={(v: string) => setDraft({ ...draft, tv: v === ALL ? "" : v })}>
                <Select.Trigger aria-label="TV"><Select.Value /></Select.Trigger>
                <Select.Content><Select.Item value={ALL}>Todas as TVs, somadas</Select.Item>{tvs.map((tv) => <Select.Item key={tv} value={tv}>{tv}</Select.Item>)}</Select.Content>
              </Select.Root>
            </Field>
          )}
        </Drawer.Body>
        <Drawer.Footer className="justify-between">
          {old ? <Remove name={KINDS[goal.kind].name} onYes={() => save(shell.goals.filter((g) => g.id !== goal.id))} /> : <Button variant="outline" onClick={close}>Cancelar</Button>}
          <Button onClick={() => save(old ? shell.goals.map((g) => (g.id === draft.id ? draft : g)) : [...shell.goals, draft])}>Salvar</Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer.Root>
  );
}

function Remove({ name, onYes }: { name: string; onYes: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild><Button variant="outline">Remover</Button></AlertDialog.Trigger>
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Title>Remover a meta “{name}”?</AlertDialog.Title>
          <AlertDialog.Description>O Pipa deixa de medir e de avisar sobre ela. O histórico continua igual.</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>Manter</AlertDialog.Cancel>
          <AlertDialog.Action variant="destructive" onClick={onYes}>Remover</AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

interface Row { id: string; name: string; ms: number }

/** Which of the channels already watched count as educational. */
function UsefulChannels({ p, shell, open, close }: { p: Pipa; shell: Shell; open: boolean; close: () => void }) {
  const rows = useMemo(() => byChannel(p.past ?? []).filter((c) => c.id), [p.past]);
  const mark = (id: string, on: boolean) => window.pipa.save({ useful: on ? [...shell.useful, id] : shell.useful.filter((c) => c !== id) });
  const columns: ColumnDef<Row, unknown>[] = [
    { id: "channel", header: "Canal", accessorFn: (r) => r.name, cell: ({ row: { original: r } }) => <><p className="text-sm font-medium">{r.name}</p><p className="text-xs text-muted-foreground">{spell(r.ms)}</p></> },
    { id: "useful", header: "Educativo", accessorFn: (r) => shell.useful.includes(r.id), enableGlobalFilter: false, cell: ({ row: { original: r } }) => <Switch aria-label={`${r.name} é educativo`} checked={shell.useful.includes(r.id)} onCheckedChange={(on: boolean) => mark(r.id, on)} /> },
  ];
  return (
    <Drawer.Root open={open} onOpenChange={(on: boolean) => { if (!on) close(); }}>
      <Drawer.Content side="right">
        <Drawer.Header>
          <Drawer.Title>Canais educativos</Drawer.Title>
          <Drawer.Description>Todo vídeo dos canais marcados conta como educativo.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body><DataTable columns={columns} data={rows} loading={!p.past} searchable searchPlaceholder="Buscar canal" pageSize={8} emptyTitle="Nenhum canal ainda" emptyDescription="Os canais aparecem aqui depois que passam em uma TV." /></Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}

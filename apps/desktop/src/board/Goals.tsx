import { AlertDialog, Badge, type BadgeVariant, Button, type ColumnDef, DataTable, Drawer, Empty, FunnelChart, Progress, RadioGroup, Select, Skeleton, Switch } from "@antoniobsilva/ui";
import { type ReactNode, useMemo, useState } from "react";
import { amountOf, canTell, funnel, type Goal, keptOf, type Kind, KINDS, measure, morningAfter, scopeOf, standing, type State } from "../goals";
import { within } from "../habits";
import { modeOf } from "../rules";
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

/** Where a goal that acts cannot pause anything, and why. `all` when that is everywhere. */
function outOfReach(p: Pipa, g: Goal) {
  const tvs = (p.news?.tvs ?? []).filter((tv) => !g.tv || g.tv === tv);
  const mute = tvs.filter((tv) => modeOf(p.settings, tv) === "record");
  const kids = g.profile === "normal" ? [] : (p.news?.beats ?? []).filter((b) => tvs.includes(b.tv) && !mute.includes(b.tv) && b.for_kids && !b.remote).map((b) => b.tv);
  const list = (names: string[]) => `${names.length > 1 ? "nas TVs" : "na TV"} ${new Intl.ListFormat("pt-BR").format(names)}`;
  const why = [
    mute.length && (p.settings.master === "record" ? "Não pausa nenhuma TV: a chave geral está em Só gravar." : `Não pausa ${list(mute)}: o filtro está em Só gravar.`),
    kids.length && `Não pausa o perfil infantil ${list(kids)}: falta autorizar o controle.`,
  ].filter(Boolean).join(" ");
  return { why, all: mute.length + kids.length >= tvs.length };
}

/** What was agreed at home and how it goes. */
export function Goals({ p, shell, edit }: PageProps & { edit: (g: Goal) => void }) {
  const [marking, setMarking] = useState(false);
  const now = Date.now();
  const all = p.past ?? [];
  const { goals, useful } = shell;
  const stages = funnel(within(only(all, shell.tv, shell.profile), shell.span, now), goals, useful, shell.agreed);
  const marked = useful.length === 1 ? "1 canal marcado" : `${useful.length} canais marcados`;
  const key = shell.key === "ok" ? "Educação e Ciência do YouTube já contam." : "Com a chave do YouTube, as categorias Educação e Ciência também contam.";

  if (!goals.length) return (
    <Empty title="Nenhuma meta ainda" description="Combine um limite de tela, um teto de Shorts ou uma parte educativa. O Pipa mede e avisa. Se você quiser, também pausa a TV." action={<Button onClick={() => edit(newGoal())}>Criar a primeira meta</Button>} />
  );
  return (
    <div className="flex flex-col gap-6">
      <Rows>
        {goals.map((g) => {
          if (!p.past) return <div key={g.id}><Skeleton className="h-16 w-full" /></div>;
          const progress = measure(g, all, now, useful);
          const kept = keptOf(g, all, now);
          const { name, badge, tone } = STATE[progress.state];
          const free = !!g.acts && shell.freed[g.id] > now;
          const missing = g.acts && !free ? outOfReach(p, g) : null;
          const holding = shell.holding.includes(g.id) && !missing?.all;
          const letGo = (until: number) => window.pipa.save({ freed: { ...Object.fromEntries(Object.entries(shell.freed).filter(([, t]) => t > now)), [g.id]: until } });
          return (
            <div key={g.id} className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0"><p className="text-sm font-medium">{KINDS[g.kind].name}: {amountOf(g.kind, g.amount)}</p><p className="text-xs text-muted-foreground">{scopeOf(g)}. {!g.acts ? "Só mede." : free ? "Sem pausar a TV até as 6h." : "Pausa a TV."}</p></div>
                <span className="flex shrink-0 flex-wrap items-center justify-end gap-3">{holding ? <Badge variant="destructive">Pausando</Badge> : <Badge variant={badge}>{name}</Badge>}{holding && <Button variant="outline" size="sm" onClick={() => letGo(morningAfter(now))}>Liberar hoje</Button>}{free && <Button variant="outline" size="sm" onClick={() => letGo(0)}>Voltar a pausar</Button>}<Button variant="outline" size="sm" aria-label={`Editar ${KINDS[g.kind].name}`} onClick={() => edit(g)}>Editar</Button></span>
              </div>
              <Progress aria-label={`${KINDS[g.kind].name}: ${standing(g, progress)}`} value={progress.part * 100} tone={tone} />
              <p className="flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground"><span className="text-foreground">{standing(g, progress)}</span>{!!kept?.days && <span>Nos últimos 7 dias, {kept.kept} de {kept.days} com tela ficaram dentro</span>}</p>
              {missing?.why && <p className="text-xs text-warning">{missing.why}</p>}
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
        <Setting name="Avisar pelo Windows" about="Uma vez ao chegar perto do limite e outra ao passar. Vale também para os alertas, e aparece neste computador, não na TV."><Switch aria-label="Avisar pelo Windows" checked={shell.notices} onCheckedChange={(notices: boolean) => window.pipa.save({ notices })} /></Setting>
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
  const able = draft.kind !== "useful" || canTell(p.past ?? [], shell.useful);
  const missing = draft.acts && able ? outOfReach(p, draft).why : "";
  const save = (goals: Goal[]) => { window.pipa.save({ goals }); close(); };
  const label = { night: "Hora de dormir", useful: "Pelo menos", again: "No máximo", pause: "Tempo seguido", day: "No máximo", week: "No máximo", shorts: "No máximo" }[draft.kind];
  return (
    <Drawer.Root open onOpenChange={(on: boolean) => { if (!on) close(); }}>
      <Drawer.Content side="right">
        <Drawer.Header>
          <Drawer.Title>{old ? "Editar meta" : "Nova meta"}</Drawer.Title>
          <Drawer.Description>O Pipa mede e avisa. Ele só pausa a TV se você ligar isso abaixo.</Drawer.Description>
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
          <div className="flex flex-col gap-2 border-t border-border pt-6">
            <Setting name="Pausar a TV" about={able ? KINDS[draft.kind].act : "Antes, marque algum canal como educativo ou adicione a chave do YouTube."}><Switch aria-label="Pausar a TV" disabled={!able} checked={able && !!draft.acts} onCheckedChange={(acts: boolean) => setDraft({ ...draft, acts })} /></Setting>
            {missing && <p className="text-xs text-warning">{missing}</p>}
          </div>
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
          <AlertDialog.Description>O Pipa deixa de medir, de avisar e de pausar a TV por ela. O histórico continua igual.</AlertDialog.Description>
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

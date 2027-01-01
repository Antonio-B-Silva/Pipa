import { BarListChart, Chart, FunnelChart, HeatmapChart, Table } from "@antoniobsilva/ui";
import type { ReactNode } from "react";
import { CHANGES, changes, detail, foundVideos, placeOf, type Watch } from "../alerts";
import { Figure, Figures, HOURS, minutes, WEEK } from "../board/Charts";
import { amountOf, funnel, type Goal, KINDS, scopeOf } from "../goals";
import { bars, datesOf, fullDate, type GoalLine, goalLines, inScope, type Job, PROFILE_NAMES } from "../report";
import { titleOf } from "../state";
import { byChannel, byHour, cut, dayOf, type Entry, hourOf, only, spell, total } from "../stats";

/** What the report takes from the preferences. */
export interface Agreed extends Watch { goals: Goal[]; useful: string[]; agreed: [number, number] | null; sudden: boolean }

const NOTHING = "Nada neste período";
const count = (n: number, one: string, many: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? one : many}`;
const Number = ({ children }: { children: ReactNode }) => <p className="font-display text-2xl leading-none tabular-nums">{children}</p>;

/** Blocks, not flex: only between them can the paper keep a title with what follows. */
function Part({ name, about, children }: { name: string; about?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="break-inside-avoid break-after-avoid"><h2 className="font-display text-lg font-medium">{name}</h2>{about && <p className="text-xs text-muted-foreground">{about}</p>}</div>
      {children}
    </section>
  );
}

/** A plain table, which breaks between pages and repeats its header. */
function List({ heads, rows }: { heads: string[]; rows: { id: string; cells: ReactNode[] }[] }) {
  return (
    <Table.Root bordered={false} className="w-full text-xs">
      <Table.Header><Table.Row>{heads.map((h) => <Table.Head key={h}>{h}</Table.Head>)}</Table.Row></Table.Header>
      <Table.Body>{rows.map((r) => <Table.Row key={r.id} className="break-inside-avoid">{r.cells.map((c, i) => <Table.Cell key={heads[i]} className={`align-top ${i ? "whitespace-nowrap" : "w-full"}`}>{c}</Table.Cell>)}</Table.Row>)}</Table.Body>
    </Table.Root>
  );
}

const Two = ({ top, below }: { top: ReactNode; below: ReactNode }) => <><span className="block font-medium">{top}</span><span className="block text-muted-foreground">{below}</span></>;

/** How a goal went, in words. */
function outcome({ goal, rounds, done, kept }: GoalLine) {
  const week = goal.kind === "week" || goal.kind === "useful";
  if (!rounds.length) return week ? "Nenhuma semana terminou no período" : "Nada assistido no período";
  if (!done) return "Ainda em andamento";
  return week ? `${kept} de ${count(done, "semana", "semanas")}` : `${kept} de ${count(done, "dia com tela", "dias com tela")}`;
}

/** The whole report, for the preview and for the paper. `most` shortens the list of videos. */
export function Report({ job, past, prefs, now, most = Infinity }: { job: Job; past: Entry[]; prefs: Agreed; now: number; most?: number }) {
  const all = inScope(past, job);
  const whole = total(all);
  const days = new Set(all.map((e) => dayOf(e.started_ms))).size;
  const { by, list } = bars(all, job.first, job.last);
  const hours = byHour(all);
  const lines = job.goals ? goalLines(prefs.goals, past, job, now, prefs.useful) : [];
  const stages = funnel(all, lines.map((l) => l.goal), prefs.useful, prefs.agreed);
  const words = job.alerts ? foundVideos(all, prefs) : [];
  const odd = job.alerts && prefs.sudden ? changes(only(past, job.tv, job.profile), job.first, job.last) : [];
  const when = (e: Entry) => `${fullDate(dayOf(e.started_ms))}, ${hourOf(e.started_ms)}`;

  return (
    <article aria-label="Relatório" className="@container space-y-6">
      <header className="flex flex-col gap-1 border-b border-border pb-4">
        <h1 className="font-display text-2xl font-medium tracking-tight">O YouTube na TV</h1>
        <p className="text-sm">{datesOf(job)}</p>
        <p className="text-xs text-muted-foreground">{job.tv ? `TV ${job.tv}` : "Todas as TVs"}. {PROFILE_NAMES[job.profile]}. Conta só o YouTube das TVs vinculadas, com o computador ligado.</p>
      </header>

      <Figures>
        <Figure name="Tempo de tela" loading={false}><Number>{spell(whole)}</Number></Figure>
        <Figure name="Média por dia com tela" loading={false}><Number>{spell(days ? whole / days : 0)}</Number></Figure>
        <Figure name="Dias com tela" loading={false}><Number>{days} de {job.last - job.first + 1}</Number></Figure>
        <Figure name="Vídeos" loading={false}><Number>{all.length.toLocaleString("pt-BR")}</Number></Figure>
        <Figure name="Tempo em Shorts" loading={false}><Number>{spell(total(all.filter((e) => e.short)))}</Number></Figure>
        <Figure name="Cortados pelo Pipa" loading={false}><Number>{cut(all)}</Number></Figure>
      </Figures>

      {whole > 0 && <>
        <div className="break-inside-avoid"><Chart key={`${job.first} ${job.last}`} title={`Tempo de tela por ${by}`} hintLabel="" height={160} formatValue={(m) => spell(m * 6e4, true)} showValues={list.length <= 10} data={list.map((b) => ({ label: b.label, value: minutes(b.ms) }))} /></div>
        <div className="break-inside-avoid"><Part name="Horários" about="Minutos em cada hora da semana.">
          {/* Smaller, or the last hours of the day would not fit on the paper. */}
          <div className="[zoom:0.82]"><HeatmapChart variant="plain" className="[&>div:first-child]:hidden" minLabel="Menos" maxLabel="Mais" rows={WEEK} columns={HOURS} formatValue={(m) => spell(m * 6e4)} cells={hours.flatMap((row, d) => row.map((ms, h) => ({ row: WEEK[d], col: HOURS[h], value: minutes(ms) })))} /></div>
        </Part></div>
        <div className="break-inside-avoid"><Part name="Canais mais vistos"><BarListChart variant="plain" emptyLabel={NOTHING} formatValue={(ms) => spell(ms)} items={byChannel(all).filter((c) => c.ms > 0).slice(0, 10).map((c) => ({ id: c.id || "none", label: c.name, value: c.ms, note: count(c.videos, "vídeo", "vídeos") }))} /></Part></div>
      </>}

      {job.goals && (
        <div className="break-inside-avoid"><Part name="Metas" about="Medidas pelo que está combinado hoje. Cada semana conta no período em que termina, e o dia ou a semana em curso só entra se já passou do limite.">
          {lines.length ? <List heads={["Meta", "Combinado", "Cumprida em"]} rows={lines.map((l) => ({ id: l.goal.id, cells: [<Two key="m" top={KINDS[l.goal.kind].name} below={scopeOf(l.goal)} />, amountOf(l.goal.kind, l.goal.amount), outcome(l)] }))} /> : <p className="text-sm text-muted-foreground">Nenhuma meta para esta escolha.</p>}
        </Part></div>
      )}
      {whole > 0 && stages.length > 2 && <div className="break-inside-avoid"><FunnelChart key={`${job.first} ${job.last}`} title="Quanto do tempo seguiu o combinado" hintLabel="" conversionBase="first" className="relative overflow-hidden" stages={stages.map((s) => ({ id: s.id, label: s.label, value: s.ms, formattedValue: spell(s.ms) }))} caption="Cada etapa é uma parte da anterior. O percentual é sobre todo o tempo do período." /></div>}

      {job.alerts && (
        <Part name="Alertas" about="Pistas para uma conversa: uma palavra no título não diz tudo.">
          {words.length > 0 && <List heads={["Vídeo", "Palavra", "Última vez", "Assistido"]} rows={words.map(({ e, word, times, ms }) => ({ id: e.video_id, cells: [<Two key="v" top={titleOf(e)} below={e.channel || "Canal não informado"} />, word, when(e), <Two key="t" top={spell(ms)} below={count(times, "vez", "vezes")} />] }))} />}
          {odd.length > 0 && <List heads={["Mudança brusca", "Onde", "Dia"]} rows={odd.map((c) => ({ id: `${c.day} ${c.kind} ${placeOf(c)}`, cells: [<Two key="c" top={CHANGES[c.kind]} below={detail(c)} />, placeOf(c), fullDate(c.day)] }))} />}
          {!words.length && !odd.length && <p className="text-sm text-muted-foreground">Nenhum alerta neste período.</p>}
        </Part>
      )}

      {job.videos && (
        <Part name="Lista de vídeos" about={all.length > most ? `Aqui aparecem os ${most} mais recentes. O arquivo leva os ${all.length.toLocaleString("pt-BR")}.` : undefined}>
          {all.length ? <List heads={["Vídeo", "TV", "Quando", "Assistido"]} rows={all.slice(0, most).map((e) => ({ id: `${e.tv} ${e.started_ms}`, cells: [<Two key="v" top={titleOf(e)} below={[e.channel || "Canal não informado", e.short && "Short", e.note && "cortado pelo Pipa"].filter(Boolean).join(" · ")} />, e.tv, when(e), spell(e.watched_ms)] }))} /> : <p className="text-sm text-muted-foreground">{NOTHING}.</p>}
        </Part>
      )}
    </article>
  );
}

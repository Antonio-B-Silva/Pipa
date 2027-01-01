import { Badge, BarListChart, Button, Chip, DonutChart, Drawer, Empty, Select, SlidingNumber, Switch } from "@antoniobsilva/ui";
import { ChecklistIcon, PlusIcon } from "@antoniobsilva/icons";
import { type ReactNode, useState } from "react";
import { categoryOf } from "../categories";
import { glances, inARow, newcomers, outside, repeated, sessions, type Span, startOf, themes, timeBy, within } from "../habits";
import type { Goal } from "../goals";
import { METRICS, type Metric } from "../metrics";
import { Duration } from "../shared";
import { go, type Shell } from "../state";
import { byChannel, byHour, cut, dayName, dayOf, hourOf, only, spell, spellShort, total } from "../stats";
import type { PageProps } from "./Board";
import { Figure, Figures, Hours, percent, Reached } from "./Charts";
import { ProfilePick, SpanPick } from "./Filters";
import { Alerts } from "./Alerts";
import { GoalEditor, Goals, newGoal } from "./Goals";
import { FIRST_CHOICE, PeriodPick, Reports } from "./Reports";
import { Grid, Notice, PageLayout, Section, Setting, TabPages } from "./Layout";
import { VideoCell } from "./VideoCell";

const MEANS: Record<Span, string> = { 0: "na última hora", 1: "hoje", 7: "em 7 dias", 30: "em 30 dias", 90: "em 90 dias" };
const NOTHING = "Nada neste período";
const Count = ({ n }: { n: number }) => <p className="font-display text-3xl leading-none tabular-nums"><SlidingNumber number={n} /></p>;

/** How the watching goes, for whoever looks after it, and what was agreed about it. */
export function ParentalPage(props: PageProps) {
  const { shell } = props;
  const [picking, setPicking] = useState(false);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [choice, setChoice] = useState(FIRST_CHOICE);
  const tab = ["goals", "alerts", "reports"].find((id) => id === shell.sub) ?? "overview";
  return (
    <PageLayout
      name="Controle parental" about={tab === "goals" ? "O que foi combinado em casa e como está indo." : tab === "reports" ? "O que foi visto, para ler, imprimir ou abrir em uma planilha." : tab === "alerts" ? `O que pode merecer uma conversa, ${MEANS[shell.span]}.` : `Como o YouTube das TVs foi usado ${MEANS[shell.span]}.`}
      controls={tab === "goals" ? <Button size="sm" leadingIcon={<PlusIcon className="size-4" />} onClick={() => setGoal(newGoal())}>Nova meta</Button> : <>
        <ProfilePick shell={shell} />
        {tab === "reports" ? <PeriodPick value={choice.period} onChange={(period) => setChoice({ ...choice, period })} /> : <SpanPick shell={shell} />}
        {tab === "overview" && <Button variant="outline" size="sm" leadingIcon={<ChecklistIcon className="size-4" />} onClick={() => setPicking(true)}>Escolher métricas</Button>}
      </>}
    >
      <TabPages value={tab} onChange={(id) => go("parental", id)} tabs={[
        { id: "overview", name: "Visão geral", body: <Overview {...props} /> },
        { id: "goals", name: "Metas", body: <Goals {...props} edit={setGoal} /> },
        { id: "alerts", name: "Alertas", body: <Alerts {...props} /> },
        { id: "reports", name: "Relatórios", body: <Reports {...props} choice={choice} choose={setChoice} /> },
      ]} />
      <MetricPicker shell={shell} open={picking} close={() => setPicking(false)} />
      {goal && <GoalEditor key={goal.id} p={props.p} shell={shell} goal={goal} close={() => setGoal(null)} />}
    </PageLayout>
  );
}

/** Each person picks what to see. */
function Overview({ p, shell, open }: PageProps) {
  const now = Date.now();
  const today = dayOf(now);
  const loading = !p.past;
  const ever = only(p.past ?? [], shell.tv, shell.profile);
  const all = within(ever, shell.span, now);
  const whole = total(all);
  const on = (m: Metric) => shell.metrics.includes(m);
  const hours = byHour(all);
  const sat = sessions(all);
  const fresh = newcomers(ever, startOf(shell.span, now));
  const quick = glances(all, now);
  const row = inARow(all);
  const again = repeated(all);
  const stopped = all.filter((e) => e.note);
  const words = themes(all);
  const bars = (list: { id: string; name: string; ms: number }[]) => list.slice(0, 5).map((c) => ({ id: c.id || "none", label: c.name, value: c.ms }));
  const split = (m: Metric, name: string, about: string, body: ReactNode) => on(m) && <Section key={m} name={name} about={about}>{body}</Section>;

  return (
    <div className="flex flex-col gap-6">
      {shell.keep > 0 && shell.keep < shell.span && <Notice action={<Button variant="outline" size="sm" onClick={() => go("settings", "data")}>Mudar</Button>}>O histórico guarda só {shell.keep} dias, então o trimestre fica incompleto.</Notice>}

      <Figures>
        <Figure name="Tempo de tela" loading={loading}><Duration ms={whole} className="text-3xl" /></Figure>
        {on("sessions") && <Figure name="Maior sessão" loading={loading}><Duration ms={sat[0]?.ms ?? 0} className="text-3xl" /></Figure>}
        {on("hours") && shell.agreed && <Figure name="Fora do combinado" loading={loading}><Duration ms={outside(hours, shell.agreed)} className="text-3xl" /></Figure>}
        {on("newcomers") && <Figure name="Canais novos" loading={loading}>{fresh ? <Count n={fresh.fresh.length} /> : <p className="text-sm text-muted-foreground">Falta histórico</p>}</Figure>}
        {on("pace") && <Figure name="Trocas rápidas" loading={loading}><Count n={quick.length} /></Figure>}
        {on("stopped") && <Figure name="Bloqueios" loading={loading}><Count n={cut(all)} /></Figure>}
      </Figures>

      {on("reach") && <Reached of={all} span={shell.span} loading={loading} />}
      {on("hours") && <Hours hours={hours} loading={loading}><Agreed shell={shell} /></Hours>}
      <Grid>
        {split("sessions", "Duração das sessões", "Uma pausa de mais de 30 minutos começa outra sessão.", !sat.length ? <Empty compact title={NOTHING} /> : <>
          <BarListChart variant="plain" title={`${sat.length} ${sat.length === 1 ? "sessão" : "sessões"}, em média ${spell(whole / sat.length)}`} formatValue={(ms) => spell(ms)}
            items={sat.slice(0, 5).map((s) => ({ id: `${s.tv} ${s.started_ms}`, label: `${dayName(dayOf(s.started_ms), today)}, ${hourOf(s.started_ms)}`, value: s.ms, note: `${s.tv}, ${s.videos} ${s.videos === 1 ? "vídeo" : "vídeos"}` }))} />
        </>)}
        {split("tvs", "Por TV", "Onde o tempo foi passado.", <BarListChart variant="plain" emptyLabel={NOTHING} formatValue={(ms) => spell(ms)} items={bars(timeBy(all, (e) => e.tv).map((t) => ({ ...t, name: t.id })))} />)}
        {split("channels", "Canais e temas", "Os 5 canais mais vistos e as palavras que mais aparecem nos títulos.", <>
          <BarListChart variant="plain" emptyLabel={NOTHING} formatValue={(ms) => spell(ms)} items={bars(byChannel(all).filter((c) => c.ms > 0))} />
          {words.length > 0 && <ul aria-label="Temas" className="flex flex-wrap gap-2">{words.map((w) => <li key={w.word}><Chip>{w.word} <span className="font-mono text-xs tabular-nums text-muted-foreground">{w.videos}</span></Chip></li>)}</ul>}
        </>)}
        {split("newcomers", "Canais novos", "Nunca vistos antes deste período.", !fresh ? <Empty compact title="Ainda falta histórico" description="É preciso ter vídeos de antes do período para saber o que é novo." />
          : <BarListChart variant="plain" title={fresh.fresh.length ? `${percent(fresh.part)} do tempo foi em canais novos` : undefined} emptyLabel="Só canais já conhecidos" formatValue={(ms) => spell(ms)} items={bars(fresh.fresh)} />)}
        {split("categories", "Categorias", "A categoria que o criador deu a cada vídeo.", <Categories shell={shell} of={timeBy(all, (e) => categoryOf(e.category))} />)}
        {split("pace", "Ritmo", "Sinais de quem só rola a tela ou deixa o YouTube escolher.", <>
          <Setting name="Trocas rápidas" about="Vídeos largados em menos de 30 segundos."><Badge variant="secondary">{quick.length} de {all.length}</Badge></Setting>
          <Setting name="Um atrás do outro" about="Começaram logo que o anterior acabou. É uma estimativa: a TV não diz quem escolheu."><Badge variant="secondary">{row.length} de {all.length}</Badge></Setting>
        </>)}
        {split("repeated", "Vídeos repetidos", "Vistos 3 vezes ou mais no mesmo dia.", !again.length ? <Empty compact title="Nenhum vídeo se repetiu tanto" /> : (
          <ul className="-mx-2 flex flex-col divide-y divide-border">{again.slice(0, 4).map(({ e, times }) => <li key={e.video_id}><VideoCell e={e} note={`${times} vezes em um dia`} onClick={() => open(e)} /></li>)}</ul>
        ))}
        {split("stopped", "Tentativas bloqueadas", "O que o Pipa cortou, trocou ou pausou.", !stopped.length ? <Empty compact title="Nenhum bloqueio neste período" /> : (
          <ul className="-mx-2 flex flex-col divide-y divide-border">{stopped.slice(0, 4).map((e) => <li key={`${e.tv} ${e.started_ms}`}><VideoCell e={e} note={`${dayName(dayOf(e.started_ms), today)}, ${hourOf(e.started_ms)}`} onClick={() => open(e)} /></li>)}</ul>
        ))}
      </Grid>
    </div>
  );
}

const HOUR: [string, string][] = Array.from({ length: 24 }, (_, h) => [String(h), `${h}h`]);

/** The hours agreed at home. They only measure: nothing is blocked outside them. */
function Agreed({ shell }: { shell: Shell }) {
  const { agreed } = shell;
  const at = (i: 0 | 1, label: string) => agreed && (
    <Select.Root value={String(agreed[i])} onValueChange={(v: string) => window.pipa.save({ agreed: i ? [agreed[0], +v] : [+v, agreed[1]] })}>
      <Select.Trigger aria-label={label} className="w-24"><Select.Value /></Select.Trigger>
      <Select.Content>{HOUR.filter(([h]) => +h !== agreed[1 - i]).map(([h, name]) => <Select.Item key={h} value={h}>{name}</Select.Item>)}</Select.Content>
    </Select.Root>
  );
  return (
    <div className="border-t border-border pt-4">
      <Setting name="Horário combinado" about="Mede o tempo fora dele. Não bloqueia nada.">
        <span className="flex items-center gap-2 text-sm">{agreed && <>das {at(0, "Começa às")} às {at(1, "Termina às")}</>}<Switch aria-label="Horário combinado" checked={!!agreed} onCheckedChange={(on: boolean) => window.pipa.save({ agreed: on ? [8, 20] : null })} /></span>
      </Setting>
    </div>
  );
}

function Categories({ shell, of }: { shell: Shell; of: { id: string; ms: number }[] }) {
  if (shell.key === "none" && !of.some((c) => c.id !== categoryOf(null))) return <Empty compact title="Falta a chave do YouTube" description="Ela é gratuita e opcional." action={<Button variant="outline" size="sm" onClick={() => go("settings", "parental")}>Adicionar chave</Button>} />;
  // The ring takes five slices: four categories and the rest.
  const top = of.length > 5 ? of.slice(0, 4) : of;
  const whole = of.reduce((sum, c) => sum + c.ms, 0);
  const rest = whole - top.reduce((sum, c) => sum + c.ms, 0);
  return <DonutChart variant="plain" size={168} emptyLabel={NOTHING} totalLabel={spell(whole, true)} totalCaption="no período" slices={[...top, ...(rest > 0 ? [{ id: "Outras", ms: rest }] : [])].map((c) => ({ id: c.id, label: c.id, value: c.ms, formattedValue: spellShort(c.ms) }))} />;
}

function MetricPicker({ shell, open, close }: { shell: Shell; open: boolean; close: () => void }) {
  const toggle = (m: Metric, on: boolean) => window.pipa.save({ metrics: METRICS.map(([id]) => id).filter((id) => (id === m ? on : shell.metrics.includes(id))) });
  return (
    <Drawer.Root open={open} onOpenChange={(on: boolean) => { if (!on) close(); }}>
      <Drawer.Content side="right">
        <Drawer.Header>
          <Drawer.Title>Escolher métricas</Drawer.Title>
          <Drawer.Description>Muda só o que aparece na página. O histórico continua igual.</Drawer.Description>
        </Drawer.Header>
        <Drawer.Body className="flex flex-col gap-4">
          {METRICS.map(([id, name, about]) => <Setting key={id} name={name} about={about}><Switch aria-label={name} checked={shell.metrics.includes(id)} onCheckedChange={(on: boolean) => toggle(id, on)} /></Setting>)}
          <p className="border-t border-border pt-4 text-xs text-muted-foreground">O que foi pesquisado no YouTube não aparece aqui: a TV não informa.</p>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
}

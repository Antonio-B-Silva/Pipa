import { Badge, Button, Chart, DonutChart, DotMatrixChart, Empty, Skeleton, SlidingNumber } from "@antoniobsilva/ui";
import { Duration } from "../shared";
import { between, byChannel, byDay, byHour, cut, dateOf, dayName, dayOf, type Entry, hourOf, only, spell, spellShort, total, weekday } from "../stats";
import { go } from "../state";
import { NoVideo, NowPlaying } from "../playing";
import { midway, TV } from "../tv";
import { Figure, Figures, Hours, minutes, Reached } from "./Charts";
import { Filters } from "./Filters";
import { Grid, PageLayout, Section } from "./Layout";
import { BADGE, type PageProps } from "./Board";
import { VideoCell } from "./VideoCell";

/** The axis has little room. */
const tight = (m: number) => spell(m * 6e4, true);

export function HomePage({ p, shell, open }: PageProps) {
  const today = dayOf(Date.now());
  const first = today - shell.period + 1;
  const loading = !p.past;
  const mine = only(p.past ?? [], shell.tv, shell.profile, shell.format);
  const now = between(mine, first, today);
  const days = byDay(now, first, today);
  const whole = total(now);
  const { beat } = p;

  return (
    <PageLayout name="Início" about={new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })} controls={<Filters shell={shell} />}>

      <Section name={beat ? `Na TV ${beat.tv}` : "Agora"} aside={<Badge variant={BADGE[TV[p.state].tone]}>{p.main && !beat ? `${p.main}: ${midway(p.state)}` : TV[p.state].label}</Badge>}>
        {beat ? <NowPlaying key={beat.tv} p={p} beat={beat} wide onSwap={() => { const e = p.past?.filter((o) => o.tv === beat.tv && o.video_id === beat.video_id).at(-1); if (e) open(e, true); }} /> : <NoVideo p={p} />}
      </Section>

      <Figures>
        <Figure name="Hoje" loading={loading}><Duration ms={days.at(-1)!} className="text-3xl" /></Figure>
        <Figure name={shell.period === 7 ? "Em 7 dias" : "Em 30 dias"} loading={loading}><Duration ms={whole} className="text-3xl" /></Figure>
        <Figure name="Média por dia" loading={loading}><Duration ms={whole / shell.period} className="text-3xl" /></Figure>
        <Figure name="Cortados pelo Pipa" loading={loading}><p className="font-display text-3xl leading-none tabular-nums"><SlidingNumber number={cut(now)} /></p></Figure>
      </Figures>

      {shell.period === 7 ? (
        <Chart
          title="Tempo de tela por dia" hintLabel="Últimos 7 dias" loading={loading} showValues height={190} formatValue={tight}
          data={days.map((ms, i) => ({ label: i === 6 ? "hoje" : weekday(first + i), value: minutes(ms) }))}
        />
      ) : <Month past={byDay(mine, first - 30, first - 1)} days={days} first={first} loading={loading} />}
      <Reached of={now} span={shell.period} loading={loading} />
      <Hours hours={byHour(now)} loading={loading} />
      <Grid>
        <Channels of={byChannel(now)} whole={whole} loading={loading} />
        <Latest of={mine.slice(0, 5)} loading={loading} open={open} />
      </Grid>
    </PageLayout>
  );
}

function Month({ days, past, first, loading }: { days: number[]; past: number[]; first: number; loading: boolean }) {
  // With nothing before, comparing with zero would say that screen time exploded.
  const compare = past.some((ms) => ms > 0);
  return (
    <DotMatrixChart
      title="Tempo de tela por dia" currentLabel="Últimos 30 dias" previousLabel="30 dias anteriores" hintLabel="" loading={loading} height={220} formatValue={tight}
      data={days.map((ms, i) => ({ label: dateOf(first + i).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), value: minutes(ms), previous: compare ? minutes(past[i]) : undefined }))}
    />
  );
}

function Channels({ of, whole, loading }: { of: ReturnType<typeof byChannel>; whole: number; loading: boolean }) {
  // The ring takes five slices: four channels and the rest.
  const top = of.length > 5 ? of.slice(0, 4) : of;
  const rest = whole - top.reduce((sum, c) => sum + c.ms, 0);
  const slices = top.filter((c) => c.ms > 0).map((c) => ({ id: c.id || "none", label: c.name, value: c.ms, formattedValue: spellShort(c.ms) }));
  if (rest > 0) slices.push({ id: "others", label: "Outros canais", value: rest, formattedValue: spellShort(rest) });
  return <DonutChart title="Canais mais vistos" hintLabel="Parte do tempo total" totalLabel={spell(whole, true)} totalCaption="no período" emptyLabel="Nada neste período" size={184} loading={loading} slices={slices} />;
}

function Latest({ of, loading, open }: { of: Entry[]; loading: boolean; open: PageProps["open"] }) {
  const today = dayOf(Date.now());
  return (
    <Section name="Últimos vídeos" aside={<Button variant="ghost" size="sm" onClick={() => go("videos")}>Ver todos</Button>}>
        {loading ? <div className="flex flex-col gap-4">{[1, 2, 3, 4, 5].map((n) => <Skeleton key={n} className="h-14" />)}</div> : !of.length ? <Empty compact title="Nada por aqui ainda" description="Quando uma TV tocar algo, aparece aqui." /> : (
          <ul className="-mx-2 flex flex-col divide-y divide-border">
            {of.map((e) => <li key={`${e.tv} ${e.started_ms}`}><VideoCell e={e} note={`${dayName(dayOf(e.started_ms), today)}, ${hourOf(e.started_ms)}`} onClick={() => open(e)} /></li>)}
          </ul>
        )}
    </Section>
  );
}

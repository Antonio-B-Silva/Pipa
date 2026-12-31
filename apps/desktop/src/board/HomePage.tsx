import { Badge, Button, Card, Chart, DonutChart, DotMatrixChart, Empty, HeatmapChart, Progress, Skeleton, SlidingNumber } from "@antoniobsilva/ui";
import { type ReactNode, useState } from "react";
import { Duration } from "../shared";
import { between, byChannel, byDay, byFormat, byHour, cut, dateOf, dayName, dayOf, type Entry, hourOf, only, spell, total, weekday } from "../stats";
import { go } from "../state";
import { NoVideo, NowPlaying } from "../playing";
import { midway, TV } from "../tv";
import { Filters } from "./Filters";
import { Grid, PageLayout, Section } from "./Layout";
import { BADGE, type PageProps } from "./Board";
import { VideoCell } from "./VideoCell";

const WEEK = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const HOURS = Array.from({ length: 24 }, (_, h) => `${h}h`);
const minutes = (ms: number) => Math.floor(ms / 6e4);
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
    <PageLayout name="Início" about={new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })} controls={<Filters shell={shell} days />}>

      <Section name={beat ? `Na TV ${beat.tv}` : "Agora"} aside={<Badge variant={BADGE[TV[p.state].tone]}>{p.main && !beat ? `${p.main}: ${midway(p.state)}` : TV[p.state].label}</Badge>}>
        {beat ? <NowPlaying key={beat.tv} p={p} beat={beat} wide onSwap={() => { const e = p.past?.filter((o) => o.tv === beat.tv && o.video_id === beat.video_id).at(-1); if (e) open(e, true); }} /> : <NoVideo p={p} />}
      </Section>

      <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
        <Figure name="Hoje" loading={loading}><Duration ms={days.at(-1)!} className="text-3xl" /></Figure>
        <Figure name={shell.period === 7 ? "Em 7 dias" : "Em 30 dias"} loading={loading}><Duration ms={whole} className="text-3xl" /></Figure>
        <Figure name="Média por dia" loading={loading}><Duration ms={whole / shell.period} className="text-3xl" /></Figure>
        <Figure name="Bloqueados ou trocados" loading={loading}><p className="font-display text-3xl leading-none tabular-nums"><SlidingNumber number={cut(now)} /></p></Figure>
      </div>

      {shell.period === 7 ? (
        <Chart
          title="Tempo de tela por dia" hintLabel="Últimos 7 dias" loading={loading} showValues height={190} formatValue={tight}
          data={days.map((ms, i) => ({ label: i === 6 ? "hoje" : weekday(first + i), value: minutes(ms) }))}
        />
      ) : <Month past={byDay(mine, first - 30, first - 1)} days={days} first={first} loading={loading} />}
      {!shell.format && <Formats of={byFormat(now)} whole={whole} loading={loading} />}
      <Hours hours={byHour(now)} loading={loading} />
      <Grid>
        <Channels of={byChannel(now)} whole={whole} loading={loading} />
        <Latest of={mine.slice(0, 5)} loading={loading} open={open} />
      </Grid>
    </PageLayout>
  );
}

function Figure({ name, loading, children }: { name: string; loading: boolean; children: ReactNode }) {
  return (
    <Card.Root>
      <Card.Content className="flex h-24 flex-col justify-between p-4">
        <p className="truncate text-xs text-muted-foreground">{name}</p>
        {loading ? <Skeleton className="h-8 w-24" /> : children}
      </Card.Content>
    </Card.Root>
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

/** How the time splits between Shorts and videos. */
function Formats({ of, whole, loading }: { of: ReturnType<typeof byFormat>; whole: number; loading: boolean }) {
  const rows = [{ name: "Vídeos", ...of.video }, { name: "Shorts", ...of.short }, ...(of.unknown.ms > 0 ? [{ name: "Ainda sem formato", ...of.unknown }] : [])];
  return (
    <Section name="Vídeos e Shorts" about="Quanto do tempo foi em vídeos curtos, daqueles de rolar.">
      {loading ? <Skeleton className="h-16" /> : !whole ? <Empty compact title="Nada neste período" /> : rows.map((r) => {
        const part = Math.round((r.ms / whole) * 100);
        return (
          <div key={r.name} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-4 text-sm"><span className="font-medium">{r.name}</span><span className="font-mono text-xs tabular-nums text-muted-foreground">{spell(r.ms)} · {r.videos} {r.videos === 1 ? "vez" : "vezes"} · {part}%</span></div>
            <Progress aria-label={r.name} value={part} />
          </div>
        );
      })}
    </Section>
  );
}

function Channels({ of, whole, loading }: { of: ReturnType<typeof byChannel>; whole: number; loading: boolean }) {
  // The ring takes five slices: four channels and the rest.
  const top = of.length > 5 ? of.slice(0, 4) : of;
  const rest = whole - top.reduce((sum, c) => sum + c.ms, 0);
  const slices = top.filter((c) => c.ms > 0).map((c) => ({ id: c.id || "none", label: c.name, value: c.ms, formattedValue: spell(c.ms) }));
  if (rest > 0) slices.push({ id: "others", label: "Outros canais", value: rest, formattedValue: spell(rest) });
  return <DonutChart title="Canais mais vistos" hintLabel="Parte do tempo total" totalLabel={spell(whole, true)} totalCaption="no período" emptyLabel="Nada neste período" size={184} loading={loading} slices={slices} />;
}

function Hours({ hours, loading }: { hours: number[][]; loading: boolean }) {
  const [picked, setPicked] = useState<{ day: number; hour: number } | null>(null);
  const cells = hours.flatMap((row, day) => row.map((ms, hour) => ({ day, hour, ms })));
  const peak = cells.reduce((best, c) => (c.ms > best.ms ? c : best));
  const any = peak.ms > 0;
  const shown = picked ? { ...picked, ms: hours[picked.day][picked.hour] } : peak;
  return (
    <Section
      name="Horários mais assistidos" about="Minutos em cada hora. Toque em uma para ver o total."
      aside={any && !loading && (
        <div aria-live="polite" className="text-right">
          <p className="text-xs text-muted-foreground">{picked ? "Escolhido" : "Pico"}: <span className="font-semibold text-foreground">{WEEK[shown.day]}, das {shown.hour}h às {shown.hour + 1}h</span></p>
          <Duration ms={shown.ms} className="mt-1 justify-end text-2xl" />
        </div>
      )}
    >
      {/* The highlight above replaces the chart's small line, which would say the same. */}
      <HeatmapChart
        variant="plain" className={any ? "[&>div:first-child]:hidden" : ""} emptyLabel="Nada neste período" loading={loading} minLabel="Menos" maxLabel="Mais"
        rows={any ? WEEK : []} columns={HOURS} formatValue={(m) => spell(m * 6e4)}
        cells={cells.map((c) => ({ row: WEEK[c.day], col: HOURS[c.hour], value: minutes(c.ms) }))}
        onSelectCell={(c) => setPicked({ day: WEEK.indexOf(c.row), hour: HOURS.indexOf(c.col) })}
      />
    </Section>
  );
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

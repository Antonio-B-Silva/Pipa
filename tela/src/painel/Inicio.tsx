import { Badge, Button, Card, Chart, DonutChart, DotMatrixChart, Empty, HeatmapChart, Skeleton, SlidingNumber } from "@antoniobsilva/ui";
import { type ReactNode, useState } from "react";
import { Tempo } from "../comum";
import { between, byChannel, byDay, byHour, cut, dateOf, dayName, dayOf, type Entry, hourOf, only, spell, total, weekday } from "../contas";
import { go } from "../estado";
import { SemVideo, Tocando } from "../tocando";
import { midway, TV } from "../tv";
import { Filtros } from "./Filtros";
import { Grade, Pagina, Secao } from "./Pagina";
import { BADGE, type PageProps } from "./Painel";
import { Video } from "./Video";

const WEEK = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const HOURS = Array.from({ length: 24 }, (_, h) => `${h}h`);
const minutes = (ms: number) => Math.floor(ms / 6e4);
/** O eixo tem pouco lugar. */
const tight = (m: number) => spell(m * 6e4, true);

export function Inicio({ p, shell, open }: PageProps) {
  const today = dayOf(Date.now());
  const first = today - shell.period + 1;
  const loading = !p.past;
  const mine = only(p.past ?? [], shell.tv, shell.profile);
  const now = between(mine, first, today);
  const days = byDay(now, first, today);
  const whole = total(now);
  const { beat } = p;

  return (
    <Pagina name="Início" about={new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })} controls={<Filtros p={p} shell={shell} days />}>

      <Secao name={beat ? `Na TV ${beat.tv}` : "Agora"} aside={<Badge variant={BADGE[TV[p.state].tone]}>{p.main && !beat ? `${p.main}: ${midway(p.state)}` : TV[p.state].label}</Badge>}>
        {beat ? <Tocando key={beat.tv} p={p} beat={beat} wide onSwap={() => { const e = p.past?.filter((o) => o.tv === beat.tv && o.video_id === beat.video_id).at(-1); if (e) open(e, true); }} /> : <SemVideo p={p} />}
      </Secao>

      <div className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
        <Numero name="Hoje" loading={loading}><Tempo ms={days.at(-1)!} className="text-3xl" /></Numero>
        <Numero name={shell.period === 7 ? "Em 7 dias" : "Em 30 dias"} loading={loading}><Tempo ms={whole} className="text-3xl" /></Numero>
        <Numero name="Média por dia" loading={loading}><Tempo ms={whole / shell.period} className="text-3xl" /></Numero>
        <Numero name="Bloqueados ou trocados" loading={loading}><p className="font-display text-3xl leading-none tabular-nums"><SlidingNumber number={cut(now)} /></p></Numero>
      </div>

      {shell.period === 7 ? (
        <Chart
          title="Tempo de tela por dia" hintLabel="Últimos 7 dias" loading={loading} showValues height={190} formatValue={tight}
          data={days.map((ms, i) => ({ label: i === 6 ? "hoje" : weekday(first + i), value: minutes(ms) }))}
        />
      ) : <Mes past={byDay(mine, first - 30, first - 1)} days={days} first={first} loading={loading} />}
      <Horarios hours={byHour(now)} loading={loading} />
      <Grade>
        <Canais of={byChannel(now)} whole={whole} loading={loading} />
        <Ultimos of={mine.slice(0, 5)} loading={loading} open={open} />
      </Grade>
    </Pagina>
  );
}

function Numero({ name, loading, children }: { name: string; loading: boolean; children: ReactNode }) {
  return (
    <Card.Root>
      <Card.Content className="flex h-24 flex-col justify-between p-4">
        <p className="truncate text-xs text-muted-foreground">{name}</p>
        {loading ? <Skeleton className="h-8 w-24" /> : children}
      </Card.Content>
    </Card.Root>
  );
}

function Mes({ days, past, first, loading }: { days: number[]; past: number[]; first: number; loading: boolean }) {
  // Sem nada antes, comparar com zero diria que o tempo de tela explodiu.
  const compare = past.some((ms) => ms > 0);
  return (
    <DotMatrixChart
      title="Tempo de tela por dia" currentLabel="Últimos 30 dias" previousLabel="30 dias anteriores" hintLabel="" loading={loading} height={220} formatValue={tight}
      data={days.map((ms, i) => ({ label: dateOf(first + i).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), value: minutes(ms), previous: compare ? minutes(past[i]) : undefined }))}
    />
  );
}

function Canais({ of, whole, loading }: { of: ReturnType<typeof byChannel>; whole: number; loading: boolean }) {
  // O anel aceita cinco fatias: quatro canais e o resto.
  const top = of.length > 5 ? of.slice(0, 4) : of;
  const rest = whole - top.reduce((sum, c) => sum + c.ms, 0);
  const slices = top.filter((c) => c.ms > 0).map((c) => ({ id: c.id || "sem", label: c.name, value: c.ms, formattedValue: spell(c.ms) }));
  if (rest > 0) slices.push({ id: "outros", label: "Outros canais", value: rest, formattedValue: spell(rest) });
  return <DonutChart title="Canais mais vistos" hintLabel="Parte do tempo total" totalLabel={spell(whole, true)} totalCaption="no período" emptyLabel="Nada neste período" size={184} loading={loading} slices={slices} />;
}

function Horarios({ hours, loading }: { hours: number[][]; loading: boolean }) {
  const [picked, setPicked] = useState<{ day: number; hour: number } | null>(null);
  const cells = hours.flatMap((row, day) => row.map((ms, hour) => ({ day, hour, ms })));
  const peak = cells.reduce((best, c) => (c.ms > best.ms ? c : best));
  const any = peak.ms > 0;
  const shown = picked ? { ...picked, ms: hours[picked.day][picked.hour] } : peak;
  return (
    <Secao
      name="Horários mais assistidos" about="Minutos em cada hora. Toque em uma para ver o total."
      aside={any && !loading && (
        <div aria-live="polite" className="text-right">
          <p className="text-xs text-muted-foreground">{picked ? "Escolhido" : "Pico"}: <span className="font-semibold text-foreground">{WEEK[shown.day]}, das {shown.hour}h às {shown.hour + 1}h</span></p>
          <Tempo ms={shown.ms} className="mt-1 justify-end text-2xl" />
        </div>
      )}
    >
      {/* O destaque acima substitui a linha pequena do gráfico, que diria o mesmo. */}
      <HeatmapChart
        variant="plain" className={any ? "[&>div:first-child]:hidden" : ""} emptyLabel="Nada neste período" loading={loading} minLabel="Menos" maxLabel="Mais"
        rows={any ? WEEK : []} columns={HOURS} formatValue={(m) => spell(m * 6e4)}
        cells={cells.map((c) => ({ row: WEEK[c.day], col: HOURS[c.hour], value: minutes(c.ms) }))}
        onSelectCell={(c) => setPicked({ day: WEEK.indexOf(c.row), hour: HOURS.indexOf(c.col) })}
      />
    </Secao>
  );
}

function Ultimos({ of, loading, open }: { of: Entry[]; loading: boolean; open: PageProps["open"] }) {
  const today = dayOf(Date.now());
  return (
    <Secao name="Últimos vídeos" aside={<Button variant="ghost" size="sm" onClick={() => go("videos")}>Ver todos</Button>}>
        {loading ? <div className="flex flex-col gap-4">{[1, 2, 3, 4, 5].map((n) => <Skeleton key={n} className="h-14" />)}</div> : !of.length ? <Empty compact title="Nada por aqui ainda" description="Quando uma TV tocar algo, aparece aqui." /> : (
          <ul className="-mx-2 flex flex-col divide-y divide-border">
            {of.map((e) => <li key={`${e.tv} ${e.started_ms}`}><Video e={e} note={`${dayName(dayOf(e.started_ms), today)}, ${hourOf(e.started_ms)}`} onClick={() => open(e)} /></li>)}
          </ul>
        )}
    </Secao>
  );
}

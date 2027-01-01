/** The charts more than one page shows. */
import { Card, FlowChart, HeatmapChart, Skeleton } from "@antoniobsilva/ui";
import { Children, type ReactNode, useState } from "react";
import { type Reach, reaches, type Span } from "../habits";
import { Duration } from "../shared";
import { type Entry, spell, total } from "../stats";
import { Section } from "./Layout";

export const WEEK = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
export const HOURS = Array.from({ length: 24 }, (_, h) => `${h}h`);
export const minutes = (ms: number) => Math.floor(ms / 6e4);
export const percent = (part: number) => (part > 0 && part < 0.01 ? "menos de 1%" : `${Math.round(part * 100)}%`);
/** Every row of numbers comes out full, however many there are. */
const COLUMNS: Record<number, string> = { 1: "", 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2 @3xl:grid-cols-4", 5: "@3xl:grid-cols-5", 6: "grid-cols-2 @lg:grid-cols-3 @5xl:grid-cols-6" };

export const REACH: Record<Reach, string> = { most: "90% ou mais", half: "50% a 90%", less: "Menos de 50%", cut: "Cortados", unknown: "Sem duração" };
const FORMAT = { video: "Vídeos", short: "Shorts", unknown: "Sem formato" } as const;
const TONE = { most: "success", half: "primary", video: "info", short: "warning" } as const;

/** For a chart that measures itself only when it is born, and not while it loads or is empty:
    as its key, it makes the chart be born again when there is something to draw. */
export const drawn = (loading: boolean, any: boolean) => (loading ? "loading" : any ? "drawn" : "empty");

export function Figures({ children }: { children: ReactNode }) {
  const all = Children.toArray(children);
  return <div className={`grid gap-4 ${COLUMNS[all.length] ?? ""}`}>{all}</div>;
}

/** One number of the row at the top of a page. All of them have the same height. */
export function Figure({ name, loading, children }: { name: string; loading: boolean; children: ReactNode }) {
  return (
    <Card.Root>
      <Card.Content className="flex h-24 flex-col justify-between p-4">
        <p className="truncate text-xs text-muted-foreground">{name}</p>
        {loading ? <Skeleton className="h-8 w-24" /> : children}
      </Card.Content>
    </Card.Root>
  );
}

/** From each format to how much of the video was watched. Each step opens its videos. */
export function Reached({ of, span, loading }: { of: Entry[]; span: Span; loading: boolean }) {
  const links = reaches(of);
  const sum = (fits: (l: (typeof links)[number]) => boolean) => links.filter(fits).reduce((n, l) => n + l.value, 0);
  const whole = of.length;
  const measured = sum((l) => l.reach !== "unknown" && l.reach !== "cut");
  const share = (n: number) => (measured ? percent(n / measured) : "Sem dados");
  const formats = (Object.keys(FORMAT) as (keyof typeof FORMAT)[]).filter((f) => sum((l) => l.format === f));
  const ends = (Object.keys(REACH) as Reach[]).filter((r) => sum((l) => l.reach === r));
  const shorts = of.filter((e) => e.short);
  const open = (id: string) => {
    const [kind, what] = id.split(" ");
    window.pipa.save({ page: "videos", sub: "", since: span || 1, format: kind === "format" && what !== "unknown" ? (what as "video" | "short") : "", seen: kind === "reach" ? (what as Reach) : "" });
  };
  return (
    <FlowChart
      key={drawn(loading, whole > 0)}
      title="Shorts e vídeos: quanto de cada um foi visto" hintLabel="Toque em uma etapa para ver os vídeos" emptyLabel="Nada neste período" loading={loading} height={260}
      columnLabels={["Tudo", "Formato", "Parte vista"]} /* Its table for screen readers would widen the page. */ className="relative overflow-hidden"
      nodes={[
        { id: "all", label: "Assistidos", column: 0, tone: "primary" },
        ...formats.map((f) => ({ id: `format ${f}`, label: FORMAT[f], column: 1, tone: f === "unknown" ? undefined : TONE[f], dropOff: f === "unknown" })),
        ...ends.map((r) => ({ id: `reach ${r}`, label: REACH[r], column: 2, tone: r === "most" || r === "half" ? TONE[r] : undefined, dropOff: r !== "most" && r !== "half" })),
      ]}
      links={[
        ...formats.map((f) => ({ source: "all", target: `format ${f}`, value: sum((l) => l.format === f) })),
        ...links.map((l) => ({ source: `format ${l.format}`, target: `reach ${l.reach}`, value: l.value })),
      ]}
      kpis={[
        { label: "Passaram da metade", value: share(sum((l) => l.reach === "most" || l.reach === "half")) },
        { label: "Passaram de 90%", value: share(sum((l) => l.reach === "most")) },
        { label: "Vezes em Shorts", value: whole ? percent(shorts.length / whole) : "0%" },
        { label: "Tempo em Shorts", value: spell(total(shorts)) },
      ]}
      caption="Cada vez que um vídeo passou conta uma. Os percentuais usam só os que têm duração conhecida e que o Pipa não cortou."
      onSelectNode={(n) => open(n.id)}
    />
  );
}

/** Which hours of the week are the most watched. */
export function Hours({ hours, loading, children }: { hours: number[][]; loading: boolean; children?: ReactNode }) {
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
      {children}
    </Section>
  );
}

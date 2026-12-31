import { HeatmapChart, IconButton, Separator } from "@antoniobsilva/ui";
import { CloseIcon, HomeIcon, LayersIcon } from "@antoniobsilva/icons";
import { Hint, Fold, TvLight, Rabiola, Duration } from "../shared";
import { byDay, dayOf, spell, weekday } from "../stats";
import type { Pipa } from "../state";
import { NoVideo, NowPlaying } from "../playing";

export function TrayCard({ p, pinned }: { p: Pipa; pinned: boolean }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <header className="flex h-8 items-center gap-2">
        <Rabiola flying={p.state === "playing"} className="size-8 shrink-0" />
        <span className="font-display text-base font-medium">Pipa</span>
        <TvLight p={p} />
        <div className="ml-auto flex shrink-0">
          <Hint text="Abrir o painel">
            <IconButton variant="ghost" size="sm" aria-label="Abrir o painel" className="text-muted-foreground" onClick={() => window.pipa.board()}><HomeIcon /></IconButton>
          </Hint>
          <Hint text={pinned ? "Soltar da tela" : "Fixar na tela"}>
            <IconButton variant="ghost" size="sm" aria-label={pinned ? "Soltar da tela" : "Fixar na tela"} aria-pressed={pinned} className={pinned ? "text-accent-foreground" : "text-muted-foreground"} onClick={() => window.pipa.save({ pinned: !pinned })}>
              <LayersIcon />
            </IconButton>
          </Hint>
          <Hint text="Fechar e continuar em segundo plano">
            <IconButton variant="ghost" size="sm" aria-label="Fechar o cartão" className="text-muted-foreground" onClick={() => window.pipa.hide()}><CloseIcon /></IconButton>
          </Hint>
        </div>
      </header>

      <div aria-live="polite" className="contents">
        <Fold open={!!p.notice} id="notice"><p className="text-sm font-medium text-destructive">{p.notice}</p></Fold>
      </div>

      {p.beat ? <NowPlaying key={p.beat.tv} p={p} beat={p.beat} /> : <NoVideo p={p} />}

      <Separator />
      <Week p={p} />
    </div>
  );
}

function Week({ p }: { p: Pipa }) {
  const today = dayOf(Date.now());
  const days = byDay(p.past ?? [], today - 6, today);
  const names = days.map((_, i) => (i === 6 ? "hoje" : weekday(today - 6 + i)));
  return (
    <section aria-label="Tempo de tela" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <Duration ms={days[6]} className="text-3xl" />
        <span className="text-xs text-muted-foreground">tempo de tela hoje</span>
      </div>
      {/* The component's header talks about day and hour ("Pico: seg às 17h"); here there are
         only days. */}
      <HeatmapChart
        className="[&>div:first-child]:hidden [&>div:last-child]:hidden" variant="plain" loading={!p.past} title="Semana" rows={["min"]} columns={names} unitLabel="min" formatValue={(m) => spell(m * 6e4)}
        cells={days.map((ms, i) => ({ row: "min", col: names[i], value: Math.floor(ms / 6e4) }))}
      />
    </section>
  );
}

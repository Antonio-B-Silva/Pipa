import { HeatmapChart, IconButton, Separator } from "@antoniobsilva/ui";
import { CloseIcon, HomeIcon, LayersIcon } from "@antoniobsilva/icons";
import { Dica, Dobra, LuzDaTv, Rabiola, Tempo } from "../comum";
import { byDay, dayOf, spell, weekday } from "../contas";
import type { Pipa } from "../estado";
import { SemVideo, Tocando } from "../tocando";

export function Cartao({ p, pinned }: { p: Pipa; pinned: boolean }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <header className="flex h-8 items-center gap-2">
        <Rabiola flying={p.state === "playing"} className="size-8 shrink-0" />
        <span className="font-display text-base font-medium">Pipa</span>
        <LuzDaTv p={p} />
        <div className="ml-auto flex shrink-0">
          <Dica text="Abrir o painel">
            <IconButton variant="ghost" size="sm" aria-label="Abrir o painel" className="text-muted-foreground" onClick={() => window.pipa.board()}><HomeIcon /></IconButton>
          </Dica>
          <Dica text={pinned ? "Soltar da tela" : "Fixar na tela"}>
            <IconButton variant="ghost" size="sm" aria-label={pinned ? "Soltar da tela" : "Fixar na tela"} aria-pressed={pinned} className={pinned ? "text-accent-foreground" : "text-muted-foreground"} onClick={() => window.pipa.save({ pinned: !pinned })}>
              <LayersIcon />
            </IconButton>
          </Dica>
          <Dica text="Fechar e continuar em segundo plano">
            <IconButton variant="ghost" size="sm" aria-label="Fechar o cartão" className="text-muted-foreground" onClick={() => window.pipa.hide()}><CloseIcon /></IconButton>
          </Dica>
        </div>
      </header>

      <div aria-live="polite" className="contents">
        <Dobra open={!!p.notice} id="aviso"><p className="text-sm font-medium text-destructive">{p.notice}</p></Dobra>
      </div>

      {p.beat ? <Tocando key={p.beat.tv} p={p} beat={p.beat} /> : <SemVideo p={p} />}

      <Separator />
      <Semana p={p} />
    </div>
  );
}

function Semana({ p }: { p: Pipa }) {
  const today = dayOf(Date.now());
  const days = byDay(p.past ?? [], today - 6, today);
  const names = days.map((_, i) => (i === 6 ? "hoje" : weekday(today - 6 + i)));
  return (
    <section aria-label="Tempo de tela" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <Tempo ms={days[6]} className="text-3xl" />
        <span className="text-xs text-muted-foreground">tempo de tela hoje</span>
      </div>
      {/* O cabeçalho do componente fala de dia e hora ("Pico: seg às 17h"); aqui só há dias. */}
      <HeatmapChart
        className="[&>div:first-child]:hidden [&>div:last-child]:hidden" variant="plain" loading={!p.past} title="Semana" rows={["min"]} columns={names} unitLabel="min" formatValue={(m) => spell(m * 6e4)}
        cells={days.map((ms, i) => ({ row: "min", col: names[i], value: Math.floor(ms / 6e4) }))}
      />
    </section>
  );
}

import { Button, Chip, Select, ToggleGroup } from "@antoniobsilva/ui";
import type { Reach, Span } from "../habits";
import type { Prefs, Shell } from "../state";
import { REACH } from "./Charts";

const ALL = "all";
export const PROFILES: [string, string][] = [[ALL, "Todos"], ["kids", "Infantil"], ["normal", "Normal"]];
const FORMATS: [string, string][] = [[ALL, "Tudo"], ["video", "Vídeos"], ["short", "Shorts"]];

export const ProfilePick = ({ shell }: { shell: Shell }) => <Pick label="Perfil" value={shell.profile || ALL} onChange={(v) => window.pipa.save({ profile: (v === ALL ? "" : v) as Prefs["profile"] })} options={PROFILES} />;

/** The period of the parental page. */
export const SpanPick = ({ shell }: { shell: Shell }) => <Pick label="Período" value={String(shell.span)} onChange={(v) => window.pipa.save({ span: Number(v) as Span })} options={[["0", "Agora"], ["1", "Hoje"], ["7", "Semana"], ["30", "Mês"], ["90", "Trimestre"]]} />;

/** Which profile, which format and how many days the numbers are about. The TV is picked in the sidebar. */
export function Filters({ shell }: { shell: Shell }) {
  return (
    <>
      <ProfilePick shell={shell} />
      <Pick label="Formato" value={shell.format || ALL} onChange={(v) => window.pipa.save({ format: (v === ALL ? "" : v) as Prefs["format"] })} options={FORMATS} />
      <Pick label="Período" value={String(shell.period)} onChange={(v) => window.pipa.save({ period: v === "30" ? 30 : 7 })} options={[["7", "7 dias"], ["30", "30 dias"]]} />
    </>
  );
}

/** The filters of the list of videos, in one line, with how many are left. */
export function ListFilters({ shell, left, all }: { shell: Shell; left: number; all: number }) {
  const any = shell.format || shell.profile || shell.seen || shell.since;
  return (
    <>
      <Chips label="Formato" value={shell.format || ALL} onChange={(v) => window.pipa.save({ format: (v === ALL ? "" : v) as Prefs["format"] })} options={FORMATS} />
      <Choose label="Perfil" value={shell.profile || ALL} onChange={(v) => window.pipa.save({ profile: (v === ALL ? "" : v) as Prefs["profile"] })} options={[[ALL, "Todos os perfis"], ...PROFILES.slice(1)]} />
      <Choose label="Parte vista" value={shell.seen || ALL} onChange={(v) => window.pipa.save({ seen: (v === ALL ? "" : v) as Reach | "" })} options={[[ALL, "Qualquer parte"], ...Object.entries(REACH)]} />
      <Choose label="Período" value={String(shell.since)} onChange={(v) => window.pipa.save({ since: Number(v) as Span })} options={[["0", "Desde sempre"], ["1", "Hoje"], ["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"]]} />
      {any ? <Button variant="ghost" size="sm" onClick={() => window.pipa.save({ format: "", profile: "", seen: "", since: 0 })}>Limpar filtros</Button> : null}
      <Left n={left} all={all} what="vídeos" />
    </>
  );
}

export const Left = ({ n, all, what }: { n: number; all: number; what: string }) => <span role="status" className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">{n.toLocaleString("pt-BR")} de {all.toLocaleString("pt-BR")} {what}</span>;

/** Quick filters, always in sight. */
export function Chips({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-2">{options.map(([id, name]) => <Chip key={id} selected={id === value} onSelect={() => onChange(id)}>{name}</Chip>)}</div>;
}

function Choose({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <Select.Root value={value} onValueChange={onChange}>
      <Select.Trigger aria-label={label} className="w-40"><Select.Value /></Select.Trigger>
      <Select.Content>{options.map(([id, name]) => <Select.Item key={id} value={id}>{name}</Select.Item>)}</Select.Content>
    </Select.Root>
  );
}

/** One of a few options; there is always one picked. */
export function Pick({ label, value, onChange, options, fill }: { fill?: boolean; label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <ToggleGroup.Root type="single" size="sm" className={fill ? "flex w-full" : ""} aria-label={label} value={value} onValueChange={(v: string) => { if (v) onChange(v); }}>
      {options.map(([id, name]) => <ToggleGroup.Item key={id} value={id} className={fill ? "flex-1" : ""}>{name}</ToggleGroup.Item>)}
    </ToggleGroup.Root>
  );
}

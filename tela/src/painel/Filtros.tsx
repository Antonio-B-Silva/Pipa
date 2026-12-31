import { Select, ToggleGroup } from "@antoniobsilva/ui";
import type { Pipa, Prefs, Shell } from "../estado";

const ALL = "todas";

/** De que TV, de que perfil e de quantos dias falam os números. */
export function Filtros({ p, shell, days }: { p: Pipa; shell: Shell; days?: boolean }) {
  const tvs = p.news?.tvs ?? [];
  return (
    <>
      {tvs.length > 1 && (
        <Select.Root value={shell.tv || ALL} onValueChange={(v) => window.pipa.save({ tv: v === ALL ? "" : v })}>
          <Select.Trigger aria-label="TV" className="w-44"><Select.Value /></Select.Trigger>
          <Select.Content>
            <Select.Item value={ALL}>Todas as TVs</Select.Item>
            {tvs.map((tv) => <Select.Item key={tv} value={tv}>{tv}</Select.Item>)}
          </Select.Content>
        </Select.Root>
      )}
      <Escolha label="Perfil" value={shell.profile || ALL} onChange={(v) => window.pipa.save({ profile: (v === ALL ? "" : v) as Prefs["profile"] })} options={[[ALL, "Todos"], ["kids", "Infantil"], ["normal", "Normal"]]} />
      {days && <Escolha label="Período" value={String(shell.period)} onChange={(v) => window.pipa.save({ period: v === "30" ? 30 : 7 })} options={[["7", "7 dias"], ["30", "30 dias"]]} />}
    </>
  );
}

/** Uma entre poucas opções; sempre há uma escolhida. */
export function Escolha({ label, value, onChange, options, fill }: { fill?: boolean; label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <ToggleGroup.Root type="single" size="sm" className={fill ? "flex w-full" : ""} aria-label={label} value={value} onValueChange={(v: string) => { if (v) onChange(v); }}>
      {options.map(([id, name]) => <ToggleGroup.Item key={id} value={id} className={fill ? "flex-1" : ""}>{name}</ToggleGroup.Item>)}
    </ToggleGroup.Root>
  );
}

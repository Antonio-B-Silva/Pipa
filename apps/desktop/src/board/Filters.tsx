import { ToggleGroup } from "@antoniobsilva/ui";
import type { Prefs, Shell } from "../state";

const ALL = "all";

/** Which profile, which format and how many days the numbers are about. The TV is picked in the sidebar. */
export function Filters({ shell, days }: { shell: Shell; days?: boolean }) {
  return (
    <>
      <Pick label="Perfil" value={shell.profile || ALL} onChange={(v) => window.pipa.save({ profile: (v === ALL ? "" : v) as Prefs["profile"] })} options={[[ALL, "Todos"], ["kids", "Infantil"], ["normal", "Normal"]]} />
      <Pick label="Formato" value={shell.format || ALL} onChange={(v) => window.pipa.save({ format: (v === ALL ? "" : v) as Prefs["format"] })} options={[[ALL, "Tudo"], ["video", "Vídeos"], ["short", "Shorts"]]} />
      {days && <Pick label="Período" value={String(shell.period)} onChange={(v) => window.pipa.save({ period: v === "30" ? 30 : 7 })} options={[["7", "7 dias"], ["30", "30 dias"]]} />}
    </>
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

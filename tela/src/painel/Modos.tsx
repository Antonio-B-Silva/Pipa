import { RadioGroup } from "@antoniobsilva/ui";
import { MODE, type Mode } from "../regras";

/** Os quatro filtros, do mais solto ao mais fechado. */
export function Modos({ label, value, onChange }: { label: string; value: Mode; onChange: (m: Mode) => void }) {
  return (
    <RadioGroup.Root value={value} onValueChange={(m: string) => onChange(m as Mode)} aria-label={label}>
      {(Object.keys(MODE) as Mode[]).map((m) => <RadioGroup.Item key={m} value={m} label={MODE[m].name} description={MODE[m].means} />)}
    </RadioGroup.Root>
  );
}

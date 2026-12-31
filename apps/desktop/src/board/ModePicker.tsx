import { RadioGroup } from "@antoniobsilva/ui";
import { MODE, type Mode } from "../rules";

/** The four filters, from the loosest to the strictest. */
export function ModePicker({ label, value, onChange }: { label: string; value: Mode; onChange: (m: Mode) => void }) {
  return (
    <RadioGroup.Root value={value} onValueChange={(m: string) => onChange(m as Mode)} aria-label={label}>
      {(Object.keys(MODE) as Mode[]).map((m) => <RadioGroup.Item key={m} value={m} label={MODE[m].name} description={MODE[m].means} />)}
    </RadioGroup.Root>
  );
}

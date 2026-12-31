import { Badge, RadioGroup } from "@antoniobsilva/ui";
import { type ReactNode, useId } from "react";

export interface PictureCard<T extends string> { id: T; name: string; about: string; /** When to pick it. */ pick: string; picture: ReactNode }

/** One choice among a few large pictures, for whoever is meeting Pipa. */
export function PictureCards<T extends string>({ label, value, cards, onChange }: { label: string; value: T | ""; cards: PictureCard<T>[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <RadioGroup.Root value={value} onValueChange={(v: string) => onChange(v as T)} aria-label={label} className={`grid gap-4 ${cards.length === 3 ? "grid-cols-3" : "grid-cols-2 @3xl:grid-cols-4"}`}>
      {cards.map((c) => (
        <label
          key={c.id} htmlFor={`${id}${c.id}`}
          className="flex cursor-pointer flex-col overflow-hidden rounded-[var(--as-radius)] border border-border bg-card transition-colors hover:border-primary has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:ring-1 has-[[data-state=checked]]:ring-primary"
        >
          <span className="block border-b border-border bg-background">{c.picture}</span>
          <span className="flex flex-1 flex-col gap-2 p-4">
            <span className="flex items-center justify-between gap-2">
              <span id={`${id}${c.id}-name`} className="font-display text-lg font-medium">{c.name}</span>
              <RadioGroup.Item id={`${id}${c.id}`} value={c.id} aria-labelledby={`${id}${c.id}-name`} aria-describedby={`${id}${c.id}-about`} />
            </span>
            <span id={`${id}${c.id}-about`} className="flex flex-1 flex-col justify-between gap-3">
              <span className="text-sm text-muted-foreground">{c.about}</span>
              <Badge variant="secondary" className="self-start">{c.pick}</Badge>
            </span>
          </span>
        </label>
      ))}
    </RadioGroup.Root>
  );
}

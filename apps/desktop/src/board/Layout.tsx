/** The mold of every page: header with the controls on the right, the same width, the
    same grid and the same section card. */
import { Card, Tabs } from "@antoniobsilva/ui";
import type { ReactNode } from "react";

export function PageLayout({ name, about, controls, bar, children }: { name: string; about: string; controls?: ReactNode; /** Filters of a list, under the header. */ bar?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex min-h-14 flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight">{name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{about}</p>
        </div>
        {controls && <div className="flex flex-wrap items-center gap-2">{controls}</div>}
      </header>
      {bar && <div className="flex flex-wrap items-center gap-2">{bar}</div>}
      {children}
    </div>
  );
}

export const Grid = ({ children }: { children: ReactNode }) => <div className="grid gap-[var(--as-density-gap,1rem)] @3xl:grid-cols-2">{children}</div>;

export function Section({ name, about, aside, footer, children }: { name: string; about?: ReactNode; aside?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  return (
    <Card.Root className="flex flex-col">
      <Card.Header>
        <div className="flex min-h-7 items-center justify-between gap-2"><Card.Title>{name}</Card.Title>{aside}</div>
        {about && <Card.Description className="line-clamp-2">{about}</Card.Description>}
      </Card.Header>
      <Card.Content className="flex flex-1 flex-col gap-4">{children}</Card.Content>
      {footer && <Card.Footer className="justify-between gap-4">{footer}</Card.Footer>}
    </Card.Root>
  );
}

/** A notice about the whole page. */
export function Notice({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--as-radius)] border border-warning bg-card px-4 py-3 text-sm">
      <span className="min-w-0 flex-1">{children}</span>
      {action}
    </div>
  );
}

/** The settings of a page, one subject per tab. */
export function TabPages({ tabs, value, onChange }: { tabs: { id: string; name: string; body: ReactNode }[]; value: string; onChange: (id: string) => void }) {
  return (
    <Tabs.Root value={value} onValueChange={onChange} className="flex flex-col gap-6">
      <Tabs.List className="flex-wrap">{tabs.map((t) => <Tabs.Trigger key={t.id} value={t.id}>{t.name}</Tabs.Trigger>)}</Tabs.List>
      {tabs.map((t) => <Tabs.Content key={t.id} value={t.id} className="mt-0">{t.body}</Tabs.Content>)}
    </Tabs.Root>
  );
}

/** Settings one under the other, in a single frame, like the DS's GalleryList. */
export const Rows = ({ children }: { children: ReactNode }) => <div className="flex flex-col divide-y divide-border rounded-[var(--as-radius-container)] border border-border bg-background [&>*]:px-5 [&>*]:py-4">{children}</div>;

/** One setting: its name on the left, its control on the right. */
export function Setting({ name, about, children }: { name: string; about?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-4">
      <div className="min-w-0"><p className="text-sm font-medium">{name}</p>{about && <p className="text-xs text-muted-foreground">{about}</p>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

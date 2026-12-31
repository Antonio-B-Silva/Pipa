/** O molde de todas as páginas: cabeçalho com os controles à direita, a mesma
    largura, a mesma grade e o mesmo cartão de seção. */
import { Card } from "@antoniobsilva/ui";
import type { ReactNode } from "react";

export function Pagina({ name, about, controls, children }: { name: string; about: string; controls?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex min-h-14 flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight">{name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{about}</p>
        </div>
        {controls && <div className="flex flex-wrap items-center gap-2">{controls}</div>}
      </header>
      {children}
    </div>
  );
}

export const Grade = ({ children }: { children: ReactNode }) => <div className="grid gap-[var(--as-density-gap,1rem)] @3xl:grid-cols-2">{children}</div>;

export function Secao({ name, about, aside, footer, children }: { name: string; about?: ReactNode; aside?: ReactNode; footer?: ReactNode; children: ReactNode }) {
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

/** Um aviso que vale para a página toda. */
export function Faixa({ action, children }: { action?: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--as-radius)] border border-warning bg-card px-4 py-3 text-sm">
      <span className="min-w-0 flex-1">{children}</span>
      {action}
    </div>
  );
}

/** Uma escolha: o nome à esquerda, o controle à direita. */
export function Linha({ name, about, children }: { name: string; about?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-4">
      <div className="min-w-0"><p className="text-sm font-medium">{name}</p>{about && <p className="text-xs text-muted-foreground">{about}</p>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

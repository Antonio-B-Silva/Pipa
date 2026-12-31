/** The header of every page: where you are, what overrides everything and how the screen
    looks. */
import { Badge, Breadcrumb, Button, Popover, Separator } from "@antoniobsilva/ui";
import { ChevronDownIcon, PaletteIcon } from "@antoniobsilva/icons";
import { Fragment } from "react";
import { go, type Pipa, type Shell } from "../state";
import { MODE } from "../rules";
import { Accessibility, CORNER, Looks, Option } from "./Appearance";

export interface Crumb { name: string; open?: () => void }

export function TopBar({ p, shell, trail }: { p: Pipa; shell: Shell; trail: Crumb[] }) {
  const { master } = p.settings;
  return (
    <div className="flex min-h-14 shrink-0 items-center justify-between gap-4 border-b border-border px-6">
      <Breadcrumb.Root aria-label="Onde você está" className="min-w-0">
        <Breadcrumb.List className="flex-nowrap">
          {trail.map((c, i) => (
            <Fragment key={c.name}>
              {i > 0 && <Breadcrumb.Separator />}
              <Breadcrumb.Item className="min-w-0">
                {c.open ? <Breadcrumb.Link asChild><button type="button" className="cursor-pointer" onClick={c.open}>{c.name}</button></Breadcrumb.Link> : <Breadcrumb.Page className="truncate">{c.name}</Breadcrumb.Page>}
              </Breadcrumb.Item>
            </Fragment>
          ))}
        </Breadcrumb.List>
      </Breadcrumb.Root>
      <div className="flex shrink-0 items-center gap-3">
        {master && (
          <button type="button" className="cursor-pointer rounded-[var(--as-radius)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => go("settings", "master")}>
            <Badge variant={master === "stop" ? "destructive" : "warning"}>Chave geral: {MODE[master].name.toLowerCase()}</Badge>
          </button>
        )}
        <Appearance shell={shell} />
      </div>
    </div>
  );
}

function Appearance({ shell }: { shell: Shell }) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="outline" leadingIcon={<PaletteIcon className="size-4" />} trailingIcon={<ChevronDownIcon className="size-4" />}>
          Aparência <span className="font-normal text-muted-foreground max-lg:hidden">({shell.dark ? "Escuro" : "Claro"} · {CORNER[shell.radius]})</span>
        </Button>
      </Popover.Trigger>
      <Popover.Content align="end" className="flex max-h-[var(--radix-popover-content-available-height)] w-[21rem] flex-col gap-4 overflow-y-auto">
        <Looks shell={shell} />
        <Option name="Painel" about="F11 também troca. Ele abre do jeito que ficou." value={shell.cover ? "cover" : "window"} onChange={(v) => window.pipa.save({ cover: v === "cover" })} options={[["window", "Em janela"], ["cover", "Tela cheia"]]} />
        <Separator />
        <h2 className="text-sm font-semibold">Acessibilidade</h2>
        <Accessibility shell={shell} />
      </Popover.Content>
    </Popover.Root>
  );
}

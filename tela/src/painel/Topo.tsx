/** O cabeçalho de todas as páginas: onde se está, o que vale por cima de tudo
    e como a tela aparece. */
import { Badge, Breadcrumb, Button, Popover, Separator } from "@antoniobsilva/ui";
import { ChevronDownIcon, PaletteIcon } from "@antoniobsilva/icons";
import { Fragment } from "react";
import { go, type Pipa, type Prefs, type Shell } from "../estado";
import { MODE } from "../regras";
import { Escolha } from "./Filtros";

export interface Crumb { name: string; open?: () => void }

export function Topo({ p, shell, trail }: { p: Pipa; shell: Shell; trail: Crumb[] }) {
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
          <button type="button" className="cursor-pointer rounded-[var(--as-radius)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => go("config", "chave")}>
            <Badge variant={master === "stop" ? "destructive" : "warning"}>Chave geral: {MODE[master].name.toLowerCase()}</Badge>
          </button>
        )}
        <Aparencia shell={shell} />
      </div>
    </div>
  );
}

const CORNER = { sharp: "0px", subtle: "4px", soft: "8px" };

function Aparencia({ shell }: { shell: Shell }) {
  const save = (change: Partial<Prefs>) => window.pipa.save(change);
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button variant="outline" leadingIcon={<PaletteIcon className="size-4" />} trailingIcon={<ChevronDownIcon className="size-4" />}>
          Aparência <span className="font-normal text-muted-foreground max-lg:hidden">({shell.dark ? "Escuro" : "Claro"} · {CORNER[shell.radius]})</span>
        </Button>
      </Popover.Trigger>
      <Popover.Content align="end" className="flex max-h-[var(--radix-popover-content-available-height)] w-[21rem] flex-col gap-4 overflow-y-auto">
        <Opcao name="Tema" value={shell.dark ? "dark" : "light"} onChange={(v) => save({ dark: v === "dark" })} options={[["light", "Claro"], ["dark", "Escuro"]]} />
        <Opcao name="Cores" value={shell.original ? "magenta" : "papaya"} onChange={(v) => save({ original: v === "magenta" })} options={[["papaya", "Papaya"], ["magenta", "Magenta"]]} />
        <Opcao name="Preset de geometria" value={shell.radius} onChange={(v) => save({ radius: v as Prefs["radius"] })} options={[["sharp", "Ops 0px"], ["subtle", "Sutil 4px"], ["soft", "Edit 8px"]]} />
        <Opcao name="Densidade" value={shell.density} onChange={(v) => save({ density: v as Prefs["density"] })} options={[["compact", "Compacta"], ["default", "Padrão"], ["comfortable", "Ampla"]]} />
        <Opcao name="Painel" about="F11 também troca. Ele abre do jeito que ficou." value={shell.cover ? "cover" : "window"} onChange={(v) => save({ cover: v === "cover" })} options={[["window", "Em janela"], ["cover", "Tela cheia"]]} />
        <Separator />
        <h2 className="text-sm font-semibold">Acessibilidade</h2>
        <Opcao name="Tamanho do texto" value={shell.text} onChange={(v) => save({ text: v as Prefs["text"] })} options={[["default", "100%"], ["large", "112%"], ["larger", "125%"]]} />
        <Opcao name="Contraste" about="Texto secundário, bordas e campos mais fortes." value={shell.contrast} onChange={(v) => save({ contrast: v as Prefs["contrast"] })} options={[["default", "Padrão"], ["more", "Reforçado"]]} />
        <Opcao name="Animações" value={shell.motion} onChange={(v) => save({ motion: v as Prefs["motion"] })} options={[["full", "Normal"], ["reduced", "Reduzida"], ["none", "Desligada"]]} />
      </Popover.Content>
    </Popover.Root>
  );
}

function Opcao({ name, about, ...choice }: { name: string; about?: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">{name}</p>
      <Escolha label={name} fill {...choice} />
      {about && <p className="text-xs text-muted-foreground">{about}</p>}
    </div>
  );
}

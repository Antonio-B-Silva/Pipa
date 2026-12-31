import type { Prefs, Shell } from "../state";
import { Pick } from "./Filters";

const save = (change: Partial<Prefs>) => window.pipa.save(change);

export const CORNER = { sharp: "0px", subtle: "4px", soft: "8px" };

/** Theme, colors and geometry: the header and the first steps show the same ones. */
export function Looks({ shell }: { shell: Shell }) {
  return (
    <>
      <Option name="Tema" value={shell.dark ? "dark" : "light"} onChange={(v) => save({ dark: v === "dark" })} options={[["light", "Claro"], ["dark", "Escuro"]]} />
      <Option name="Cores" value={shell.original ? "magenta" : "papaya"} onChange={(v) => save({ original: v === "magenta" })} options={[["papaya", "Papaya"], ["magenta", "Magenta"]]} />
      <Option name="Preset de geometria" value={shell.radius} onChange={(v) => save({ radius: v as Prefs["radius"] })} options={[["sharp", "Ops 0px"], ["subtle", "Sutil 4px"], ["soft", "Edit 8px"]]} />
      <Option name="Densidade" value={shell.density} onChange={(v) => save({ density: v as Prefs["density"] })} options={[["compact", "Compacta"], ["default", "Padrão"], ["comfortable", "Ampla"]]} />
    </>
  );
}

export function Accessibility({ shell }: { shell: Shell }) {
  return (
    <>
      <Option name="Tamanho do texto" value={shell.text} onChange={(v) => save({ text: v as Prefs["text"] })} options={[["default", "100%"], ["large", "112%"], ["larger", "125%"]]} />
      <Option name="Contraste" about="Texto secundário, bordas e campos mais fortes." value={shell.contrast} onChange={(v) => save({ contrast: v as Prefs["contrast"] })} options={[["default", "Padrão"], ["more", "Reforçado"]]} />
      <Option name="Animações" value={shell.motion} onChange={(v) => save({ motion: v as Prefs["motion"] })} options={[["full", "Normal"], ["reduced", "Reduzida"], ["none", "Desligada"]]} />
    </>
  );
}

export function Option({ name, about, ...choice }: { name: string; about?: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-muted-foreground">{name}</p>
      <Pick label={name} fill {...choice} />
      {about && <p className="text-xs text-muted-foreground">{about}</p>}
    </div>
  );
}

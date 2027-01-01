import { Badge, Switch } from "@antoniobsilva/ui";
import { useState } from "react";
import { MODE, type Mode, ownMode } from "../rules";
import type { Pipa } from "../state";
import { ModePicker } from "./ModePicker";
import { Rows, Setting } from "./Layout";

/** One rule above every TV's own. Picking one changes nothing until it is on. */
export function MasterSwitch({ p }: { p: Pipa }) {
  const { master } = p.settings;
  const [picked, setPicked] = useState<Mode>("stop");
  const mode = master || picked;
  return (
    <Rows>
      <Setting name="Uma regra só para todas as TVs" about={master ? "Ao desligar, cada TV volta à própria regra." : `Ao ligar: ${MODE[mode].name.toLowerCase()} em todas as TVs, em até 10 segundos.`}>
        <span className="flex items-center gap-3">
          <Badge variant={!master ? "secondary" : master === "stop" ? "destructive" : "warning"}>{master ? "Ligada" : "Desligada"}</Badge>
          <Switch aria-label="Chave geral" checked={!!master} onCheckedChange={(on: boolean) => { setPicked(mode); p.master(on ? mode : ""); }} />
        </span>
      </Setting>
      <div className="flex flex-col gap-4">
        <div><p className="text-sm font-medium">O que vale com a chave ligada</p><p className="text-xs text-muted-foreground">{master ? "A troca vale na hora." : "Escolha antes de ligar."} No perfil infantil, só funciona com o controle da TV autorizado.</p></div>
        <ModePicker label="Regra da chave geral" value={mode} onChange={(m) => { setPicked(m); if (master) p.master(m); }} />
      </div>
      {p.news?.tvs.map((tv) => (
        <Setting key={tv} name={tv} about={`Regra própria: ${MODE[ownMode(p.settings, tv)].name.toLowerCase()}`}>
          <span className="text-xs text-muted-foreground">{master ? `Agora: ${MODE[master].name.toLowerCase()}` : "Segue a própria"}</span>
        </Setting>
      ))}
    </Rows>
  );
}

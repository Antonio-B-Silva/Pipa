import { Badge, Switch } from "@antoniobsilva/ui";
import { useState } from "react";
import { MODE, type Mode, ownMode } from "../rules";
import { ModePicker } from "./ModePicker";
import { Grid, Setting, PageLayout, Section } from "./Layout";
import type { PageProps } from "./Board";

/** One rule above every TV's own. Picking one changes nothing until it is on. */
export function MasterSwitch({ p }: PageProps) {
  const { master } = p.settings;
  const [picked, setPicked] = useState<Mode>("stop");
  const mode = master || picked;
  return (
    <PageLayout name="Chave geral" about="Uma regra só para todas as TVs, por cima da regra de cada uma.">
      <Grid>
        <Section name="O que vale com a chave ligada" about="Escolha antes de ligar. Com ela ligada, a troca vale na hora.">
          <ModePicker label="Regra da chave geral" value={mode} onChange={(m) => { setPicked(m); if (master) p.master(m); }} />
        </Section>
        <Section
          name="Sobrepor todas as TVs" about="Chega às TVs em até 10 segundos." aside={<Badge variant={!master ? "secondary" : master === "stop" ? "destructive" : "warning"}>{master ? "Ligada" : "Desligada"}</Badge>}
          footer={<span className="text-xs text-muted-foreground">Ao desligar, cada TV volta à própria regra. No perfil infantil, só funciona com o controle da TV autorizado.</span>}
        >
          <Setting name="Chave geral" about={master ? MODE[master].means : `Ao ligar: ${MODE[mode].name.toLowerCase()} em todas as TVs.`}>
            <Switch aria-label="Chave geral" checked={!!master} onCheckedChange={(on: boolean) => { setPicked(mode); p.master(on ? mode : ""); }} />
          </Setting>
          {p.news?.tvs.map((tv) => (
            <Setting key={tv} name={tv} about={`Regra própria: ${MODE[ownMode(p.settings, tv)].name.toLowerCase()}`}>
              <span className="text-xs text-muted-foreground">{master ? `Agora: ${MODE[master].name.toLowerCase()}` : "Segue a própria"}</span>
            </Setting>
          ))}
        </Section>
      </Grid>
    </PageLayout>
  );
}

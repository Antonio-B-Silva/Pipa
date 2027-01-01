import { AlertDialog, Button } from "@antoniobsilva/ui";
import { type ReactNode, useState } from "react";
import type { Pipa, Shell } from "../state";
import { Pick } from "./Filters";
import { Rows, Setting } from "./Layout";

const KEEP: [string, string][] = [["30", "30 dias"], ["90", "90 dias"], ["365", "1 ano"], ["0", "Sempre"]];
const DAY = 864e5;
const videos = (n: number) => (n === 1 ? "1 registro" : `${n.toLocaleString("pt-BR")} registros`);

/** How long the history stays, and the ways to erase what is on this computer. */
export function DataSettings({ p, shell }: { p: Pipa; shell: Shell }) {
  /** Fewer days than now, waiting for a yes. */
  const [fewer, setFewer] = useState<{ days: Shell["keep"]; lost: number } | null>(null);
  const [cleared, setCleared] = useState(false);
  const past = p.past ?? [];
  const keep = (days: Shell["keep"]) => {
    const lost = days ? past.filter((e) => e.started_ms < Date.now() - days * DAY).length : 0;
    if (lost) setFewer({ days, lost }); else window.pipa.save({ keep: days });
  };
  return (
    <>
      <Rows>
        <Setting name="Guardar o histórico por" about="Fica só neste computador. O que passar disso é apagado sozinho."><Pick label="Guardar o histórico por" value={String(shell.keep)} onChange={(v) => keep(Number(v) as Shell["keep"])} options={KEEP} /></Setting>
        <Setting name="Limpar o cache" about={<span role="status">{cleared ? "Pronto. As miniaturas voltam conforme aparecem." : "Miniaturas e arquivos temporários. O histórico fica."}</span>}>
          <Button variant="outline" onClick={() => void window.pipa.erase("cache").then(() => setCleared(true))}>Limpar</Button>
        </Setting>
        <Setting name="Apagar o histórico" about={past.length ? `${videos(past.length)}. As TVs e as regras ficam.` : "Não há nada guardado."}>
          <Confirm
            trigger={<Button variant="outline" disabled={!past.length}>Apagar</Button>} title="Apagar todo o histórico?" yes="Apagar histórico" onYes={() => void window.pipa.erase("history")}
            text={`${videos(past.length)} somem de vez, e não dá para desfazer. O vídeo que está passando agora também não será guardado; o próximo, sim.`}
          />
        </Setting>
        <Setting name="Começar do zero" about="Apaga tudo e reabre o Pipa como novo.">
          <Confirm
            trigger={<Button variant="outline">Começar</Button>} title="Apagar tudo e começar do zero?" yes="Apagar tudo" onYes={() => void window.pipa.erase("all")}
            text="Somem o histórico, as regras, as TVs vinculadas, as preferências e o cache. Não dá para desfazer. Até você vincular as TVs de novo, nada é acompanhado nem bloqueado."
          />
        </Setting>
      </Rows>
      <Confirm
        open={!!fewer} onOpenChange={(on) => { if (!on) setFewer(null); }} title={`Guardar só ${fewer?.days === 365 ? "1 ano" : `${fewer?.days} dias`}?`} yes="Apagar os antigos" onYes={() => { if (fewer) window.pipa.save({ keep: fewer.days }); }}
        text={`${videos(fewer?.lost ?? 0)} de antes disso somem agora, e não dá para desfazer.`}
      />
    </>
  );
}

function Confirm({ trigger, open, onOpenChange, title, text, yes, onYes }: { trigger?: ReactNode; open?: boolean; onOpenChange?: (on: boolean) => void; title: string; text: string; yes: string; onYes: () => void }) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
      <AlertDialog.Content>
        <AlertDialog.Header>
          <AlertDialog.Title>{title}</AlertDialog.Title>
          <AlertDialog.Description>{text}</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Cancel>Manter</AlertDialog.Cancel>
          <AlertDialog.Action variant="destructive" onClick={onYes}>{yes}</AlertDialog.Action>
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

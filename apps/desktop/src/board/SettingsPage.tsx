import { Button, Switch } from "@antoniobsilva/ui";
import { type Fresh, go, type Shell } from "../state";
import { DataSettings } from "./DataSettings";
import { MasterSwitch } from "./MasterSwitch";
import { ParentalSettings } from "./ParentalSettings";
import { PageLayout, Rows, Setting, TabPages } from "./Layout";
import type { PageProps } from "./Board";

export function SettingsPage({ p, shell }: PageProps) {
  const tabs = [
    { id: "general", name: "Geral", body: <General shell={shell} /> },
    { id: "master", name: "Chave geral", body: <MasterSwitch p={p} /> },
    { id: "parental", name: "Controle parental", body: <ParentalSettings shell={shell} /> },
    { id: "updates", name: "Atualizações", body: <Updates shell={shell} /> },
    { id: "data", name: "Dados", body: <DataSettings p={p} shell={shell} /> },
  ];
  return (
    <PageLayout name="Configurações" about="Tudo aqui é salvo na hora. A aparência fica no cabeçalho, e o filtro de cada TV, na página dela.">
      <TabPages tabs={tabs} value={tabs.some((t) => t.id === shell.sub) ? shell.sub : "general"} onChange={(id) => go("settings", id)} />
    </PageLayout>
  );
}

function General({ shell }: { shell: Shell }) {
  return (
    <Rows>
      <Setting name="Abrir junto com o Windows" about={shell.autostart === null ? "Só funciona no programa gerado, não no modo de desenvolvimento." : "Começa quieto na bandeja, já acompanhando as TVs."}>
        <Switch aria-label="Abrir junto com o Windows" checked={!!shell.autostart} disabled={shell.autostart === null} onCheckedChange={(on: boolean) => window.pipa.autostart(on)} />
      </Setting>
      <Setting name="Fixar o cartão na tela" about="O cartão abre pelo ícone da Rabiola, ao lado do relógio. Desligado, some ao clicar fora."><Switch aria-label="Fixar o cartão na tela" checked={shell.pinned} onCheckedChange={(pinned: boolean) => window.pipa.save({ pinned })} /></Setting>
      <Setting name="Primeiros passos" about="A Rabiola mostra tudo de novo. Nada do que está salvo muda."><Button variant="outline" onClick={() => window.pipa.save({ welcomed: false })}>Rever</Button></Setting>
      <Setting name="Sair do Pipa" about="As TVs deixam de ser acompanhadas e nada mais é bloqueado. Só fechar a janela não para o Pipa."><Button variant="outline" onClick={() => window.pipa.leave()}>Sair</Button></Setting>
    </Rows>
  );
}

function Updates({ shell }: { shell: Shell }) {
  return (
    <Rows>
      <Setting name="Versão instalada"><span className="font-mono text-sm tabular-nums text-muted-foreground">{shell.version}</span></Setting>
      <Setting name="Receber automaticamente" about="Baixa as versões estáveis do GitHub e troca quando o Pipa abrir. Seus dados não mudam.">
        <Switch aria-label="Receber atualizações automaticamente" checked={shell.updates} disabled={!shell.fresh} onCheckedChange={(updates: boolean) => window.pipa.save({ updates })} />
      </Setting>
      <Version fresh={shell.fresh} />
    </Rows>
  );
}

function Version({ fresh }: { fresh: Fresh | null }) {
  if (!fresh) return <Setting name="Versão nova" about="Só funciona no programa gerado, não no modo de desenvolvimento."><Button variant="outline" disabled>Procurar</Button></Setting>;
  if (fresh.step === "ready") return <Setting name={`Versão ${fresh.version} pronta`} about="O Pipa fecha e reabre. Por alguns segundos, nada é bloqueado."><Button onClick={() => window.pipa.update()}>Atualizar agora</Button></Setting>;
  const busy = fresh.step === "looking" || fresh.step === "loading";
  const about = { idle: "Procure quando quiser, mesmo com a opção acima desligada.", looking: "Procurando no GitHub.", loading: `Baixando a versão ${fresh.version}: ${fresh.part}%.`, none: "Você já tem a mais nova.", failed: "Não deu certo. Confira a internet e tente de novo." }[fresh.step];
  return <Setting name="Versão nova" about={<span role="status">{about}</span>}><Button variant="outline" loading={busy} disabled={busy} onClick={() => window.pipa.look()}>Procurar</Button></Setting>;
}

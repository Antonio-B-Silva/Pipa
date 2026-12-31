import { Badge, Button, Switch } from "@antoniobsilva/ui";
import { type Fresh, go } from "../state";
import { MODE } from "../rules";
import { DataSection } from "./DataSection";
import { MasterSwitch } from "./MasterSwitch";
import { Grid, Setting, PageLayout, Section } from "./Layout";
import type { PageProps } from "./Board";

export function SettingsPage(props: PageProps) {
  const { p, shell } = props;
  const { master } = p.settings;
  if (shell.sub === "master") return <MasterSwitch {...props} />;
  return (
    <PageLayout name="Configurações" about="Tudo aqui é salvo na hora. A aparência fica no cabeçalho, e o filtro de cada TV, na página dela.">
      <Grid>
        <Section name="Chave geral" about="Uma regra só para todas as TVs, por cima da regra de cada uma." aside={<Badge variant={!master ? "secondary" : master === "stop" ? "destructive" : "warning"}>{master ? "Ligada" : "Desligada"}</Badge>}>
          <Setting name={master ? MODE[master].name : "Cada TV segue a própria regra"} about={master ? MODE[master].means : "Use para parar ou liberar todas de uma vez."}><Button variant="outline" onClick={() => go("settings", "master")}>Abrir</Button></Setting>
        </Section>
        <Section name="Inicialização" about="Para o Pipa nunca ficar esquecido.">
          <Setting name="Abrir junto com o Windows" about={shell.autostart === null ? "Só funciona no programa gerado, não no modo de desenvolvimento." : "Começa quieto na bandeja, já acompanhando as TVs."}>
            <Switch aria-label="Abrir junto com o Windows" checked={!!shell.autostart} disabled={shell.autostart === null} onCheckedChange={(on: boolean) => window.pipa.autostart(on)} />
          </Setting>
        </Section>
        <Section name="Cartão da bandeja" about="Abre pelo ícone da Rabiola, ao lado do relógio.">
          <Setting name="Fixar na tela" about="Fica sobre as outras janelas. Desligado, some ao clicar fora."><Switch aria-label="Fixar na tela" checked={shell.pinned} onCheckedChange={(pinned: boolean) => window.pipa.save({ pinned })} /></Setting>
        </Section>
        <Section name="Atualizações" about={`Você usa a versão ${shell.version}.`}>
          <Setting name="Receber automaticamente" about="Baixa as versões estáveis do GitHub e troca quando o Pipa abrir. Seus dados não mudam.">
            <Switch aria-label="Receber atualizações automaticamente" checked={shell.updates} disabled={!shell.fresh} onCheckedChange={(updates: boolean) => window.pipa.save({ updates })} />
          </Setting>
          <Version fresh={shell.fresh} />
        </Section>
        <DataSection p={p} shell={shell} />
        <Section name="Programa" about="Fechar as janelas não para o Pipa: ele segue na bandeja.">
          <Setting name="Primeiros passos" about="A Rabiola mostra tudo de novo. Nada do que está salvo muda."><Button variant="outline" onClick={() => window.pipa.save({ welcomed: false })}>Rever</Button></Setting>
          <Setting name="Sair do Pipa" about="As TVs deixam de ser acompanhadas e nada mais é bloqueado."><Button variant="outline" onClick={() => window.pipa.leave()}>Sair</Button></Setting>
        </Section>
      </Grid>
    </PageLayout>
  );
}

function Version({ fresh }: { fresh: Fresh | null }) {
  if (!fresh) return <Setting name="Versão nova" about="Só funciona no programa gerado, não no modo de desenvolvimento."><Button variant="outline" disabled>Procurar</Button></Setting>;
  if (fresh.step === "ready") return <Setting name={`Versão ${fresh.version} pronta`} about="O Pipa fecha e reabre. Por alguns segundos, nada é bloqueado."><Button onClick={() => window.pipa.update()}>Atualizar agora</Button></Setting>;
  const busy = fresh.step === "looking" || fresh.step === "loading";
  const about = { idle: "Procure quando quiser, mesmo com a opção acima desligada.", looking: "Procurando no GitHub.", loading: `Baixando a versão ${fresh.version}: ${fresh.part}%.`, none: "Você já tem a mais nova.", failed: "Não deu certo. Confira a internet e tente de novo." }[fresh.step];
  return <Setting name="Versão nova" about={<span role="status">{about}</span>}><Button variant="outline" loading={busy} disabled={busy} onClick={() => window.pipa.look()}>Procurar</Button></Setting>;
}

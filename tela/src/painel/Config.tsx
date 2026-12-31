import { Badge, Button, Switch } from "@antoniobsilva/ui";
import { go } from "../estado";
import { MODE } from "../regras";
import { Chave } from "./Chave";
import { Grade, Linha, Pagina, Secao } from "./Pagina";
import type { PageProps } from "./Painel";

export function Config(props: PageProps) {
  const { p, shell } = props;
  const { master } = p.settings;
  if (shell.sub === "chave") return <Chave {...props} />;
  return (
    <Pagina name="Configurações" about="Tudo aqui é salvo na hora. A aparência fica no cabeçalho, e o filtro de cada TV, na página dela.">
      <Grade>
        <Secao name="Chave geral" about="Uma regra só para todas as TVs, por cima da regra de cada uma." aside={<Badge variant={!master ? "secondary" : master === "stop" ? "destructive" : "warning"}>{master ? "Ligada" : "Desligada"}</Badge>}>
          <Linha name={master ? MODE[master].name : "Cada TV segue a própria regra"} about={master ? MODE[master].means : "Use para parar ou liberar todas de uma vez."}><Button variant="outline" onClick={() => go("config", "chave")}>Abrir</Button></Linha>
        </Secao>
        <Secao name="Inicialização" about="Para o Pipa nunca ficar esquecido.">
          <Linha name="Abrir junto com o Windows" about={shell.autostart === null ? "Só funciona no programa gerado, não no modo de desenvolvimento." : "Começa quieto na bandeja, já acompanhando as TVs."}>
            <Switch aria-label="Abrir junto com o Windows" checked={!!shell.autostart} disabled={shell.autostart === null} onCheckedChange={(on: boolean) => window.pipa.autostart(on)} />
          </Linha>
        </Secao>
        <Secao name="Cartão da bandeja" about="Abre pelo ícone da Rabiola, ao lado do relógio.">
          <Linha name="Fixar na tela" about="Fica sobre as outras janelas. Desligado, some ao clicar fora."><Switch aria-label="Fixar na tela" checked={shell.pinned} onCheckedChange={(pinned: boolean) => window.pipa.save({ pinned })} /></Linha>
        </Secao>
        <Secao name="Programa" about="Fechar as janelas não para o Pipa: ele segue na bandeja.">
          <Linha name="Sair do Pipa" about="As TVs deixam de ser acompanhadas e nada mais é bloqueado."><Button variant="outline" onClick={() => window.pipa.leave()}>Sair</Button></Linha>
        </Secao>
      </Grade>
    </Pagina>
  );
}

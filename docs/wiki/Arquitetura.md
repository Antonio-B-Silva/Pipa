# Arquitetura

A tela não fala com a TV. Ela conversa com o `Motor.exe`, em Blood, por linhas de JSON: o motor escreve o estado na saída e lê as ordens na entrada.

| Pacote | Papel | Rede |
| --- | --- | --- |
| `lounge` | Monta e lê as mensagens do YouTube na TV | Não |
| `nucleo` | Regras, histórico e somas | Não |
| `linha` | Acompanha a TV, busca títulos e usa o controle | Sim |
| `motor` | Junta tudo para a tela | Por `linha` |
| `app` | Programa de terminal | Por `linha` |
| `tela` | Electron: painel, cartão, bandeja, preferências e miniaturas | Só miniaturas |

## Dados

Tudo fica em `dados/`, em arquivos JSON: histórico, regras, TVs, autorizações e preferências. A pasta é escolhida nesta ordem:

1. a variável `PIPA_RAIZ`;
2. a raiz do projeto, durante o desenvolvimento;
3. a pasta ao lado do programa, quando ela tem `dados/`;
4. `%APPDATA%\Pipa`.

## Interface

O painel e o cartão usam o Design System sem alterar componentes. As cores do tema ficam em `tela/src/app.css`, e toda página usa o molde `Pagina.tsx`. Um toque muda a tela na hora; se o motor não confirmar, a tela volta.

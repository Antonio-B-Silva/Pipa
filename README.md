<a id="topo"></a>

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="marca/rabiola-escuro.svg">
    <img src="marca/rabiola-claro.svg" alt="Rabiola, a pipa mascote do projeto" width="96">
  </picture>
  <h1>Pipa</h1>
  <p>Ele voa, você segura a linha: veja e cuide do que passa no YouTube das TVs de casa.</p>
  <p>
    <a href="docs/wiki/Home.md"><strong>Explore a documentação »</strong></a><br><br>
    <a href="#baixar">Baixar</a> ·
    <a href="https://github.com/Antonio-B-Silva/Pipa/issues/new?template=defeito.yml">Relatar um defeito</a> ·
    <a href="https://github.com/Antonio-B-Silva/Pipa/issues/new?template=ideia.yml">Sugerir uma ideia</a>
  </p>
</div>

<div align="center">

[![Testes](https://img.shields.io/github/actions/workflow/status/Antonio-B-Silva/Pipa/testes.yml?branch=main&style=for-the-badge&label=testes)](https://github.com/Antonio-B-Silva/Pipa/actions/workflows/testes.yml)
[![Versão](https://img.shields.io/github/v/release/Antonio-B-Silva/Pipa?style=for-the-badge&label=vers%C3%A3o)](https://github.com/Antonio-B-Silva/Pipa/releases/latest)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-MIT-FF5A1A?style=for-the-badge)](LICENSE)

</div>

![Painel do Pipa com o vídeo que está tocando na TV e o tempo de tela da semana](docs/capturas/inicio.png)

<details>
  <summary>Índice</summary>

- [Sobre o projeto](#sobre-o-projeto)
- [Baixar](#baixar)
- [Capturas de tela](#capturas-de-tela)
- [Tecnologias](#tecnologias)
- [Começando](#começando)
- [Uso](#uso)
- [Arquitetura](#arquitetura)
- [Qualidade](#qualidade)
- [Estado do projeto](#estado-do-projeto)
- [Privacidade](#privacidade)
- [Contribuindo](#contribuindo)
- [Licença](#licença)

</details>

## Sobre o projeto

Limitar o YouTube em uma TV costuma depender da conta ou do perfil que está aberto nela. O Pipa segue a TV: guarda o que passou e aplica as suas regras em qualquer perfil, a partir do computador.

### Funcionalidades

- Histórico por TV, com título, canal, link, horário, tempo assistido e perfil (infantil ou normal).
- Regras por canal e por vídeo: liberar, bloquear ou trocar por outro vídeo.
- Quatro filtros por TV: só gravar, filtrar, só liberados e parar tudo.
- Chave geral, que sobrepõe a regra de todas as TVs e depois devolve cada uma ao que era.
- Cartão ao lado do relógio do Windows, com o que está tocando e os controles.
- Tema claro e escuro, cores Papaya e Magenta, tamanho do texto, contraste, densidade, animações e tela cheia.

## Baixar

**[Baixar a versão estável para Windows (64 bits)](https://github.com/Antonio-B-Silva/Pipa/releases/latest/download/Pipa-windows-x64.zip)** · [Todas as versões](https://github.com/Antonio-B-Silva/Pipa/releases)

1. Extraia a pasta inteira para um lugar fixo.
2. Siga o `PRIMEIROS-PASSOS.txt` para vincular a TV.
3. Abra `Pipa\Pipa.exe`.

O programa ainda não tem assinatura digital, então o Windows pode avisar na primeira abertura. Para conferir o arquivo, compare o resultado abaixo com o `SHA256SUMS.txt` da mesma versão:

```powershell
Get-FileHash .\Pipa-windows-x64.zip -Algorithm SHA256
```

## Capturas de tela

| Vídeos | Regras |
| --- | --- |
| ![Lista de vídeos com horário, TV, perfil e regra](docs/capturas/videos.png) | ![Regras por canal](docs/capturas/regras.png) |
| **TVs** | **Chave geral** |
| ![Estado e filtro de cada TV](docs/capturas/tvs.png) | ![Chave geral ligada em parar tudo](docs/capturas/chave.png) |
| **Tema escuro** | **Cores Magenta** |
| ![Painel no tema escuro](docs/capturas/inicio-escuro.png) | ![Painel com as cores Magenta](docs/capturas/inicio-magenta.png) |

| Cartão da bandeja | Quando algo é parado | Aparência e acessibilidade |
| --- | --- | --- |
| <img src="docs/capturas/cartao.png" alt="Cartão com o vídeo que está tocando" width="250"> | <img src="docs/capturas/cartao-parado.png" alt="Cartão com a Rabiola sobre o vídeo parado" width="250"> | <img src="docs/capturas/aparencia.png" alt="Opções de aparência e acessibilidade" width="520"> |

As TVs, os horários e o histórico das imagens são de demonstração.

## Tecnologias

| Componente | Papel |
| --- | --- |
| [Blood](https://github.com/anomalyco/blood) | Conversa com a TV, regras e histórico |
| [Electron](https://www.electronjs.org) e [React](https://react.dev) | Painel, cartão e bandeja |
| [`@antoniobsilva/ui`](https://www.npmjs.com/package/@antoniobsilva/ui) | Design System da interface |
| `lounge` | Biblioteca do protocolo do YouTube na TV, sem dependência do Pipa |

## Começando

### Pré-requisitos

- Windows 10 ou 11
- Blood 0.0.28, LLVM e as ferramentas de C++ do Visual Studio
- Node.js 24 ou mais novo

### Instalação

```powershell
git clone https://github.com/Antonio-B-Silva/Pipa.git
cd Pipa
powershell -ExecutionPolicy Bypass -File gerar.ps1 -Testar
```

O programa sai em `Pipa\Pipa.exe`.

## Uso

Vincule a TV uma vez, com o código que ela mostra em **YouTube > Configurações > Vincular com código da TV**:

```powershell
blood run pipa.main -- parear Quarto
```

No perfil infantil, a TV só aceita ser pausada pelo controle dela. Autorize com a TV ligada, na mesma rede:

```powershell
blood run pipa.main -- controle Quarto IP-DA-TV
```

Depois, abra o Pipa. Fechar a janela não encerra: ele continua ao lado do relógio. O computador precisa ficar ligado para as regras valerem.

## Arquitetura

```mermaid
flowchart LR
  TV[TV com YouTube] <-->|Lounge, pela internet| linha
  TV <-->|Controle, pela rede de casa| linha
  linha --> motor
  nucleo[nucleo: regras e somas] --> motor
  motor <-->|JSON por linha| tela[tela: Electron]
  motor --> dados[(dados/)]
  terminal[app: terminal] --> linha
```

| Pasta | O que tem |
| --- | --- |
| `lounge/` | Protocolo do YouTube na TV |
| `linha/` | Rede, acompanhamento e controle da TV |
| `nucleo/` | Regras, histórico e somas, sem rede e sem tela |
| `motor/` | O processo que a tela usa |
| `app/` | Programa de terminal, para vincular e diagnosticar |
| `tela/` | Painel, cartão e bandeja |

## Qualidade

```powershell
blood check
blood test
cd tela; npm run check; npm test
```

Os mesmos testes rodam a cada mudança. Uma etiqueta `v*` na `main` testa, gera e publica a versão estável.

## Estado do projeto

| Área | Estado |
| --- | --- |
| Vincular e gravar o histórico | Testado em TV Samsung |
| Pausar no perfil infantil, pelo controle da TV | Testado em TV Samsung, com o programa de terminal |
| Bloquear, trocar e chave geral no novo painel | Testado com dados simulados; falta a TV real |
| Trocar o vídeo no perfil infantil | Não é possível: a TV só aceita tocar e pausar |
| Vincular a TV pelo painel | [Planejado](docs/ROTEIRO.md) |

O Pipa pausa ou troca depois que o vídeo começa; ele não impede os primeiros segundos. É um apoio, não substitui a presença de um adulto.

## Privacidade

O histórico, as regras e as autorizações das TVs ficam na pasta `dados`, no seu computador. O Pipa não tem conta, servidor nem telemetria: ele fala só com o YouTube e com a TV.

O Pipa é independente e não tem ligação com YouTube, Google ou Samsung. Ele usa um protocolo que não é documentado oficialmente e pode mudar.

## Contribuindo

Desenvolva em `sandbox`, valide em `preview` e promova para `main` somente uma versão aprovada. Leia o [guia de contribuição](CONTRIBUTING.md), o [código de conduta](CODE_OF_CONDUCT.md) e a [política de segurança](SECURITY.md).

## Licença

[MIT](LICENSE).

<p align="right">(<a href="#topo">voltar ao topo</a>)</p>

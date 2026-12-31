# Como contribuir

1. Para algo grande, abra antes uma [ideia](https://github.com/Antonio-B-Silva/Pipa/issues/new?template=ideia.yml) e combine o caminho.
2. Crie um ramo a partir de `sandbox` e abra o pull request para `sandbox`.
3. Confira tudo com `powershell -ExecutionPolicy Bypass -File gerar.ps1 -Testar`.

## Ramos

| Ramo | Para quê |
| --- | --- |
| `sandbox` | Desenvolvimento |
| `preview` | Validação, de preferência com uma TV real |
| `main` | Versão estável |

## Regras do código

- **Regras sem rede em `nucleo/`.** Toda regra nova vem com teste.
- **Interface só com o Design System.** Use os componentes de `@antoniobsilva/ui` sem alterar e o molde `tela/src/painel/Pagina.tsx`.
- **Sem código morto.** O que deixou de ser usado sai no mesmo pull request.
- **Sem dados reais.** Nada de `dados/`, códigos de TV, endereços de rede ou histórico, nem em testes e capturas.
- **Mensagens de commit** no formato `tipo: o que muda`, como `fix: mantém o bloqueio depois de tocar de novo`. Tipos: `feat`, `fix`, `docs`, `test`, `refactor`, `ci`, `chore`.

## Publicar uma versão

1. Atualize a versão em `tela/package.json` (`npm version 0.2.0 --no-git-tag-version`) e o `CHANGELOG.md`.
2. Leve de `preview` para `main`.
3. Crie a etiqueta na `main`: `git tag v0.2.0` e `git push origin v0.2.0`.

O GitHub testa, gera o pacote e publica. Se a etiqueta não bater com a versão, nada é publicado.

## Wiki

A wiki é escrita em `docs/wiki/` e copiada para a aba Wiki quando chega à `main`. Não edite direto na aba: a próxima cópia apaga.

# Desenvolvimento

## Preparar

Instale a [Blood](https://github.com/anomalyco/blood) 0.0.28, o LLVM, as ferramentas de C++ do Visual Studio e o Node.js 24 ou mais novo. Depois:

```powershell
powershell -ExecutionPolicy Bypass -File gerar.ps1 -Testar
```

## Dia a dia

| Comando | Onde | Para quê |
| --- | --- | --- |
| `blood check`, `blood test` | raiz | Conferir e testar a parte em Blood |
| `npm start` | `tela` | Abrir a tela com o `Motor.exe` da raiz |
| `npm run check`, `npm test` | `tela` | Conferir e testar a tela |
| `gerar.ps1` | raiz | Gerar `Pipa\Pipa.exe` |
| `gerar.ps1 -Testar -Zip` | raiz | Gerar o mesmo pacote de uma versão |

Para não usar os seus dados, aponte `PIPA_RAIZ` para uma pasta de teste.

## Integração contínua

| Arquivo | Quando | O que faz |
| --- | --- | --- |
| `testes.yml` | A cada mudança | Confere e testa as duas partes |
| `versao.yml` | Etiqueta `v*` na `main` | Testa, gera o pacote e publica a versão estável |
| `wiki.yml` | Mudança em `docs/wiki` na `main` | Copia para a aba Wiki |

A aba Wiki precisa ter uma primeira página criada pelo site antes da primeira cópia.

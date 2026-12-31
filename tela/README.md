# Tela do Pipa

Electron e React só na tela; quem fala com a TV, bloqueia e guarda o histórico
é o `Motor.exe`, em Blood (`../motor`). Os dois conversam por linhas de JSON:
o motor escreve o estado na saída e lê as ordens na entrada.

- Gerar o programa: `powershell -ExecutionPolicy Bypass -File gerar.ps1`, na
  pasta acima. Sai em `Pipa/Pipa.exe`.
- Durante o desenvolvimento, aqui: `npm start`, `npm test` e `npm run check`.

| Parte | O que é |
| --- | --- |
| `electron/` | bandeja, janelas, preferências, miniaturas e conversa com o motor |
| `src/tv.ts` | os estados da TV e o texto e a cor de cada um |
| `src/regras.ts`, `src/contas.ts` | regras e somas do histórico, sem tela |
| `src/estado.ts` | o que as duas janelas sabem, com resposta na hora ao toque |
| `src/cartao/` | o cartão da bandeja |
| `src/painel/` | o painel; toda página usa o molde de `Pagina.tsx`, e `Topo.tsx` é o cabeçalho com a navegação e a aparência |

Usa `@antoniobsilva/ui`, `icons` e `brand` sem alterar; `src/app.css` troca só
as cores do tema Papaya. Magenta são as cores originais.

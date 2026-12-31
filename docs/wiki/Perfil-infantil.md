# Perfil infantil

No perfil infantil a TV informa o que está tocando, mas ignora as ordens que chegam pelo YouTube. O Pipa então pausa pelo controle da própria TV, pela rede de casa.

1. Ligue a TV e veja o endereço IP dela nas configurações de rede.
2. Digite, na pasta do Pipa:

   ```powershell
   .\pipa-terminal.exe controle Quarto IP-DA-TV
   ```

3. Na TV, escolha **Permitir**.

## O que muda nesse perfil

| Ação | Perfil normal | Perfil infantil |
| --- | --- | --- |
| Gravar o histórico | Sim | Sim |
| Tocar e pausar | Sim | Sim, com o controle autorizado |
| Trocar por outro vídeo | Sim | Não: o vídeo é pausado |
| Anterior e próximo | Sim | Não |

O computador e a TV precisam estar na mesma rede. Se o endereço da TV mudar, repita o comando ou fixe o endereço no roteador.

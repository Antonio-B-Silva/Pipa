# Vincular a TV

1. Na TV, abra o YouTube em **Configurações > Vincular com código da TV**.
2. Na pasta do Pipa, abra o Terminal e digite, trocando `Quarto` pelo nome que quiser:

   ```powershell
   .\pipa-terminal.exe parear Quarto
   ```

3. Digite o código que aparece na TV.

Repita para cada TV. O código é passageiro: se vencer, gere outro. Não mostre a ninguém um código em uso.

Para ver se a TV responde, com um vídeo aberto:

```powershell
.\pipa-terminal.exe estado Quarto
```

Isso só consulta. Já `testar Quarto` toca e pausa o vídeo.

Se a TV usa o YouTube no perfil infantil, siga para [Perfil infantil](Perfil-infantil.md).

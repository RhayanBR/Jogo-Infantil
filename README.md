# game-nome

Brincadeiras educativas para a Julia, uma criança pequena que ainda não lê. Ela toca na tela, a voz do navegador fala em português, e os jogos ensinam letras, palavras e nomes de bichos.

Feito para celular e tablet (em pé e deitado), só com toque e voz.

## Jogos

- 👨‍👩‍👧 **Família**: soletrar Papai, Mamãe e Julia, protegendo cada letra dos bichos.
- 🚲 **Palavras**: soletrar palavras com figuras que se mexem.
- 🐾 **Encontre os animais**: a voz pede um bicho e ela pega no pasto.
- 🏁 **Corrida dos animais**: cada toque acelera o bicho na corrida.
- 🐷 **Três porquinhos**: construir as casas e fugir do lobo.
- 🍎 **Monstrinho comilão**: derrubar maçãs e uvas para o monstrinho comer.
- 🦖 **Dinossauro**: o dinossauro come as folhas das árvores e a chuva faz elas crescerem de novo.
- 🌿 **Labirinto**: levar cada bicho pelo labirinto de arbustos, pegando as frutinhas do caminho, até o celeiro (que só abre com todas as frutinhas).
- 🔑 **Espião**: passar escondido do soldadinho (sem entrar na luz vermelha), pegar a chave e sair. Se ele vê, a polícia leva o bicho de volta.

No Labirinto e no Espião, o bicho anda com o controle de arrastar (`app/controle.js`): onde ela encosta o dedo aparece uma rodinha, e o bicho vai para o lado que ela puxa. No computador, as setinhas do teclado também valem.

## Como rodar

```
npm install
npm run dev
```

Feito com Next.js e React, sem backend: tudo roda no navegador.

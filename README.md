# Educa

Apps web para ajudar as crianças a aprender. Cada app fica numa pasta própria e é servida pelo GitHub Pages em `https://lflaranjeira.github.io/educa/`.

| App | Pasta | Endereço |
|---|---|---|
| Aprender a ler | `aprender-a-ler/` | https://lflaranjeira.github.io/educa/aprender-a-ler/ |

## Ativar o GitHub Pages (só da primeira vez)
Settings › Pages › Build and deployment: Source «Deploy from a branch», Branch `main`, pasta `/ (root)`, e depois «Save».

## Instalar no iPad
Abrir o endereço da app no Safari e tocar em Partilhar › «Adicionar ao ecrã principal». A app abre em ecrã inteiro e funciona sem internet.

## Atualizar uma app
Depois de alterar os ficheiros de uma app, aumentar a `VERSION` no `sw.js` dessa app (por exemplo, `ler-v1` passa a `ler-v2`) para os dispositivos instalados receberem a nova versão.

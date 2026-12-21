# R7 — Referência do Buraco Azul (Fase 4 do “Além da névoa”)

Alvo visual das Etapas N4A a N4E ([plano das Fases 2 a 5](../PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md)).
As capturas das vistas (`capturas/*.jpg`, `capturas/medidas.json`) são de uma cena simples, em 1366×768, com as peças e o
relevo do jogo; o dragão é uma cápsula.

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/j16-nevoa-r7/?vista=anel-cima
# Modo interativo (parede, câmera e escuro):
# http://localhost:5173/docs/planos/j16-nevoa-r7/?nadar=1
```

Capturas:

```bash
node docs/planos/j16-nevoa-r7/capturar.mjs http://localhost:5173
```

## Arquivos

| Arquivo | Destino no jogo |
|---|---|
| `buraco-azul.js` | `Games/ilhas-dos-dragoes/buraco-azul.js` (N4A) |
| `pecas-azul.js` | `Games/ilhas-dos-dragoes/cena/pecas-azul.js` (N4A) |
| `alem-fase4.css` | Fim de `Games/ilhas-dos-dragoes/ilhas-dos-dragoes.css` (N4B) |
| `figuras/*.svg` | `public/figuras/dragoes/` (N4E) |
| `telas.js`, `cena.js`, `index.html`, `capturar.mjs` | Apenas referência |
| `piloto-fase4.mjs` | Joga a ilha inteira com teclas: `node docs/planos/j16-nevoa-r7/piloto-fase4.mjs http://localhost:5173 aventura` |

`buraco-azul.js` e `pecas-azul.js` são cópias dos do jogo, trocando só os imports: um teste (`nevoa-n0d`) confere.
As capturas `jogo-f4-*.jpg` são do jogo de verdade, tiradas pelo piloto (a `4-baleia`, à parte, com o filhote à vista).

## O que a R7 fixou

- Farol exatamente em `(1700, 430)` → rumo de `45,00°` até a Ilha do Dragão-Névoa `(2110, 20)`.
- Poço deslocado para `(1730, 478)`, raio `45 m`, profundidade `60 m` (folga de ~11,6 m até o farol).
- Furo circular de raio `120 m` no plano do fundo do mar (`y = -12,5 m`) sob o anel: zero frestas na borda.
- Caverna lateral em `(1768, -26, 478)` (decisão W8: 26 m de fundo para caber no limite de 30 m do Passeio, W9), com estalactites e concha presente opcional.
- Abertura do recife a oeste (`z ≈ 430`, largura `32 m`, fundo `-8,6 m`).
- Telas: profundímetro de 60 m com 5 corais, anotação de cor e pergunta da estalactite.
- Revisão (2026-12-21): o poço é uma malha só (`criarParedeDoPoco`), com a boca da caverna aberta; o relevo deixa um vão
  ali (`vao`). O filhote de baleia começa em `(1672, 350)`, a uns 130 m da abertura. A jubarte tem o nariz em `+x`.

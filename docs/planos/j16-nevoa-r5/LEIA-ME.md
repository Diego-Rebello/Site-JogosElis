# R5 — Referência da Ilha das Pegadas (Fase 2 do “Além da névoa”)

Alvo visual das Etapas N2A a N2F ([plano das Fases 2 a 5](../PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md)).
As capturas usam o renderizador e os módulos reais do jogo em 1366×768 (`capturas/*.jpg` e `capturas/medidas.json`).

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/j16-nevoa-r5/?vista=vale
```

Capturas:

```bash
node docs/planos/j16-nevoa-r5/capturar.mjs http://localhost:5173
```

## Arquivos

| Arquivo | Destino no jogo |
|---|---|
| `ilha-das-pegadas.js` | `Games/ilhas-dos-dragoes/ilha-das-pegadas.js` (N2A) |
| `pecas-pegadas.js` | `Games/ilhas-dos-dragoes/cena/pecas-pegadas.js` (N2A) |
| `alem-fase2.css` | Fim de `Games/ilhas-dos-dragoes/ilhas-dos-dragoes.css` (N2B) |
| `figuras/*.svg` | `public/figuras/dragoes/` (N2F) |
| `telas.js`, `cena.js`, `index.html`, `capturar.mjs` | Apenas referência |

## O que a R5 fixou

- Praia oeste (`x <= 1132`) bit a bit idêntica à da R4.
- Farol exatamente em `(1235, 20)` → rumo de `90,00°` até a Ilha do Dragão-Névoa `(2110, 20)`.
- Rio do vale descendo em `y = 0` com canal fundo (`y ≈ -2,2 m`) e raso em `(1288, 95)` (`y ≈ -0,65 m`, ≤ 1 m).
- Todos os lugares de missão em `x >= 1155`, platôs secos (`y > 2,5 m`), inclinação < 0,35.
- 4 bichos com versão viva e estátua (1 chamada) para > 40 m.
- A pegada gigante mede 4 m do calcanhar às garras, com os 4 dedos para o leste.
- Régua nos 3 níveis (`passeio`, `aventura`, `desafio`), com dica, dono, pegada gigante de 4 m e página especial do caderno.

## Revisão do Claude (2026-12-20)

- `telas.js` abre a régua e a página do caderno **do jogo**, em vez de desenhar uma cópia.
- `pecas-pegadas.js` mudou no farol (feixe e névoa), na pegada de 4 m, no ramo e ganhou a régua largada no chão.
- `cena.js` põe o pedaço na ponte: sem isso, nasciam árvores no meio da manada nas fotos.
- As capturas `jogo-f2-*.jpg` são do jogo de verdade, tiradas pelo `piloto-fase2.mjs`, que joga a ilha inteira:
  `node docs/planos/j16-nevoa-r5/piloto-fase2.mjs http://localhost:5173 aventura docs/planos/j16-nevoa-r5/capturas`

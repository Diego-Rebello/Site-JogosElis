# R6 — Referência do Jardim Gigante (Fase 3 do “Além da névoa”)

Alvo visual das Etapas N3A a N3E ([plano das Fases 2 a 5](../PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md)).
As capturas usam o renderizador e os módulos reais do jogo em 1366×768 (`capturas/*.jpg` e `capturas/medidas.json`).

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/j16-nevoa-r6/?vista=jardim-fechado
```

Capturas:

```bash
node docs/planos/j16-nevoa-r6/capturar.mjs http://localhost:5173
```

## Arquivos

| Arquivo | Destino no jogo |
|---|---|
| `jardim-gigante.js` | `Games/ilhas-dos-dragoes/jardim-gigante.js` (N3A) |
| `pecas-jardim.js` | `Games/ilhas-dos-dragoes/cena/pecas-jardim.js` (N3A) |
| `alem-fase3.css` | Fim de `Games/ilhas-dos-dragoes/ilhas-dos-dragoes.css` (N3B) |
| `figuras/*.svg` | `public/figuras/dragoes/` (N3E) |
| `telas.js`, `cena.js`, `index.html`, `capturar.mjs` | Apenas referência |

## O que a R6 fixou

- Farol exatamente em `(1695, -395)` → rumo de `135,00°` até a Ilha do Dragão-Névoa `(2110, 20)`.
- Todas as ~75 flores gigantes usam `InstancedMesh` (uma malha por parte: caule, folhas, botão, pétalas por cor).
- Espaçamento mínimo entre caules `>= 10,5 m` (o dragão adulto tem 8 m de ponta a ponta das asas).
- Colmeia em `(1670, -395)`; 9 flores da dança em rumos separados por exatamente `40,0°` (3 boas + 6 parecidas).
- 4 botões altos com espinhos ao redor do posto do dragão-nuvem `(1640, -355)` para a Rajada em dupla no Desafio.
- Desenho do rabo em curva de 40 m de flores amassadas com orvalho, com a flor caída (`presente: 'flor'`) na ponta.
- Telas da dança nos 3 níveis (`passeio`, `aventura`, `desafio`), modal de fração e página especial “A dança das abelhas”.

## Revisão do Claude (2026-12-21)

- `telas.js` é um desenho parado. No jogo a abelha anda na dança, “Ver de novo” recomeça e “devagar” é metade da velocidade.
- `pecas-jardim.js`: as pétalas voltaram a aparecer (a malha saía vazia); os 12 botões da missão são coloridos e maiores,
  os outros são verdinhos; o rabo ficou contínuo e afina na ponta; o pólen virou poeirinha nas asas.
- Borboletas e mariposas ganharam asas de verdade (eram retângulos).
- `jardim-gigante.js`: um fruto que nascia dentro de um caule mudou de lugar.
- As capturas `jogo-f3-*.jpg` são do jogo de verdade, tiradas pelo `piloto-fase3.mjs`, que joga a ilha inteira:
  `node docs/planos/j16-nevoa-r6/piloto-fase3.mjs http://localhost:5173 aventura docs/planos/j16-nevoa-r6/capturas`

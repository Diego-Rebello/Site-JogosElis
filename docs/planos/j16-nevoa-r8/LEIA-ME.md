# R8 — Referência do Dragão-Névoa (Fase 5 do “Além da névoa”)

Alvo visual das Etapas N5A a N5D ([plano das Fases 2 a 5](../PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md)).

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/j16-nevoa-r8/?vista=escala-jogo
```

Capturas:

```bash
node docs/planos/j16-nevoa-r8/capturar.mjs http://localhost:5173
```

## Arquivos

| Arquivo | Destino no jogo |
|---|---|
| `ilha-da-nevoa.js` | `Games/ilhas-dos-dragoes/ilha-da-nevoa.js` (N5A) |
| `pecas-nevoa.js` | `Games/ilhas-dos-dragoes/cena/pecas-nevoa.js` (N5A) |
| `alem-fase5.css` | Fim de `Games/ilhas-dos-dragoes/ilhas-dos-dragoes.css` (N5A) |
| `figuras/*.svg` | `public/figuras/dragoes/` (N5A) |
| `telas.js`, `cena.js`, `index.html`, `capturar.mjs` | Apenas referência |
| `piloto-fase5.mjs` | Joga a Fase 5 inteira com teclas: `node docs/planos/j16-nevoa-r8/piloto-fase5.mjs http://localhost:5173 aventura [pasta-das-fotos] [tudo\|morro\|depois]` (uns 8 min em `tudo`) |

## O que a R8 fixou

- Ilha do Dragão-Névoa em `(2110, 20)`, raio `130 m` (quadrado **O5**).
- Modelo próprio de **82 m** (11× o adulto, rabo ~40 m, decisão W5): corpo mesclado numa malha única; apenas `cabeca`, `palpebra` e `pontaRabo` se movem.
- Praia oeste plana para pouso seguro; 3 marcas de aproximação no seco a `45 m` (`ramo`), `25 m` (`flor`) e `12 m` (`concha`) da cabeça.
- 6 quadrados de mar livre para o morro dormir depois do `fim`: `J3, K2, K7, M5, O3, O6`.
- `nuvensDaPassagem()` substitui a parede de névoa depois do `fim` (decisão W14).
- Revisão (2026-12-21): levantando, a cabeça sobe junto com o corpo (antes descolava do pescoço); a tela dos rumos não
  diz mais o quadrado (a captura `tela-rumos-aventura.jpg` ainda mostra o texto antigo, “Clique no quadrado O5”). Ver o
  bloco “Revisão do Claude” da Fase 5 no plano.

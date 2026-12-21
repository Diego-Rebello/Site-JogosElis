# P21 — Referência do Vale dos Dinos

Alvo visual e dados do [plano](../PLANO-P21-VALE-DOS-DINOS.md). As capturas são 3D de verdade, em 1366×768, com os
modelos e o relevo que vão para o jogo. O HUD é HTML com as medidas finais.

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/p21-referencia/?vista=jogo
node docs/planos/p21-referencia/conferir.mjs                                  # confere vale, estrelas e missões
GPU=1 sh docs/planos/p21-referencia/capturar-tudo.sh http://localhost:5173    # as 14 capturas, uns 12 s
```

## Arquivos

| Arquivo | Destino no jogo | Etapa |
|---|---|---|
| `vale.js` | `rael/vale-dos-dinos/vale.js` (só o caminho do import muda) | 0B |
| `plantas.js` | `rael/vale-dos-dinos/cena/plantas.js` | 0B |
| `dinos.js` | `rael/vale-dos-dinos/cena/dinos.js` | 0C |
| `vale.css` | base de `rael/vale-dos-dinos/vale-dos-dinos.css` | 1B |
| `figuras/*.svg` | `public/figuras/dinos/` | 1B |
| `conferir.mjs` | as mesmas contas viram `tests/vale-dos-dinos-vale.test.js` | 0B |
| `cena.js`, `telas.js`, `index.html`, `capturar*` | só referência | — |

## O que cada captura mostra

| Captura | Alvo de |
|---|---|
| `escolha` | tela inicial: os dinos e um botão só |
| `jogo` | câmera de trás, estrelas, missão e balão da mamãe |
| `ovos` | ovo na cabeça, ninho, botão de ação |
| `ajuda` | o jogo **falando**: botão verde com ondas, pegadas douradas e facho de luz |
| `rugido` | Floresta das Samambaias; o botão de ajuda **chamando**, sem som |
| `pedras`, `ossos`, `lago`, `voo` | os outros dinos e regiões |
| `vale` | o vale inteiro visto de cima (a névoa está desligada só nesta) |
| `dinos`, `filhotes`, `costas` | os modelos |
| `tela-pausa` | pausa sem texto |

## O que falta na referência, de propósito

A água é lisa, as estrelas são desenhadas uma a uma e o chão tem um nível de detalhe só. As etapas 0B, 1A e 3A dizem
como fica no jogo. Os filhotes usam o modelo cheio (até 12.840 triângulos); a 0C pede uma versão leve.

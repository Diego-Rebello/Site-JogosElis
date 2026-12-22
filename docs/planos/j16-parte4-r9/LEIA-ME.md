# R9 — Referência da Fase A da Parte 4 (“As primeiras casas”)

Alvo visual das Etapas 4A a 4D ([plano](../PLANO-J16-EXPANSAO-PARTE4.md), decisões Y1–Y16 de 2026-12-21).
**Não é o jogo:** é uma página que monta as cenas com as peças do jogo e mostra as telas novas em DOM/CSS. As etapas
copiam daqui as peças, os lugares, as falas e as medidas, e comparam o resultado com as capturas.

**Tudo aqui é do 4.º ano** (correção do Diego em 2026-12-21; a regra está na seção 8 do plano).

Feita e conferida pelo Claude em 2026-12-21. **Esperando o ok do Diego.**

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/j16-parte4-r9/?vista=brasa-depois
```

| Parâmetro | Valores |
|---|---|
| `vista` | `desenhos`, `brasa-antes`, `brasa-depois`, `placas`, `placas-10s`, `placas-fim`, `pedido`, `crescer`, `lanterna-dia`, `lanterna-noite`, `gelo-antes`, `gelo-depois`, `gelo-noite`, `blocos-vazio`, `blocos-pilha`, `blocos-obra`, `luzes-longe` |
| `vista`, com a **câmera do jogo** | `desenhos-jogo`, `brasa-jogo`, `brasa-longe`, `gelo-jogo`, `gelo-longe` |
| `tela` | `chamado`, `desenhos`, `pista`, `problema`, `aposta`, `derretendo`, `ordem`, `vezes`, `vezes-dica`, `pedido`, `cresceu`, `contagem`, `contagem-pilha`, `contagem-dica`, `construir`, `caderno` |
| `nivel` | `passeio`, `aventura`, `desafio` (padrão: `desafio`, o da Elis) |
| `sem=casas` | o mesmo ponto sem as peças novas, para medir a diferença |

Com o servidor rodando:

```bash
node docs/planos/j16-parte4-r9/capturar.mjs http://localhost:5173                  # todas + medidas.json
node docs/planos/j16-parte4-r9/capturar.mjs http://localhost:5173 pedido,crescer   # só estas
node docs/planos/j16-parte4-r9/conferir.mjs                                        # lugares e contas, sem navegador
```

O capturador abre 3 Chromes ao mesmo tempo (`LOTES=1` para um só). Ele usa SwiftShader: partículas (`THREE.Points`) não
aparecem, por isso os brilhos de crescer daqui são malhas.

## Arquivos

| Arquivo | O que é | Destino no jogo |
|---|---|---|
| `casas-lugares.js` | os 7 pontos, a base e as peças das duas casas, a laje, os 5 passos | `casas-lugares.js` (4A, 4B), trocando só o import |
| `casa-brasa.js` | placas, tempos, falas e dicas | `casa-brasa.js` (4C) |
| `casa-gelo.js` | as pilhas, a conta, pôr e tirar bloco, guardar a obra em 88 letras, falas e dicas | `casa-gelo.js` (4D) |
| `entradas.js` | os 24 ids da aba e o texto final das 6 entradas da Fase A | `dados.js` (4A, 4C, 4D) |
| `desenhos.js` | os 7 desenhos a giz de cera, em canvas | `desenhos.js`, no pedaço `casas` (4B) |
| `pecas-casas-a.js` | casas, base, lanterna, placas, cubo, laje, blocos, cursor, varal, marca do pedido | `cena/pecas-casas-a.js` (4B a 4D) |
| `casas.css` | só o que é novo | fim de `ilhas-dos-dragoes.css` |
| `figuras/*.svg` | `casa`, `iglu`, `lanterna`, `placas`, `blocos`, desenhos nossos | `public/figuras/dragoes/` |
| `telas.js`, `cena.js`, `index.html`, `capturar.mjs`, `conferir.mjs` | a página, o capturador e a conferência | não vão |

`brilhoDeCrescer` e `riscosDeVento` também não vão: o jogo já tem os pontinhos de crescer e os riscos da Rajada.

## O que cada captura precisa acertar

| Captura | O que a etapa precisa acertar |
|---|---|
| `desenhos`, `desenhos-jogo` | os 7 desenhos se reconhecem, também com a câmera do jogo. O papel é 1 malha |
| `brasa-antes`, `brasa-depois` | antes, só costelas de pedra vermelha; depois, a parede clara de pedra-pomes. O jovem passa pela porta |
| `placas`, `placas-10s`, `placas-fim` | as 3 colunas dos termômetros na **mesma** altura; cada cubo encolhe no seu tempo e deixa uma poça |
| `pedido` | o anel e a seta mostram o alvo sem depender da cor; quem sopra é o filhote |
| `crescer` | o jovem no meio, ela de um lado e o pai do outro |
| `lanterna-dia`, `lanterna-noite` | a mesma lanterna nas 7 casas, só muda a cor. **Nenhuma luz de verdade** |
| `gelo-antes`, `gelo-depois`, `gelo-noite` | o rombo se vê; fechado, vira iglu com túnel. Blocos em 4 tons de azul, para não sumir na neve |
| `blocos-*` | a câmera parada da construção: cabe a laje inteira; o cursor aparece em qualquer bloco |
| `luzes-longe` | as duas luzes, vistas de 235 m de altura |

O nome do dragão, os dos filhotes e os contadores são exemplos. O jogo usa os do jogo salvo.

## Medidas

Tela de 1366 × 768, em SwiftShader, sem partículas. Valem para comparar uma cena com ela mesma, não como
medida do jogo inteiro. “Sem” é a mesma vista aberta com `?sem=casas`. Tudo está em `capturas/medidas.json`.

| Vista | Chamadas sem → com | Triângulos sem → com | O que entrou |
|---|---|---|---|
| `desenhos-jogo` | 145 → 149 (+4) | 290.352 → 291.516 (+1.164) | o varal dos desenhos |
| `brasa-jogo` | 187 → 191 (+4) | 270.194 → 283.076 (+12.882) | a casa do brasa |
| `brasa-longe` | 176 → 180 (+4) | 372.724 → 385.606 (+12.882) | a casa do brasa |
| `gelo-jogo` | 155 → 167 (+12) | 236.850 → 243.052 (+6.202) | a casa do gelo, a laje e uma obra de 3 cores |
| `gelo-longe` | 90 → 102 (+12) | 199.652 → 205.854 (+6.202) | o mesmo, a uns 67 m |
| `luzes-longe` | 151 → 156 (+5) | 239.576 → 248.556 (+8.980) | as duas casas, à noite |

- **A casa custa 4 chamadas** porque base, casa e poste são uma malha só (`casaInteira`). Separados, eram de 46 a 54.
- **As outras 8 do gelo** são a laje e os blocos. A 4D precisa apagá-los de longe, como a lanterna já faz com o vidro.
- O teto do plano (até 4 chamadas a mais nos pontos distantes da folha 1) foi medido no jogo no fim da 4D e cumprido; os números
  estão em “Como ficou a Fase A”, no plano.

Caixas das telas, em px (`x, y, largura × altura`):

| Tela | Caixa principal | Partes |
|---|---|---|
| `tela-chamado`, `tela-problema` | balão 16, 605, 560 × 147 | teclas 896, 670, 454 × 82 |
| `tela-desenhos` | tela inteira | lista 99, 240, 1168 × 228 |
| `tela-pista` | pista 16, 664, 468 × 88 | teclas iguais |
| `tela-aposta` (Passeio) | painel 946, 112, 404 × 470 (394) | placas 967, 247, 362 × 253 (177) |
| `tela-derretendo` | painel 404 × 421 | relógio 967, 181, 362 × 38; placas 967, 231, 362 × 220 |
| `tela-ordem` | painel 404 × 471 | placas 967, 247, 362 × 253 |
| `tela-vezes` (com dica) | painel 404 × 440 (512) | conta 967, 479, 362 × 52; dica 967, 543, 362 × 60 |
| `tela-pedido` | prova 1118, 112, 232 × 274 | ação 16, 610, 350 × 46 |
| `tela-cresceu` | faixa 524, 112, 318 × 81 | balão igual ao do chamado |
| `tela-contagem`, passo 1 | painel 404 × 277 | conta 967, 274, 362 × 52 |
| `tela-contagem-pilha`, passo 2 (`-dica`) | painel 404 × 295 (378) | camada 967, 247, 362 × 32; conta 967, 291, 362 × 52; dica 967, 355, 362 × 71 |
| `tela-contagem-passeio`, `-aventura` | painel 404 × 499 e 404 × 342 | camadas 967, 274, 362 × 162; respostas 967, 335, 362 × 56 |
| `tela-construir` | barra 96, 660, 1174 × 92 | cores 115, 673, 407 × 66; pronto 1063, 678, 188 × 57; conta 581, 16, 205 × 78 |
| `tela-caderno` | página 87, 38, 596 × 692 | abas 115, 113, 540 × 144; detalhe 683, 38, 596 × 692 |

Nenhum texto sai da caixa. Só a página do caderno passa da altura, e ela rola, como hoje.

## O que a R9 mostrou (já está no plano)

1. **De cima da ilha do céu não se vê nenhuma das outras 6 casas.** O chão da própria ilha tapa: as luzes ficam de 16° a
   31° abaixo do horizonte. O plano dizia que dava, porque a conta não incluía as ilhas do céu. De (−45, 235, −60), as 7
   aparecem. A noite final ganha uma câmera própria, que a R11 enquadra.
2. **A casa do gelo virou duas coisas:** o iglu e, ao lado, a laje dos blocos. Num lugar só, a construção livre teria de
   apagar a casa.
3. **A conta é de uma pilha, e não de um forte com porta.** Um forte maciço não parece casa, e uma pilha tem bloco
   escondido de verdade: à vista ficam 7 de 8, 14 de 18 e 22 de 34. Quem responde 22 recebe a dica do bloco escondido.
   No Desafio, a conta vem em dois passos: a camada cheia (12) e depois a pilha (34).
4. **A casa do brasa cresceu de 5 para 5,8 m**, para o jovem caber na porta, e andou 2,5 m. As costelas são de pedra
   vermelha: de basalto, sumiam na encosta.
5. **O capim fura o piso.** Cada base precisa de uma clareira em `relva.js`. A R9 faz isso por fora (`abrirClareiras`).
6. **A obsidiana fica:** apareceu a medida (fontes, abaixo).
7. **Q gira, E põe.** Na contagem, E não faz nada, para não ter dois sentidos.
8. **As falas não usam “o” nem “a” antes do nome:** é a Elis quem escolhe os nomes.

## Fontes dos “De verdade”

| Entrada | Fonte, aberta em 2026-12-21 |
|---|---|
| `gelo-que-derrete` | [BNCC, no documento do MEC](http://basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf), EF04CI03: a mudança de estado da água é reversível |
| `casa-do-brasa` | [Baukobox](https://baukobox.de/en/knowledge/979-insulation-pumice): a pedra-pomes isola por causa dos poros com ar. É um isolante fraco perto dos modernos; o texto só diz “devagar” |
| a ordem das placas | [Bagdassarov e Dingwell, 1994](https://epub.ub.uni-muenchen.de/6040/2/Dingwell_Donald_6040.pdf): a espuma feita de obsidiana leva cerca de 10 vezes menos calor que ela, a uns 1.000 °C. O metal na frente: [PASCO](https://cdn.pasco.com/product_document/MELT_Manual_2024-01-03.pdf) e [UC Santa Cruz](https://ucscphysicsdemo.sites.ucsc.edu/?p=4978) |
| `casa-do-gelo` | [Igloo](https://en.wikipedia.org/wiki/Igloo): fora pode fazer −45 °C, e dentro, de −7 a 16 °C, só com o calor do corpo |
| `brasa-jovem`, `gelo-jovem` | [Águias-reais na Escócia](https://pmc.ncbi.nlm.nih.gov/articles/PMC3833264/): 24 aves; saíram de 39 a 250 dias depois de voar |
| `blocos-de-neve` | é a multiplicação com fileiras iguais (EF04MA06) |

Os 8, 16 e 32 segundos são do jogo, e não de medida: a tela diz “relógio acelerado”.

## Fora da R9

- Som, e a animação do voo do filhote até o alvo (as capturas são um quadro parado).
- O desempenho no jogo: é medido com `?medir` nas etapas.
- As outras 5 casas: a cor da lanterna e o desenho já existem; o resto é da R10 e da R11.

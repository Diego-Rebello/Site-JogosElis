# Plano P22 — **Escavadeira** (jogo novo do Rael)

> Escrito em 2026-12-23, a pedido do Diego. Branch `p22-escavadeira`, saindo da `main`.
> **Situação:** protótipo (Fase 1) e as duas primeiras ideias da Fase 3, caminhão e caixa guardada, prontos para jogar.
> Para abrir: `npm run dev` e depois `http://localhost:5173/rael/escavadeira/`.

## A ideia

Uma escavadeira de brinquedo numa caixa de areia, no quintal, com cara de **foto de perto no fim da tarde**.
Nos outros jogos 3D do site, o mundo já vem pronto e ele passeia por ele. Aqui **o chão é o brinquedo**: a areia sai,
amontoa, escorre e fica onde ele deixou. A água da mangueira corre por onde ele cavar.

Não tem missão, estrela, tempo, voz nem jeito de errar. O que puxa a brincadeira está à vista ou quase:

| Onde | O que acontece |
|---|---|
| Laguinho com mangueira e pato | a água corre por onde ele cavar |
| Barquinho encalhado | boia quando a água chega; também dá para empurrar |
| Morro com um laguinho no alto | abrindo a beirada, a água desce; uma nascente enche de novo, com limite para não inundar |
| Castelo e pirâmide de degraus | para derrubar |
| Dinossauro enterrado, com o crânio espiando | desenterrado, fica em pé e ruge; continua ali, sai do caminho quando empurrado e ruge de novo quando a escavadeira volta |
| X vermelho | debaixo dele tem um baú, que pula para fora e abre |
| Caminhão basculante | enche, vai, vira e volta |
| Bolinhas de gude | dez, enterradas pela caixa toda |

## Como se vê

A câmera fica **sempre atrás da escavadeira** e vira junto com ela: a seta da esquerda vira para a esquerda da tela. Um botão com
desenho de câmera mostra a caixa inteira de cima, e a escolha fica guardada. O mouse mira o braço também com ela andando, de um
lado ao outro; atrás da máquina o braço não vai, para não tapar a câmera.

## Como se joga

| O que ele faz | O que acontece |
|---|---|
| Setas ↑ ↓ | a escavadeira anda para a frente e de ré |
| Setas ← → | ela gira no lugar |
| Mexe o mouse | só o braço se mexe; a máquina não sai do lugar |
| Botão esquerdo | cava; segurando e andando, abre um canal |
| Botão direito | solta a areia |
| Direito no caminhão, com a concha cheia | despeja na caçamba; longe demais, o caminhão buzina |
| Qualquer botão no caminhão, com a concha vazia | ele buzina |

**O golpe da concha:** o braço estica um pouco além do ponto, morde com os dentes para baixo, puxa a areia para perto da cabine
enquanto a concha fecha e enche, e levanta cheia (cerca de 1,5 s). **Soltar:** a concha vira para fora, a areia escorre pela boca,
uma sacudida derruba o resto e ela fecha. O anel na areia mostra onde vai ser o próximo golpe.

Cada botão só faz a parte dele. Um clique rápido cava ou solta por inteiro, e soltar logo depois de cavar espera a vez.
Andando, o braço vai junto. No Mac, Control + clique
também solta. Os botões da tela ficam embaixo, longe de onde ele cava. Quatro desenhos ensinam, um de cada vez: as setas, mexer o mouse, o botão esquerdo e o direito. A casinha pede para segurar
1 s: um clique sem querer não apaga a brincadeira.

**O caminhão:** com umas três conchas ele buzina, dá ré apitando, vira a caçamba, faz um monte e volta. O pisca-pisca
chama quando a concha está cheia. Ele só anda em linha reta, numa pista onde a escavadeira não estaciona. Se ele apertar o
caminhão durante a viagem, o pedido fica lembrado e a concha despeja quando ele voltar. O monte que já está no fundo da
pista é empurrado: o caminhão sempre chega ao lugar dele.

**A caixa guardada:** ao sair e voltar, tudo está como ele deixou: buracos, água, castelo, caminhão e brinquedos. O botão do
castelinho, segurado por 1 s, traz a areia nova. Uma setinha de voltar aparece em seguida e traz a caixa anterior de volta,
até a terceira cavada.

## Decidido pelo Diego em 2026-12-23

- Ideia: caixa de areia, entre quatro opções.
- Controle: mouse ou trackpad. **Mudou depois de jogar:** só com o mouse ficou confuso; setas andam e o mouse cava e solta.
  **Na terceira vez que jogou:** esquerdo cava, direito solta, com movimento de concha de verdade: puxar e levantar.
- Entrega: plano curto e protótipo jogável antes do resto.
- Depois de jogar de novo: caixa um pouco maior, câmera fixa atrás da escavadeira e mais coisas para explorar.
- Primeiras ideias da Fase 3: caminhão basculante e guardar a caixa.
- Testes: o essencial, mais um crítico que não viu o trabalho, em até duas rodadas.

## Como o jogo é julgado

1. **Parece foto?** Uma captura parada deve passar por brinquedo de verdade à primeira vista.
2. **O Rael joga sem explicação?** Ele cava e despeja sozinho no primeiro minuto.
3. **É gostoso?** Ele continua mexendo depois de ter visto tudo.
4. **Roda liso?** Perto de 60 quadros por segundo no Mac do Diego. Em aparelho mais fraco, o jogo baixa a nitidez sozinho.

## Fases

| Fase | O que entra | Estado |
|---|---|---|
| **1 · Protótipo** | areia, água, escavadeira, caixa, castelo, barco, pato, bolinhas, som, luz e desfoque | pronta para jogar |
| **2 · Ajuste** | setas e dois botões; caixa de 10 × 7,6 (era 8 × 6); câmera atrás; morro, pirâmide, dinossauro e baú | pronto para jogar |
| **3 · Mais brincadeira** | caminhão basculante e caixa guardada (com o botão de areia nova) | prontos para jogar |
| **4 · No ar** | cartão na página do Rael, entrada no Vite, funcionar sem internet, README e suíte inteira | só com o ok do Diego |

**Ideias que sobraram:**

- **Trocar a ponta:** concha, rolo que alisa e forminha que faz torre de castelo.
- **Noite:** um botão apaga o sol, os faróis acendem e as bolinhas de gude brilham.

## Por dentro

| Arquivo em `rael/escavadeira/` | O que faz |
|---|---|
| `areia.js` | grade de 400 × 304 alturas: cavar, amontoar, escorrer. Só calcula o que está mexendo |
| `agua.js` | água entre quadradinhos vizinhos. A mangueira só enche até o nível do lago, abaixo da areia: não inunda |
| `maquina.js` | setas, mouse e botões: esteira, giro, alcance, braço e concha |
| `caminhao.js` | o caminhão: espera, sai de ré, vira, volta |
| `guardar.js` | grava e confere a caixa na chave `jogos-elis:escavadeira` (uns 560 kB) |
| `coisas.js` | bolinhas, barco, pato, baú e dinossauro |
| `cena/` | luz, chão, quintal, escavadeira, grãos e lente (three.js 0.187, sem dependência nova) |
| `som.js`, `tela.js` | som feito na hora; laço, mouse e câmera |

**Regras que não podem quebrar** (têm teste):

- A areia não some nem aparece: chão + concha + caçamba + grãos no ar dá sempre o mesmo total.
- Um canal do laguinho até a bacia leva água ao barco, e a caixa não inunda.
- A concha chega a qualquer canto da caixa, e a escavadeira nunca para na pista do caminhão.
- Um guardado estragado é ignorado por inteiro: abre a caixa nova.

**Conferir:** `npx vitest run tests/escavadeira` e `node docs/planos/p22-escavadeira/capturar.mjs <pasta> <roteiro>`, com os
roteiros `golpe` (a cavada e a soltura vistas de lado, quadro a quadro), `fotos`, `atras`, `achados`, `caminhao`, `mouse` e `guardar` (jogam com teclado e mouse de verdade e conferem), `ritmo` e `custo`. Os dois últimos medem tempo:
rodar sozinhos, com o computador calmo.

## Medido em 2026-12-23 (M1, janela de 1440 × 810 em tela retina)

- 60 quadros por segundo na mediana; 5% dos quadros passam de 33 ms (de 50 a 100 com o computador ocupado).
- A conta da areia e da água leva de 2 a 3 ms por quadro; o desenho, de 12 a 23 ms, conforme a nitidez.
- Canal cavado de ré, do barco ao lago: o barco boia de 1 a 21 s depois de soltar o botão, conforme o canal.
- O dinossauro acorda com umas 5 viagens de concha, sem capricho; o baú, com a primeira cavada no X.
- Guardar a caixa leva uns 34 ms.

## Sabido e ainda não resolvido

- A caixa mudou de tamanho: uma caixa guardada antes de 2026-12-23 à tarde não abre, e o jogo começa com areia nova.
- Passando por cima do barquinho, a escavadeira o arrasta para o seco. Dá para empurrar de volta.
- Em tela retina, o jogo começa nítido demais para a placa do M1 e engasga nos primeiros segundos, até baixar a nitidez sozinho.
- De frente e colada na parede da caixa, a escavadeira quase não tem espaço para puxar: o golpe sai curto.
- Castelo e pirâmide, derrubados, só voltam com areia nova.
- Encostada na beirada e olhando para fora, metade da tela é grama.
- O baú pode ser empurrado até a quina e ficar preso lá.

- Som, trackpad e aparelho mais fraco não foram conferidos.
- O pato pode ser empurrado para fora do lago e fica na areia até a água chegar nele.

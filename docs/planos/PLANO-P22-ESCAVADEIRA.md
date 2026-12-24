# Plano P22 — **Escavadeira** (jogo novo do Rael)

> Escrito em 2026-12-23, a pedido do Diego. Branch `p22-escavadeira`, saindo da `main`.
> **Situação:** protótipo (Fase 1) e as duas primeiras ideias da Fase 3, caminhão e caixa guardada, prontos para jogar.
> Para abrir: `npm run dev` e depois `http://localhost:5173/rael/escavadeira/`.

## A ideia

Uma escavadeira de brinquedo numa caixa de areia, no quintal, com cara de **foto de perto no fim da tarde**.
Nos outros jogos 3D do site, o mundo já vem pronto e ele passeia por ele. Aqui **o chão é o brinquedo**: a areia sai,
amontoa, escorre e fica onde ele deixou. A água da mangueira corre por onde ele cavar.

Não tem missão, estrela, tempo, voz nem jeito de errar. O que puxa a brincadeira está à vista: um laguinho num canto, um
barquinho encalhado no outro, um castelo para derrubar e bolinhas de gude enterradas.

## Como se joga

| O que ele faz | O que acontece |
|---|---|
| Mexe o mouse | a concha vai atrás; giro, braço e esteira se resolvem sozinhos |
| Aperta com a concha vazia | cava |
| Aperta e arrasta | abre um canal, com a areia indo para os lados |
| Aperta com a concha cheia | despeja |
| Aperta o caminhão com a concha cheia | despeja na caçamba |
| Aperta o caminhão com a concha vazia | ele buzina |

Um clique rápido também cava ou despeja por inteiro. A concha chega erguida ao ponto apertado e segue o risco que ele fez,
mesmo se riscou depressa. Um mousezinho desenhado ensina a primeira cavada e a primeira vez de despejar. A casinha pede
para segurar 1 s: um clique sem querer não apaga a brincadeira.

**O caminhão:** com umas três conchas ele buzina, dá ré apitando, vira a caçamba, faz um monte e volta. O pisca-pisca
chama quando a concha está cheia. Ele só anda em linha reta, numa pista onde a escavadeira não estaciona. Se ele apertar o
caminhão durante a viagem, o pedido fica lembrado e a concha despeja quando ele voltar. O monte que já está no fundo da
pista é empurrado: o caminhão sempre chega ao lugar dele.

**A caixa guardada:** ao sair e voltar, tudo está como ele deixou: buracos, água, castelo, caminhão e brinquedos. O botão do
castelinho, segurado por 1 s, traz a areia nova. Uma setinha de voltar aparece em seguida e traz a caixa anterior de volta,
até a terceira cavada.

## Decidido pelo Diego em 2026-12-23

- Ideia: caixa de areia, entre quatro opções.
- Controle: mouse ou trackpad.
- Entrega: plano curto e protótipo jogável antes do resto.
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
| **2 · Ajuste** | o que o Diego e o Rael disserem depois de jogar | espera o Diego |
| **3 · Mais brincadeira** | caminhão basculante e caixa guardada (com o botão de areia nova) | prontos para jogar |
| **4 · No ar** | cartão na página do Rael, entrada no Vite, funcionar sem internet, README e suíte inteira | só com o ok do Diego |

**Ideias que sobraram:**

- **Trocar a ponta:** concha, rolo que alisa e forminha que faz torre de castelo.
- **Noite:** um botão apaga o sol, os faróis acendem e as bolinhas de gude brilham.

## Por dentro

| Arquivo em `rael/escavadeira/` | O que faz |
|---|---|
| `areia.js` | grade de 320 × 240 alturas: cavar, amontoar, escorrer. Só calcula o que está mexendo |
| `agua.js` | água entre quadradinhos vizinhos. A mangueira só enche até o nível do lago, abaixo da areia: não inunda |
| `maquina.js` | do mouse à concha: modos, giro, alcance, braço e esteira |
| `caminhao.js` | o caminhão: espera, sai de ré, vira, volta |
| `guardar.js` | grava e confere a caixa na chave `jogos-elis:escavadeira` (uns 350 kB) |
| `coisas.js` | bolinhas, barco e pato |
| `cena/` | luz, chão, quintal, escavadeira, grãos e lente (three.js 0.187, sem dependência nova) |
| `som.js`, `tela.js` | som feito na hora; laço, mouse e câmera |

**Regras que não podem quebrar** (têm teste):

- A areia não some nem aparece: chão + concha + caçamba + grãos no ar dá sempre o mesmo total.
- Um canal do laguinho até a bacia leva água ao barco, e a caixa não inunda.
- A concha chega a qualquer canto da caixa, e a escavadeira nunca para na pista do caminhão.
- Um guardado estragado é ignorado por inteiro: abre a caixa nova.

**Conferir:** `npx vitest run tests/escavadeira` e `node docs/planos/p22-escavadeira/capturar.mjs <pasta> <roteiro>`, com os
roteiros `fotos`, `fotos2`, `caminhao`, `mouse` e `guardar` (jogam com o mouse de verdade e conferem), `ritmo` e `custo`. Os dois últimos medem tempo:
rodar sozinhos, com o computador calmo.

## Medido em 2026-12-23 (M1, janela de 1440 × 810 em tela retina)

- 60 quadros por segundo na mediana, com a nitidez automática em 1,04 (o máximo é 1,6). Há engasgos: 5% dos quadros passam de 33 ms.
- Um risco de 5 s do lago ao barco: o canal fica pronto cerca de 2 s depois de soltar e o barco boia em uns 16 s.
- Guardar a caixa leva uns 8 ms.

## Sabido e ainda não resolvido

- Som, trackpad e aparelho mais fraco não foram conferidos.
- O pato pode ser empurrado para fora do lago e fica na areia até a água chegar nele.

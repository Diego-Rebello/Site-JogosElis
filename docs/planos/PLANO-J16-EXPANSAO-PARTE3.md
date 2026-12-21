# Plano J16 — Expansão “Ilha Misteriosa”, Parte 3: **Os filhotes voam**

> Plano de execução da Parte 3, escrito pelo Claude em 2026-12-17, a partir da
> [proposta](PROPOSTA-J16-EXPANSAO-PARTE3.md) (decisões F1–F14 de 2026-12-17) e da referência R3
> (aprovada pelo Diego em 2026-12-17). Continua o `PLANO-J16-EXPANSAO.md` (Parte 1) e o
> `PLANO-J16-EXPANSAO-PARTE2.md` (Parte 2), ambos na `main`. Valem as seções 3 e 4 deles, salvo onde
> este plano diz outra coisa.
>
> **Referência:** `docs/planos/j16-expansao-r3/` (8 vistas e 10 telas: 18 capturas). Para abrir:
> `npm run dev` → `http://localhost:5173/docs/planos/j16-expansao-r3/?vista=licao-1`. O que cada captura
> mostra e as medidas em px estão no [LEIA-ME da R3](j16-expansao-r3/LEIA-ME.md).
>
> **Branch:** `j16-expansao-parte3`. Ela sai da `rajada-no-chao` (pouso suave, correr com R e o aviso do
> dente-de-leão), que ainda não está na `main`: a Parte 3 precisa do pouso suave e vai para a `main` junto
> com ele. Um commit por etapa. **Nunca mesclar nem enviar sem o Diego.**

---

## 1. Resumo para o Diego

### O que a Elis ganha

Os 7 filhotes nasceram e querem voar. A Elis vira a professora de voo e depois leva o bando até os pais.

| # | Momento | O que ela faz | O que muda |
|---|---|---|---|
| — | Abertura | na manhã seguinte ao 7.º nome, a Coruja chama: os filhotes estão tentando voar | os 7 filhotes na praia do berçário |
| 8 | **Escola de voo** | 3 lições com os 7 filhotes copiando em fila: decolar e pousar num círculo; subir e descer pela escada de anéis; a volta na ilha | entrada “Primeiro voo” |
| 9 | **O grande voo** | leva o bando em V até o Santuário, a nordeste, sem Rajada | entrada “Voo em V”; cada filhote pousa ao lado do pai ou da mãe |
| 10 | **Festa dos Filhotes** | de noite, assiste à festa (42 s) e vê o cartão final | entrada “Festa dos Filhotes”; os filhotes passam a morar no Santuário |
| — | Depois do fim | a cada manhã, um filhote pede um passeio; tecla F tira foto | página “Passeios” com carimbos |

A aba “Ilha Misteriosa” do caderno vai de 26 para 29 entradas.

### Antes de começar

- **A R3 está pronta e aprovada.** Cada etapa tem as capturas para comparar e os critérios em px.
- **O pouso suave vem junto.** A lição 1 é um treino de pouso, e a branch já tem o freio desde 25 m.
- **Sem validação com a Elis** (F14). Para compensar, os robôs dos testes jogam no Desafio, com a física
  do jogo, e a lição 1 aumenta o círculo depois de 3 pousos fora.
- **O desempenho é o maior risco.** Com F6, o Santuário passa a ter 14 dragões o tempo todo. A 3A mede
  antes de construir qualquer coisa.

### Decisões novas (propostas pelo Claude; **esperando o ok do Diego**)

| # | Decisão | Por quê |
|---|---|---|
| Q1 | **O progresso da Parte 3 mora num campo novo, `ilhaNova.parte3`.** O normalizador raso (`ilha-nova-base.js`) e o completo (`ilha-nova.js`) guardam esse campo. | É o mesmo cuidado da P2. Hoje o normalizador completo devolve um objeto com campos fixos e **apagaria** o `parte3`. |
| Q2 | **O círculo de pouso é escolhido uma vez, na abertura, e guardado em `parte3.circulo`.** Sai de `escolherCirculoDePouso(mudas, nivel)`. | O lugar preferido fica a 4,4 m de uma palmeira, e ela pode ter plantado coqueiros na praia (seção 3.5). Se mudasse depois, o círculo pularia de lugar. |
| Q3 | **O filhote da lua cochila numa das 8 palmeiras fixas da praia**, sem palmeira nova. | Nada de peça nova no lugar de algo que já existe; a R3 testou essa palmeira. |
| Q4 | **Os anéis da escola não dão impulso.** | Nos anéis do dragão-nuvem, passar acelera para 28 m/s. Aqui, isso faria a fila esticar justo no treino de calma. |
| Q5 | **No Santuário, o E vai para o dragão mais perto dela**, adulto ou filhote. | Cada filhote mora a 2,6 m do poleiro do pai. Sem essa regra, o “brincar com o amigo” (8 m) sempre ganharia. |
| Q6 | **O filhote do passeio é uma companhia própria (`parte3.passeio`)**, separada do amigo do “voar junto” (`estado.companhia`). Chamar um desfaz o outro. | O `salvar.js` só aceita amigo adulto em `estado.companhia`. F9 pede 1 por vez. |
| Q7 | **Pedidos só de entradas com lugar fixo e sem condição** nas abas Bichos, Plantas e Lugares: fora as que pedem hora (dia ou noite), poder (mergulho, faro) ou o Relógio, e fora o próprio Ninho. Uma sequência embaralhada fixa, sem repetir até passar por todas; o filhote do dia é a vez na ordem. | Medido nas 96 entradas: sobram **25 pedidos**. Um pedido nunca depende da hora em que ela chega (o tucano, que só aparece de dia, ficaria invisível de noite). |
| Q8 | **A visita de cada filhote ao seu canto da ilha tem hora fixa:** brasa 7–9 h, nuvem 9–11 h, folha 11–13 h, água 13–15 h, cristal 15–17 h, gelo 17–19 h e lua 19–21 h. | É simples de entender e de testar, e cobre o dia inteiro. |
| Q9 | **O cartão final e a página “Passeios” são telas do pedaço**, como o “Quem come quem”. O principal só ganha o gancho. | Segue a regra de “onde mora o código novo” da Parte 2. |
| Q10 | **O modo foto mora no principal (`foto.js`)** e vale no jogo todo, não só na ilha. | F11: a tecla F “quando quiser”. É pouco código, e a foto não depende do pedaço. |
| Q11 | **Os 3 “De verdade” novos usam só os fatos conferidos** (seção 8). | Regra da Parte 2: nada de fato sem fonte. |
| Q12 | **A festa usa a câmera do Festival** (`controleCamera.atualizarFestival`), centrada no Ninho. Esc pula para o cartão. | Câmera pronta e conhecida. |
| Q13 | **No máximo 1 fala de filhote a cada 6 s** durante as lições e o grande voo. A Coruja e as falas da história não entram na conta. | 7 vozes atropelariam a fila de falas. |
| Q14 | **Largar uma lição no meio é de graça.** Se ela sair para longe da ilha (mais de 150 m da praia), os filhotes voltam para a praia, e a lição recomeça do primeiro anel quando ela der E num filhote. | Regra 2.9 da proposta: nada tira ela da ilha à força, e nada pune quem sai. |

---

## 2. A referência R3

Tudo está no [LEIA-ME da R3](j16-expansao-r3/LEIA-ME.md): as 18 capturas (8 vistas e 10 telas), as medidas
em px e o que a R3 mostrou para o plano. Aqui vai só o que cada etapa usa.

| Etapa | Vistas e telas para comparar |
|---|---|
| 3B | `licao-1`, `licao-1-passeio`, `licao-2`, `licao-3`, `cochilo`, `tela-licao-1`, `tela-licao-3` |
| 3C | `voo-v`, `chegada`, `tela-bando` |
| 3D | `festa`, `santuario`, `tela-festa-noite`, `tela-cartao-final` |
| 3E | `santuario`, `tela-pedido`, `tela-pedido-passeio`, `tela-passeios` |
| 3F | `tela-foto` |

**Arquivos da R3 que vão para o jogo** (só os imports mudam):

| Da R3 | Para o jogo | Etapa | Cuidado |
|---|---|---|---|
| `ilha-parte3.js` | `Games/ilhas-dos-dragoes/ilha-parte3.js` | 3A | **Não exportar `pontoNoLado`**: o `ilha-parte2.js` já exporta um igual, e o `expansao.js` reexporta os dois com `export *`. Nome repetido em `export *` some sem erro. Importar o da Parte 2. |
| `pecas-parte3.js` | `Games/ilhas-dos-dragoes/cena/pecas-parte3.js` | 3B | **Sem `poleiro()`**: o jogo já tem os poleiros (`cena/segredos.js:130`). |
| `parte3.css` | fim de `ilhas-dos-dragoes.css`, seção “ILHA MISTERIOSA — PARTE 3” | 3B | — |
| `telas.js` | não vai | — | é a marcação-alvo: o jogo monta as telas com as mesmas classes |

**Os nomes dos filhotes** nas telas da R3 são exemplos (só Faísca e Neblina são da Elis). O jogo usa os nomes
do jogo salvo.

---

## 3. Regras e arquitetura

### 3.1 Onde mora o código

Vale a regra da Parte 2 (seção 3.11 de lá): **toda lógica, cena e tela nova mora no pedaço `expansao`**, e o
principal só ganha ganchos pela ponte (`expansao()?.…`). Exceções, pelo mesmo motivo da Parte 2:
- **as 3 entradas novas do caderno ficam em `dados.js`**, no principal: o `salvar.js` confere as entradas, e
  sem o pedaço elas seriam apagadas ao salvar;
- **o modo foto fica no principal** (Q10);
- **o limite de velocidade** é um campo novo no contexto do `passoDoVoo` (`voo.js`, principal). Quem decide o
  valor é o pedaço.

Módulos novos no pedaço (todos reexportados em `expansao.js`):

| Arquivo | O quê |
|---|---|
| `ilha-parte3.js` | cópia da R3: os números e as regras puras de lugar (3A) |
| `bando.js` | a fila pelo rastro e o V, puros e sem three.js (3A) |
| `parte3.js` | o estado, as etapas, as ações, as pistas e os pedidos, puros, como `parte2.js` |
| `parte3-telas.js` | os painéis do HUD, o cartão final e a página “Passeios” (DOM), como `parte2-telas.js` |
| `cena/pecas-parte3.js` | cópia da R3 (3B) |
| `cena/ilha-parte3.js` | os 7 filhotes da Parte 3, o círculo, os anéis, o primeiro poder e os fogos, como `cena/ilha-parte2.js` |

### 3.2 O estado `ilhaNova.parte3`

```js
// criarEstadoParte3(), em ilha-nova-base.js (o principal precisa dele para o estado vazio)
{
  etapa: 'esperar',     // 'esperar' | 'abertura' | 'escola' | 'grande-voo' | 'chegada'
                        // | 'esperar-noite' | 'festa' | 'fim'
  diaAbre: null,        // dia do jogo em que a Parte 3 abre (dia do 7.º nome + 1)
  licao: 1,             // 1..3 (escola)
  anel: 0,              // o próximo anel da lição (0 = antes do primeiro)
  emAula: false,        // true depois do E num filhote; false se ela sair da ilha (Q14)
  circulo: null,        // { x, z }, escolhido uma vez na abertura (Q2)
  tentativas: 0,        // pousos fora do círculo (lição 1 e fim da lição 3)
  cresceu: false,       // Desafio: o círculo virou o da Aventura
  dados: {},            // transitório da lição: { geloRecusou, luaDormindo, luaAcordou, ... }
  pedidoFeito: null,    // o dia do jogo em que ela fez o pedido daquele dia
  carimbos: {},         // { [especie]: [{ entrada, dia }] }, no máximo 12 por filhote (a página mostra 4)
  passeio: null,        // { especie, entrada } enquanto um filhote passeia com ela (Q6)
}
```

- **`normalizarParte3(bruto)`** mora no pedaço e confere cada campo (etapa da lista, números nos limites,
  `circulo` dentro da ilha, `carimbos` só com espécies e ids de entrada válidos).
- **No principal:** `normalizarIlhaNovaRaso` já guarda chaves que não conhece. A 3A acrescenta um teste para
  provar que o `parte3` passa intacto.
- **No pedaço:** `normalizarIlhaNovaCompleto` (`ilha-nova.js:1560`) ganha
  `parte3: normalizarParte3(bruto.parte3)`.
- **O bando (rastro e posições) é transitório:** fica em `estado.bandoParte3`, que o `salvar.js` não grava.
  Ao carregar, os filhotes recomeçam na praia (escola) ou em V atrás dela (grande voo).
- **Migração:** salvo sem `parte3` vira o estado vazio. Salvo com a Parte 2 completa e sem `parte3` ganha
  `diaAbre = dia do 7.º filhote + 1` (o maior `filhotes[*].dia` + 1). Assim, quem já terminou a Parte 2 vê a
  Parte 3 abrir na próxima manhã.

### 3.3 Como a Parte 3 abre (F1)

1. Quando o 7.º filhote ganha nome (`confirmarNomeFilhoteParte2` com `parte2Completa` verdadeiro depois), o
   pedaço grava `parte3.diaAbre = dia + 1`.
2. Enquanto `etapa === 'esperar'`, a pista da Coruja diz: “Os 7 filhotes nasceram! Amanhã cedo, vá ver o que
   eles estão aprontando na praia do berçário.” Isso conserta o `p2.fim` que ficava para sempre (o
   `fimVisto` que ninguém grava, `parte2.js:2085`).
3. **Abre sozinha** quando `relogio.dia >= diaAbre` e `hora >= 6`, jogando ou dormindo. O sono normal do Ninho
   já leva até a manhã (de noite) ou até a noite (de dia); não precisa de sono especial.
4. **Abertura** (`etapa: 'abertura'`): a Coruja chama (Apêndice A.1). Na praia, os 7 filhotes estão em fila,
   batendo as asas. Quando ela chega a 40 m do círculo, roda uma cena de 8 s: um filhote pula, bate as asas e
   cai sentado na areia, rindo (pose `sentado` + pulinho; nada de dor). No fim da cena, `etapa: 'escola'`,
   `licao: 1`, `emAula: false`.
5. **O círculo é escolhido na abertura** (Q2): `escolherCirculoDePouso(il.mudas, nivel)`, gravado em
   `parte3.circulo`. Os anéis das lições saem de `aneisDaLicao(licao, nivel, alturaDoTerreno, circulo)`.

**Os filhotes antigos somem da ilha quando a Parte 3 abre.** A partir de `abertura`, quem desenha os 7 é
`cena/ilha-parte3.js`. `atualizarFilhotes` (`cena/ilha-nova.js`) e `atualizarFilhotesParte2`
(`cena/ilha-parte2.js`) passam a esconder todos. É um dono só, para não ter 2 filhotes iguais na tela.

### 3.4 As etapas

| Etapa | Onde estão os filhotes | Termina quando | Próxima |
|---|---|---|---|
| `esperar` | nos cantos da ilha, como hoje | dia `diaAbre`, 6 h | `abertura` |
| `abertura` | em fila na praia, batendo as asas | fim da cena de 8 s | `escola` |
| `escola` | na praia (fora da aula) ou em fila atrás dela | lição 3 completa | `grande-voo` |
| `grande-voo` | em V atrás dela; no chão, sentados em meia-lua atrás dela | ela entra no raio do Santuário | `chegada` |
| `chegada` | descendo até o lugar de cada um (cena de 12 s) | fim da cena | `festa` (noite) ou `esperar-noite` (dia) |
| `esperar-noite` | no lugar de cada um no Santuário | noite (19 h) e ela a até 50 m do Santuário | `festa` |
| `festa` | no Santuário, com os 7 adultos | fim da festa (42 s) ou Esc | `fim` |
| `fim` | no Santuário; cada um visita o seu canto na hora dele (Q8) | — | — |

### 3.5 Escola de voo (F2, F3, F4)

**Começar a aula:** E num filhote na praia (a até 5,5 m e no máximo 4 m acima, a mesma regra do “brincar”
de hoje). Rótulo: “E: começar a lição {n}”. O filhote responde (A.2) e todos entram em fila atrás dela.
- Se um amigo adulto estiver voando junto (`estado.companhia`), ele volta para o Santuário antes
  (`mandarCompanhiaParaCasa`), com a fala “Hoje a aula é dos filhotes. Até depois!” (F2).

**A fila (`bando.js`, 3.6).** Os anéis só contam com a fila junta:
- **um anel conta quando ela passa a até `RAIO_DO_ANEL` (6 m) do centro dele e o 1.º filhote está a até
  `FILA_ESTICADA` (60 m) dela pelo rastro.** Se estiver mais longe, o anel não acende o próximo, e o
  último filhote chama “Espera a gente!” (no máximo 1 vez a cada 20 s);
- **os anéis não dão impulso** (Q4);
- o próximo anel é dourado (`anelDeVento(5.5, true)`); os outros, brancos, como na R3.

**Lição 1 · Decolar e pousar**
1. Um anel baixo sobre o mar (`aneisDaLicao(1, …)`). Ela passa pelo anel.
2. Volta e pousa no círculo: conta se, quando ela passa para o modo `chao`, a distância no chão até o centro
   for no máximo o raio do nível (`RAIO_DO_CIRCULO`: Passeio 8, Aventura 5, Desafio 3,5).
3. **Pouso fora:** `tentativas + 1`, e um filhote diz “Pousa no círculo, a gente quer ver!” (só no 1.º). Sem
   aviso de erro e sem som de erro. No Desafio, na 3.ª tentativa fora, `cresceu = true` e o raio vira 5 m
   (`TENTATIVAS_ANTES_DE_CRESCER`). As pedrinhas da borda se afastam em 1 s, sem fala.
4. Pousou dentro: os filhotes pousam no círculo, um por segundo, na ordem da fila, em lugares fixos em volta
   do centro (2,4 m entre eles, sem cair fora). Quando o 7.º pousa: entrada **“Primeiro voo”**, fala de
   comemoração (A.2), `licao: 2`, `emAula: false`. A próxima lição começa com E num filhote de novo.

**Lição 2 · Subir e descer**
1. A escada em volta da cratera: 3 anéis no Passeio e 4 nos outros, alto e baixo alternados (`ESCADA`).
2. **O gelo tem medo de altura:** na 1.ª vez que ela passa pelo anel mais alto, o filhote do gelo para 8 m
   antes do anel, pairando, com “Tá muito alto! Passa de novo comigo?” (`dados.geloRecusou = true`). O
   anel alto continua dourado, e a pista diz “Passe de novo pelo anel alto: o filhote do gelo vai junto.”
   Os filhotes atrás dele (na ordem da fila) esperam junto.
3. Na 2.ª passagem, o gelo vai (“Consegui!”), e o próximo anel acende.
4. Depois do último anel, ela pousa onde quiser na ilha, e os filhotes pousam atrás dela. `licao: 3`.

**Lição 3 · Curvas**
1. A volta na ilha sobre o mar: 4 anéis no Passeio e 6 nos outros, e o pouso no círculo.
2. **O filhote da lua cochila:** quando ela passa pelo anel mais perto de `PALMEIRA_DO_COCHILO`, o filhote
   da lua sai da fila, voa até o topo da palmeira e dorme (olhos com `scale.y = 0.12`, “z z”). Os outros
   fecham o espaço na fila. A pista ganha uma linha: “O filhote da lua ficou dormindo numa palmeira!”
3. **Acordar:** E a até 7 m do topo da palmeira (no chão ou voando, até 6 m abaixo ou acima). Rótulo
   “E: acordar {nome}”. Ele acorda (“Ops! Já acabou?”) e volta para o fim da fila (se a aula ainda está
   rolando) ou voa sozinho até o círculo (se ela já pousou).
4. Ela pode acordar o filhote antes ou depois de completar os anéis. **A lição só termina com os 7 no
   círculo.** Se ela pousar no círculo sem ele, um filhote diz “Cadê o {nome}? Ele ficou na palmeira!” e a
   pista aponta a palmeira.
5. O pouso do fim da lição 3 segue a regra da lição 1 (raio, tentativas, Desafio cresce).
6. Quando os 7 pousam: fala (A.2), e `etapa: 'grande-voo'`.

**O brasa é apressado:** na lição 1, ele diz “Eu primeiro!” antes de decolar. Só a fala; a ordem da fila não
muda.

**Rumo na pista** (lição 3, Desafio): o rumo do anel aceso a partir da posição dela, com `rumoEntre`
(`pistas.js`), como as outras pistas. Nunca um texto fixo (a R3 achou “sudoeste” onde era noroeste).

**O painel “Escola de voo”** (`parte3-telas.js`, na caixa do termômetro: `top 116`, `right 16`, largura 176):
título, “Lição n de 3 · {título}” e uma linha por filhote (bolinha de 32 px, nome, estado):

| Estado | Quando | Cor |
|---|---|---|
| `na praia` | fora da aula | cinza |
| `voando` | na fila | azul |
| `pousou!` | pousou no círculo | verde |
| `esperando` | o gelo antes do anel alto | laranja |
| `cochilando…` | a lua na palmeira | amarelo |

### 3.6 O bando (`bando.js`)

Puro, sem three.js. Reaproveita as regras de `companhia.js`: piso seguro (chão + 1,2 m, `pisoSeguro`),
teletransporte se ficar a mais de `DISTANCIA_TELEPORTE` (150 m) e sem colisão com árvores.

```js
criarBando(ordem, inicio)               // ordem: as 7 espécies; inicio: onde cada um está
passoDoBando(bando, lider, dt, { modo, chao, giro, retidos })
  // modo 'fila': cada filhote anda pelo rastro dela, a ESPACO_NA_FILA (3,6 m) do da frente, até 26 m/s
  // modo 'v': cada filhote vai para posicaoNoV(lider, giro, i), suavizado (constante de 0,4 s)
  // modo 'pousar': cada filhote vai para um ponto dado e pousa
  // retidos: { [especie]: ponto }, para quem fica parado (o gelo esperando, a lua na palmeira)
```

- **O rastro** é um ponto a cada 0,5 m de voo dela, com no máximo 400 pontos (200 m). Ela parada no ar não
  gasta rastro.
- **A ordem da fila e do V** é a ordem em que chocaram: `filhotes[*].dia`, e no empate a de
  `ORDEM_DOS_FILHOTES`.
- **Ela no chão durante o grande voo:** os filhotes pousam em meia-lua atrás dela (raio 5 m) e esperam.
  Quando ela decola, voltam ao V.
- **Teste:** 2.000 passos com entrada aleatória (como o teste de voo de hoje), em fila e em V. Nunca abaixo
  do piso, nunca dois filhotes a menos de 1,5 m e nunca `NaN`.

### 3.7 O grande voo (F5)

1. Fim da lição 3: “Agora a gente quer mostrar para os nossos pais!” Quando ela decola, os filhotes passam da
   fila para o V em 3 s (modo `v`). Aparece o painel **“O bando”** no lugar do painel da escola: 7 bolinhas e
   “7 de 7 juntos” (conta os filhotes a até 25 m do lugar no V; com o teletransporte, é sempre 7).
2. **O limite (F5):** enquanto `etapa === 'grande-voo'` e ela voa, `jogo.passo` passa
   `velocidadeMaxima: VELOCIDADE_DO_BANDO` (24 m/s) no contexto do `passoDoVoo`. No `voo.js`, `velAlvo` fica
   no máximo nesse valor, e a Rajada não acelera. Sem o campo, nada muda (testes de voo intactos).
   - Ao apertar R, um filhote diz “Devagar, a gente ainda é pequeno! A Rajada é rápida demais para nós.”
     (Q13: no máximo a cada 6 s).
3. **Pista** (A.1): Passeio, seta e marcador; Aventura, quadrado e rumo; Desafio, só o quadrado (D6).
4. **Chegada:** ela a até `SANTUARIO.raio` (30 m) do centro, no chão ou voando até 60 m acima do chão. Entra a
   cena de 12 s (`etapa: 'chegada'`): cada filhote desce até `lugarNoSantuario(especie)`, um a cada 1,5 s,
   pousa e olha para o poleiro. O pai ou a mãe que está lá faz a pose `feliz`. Entrada **“Voo em V”**.
   - De dia, o dragão-lua adulto não está (ele só vem de noite, `estaNoSantuario`). O filhote da lua pousa no
     lugar dele e diz “O papai lua chega de noite. Eu espero!”.
5. No fim da cena: de noite, `festa`; de dia, `esperar-noite`.

### 3.8 Festa dos Filhotes e cartão final (F7, F8)

**Esperar a noite:** o dragão-brasa adulto abre o balão da R3 (`tela-festa-noite`): “Que voo lindo! Hoje tem
Festa dos Filhotes, mas festa é quando escurecer.”, com **Dormir até a noite** e **Agora não**.
- “Dormir até a noite” chama o mesmo caminho do botão de dormir do Ninho (`dormirNoNinho`), que de dia já
  leva até as 19 h. Ela acorda no Ninho.
- “Agora não” fecha. A pista diz “A Festa dos Filhotes é de noite, no Santuário.”, e o E no Ninho continua
  oferecendo o sono.
- **Começa sozinha** quando é noite (`ehNoiteDaFesta`) e ela está a até 50 m do centro do Santuário.

**A festa (42 s, `momentoDaFesta` da R3; Q12):**
- **Os 7 adultos ficam no Santuário durante a festa.** `estaNoSantuario` (`amigos.js`) passa a devolver
  verdadeiro também quando `estado.ilhaNova?.parte3?.etapa === 'festa'`, como faz com `festivalEmCurso`.
- Câmera: `controleCamera.atualizarFestival(t, ninhoCentro)`. Céu: `ceu.iluminarFesta()`.
- **Abertura** (6 s): os 14 dragões, os filhotes pulando.
- **A vez de cada filhote** (4 s cada, na ordem da fila): o filhote solta o primeiro poder (`primeiroPoder`,
  a peça da R3), o pai ou a mãe responde com a pose `feliz`, e abrem fogos na cor do filhote. Os fogos são
  as partículas do Festival (`efeitos.atualizarFestivalFogos`) na cor de `PRIMEIRO_PODER`; a captura da 3D
  tem de mostrar fogos, por isso valem também as esferas da R3 (`estouroDeFogos`) se as partículas não
  aparecerem na captura.
- **Final** (8 s): todos juntos, fogos nas 7 cores.
- **Esc** pula para o cartão. Nada da festa é obrigatório ver.
- Durante a festa, o E não inicia o Festival dos Dragões (`podeIniciarFestival` fica falso).

**O cartão final** (`parte3-telas.js`, na moldura `.cartao-modal--festival`, como `tela-cartao-final`):
- título “Ilha Misteriosa”; a frase “{nome do dragão} e {nome da jogadora} trouxeram a vida para a ilha
  nova, e os 7 filhotes aprenderam a voar!”;
- os 7 filhotes: bolinha de 56 px, nome do salvo e “dia N” (`filhotes[*].dia`);
- 3 números: **Dias na ilha** (`relogio.dia − ilhaNova.dia`), **No caderno** (“29 de 29”, da conta da aba)
  e **Tempo de jogo** (`tempoDeJogo`, em “h min”);
- **Tirar foto F** e **Continuar explorando**.

No fim: entrada **“Festa dos Filhotes”**, `etapa: 'fim'`, e o jogo salva.

### 3.9 Os filhotes depois do fim (F6) e as visitas (Q8)

- **Lugar:** `lugarNoSantuario(especie)`: 21 m do centro, 7° depois do poleiro do pai ou da mãe.
- **Pose:** sentado, olhando para ela quando ela está a até 12 m (como na ilha hoje). **De noite**, os
  filhotes dormem no lugar (olhos fechados), menos o da lua, que fica acordado com o pai. **De dia**, o da lua
  cochila (como na captura `santuario`).
- **E (Q5):** “E: brincar com {nome}” (a mesma brincadeira da ilha) e, no `fim`, o pedido do dia (3.10).
  Quando um adulto e um filhote estão no alcance, vale o mais perto dela. O gancho novo fica em `acaoPerto`
  (`jogo.js:342`), comparando o filhote mais perto (`expansao()?.filhotePertoParaFalar`) com o
  `amigoPertoParaFalar`.
- **Visitas:** na janela de 2 h de cada um (Q8), o filhote sai do Santuário e fica no seu canto da ilha
  (`posicaoHomeFilhote` e `posicaoHomeFilhoteParte2`, os mesmos de hoje), sentado. Na ilha, E nele faz
  “brincar”. Fora da janela, ele está no Santuário. Sem aviso e sem tarefa.
- Enquanto ele passeia com ela (3.10), não está em lugar nenhum além do lado dela.

### 3.10 Pedidos e passeios (F9, F10; Q6, Q7)

**A lista de pedidos** (`parte3.js`, pura, testada):
- entradas das abas `bichos`, `plantas` e `lugares` com `onde.tipo` em `lugar`, `ponto` ou `pontos`;
- sem `requisito`, ou só `{ tipo: 'pouso' }` (o Campo de Pouso). Saem as que pedem hora, poder ou o Relógio;
- sem `o-ninho`: o pedido sai de lá;
- só as que ela já descobriu (sempre todas, porque a ilha abre com 100%; o código confere assim mesmo);
- ordem fixa: os ids em ordem alfabética, embaralhados por um sorteio de semente fixa (o `criarSorteio` do
  jogo). O teste fixa o tamanho (25, medido em 2026-12-17) e a ordem.

**O pedido do dia:** no dia `d`, com `n = d − diaDoFim` (o dia em que a festa acabou), a entrada é
`lista[n % lista.length]` e o filhote é o `n % 7` na ordem da fila. O mesmo dia dá sempre o mesmo pedido.
- **Sem acumular:** se ela não fizer, no dia seguinte vem o próximo. Nada fica pendente.
- **Feito:** `pedidoFeito = d`. A pista mostra o pedido só enquanto `pedidoFeito !== d`.

**O passeio:**
1. E no filhote do dia, no Santuário ou na visita: o balão da R3 (`tela-pedido`), com o pedido e
   **Vamos passear!** / **Agora não**. O texto do lugar muda com o nível (A.3).
2. “Vamos passear!”: `parte3.passeio = { especie, entrada }`. O filhote voa ao lado dela com as regras de
   `companhia.js` (lugar ao lado, piso seguro e teletransporte), num estado de companhia próprio. Sem limite
   de velocidade: ele se teletransporta se ficar longe, como os amigos.
   - Se ela chamar um amigo adulto para voar junto, o filhote volta para casa, e vice-versa (Q6).
3. **Chegou:** ela a até o raio da entrada (`RAIO_PADRAO` da aba: bichos 18, plantas 15, lugares 45 m) de um
   dos pontos dela (`pontosDaEntrada`, `caderno.js`). O filhote comemora (primeiro poder + fala), e ganha o
   carimbo `{ entrada, dia }`. Se for o pedido do dia, `pedidoFeito = d`.
4. **Fim do passeio:** E nele mostra “E: até logo, {nome}” e ele volta voando para o Santuário. Dormir também
   desfaz o passeio. Ele nunca some na frente dela: sai voando.
- Ela pode passear com **qualquer** filhote (E num filhote que não é o do dia: “Vamos passear?”, e ele
  escolhe o próximo da lista dele). Carimbo vale sempre; só o do dia marca `pedidoFeito`.

**A página “Passeios”** (como `tela-passeios`): no caderno, aba “Ilha Misteriosa”, um link “Passeios” ao
lado de “Os ovos”, que só aparece no `fim`. É um modo do caderno, como o “Quem come quem”
(`renderizarPasseiosCaderno` no pedaço; o `caderno-tela.js` só ganha o modo e o gancho).
- Esquerda: uma linha por filhote, com os 4 carimbos mais recentes (vermelho tracejado, torto −8°) e os
  lugares vazios.
- Direita: o último passeio (“{nome} viu o {entrada}!”, o dia e o lugar) e o pedido de hoje.
- **Não conta no total da aba.**

### 3.11 Modo foto (F11; Q10)

`foto.js` no principal:
```js
pedirFoto()            // marca para o próximo quadro
tirarFotoSePedida({ renderer, cena, camera, esconder, mostrar })
  // se pedida: esconder() → renderer.render(cena, camera) → canvas.toBlob(png) no mesmo quadro
  // → baixar como ilhas-dos-dragoes-AAAA-MM-DD-HHMM.png → mostrar()
```
- **O PNG é só o canvas.** O HUD é DOM e já fica de fora. `esconder()` tira do quadro o que é 3D e é
  interface: o marcador do alvo e a seta.
- **`toBlob` logo depois do `render`, no mesmo quadro.** O renderer não usa `preserveDrawingBuffer`, e não
  deve passar a usar (custa desempenho).
- **Baixar:** `URL.createObjectURL(blob)` num `<a download>`, clique, `revokeObjectURL` depois de 1 s.
- **Aviso:** o clarão branco (35%, 0,15 s) e “Foto salva! Está na pasta Downloads.” por 2 s, como `tela-foto`.
- **Tecla F:** no jogo, na festa e com o cartão final aberto. Não vale com campo de texto em foco (o nome do
  filhote), com o caderno aberto nem na pausa. A linha de teclas do HUD ganha “**F** foto”.
- **Botão Tirar foto** do cartão: o mesmo `pedirFoto()`. A foto sai da cena atrás do cartão, sem o cartão.
- **CSP:** conferir com `npm run conferir` e no piloto CSP (`dist/` com `_headers`) que o download com
  `blob:` não gera violação.

### 3.12 O caderno (F12)

As 3 entradas do Apêndice B entram em `dados.js`, aba `misteriosa`, com `onde: { tipo: 'historia' }` e
`fase: 'D'`. `ABAS_CADERNO` da aba `misteriosa`: `total: 26 → 29`.

Testes que mudam de número (e só eles; **o teste de ouro não pode ser regravado**):
- `tests/ilhas-dos-dragoes-caderno.test.js:29,38`: 122 → 125 entradas, `misteriosa: 26 → 29`;
- `tests/ilhas-dos-dragoes-ilha-nova.test.js:408,409,420`: `total: 26 → 29`;
- `tests/ilhas-dos-dragoes-parte2-2g.test.js:183,185`: “26 entradas” → as 26 da Parte 1 e 2 continuam com
  os mesmos textos; a conta total passa a 29.

**Cuidado com a ordem** (proposta, seção 3): a aba não pode “descompletar”. Hoje a Elis está no capítulo 3, com
13 entradas da aba por descobrir, então ainda há tempo. Se ela chegar a 26 de 26 antes da Parte 3 ir para a
`main`, avisar o Diego.

### 3.13 Orçamento (F13)

| Onde | Teto (Bonito, medido no i3) | Como medir |
|---|---|---|
| Em voo perto da ilha, com os 7 filhotes inteiros em fila | ≤ 260 chamadas e ≤ 280 mil triângulos | `?medir` com `?passo=p3.escola-1` |
| Grande voo, sobre a Ilha do Ninho, com o V | ≤ 260 chamadas | `?medir` com `?passo=p3.grande-voo` |
| Santuário com 14 dragões, de dia (o pior caso de sempre) | ≤ 330 chamadas | `?medir` com `?passo=p3.fim` |
| Festa, no ato final | ≤ 330 chamadas | `?medir` com `?passo=p3.festa&t=38` |

Hoje o Santuário com os 7 adultos já dá **256 chamadas e 604 mil triângulos** (`PLANO-J16-VISUAL.md`).
Triângulos do Santuário: anotar, sem teto novo.

**Estátua:** cada filhote é estátua (1 malha, `estatuaDoDragao`) a mais de 16 m da câmera
(`DISTANCIA_ESTATUA_FILHOTE`), como hoje na ilha; no Leve, sempre estátua.

**Ordem de corte, se passar** (proposta, seção 4):
1. filhotes em estátua, menos o que está a até 16 m dela e o da vez na festa;
2. adultos em estátua, menos o pai ou a mãe da vez;
3. fogos com menos partículas.

### 3.14 Arquivos

| Arquivo | Novo/mexe | O quê |
|---|---|---|
| `Games/ilhas-dos-dragoes/ilha-parte3.js` | novo | cópia da R3 (3A) |
| `Games/ilhas-dos-dragoes/bando.js` | novo | fila e V (3A) |
| `Games/ilhas-dos-dragoes/parte3.js` | novo | lógica da Parte 3 |
| `Games/ilhas-dos-dragoes/parte3-telas.js` | novo | painéis, cartão final e “Passeios” |
| `Games/ilhas-dos-dragoes/cena/pecas-parte3.js` | novo | cópia da R3 (3B) |
| `Games/ilhas-dos-dragoes/cena/ilha-parte3.js` | novo | os filhotes da Parte 3 e as peças na cena |
| `Games/ilhas-dos-dragoes/foto.js` | novo | modo foto, no principal (3F) |
| `expansao.js` | mexe | reexporta os 6 novos do pedaço |
| `ilha-nova-base.js` | mexe | `criarEstadoParte3` e o `parte3` no estado vazio |
| `ilha-nova.js` | mexe | o `parte3` no normalizador completo; delega para `parte3.js` quando `parte2Completa` |
| `parte2.js` | mexe | grava `parte3.diaAbre` no 7.º nome |
| `voo.js` | mexe | `velocidadeMaxima` no contexto |
| `jogo.js` | mexe | o limite no `passo`, o gancho do filhote em `acaoPerto` |
| `amigos.js` | mexe | os 7 adultos no Santuário durante a festa |
| `tela.js`, `hud.js`, `caderno-tela.js` | mexe | pela ponte; a tecla F |
| `salvar.js` | não mexe | o `serializar` monta o salvo campo a campo e já deixa `bandoParte3` de fora (teste na 3A) |
| `cena/ilha-nova.js`, `cena/ilha-parte2.js` | mexe | esconder os filhotes antigos a partir da `abertura` |
| `dados.js` | mexe | as 3 entradas e o total 29 |
| `index.html` | mexe | o cartão final (variante do `#tela-festival`) |
| `ilhas-dos-dragoes.css` | mexe | o `parte3.css` no fim |

**Ganchos da delegação** (como a Parte 2 fez com a Parte 1): quando `parte2Completa(il)`, as funções de
`ilha-nova.js` que hoje chamam a Parte 2 passam a chamar a Parte 3: `atualizarIlhaNova` → `atualizarParte3`,
`acaoIlhaNovaPerto` → `acaoParte3Perto`, `temPistaIlha` → `temPistaParte3`, `alvoDaIlhaNova` →
`alvoDaParte3`, `textoDaPistaIlha` → `textoDaPistaParte3`.

---

## 4. Protocolo do executor

Vale a seção 4 do plano da Parte 2, com estas trocas:

1. **Branch `j16-expansao-parte3`.** Commit por etapa: `J16 expansão — Etapa <id>: …`.
2. **Ao terminar cada etapa:**
   - `npm test`, `npm run typecheck` e `npm run build`, com a saída e o tamanho dos 2 JS;
   - o `?medir` no Normal e no Bonito, nos pontos da tabela 3.13 que a etapa já tem;
   - o console limpo;
   - as capturas lado a lado com as da R3.

   **Parar e esperar o ok.**
3. **O teste de ouro não pode ser regravado.** O salvo da Elis (`ILHAS_SALVO_ELIS`) tem que carregar nas 2
   versões: a desta etapa e a da `main`.
4. **Arte:** nada de imagem, modelo ou dependência nova. Mudança de arte vai primeiro para a referência, e
   quem faz é o Claude.
5. **Testar no Desafio**, com uma fixture nova: a Parte 2 completa (`p2.fim`, 7 filhotes com nome e dia,
   4 marcas) e `parte3` no estado da etapa.
6. **Não “melhorar” a referência.** Se algo da R3 não funcionar no jogo, escrever na nota da etapa o que
   ficou diferente e por quê.

**Lições das Partes 1 e 2:**
- **Teste com o `passo()` de verdade, não com teleporte.** Toda lição, o grande voo e o passeio têm um
  robô que voa com `passo()`.
- **Robô com folga.** O robô da 2E quebrou por 0,27 m na decolagem. Os robôs da Parte 3 voam por pontos de
  passagem, com folga de chegada (alvo a até 3 m), e nunca conferem posição exata.
- **Fala com `chave`.** Fala repetida (o “Espera a gente!”, o R no grande voo) usa `chave`, para a nova
  substituir a velha na fila.
- **Altura importa.** Toda ação com E confere a altura, e não só a distância no chão.
- **Piloto CDP no fim de cada momento** (3B, 3C, 3D), com teclas de verdade, no Desafio.

---

## 5. Etapas

### Etapa 3A — A base da Parte 3

1. Copiar `ilha-parte3.js` da R3 (só os imports mudam; **sem exportar `pontoNoLado`**, seção 2) e criar o
   teste que compara os textos (o mesmo da 2B).
2. **O estado** (3.2): `criarEstadoParte3` em `ilha-nova-base.js`, `normalizarParte3` no pedaço, o `parte3`
   nos 2 normalizadores, a migração (`diaAbre` para quem já terminou a Parte 2) e o teste de ida e volta.
   - Teste: o normalizador raso guarda o `parte3` intacto; o completo confere os campos.
3. **A abertura** (3.3): `parte3.diaAbre` no 7.º nome, a pista do `esperar` no lugar do `p2.fim`, a abertura
   às 6 h e a delegação de `ilha-nova.js` para `parte3.js` (3.14).
   - Teste: com a fixture `p2.fim` no dia 49, 23 h, dormir → dia 50, 6 h, `etapa: 'abertura'`; sem dormir,
     passar das 6 h do dia 50 também abre.
4. **`bando.js`** (3.6) com os testes: 2.000 passos aleatórios em fila e em V; a fila passa a até 2 m de cada
   anel por onde ela passou; ninguém abaixo do piso nem a menos de 1,5 m de outro.
5. **Os filhotes da Parte 3 na cena:** `cena/ilha-parte3.js` com os 7 filhotes (inteiros e estátua), na praia
   (`abertura`), e os filhotes antigos escondidos a partir da `abertura`.
6. **Os `?passo=` de teste** em `tela.js` (como os `p2.*`): `p3.abertura`, `p3.escola-1`, `p3.escola-3`,
   `p3.grande-voo`, `p3.esperar-noite`, `p3.festa` (com `&t=`) e `p3.fim`. Cada um monta a fixture e põe os
   filhotes onde a etapa diz. Para medir antes das etapas seguintes, `p3.escola-1` e `p3.grande-voo` usam o
   `bando.js` com um caminho fixo (ela parada, filhotes em fila e em V) e `p3.fim` põe os 7 no Santuário.
7. **Medir** (3.13), nos 4 pontos, no Normal e no Bonito. **Se algum passar do teto, aplicar a ordem de corte
   aqui**, antes da 3B, e anotar.

**Aceite:**
- o salvo da Elis carrega, e nada muda para ela (ela está no capítulo 3);
- com a fixture `p2.fim`, a Parte 3 abre na manhã seguinte e a pista deixa de ser `p2.fim`;
- as 4 medidas anotadas, dentro do teto ou com o corte aplicado.

**Captura:** a praia na abertura (os 7 em fila), ao lado da `licao-1` da R3, para conferir tamanho e cor dos
filhotes.

### Etapa 3B — Escola de voo

Seção 3.5 inteira: E para começar, a fila, os anéis sem impulso, o círculo (com as tentativas e o crescer do
Desafio), o gelo, a lua na palmeira, o brasa, as falas, o painel “Escola de voo” e a entrada “Primeiro voo”.
Copiar `pecas-parte3.js` (sem `poleiro`) e o `parte3.css`.

**Testes:**
- **Robô com `passo()`** nos 3 níveis: começa a lição 1 com E, voa até o anel, volta e pousa no círculo
  (freando com Shift, como a Elis faria). Depois as lições 2 e 3, até `grande-voo`.
- **Pouso fora:** 3 pousos fora no Desafio fazem o círculo crescer para 5 m; no Passeio e na Aventura, não
  cresce.
- **Fila esticada:** com ela a 30 m/s em linha reta, o 1.º filhote passa de 60 m; o anel seguinte não conta,
  e a fala “Espera a gente!” sai 1 vez.
- **Gelo:** a 1.ª passagem pelo anel alto não acende o próximo; a 2.ª acende.
- **Lua:** ela fica na palmeira; E a 7 m acorda; a lição 3 não termina sem ela no círculo.
- **Sair da ilha (Q14):** a mais de 150 m da praia, `emAula: false`, e os filhotes voltam para a praia.
- **Círculo (Q2):** com o salvo da Elis e com 300 sorteios de coqueiros (os que dá para plantar: 1, 1 e 3),
  sempre há lugar com a folga inteira; o círculo fica na areia (0,8 m a 4 m) e não se mexe depois de escolhido.
- **Pontos fixos acima da água:** círculo, palmeira do cochilo e todos os anéis da lição 1 têm chão ou mar
  conferidos (anel a pelo menos 4 m acima da água).
- **Q13:** em 60 s de lição, no máximo 1 fala de filhote a cada 6 s.

**Captura:** `licao-1`, `licao-1-passeio`, `licao-2`, `licao-3`, `cochilo`, `tela-licao-1` e `tela-licao-3`,
no Bonito, ao lado das da R3.

**Piloto C1:** da abertura ao fim da lição 3, com teclas, no Desafio.

**Feito em 2026-12-17/18** (Gemini começou; o Claude terminou e revisou):
- `cena/pecas-parte3.js` copiado da R3 sem `poleiro()` (teste compara o texto); `parte3.css` no fim de
  `ilhas-dos-dragoes.css`; `parte3-telas.js` com o painel “Escola de voo” pelo gancho do `hud.js`.
- `parte3.js`: as 3 lições inteiras (E para começar, fila, anéis sem impulso, círculo com tentativas e
  crescer no Desafio, gelo, lua na palmeira, brasa, falas com o limite do Q13, Q14) e a entrada “Primeiro voo”;
  as 3 entradas novas em `dados.js` (aba de 26 para 29) e os testes de contagem atualizados.
- `cena/ilha-parte3.js`: círculo (com a animação de crescer), anéis (próximo dourado), filhotes inteiros e
  estátua, “z z” e olhos fechados no cochilo; `tela.js`: a cena `p3-abertura`, o `dispensarCompanhia` e os
  `?passo=p3.escola-2` e `p3.cochilo`, mais `&cam=x,y,z&mira=x,y,z&fov=` para capturar com a câmera da R3.
- `tests/ilhas-dos-dragoes-parte3-3b.test.js`: o robô com `passo()` faz abertura e as 3 lições nos 3 níveis;
  pouso fora, fila esticada, gelo, lua, Q14, círculo (300 sorteios), pontos acima da água e Q13.

**Revisão do Claude (2026-12-18):**
- **Corrigido:**
  1. **Os filhotes pulavam para a praia no fim das lições 1 e 2.** O bando era apagado e eles reapareciam nos
     lugares da praia num quadro só (do círculo, ou de onde ela pousou na lição 2, que pode ser do outro lado
     da ilha). Agora voltam voando (`passoDoBando` no modo `pousar`), e a lição seguinte começa de onde eles
     estão. Teste novo: nenhum salto maior que 2,5 m num quadro (1 m do voo + o afastamento entre filhotes).
  2. **O aviso do cochilo só aparecia depois dos anéis.** O plano (3.5) pede o aviso na hora: a pista da
     lição 3 ganha “O {lua} ficou dormindo numa palmeira!” assim que ele dorme, e continua apontando o anel.
     Teste novo nos 3 níveis.
  3. **A fila tampava a tela em voo.** A R3 só tinha câmeras de fora; com a câmera do jogo (16 m atrás e um
     pouco à direita), os 2 primeiros filhotes ficavam entre a câmera e o dragão dela, por cima do corpo.
     Agora a cena desenha a fila 2,4 m à esquerda e 0,6 m abaixo do caminho dela (`DESVIO_DA_FILA`), e volta
     ao rastro aos poucos no pouso. Só o desenho: `bando.js` e os testes da fila não mudam, e 2,4 m ainda
     passa por dentro do anel (5,5 m). Na captura `tela-licao-3`, o dragão dela aparece inteiro.
- **Piloto C1** (Chrome sem janela, teclas de verdade por CDP, Desafio, qualidade Leve): da abertura à
  `grande-voo` em 6 min, sem erro no console. Pousou a 1,5 m do centro na lição 1 (sem errar); o gelo recusou o
  anel 3 e foi na 2.ª passagem; a lua dormiu e acordou com E a 5 m da palmeira; a entrada “Primeiro voo”
  entrou no caderno.
- **Capturas** em `docs/planos/j16-expansao-r3/jogo-3b/` (Bonito, 1366 × 768), lado a lado com as da R3:
  círculo, fila, anéis, painel e cochilo batem. As vistas com a câmera da R3 não medem o jogo; com a câmera
  do jogo, no Bonito:

  | Ponto | Chamadas | Triângulos | Sem a Parte 3 (mesmo lugar) |
  |---|---|---|---|
  | lição 1, perto do círculo | 168 | 271.595 | — |
  | lição 2, na escada | 137 | 241.398 | — |
  | lição 3, sobre o mar a noroeste | 231 | 395.510 | 186 · 363.106 |
  | cochilo, perto da palmeira | 236 | 308.980 | 156 · 261.298 |

  As chamadas ficam no teto (≤ 260). **Os triângulos passam de 280 mil em 2 pontos, mas o excesso já existe sem
  a Parte 3:** dali se vê a ilha inteira com a Parte 2 completa (363 mil). A Parte 3 soma 32 a 48 mil. Fica para
  a medida no i3 (3G); se pesar, a ordem de corte de 3.13 começa pelos filhotes.
- `npm test` **1.339 verdes, 1 pulado**; `npm run typecheck` limpo; `npm run build`: principal **158,01 kB**
  gzip, `expansao` **79,67 kB**; `npm run conferir`: **33 páginas, 0 com erro**.
- **A 3A não tem nota de “Feito” nem revisão minha** (commit `b67e0c6`, do Gemini): as medidas da 3A (3.13)
  não foram anotadas no plano.

### Etapa 3C — O grande voo

Seção 3.7: o V, o painel “O bando”, o limite de 24 m/s sem Rajada, a fala do R, as pistas por nível, a
chegada, a cena de 12 s e a entrada “Voo em V”.

**Testes:**
- **Robô com `passo()`** da praia do berçário até o Santuário (uns 375 m), segurando W e R o caminho todo: a
  velocidade nunca passa de 24 m/s e o bando chega 7 de 7.
- **Sem o campo `velocidadeMaxima`, o voo é o mesmo de antes:** os testes de `voo.js` de hoje passam sem
  mudar nada.
- **Ela pousa no meio do caminho:** os filhotes pousam em meia-lua atrás dela e voltam ao V quando ela decola.
- **Chegada:** os 7 terminam a até 1 m de `lugarNoSantuario`; de dia, a fala do filhote da lua.
- **Recarregar no meio do grande voo:** os filhotes recomeçam em V atrás dela.

**Captura:** `voo-v`, `chegada` e `tela-bando`, ao lado das da R3.

**Piloto C2:** do fim da lição 3 até a chegada, com teclas, no Desafio.

**Feito em 2026-12-18** (Claude):
- `voo.js`: o campo `velocidadeMaxima` no contexto do `passoDoVoo` (sem ele, nada muda); `jogo.js` passa
  `velocidadeMaximaParte3(estado)`, que só vale no `grande-voo`. Com o limite, o som da Rajada também não toca.
- `parte3.js`: o V (e a meia-lua quando ela pousa), a fala do R, a chegada, a cena de 12 s e a entrada “Voo em V”;
  `parte3-telas.js`: o painel “O bando”.
- `tests/ilhas-dos-dragoes-parte3-3c.test.js` (12 testes). A fixture e os robôs da 3B foram copiados para
  `tests/apoio/ilhas-parte3.js`, para as etapas 3C a 3G usarem os mesmos.
- **Diferenças do plano e da R3:**
  1. **O V anda junto com ela.** Só com a suavização de 0,4 s, os filhotes ficavam uns 10 m para trás a 24 m/s.
     `bando.js` soma o deslocamento dela antes de suavizar.
  2. **Na cena, ela plana em 4 s até pairar ao lado do Ninho**, o lugar dela na R3, e fica ali no fim. Antes, ela
     ficava parada no ar, fora do quadro. Se chegou andando, não sai do lugar.
  3. **A fala do R sai ao apertar a tecla**, e não de novo a cada 6 s com a tecla segurada.
  4. **Na cena, só o pai ou a mãe do último que pousou se mexe inteiro;** os outros contentes são estátua. Com
     todos inteiros eram 364 chamadas; agora são 309.
- **Piloto C2** (teclas de verdade, Desafio, W e R o caminho todo): velocidade máxima de 24 m/s, uma fala do R, a
  cena e `esperar-noite`, sem erro no console.
- **Capturas** em `docs/planos/j16-expansao-r3/jogo-3c/`: `voo-v`, `chegada` e `tela-bando`.

  | Ponto (Bonito) | Chamadas | Triângulos | Sem a Parte 3 (mesmo lugar) |
  |---|---|---|---|
  | `p3.grande-voo`, câmera do jogo | 289 | 479.401 | 279 · 414.961 |
  | `p3.chegada`, 7,5 s | 309 | 582.883 | 262 · 483.193 |

  **O grande voo passa do teto de 260, mas o lugar já passava sem o bando (279):** dali se veem a Ilha do Ninho,
  o vulcão e o gelo. O V soma 10 chamadas. Fica para a medida no i3 (3G).
- `npm test` **1.351 verdes, 1 pulado**; typecheck limpo; principal **158,24 kB** gzip, `expansao` **81,55 kB**.

### Etapa 3D — Festa e cartão final

Seção 3.8: esperar a noite (o balão, os 2 botões, o sono), os 7 adultos na festa, a festa de 42 s com a
câmera do Festival, o primeiro poder de cada filhote, os fogos, o Esc, o cartão final e a entrada “Festa dos
Filhotes”. E a seção 3.9: os filhotes morando no Santuário, as poses de dia e de noite, o E do mais perto
(Q5) e as visitas (Q8).

**Testes:**
- **Chegou de dia:** `esperar-noite`; “Dormir até a noite” leva às 19 h, e a festa começa com ela no
  Santuário.
- **Chegou de noite:** a festa começa direto.
- **`momentoDaFesta`:** abertura, os 7 na ordem da fila e o final, somando 42 s.
- **Durante a festa, os 7 adultos estão no Santuário**, e o Festival dos Dragões não começa.
- **Cartão:** os 7 nomes do salvo, os dias de cada um, “29 de 29” e o tempo de jogo.
- **Q5:** perto de um filhote e do poleiro do pai, o E vai para o mais perto.
- **Q8:** às 14 h, o filhote d’água está na piscina; às 16 h, no Santuário.

**Medida:** `?passo=p3.festa&t=38` e `?passo=p3.fim` no Bonito, ≤ 330 chamadas.

**Captura:** `festa`, `santuario`, `tela-festa-noite` e `tela-cartao-final`, ao lado das da R3.

**Piloto C3:** da chegada de dia ao cartão final, com o sono, no Desafio.

**Feito em 2026-12-19** (Claude):
- `parte3.js`: a espera da noite, a festa (`passoDaFestaParte3`, 42 s), a entrada “Festa dos Filhotes”, onde cada
  filhote mora e visita (`lugarDoFilhote`), as poses de noite e o E do filhote mais perto (`filhotePertoParaFalar`).
- `parte3-telas.js`: o cartão final “Ilha Misteriosa”. `tela.js`: o balão do dragão-brasa (o mesmo `#tela-amigo`,
  agora com 2 respostas quaisquer), a festa quadro a quadro, o Esc e o cartão por cima do ato final parado.
- `cena/ilha-parte3.js`: `roteiroDaFesta` (a câmera), o primeiro poder na boca e as cores dos fogos;
  `cena/camera.js` e `cena/efeitos.js` recebem esse roteiro sem mudar o Festival dos Dragões.
- `tests/ilhas-dos-dragoes-parte3-3d.test.js` (13 testes).
- **Diferenças do plano e da R3:**
  1. **A festa segue a ordem em que os filhotes nasceram no salvo**, e não a ordem fixa da R3.
  2. **A câmera de cada vez foi acertada à mão**, para nenhuma árvore tampar. A do Luar sobe mais: há um arbusto na
     frente dele.
  3. **O primeiro poder do Luar não acende luz pontual:** a luz custava caro e mudava a ilha toda.
  4. **O adulto da vez não faz sombra na festa:** a vez da Marola tinha 350 chamadas; agora tem 321.
  5. **Esperando o balão, sem tecla apertada, ela paira.** O piloto mostrou que, planando sozinha, ela saía do
     Santuário antes de o balão abrir.
- **Piloto C3** (teclas de verdade, Desafio): chegada às 10 h, balão, “Dormir até a noite”, festa às 19 h, cartão e
  volta ao jogo. Também: “Agora não” com o Esc, o cochilo pelo Ninho e o Esc no meio da festa. Sem erro no console.
- **Capturas** em `docs/planos/j16-expansao-r3/jogo-3d/`: `festa`, `santuario`, `tela-festa-noite`,
  `tela-cartao-final` e 2 do piloto.

  | Ponto (Bonito) | Chamadas | Triângulos |
  |---|---|---|
  | `p3.festa`, o pior dos 7 (Marola, 20,5 s) | 321 | 539.011 |
  | `p3.festa&t=38` | 295 | 693.256 |
  | `p3.fim`, câmera do jogo | 297 | 478.678 |

  **A câmera baixa da captura `santuario` passa de 330** (385), mas sem a Parte 3 já eram 383 no mesmo lugar.
- `npm test` **1.364 verdes, 1 pulado**; typecheck limpo; principal **159,64 kB** gzip, `expansao` **84,69 kB**.

### Etapa 3E — Pedidos e passeios

Seção 3.10: a lista, o pedido do dia, o balão, o passeio com a companhia própria, a chegada, o carimbo, o
“até logo” e a página “Passeios”.

**Testes:**
- **A lista:** passa pelas 96 entradas e só aceita as da regra; o tamanho e a ordem ficam fixos no teste.
  Nenhuma tem `requisito` (fora o pouso), e todas têm pelo menos 1 ponto em `pontosDaEntrada`.
- **25 dias seguidos:** nenhum pedido repete, o 26.º recomeça a lista, e os 7 filhotes pedem de forma igual
  (3 ou 4 vezes cada).
- **Robô com `passo()`** do Santuário até o lugar de 3 pedidos diferentes (um bicho, uma planta e um lugar),
  com o filhote ao lado: carimbo e `pedidoFeito`.
- **Q6:** chamar um amigo adulto desfaz o passeio, e vice-versa; `estado.companhia` nunca recebe filhote.
- **Dormir** desfaz o passeio.
- **Sem acumular:** pular 3 dias não deixa pedido pendente.

**Captura:** `tela-pedido`, `tela-pedido-passeio` e `tela-passeios`, ao lado das da R3.

**Feito em 2026-12-19** (Claude):
- `parte3.js`: `listaDePedidos` (25: 11 lugares, 9 bichos e 5 plantas), `pedidoDoDia`, `pedidoDoFilhote`,
  `textoDoPedido` (artigo, pronome e verbo por entrada), `iniciarPasseioParte3`, a chegada, o carimbo,
  `darAteLogoParte3` e `dadosDosPasseios`. O filhote que acompanha fica em `estado.passeioParte3`, que não é gravado.
- `parte3-telas.js` e `caderno-tela.js`: a página “Passeios” e o link ao lado de “Os ovos” (só no `fim`).
- `tela.js`: o balão do pedido (o mesmo do amigo, com o chip de 64 px). `cena/ilha-parte3.js`: o filhote ao lado
  dela; na volta, ele sai voando de onde está.
- `tests/ilhas-dos-dragoes-parte3-3e.test.js` (16 testes), com o robô levando o filhote a um bicho, uma planta e um
  lugar.
- **Diferenças do plano:**
  1. **`parte3.passeio` ganhou `chegou: true`** depois do carimbo. Sem isso, recarregar daria o carimbo de novo.
  2. **A pista diz onde está o filhote** (“Fagulha está no Santuário.”) até o passeio começar; no Passeio, a seta vai
     primeiro para ele e depois para o lugar.
  3. **“E: até logo” só vale no chão**, depois de chegar ou no Santuário, e é a última ação da fila: o E continua
     sendo o poder durante a viagem. Na pausa, “Mandar {nome} para casa” vale sempre, como para os adultos.
  4. **Aviso “Carimbo novo!”** no mesmo lugar do “Nova descoberta!”, dizendo onde fica a página.
  5. **Nas Ilhas do Céu, o balão diz “nas Ilhas do Céu, no quadrado D4”.** Só com o quadrado, ela procuraria no chão.
  6. **A semente da lista foi escolhida para começar como na R3:** o pinguim e depois o ipê-amarelo.
  7. **“Todo dia, um filhote pede um passeio”** no lugar de “Cada manhã”: o primeiro pedido já vale na noite da festa.
  8. O detalhe do ovo no caderno dizia “agora mora na Ilha Misteriosa”; no `fim`, diz “no Santuário do Ninho”.
- **Piloto** (teclas de verdade, Passeio e Aventura): pedido, voo com a Rajada até os Picos Gelados em 25 s com o
  filhote ao lado, carimbo, página “Passeios” e troca com o dragão-brasa adulto nos dois sentidos. Sem erro no console.
- **Capturas** em `docs/planos/j16-expansao-r3/jogo-3e/`: `tela-pedido`, `tela-pedido-passeio`, `tela-passeios` e
  `piloto-chegou`.
- `npm test` **1.380 verdes, 1 pulado**; typecheck limpo; principal **160,23 kB** gzip, `expansao` **88,31 kB**.

### Etapa 3F — Modo foto

Seção 3.11: `foto.js`, a tecla F, o botão do cartão, o clarão e o aviso, o marcador e a seta fora do quadro e
“F foto” nas teclas do HUD.

**Testes:**
- **O nome do arquivo:** `ilhas-dos-dragoes-2026-12-20-1532.png` para 20/12/2026, 15h32 (hora local).
- **A tecla F não vale** com campo de texto em foco, com o caderno aberto ou na pausa.
- **No navegador** (piloto): F baixa um PNG que abre e tem 1366 × 768 na janela da Elis; o aviso some em 2 s.

**Aceite:** `npm run conferir` limpo e piloto CSP em `dist/` com `_headers`, sem violação ao baixar a foto.

**Captura:** `tela-foto`, ao lado da R3.

**Feito em 2026-12-19** (Claude):
- `foto.js` (no principal): `pedirFoto`, `podeFotografar`, `nomeDaFoto` e `tirarFotoSePedida`, chamada pelo
  `cena/renderizador.js` logo depois do desenho de cada quadro. O renderer segue sem `preserveDrawingBuffer`.
- `cena/efeitos.js`: `esconderMarcas()` tira do quadro a fita do Passeio e a luz do alfinete e devolve como estavam.
- `tela.js`: a tecla F, o botão “Tirar foto” do cartão final, o clarão (0,15 s) e o aviso (2 s). Com “Movimento
  reduzido”, não há clarão. Ctrl+F e Cmd+F continuam sendo a busca do navegador.
- `index.html`: “**F** foto” na linha de teclas.
- `tests/ilhas-dos-dragoes-parte3-3f.test.js` (5 testes).
- **Diferença do plano:** o F também não vale com o mapa, o Armário ou qualquer outra janela aberta, só com o cartão
  final. Se o navegador não devolver o PNG, o aviso diz “Não consegui salvar a foto. Tente de novo.”
- **Piloto no navegador:** F no jogo, na festa e com o cartão, e o botão do cartão: 4 PNG de 1366 × 768, sem a
  interface e sem a seta. Na pausa e no caderno, nada. O aviso some em 2 s.
- **CSP:** `npm run conferir` com 33 páginas e 0 com erro. No `dist/` com `_headers`, a foto baixou no jogo e com o cartão
  final, sem violação.
- **Capturas** em `docs/planos/j16-expansao-r3/jogo-3f/`: `tela-foto` e `tela-foto-cartao` (esta com o clarão).
- `npm test` **1.385 verdes, 1 pulado**; typecheck limpo; principal **161,06 kB** gzip, `expansao` **88,31 kB**.

### Etapa 3G — Fechamento da Parte 3

1. **Ponta a ponta com `passo()`:** da fixture `p2.fim`, dormir, a abertura, as 3 lições, o grande voo, a
   festa e o cartão. No fim: `etapa: 'fim'`, 29 de 29 na aba, os 7 filhotes no Santuário e ida e volta limpa
   no `salvar.js`.
2. **Recarregar em cada etapa** (um salvo no meio de cada uma): o jogo volta no ponto certo, sem filhote
   duplicado nem sumido.
3. **O Diego mede no i3**, no Bonito, os 4 pontos de 3.13. Só depois disso:
4. **Tirar o `?medir`** (`tela.js:197`), como combinado no `PLANO-J16-EXPANSAO.md`, e os `?passo=p3.*` que
   não servem para teste. Os testes que usam `?medir` passam a medir de outro jeito ou saem.
5. **`MELHORIAS.md`:** registrar a Parte 3 e o que ficou para depois (os filhotes crescerem, o álbum de fotos).
6. **`npm run conferir`** e o piloto CSP com 4 salvos novos (escola, grande voo, esperar a noite e fim).

**Aceite:** o Diego decide se a Parte 3 vai para a `main` (F14: sem validação com a Elis).

**Feito em 2026-12-19** (Claude), itens 1, 2, 5 e 6:
- `tests/ilhas-dos-dragoes-parte3-3g.test.js` (16 testes). Do fim da Parte 2 (26 de 29) ao cartão final nos 3 níveis, e
  mais uma vez no Desafio salvando e carregando em cada etapa: `fim`, 29 de 29, cada entrada nova uma vez só, os 7 no
  Santuário e ida e volta limpa no `salvar.js`. Um salvo em cada uma das 8 etapas, no meio de cada lição e no meio do
  grande voo volta no ponto certo, com os 7.
- **O que o teste achou:** `tentativas` passava de 99 na memória, e o salvo guarda até 99. Agora o teto é o mesmo. Não
  mudava nada no jogo (o círculo cresce na 3.ª).
- `npm run conferir`: 33 páginas, 0 com erro. Piloto CSP no `dist/` com `_headers` e 4 salvos (escola, grande voo,
  esperar a noite e fim): sem violação.
- `MELHORIAS.md`: a Parte 3 e o que ficou para depois.
- `npm test` **1.401 verdes, 1 pulado**; typecheck limpo; principal **161,06 kB** gzip, `expansao` **88,32 kB**.

**Itens que dependiam do Diego (encerrados):**
- **Item 3: dispensado pelo Diego em 2026-12-19** (não haverá medida no i3). Era: medir no i3, no Bonito, os 4 pontos de 3.13 com o `?medir`. Olhar com mais cuidado o grande voo (289
  chamadas; o lugar já tinha 279 sem a Parte 3) e a escola (mais de 280 mil triângulos em 2 pontos).
- **Item 4: feito em 2026-12-19.** O jogo publicado não lê mais o `?medir`. Ele e os `?passo=p3.*` continuam só no
  `npm run dev`, para medir e capturar; não entram no build.
- ~~Dizer se vai para a `main`.~~ **Foi em 2026-12-19, a pedido do Diego**, antes da medida no i3, junto com a
  `rajada-no-chao`.

---

## 6. Riscos

| Risco | Como reduzir |
|---|---|
| O Santuário com 14 dragões passa de 330 chamadas | medida na 3A, antes de construir; filhotes em estátua até 16 m; ordem de corte (3.13) |
| Versão antiga em cache apaga o `parte3` | o raso já guarda chaves que não conhece (teste na 3A). O completo antigo (o da `main` de hoje) apagaria, mas só se a Elis abrisse um salvo da Parte 3 numa versão antiga do pedaço: o service worker troca de versão ao recarregar, e ela está longe da Parte 3. **Não voltar a versão da `main` sem o Diego.** |
| A lição 1 frustra no Desafio (círculo de 3,5 m) | o pouso suave vai junto; o círculo cresce depois de 3 pousos fora, sem aviso de erro |
| A fila estica e ela não entende por que o anel não conta | o “Espera a gente!” e o último filhote visível no painel como `voando`; a pista lembra “Voe mais devagar: os filhotes copiam você.” depois da 2.ª vez |
| Um filhote fica preso ou some | `bando.js` puro, teste de 2.000 passos, piso seguro e teletransporte, sem colisão |
| 2 filhotes iguais na tela | um dono só a partir da `abertura` (3.3); teste de cena: cada espécie aparece 1 vez |
| O E no Santuário vai para o dragão errado | Q5, com teste |
| Pedido impossível | lista filtrada e testada contra as 96 entradas (3E); nada que dependa da hora ou de poder |
| A aba “descompleta” (26 de 26 → 26 de 29) | ela está no capítulo 3; avisar o Diego se ela chegar a 26 antes |
| A foto viola a CSP ou sai preta | `toBlob` no mesmo quadro do `render`; piloto CSP na 3F |
| Robô sensível demais | pontos de passagem com folga (seção 4) |
| Fato errado no “De verdade” | só os textos da seção 8 |

---

## 7. Prompt

> “Execute a Etapa {id} do `docs/planos/PLANO-J16-EXPANSAO-PARTE3.md`. Leia antes as seções 1 a 4 dele, a
> seção 4 do `PLANO-J16-EXPANSAO-PARTE2.md` e o `docs/planos/j16-expansao-r3/LEIA-ME.md`. Abra a referência
> `docs/planos/j16-expansao-r3/` nas vistas e telas da etapa (tabela da seção 2). Mostre os testes, o tamanho
> dos 2 JS, o `?medir` no Normal e no Bonito e as capturas lado a lado com as da R3, e espere o meu ok.”

---

## 8. Fontes dos “De verdade”

Todas conferidas em 2026-12-17.

**Voo em V** (cada ave aproveita o ar que sobe da ponta da asa da que vai na frente, e bate as asas no
compasso certo para isso):
- Portugal e outros, “Upwash exploitation and downwash avoidance by flap phasing in ibis formation flight”,
  *Nature* 505, 399–402 (2014): https://www.nature.com/articles/nature12939
- Science News, sobre o mesmo estudo: https://sciencenews.org/article/v-flying-birds-pick-efficient-flapping-pattern

**Revezamento na ponta do V** (os íbis trocam de lugar: quem vai na frente cansa mais, e eles se revezam):
- Voelkl e outros, *PNAS* 112(7), 2115–2120 (2015); resumo da Universidade de Oxford:
  https://www.ox.ac.uk/node/29050 e EurekAlert: https://www.eurekalert.org/news-releases/695206

**Treino antes do primeiro voo** (os filhotes batem as asas no ninho antes de voar):
- RSPB, “Baby boom”: https://community.rspb.org.uk/ourwork/b/natureshomemagazine/posts/baby-boom

**Os pais por perto nos primeiros voos** (chamam e alimentam o filhote enquanto ele aprende):
- Forest Preserve District of Will County, “How do birds learn how to fly?”:
  https://www.reconnectwithnature.org/news-events/the-buzz/nature-curiosity-how-do-birds-learn-how-to-fly

**Contexto, não vai para o jogo** (filhotes de íbis aprendendo a rota seguindo quem guia: um ultraleve, da
Áustria até a Toscana e, desde 2023, até a Espanha):
- ScienceDaily: https://www.sciencedaily.com/releases/2015/08/150821083408.htm
- Waldrappteam: https://www.waldrapp.eu/?p=3044

---

## Apêndice A — Falas

`{nome}` é o nome do filhote no salvo. `{lua}`, `{gelo}`, etc. são os nomes dos filhotes dessas espécies.

### A.1 Pistas da Coruja

| Chave | Passeio | Aventura | Desafio |
|---|---|---|---|
| `p3.esperar` | Os 7 filhotes nasceram! Amanhã cedo, vá ver o que eles estão aprontando na praia do berçário. | igual | igual |
| `p3.abertura` | Os filhotes estão tentando voar! Vá até a praia do berçário. Siga a seta! | Os filhotes estão tentando voar! Vá até a praia do berçário. | Os filhotes estão tentando voar! Vá até a praia do berçário, na Ilha Misteriosa. |
| `p3.escola.comecar` | Chegue perto de um filhote na praia e aperte E para começar a lição {n}. | igual | igual |
| `p3.licao1` | Passe pelo anel sobre o mar e pouse no círculo de areia clara. Os filhotes copiam você! | igual ao Passeio | Passe pelo anel sobre o mar e pouse no círculo de areia clara. Ele é pequeno: chegue devagar, segurando Shift. |
| `p3.licao2` | Suba e desça pelos 3 anéis em volta da cratera. Siga a seta! | Suba e desça pelos anéis em volta da cratera. Faltam {k}. | igual à Aventura |
| `p3.licao2.gelo` | Passe de novo pelo anel alto: o filhote do gelo vai junto. | igual | igual |
| `p3.licao3` | Dê a volta na ilha pelos anéis e pouse no círculo. Faltam {k}. | igual ao Passeio | Dê a volta na ilha pelos anéis. O próximo fica a {rumo por extenso}. |
| `p3.licao3.lua` | O filhote da lua ficou dormindo numa palmeira! Volte lá e aperte E. | igual | O {lua} ficou dormindo numa palmeira, a {rumo por extenso} daqui. |
| `p3.fila` | Voe mais devagar: os filhotes copiam você. | igual | igual |
| `p3.grande-voo` | Leve o bando até o Santuário do Ninho. Siga a seta! | Leve o bando até o Santuário: quadrado D6, a nordeste. | Leve o bando até o Santuário, no quadrado D6. |
| `p3.esperar-noite` | A Festa dos Filhotes é de noite, no Santuário. | igual | igual |
| `p3.fim` | Os 7 filhotes nasceram e voam! Peça um passeio a um deles no Santuário. | igual | igual |
| `p3.pedido` | Pedido do dia: {nome} quer ver {o/a entrada}. | igual | igual |

### A.2 Falas da história

| Quando | Quem | Fala |
|---|---|---|
| Abertura, a cena | um filhote | Ai! Caí sentado! Hahaha! |
| Abertura, fim da cena | os filhotes | A gente quer voar igual a você! Ensina? |
| E para a lição 1 | o brasa | Eu primeiro! Eu primeiro! |
| E para a lição 2 | o nuvem | Subir e descer? Igual nuvem! |
| E para a lição 3 | o folha | Vamos dar a volta na ilha inteira! |
| Companhia adulta na escola (F2) | o amigo | Hoje a aula é dos filhotes. Até depois! |
| Fila esticada | o último da fila | Espera a gente! |
| Pouso fora (1.ª vez) | um filhote | Pousa no círculo, a gente quer ver! |
| Fim da lição 1 | todos | A gente voou! A gente voou! |
| Gelo, anel alto | o gelo | Tá muito alto! Passa de novo comigo? |
| Gelo, 2.ª passagem | o gelo | Consegui! |
| Durante as lições, à toa | o d’água | Eu prefiro mergulhar! |
| Durante as lições, à toa | o cristal | Olha como o anel brilha! |
| Lua dorme | — | (sem fala; “z z” e a pista) |
| Pousou sem a lua | um filhote | Cadê o {lua}? Ele ficou na palmeira! |
| Lua acorda | a lua | Ops! Já acabou? |
| Fim da lição 3 | todos | Agora a gente quer mostrar para os nossos pais! |
| R no grande voo | um filhote | Devagar, a gente ainda é pequeno! A Rajada é rápida demais para nós. |
| Chegada de dia, lua | a lua | O papai lua chega de noite. Eu espero! |
| Esperar a noite | o dragão-brasa | Que voo lindo! Hoje tem Festa dos Filhotes, mas festa é quando escurecer. |
| Festa, a vez de cada um | o filhote | Olha o meu primeiro poder! |

### A.3 Pedidos e passeio

| Quando | Passeio | Aventura | Desafio |
|---|---|---|---|
| O balão do pedido | {nome}: Quero ver {o/a entrada}! Ele mora na {lugar}. A seta mostra o caminho! | {nome}: Quero ver {o/a entrada}! Ele mora no quadrado {Q}, a {rumo por extenso} daqui. | {nome}: Quero ver {o/a entrada}! Ele mora no quadrado {Q}. |
| Passeio com outro filhote | {nome}: Vamos passear? Eu quero ver {o/a entrada}! | igual | igual |
| Chegou | {nome}: Olha {o/a entrada}! Que lindo! | igual | igual |
| Até logo | {nome}: Até logo! Vou contar tudo para o papai! | igual | igual |

O artigo e o pronome (“ele mora”, “ela mora”) saem de um campo `genero` por entrada, montado na 3E a partir do
nome. Se a entrada não tiver, usar “mora”: “Quero ver o pinguim! Mora no quadrado G3.”

---

## Apêndice B — As 3 entradas novas da aba “Ilha Misteriosa”

```js
entrada({
  id: 'primeiro-voo',
  aba: 'misteriosa',
  nome: 'Primeiro voo',
  ilha: 'misteriosa',
  onde: { tipo: 'historia' },
  fase: 'D',
  dica: 'os filhotes copiam você',
  figura: 'dragao',
  texto: 'Os 7 filhotes decolaram e pousaram atrás de você.',
  deVerdade: 'Antes do primeiro voo, os filhotes de muitas aves ficam batendo as asas no ninho. É treino: as asas ficam mais fortes.',
}),
entrada({
  id: 'voo-em-v',
  aba: 'misteriosa',
  nome: 'Voo em V',
  ilha: 'misteriosa',
  onde: { tipo: 'historia' },
  fase: 'D',
  dica: 'o bando voa junto',
  figura: 'vento',
  texto: 'Vocês voaram em V até o Santuário.',
  deVerdade: 'Aves grandes, como os íbis, voam em V: cada uma aproveita o ar que sobe da asa da que vai na frente e cansa menos. E elas se revezam na ponta.',
}),
entrada({
  id: 'festa-dos-filhotes',
  aba: 'misteriosa',
  nome: 'Festa dos Filhotes',
  ilha: 'misteriosa',
  onde: { tipo: 'historia' },
  fase: 'D',
  dica: 'é de noite, no Santuário',
  figura: 'estrela',
  texto: 'Os 7 filhotes mostraram o primeiro poder para os pais.',
  deVerdade: 'Nos primeiros voos, muitos pais de aves ficam por perto: chamam o filhote e trazem comida até ele aprender a se virar sozinho.',
}),
```

---

## Apêndice C — A Parte 3 em números

| O quê | Valor | De onde |
|---|---|---|
| Círculo de pouso | raio 8 m (Passeio), 5 m (Aventura), 3,5 m (Desafio, cresce para 5 m depois de 3 pousos fora) | `RAIO_DO_CIRCULO`, `TENTATIVAS_ANTES_DE_CRESCER` |
| Onde fica o círculo | preferido (−245,9; 429) na Aventura e no Desafio, (−251,8; 423) no Passeio, sem mudas; com mudas, a até 20 m do preferido | `escolherCirculoDePouso`, medido na R3 |
| Folga do círculo | raio máximo do nível + 1 m de planta ou muda; fumarolas a mais de 3 m da borda; 8 m do meio do berçário | idem |
| Anéis | lição 1: 1; lição 2: 3 (Passeio) ou 4; lição 3: 4 (Passeio) ou 6 | `aneisDaLicao` |
| Escada (lição 2) | alto/baixo acima do chão: 12/6 m (Passeio), 16/5 m (Aventura), 22/4 m (Desafio) | `ESCADA` |
| Passar num anel | a até 6 m do centro; sem impulso | `RAIO_DO_ANEL`, Q4 |
| Fila | 3,6 m entre filhotes; estica a 60 m; até 26 m/s pelo rastro; rastro de 0,5 m em 0,5 m, até 400 pontos | `ESPACO_NA_FILA`, `FILA_ESTICADA`, 3.6 |
| V | fileiras a 3,4 m, 3,2 m para o lado, 0,5 m mais alto a cada fileira; o 7.º no meio, 6 m atrás | `FORMACAO_V` |
| Velocidade no grande voo | no máximo 24 m/s, sem Rajada | `VELOCIDADE_DO_BANDO`, F5 |
| Santuário | centro (−18; 262), chegada a 30 m, festa a 50 m | `SANTUARIO`, 3.7, 3.8 |
| Lugar de cada filhote | 21 m do centro, 7° depois do poleiro do adulto | `lugarNoSantuario` |
| Cenas | abertura 8 s; chegada 12 s (um filhote a cada 1,5 s); festa 42 s (6 + 7 × 4 + 8) | 3.3, 3.7, `FESTA` |
| Noite | das 19 h às 5 h | `ehNoiteDaFesta` |
| Falas de filhote | no máximo 1 a cada 6 s; “Espera a gente!” no máximo a cada 20 s | Q13, 3.5 |
| Visitas (Q8) | brasa 7–9 h, nuvem 9–11 h, folha 11–13 h, água 13–15 h, cristal 15–17 h, gelo 17–19 h, lua 19–21 h | Q8 |
| Pedidos | 25 na lista (11 lugares, 9 bichos e 5 plantas); 1 por dia; o filhote é a vez na ordem | Q7, 3.10 |
| Carimbos | até 12 guardados por filhote; a página mostra 4 | 3.2, 3.10 |
| Cores | brasa `#ff7a2a`, nuvem `#9fd6ff`, folha `#6fcf5a`, água `#39a7ff`, cristal `#d59cff`, gelo `#d8f6ff`, lua `#fff0a8` | `PRIMEIRO_PODER` |
| Caderno | aba “Ilha Misteriosa” de 26 para 29; total de 122 para 125 | F12 |
| Orçamento | ≤ 260 chamadas em voo; ≤ 330 no Santuário e na festa; Bonito, no i3 | F13 |

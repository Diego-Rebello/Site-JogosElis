# Plano J16 — Expansão, Parte 4: **Cada um na sua ilha**

> Pedido do Diego (2026-12-21): “criar um plano de expansão para os dragões, parte 4, em etapas”.
>
> Vem depois de [Os filhotes voam](PLANO-J16-EXPANSAO-PARTE3.md) (Parte 3) e do
> [Além da névoa](PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md). É a terceira história do jogo depois do Festival.
>
> **Estado (2026-12-22): as Fases A, B e C estão prontas (R9 e etapas 4A a 4K; as Fases B e C revistas em 2026-12-22) e foram para
> a `main` em 2026-12-22, com o ok do Diego.** O que foi feito está no fim das seções das Fases A, B e C. O Diego decidiu Y1 a Y16 em
> 2026-12-21, **todas como recomendado** (seção 2), com o ajuste abaixo.
>
> **Ajuste do Diego em 2026-12-21: a Elis vai para o 4.º ano, e não para o 5.º.** Todo o conteúdo passou para o 4.º ano
> (Y11, seções 4 e 8). Casas, etapas, lugares e jogo salvo não mudaram.
>
> **O que este plano fecha:** a história, as regras, o jogo salvo, as etapas, os testes e os aceites.
> **O que fica para as referências R9 a R11:** a arte, o ponto exato de cada peça, as telas em px e as falas finais.

---

## 1. Resumo para o Diego

**A ideia em uma frase:** os 7 filhotes querem crescer. Cada um escolhe um lugar na ilha da sua espécie, a Elis ajuda a
fazer a **casa** dele, ele acende a luz e **vira um dragão jovem**. No fim, de noite, ela vê as 7 luzes lá do alto e
desenha com elas uma **constelação que fica no céu para sempre**.

**O que é novo para jogar:**
- **Ela pede, ele faz.** Até aqui, os amigos só acompanhavam. Agora ela aponta o lugar e pede: “Sopra aqui!”.
- **7 brinquedos diferentes, um por casa.** Nenhum repete os das partes anteriores (seção 4).
- **Dois ficam para sempre:** a construção livre com blocos de gelo e o céu com a constelação dela.

| Fase | O que a Elis ganha | Etapas | Vai para a `main` |
|---|---|---|---|
| **A · As primeiras casas** | a conversa na Casa da Coruja; a casa do **brasa** (o gelo que derrete) e a do **gelo** (construir com blocos) | R9 + 4A–4D | sim |
| **B · Terra, mar e vento** | as casas da **folha**, da **água** e da **nuvem** (andar de carona no vento) | R10 + 4E–4G | sim |
| **C · As sete luzes** | as casas do **cristal** (o caminho da luz) e da **lua** (o observatório), a noite final e o depois | R11 + 4H–4K | sim, e fim |

São **11 etapas e 3 referências**. Cada fase fecha sozinha: se parar na A ou na B, o jogo continua inteiro.

### Por que este tema

- **Os filhotes crescerem** é a ideia que ficou guardada nas duas últimas expansões. O motivo era o peso de mais dragões
  no Santuário. Aqui o problema se inverte: **quem cresce se muda**, e o Santuário, o lugar mais pesado do jogo, fica mais leve.
- **Traz vida às 6 ilhas antigas.** As duas últimas expansões foram em lugares novos.
- **É o contrário da Parte 3.** Lá, ela guiou os 7 em V. No fim desta, quem vai na frente é um deles.
- **Acompanha a escola.** A Elis vai para o 4.º ano. Os 7 brinquedos usam conteúdo do **4.º ano** (seção 8).

### O que eu achei medindo

| Achado | O que o plano faz |
|---|---|
| **Ela está rápida.** De 16 a 21/12 foram 2,8 h de jogo: saiu das sementes do capítulo 3, fez a Parte 2 inteira e já está na lição 2 da Escola de voo | uma fase por vez na `main`, para ela não esperar a parte inteira |
| **Um dragão jovem pesa o mesmo que um filhote:** 26 a 28 malhas e 10 a 18 mil triângulos, medido nas 7 espécies | crescer não custa nada; a conta é só onde cada um mora |
| **Um campo novo dentro de `ilhaNova` seria apagado** pelo normalizador, que só devolve os campos que conhece | campo próprio, `casas`, e jogo salvo **versão 4** (Y13) |
| **Prolongando 4,5 vezes o braço maior do Cruzeiro do Sul do jogo, cai em 180,0°: o sul exato** | ela aprende o truque de verdade, sem mexer no céu |
| **Do ar, a 235 m, em (−45, −60), dá para ver as 7 casas.** Em cima da ilha do céu, não: o chão dela tapa as outras 6 (medido na R9) | a noite final tem câmera própria (3.3) |
| **O Monte Brasa não tem nenhum lugar plano de 6 m de raio** com folga | a casa do brasa é a menor, de 5 m (seção 5) |

### Antes desta parte

**Feito: a Fase 5 do Além da névoa está na `main` e no ar desde 2026-12-21 (`63c2020`).** A Parte 4 **depende** dela: só abre
depois do cartão “O mapa inteiro”.

---

## 2. Decisões

**Decididas pelo Diego em 2026-12-21: vale a coluna “Recomendação” em todas.** A Y11 ele corrigiu no mesmo dia. As alternativas ficam só como registro.

| # | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **Y1** | Tema | **Os filhotes crescem e cada um ganha a sua casa** | outro da seção 11 |
| Y2 | Quando abre | **Na manhã seguinte ao cartão “O mapa inteiro”** | logo depois da Festa dos Filhotes. Contra: brasa, folha e água são os fujões do Além da névoa, e lá precisam ser filhotes |
| Y3 | Como crescem | **Um por um, ao acender a luz da casa** | os 7 na mesma manhã. Contra: perde 7 momentos bons e deixa 14 dragões grandes no Santuário |
| Y4 | Ordem | **Brasa primeiro. Depois, livre dentro da fase. Lua por último** | tudo em ordem fixa |
| **Y5** | Tamanho | **As 7 casas, 11 etapas** | compacta, 8 etapas (seção 11) |
| Y6 | Ela pede, ele faz | **Sim: o E em cima do alvo faz o pedido**, sem tecla nova | ela usa o próprio poder e ele só assiste |
| Y7 | Onde o jovem mora | **Na casa dele. Todo dia, 2 dos que já se mudaram visitam os pais no Santuário, das 17 às 19 h** | continua no Santuário e só visita a casa |
| Y8 | Pedidos de passeio | **Continuam.** O jovem espera na casa dele, e as 7 casas viram lugar de passeio (40 pedidos viram 47) | acabam quando ele cresce |
| Y9 | Construção livre com gelo | **Sim, 8 × 8 × 4 blocos em 3 cores**, guardada no jogo salvo | só o que a história pede |
| Y10 | Constelação | **Ela liga as 7 luzes, dá o nome, e fica no céu.** Dá para refazer | desenho pronto |
| **Y11** | Conteúdo | **4.º ano**, com ajuda por nível (era 5.º ano; corrigido pelo Diego) | — |
| Y12 | Caderno | **Aba nova “As Sete Casas”, 24 entradas**. As contas de hoje não mudam | umas 10 entradas |
| Y13 | Jogo salvo | **Versão 4**, com o campo `casas` | — |
| Y14 | Publicação | **Uma fase por vez na `main`**, com o seu ok | tudo no fim |
| Y15 | Orçamento | **Nada a mais nos lugares de hoje; até 260 chamadas em voo e 330 na noite final** (seção 6) | subir o teto |
| Y16 | Quem faz o quê | **Referências: Claude. Etapas: Gemini ou Claude, com revisão do Claude jogando com teclas** | — |

**Já decidido antes, e continua valendo:** nenhuma validação com a Elis, nenhuma medida no i3, nenhuma atualização de
Vite ou de dependência, só texto (sem voz), e nada vai para a `main` sem o ok do Diego.

---

## 3. A história

### 3.1 Para ler com a Elis

> Uma manhã, a Coruja acha 7 desenhos na porta. São desenhos de **casas**. Tem uma casa dentro do vulcão, uma feita de
> gelo, uma em cima de uma nuvem…
>
> “Eles querem crescer”, diz a Coruja. “E dragão só cresce de verdade quando acende a luz da própria casa.”
>
> Mas fazer casa é difícil! A do vulcão torra de dia e gela de noite. A da floresta escorrega quando chove. E a praia da
> lagoa está cheia de lixo que o mar trouxe…

### 3.2 O caminho

| `casas.etapa` | O que acontece | Próxima |
|---|---|---|
| `esperar` | nada aparece | `chamado`, às 6 h do dia seguinte ao cartão |
| `chamado` | a Coruja mostra os 7 desenhos, na Casa da Coruja | `casas` |
| `casas` | as 7 casas, cada uma com a sua etapa | `luzes`, com as 7 acesas |
| `luzes` | a noite das sete luzes | `fim` |
| `fim` | o depois | — |

**Cada casa segue os mesmos 5 passos**, para ela aprender uma vez só:

| Passo | O que ela faz |
|---|---|
| `convite` | no Santuário, E no filhote: “Quer ver onde vai ser a minha casa?”. Ele voa junto, como nos passeios |
| `problema` | no lugar, ele mostra o que está errado |
| `brinquedo` | o miolo da casa (seção 4) |
| `luz` | a casa pronta. E na lanterna: os dois sopram juntos |
| `pronta` | **ele cresce**: a cena curta de crescer que já existe para o dragão dela. A casa ganha a página no caderno |

- Largar no meio não perde nada. O filhote volta ao Santuário, e o que já foi feito fica.
- A pista da Coruja segue a **última casa em que ela mexeu** (`daVez`), como nas ilhas da névoa.
- **Casa que ainda não está no ar** (Fases B e C) não aparece como pista. O filhote diz: “Ainda estou pensando na minha.”
- Os pais aparecem uma vez cada, na luz: uma fala curta de orgulho. **Ninguém fica triste com a mudança.**

### 3.3 A noite das sete luzes

1. Com as 7 acesas, a Coruja chama: “Hoje, quando escurecer, suba na ilha do céu mais alta.” De dia, há “Dormir até a
   noite”, como nas outras festas.
2. **Os 7 jovens decolam do Ninho em V, e quem vai na frente é o primeiro que chocou.** Ela voa do lado, livre. Se ficar
   para trás, eles dão uma volta e esperam.
3. No topo, **a câmera sobe para (−45, 235, −60) e gira uma volta inteira**, inclinada uns 30° para baixo. As 7 casas
   acendem uma por uma, e cada uma pisca quando o dono dela diz uma frase. Sem essa câmera, só se vê a casa da nuvem. A R11
   enquadra; em movimento reduzido, são 7 cortes, um por casa.
4. **Ela desenha:** a tela mostra as 7 luzes como no mapa. Ela liga os pontos como quiser, até 12 linhas, e dá um nome.
5. **As luzes sobem e viram estrelas.** A constelação dela aparece ao norte, no alto.
6. **Cartão “As sete casas”:** a constelação, o nome, os 7 jovens e o botão Tirar foto. `casas.etapa = 'fim'` é gravado
   **antes** do cartão.

### 3.4 Depois do fim

- A constelação aparece **toda noite**, e a tecla V olha para ela. Na luneta, dá para refazer o desenho e o nome.
- Cada casa guarda o brinquedo dela: construir com gelo, andar de carona na nuvem, montar um caminho de luz novo.
- Os pedidos de passeio continuam, com as 7 casas na roda.
- As visitas de cada um à Ilha Misteriosa continuam nos horários de hoje. O do gelo já tem a dele das 17 às 19 h; por isso
  não entra no sorteio da visita aos pais nesse horário e vai das 15 às 17 h.
- Um jovem acompanha a Elis por vez, como hoje.

### 3.5 Os três níveis

O nível muda a **ajuda**, e nunca o perigo. A Elis joga no **Desafio**, e lá ela mesma mede, conta e decide.

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Achar a casa | seta e marcador | quadrado, rumo e marcador | só quadrado e rumo |
| Contas | já feitas, para ver | 3 respostas | ela digita |
| Engano | dica que mostra onde olhar | dica com uma pergunta | dica curta |

---

## 4. As sete casas

Os textos entre aspas são guias. A versão final sai com a referência da fase.

### 4.1 Brasa, no Monte Brasa — **O gelo que derrete**

- **Problema:** a casa torra de dia e gela de noite. Do que fazer a parede?
- **Brinquedo:** três placas no sol: **cobre** (uma chapa do navio afundado), **obsidiana** e **pedra-pomes**. As três
  estão na **mesma temperatura**, e o termômetro mostra. Ela põe um cubo de gelo em cada uma e **aposta** qual derrete
  primeiro.
- **A surpresa:** no cobre, o gelo vira água antes. Na pedra-pomes, cheia de furinhos com ar, demora mais: o calor passa
  devagar. **É dela que a parede precisa.** Ela **vê** isso; nenhuma pergunta pede o porquê.
- **O que fica no caderno:** o calor faz o gelo virar água, e, se esfriar bastante, a água vira gelo de novo.
- **Pedido:** “Esquenta aqui!”, para provar a parede: um lado fica quente, e o outro quase não muda.

| Passeio | Aventura | Desafio |
|---|---|---|
| 2 placas (cobre e pedra-pomes) | 3 placas; ela põe em ordem | 3 placas; ela anota os segundos e diz **quantas vezes** o tempo do cobre a pedra-pomes levou (8, 16 e 32 s: quantos 8 cabem em 32) |

- A aposta errada não é erro: “Gostei da aposta! Vamos ver?”
- O cubo derrete em segundos de propósito. A cena acelera, e um relógio na tela mostra isso.

### 4.2 Gelo, nos Picos Gelados — **Construir com blocos**

- **Problema:** o iglu dele tem um rombo, e o vento entra por todo lado. Falta uma **pilha de blocos** para fechar.
- **Brinquedo:** blocos de 1 m num chão de 8 × 8, com até 4 de altura. As setas movem o cursor, E põe, Apagar tira, 1 a
  3 trocam a cor. A câmera fica parada, e dá para girar de 90 em 90°.
- **A conta:** antes de levar o gelo, ele pergunta **quantos blocos** a pilha tem, contando os que não aparecem (à vista ficam 7,
  14 e 22). O caminho é sempre **uma camada × quantas camadas**. A palavra “volume” não aparece.

| Passeio | Aventura | Desafio |
|---|---|---|
| 2 × 2 × 2 = **8**, camada por camada | 3 × 3 × 2 = **18** | em dois passos: a camada cheia (4 × 3 = **12**) e a pilha (3 camadas, menos os 2 que faltam em cima = **34**) |

- **Pedido:** os blocos vão para o rombo, e “Sopra aqui!” gruda tudo.
- **Depois, a construção é livre**, e fica guardada. Nenhuma obra é certa ou errada.

### 4.3 Folha, na Floresta dos Cogumelos — **A água que sai limpa**

- **Problema:** quando chove, a terra da porta escorre.
- **Brinquedo, parte 1:** três rampas de madeira com terra: **pelada**, com **folhas secas** e com **plantas**. O
  dragão-nuvem adulto faz chover nas três. Cada uma enche um pote, e ela põe os potes do mais limpo ao mais sujo. A
  água suja é uma **mistura de água com terra**: parada no pote, a terra desce para o fundo.
- **Brinquedo, parte 2:** o jardim da casa tem **20 canteiros**. Ela planta e vê a água do pote ficar mais clara.

| Passeio | Aventura | Desafio |
|---|---|---|
| planta a **metade** (10); os canteiros piscam | “plante a **quarta parte**” (5), e depois a **metade** (10) | “a **décima parte**, a **quarta parte** e a **metade**”; ela calcula 2, 5 e 10 antes de plantar |

- **Pedido:** “Faz crescer!”, para a muda virar planta. Com a metade plantada, as outras nascem sozinhas na cena da luz.
- Os canteiros são desenho por cima do chão. **Relevo e plantas de hoje não mudam.**

### 4.4 Água, na Lagoa de Cristal — **O que o mar trouxe**

- **Problema:** a praia dele está com lixo que veio de longe pela corrente.
- **Brinquedo:** **20 objetos** na areia e na água rasa. Ela aponta, o filhote busca os da água, e ela põe cada um no
  latão certo. As cores são as do Brasil: **vermelho** é plástico, **amarelo** é metal, **azul** é papel e **verde** é vidro.
- **O gráfico se monta sozinho**, uma coluna por material, enquanto ela separa. No fim, ele pergunta.

| Material | Quantos | Parte dos 20 |
|---|---|---|
| plástico | 10 | a metade |
| metal | 5 | a quarta parte |
| papelão | 3 | não se pergunta |
| vidro | 2 | a décima parte |

| Passeio | Aventura | Desafio |
|---|---|---|
| “Qual apareceu mais?” | “Quantos a mais que…?”, e qual é a **metade** do total | lê o gráfico e diz que **parte** dos 20 é o plástico, o metal e o vidro, e quantos plásticos há a mais que papelão |

- Com o que juntaram, eles fazem a casa: **reaproveitar** é parte da história.
- **Nenhum bicho aparece ferido.** O texto não culpa ninguém: fala do que dá para fazer.

### 4.5 Nuvem, nas Ilhas do Céu — **Carona no vento**

- **Problema:** as plantinhas das ilhas do céu estão com sede, e a casa dele é uma nuvem que não tem volante.
- **Brinquedo:** ela **pousa em cima da nuvem**. A nuvem só anda para onde o vento sopra, e **cada altura tem um
  vento**. W sobe, S desce. É assim que se guia um balão de verdade.

| Altura | Vento leva para |
|---|---|
| 220 a 235 m | norte |
| 205 a 220 m | leste |
| 190 a 205 m | sul |
| 175 a 190 m | oeste |

- **Pedido:** “Chove aqui!”, em cima de cada ilha.
- **Conta feita:** a melhor volta pelas 5 ilhas, só nesses 4 rumos, tem 510 m. A 10 m/s, são uns 50 s de vento, fora as
  trocas de altura. A nuvem mais baixa passa 15 m acima da ilha mais alta, e a mais alta fica abaixo do teto de voo (260 m).

| Passeio | Aventura | Desafio |
|---|---|---|
| 2 ilhas; fitas mostram cada vento | 3 ilhas; uma tabela mostra os ventos | 5 ilhas; ela **descobre** os ventos soltando uma pena em cada altura |

- Espaço decola da nuvem a qualquer hora. Ela para e espera. Se a nuvem sair das ilhas, o vento a traz de volta.

### 4.6 Cristal, no Cânion Cantante — **O caminho da luz**

- **Problema:** a casa é uma gruta linda e escura. Ele quer o Sol lá dentro.
- **Brinquedo:** cristais em pedestais viram espelhos. Ela escolhe **para que rumo** cada um manda a luz, entre os 8 da
  bússola, e vê o raio andar na hora. Pedras tapam o caminho.
- **Pedido:** “Segura a luz!”, no primeiro cristal.
- **Testei os 3 tabuleiros:** cada um tem **uma solução só** entre todas as combinações, e usa todos os cristais.

| | Quadro | Entra pelo oeste, na linha | Cristais (coluna, linha) | Porta | Pedras | Solução |
|---|---|---|---|---|---|---|
| Passeio | 5 × 5 | 2 | (2,2) (2,4) | (4,4) | (4,2) (3,3) | S, L |
| Aventura | 6 × 6 | 3 | (2,3) (2,4) (4,2) | (4,0) | (2,0) (0,2) (0,0) | S, NE, N |
| Desafio | 7 × 7 | 3 | (2,3) (2,0) (5,3) (5,6) | (1,6) | (1,5) (2,5) (1,4) (3,3) (3,4) | N, SE, S, O |

(Coluna 0 é a do oeste; linha 0, a do norte.)

- **Depois, o periscópio:** dois espelhos inclinados, um de frente para o outro, e ela olha por cima do paredão sem sair da gruta.
  É só para brincar: ninguém pergunta como funciona.
- Ele dá a ela um **cristal bem polido**, que vira a lente da casa da lua.

### 4.7 Lua, na Ilha do Ninho — **O observatório**

- **Só abre com as outras 6 casas prontas**, e só de noite (há “Dormir até a noite”).
- **Parte 1 · Montar a luneta** com o cristal da casa anterior.
- **Parte 2 · Achar o sul sem bússola.** De dia, quem mostra o rumo é a sombra da vara, no Relógio de Sol que ela já conhece.
  E de noite? Ela põe um palito no braço maior do Cruzeiro do Sul e o **repete para baixo: 4 palitos e mais meio**. Dali,
  reto até o horizonte, é o sul. A bússola some da tela e volta para **comparar**. Não há multiplicação por 4,5: ela conta palitos.
- **Parte 3 · A foto das estrelas.** A luneta aponta para esse lugar e fica aberta por horas (12 s na tela). As estrelas
  **desenham arcos** em volta do ponto que ela achou. A Coruja conta: “Quem gira somos nós! A Terra dá uma volta por
  dia.” Aí vem a pergunta, que é de **tempo**: a foto durou que parte do dia de 24 horas?

| Passeio | Aventura | Desafio |
|---|---|---|
| as marcas do palito já aparecem | ela põe os palitos, um por um | ela põe os palitos sem marca nenhuma; folga de 4° |
| foto de 12 h; a tela mostra a metade do dia | das 18 h às 6 h: 12 h, com 3 respostas (a **metade**) | das 20 h às 2 h: ela acha a **duração** (6 h) e a parte do dia (a **quarta parte**) |

- **Pedido:** “Apaga a lanterna!”, para o céu ficar escuro.

---

## 5. Onde ficam as casas (medido no código)

Critérios: chão firme, folga de árvore e de pedra, longe de lugar e de segredo. Cada raio é a área quase plana.

| Casa | Ponto (x, z) | Quadrado | Altura do chão | Raio | Desnível | Obstáculo mais perto |
|---|---|---|---|---|---|---|
| Brasa | (161,5, −324,5) | E3 | base em 10,7 m | 5,8 m | — | 7,1 m |
| Gelo, o iglu | (312,5, −288,5) | F3 | base em 26,8 m | 4,8 m | — | 7,6 m |
| Gelo, a laje dos blocos | (307,5, −277,5) | F3 | topo em 27,35 m | 8 × 8 m | — | — |
| Folha | (−393, 87) | C5 | 37,5 m | 8 m | 0,9 m | 8,9 m |
| Água | (349, 169) | F5 | 9,4 m | 8 m | 2,0 m | 44,8 m |
| Nuvem | (−45, −165), `ceu-4` | D4 | 160 m | ilha de 25 m | — | a conferir na R10 |
| Cristal | (−319, −381) | C3 | 25,8 m | 10 m | 0,9 m | 33,5 m |
| Lua | (−97, 217) | D6 | 12,0 m | 8 m | 1,5 m | 40,7 m |

- **O relevo não muda.** Cada casa tem uma base de pedra que cobre o desnível. O chão de blocos do gelo é uma laje.
- Na do **brasa**, há um líquen do caderno a 7 m; na da **lua**, um dente-de-leão a 8 m. A referência confere que a casa
  não os cobre.
- Os 7 pontos ficam em `casas-lugares.js`. A referência pode mover um ponto até 15 m. **Mexeu, roda de novo o teste da
  vista:** de (−45, 235 m, −60), a linha reta até cada lanterna não passa pelo relevo **nem por uma ilha do céu**. É o
  `conferir.mjs` da R9.
- **O capim precisa de uma clareira** em cada base (o disco que `relva.js` já usa nos lugares planos). Sem ela, ele fura o piso.

---

## 6. Regras técnicas

### 6.1 Onde mora o código

Pedaço novo, `casas.js`, que só baixa quando a Parte 4 abre. O principal ganha só a ponte e os ganchos.

| Arquivo | O quê | Etapa |
|---|---|---|
| `casas-base.js` | estado, normalizador e abertura. **No principal** | 4A |
| `casas-ponte.js` | carregador, igual ao `alem-ponte.js`. **No principal** | 4A |
| `casas.js` | entrada do pedaço | 4A |
| `casas-lugares.js` | os 7 pontos, a lista `CASAS_PRONTAS`, os 5 passos e o pedido | 4A, 4B |
| `casa-<espécie>.js` | a lógica pura de cada brinquedo | 4C a 4I |
| `casas-telas.js` | as telas | 4B a 4J |
| `cena/casas.js`, `cena/pecas-casas-a.js`, `-b.js`, `-c.js` | a cena e as peças, copiadas das referências | 4B a 4J |

**O que já existe e tem de mudar com cuidado.** O filhote “mora no Santuário” em vários lugares:

| Onde | O que muda |
|---|---|
| `parte3.js`: `lugarDoFilhote`, `estaDormindo`, `estaVisitando`, `filhotePertoParaFalar`, `pedidoDoFilhote`, `textoDoPedido` | perguntam ao pedaço onde o jovem mora; sem ele, tudo como hoje |
| `cena/ilha-parte3.js` | monta o jovem (`idade: 0.5`) em vez do filhote para quem já acendeu a luz |
| `companhia.js` | a mesma companhia, com o modelo jovem |
| `caderno-tela.js` | a frase “agora mora no Santuário do Ninho” vira a casa dele |
| `pistas.js` | a pista `casas` vem depois de `alem` e antes de `ilha`, senão o pedido do dia a esconde |
| `obstaculos.js` | as casas prontas entram como as mudas (`definirMudasObstaculos`): **lista à parte**, sem mexer nos 1.143 de hoje |

### 6.2 O jogo salvo (Y13)

```js
casas: {
  aberta: false,
  diaAbre: null,        // dia seguinte ao cartão “O mapa inteiro”
  dia: null,
  etapa: 'esperar',     // esperar | chamado | casas | luzes | fim
  daVez: null,          // a casa que a pista segue
  casa: {},             // { brasa: { etapa: 'brinquedo', feitos: [], dados: {} }, … }
  luzes: [],            // quem já acendeu, em ordem. Está aqui = é jovem
  blocos: null,         // 8 × 8 × 4, 2 bits por bloco: 88 letras em base64
  constelacao: null,    // { nome, linhas: [[0, 3], …] }, até 12
}
```

- **O formato entra inteiro na 4A.** Nenhuma etapa depois mexe nele.
- **Ser jovem sai só de `luzes`.** Não há segundo campo dizendo a idade.
- **Migração 3 → 4:** cria `casas`. Quem já está no `fim` do Além da névoa abre no dia seguinte a `o-mapa-inteiro`.
- **Versão antiga em cache** vê “4”, guarda o texto e avisa (`versao_futura`). Isso já existe.
- **Tamanho:** `casas` cabe em 3 kB. O salvo da Elis tem 11,5 kB hoje, e o limite é 64.
- **Etapa desconhecida** fica guardada como veio, sem salvar por cima.
- **Depois da 4A na `main`, não se volta o site para antes dela.**

### 6.3 O pedido (Y6)

1. Com o filhote junto, a até 12 m do alvo, o E mostra “Pedir ao {nome}: soprar aqui”.
2. Ele voa até lá, sopra por 1,5 s e volta. Enquanto isso, ela continua livre.
3. **Um pedido por vez.** Se ele não alcança, ela não fica presa: em 6 s, ele aparece ao lado do alvo.
4. Ele nunca se recusa e nunca erra. Quem decide é ela.

### 6.4 Orçamento (Y15)

| Onde | Teto, no Bonito, com o `?medir` do `npm run dev` |
|---|---|
| Os 6 pontos da folha 1 medidos na N0A e na N5D | **os mesmos números**, com no máximo 4 chamadas a mais (lanternas longe) |
| Santuário (hoje 297 chamadas e 479 mil triângulos) | igual ou menor, e **caindo** a cada casa pronta |
| Dentro de cada casa e em voo perto dela | até 260 chamadas e até 25 mil triângulos a mais que hoje no mesmo ponto |
| Noite das sete luzes | até 330 chamadas |

- **Uma casa pronta de longe é 1 malha e 1 luz falsa** (brilho sem iluminação). Blocos de gelo: 1 chamada por cor.
- Constelação: 2 chamadas. Jovem a mais de 16 m: estátua, como hoje.
- **Nenhuma luz de verdade é criada no meio do jogo:** isso refaz os materiais e trava a tela.
- **Ordem de corte:** (1) jovens da noite final em estátua; (2) enfeites da casa; (3) partículas.

### 6.5 Regras que continuam

Sem game over, sem relógio contra ela, nada diminui, um aviso por vez, tudo salvo sozinho, letras de 18 px ou mais,
alvos de 44 px ou mais, tudo só com o teclado e nada só por cor. E mais três:
- **O arquipélago não muda:** relevo, quadrados, estrelas, segredos e as 96 entradas. Os dois testes de ouro não são
  regravados.
- **Crescer não afasta.** O jovem continua brincando, passeando e lembrando o nome que ela deu.
- **Nenhuma dica diz “errado”**, fica vazia ou se repete duas vezes seguidas.

---

## 7. Protocolo do executor

Vale o protocolo dos planos anteriores, com estes pontos:

1. **Branch `j16-expansao-parte4`**, criada da `main` **depois** de a Fase 5 do Além da névoa estar lá. Um commit por
   etapa: `J16 parte 4 — Etapa <id>: …`. Nunca enviar nem mesclar sem o Diego.
2. **Nenhuma etapa visual começa sem a referência da fase aprovada.**
3. **Fim de cada etapa:** `npm test`, `npm run typecheck`, `npm run build`, o tamanho dos 4 JS, o `?medir`, as capturas ao
   lado das da referência, e **parar no ok**.
4. **O salvo real da Elis** roda em toda etapa que mexe em `salvar.js`, `dados.js` ou `casas-base.js`:
   `ILHAS_SALVO_ELIS=<arquivo> npm test`. **O arquivo nunca entra no repositório.**
5. **Fixtures** em `tests/apoio/ilhas-parte4.js`, uma por passo de cada casa, e `?passo=c4.<casa>.<passo>` no `npm run dev`.

**O piloto tem de jogar.** Nas Fases 1, 2, 4 e 5 do Além da névoa, todos os testes passavam, e mesmo assim faltava algo
para a Elis conseguir jogar: os robôs chamavam funções puras, e o piloto abria cada passo já pronto. Por isso, aqui:
- o piloto de cada fase começa no `chamado` (ou no fim da fase anterior) e vai até a luz **só com teclas**, sem pular
  passo com `?passo=`, nos 3 níveis;
- ele falha se um passo não mudar o jogo salvo. **`checar(true, …)` não vale**;
- ele recarrega a página no meio de cada brinquedo e continua;
- toda tela é testada só com teclado e só com mouse.

---

## 8. O que se aprende (4.º ano)

A Elis **vai começar** o 4.º ano. Por isso, cada conta parte do que é do 3.º ano e chega ao 4.º, nunca além.

| Habilidade | Onde |
|---|---|
| **EF04CI02** e **EF04CI03**: o que muda com calor e frio, e o que volta, como a água e o gelo | casa do brasa |
| **EF04MA23** e **EF04MA22**: temperatura em °C; tempo em horas, minutos e segundos | casas do brasa e da lua |
| **EF04MA07**: divisão, com a ideia de “quantos cabem” | casa do brasa (quantos 8 cabem em 32) |
| **EF04MA06**: multiplicação com fileiras iguais | casa do gelo (uma camada × quantas camadas) |
| **EF04CI01**: misturas do dia a dia e do que são feitas | casa da folha (água com terra) |
| **EF04MA09**, a partir da **EF03MA09**: metade, quarta e décima partes | casas da folha, da água e da lua |
| **EF04MA27** e **EF04MA28**: juntar dados, montar e ler gráfico de colunas | casa da água |
| **EF04GE11**: o que as pessoas fazem para conservar ou estragar um lugar | casas da folha e da água |
| **EF04GE09** e **EF04MA16**: pontos cardeais; caminhos com mudança de direção | casas da nuvem, do cristal e da lua |
| **EF04CI10**: comparar o rumo achado com o da bússola. Na escola é com a sombra da vara; aqui, também com estrelas | casa da lua |
| **EF04CI11**: a volta da Terra e o dia | casa da lua |

Revisão do 3.º ano: a luz no espelho (**EF03CI02**), na casa do cristal.

**A regra do 4.º ano, para todas as telas, falas e textos do caderno:**
- **Não entram:** porcentagem, volume, conta com vírgula, ângulo em graus, nem fração que não seja uma parte só (1/2, 1/4, 1/10).
- **O que vai além só se vê:** o cobre mais rápido que a pedra-pomes, o periscópio e a luneta fazem parte da brincadeira. Nenhuma
  pergunta, dica ou passo depende de saber o porquê.
- **Contas:** multiplicar por um algarismo, dividir sem resto, somar e tirar. Conta de mais de um passo vem um passo por vez.
- **Teste em toda etapa com texto (4B a 4K):** as falas, as telas e as entradas do pedaço `casas` não têm “%”, “por
  cento”, “volume” nem “45°”.

O vento por altura (casa da nuvem) e os 8 rumos (casa do cristal) reforçam os pontos cardeais, que ela já conhece.

---

## 9. Etapas

### Fase A — As primeiras casas

#### R9 — Referência (Claude)
**Entra:** a pasta `j16-parte4-r9/`, no formato da `j16-nevoa-r4/`. Cenas: os 7 desenhos na Casa da Coruja; o pedido
sendo feito; crescer; a lanterna de dia e de noite; as duas casas, antes e depois; as 3 placas; o chão de blocos vazio e com
uma obra. Telas: a aposta, a contagem de blocos e a aba “As Sete Casas”.
**Aceite:** ok do Diego. Cada cena também **com a câmera do jogo**, com chamadas e triângulos anotados.

#### 4A — A base, sem nada na tela
**Entra:** `casas-base.js`, a ponte, o pedaço vazio, o salvo versão 4, a abertura na manhã seguinte e as 24 entradas
reservadas pelo id, como a N0C fez.
**Testes:**
- o salvo real da Elis e um de cada parte migram e voltam iguais; a versão 3 abre um salvo 4, avisa e não apaga nada;
- sem o `fim` do Além da névoa, nada abre; com ele, abre às 6 h, uma vez só, dormindo ou jogando;
- valores ruins em cada campo (`luzes` repetidas, blocos cortados, 40 linhas, nome vazio, `__proto__`);
- o pedaço não baixa para quem ainda não abriu.

**Aceite:** o jogo idêntico ao de hoje; os 2 testes de ouro sem regravar.

#### 4B — O chamado, o pedido e crescer
**Entra:** a conversa na Casa da Coruja, a pista nova, a aba, os 5 passos, o pedido (6.3), a lanterna, a cena de crescer e
**o jovem morando na casa** (6.1). Usa uma casa de teste, que só existe no `npm run dev`.
**Testes:**
- cada função da tabela da 6.1, para os 7, antes e depois de `luzes`;
- passeio pedido, começado e terminado com um jovem; com um filhote, tudo como hoje; e com pedido do lado de lá da névoa;
- as visitas aos pais: 2 por dia, sempre os mesmos no mesmo dia, sem ninguém em dois lugares;
- 2.000 pedidos em pontos sorteados: ele nunca fica preso nem entra no chão;
- recarregar no meio da cena de crescer: ela toca de novo e termina.

**Aceite:** o Santuário com 1 jovem fora dá menos chamadas do que hoje. **É a etapa que mais mexe no que já existe.**

#### 4C — A casa do brasa
**Entra:** 4.1 inteira, com 3 entradas do caderno.
**Testes:** a ordem é sempre cobre, obsidiana e pedra-pomes; toda aposta segue em frente; o termômetro mostra o mesmo
número nas 3 placas; 10 enganos seguidos na conta; fechar no meio.
**Aceite:** piloto do convite à luz, nos 3 níveis.

#### 4D — A casa do gelo e o fim da Fase A
**Entra:** 4.2 inteira, a construção livre, 3 entradas e o piloto da fase.
**Testes:**
- as contas batem com os blocos do desenho, incluindo os escondidos; no Desafio, primeiro 12 e depois 34;
- pôr, tirar e trocar de cor nos 256 lugares; bloco não flutua; tirar um de baixo faz os de cima descerem;
- a obra volta igual depois de recarregar e cabe em 88 letras;
- com a construção aberta, nenhuma tecla move o dragão, e Esc sai.

**Aceite:** as 256 peças em até 3 chamadas. Ok do Diego. **A Fase A vai para a `main`.**

#### Como ficou a Fase A (2026-12-21)

- **4A** (`6400197`): `casas-base.js`, a ponte e o pedaço `casas`, o jogo salvo na versão 4 e a manhã seguinte ao cartão.
- **4B** (`53c3ed0`): os sete desenhos, a aba “As Sete Casas”, a ida com o dono, o pedido, a lanterna, a cena de crescer e
  o jovem morando na casa. A lista do caderno passou a 163.
- **4C** (`37cc344`): “O gelo que derrete”, em `casa-brasa.js` (contas) e `casas-brinquedos.js` (tela).
- **4D:** a pilha de blocos (`casa-gelo.js`) e a construção livre, na laje ao lado do iglu.
- **Piloto:** `docs/planos/j16-parte4-r9/piloto-fase-a.mjs` joga do chamado até a obra com teclas de verdade (no Passeio,
  com o mouse), recarregando no meio de cada brinquedo.

**Diferenças do que estava escrito:**
- A casa de teste da 4B não foi preciso criar: a 4C e a 4D já trouxeram as duas casas de verdade.
- Trocar a cor de um bloco é tirar e pôr outro; não há uma tecla só para isso.
- Na construção, o Enter também põe um bloco, porque o foco começa no botão “pôr”.
- O E constrói até 3,5 m da borda da laje. O piloto achou o defeito: com o alcance contado do meio, o E ao lado dela era do Geada.

**Medidas** (Mac, Chrome sem tela, `?parado`, Bonito, 10 h; chamadas · triângulos; “antes” é o jogo sem nenhuma casa):

| Ponto | Antes | Só a do brasa | Brasa e gelo |
|---|---|---|---|
| Santuário, para o norte (a medida de 297 da N0A) | 297 · 479.974 | 300 · 480.558 | **273** · 467.412 |
| Santuário, para o leste | 319 · 510.017 | 321 · 499.197 | 293 · 486.049 |
| Santuário, para o sul | 151 · 405.120 | 153 · 405.702 | 151 · 394.218 |
| Santuário, para o oeste | 377 · 639.194 | 351 · 626.128 | 349 · 614.644 |

- Com **só a do brasa**, três das quatro direções têm 2 ou 3 chamadas a mais, e não a menos; a soma das quatro cai de 1.144
  para 1.125. Com as duas casas, cai para 1.066.
- **Os 6 pontos da folha 1, na qualidade Normal:** Ninho 230 → 228, Santuário 270 → 273, G5 110 → 110, Monte Brasa 156 → 156,
  Ilha Misteriosa 199 → 199 e Ilhas do Céu 169 → 169. O teto era 4 a mais.
- **Ao lado das casas (Normal):** brasa 94 → 100; gelo 97 → 106 e, com os 256 blocos em 3 cores, 112. Os blocos são 3 chamadas de
  desenho e outras 3 de sombra.
- **No piloto, voando:** até 375 chamadas, perto da Ilha Misteriosa.
- **Piloto, rodada final:** tudo certo nos 3 níveis (48, 49 e 50 conferências). Na rodada anterior, nos 3 níveis, o robô ficou 60 s em volta do
  Geada, no Santuário, sem chegar ao ponto marcado. O lugar é aberto e o E responde em toda a volta; não se repetiu. O limite passou a 150 s.
- **Pedaços:** principal 494,90 kB, `casas` 60,06 kB, `expansao` 237,66 kB, `alem` 233,70 kB.
- **Testes:** 788 do jogo, 7 do capim e 1.116 dos outros jogos; o salvo real da Elis abre e volta igual.

### Fase B — Terra, mar e vento

#### R10 — Referência (Claude)
**Entra:** as 3 rampas e os 4 tons de água; os 20 canteiros com 0, 2, 5, 10 e 20 plantados; a praia com os 20 objetos e limpa; os 4
latões, cada um com cor **e** desenho; o gráfico; ela em cima da nuvem na câmera do jogo; as fitas de vento; as 3 casas.
**Aceite:** ok do Diego. O que o vento faz tem de se entender **sem ler nada**.

#### 4E — A casa da folha
**Entra:** 4.3 inteira e 3 entradas.
**Testes:** quanto mais plantado, mais clara a água, sempre; a décima parte, a quarta parte e a metade dão 2, 5 e 10; plantar a mais não trava; a
floresta de hoje não ganha nem perde planta.
**Aceite:** piloto nos 3 níveis; o antes e o depois ficam claros na captura.

#### 4F — A casa da água
**Entra:** 4.4 inteira e 3 entradas.
**Testes:** os 20 objetos ficam em lugar alcançável; o latão trocado devolve o objeto com uma dica; o gráfico é sempre a
contagem de verdade; as partes perguntadas dão 10, 5 e 2, e o total, 20; recarregar com 7 separados volta com 7.
**Aceite:** nenhum objeto a menos de 2 m de outro nem escondido em pedra; piloto nos 3 níveis.

#### 4G — A casa da nuvem e o fim da Fase B
**Entra:** 4.5 inteira, 3 entradas e o piloto da fase.
**Testes:**
- robô rega 2, 3 e 5 ilhas só mudando de altura; das 5 ilhas, qualquer ordem dá certo;
- 2.000 passos com teclas sorteadas: a nuvem nunca entra numa ilha, passa do teto nem se perde;
- decolar e pousar de volta 20 vezes; recarregar em cima da nuvem acorda na ilha do céu mais perto;
- fora da nuvem, o voo é o de sempre (voo gravado da N0A).

**Aceite:** ok do Diego. **A Fase B vai para a `main`.** É a etapa de maior risco da parte.

#### Como ficou a Fase B (2026-12-22)

- **4E** (`5a95c42`): a casa da folha, “A água que sai limpa”, em `casa-folha.js`, `cena/pecas-casas-b.js` e `rampa.svg`.
- **4F** (`e0ba783`): a casa da água, “O que o mar trouxe”, em `casa-agua.js` e `latoes.svg`.
- **4G** (`7c86ced`): a casa da nuvem, “Carona no vento”, em `casa-nuvem.js` e `pena.svg`, com o gancho `tetoExtra` em `voo.js`.
- **Caderno:** a lista passou de 163 para 172 entradas (15 de 24 na aba “As Sete Casas”).
- **Revisão (2026-12-22):** o jogo foi jogado nas três casas e corrigido. O que segue descreve como ficou depois dela.

**O que a revisão corrigiu:**

| Casa | Antes | Agora |
|---|---|---|
| Nuvem | Espaço decolava, e em 0,6 s ela era puxada de volta | Voa livre; para voltar, desce com Shift em cima da nuvem |
| Nuvem | Passar voando a 20 m do mar, embaixo da ilha, contava como chegada | Só conta lá em cima; a pista manda à corrente de ar |
| Nuvem | Em cima da `ceu-3`, a mais de 170 m da casa, a obra parava e a chuva não valia | A obra continua enquanto há carona |
| Nuvem | P soltava a pena e tirava a tecla da pausa | P é sempre a pausa; a pena é no E ou no botão |
| Nuvem | Com ele crescido, o E ao lado dele era sempre da carona | A nuvem fica na doca, ao lado da casa, e o E dele é dele |
| Nuvem | O dono ficava no chão, e as fitas de vento eram borrões | Ele vai junto; as fitas são flechas coloridas em volta da nuvem |
| Folha | O jardim já nascia crescido, antes do pedido | As mudas esperam o sopro, e as dela crescem na frente dela |
| Folha | Canteiros enterrados e embaixo dos degraus; potes flutuando e com a ordem à vista antes da chuva | Canteiros depois dos degraus, na altura do chão; potes sob as rampas, vazios até chover |
| Água | “Na areia” era na grama (5 a 8 m de altura), e todo objeto era um cubo da cor do latão certo | 12 na areia e 8 na água rasa, cada um com a sua forma e cor |
| Água | As perguntas do gráfico davam o número que ela ia ler | Ela lê no gráfico |
| Água | Os latões atravessavam a mureta da casa | Um tablado na praia, com o objeto da vez em destaque |
| Caderno | Cinco “De verdade” imprecisos | Corrigidos: o simulador de chuva da Embrapa, as folhas secas, as correntes do mar, a Conama 275 e os ventos |

**Diferenças do que estava escrito:**
- **A R10 não foi feita:** não houve referência com o ok do Diego antes da 4E. As capturas da revisão ficam no lugar dela, esperando esse ok.
- Na borda da caixa do céu, a nuvem para e o dono avisa para trocar de altura; o vento não a traz de volta.
- Os objetos da praia são separados num painel, ao lado dos latões, e não carregados um a um.
- O jardim fica na frente da casa, que foi girada para ele caber entre as árvores. A floresta não ganhou nem perdeu planta.

**Piloto** (`docs/planos/j16-parte4-r10/piloto-fase-b.mjs`): as três casas seguidas, com teclas (no Passeio, com o mouse), recarregando no
meio de cada brinquedo. Agora também decola, pousa de volta na nuvem e confere a tecla P. Rodada final: tudo certo nos 3 níveis (52, 54 e 59 conferências), sem erro no console.

**Medidas** (Mac, Chrome sem tela, `?parado`, Bonito, 10 h; chamadas · triângulos):

| Ponto | Sem casas | No brinquedo | Casas prontas |
|---|---|---|---|
| Folha, no jardim | 306 · 664.215 | 326 · 679.207 | 317 · 683.757 |
| Folha, de longe | 291 · 650.022 | 310 · 665.012 | 301 · 669.562 |
| Folha, olhando o jardim | 139 · 480.766 | 181 · 495.730 | 171 · 500.270 |
| Água, para os latões | 157 · 315.707 | 208 · 329.227 | 187 · 325.215 |
| Água, do lado | 147 · 316.433 | 174 · 329.977 | 180 · 325.979 |
| Água, para a casa | 252 · 584.146 | 260 · 586.040 | 289 · 593.700 |
| Nuvem, para a casa | 130 · 198.916 | 138 · 222.492 | 137 · 207.334 |
| Santuário, para o norte | 254 · 426.144 | — | 259 · 427.220 |
| Santuário, para o leste | 269 · 438.845 | — | 276 · 441.139 |
| Santuário, para o sul | 203 · 430.310 | — | 201 · 396.530 |
| Santuário, para o oeste | 330 · 642.877 | — | 332 · 636.107 |

- No mesmo ponto, as casas somam no máximo 23.600 triângulos (o teto é 25 mil). Antes da revisão das plantas, eram 79 mil.
- **No piloto inteiro:** até 416 chamadas, ao lado da casa da água; a Fase A chegava a 375.
- **Pedaços:** principal 499,70 kB, `casas` 119,39 kB, `expansao` 237,66 kB, `alem` 233,70 kB.
- **Testes:** 1.960 passaram e 1 é ignorado de propósito. Com duas metades ao mesmo tempo, dois testes que medem tempo estouraram o limite
  (`relva` e `4b`); sozinhos, os dois passam. `typecheck` e `build` limpos.

### Fase C — As sete luzes

#### R11 — Referência (Claude)
**Entra:** os 3 tabuleiros da luz, com o raio certo e um torto; a gruta escura e iluminada; o periscópio; a luneta; as
marcas do palito no Cruzeiro; a foto das estrelas; as 7 luzes vistas de `ceu-4`; a tela de ligar; a constelação no céu; o
cartão.
**Aceite:** ok do Diego. A captura das 7 luzes, com a câmera do jogo, é a mais importante.

#### 4H — A casa do cristal
**Entra:** 4.6 inteira, 3 entradas e o cristal polido.
**Testes:** as 64, 512 e 4.096 combinações: uma só ilumina a gruta, e o raio nunca entra em volta sem fim; o periscópio
mostra o outro lado do paredão; caminho novo, depois da casa pronta, sempre tem solução.
**Aceite:** só com o teclado, sem perder o foco ao trocar o rumo (foi defeito na Mesa dos três rumos).

#### 4I — A casa da lua
**Entra:** 4.7 inteira, 3 entradas e o pedido do Cruzeiro.
**Testes:** o ponto a 4 palitos e meio cai a menos de 1° do sul; os arcos têm o centro nesse ponto e o tamanho das
horas da foto (12 h, meia volta; 6 h, um quarto de volta); a bússola some e
**sempre** volta, até recarregando no meio; de dia, a pista fala em dormir.
**Aceite:** a foto das estrelas em até 2 chamadas a mais.

#### 4J — A noite das sete luzes
**Entra:** 3.3 inteira, a tela de ligar, a constelação no céu, o cartão e 3 entradas.
**Testes:**
- a linha de visão de `ceu-4` até as 6 outras lanternas;
- ela na frente, atrás, parada e voando para o outro lado: o V sempre espera e sempre chega;
- 0 linhas não confirma; linha repetida não conta; 12 é o máximo; nome vazio usa a 1.ª sugestão;
- a constelação não encosta no Cruzeiro, nas Três Marias nem no caminho da Lua;
- recarregar antes, no meio, no desenho e no cartão.

**Aceite:** até 330 chamadas, ou a ordem de corte aplicada e anotada.

#### 4K — Depois do fim e fechamento
**Entra:** 3.4 inteira, as 7 casas nos pedidos, o piloto da parte inteira e o `MELHORIAS.md`.
**Testes:** os 40 pedidos de hoje iguais e na mesma ordem; os 7 novos só depois do `fim`; 24 de 24 na aba; as contas de
96, 29 e 32 intactas; robô do chamado ao cartão, nos 3 níveis, salvando e carregando em cada passo; `npm run conferir`.
**Aceite:** ok do Diego. **A Fase C vai para a `main`.**

#### Como ficou a Fase C (2026-12-22)

- **4H** (`casa-cristal.js`, `cena/pecas-casas-c.js`, `periscopio.svg`): a casa do cristal, “O caminho da luz”, com os 3 tabuleiros testados por força bruta (64, 512 e 4.096 combinações → exatamente 1 solução única cada, usando todos os cristais, sem loop infinito), foco preservado ao trocar o rumo (`data-foco`), periscópio ao lado da gruta e gerador de caminho livre (`gerarTabuleiroLivre`).
- **4I** (`casa-lua.js`, `luneta.svg`): a casa da lua, “O observatório”, aberta apenas após as outras 6 luzes e só de noite (com “Dormir até a noite” de dia). Geometria exata do Cruzeiro do Sul (`4,5` palitos = `180,33°`, `< 1°` do sul), bússola que some apenas durante `'sul'` e sempre volta em `'comparar'`, ao fechar ou ao recarregar (`hud.definirBussolaOculta`), e foto longa das estrelas com arcos em **Δ +2 chamadas** (`12 h = π`, `6 h = π/2`).
- **4J** (`sete-luzes.js`, `cena/ceu.js`, `cena/camera.js`): a noite das sete luzes com voo em V dos 7 jovens até `ceu-4`, cena final em `(-45, 235, -60)` com linha de visão livre até as 7 lanternas (e 7 cortes em movimento reduzido), modal de constelação (`1–7` / clique, até 12 linhas, nome com sugestão padrão), `casas.etapa = 'fim'` salvo **antes** do cartão **“As sete casas”**, e constelação ao norte (`32°`, ≥ `30°` da Lua e ≥ `82°` do Cruzeiro, Três Marias e Vênus) olhável pela tecla `V`.
- **4K** (`parte3.js`, `caderno-tela.js`, `casas-passos.js`): as 7 casas entram nos pedidos de passeio só depois do `fim` (os 40 pedidos anteriores ficam intactos e na mesma ordem → **47 pedidos**), botão “Ver cartão: As sete casas” na aba do caderno, refazer constelação na luneta (com o Luar em `[-2.2, 4.2]`, longe da luneta) e **24 de 24 entradas** na aba “As Sete Casas” (total **181**, com 96 originais, 29 na Ilha Misteriosa e 32 em Além da Névoa intactos).
- **Piloto** (`docs/planos/j16-parte4-r11/piloto-fase-c.mjs`): joga da Fase B pronta até o pós-fim nos 3 níveis (`passeio`, `aventura`, `desafio`) com teclas e mouse de verdade, incluindo **voo real pela corrente de ar até `ceu-4`**, recarga no meio do tabuleiro e durante `'sul'` (conferindo a bússola), periscópio, tecla `V` e refazer constelação na luneta. **Resultado: 36/36 `tudo certo` nos 3 níveis, 0 erros de console.**

**Medidas** (Mac, Chrome sem tela, `?parado`, Bonito; chamadas · triângulos):

| Ponto | Sem casas | Com casa / cena |
|---|---|---|
| Cristal, para a gruta (10 h) | 91 · 162.398 | 102 · 176.116 |
| Lua, para o observatório (22 h) | 196 · 338.979 | 233 · 352.877 |
| Foto das estrelas (arcos, teto ≤ +2) | 121 · 309.033 | 123 · 309.417 (**Δ +2**) |
| Noite das sete luzes (teto ≤ 330) | — | **272 · 496.491** |
| Santuário, para o norte (10 h) | 254 · 426.144 | 256 · 424.940 |
| Santuário, para o leste (10 h) | 269 · 438.845 | 271 · 438.311 |
| Santuário, para o sul (10 h) | 203 · 430.310 | **170 · 382.006** (−33 chamadas) |
| Santuário, para o oeste (10 h) | 330 · 642.877 | 332 · 625.177 |

- **Pedaços:** principal **506,48 kB** (gzip 172,49 kB), `casas` **164,06 kB** (gzip 58,41 kB), `expansao` **239,47 kB** (gzip 80,72 kB), `alem` **233,70 kB** (gzip 76,92 kB), SW **485** itens.
- **Capturas:** `docs/planos/j16-parte4-r11/capturas/` (cristal, lua, foto das estrelas, noite das sete luzes, constelação ao norte, Santuário e cartões finais).
- **Diferenças do que estava escrito:** a R11 não foi feita antes da implementação; as capturas de `medir-fase-c.mjs` e `piloto-fase-c.mjs` acompanham a entrega aguardando o ok do Diego.

#### Revisão da Fase C (Claude, 2026-12-22)

Joguei a fase inteira e olhei cada tela em 1366 × 768. As contas do 4.º ano, o salvo e os 47 pedidos estavam certos. O
que estava errado, e já foi corrigido:

- **Cristal.** “Novo caminho” repetia sempre os mesmos 2 quadros: 4 dos 5 desenhos tinham uma pedra no próprio caminho e
  caíam no quadro reserva. Agora cada quadro é sorteado, tem **uma** solução só e nunca repete o anterior. A mesa 3D não
  tinha pedras, porta nem norte, e ficava torta em relação à bússola: agora é igual ao painel. O painel cortava o “Sair”.
  As setas ← e → giram o cristal. O periscópio olhava de dentro do paredão; agora olha por cima dele e diz para que lado.
- **Lua.** A casa tapava metade do céu do sul, e os palitos só existiam num desenho do painel. A casa virou para o sul, e
  os palitos, o ponto do sul e a marca ficam **no céu**, sobre o Cruzeiro de verdade. Na comparação, a bússola mostrava NE
  em vez de S. O texto “2 de 4,5” usava vírgula (fora do 4.º ano). O pedido era apagar uma lanterna que já estava apagada:
  agora é o **lampião da obra**, que está aceso. De dia, o E na luneta abria o brinquedo; agora oferece dormir.
- **O voo em V.** Os 7 trocavam de ideia a cada quadro (vaivém), atravessavam uma ilha do céu e ficavam parados no ar de
  dia. Agora decolam de onde moram, sobem pela **corrente de ar** (o caminho que ela também usa), esperam dando voltas e
  voltam para casa de manhã. A pista avisa da corrente de ar.
- **A volta pelas 7 luzes.** A câmera saltava, e só 3 dos 7 falavam, atrasados. Agora é uma volta só, sempre para a
  direita, com cada um falando na hora da sua luz (33 s; Esc pula).
- **Faltava o passo 5 da seção 3.3**, “as luzes sobem e viram estrelas”: é a cena nova `luzes-sobem` (9 s), com ela e os
  7 no ar. O fim continua salvo antes dela.
- **Constelação e cartão.** O botão “Subir as estrelas!” ficava fora da tela; as luzes só se distinguiam pela cor (agora
  têm número); o cartão não respondia ao F e não abria na folha 2.
- **Tecla V.** Com a constelação no céu, o V sempre girava para o norte, e não dava mais para ver o Cruzeiro nem a Lua.
  Agora só mira a constelação quando ela já olha para esse lado.
- **Caderno.** Dois “De verdade” não eram fatos reais; troquei por andorinhas e pelas luzes vistas do espaço.

**Piloto depois da revisão:** 42 de 42 em cada um dos 3 níveis, sem erro de console. Agora ele confere também se os 7 falam,
se os botões cabem na tela, a tecla F e para onde o V olha. **Medidas de depois** (valem no lugar das de cima; mesma máquina):

| Ponto | Sem casas | Com casa / cena |
|---|---|---|
| Cristal, para a gruta (10 h) | 91 · 156.676 | 102 · 174.034 |
| Lua, para o observatório (22 h) | 193 · 480.302 | 207 · 494.206 |
| Foto das estrelas, com e sem os arcos no mesmo quadro (teto ≤ +2) | 157 · 325.011 | 159 · 325.395 (**Δ +2**) |
| Noite das sete luzes, **pior quadro da volta** (teto ≤ 330) | — | **293 · 513.767** |

O número de antes (272) era só do primeiro quadro, com a cena parada. Pedaços: principal **508,21 kB** (gzip 173,01 kB),
`casas` **174,10 kB** (gzip 62,53 kB). `npm run conferir`: 34 páginas, 0 com erro.

---

## 10. Riscos

| Risco | Como reduzir |
|---|---|
| Mudar de casa quebra passeios, pedidos ou o caderno, que supõem o filhote no Santuário | a 4B só cuida disso, com a tabela da 6.1 testada nos 7 |
| O Santuário parece vazio | as visitas das 17 às 19 h; os 7 adultos continuam lá |
| Sete casas seguidas cansam | brinquedos diferentes, ordem livre, uma fase por vez; os 5 passos iguais evitam explicação repetida |
| Vira lição de escola | o brinquedo vem antes da conta, e a conta é sempre curta e serve para algo na casa |
| A carona no vento confunde | a R10 prova sem texto; no Passeio, as fitas mostram tudo; plano B: 2 ventos em vez de 4 |
| Os blocos viram um segundo jogo dentro do jogo | limite de 8 × 8 × 4 e 3 cores; sem janelas, portas nem peças especiais |
| O salvo versão 4 quebra o mundo dela | a 4A é só isso, com o arquivo real; cópia guardada antes de publicar |
| A Elis chega antes | cada fase publicada sozinha; enquanto isso, há os pedidos de passeio |

---

## 11. Outras ideias que avaliei

| Ideia | Por que não é a recomendação |
|---|---|
| **Versão compacta, 8 etapas:** sem as casas da folha, da água e do cristal (4E, 4F e 4H). Os três crescem numa cena só, e a luneta usa um cristal do Cânion | é a alternativa da Y5. Perde as misturas, as partes do total e o gráfico, e três filhotes ficam sem história |
| Uma terceira folha do mapa, com ilhas novas | mais arte e mais peso, e seria a terceira vez do “achar ilhas” |
| Dentro do Dragão-Névoa, ou o passado dele | ele acabou de ganhar um fim bom |
| Um dragão vilão ou uma tempestade que destrói | contraria a regra de não haver perigo nem perda |
| Jogar com o Rael, a dois | dois controles e duas câmeras: é outro projeto |

---

## 12. Prompts

Referência:

> “Faça a R{n} do `docs/planos/PLANO-J16-EXPANSAO-PARTE4.md`. Leia o plano inteiro e siga o formato da
> `docs/planos/j16-nevoa-r4/`. Mostre as capturas com a câmera do jogo, as medidas e o que mudou no plano, e espere o ok.”

Etapa:

> “Execute a Etapa {id} do `docs/planos/PLANO-J16-EXPANSAO-PARTE4.md`. Leia antes as seções 2 a 7 e o `LEIA-ME.md` da
> referência da fase. O piloto tem de jogar com teclas, sem abrir passo pronto. Mostre os testes, o tamanho dos 4 JS, o
> `?medir` e as capturas ao lado das da referência, e espere o ok.”

---

## Apêndice A — As 24 entradas da aba “As Sete Casas”

| Casa | Entradas |
|---|---|
| Brasa | `casa-do-brasa`, `brasa-jovem`, `gelo-que-derrete` |
| Gelo | `casa-do-gelo`, `gelo-jovem`, `blocos-de-neve` |
| Folha | `casa-da-folha`, `folha-jovem`, `terra-coberta` |
| Água | `casa-da-agua`, `agua-jovem`, `lixo-que-viaja` |
| Nuvem | `casa-da-nuvem`, `nuvem-jovem`, `ventos-de-cada-altura` |
| Cristal | `casa-do-cristal`, `cristal-jovem`, `periscopio` |
| Lua | `casa-da-lua`, `lua-jovem`, `estrelas-que-giram` |
| Fim | `achar-o-sul`, `minha-constelacao`, `sete-luzes` |

Quando a Parte 4 terminar, o caderno passa de 157 para **181** entradas.

## Apêndice B — Fontes dos “De verdade”

Buscadas em 2026-12-21. **Li os resumos da busca, e não cada página inteira:** o texto final de cada entrada abre a fonte
na referência da fase.

| Assunto | O que dá para dizer | Fonte |
|---|---|---|
| Metal e gelo | à mesma temperatura, o metal parece mais frio e derrete o gelo mais depressa, porque conduz melhor o calor | [UC Santa Cruz](https://ucscphysicsdemo.sites.ucsc.edu/?p=4978) · [PASCO](https://cdn.pasco.com/product_document/MELT_Manual_2024-01-03.pdf) |
| Pedra-pomes | porosa, conduz pouco calor | [Baukobox](https://baukobox.de/en/knowledge/979-insulation-pumice) |
| Neve | o ar preso entre os cristais isola | [Igloo effect](https://en.wikipedia.org/wiki/Igloo_effect) |
| Solo coberto | o solo sem planta nem palha perde mais terra na chuva | [Embrapa](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/664474/1/doc1162009simuladorerosaoportatil.pdf) |
| Cores dos latões | azul, papel; vermelho, plástico; verde, vidro; amarelo, metal | [Conama 275/2001](https://comlurb.prefeitura.rio/wp-content/uploads/sites/74/2023/04/RESOLUCAO-No275DE25ABRIL2001.pdf) |
| Balões | o piloto muda de altura para achar o vento do rumo que quer | [Smithsonian](https://howthingsfly.si.edu/ask-an-explainer/how-do-you-steer-flying-hot-air-balloon) |
| Periscópio | dois espelhos inclinados, um de frente para o outro | [Science World](https://www.scienceworld.ca/resource/periscopes/) |
| Achar o sul | prolongar 4 vezes e meia o braço maior do Cruzeiro e descer até o horizonte | [Planetário de Buenos Aires](https://planetario.buenosaires.gob.ar/sites/default/files/2022-05/el%20cielo%20del%20Sur%20%202.pdf) |
| Círculos de estrelas | a foto longa mostra o giro da Terra, com centro no polo celeste | [NASA](https://science.nasa.gov/image-article/apod-2006-september-15-11-hour-star-trails/) |
| Outras constelações | os Guarani veem uma Ema perto do Cruzeiro: cada povo desenha o seu céu | [Germano Afonso, USP](https://edisciplinas.usp.br/pluginfile.php/6731484/mod_resource/content/4/Mitos%20e%20Esta%C3%A7%C3%B5es%20no%20c%C3%A9u%20Tupi-Guarani%20.pdf) |
| Sair do ninho | muitas aves jovens deixam o lugar onde nasceram e procuram o seu | [Águias na Escócia](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3833264/) |

**Resolvido na R9:** a **obsidiana** fica. Bagdassarov e Dingwell (1994) mediram a obsidiana de Little Glass Mountain e a
espuma feita dela: a espuma leva cerca de **10 vezes menos** calor, medida a uns 1.000 °C
([artigo](https://epub.ub.uni-muenchen.de/6040/2/Dingwell_Donald_6040.pdf)). O cobre leva centenas de vezes mais que vidro. O jogo
mostra só a **ordem**; os segundos são inventados, e a tela diz “relógio acelerado”.

**Ainda sem fonte:** as **proporções do lixo na praia** são inventadas para a conta dar certo. O jogo **não** diz que são as do Brasil.

**BNCC** (só para o nosso registro; não aparece no jogo): os textos do 3.º e do 4.º ano foram lidos em 2026-12-21 no
[documento do MEC](http://basenacionalcomum.mec.gov.br/images/BNCC_EI_EF_110518_versaofinal_site.pdf).

## Apêndice C — Em números

| | Hoje | Com a Parte 4 |
|---|---|---|
| Etapas e referências | — | 11 e 3 |
| Entradas do caderno | 157 | 181 |
| Pedidos de passeio | 40 | 47 |
| Versão do jogo salvo | 3 | 4 |
| Dragões no Santuário | 14 | 7, mais 2 visitas por dia |

---

## Próximo passo

1. ~~O Diego dá o ok da Fase 5 do Além da névoa (e da R8), e ela vai para a `main`.~~ Feito em 2026-12-21.
2. ~~O Diego decide Y1 a Y16.~~ Feito em 2026-12-21.
3. O Claude faz a **R9**: feita em 2026-12-21, em [j16-parte4-r9](j16-parte4-r9/LEIA-ME.md), **esperando o ok do Diego**. O que ela mudou já está aqui, e ela já segue o 4.º ano.
4. Começa a **4A**, na branch `j16-expansao-parte4`.

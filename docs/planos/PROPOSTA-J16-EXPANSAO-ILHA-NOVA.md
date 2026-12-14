# Proposta — Expansão das Ilhas dos Dragões: **A Ilha Nova**

> Pedido do Diego (2026-12-07): “Pensar em uma expansão para a Ilha dos Dragões. Novas aventuras,
> talvez com os dragões amigos. A Elis está bem avançada na exploração.”
>
> **Isto é uma proposta, não o plano de execução.** Ela serve para o Diego (e a Elis) escolherem o
> rumo. Depois das decisões da seção 7, o Claude escreve o `PLANO-J16-EXPANSAO.md` no formato da J16
> (etapas, testes, critérios de aceite, prompts) **com a referência de arte renderizada e conferida**,
> como manda a lição do Mercadinho.
>
> Nada foi implementado. As medidas da seção 4 foram tiradas do código da `main` (`92eb8e6`).
>
> **Decisões tomadas em 2026-12-13** (seção 7). A ilha se chama **Ilha Misteriosa** (nome fixo).
> Depois dela vem uma segunda expansão, **Além da névoa** (seção 6).

---

## Resumo para o Diego

**A ideia em uma frase:** uma noite o chão treme, e de manhã **uma ilha nova nasce do mar**, só
pedra preta e fumaça. Os 7 amigos querem chocar os ovos lá, porque a areia é quentinha. A Elis
**voa junto com cada amigo** numa aventura para trazer a vida para a ilha (água, terra, plantas,
recife, bichos). **A cada aventura, um ovo choca e ela dá nome ao filhote.** No fim, ela ensina os
7 filhotes a voar e os leva em bando até os pais.

**Por que esta ideia:**
- **Usa tudo o que ela já conquistou.** Os 7 poderes, os amigos, o caderno, o mapa e as pistas
  servem para alguma coisa nova. Ela volta às ilhas antigas atrás de sementes, corais e bichos.
- **Traz coisas novas para fazer**, não só mais lugares para achar:
  - **voar junto** com um amigo;
  - **cuidar de ovos e filhotes**;
  - **ver a ilha mudar** por causa do que ela fez: pedra → chuva → terra → verde → bichos.
- **O que fisga uma criança de 9 anos:** filhotes, dar nomes e ver o resultado do próprio trabalho.
- **Ciência nova do 4.º ano:** cadeia alimentar e o Sol, decompositores, temperatura em °C e
  previsão da Lua cheia (seção 2.6).
- **Arte barata em boa parte:** o filhote de cada espécie já existe, porque o dragão paramétrico
  já tem a idade 0. Ovo, coqueiro, dente-de-leão, cogumelo, coral, líquen e anel de vento também
  já existem.

**Tamanho:** umas 16 etapas em 3 partes, cada parte com uma validação com a Elis. Na J16, as
Fases A a D saíram em 2 dias com revisão. Aqui, quem manda no calendário são as validações com
ela, e não o código.

**O que eu preciso de você:**
1. ~~Uma cópia do mundo da Elis~~ **Recebida em 2026-12-13** (`ilhas-dos-dragoes-luz-da-noite-2026-12-13.json`):
   - dragão adulto “LUZ DA NOITE”, nível **Desafio**, dia 21 do jogo, uns 4,9 h de jogo;
   - os **7 amigos**, os 7 poderes e o Festival feito;
   - caderno com **96 de 96**, 91 estrelas e 24 segredos.
   - **Com a regra dos 100% (X2), a ilha ainda não aparece para ela:** faltam **9 estrelas**, 1 na
     trilha da Floresta e 8 nas Ilhas do Céu (seção 2.0).
2. ~~As decisões X1 a X12~~ **Tomadas em 2026-12-13** (seção 7). A X2 mudou no mesmo dia: a ilha
   só aparece com 100% do jogo de hoje.
3. Se der, **ler a seção 1 com a Elis**. A pergunta 1 (o nome) já está respondida. As perguntas
   2 e 3 continuam abertas e podem ser respondidas até o plano de execução.

---

## 1. Para ler com a Elis

> Uma noite, o chão do Ninho tremeu. De manhã, a Coruja chama: “O mar a sudoeste está fervendo!”
> Lá, no meio das bolhas e da fumaça, **nasce uma ilha nova**. Ela é só pedra preta, areia preta
> e vapor. Ainda não tem nada vivo.
>
> Os 7 dragões amigos chegam voando, cada um com **um ovo**: “A areia aqui é quentinha, é o lugar
> perfeito para os nossos filhotes!” Só que os filhotes vão precisar de água para beber, de
> plantas, de bichos, de um cantinho fresco…
>
> Então você e cada amigo, **voando juntos**, vão buscar a vida para a ilha: chamar a primeira
> chuva, trazer sementes, plantar corais, convidar os bichos. **A cada aventura, um ovo choca, e
> você dá o nome ao filhote.** No fim, você ensina os 7 filhotes a voar e leva todos eles, em
> bando, para visitar os pais.

**Três perguntas para ela** (as respostas entram nas decisões):
1. ~~Você quer dar nome à ilha nova? Que nome?~~ **Respondida: “Ilha Misteriosa”, nome fixo (X3).**
2. Qual dragão amigo você quer que tenha o primeiro filhote? (muda a ordem que a Coruja sugere)
3. O que você gostaria que tivesse na ilha nova? (o executor anota e o Diego escolhe)

---

## 2. A expansão

### 2.0 Quando a ilha aparece: só com 100% (X2)

A Ilha Misteriosa é o **prêmio por terminar o jogo de hoje**. Até lá, nada dela aparece: nenhuma
bolha em C7, nenhuma fala da Coruja, nenhuma aba no caderno e nenhuma página de ovos. O C7 continua
mar fundo, como hoje.

**O que conta como 100%.** Tem que valer tudo junto, no mesmo jogo salvo:

| O quê | Total | Campo do jogo salvo | A Elis em 2026-12-13 |
|---|---|---|---|
| Estrelas | **100 de 100** | `estrelas` | **91 — faltam 9** |
| Caderno (com os 18 bichos, as 16 plantas e os 24 segredos) | 96 de 96 | `caderno` | 96 ✓ |
| Segredos ativados | 24 de 24 | `segredos` | 24 ✓ |
| Amigos | 7 de 7 (etapa `amigo`) | `amigos` | 7 ✓ |
| Poderes | 7 de 7 | `poderes` | 7 ✓ |
| Mirantes | 6 de 6 | `mirantes` | 6 ✓ |
| Relógio de sol | feito | `relogioFeito` | ✓ |
| Festival | feito | `festival` | ✓ |
| Dragão | adulto | `dragao.idade` | ✓ |

Os enfeites do Armário e as 3 estrelas do passaporte vêm sozinhos com as estrelas e o Festival, e
por isso não entram como condição.

**O que fica de fora, de propósito:**
- **O Calendário da Lua com as 4 fases.** A Elis anotou 3 fases, porque o calendário dela pedia 3
  (`amigos.lua.dados.total = 3`). Depois que o dragão-lua vira amigo, o jogo não deixa mais anotar
  fases (`amigos.js`, só na subetapa `calendario`). Se a regra exigisse 4 fases, a ilha ficaria
  trancada para sempre.
- **A névoa do mapa inteiro.** Quase todo o mapa é mar aberto. Varrer cada quadrado seria trabalho
  sem descoberta, e as ilhas já são cobertas pelos 6 mirantes.

**Como funciona no código:**
- Uma função pura, `jogoCompleto(estado)`, num arquivo novo com teste. Os totais vêm dos dados
  (`ESTRELAS_DO_MUNDO`, `ENTRADAS` das abas de hoje, `SEGREDOS_DADOS`, os mirantes de `mundo.js`) e
  não de números escritos à mão. As entradas novas (aba “Ilha Misteriosa” e, depois, Além da névoa)
  **não contam**, senão a própria expansão fecharia a porta.
- **A ilha abre no primeiro amanhecer depois que `jogoCompleto` vira verdade.** Se ela termina de
  dia, o chão treme naquela noite. Quando abre, o jogo salvo guarda isso, e a ilha **nunca mais
  fecha**, nem se uma regra futura mudar a conta.
- **Teste com a cópia real** (`ilhas-dos-dragoes-luz-da-noite-2026-12-13.json`): dá `false` como
  está e `true` quando se somam as 9 estrelas que faltam.

**Como ela sabe o que falta, sem estragar a surpresa:**
- O HUD já mostra “91 de 100”.
- **Feito em 2026-12-13, já no jogo de hoje (branch `j16-visual`):** quando não sobra nenhum ✨, a
  pista nova `estrelas` (`pistas.js`, antes de `explorar`) diz quantas faltam e onde mora a maior
  parte delas. Antes, nesse caso, a pista de explorar mandava para o Ninho, onde não havia mais
  nada. Com o mundo dela, no Desafio, a Coruja diz: **“Ainda faltam 9 estrelas! 8 delas estão nas
  Ilhas do Céu.”** No Aventura, ela também diz o rumo e marca o quadrado. No Passeio, a fita leva
  até lá. A Coruja não fala da ilha nova, e a surpresa fica guardada. Teste:
  `tests/ilhas-dos-dragoes-pista-estrelas.test.js`.

**As 9 estrelas que faltam para a Elis** (índices de `ESTRELAS_DO_MUNDO`):
- **Floresta, trilha:** 13, em (−435, 188).
- **Ilhas do Céu, trilha:** 82, 83 e 84, a coluna da corrente de ar em (−55, −70), a 45, 80 e
  115 m; 85 e 86, logo acima, a 134 e 148 m.
- **Ilhas do Céu, altas:** 96, 97 e 99, entre 136 e 176 m.

**Risco novo: uma estrela impossível de pegar trancaria a ilha para sempre.** **Feito em
2026-12-13:** `tests/ilhas-dos-dragoes-estrelas-alcancaveis.test.js` põe um piloto robô para voar
até cada uma das 100 estrelas. Ele usa a física de verdade do jogo (`passoDoVoo` com terreno, Ilhas
do Céu, árvores e pedras, corrente de ar e teto), a mesma conta de coleta e só as teclas que ela
tem. Ele sai de ar livre a 40 m de cada estrela; nas submersas, sai nadando e mergulha; nas da
corrente, sai parado dentro dela. **As 100 passam, as 9 dela também.** O mesmo teste confere que o
piloto **não** pega estrelas falsas impossíveis (acima do teto, enterrada no vulcão, abaixo do
fundo do mar), e por isso um “passou” quer dizer alguma coisa. Se alguém mexer no mundo e prender
uma estrela, o teste quebra. Continua valendo, como conferência final, pegar as 9 no jogo de
verdade numa cópia do mundo dela antes da Parte 1 ir para a `main`.

### 2.1 A história em 9 momentos

| # | Momento | Amigo junto | O que a ilha ganha | O ovo que choca |
|---|---|---|---|---|
| 0 | **Prólogo: O mar que ferve** | — (a Coruja) | a ilha nasce; ela dá o nome | — |
| 1 | **O berçário quentinho** | dragão-brasa | o berçário na areia morna, com os 7 ovos | brasa |
| 2 | **A primeira chuva** | dragão-nuvem | chuva, lago na cratera e um riacho | nuvem |
| 3 | **Terra e sementes** | dragão-folha | terra fofa e as primeiras plantas | folha |
| 4 | **O recife novo** | dragão-d’água | corais, peixes e uma piscina natural | água |
| 5 | **O canto que chama** | dragão-cristal | os bichos, numa cadeia alimentar | cristal |
| 6 | **A casinha de gelo** | dragão-gelo | um cantinho gelado no lado da sombra | gelo |
| 7 | **A noite das tartarugas** | dragão-lua | tartarugas na praia, numa noite de Lua cheia | lua |
| 8 | **Escola de voo e o grande voo** | os 7 filhotes | os filhotes voam; Festa dos Filhotes no Ninho | — |

A ordem dos capítulos 1 a 7 é **livre**, como na J16: a Coruja sugere uma, mas vale qualquer
capítulo, porque com 100% os 7 amigos já são amigos. Duas exceções:
- o 1 vem primeiro, porque é nele que os ovos chegam;
- o 6 pede palha, que só existe depois do 3.

### 2.2 O que é novo para jogar

1. **Voar junto.** No Santuário, E num amigo abre um balão com dois botões: **Brincar** (o que já
   existe) e **Voar comigo**.
   - O amigo voa ao lado dela, um pouco atrás, e pousa quando ela pousa.
   - Na água, o dragão-d’água mergulha com ela. Os outros pairam por cima.
   - Ele **comenta o passeio**, uma fala por vez, sem atropelar: “Ufa, que calor aqui no vulcão!”
     (gelo); “Tem um tucano a leste, olha!” (folha). Isso dá personalidade a cada um e vira uma
     dica a mais.
   - É **um amigo por vez**. Ele volta ao poleiro quando ela diz “Até logo” (E perto do Santuário,
     ou na pausa).
   - Fora dos capítulos, dá para voar com qualquer amigo, só pela companhia.
2. **Poderes em dupla.** Nos capítulos, o poder dela e o do amigo juntos fazem uma coisa que
   nenhum faz sozinho. Exemplo: a Rajada dela mais o vento do dragão-nuvem empurram uma nuvem
   inteira.
3. **Ovos e filhotes.**
   - Os 7 ovos ficam no berçário. Cada um tem uma plaquinha com o que precisa (seção 2.4).
   - Nenhum ovo quebra, esfria demais ou “morre”: **eles só esperam**.
   - Quando um choca, ela dá nome ao filhote, num painel igual ao do nome do dragão dela.
   - O filhote mora na ilha, perto do lugar dele.
   - **Sem barra de fome nem de tristeza.** Filhote nunca sofre por ela ter ficado dias sem jogar.
4. **A ilha que muda.** Cada capítulo deixa a ilha visivelmente diferente, e para sempre. Quem
   chega de longe vê a mudança.
5. **Termômetro e profundímetro.** Em dois capítulos aparece no HUD um termômetro em °C (1 e 6), e
   num deles um medidor de profundidade em metros (4). São números de verdade, que ela compara.
6. **Bichos que seguem a Elis.** Com o Canto, ela chama bichos de outras ilhas:
   - os gafanhotos vêm numa nuvenzinha;
   - o gavião vem voando em círculos;
   - o calango **pega carona** nas costas do dragão-cristal.
7. **Uma aba nova no caderno: “Ilha Misteriosa”.** As 96 entradas de hoje não mudam. Se ela já completou
   uma aba, ela continua completa (seção 2.7).

### 2.3 Os capítulos, um por um

As contas por nível (Passeio, Aventura e Desafio) estão na tabela 2.5. Nenhum capítulo tem tempo
nem falha, e errar só traz uma explicação gentil, como em toda a J16.

**0. Prólogo — O mar que ferve** (uns 10 min)
1. Começa no primeiro amanhecer depois de ela completar 100% do jogo de hoje (seção 2.0). A pista
   da Coruja é: “Senti o chão
   tremer esta noite. O mar a sudoeste do Ninho está borbulhando! Quadrado C7.”
2. Em C7 há bolhas, uma coluna de vapor, pedras-pomes boiando e água morninha. Entrada
   **“Erupção no mar”**.
3. A Coruja diz: “Uma ilha pode nascer assim. Durma até amanhã e venha ver.” Na manhã seguinte,
   há uma ilha de pedra preta fumegando. Na primeira chegada, uma câmera curta dá a volta nela.
4. Ela pousa na **areia preta** (entrada nova), e a Coruja diz o nome: **Ilha Misteriosa**, uma
   ilha que ninguém conhece. O nome é fixo e não tem painel (X3).
5. Os 7 amigos chegam voando para ver: “Uma ilha nova e quentinha!” O dragão-brasa fecha: “É o
   lugar perfeito para os nossos ovos!” Isso abre o capítulo 1.

**1. O berçário quentinho** (dragão-brasa; termômetro)
- Os ovos precisam de areia **nem quente nem fria, uns 33 °C**. Perto das fumarolas, a areia passa
  de 60 °C. Na beira d’água, fica com 22 °C.
- Com o termômetro no HUD, ela pousa em vários pontos, lê, compara e acha a faixa certa entre os
  dois. Lá, E cava o berçário.
- **Momento grande:** os 7 amigos chegam em fila, cada um com o seu ovo nas patas, e põem os ovos
  no berçário.
- O ovo do brasa choca na hora (“o meu é o mais apressado!”), e vem o primeiro nome de filhote.
- **De verdade:** o maleo, uma ave da Indonésia, enterra os ovos na areia esquentada pelo sol ou
  pelo calor de vulcões e vai embora. Os filhotes nascem sozinhos.

**2. A primeira chuva** (dragão-nuvem; poder em dupla)
- “Os filhotes vão ter sede, e a água do mar é salgada.”
- O dragão-nuvem mostra que as nuvens nascem da água do mar esquentada pelo sol. Juntos, ela com a
  Rajada e ele com o vento dele, os dois **empurram nuvens** de cima do mar até o cone da ilha.
- Quando as nuvens se juntam lá em cima, as gotinhas ficam pesadas e **chove**. A cratera vira um
  **lago** e desce um riacho.
- Uma página do caderno mostra o **ciclo da água**, com as 4 setas acendendo na ordem em que ela
  viu: evaporação, nuvem, chuva e o rio que volta ao mar.
- O ovo do nuvem, na beira da cratera, choca na chuva.

**3. Terra e sementes** (dragão-folha; carregar, como os blocos de gelo)
- **Parte A, a terra.** Sem terra, nada brota. Ela leva **folhas secas e cogumelos** da Floresta
  para a ilha. Na manhã seguinte, a pedra ali virou terra escura.
  - **De verdade:** os fungos e as bactérias decompõem folhas e bichos mortos e devolvem tudo à
    terra.
- **Parte B, as sementes viajantes.** As sementes chegam por 3 caminhos:
  - **pelo vento:** dente-de-leão do Ninho, soprado com a Rajada;
  - **pela água:** ela solta um coco da Lagoa no mar e acompanha o coco boiando até a ilha;
  - **por um bicho:** o tucano segue a fruta que ela carrega, come, e… “a semente saiu no cocô!”.
- Depois ela escolhe **onde plantar** algumas mudas (de 3 a 8, pelo nível), na terra nova.
- Na manhã seguinte, a ilha está verde. O ovo da folha choca entre as folhas.

**4. O recife novo** (dragão-d’água; Mergulho; profundímetro)
- O dragão-d’água tem um **berçário de corais** na Lagoa. Ela leva as mudinhas mergulhando e
  prende cada uma numa pedra em volta da ilha nova.
- Os corais **precisam de luz**: no fundo escuro eles não crescem. O profundímetro mostra os
  metros, e o lugar certo fica entre 2 e 6 m.
- No dia seguinte chegam peixes, e uma **piscina natural** se forma nas pedras. O ovo da água choca
  nela.
- **De verdade:** os corais têm algas minúsculas vivendo dentro deles, que precisam de sol. No
  Brasil, projetos como o Coral Vivo cultivam pedacinhos de coral e replantam no mar.

**5. O canto que chama** (dragão-cristal; cadeia alimentar)
- A ilha está verde, mas quieta. A página **“Quem come quem”** mostra uma fila:
  ☀️ → 🌾 → ? → ? → ?.
- A Coruja pergunta primeiro de onde o capim tira energia, com 3 respostas. A certa é o **Sol**.
- Ela descobre quem come capim (o **gafanhoto**, entrada nova, que mora no campo do Ninho), quem
  come gafanhoto (o **calango**, do Cânion) e quem come calango (o **gavião**, do Monte Brasa).
  Com o Canto, chama cada um.
- Se ela trouxer um bicho antes da comida dele, ele dá uma volta e vai embora sozinho, sem perder
  nada. O cristal explica: “O gavião não achou o que comer. O que ele come?”
- Com a cadeia completa, a ilha **“canta”**: todos os sons juntos. O ovo do cristal, no **tubo de
  lava** (uma gruta nova), choca.

**6. A casinha de gelo** (dragão-gelo; termômetro de novo)
- O ovo do gelo, numa ilha de vulcão, não choca: “Ele precisa de frio!” Nada de ruim acontece com
  ele, só não choca.
- Com o termômetro, ela compara lugares e horários: no sol, na sombra do lado sul, na gruta, de dia
  e de noite. Assim acha o lugar mais frio, a encosta sul. Isso repete o “aqui o sol do meio-dia
  fica ao norte” da J16.
- Ela leva blocos de gelo dos Picos, como na atividade do dragão-gelo, e cobre tudo com **palha**,
  o capim seco que nasceu no capítulo 3. O termômetro cai para uns 4 °C e o ovo choca.
- **De verdade:** antes da geladeira, o gelo do inverno era guardado em casas de gelo, coberto de
  palha ou serragem, e durava até o verão.

**7. A noite das tartarugas** (dragão-lua; Calendário da Lua)
- **Parte A:** uma tartaruga-marinha da Lagoa segue a Elis, nadando, até a praia de areia preta, e
  põe os ovos lá.
- **Parte B:** “O meu ovo só choca em noite de Lua cheia. Em que dia vai ser?” Ela olha o
  Calendário da Lua, em que cada fase dura 2 dias de jogo, e responde. Depois dorme até essa
  noite. Isso é prever um ciclo, a mesma habilidade EF04CI11 da J16.
- **Parte C:** na noite da Lua cheia, as tartaruguinhas nascem e procuram o mar pelo brilho. Com a
  Luz da lua, ela voa **por cima do mar** para mostrar o caminho. O ovo da lua choca sob a Lua
  cheia.
- **De verdade:** os filhotes de tartaruga vão para o mar guiados pelo horizonte mais claro, e as
  luzes das casas os confundem. No Brasil, o Projeto TAMAR protege os ninhos.

**8. Escola de voo e o grande voo** (os 7 filhotes)
1. Os filhotes querem voar. Ela ensina **pelo exemplo**: faz uma manobra (decolar, subir, fazer
   uma curva, pousar) e eles copiam em fila. São 3 lições, passando por anéis de vento em volta da
   ilha.
2. **O grande voo:** ela leva os 7 filhotes **em formação de V** até o Santuário do Ninho, onde
   os pais esperam.
3. **Festa dos Filhotes:** uns 40 s, no estilo do Festival, com as primeiras faíscas de cada
   filhote na cor da espécie. No fim, um cartão “Ilha Misteriosa” com os dias, os filhotes e as
   descobertas.
4. Depois, a vida segue: os filhotes moram na ilha, e ela pode levar até 2 deles para passear.

### 2.4 Os 7 ovos (a página “Os ovos” do caderno)

É a lista de tarefas que ela entende sozinha: cada ovo diz do que precisa, e o sinal acende quando
está pronto.

| Ovo | Precisa de | Sinal | Capítulo |
|---|---|---|---|
| brasa | areia quentinha (uns 33 °C) | 🔥 | 1 |
| nuvem | chuva | 🌧️ | 2 |
| folha | folhas em volta | 🌿 | 3 |
| d’água | uma piscina natural com vida | 🐠 | 4 |
| cristal | a ilha cantando (a cadeia completa) | 🎵 | 5 |
| gelo | frio (uns 4 °C) | ❄️ | 6 |
| lua | uma noite de Lua cheia | 🌕 | 7 |

### 2.5 Os níveis (os mesmos 3 da J16)

| Capítulo | Passeio | Aventura (padrão) | Desafio |
|---|---|---|---|
| 1 Berçário | termômetro com cor e número; faixa larga (28–38 °C) | número; faixa de 30–36 °C | número; faixa de 32–34 °C, e de noite a areia esfria e muda o lugar certo |
| 2 Chuva | 2 nuvens, perto | 3 nuvens | 4 nuvens, uma delas dita só pelo rumo |
| 3 Sementes | terra em 2 pontos; 2 caminhos de semente; 3 mudas | 3 pontos; 3 caminhos; 5 mudas | 3 pontos; 3 caminhos; 8 mudas, com uma dica de onde cada uma gosta de ficar |
| 4 Recife | 3 mudas de coral; profundidade com cor | 5 mudas | 5 mudas, mais “nem raso demais, onde a onda quebra” |
| 5 Cadeia | 3 elos, com figuras para escolher | 4 elos | 4 elos e mais uma cadeia ao lado (flor → beija-flor) |
| 6 Casinha | 2 lugares para comparar | 4 lugares, de dia e de noite | 4 lugares, de dia e de noite, e ela escreve qual foi o mais frio |
| 7 Tartarugas | o calendário já marca a Lua cheia | ela conta os dias | ela conta os dias a partir de uma fase que não é a de hoje |

### 2.6 O que se aprende (BNCC do 4.º ano)

| Habilidade | Onde |
|---|---|
| **EF04CI04**: cadeias alimentares simples e o Sol como fonte de energia | cap. 5 (“Quem come quem”, com o ☀️ no começo) |
| **EF04CI05**: ciclo da matéria e fluxo de energia num ecossistema | caps. 3 e 5 (folhas viram terra, terra vira planta, planta vira comida) |
| **EF04CI06**: fungos e bactérias na decomposição | cap. 3, parte A |
| **EF04MA23**: temperatura e grau Celsius, comparando horários e lugares | caps. 1 e 6 |
| **EF04CI02 / EF04CI03**: aquecimento e resfriamento; o que volta e o que não volta | lava que vira pedra e não volta (prólogo); água que evapora e chove (cap. 2); gelo que derrete e congela (cap. 6) |
| **EF04CI11**: ciclos da Lua e calendários | cap. 7 (prever a Lua cheia) |
| **EF04CI09**: Sol e sombra | cap. 6 (o lado sul é o da sombra) |
| **EF04GE09 / EF04MA16**: rumos e quadrados | as pistas continuam; o C7 é o quadrado da ilha |
| Medidas de comprimento | cap. 4 (profundidade em metros) |

### 2.7 O caderno: aba nova “Ilha Misteriosa”

Tudo o que é novo fica numa **aba nova**, para não “descompletar” as abas que ela já fechou. Os
totais de hoje (96) ficam como estão, e a aba nova tem a sua própria conta. A lista abaixo é
**provisória**: o plano de execução fecha os textos e o “De verdade” de cada uma.

| Grupo | Entradas (cerca de 24) |
|---|---|
| A ilha | Ilha Misteriosa, erupção no mar, areia preta, berçário, lago da cratera, riacho, tubo de lava, piscina natural, recife novo, casinha de gelo |
| Os filhotes | 7 entradas, uma por filhote, com o nome que ela der e o dia em que chocou |
| Vida nova | gafanhoto, minhoca, coco viajante, muda de coral, ninho de tartaruga, tartaruguinha |
| Páginas especiais | “Os ovos” (2.4), “Quem come quem” (cap. 5), “O ciclo da água” (cap. 2) |

### 2.8 Depois do fim (Parte 3, opcional)

- **Pedidos dos filhotes.** A cada manhã do jogo, um filhote pede uma coisa do caderno: “Quero ver
  um pinguim!”. Ela leva o filhote até lá, e ele usa as pistas por quadrado e rumo.
  - É conteúdo **quase sem fim**, sem arte nova: sai das 96 entradas que já existem.
  - Faz a Elis voltar a todas as ilhas com um motivo.
- **Modo foto** (já estava nas “Ideias para depois” da J16): uma tecla esconde o HUD e salva um PNG.
  Com filhotes, é o que ela vai querer: foto da turma.

### 2.9 Regras que continuam valendo

Continua valendo o que a J16 já garante:
- sem game over e sem relógio contra ela;
- nunca “errado!” em vermelho, e um aviso por vez;
- tudo salvo sozinho;
- textos com 18 px ou mais e alvos com 44 px ou mais;
- só texto, sem voz (D14);
- o lembrete aos 30 min (D7).

E tem duas regras novas:
- **Nada que ela já tem muda de lugar ou some.** As estrelas, os ids do caderno, os segredos, o
  Santuário e o dragão dela ficam como estão.
- **Nada de cuidado obrigatório.** Filhote e ovo nunca pioram com o tempo.

---

## 3. Onde fica a ilha (medido no código)

Conferi 5 lugares vazios com `mundo.js`, `estrelas.js`, `segredos.js` e `bichos.js`. Em todos, hoje
há mar fundo (−12,6 m) e nenhuma estrela, segredo, bicho ou lugar a menos de 40 m da borda.

| Centro (x, z) | Raio | Quadrado | Borda até o centro do mundo | Folga até a ilha mais perto |
|---|---|---|---|---|
| **(−330, 470)** | **120** | **C7** | **694 m** (o vento devolve a 720) | Floresta 92 m · Ninho 112 m |
| (230, 540) | 120 | F7 | 707 m | Ninho 85 m · Lagoa 89 m |
| (−380, 440) | 110 | C7 | 691 m | Floresta 67 m · Ninho 150 m |
| (260, 520) | 110 | F7 | 691 m | Lagoa 66 m · Ninho 100 m |
| (0, 600) | 110 | E8 | 710 m | Ninho 75 m |

**Recomendo (−330, 470), no C7:**
- fica **a sudoeste do Ninho** e **ao sul da Floresta**, perto das duas ilhas de onde saem a terra,
  as sementes e os gafanhotos;
- de lá, ela vê o Ninho e a Floresta;
- é a maior que cabe sem encostar no vento do limite.

O F7 é a alternativa, mais perto da Lagoa (corais e tartarugas).

---

## 4. Viabilidade técnica

| Assunto | Como está hoje | O que a expansão pede |
|---|---|---|
| **Jogo salvo** | versão 1 em `salvar.js`, que ignora ids desconhecidos | **versão 2**, com migração e teste: `ilhaNova` (etapa, capítulos, mudas plantadas até 40, ovos e filhotes) e `companhia`. O teste abre a cópia do mundo da Elis. |
| **O relevo** | `alturaDoTerreno` é fixo, e `mundo.js` é igual ao da referência (teste) | a ilha só existe depois do prólogo, então o relevo passa a depender de uma etapa. **Atenção ao cache:** na P18, um cache envenenado pôs balões no asfalto. Os pedaços de terreno, os obstáculos, o espalhamento e o mapa precisam ser refeitos quando a ilha nasce. |
| **A ilha que muda** | o espalhamento é fixo por ilha | as plantas da ilha nova vêm de um estado (etapa e mudas dela), sempre deterministicamente. As cores do chão mudam por etapa, e os pedaços dela são refeitos poucas vezes, só quando um capítulo termina. |
| **Voar junto** | os amigos voam em roteiros (folha, Festival) | `companhia.js`, puro e com teste: segue um lugar ao lado dela, nunca entra no chão e alcança quando fica longe. Sem colisão com árvores, para nunca prender. |
| **Filhotes** | `criarDragao({ especie, idade: 0 })` já faz o filhote de cada espécie | 7 filhotes custam caro em chamadas. Filhote longe ou parado vira **uma malha só**, como os amigos sentados no Santuário hoje. No grande voo, são formas simplificadas. |
| **Chamadas de desenho** | 217 na vista do jogo (o limite é 220); 316 no Santuário com 6 amigos | perto da ilha nova: dragão dela, companhia, ilha e até 7 filhotes. **Precisa de limite novo, medido no i3** (X8). |
| **JS do jogo** | 125,0 kB gzip; o plano visual sobe o limite para 140 e deve parar perto de 133 | a expansão deve somar uns 20 a 25 kB (a lógica dos 7 amigos tem 1.700 linhas). Limite novo de **165 kB** (X8). |
| **Pistas da Coruja** | a pista é o 1.º objetivo não cumprido | com a expansão ativa, a pista do capítulo tem prioridade. Quando nenhum capítulo está disponível, a Coruja aponta o amigo que falta. |
| **Arte nova** | — | ilha em 5 etapas visuais, berçário, fumarolas, tubo de lava, piscina natural, casinha de gelo, gafanhoto, tartaruguinha, termômetro, profundímetro e as páginas novas do caderno. **Referência primeiro, feita e conferida pelo Claude** (como D12 da J16). As telas são em DOM/CSS, nada de canvas desenhado à mão. |

**Ordem com o plano visual.** Os filhotes e a companhia usam o dragão. Se a expansão vier antes da
pele nova (Etapas B1 e B2 do `PLANO-J16-VISUAL.md`), os filhotes nascem com a cara velha e
precisam ser refeitos. **Recomendo terminar o plano visual primeiro** (A4, B1, B2 e C1). Enquanto
isso, a referência da expansão pode ser feita em `docs/`, sem conflito (X7).

---

## 5. Etapas previstas (esboço; o plano de execução detalha)

| Parte | Etapas | Termina em |
|---|---|---|
| 0 | Branch, jogo salvo v2 com migração, linha de base de desempenho e `jogoCompleto` (a regra dos 100%); o teste das 100 estrelas e a pista das estrelas já existem | — |
| **1 — A ilha nasce** | R1: referência da ilha, dos ovos, dos filhotes e do HUD (Claude) · prólogo e nome da ilha · voar junto · ovos, berçário e capítulo 1 · capítulo 2 · capítulo 3 | **Validação X-1** com a Elis; vai para a `main` com o ok |
| **2 — A vida chega** | R2: referência do recife, das tartarugas, do gafanhoto, do tubo de lava e da casinha (Claude) · capítulos 4, 5, 6 e 7 | **Validação X-2** |
| **3 — Os filhotes voam** | escola de voo, grande voo e Festa dos Filhotes · (opcional) pedidos dos filhotes e modo foto · desempenho no i3, robô estendido e `MELHORIAS.md` | **Validação X-3** |

---

## 6. Outras ideias que avaliei

| Ideia | Por que não é a recomendação |
|---|---|
| **Além da névoa:** o mapa cresce (A–L) com 3 ilhas novas e distantes (dinossauros, flores, caverna no fundo do mar) | é mais do mesmo (achar coisas), com muita arte nova (3 biomas). Muda a grade do mapa, a névoa e o formato salvo, e quase não usa os amigos. **Decidido (X1): é a segunda expansão, depois da Ilha Misteriosa.** Ela ganha uma proposta própria. |
| **Um segundo ovo só dela:** criar outro dragão do zero | repete o começo do jogo e divide o carinho dela pelo dragão que já tem. Os filhotes dos amigos dão o mesmo encanto sem isso. |
| **Desafios dos amigos:** corridas de anéis, esconde-esconde repetível, minijogos | é barato, mas raso; e “corrida” puxa para o relógio, que a regra 1.1 da J16 proíbe. Algumas brincadeiras podem entrar no Santuário depois. |
| **Mais segredos e estrelas nas ilhas de hoje** | fácil de fazer, mas ela já está avançada, e mais do mesmo não muda a experiência. Além disso, mudar as estrelas é proibido (teste de ouro). |

---

## 7. Decisões para o Diego

### 7.1 Decididas em 2026-12-13

| # | Decisão |
|---|---|
| X1 | **As duas expansões.** Primeiro a Ilha Misteriosa (esta proposta). Depois, **Além da névoa** (seção 6), que ganha uma proposta própria. |
| X2 | **A ilha só aparece com 100% do jogo de hoje:** as 100 estrelas, o caderno com 96 de 96 (bichos e segredos inclusos), os 24 segredos ativados, os 7 amigos, os 7 poderes, os 6 mirantes, o relógio de sol, o Festival e o dragão adulto. Ficam fora o Calendário da Lua completo e a névoa do mapa (seção 2.0). A ilha abre no primeiro amanhecer depois disso e não fecha mais. *(Mudou em 2026-12-13. Antes valia “no primeiro amanhecer depois da atualização”, e a regra geral era dragão jovem e 3 amigos. A Elis tem 91 estrelas, então ainda faltam 9.)* |
| X3 | **Nome fixo: “Ilha Misteriosa”**, sem painel de nome. A Coruja diz o nome no prólogo, e o nome também vale para a aba do caderno, a entrada da ilha e o cartão final. |
| X4 | **7 filhotes**, um por amigo, um por capítulo. |
| X5 | **A Elis dá o nome a cada filhote**, num painel igual ao do nome do dragão, com 3 sugestões por espécie. Se ficar vazio, vale a 1.ª sugestão. |
| X6 | **A versão completa:** as 3 partes, com as validações X-1, X-2 e X-3. |
| X7 | **Começa depois do plano visual** (A4, B1, B2 e C1; a `j16-visual` está na A3). A referência de arte da expansão pode ser feita em `docs/` desde já. |
| X8 | **JS do jogo até 165 kB gzip e até 260 chamadas de desenho perto da ilha.** Os números só ficam fixos depois de medir no i3. Em 2026-12-14, depois da Etapa 1C, o Diego subiu o teto do JS para **180 kB**. |
| X9 | **Capim → gafanhoto → calango → gavião**, e o calango pega carona no dragão-cristal. |
| X10 | **°C e metros de verdade.** Só o Passeio mostra a cor junto. A Elis joga no **Desafio**, então para ela aparecem só os números. |
| X11 | **Pedidos dos filhotes e modo foto entram na Parte 3**, depois da validação X-2. |
| X12 | **Cada parte vai para a `main` depois da validação**, como na D11 da J16. |
| Lugar | **C7, centro em (−330, 470) e raio de 120 m** (seção 3). |

**Para o plano de execução:**
- **Testar no Desafio.** É o nível em que a Elis joga, e a coluna Desafio da tabela 2.5 é a que ela
  vai ver.
- **Abrir a cópia real do mundo dela.** O teste de migração da versão 2 do jogo salvo usa a cópia
  de 2026-12-13.
- **Pensar desde já no Além da névoa.** Quando o mapa crescer (A–L), os quadrados de hoje precisam
  manter o nome. O jogo salvo guarda o `quadrado` de cada entrada do caderno, e a Ilha Misteriosa
  fica no C7.

### 7.2 As opções, como foram propostas

| # | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| X1 | Qual expansão? | **A Ilha Nova** (esta proposta) | Além da névoa (seção 6), ou uma mistura |
| X2 | Quando a expansão começa no jogo dela? | **No primeiro amanhecer em que o dragão já for jovem e tiver 3 amigos**, incluindo o dragão-brasa. Cada capítulo espera o seu amigo, e a Coruja aponta quem falta. Decido com a cópia do mundo dela | só depois do Festival *(substituída pela regra dos 100%, ver 7.1)* |
| X3 | Ela dá nome à ilha? | **Sim.** Vazio vira “Ilha Nova”; sugestões: Ilha Nova, Ilha Fumacinha e Ilha Brasinha | nome fixo “Ilha Nova” |
| X4 | Filhotes | **7, um por amigo**, um por capítulo | só 1 ovo especial; ou nenhum filhote (só a ilha) |
| X5 | Nomes dos filhotes | **Ela escolhe**, com 3 sugestões por espécie | nomes fixos (menos texto para ela) |
| X6 | Tamanho | **As 3 partes**, com validação entre elas | compacta: prólogo + capítulos 1, 2, 3 e 7, e os outros 3 ovos chocam todos juntos no fim |
| X7 | Quando começar | **Depois do plano visual** (A4, B1, B2, C1). A referência da expansão pode começar já | em paralelo (os filhotes podem ter de ser refeitos) |
| X8 | Orçamento | **JS até 165 kB gzip; chamadas até 260 perto da ilha nova**, depois de medir no i3 (os números da Etapa 0 do plano visual ainda faltam) | separar a expansão num pedaço de JS carregado só quando ela começa (mais complexo) |
| X9 | A cadeia alimentar com gafanhoto → calango → gavião, e o calango de carona no dragão-cristal | **Sim** | outra cadeia (por exemplo, flor → borboleta → passarinho) |
| X10 | Termômetro e profundímetro com números de verdade (°C e m) | **Sim, com cor junto no Passeio** | só cores (frio, morno, quente) |
| X11 | Pedidos dos filhotes e modo foto (2.8) | **Na Parte 3**, depois da validação X-2 | ficam para depois |
| X12 | Publicação | **Cada parte vai para a `main` depois da validação**, como D11 da J16 | só no fim |

---

## 8. Riscos

| Risco | Como reduzir |
|---|---|
| O jogo salvo da Elis quebra | versão 2 com migração e teste que abre a cópia **real** dela; nada antigo muda de lugar |
| Pesa no i3 perto da ilha nova | filhotes numa malha só quando longe; medir no i3 antes de fixar o limite (X8) |
| Cache velho depois que a ilha nasce (como os balões no asfalto da P18) | teste que faz a ilha nascer **sem recarregar a página** e confere o terreno, os obstáculos, o espalhamento e o mapa |
| Falas atropeladas (o padrão que se repetiu na P18 e na P19) | a companhia fala pela mesma fila de avisos do jogo, e o piloto CDP confere que nenhuma fala some antes do tempo de leitura |
| Uma estrela impossível de pegar tranca a ilha para sempre (regra dos 100%) | **feito:** piloto robô pega as 100 com a física do jogo (`ilhas-dos-dragoes-estrelas-alcancaveis.test.js`); falta só pegar as 9 dela no jogo de verdade antes da Parte 1 ir para a `main` (seção 2.0) |
| Ela não acha as últimas estrelas e desanima | **feito:** pista `estrelas` da Coruja, “Ainda faltam 9 estrelas! 8 delas estão nas Ilhas do Céu.”, sem contar da ilha nova (seção 2.0) |
| Ela estranha ter de “esperar” o ovo | o sinal da página “Os ovos” diz sempre o que falta, e a Coruja aponta o capítulo |
| Fatos errados no “De verdade” | lista de fontes na seção 9, conferida antes de entrar no plano |
| O executor redesenha a ilha | referência renderizada primeiro (Claude) e portão de captura em toda etapa visual |

---

## 9. Fatos a conferir antes do plano de execução

Estes fatos estão no texto acima. Todos são conhecidos, mas o plano só usa a versão conferida em
fonte:
- **Surtsey:** a ilha nasceu de uma erupção no mar, ao sul da Islândia, em 1963. Os cientistas
  estudam como a vida chega lá, e a primeira planta veio de uma semente trazida pelo mar, por volta
  de 1965.
- **Maleo** (Indonésia): enterra os ovos em areia aquecida pelo sol ou pelo calor vulcânico.
- **Coco:** boia por muito tempo no mar e brota em outra praia.
- **Corais:** algas que vivem dentro deles precisam de luz; o Projeto Coral Vivo, no Brasil, replanta
  corais.
- **Casas de gelo:** o gelo do inverno era guardado coberto de palha ou serragem.
- **Tartarugas:** os filhotes buscam o horizonte mais claro; o Projeto TAMAR protege ninhos no Brasil.
- **Tubo de lava:** a lava esfria por fora e continua correndo por dentro, deixando um túnel.
- **Lago de cratera:** a chuva enche a cratera de um vulcão adormecido.
- **Cadeia:** gafanhoto come capim, calango come insetos, gavião come lagartos.

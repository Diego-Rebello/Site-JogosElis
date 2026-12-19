# Proposta — Ilhas dos Dragões: **Além da névoa**

> Pedido do Diego (2026-12-19): “escreve a proposta do ‘Além da névoa’ faseado e por etapas, exatamente
> como os demais planos”.
>
> **Isto é uma proposta, não o plano de execução.** Ela serve para o Diego escolher o rumo (seção 9). Depois
> das decisões, o Claude escreve o plano **de cada fase** (`PLANO-J16-ALEM-DA-NEVOA-FASE<n>.md`), no formato
> da Ilha Misteriosa (etapas, testes, critérios de aceite e prompt), **com a referência renderizada e
> conferida**, como manda a lição do Mercadinho.
>
> Nada foi implementado. As medidas vêm do código da `main` local (`f51da43`, já com a Parte 3) e do jogo salvo da
> Elis de 2026-12-16.
>
> É a segunda expansão, decidida na X1 da
> [`PROPOSTA-J16-EXPANSAO-ILHA-NOVA.md`](PROPOSTA-J16-EXPANSAO-ILHA-NOVA.md). Lá ela era só uma linha: “o mapa
> cresce (A–L) com 3 ilhas novas e distantes (dinossauros, flores, caverna no fundo do mar)”.

---

## Resumo para o Diego

**A ideia em uma frase:** o mapa da Coruja sempre foi **metade** de um mapa. A outra metade fica a leste, atrás
de uma névoa que nunca sai. A Elis atravessa, acende **3 faróis** em 3 ilhas (a dos dinossauros, a das flores
gigantes e a do buraco azul), **desenha o mapa que falta** e descobre quem faz a névoa: um **dragão enorme,
velho e tímido**, que nunca teve um amigo nem um nome.

**O que mudou em relação à ideia original.** Em 2026-12-13 eu critiquei esta ideia por 4 motivos. Cada um tem
uma resposta:

| A crítica | A resposta desta proposta |
|---|---|
| É mais do mesmo: achar coisas | Cada ilha tem **um jeito novo de brincar**: medir pegadas e guiar um filhote até a manada; ler a dança das abelhas e polinizar; mergulhar 60 m no escuro. E ela **faz** o mapa, em vez de só revelar |
| Falta uma história | O mistério do dragão da névoa atravessa as 3 ilhas. Cada ilha dá uma pista |
| Quase não usa os amigos | Cada ilha tem um amigo adulto e um **filhote fujão**, que veio escondido |
| Muita arte nova e mapa maior, com risco para o jogo salvo e o desempenho | O mapa ganha uma **segunda folha**, que carrega separada. O arquipélago de hoje não muda nem fica mais pesado (seção 4) |

**O achado que mais pesa:** em vez de esticar o mapa para A–L, recomendo uma **segunda folha, I–P**, do mesmo
tamanho da primeira (seção 4.1). Ela passa de uma para a outra por dentro da névoa.

**Tamanho:** 6 fases, 28 etapas e 5 referências. Cada fase vai para a `main` sozinha, então a Elis ganha uma ilha
por vez. Se for demais, a seção 8 tem uma versão compacta, com 20 etapas.

**Há tempo.** No salvo de 2026-12-16, a Elis estava no capítulo 3 da Ilha Misteriosa, com 2 dos 7 filhotes.
Faltam o resto da Parte 1 e as Partes 2 e 3 inteiras.

**Decisões tomadas em 2026-12-19** (seção 9): todas como recomendado, menos a Z15 (**nenhuma validação com a Elis**)
e as medidas, que são feitas no computador de desenvolvimento, **nunca no i3**.

~~**O que eu preciso de você:**~~ Decidido:
1. As decisões **Z1 a Z16** (seção 9). As que mudam tudo são **Z1** (segunda folha), **Z4** (dinossauros vivos) e
   **Z7** (tamanho).

---

## 1. Para ler com a Elis

> A Coruja abriu o mapa na mesa e ficou um tempão olhando a beirada. “Elis… este mapa está **rasgado**. Sempre
> esteve. Minha avó desenhou o mapa inteiro, e a outra metade sumiu na névoa.”
>
> Lá longe, a leste, tem uma parede branca em cima do mar. Todo mundo que tenta passar dá a volta e sai no mesmo
> lugar. Mas você tem um dragão adulto, sete poderes e sete filhotes muito curiosos…
>
> Do outro lado tem ilhas que ninguém vê há muito tempo. Uma tem pegadas do tamanho de uma piscina. Outra tem
> flores mais altas que uma casa. A terceira tem um buraco no mar tão fundo que a luz não chega lá embaixo.
>
> E tem **alguém** fazendo essa névoa toda. Quem será? E por que se esconde?

**Três perguntas para ela** (as respostas entram nas decisões):
1. Qual das três ilhas você quer visitar primeiro?
2. Qual dinossauro não pode faltar?
3. Por que você acha que ele se esconde?

---

## 2. A expansão

### 2.1 Quando começa (Z2)

- Abre **na manhã seguinte à Festa dos Filhotes** (`parte3.etapa === 'fim'`). É o padrão da Ilha Misteriosa e da
  Parte 3: “durma e venha ver amanhã”.
- A Coruja chama na Casa da Coruja, no Ninho, e mostra a borda rasgada.
- Antes disso, **nada aparece**: nem névoa, nem fala, nem aba.
- **Depois de aberta, nunca mais fecha.**

### 2.2 A história em 6 momentos

| # | Momento | Onde | Amigo · filhote fujão | O que ela faz de novo | A pista do mistério |
|---|---|---|---|---|---|
| 1 | **A metade rasgada** | Ninho e passagem (H5) | — | atravessa a névoa; monta o acampamento; começa o mapa | a névoa é morninha, como um sopro |
| 2 | **Ilha das Pegadas** | K5 | dragão-folha · brasa | mede pegadas e descobre de quem são; guia um filhote até a manada | uma pegada de 4 m que não é de nenhum dinossauro |
| 3 | **Jardim Gigante** | M3 | dragão-nuvem · folha | lê a dança das abelhas; poliniza flores de 6 m | flores amassadas, na forma de um rabo comprido |
| 4 | **Buraco Azul** | M7 | dragão-d’água · água | mergulha até 60 m; leva um filhote de baleia até a mãe | um canto muito grave que não é da baleia |
| 5 | **Os três rumos** | O5 | — | cruza 3 linhas no mapa e acha a ilha escondida | a ilha dele |
| 6 | **O Dragão-Névoa** | O5 | todos | chega devagar, faz amizade e dá um nome a ele | a névoa se abre |

**A ordem (Z6):** a Ilha das Pegadas vem primeiro, porque é a mais perto da passagem e é nela que fica o
acampamento. O Jardim e o Buraco Azul podem ser feitos em qualquer ordem. O momento 5 pede os 3 faróis.

### 2.3 O que é novo para jogar

1. **Fazer o mapa.** A segunda folha começa como **papel em branco**, e não só com névoa por cima. A cada lugar que
   ela acha, a Mesa do Mapa, no acampamento, pede uma coisa: pôr o símbolo da legenda no quadrado certo e medir a
   distância com a escala (**1 quadrado = 200 m**).
2. **Faróis.** Cada ilha tem um farol de pedra apagado. O Sopro de brasa acende. O farol aceso:
   - abre a névoa em volta da ilha;
   - marca a ilha no mapa;
   - mostra, na última hora da tarde, **para que lado a névoa corre**. É um dos 3 rumos do final.
3. **Filhotes fujões (Z9).** Em cada ilha, um filhote aparece de dentro de uma moita: “Eu vim escondido!”. Ele ajuda
   naquela ilha e volta para o Santuário quando o farol acende. São os modelos e as falas que já existem.
4. **Um brinquedo por ilha:** a régua de pegadas, a dança das abelhas e a lanterna do fundo do mar.
5. **O amigo da vez espera no acampamento (Z8).** Ela não precisa voltar ao Santuário para buscar ninguém.

### 2.4 Momento 1 — A metade rasgada

1. **Na Casa da Coruja:** a Coruja mostra a borda rasgada. “Minha avó dizia: ‘Quem faz a névoa não é mau. É só
   quietinho.’”
2. **A pista:** “A passagem fica a leste, no quadrado H5.” Do Santuário até lá são uns 750 m: 25 s na velocidade
   rápida, ou 16 s com a Rajada.
3. **A parede de névoa** aparece no mar de H4 e H5, entre os Picos Gelados e a Lagoa. Nos outros pontos da borda, o
   vento continua devolvendo, como hoje.
4. **A travessia** (uns 6 s): tudo fica branco, com vultos de nuvem e o som abafado. Uma fala curta. Do outro lado,
   o mar é mais escuro e só dá para ver perto.
5. **O acampamento**, na praia oeste da Ilha das Pegadas: barraca, fogueira e Mesa do Mapa. É o “Ninho” deste lado:
   ela dorme ali.
6. **Voltar é sempre fácil:** pela passagem (I5) ou por “Voltar para o Ninho”, na pausa.

**De verdade:** a névoa do mar se forma quando ar quente e úmido passa por cima de água mais fria.

### 2.5 Momento 2 — Ilha das Pegadas (K5)

**A cara da ilha:** vale de samambaias, lagoas, paredões claros e um vulcão extinto baixinho. O dragão-folha ajuda
com o **Faro**, que faz as pegadas brilharem.

**Parte A · De quem é esta pegada?**
- Ela acha trilhas de pegadas e leva a **régua**: mede o comprimento em centímetros.
- O caderno ensina a conta dos cientistas: **a altura da perna é mais ou menos 4 vezes o tamanho da pegada**. Uma
  pegada de 50 cm dá uma perna de 2 m.
- Pelo formato, ela escolhe o dono, entre 3: três dedos finos com garra, três dedos gordinhos, ou redonda e enorme.
- Errar não trava: “Hum, olha a ponta do dedo. Tem garra?”

**Parte B · O vale**
- Cada trilha certa leva a um dinossauro **vivo** (Z4). São 4 bichos: um pescoçudo, um de três dedos gordinhos, um
  caçador pequeno e um pterossauro, que voa ao lado dela. O pterossauro traz um “De verdade” bom: **ele não é um
  dinossauro**.
- Ninguém caça ninguém na tela. O caçador pequeno só é curioso e rouba a régua.

**Parte C · O filhote perdido**
- Um pescoçudinho ficou do lado errado do rio. Ela o guia até a manada, e ele a segue em fila (o `bando.js` da
  Parte 3).
- **Momento grande:** a manada levanta o pescoço, todos juntos, e chama.

**Parte D · O farol**
- Aceso o farol, o chão em volta aparece e mostra **uma pegada de 4 m**. Com a conta que ela aprendeu, a perna do
  dono tem **16 m**. “Isso não é dinossauro nenhum…”

### 2.6 Momento 3 — Jardim Gigante (M3)

**A cara da ilha:** flores de 4 a 8 m de altura. O dragão dela, perto de uma flor, parece uma abelha. O jardim está
**fechado**: quase todas as flores estão em botão.

**Parte A · A dança das abelhas**
- Uma abelha volta para a colmeia e dança. **De verdade:** o ângulo da dança mostra o rumo da flor **em relação ao
  Sol**, e o tempo do requebrado mostra a distância.
- Ela lê a dança e voa até lá. No Desafio, precisa olhar onde está o Sol, uma coisa que o Relógio de Sol já ensinou.

**Parte B · Polinizar**
- Ela encosta numa flor aberta, e o dragão fica com pólen nas asas, na cor da flor. Leva até um botão **da mesma
  cor**, e ele abre.
- Com o dragão-nuvem, a **Rajada espalha o pólen** em vários botões de uma vez.
- O painel mostra a fração do jardim que já abriu: 1/4, 1/2, 3/4.

**Parte C · A flor da noite**
- Uma flor branca só abre de noite, e quem a visita é a mariposa. A **Luz da lua** chama as mariposas.

**Parte D · Os frutos e o farol**
- Na manhã seguinte, **o jardim inteiro está aberto** e já há frutos. A flor virou fruto porque foi polinizada.
- **Momento grande:** milhares de borboletas sobem quando o farol acende.
- A pista: no meio do jardim, as flores estão amassadas na forma de um rabo de 40 m, e cheias de orvalho.

### 2.7 Momento 4 — Buraco Azul (M7)

**A cara da ilha:** um anel de areia e coral com um **círculo azul-escuro** no meio. Ele desce 60 m. Descendo com
Shift, são uns 13 s até o fundo, na velocidade do Mergulho de hoje.

**Regra firme:** **não existe fôlego nem relógio.** O escuro é bonito, e não assustador. Ela sobe quando quiser.

**Parte A · As cores somem**
- O profundímetro da Parte 2 volta. Em cada faixa, uma cor some, começando pelo vermelho. Ela anota em que faixa um
  coral vermelho fica cinza.
- A **lanterna** (a Luz da lua debaixo d’água) devolve as cores de perto.

**Parte B · A caverna seca que afundou**
- A uns 40 m há uma caverna com **estalactites**. “Estalactite só nasce pingando, no seco. Então isto já foi…?” Ela
  escolhe a resposta.
- **De verdade:** buracos azuis eram cavernas secas, de quando o mar era muito mais baixo, na era do gelo.

**Parte C · Os bichos que brilham**
- No fundo, com a lanterna **apagada**, os bichos acendem. Ela segue o caminho de luzes.

**Parte D · A baleia**
- Um filhote de jubarte entrou no anel e não acha a saída. Ela usa o **Canto**, a mãe responde do mar, e os dois
  seguem o som até a abertura do recife.
- **Momento grande:** mãe e filhote saltam juntos ao pôr do sol, e o farol acende.
- A pista: o Canto teve **duas** respostas. Uma foi da baleia. A outra veio do leste, muito mais grave.

### 2.8 Momento 5 — Os três rumos

Esta é a melhor conta da expansão, e eu testei as posições no código:

| Do farol de | Rumo para onde a névoa corre | Distância |
|---|---|---|
| Ilha das Pegadas | **leste** (90°) | 875 m |
| Jardim Gigante | **sudeste** (135°) | 587 m |
| Buraco Azul | **nordeste** (45°) | 580 m |

- Na Mesa do Mapa, ela traça uma linha a partir de cada farol. **As três se cruzam num quadrado só: O5.**
- É assim que navegadores acham um lugar no mapa. Ela faz de verdade, sem ninguém dizer a resposta.
- Se uma linha sair torta, as três não se cruzam, e ela mesma vê. Dá para apagar e refazer.

### 2.9 Momento 6 — O Dragão-Névoa

1. **A ilha dele** é baixa, redonda e coberta de musgo. Só quando o “morro” respira ela entende: **o morro é ele**.
2. **Ele se assusta fácil.** Se ela chega voando rápido, a névoa fecha, e ele aparece um pouco mais longe. Ela precisa
   **pousar longe, andar devagar e parar** quando ele levanta a cabeça. Nunca há castigo nem “perdeu”.
3. **Três presentes**, um de cada ilha, deixados no chão: um ramo do vale, uma flor e uma concha do fundo. A cada
   presente, ele chega mais perto.
4. **Ele fala**, com voz bem lenta: “Eu era grande demais. Todo mundo corria. Aí eu fiz a névoa, para ninguém precisar
   correr.”
5. **Ela dá um nome a ele** (Z10), no painel que já existe. É o primeiro nome que ele tem em mil anos.
6. **A névoa se abre**, nas duas folhas. Os 7 amigos e os 7 filhotes chegam pela passagem limpa.
7. **Cartão final “O mapa inteiro”:** as duas folhas coladas, os 3 faróis, o nome dele e o botão Tirar foto.

### 2.10 Depois do fim

- A passagem fica aberta, sem parede branca.
- O Dragão-Névoa mora na ilha dele, e de vez em quando o “morro” aparece dormindo em outro quadrado do mar.
- Os **pedidos dos filhotes** (Parte 3) ganham os lugares novos: de 25 pedidos para uns 40 (Z11).
- **Ele não dá poder novo.** São 7 poderes, 7 amigos e 7 teclas, e a regra dos 100% conta com isso.

### 2.11 Os níveis (os mesmos 3)

| O quê | Passeio | Aventura | Desafio (o da Elis) |
|---|---|---|---|
| Mapa | o quadrado pisca; ela só põe o símbolo | ela escolhe o quadrado | ela escolhe o quadrado e calcula a distância em metros pela escala |
| Pegadas | 2 trilhas; a régua já mostra a conta | 3 trilhas; ela faz a conta, com 3 respostas | 3 trilhas; ela digita o resultado |
| Filhote perdido | seta e marcador | rumo e marcador | só rumo e quadrado |
| Dança das abelhas | uma seta mostra o rumo | o rumo em relação ao Sol, com o Sol desenhado | só a dança; ela olha o Sol no céu |
| Polinizar | 4 botões, 2 cores | 8 botões, 3 cores | 12 botões, 4 cores, e a fração por extenso |
| Buraco Azul | até 30 m, sempre com luz | até 60 m | até 60 m; ela anota a profundidade de cada cor |
| Três rumos | as linhas já vêm traçadas; ela acha o quadrado | ela escolhe o rumo de cada farol | ela lê o rumo na bússola, de cada farol, e traça |

### 2.12 O que se aprende (4.º ano)

| Habilidade | Onde |
|---|---|
| **EF04GE10**: comparar tipos de mapa, suas características e finalidades | a Mesa do Mapa: legenda, escala e as duas folhas |
| **EF04GE09**: usar os pontos cardeais | a dança, os três rumos e todas as pistas |
| **EF04MA16**: localização em malha quadriculada | o mapa e o cruzamento das linhas |
| **EF04MA20**: medir e estimar comprimentos | as pegadas, a profundidade e a escala |
| **EF04MA06**: problemas de multiplicação | pegada × 4; quadrados × 200 m |
| **EF04MA09**: frações unitárias como unidades de medida | a fração do jardim aberto |
| **EF04GE11**: características das paisagens naturais | as 3 ilhas, uma ao lado da outra no caderno |

Os textos da BNCC entram conferidos na fonte oficial em cada plano (seção 10).

### 2.13 Regras que continuam valendo

Valem todas as da seção 2.9 da Ilha Misteriosa: sem game over, sem relógio, um aviso por vez, tudo salvo sozinho,
textos com 18 px ou mais, alvos com 44 px ou mais, só texto. E mais quatro:
- **O arquipélago de hoje não muda:** nem relevo, nem quadrados, nem estrelas, nem caderno. O teste de ouro não é
  regravado.
- **Nada de fôlego** debaixo d’água.
- **Ninguém come ninguém na tela.** O “De verdade” conta quem comia o quê.
- **O Dragão-Névoa nunca é vilão.** Nem no começo, quando ela ainda não sabe quem ele é.

---

## 3. Onde ficam as ilhas (medido no código)

A segunda folha tem o mesmo tamanho da primeira (1.600 × 1.600 m) e o centro em **(1600, 0)**.

```
      folha 1 (A–H)                          folha 2 (I–P)
 x −800        0        800 | 800       1200      1600      2000      2400
   ┌──────────────────────┐ | ┌──────────────────────────────────────────┐ z −800
 1 │                      │ | │                                          │
 2 │  Cânion  Monte Picos │ | │                                          │
 3 │          Brasa       │ | │                    JARDIM M3             │
 4 │ Floresta   ☁         │ | │                                          │
 5 │                   H5 ╞═══╡ I5   PEGADAS K5                NÉVOA O5  │ z 0
 6 │          Ninho Lagoa │ | │                                          │
 7 │  Misteriosa          │ | │                    BURACO AZUL M7        │
 8 │                      │ | │                                          │
   └──────────────────────┘ | └──────────────────────────────────────────┘ z 800
```

| Ilha | Centro (x, z) | Raio | Quadrado | Borda até o centro da folha | Vizinha mais perto |
|---|---|---|---|---|---|
| Ilha das Pegadas | (1235, 20) | 185 | K5 | 551 m | Jardim, 260 m |
| Jardim Gigante | (1695, −395) | 175 | M3 | 581 m | Pegadas, 260 m |
| Buraco Azul | (1700, 430) | 165 | M7 | 606 m | Pegadas, 270 m |
| Ilha do Dragão-Névoa | (2110, 20) | 130 | O5 | 640 m | Jardim, 282 m |

- Todas ficam dentro dos 720 m em que o vento começa a devolver.
- Da chegada (I5) até a praia da Ilha das Pegadas são **143 m** (medido na R4; eram 170 na conta da proposta): ela vê a ilha surgir logo depois da névoa.
- Os centros (e o farol de cada ilha, que fica neles) foram escolhidos para os **três rumos darem exatos** (90°, 135° e 45°). Quem mexer numa ilha precisa
  mexer nas outras, e um teste vai cobrar isso.

---

## 4. Viabilidade técnica

### 4.1 O mapa: segunda folha em vez de A–L (Z1)

Os quadrados nascem de uma origem fixa, (−800, −800). Por isso o mapa só pode crescer para **leste** ou **sul** sem
mudar o nome dos quadrados de hoje, que estão gravados no caderno dela.

| | **Segunda folha, I–P (recomendo)** | Um mapa só, A–L (a ideia original) |
|---|---|---|
| O que fica na memória | uma folha por vez | as 6 ilhas, a Misteriosa e as novas, juntas |
| Peso | a folha nova só tem as ilhas dela | soma no lugar que já está no limite: o grande voo faz **289 chamadas** para um teto de 260 |
| Névoa do mapa salvo | um campo novo, igual ao de hoje (128 bytes) | passa de 128 para 288 bytes: 384 letras, e o leitor de hoje **recusa acima de 256** |
| Limite do mundo | o mesmo círculo, com outro centro | o círculo de 720 m precisa virar outra forma, e o voo inteiro é testado de novo |
| Tela do mapa | duas páginas, coladas no final | o mesmo quadro com 2,25 vezes a área: tudo fica menor |
| Como se passa | por dentro da névoa, com o jogo recarregando | voando direto |
| O que perde | não dá para ver uma folha da outra | — |

**A travessia usa o que já existe.** O jogo já recarrega atrás de uma cortina quando ela dorme e a ilha muda (X13).
Medi no Chrome, com a versão pronta e até o painel do jogo aparecer: **0,9 a 2 s** no Mac e **2,7 s** com a CPU 4 vezes mais lenta. A névoa branca
cobre esse tempo.

### 4.2 O que cada parte do código pede

| Assunto | Como está hoje | O que esta expansão pede |
|---|---|---|
| **Folhas** | `GRADE` fixa em A–H; `quadradoDe` prende no H: hoje (2110, 20) viraria “H5” | `folhas.js`, puro: folha 1 e folha 2, com centro, letras e limite. Na folha 1, todo resultado igual ao de hoje |
| **1.600 m escritos à mão** | em `mapa-tela.js`, `cena/agua.js`, `cena/terreno.js` e no alfinete de `salvar.js` | passam a perguntar à folha |
| **Limite do mundo** | vento a 720 m e parada a 780 m do ponto (0, 0), em `voo.js` | o centro vem da folha; na passagem, atravessar em vez de devolver |
| **Ilhas novas** | `definirIlhasExtras()` já aceita ilhas com altura e cor próprias | as 4 ilhas entram por aí. As antigas não são montadas na folha 2 |
| **Buraco Azul** | o chão é sempre o **maior** valor entre o mar e a ilha: testei um buraco de −60 m, e a conta devolveu −13,1 m. O plano do fundo do mar fica em −12,5 m e taparia o buraco | um tipo novo de ilha que **cava**; o plano do fundo com um furo; a cor da água escurecendo além de 14 m |
| **Caverna lateral** | o relevo é uma altura por ponto, sem teto | uma peça montada na parede, como o tubo de lava da Parte 2 |
| **Pedaço de código** | a expansão mora em `expansao.js`, carregado à parte | outro pedaço, `alem.js`, que só baixa quando a névoa abre |
| **Jogo salvo** | versão 2. A versão 2 **descarta** entradas do caderno que não conhece e troca quadrado fora de A–H por “D6” | **versão 3**, com um campo `alem`. Uma versão antiga em cache vê “3”, guarda o texto e avisa (`versao_futura`), sem apagar nada |
| **Névoa na tela** | começa a 260 m e fecha a 1.350 m, no Bonito | na folha 2, fecha perto até o farol acender. Ajuda o clima **e** o desempenho |
| **Seguir em fila** | `bando.js` (Parte 3) | o mesmo, com o pescoçudinho, a baleia e os fujões |
| **Passagens e dormir** | o Ninho é o único lugar de dormir | o acampamento faz o mesmo na folha 2, com a mesma tela |
| **Santuário e filhotes** | moram na folha 1 | não são montados na folha 2; só o amigo da vez e o fujão |
| **Dragão-Névoa** | `criarDragao` faz dragões do tamanho do dela | modelo próprio, uns 40 m, **deitado quase sempre** (uma malha). Só a cabeça e o rabo se mexem |

### 4.3 Orçamento (Z12)

| Onde | Teto (Bonito, medido no Chrome com `?medir`) |
|---|---|
| Em voo na folha 2 | ≤ 260 chamadas e ≤ 280 mil triângulos |
| Vale com a manada, jardim aberto e cena final | ≤ 330 chamadas |
| Travessia | ≤ 5 s com a CPU 4 vezes mais lenta, sempre coberta pela névoa |
| Folha 1 | **nenhuma chamada a mais** do que hoje |

**Ordem de corte:** (1) flores e samambaias repetidas com instâncias; (2) dinossauros longe em estátua; (3) metade das
borboletas; (4) névoa mais perto.

O JS não tem teto desde 2026-12-14. O pedaço novo só baixa para quem chegou lá.

### 4.4 O caderno: aba nova “Além da Névoa” (32 entradas)

A aba só aparece depois da travessia. As contas de hoje (96 e 29) não mudam.

| Grupo | Entradas |
|---|---|
| A névoa (4) | névoa do mar, a passagem, o acampamento, o mapa inteiro |
| Ilha das Pegadas (9) | a ilha, o farol, 3 pegadas (fina, gordinha, redonda), 4 bichos (pescoçudo, três-dedos, caçador pequeno, pterossauro) |
| Jardim Gigante (8) | a ilha, o farol, flor gigante, abelha, dança das abelhas, flor da noite, mariposa, fruto gigante |
| Buraco Azul (8) | a ilha, o farol, buraco azul, as cores que somem, estalactite, bichos que brilham, baleia-jubarte, filhote de baleia |
| O Dragão-Névoa (3) | o dragão, a ilha escondida, o canto grave |

**Páginas especiais**, fora da conta: “Régua de pegadas”, “A dança das abelhas” e “Os três rumos”.

**Estrelas:** nenhuma nova. As 100 são protegidas pelo teste de ouro.

---

## 5. Fases

| Fase | O que entra | Etapas | Termina em |
|---|---|---|---|
| **0 · Fundação** | duas folhas, jogo salvo v3, segundo pedaço de código. **A Elis não vê nada** | N0A–N0D (4) | `main`, com o jogo idêntico ao de hoje |
| **1 · A travessia** | R4, a borda rasgada, a passagem, o acampamento e a Mesa do Mapa | N1A–N1D (4) | fica em branch até a Fase 2, para ela não chegar a uma folha vazia |
| **2 · Ilha das Pegadas** | R5, régua, vale, manada e 1.º farol | N2A–N2F (6) | `main`, junto com a Fase 1 |
| **3 · Jardim Gigante** | R6, abelhas, pólen, flor da noite e 2.º farol | N3A–N3E (5) | `main` |
| **4 · Buraco Azul** | R7, mergulho fundo, caverna, baleia e 3.º farol | N4A–N4E (5) | `main` |
| **5 · O Dragão-Névoa** | R8, três rumos, amizade, névoa aberta e cartão | N5A–N5D (4) | `main` e fim |

- Entre uma fase e outra, o que falta aparece como **“ainda tem névoa demais ali”**. A pista da Coruja nunca manda
  para um lugar que não existe.
- Cada referência (R4 a R8) é feita e conferida pelo Claude **antes** da fase dela, com capturas e critérios em px.

---

## 6. Etapas

Toda etapa termina com `npm test`, `npm run typecheck` e `npm run build` limpos, as medidas anotadas, as capturas ao
lado das da referência e **uma parada para o ok**. Um commit por etapa: `J16 névoa — Etapa <id>: …`.

### Fase 0 — Fundação

**N0A · Linha de base**
- **Entra:** a branch `j16-alem-da-nevoa`; o tempo de recarregar com a CPU 4 vezes mais
  lenta; uma foto dos números da folha 1: 400 alturas, 400 quadrados e as chamadas em 6 pontos.
- **Testes:** os números da folha 1 viram teste de ouro.
- **Aceite:** travessia em até 5 s com a CPU 4 vezes mais lenta (hoje, 2,7 s). **Se passar disso, a Z1 volta para o Diego antes de qualquer
  código.**

**N0B · As duas folhas**
- **Entra:** `folhas.js` puro; `quadradoDe`, `centroDoQuadrado`, a névoa, o limite do voo e o alfinete perguntando à
  folha.
- **Testes:** o ouro da N0A passa sem regravar; ida e volta de I1 a P8; 2.000 passos de voo na folha 2 sem sair dos
  780 m nem cair na folha 1.
- **Aceite:** o jogo de hoje não muda em nada.

**N0C · Jogo salvo versão 3**
- **Entra:** o campo `alem` (aberta, dia, folha, etapa, faróis, mapa 2, entradas por ilha), a migração da 2 para a 3
  e o normalizador raso no principal.
- **Testes:** o salvo real da Elis (`ILHAS_SALVO_ELIS`) vai e volta igual; um salvo de cada parte da Ilha Misteriosa
  migra; a versão de hoje abre um salvo v3, avisa e **não apaga nada**.
- **Aceite:** depois desta etapa na `main`, não se volta a versão sem o Diego.

**N0D · O pedaço novo e a cena por folha**
- **Entra:** `alem.js` e a ponte; a cena montando só a folha atual (terreno, água, capim, bichos, lugares); os
  `?passo=n1.*` de teste.
- **Testes:** na folha 1, as mesmas chamadas da N0A; na folha 2, nenhuma peça da folha 1; o pedaço não baixa para
  quem não abriu a névoa.
- **Aceite:** `npm run conferir` sem erro. **A Fase 0 vai para a `main`.**

### Fase 1 — A travessia

**R4 · Referência:** a parede de névoa vista de H5, o branco da travessia, a chegada, o acampamento, a folha rasgada, a
Mesa do Mapa e as duas páginas do mapa.

**N1A · A metade rasgada**
- **Entra:** a abertura na manhã seguinte à Festa, a conversa na Casa da Coruja, a pista nova e a aba do caderno.
- **Testes:** sem a Parte 3 no fim, nada aparece; dormindo ou jogando, abre às 6 h, uma vez só.
- **Aceite:** a pista do pedido do dia volta quando ela já atravessou.

**N1B · A passagem**
- **Entra:** a parede em H4 e H5, a travessia com cortina de névoa, a volta por I5 e o “Voltar para o Ninho” na pausa.
- **Testes:** robô atravessa e volta 10 vezes sem perder posição, companhia nem hora; fora da passagem, o vento
  devolve; recarregar no meio da travessia cai num lado, nunca no vão.
- **Aceite:** até 5 s com a CPU 4 vezes mais lenta, sem quadro preto.

**N1C · O acampamento**
- **Entra:** barraca, fogueira, dormir na folha 2 e o amigo da vez esperando.
- **Testes:** dormir funciona como no Ninho; a companhia da folha 1 fica guardada e volta.
- **Aceite:** piloto com teclas de verdade, do Ninho ao acampamento e de volta.

**N1D · A Mesa do Mapa**
- **Entra:** a folha em branco, os símbolos da legenda, a escala e a conta da distância por nível.
- **Testes:** todo quadrado aceito é o de `quadradoDe`; errar não trava nem marca errado; a conta bate com a
  distância medida.
- **Aceite:** capturas iguais às da R4, em 1366 × 768.

### Fase 2 — Ilha das Pegadas

**R5 · Referência:** a ilha, as 3 pegadas com a régua, os 4 bichos, a manada, o farol aceso e apagado e a pegada de 4 m.

**N2A · A ilha e o farol**
- **Entra:** relevo, cores, samambaias, rio, farol apagado e a névoa que fecha perto.
- **Testes:** praia em volta inteira; nenhum lugar de missão dentro d’água nem de pedra; farol alcançável por robô.
- **Aceite:** teto de voo respeitado só com a ilha.

**N2B · A régua de pegadas**
- **Entra:** o Faro nas trilhas, a régua, a conta (× 4) e a escolha do dono.
- **Testes:** as contas dão número inteiro nos 3 níveis; resposta errada dá dica e nunca repete a mesma frase duas
  vezes seguidas.
- **Aceite:** robô resolve as 3 trilhas no Desafio.

**N2C · Os bichos do vale**
- **Entra:** os 4 bichos, com jeito de andar e de olhar para ela, e o pterossauro planando ao lado.
- **Testes:** 2.000 passos sem atravessar chão, rio nem outro bicho; longe, viram estátua.
- **Aceite:** vale com a manada em até 330 chamadas no Bonito.

**N2D · O filhote perdido**
- **Entra:** o pescoçudinho seguindo, a travessia do rio pelo raso e a manada chamando.
- **Testes:** robô leva o filhote nos 3 níveis; se ela voar longe, ele espera e chama.
- **Aceite:** recarregar no meio volta com ele onde estava.

**N2E · O fujão e o 1.º farol**
- **Entra:** o filhote brasa escondido, o farol aceso, a névoa abrindo, a pegada de 4 m e o rumo leste.
- **Testes:** o farol acende uma vez; o filhote brasa nunca aparece nas duas folhas.
- **Aceite:** piloto do acampamento ao farol.

**N2F · Fechamento da Fase 2**
- **Entra:** o caderno das 12 primeiras entradas, robô da fase inteira, recarregar em cada etapa, `?medir` e
  `MELHORIAS.md`.
- **Aceite:** ok do Diego. **As Fases 1 e 2 vão para a `main`.**

### Fase 3 — Jardim Gigante

**R6 · Referência:** o jardim fechado e aberto, as 4 flores, a colmeia com a dança, a flor da noite, as borboletas e o
desenho do rabo.

**N3A · A ilha fechada**
- **Entra:** relevo, flores em botão (instâncias), colmeia e farol.
- **Testes:** dá para voar entre os caules sem prender; a folga entre flores cabe o dragão adulto.
- **Aceite:** ≤ 260 chamadas voando dentro do jardim.

**N3B · A dança**
- **Entra:** a abelha dançando, a leitura por nível e a flor no lugar que a dança diz.
- **Testes:** em todas as horas do dia, o rumo da dança somado ao do Sol dá a flor certa, com erro de até 10°; de
  noite, a abelha dorme e a pista diz para esperar.
- **Aceite:** robô acha 3 flores só pela dança, no Desafio.

**N3C · O pólen**
- **Entra:** pólen nas asas, botões que abrem, a Rajada em dupla e a fração no painel.
- **Testes:** cor trocada não abre e não gasta o pólen; a fração é sempre a verdadeira; nenhum botão impossível.
- **Aceite:** as flores abertas continuam abertas depois de recarregar.

**N3D · A flor da noite e os frutos**
- **Entra:** as mariposas, a Luz da lua e o jardim aberto na manhã seguinte.
- **Testes:** só de noite; dormir mostra os frutos, uma vez.
- **Aceite:** jardim inteiro aberto em até 330 chamadas.

**N3E · O 2.º farol e o fechamento**
- **Entra:** o filhote folha, as borboletas, o rabo desenhado, o rumo sudeste, 8 entradas e o robô da fase.
- **Aceite:** ok do Diego. **A Fase 3 vai para a `main`.**

### Fase 4 — Buraco Azul

**R7 · Referência:** o anel visto de cima, 4 profundidades (5, 20, 40 e 60 m) com e sem lanterna, a caverna, os bichos
que brilham, a mãe e o filhote.

**N4A · O mar que desce**
- **Entra:** a ilha que cava, o furo no plano do fundo, a água escurecendo e a câmera lá embaixo.
- **Testes:** o chão chega a −60 m só dentro do círculo; na folha 1, nenhuma altura muda; descer e subir 20 vezes sem
  atravessar a parede.
- **Aceite:** nenhuma fresta nas capturas da borda. **É a etapa de maior risco técnico da expansão.**

**N4B · As cores e a lanterna**
- **Entra:** o profundímetro, as cores que somem e a lanterna.
- **Testes:** a ordem das cores é a da fonte; a anotação guarda a profundidade.
- **Aceite:** dá para ler e se achar a 60 m, com e sem lanterna, no monitor da Elis.

**N4C · A caverna e os bichos que brilham**
- **Entra:** a caverna lateral, as estalactites, a pergunta e o caminho de luzes.
- **Testes:** robô entra e sai; ela nunca fica presa; subir sempre funciona.
- **Aceite:** ≤ 260 chamadas no fundo.

**N4D · A baleia**
- **Entra:** o filhote, o Canto, a mãe, a saída pelo recife e o salto.
- **Testes:** robô guia o filhote nos 3 níveis; a baleia nunca encalha nem atravessa o recife.
- **Aceite:** cena do salto em até 330 chamadas.

**N4E · O 3.º farol e o fechamento**
- **Entra:** o filhote d’água, o canto grave, o rumo nordeste, 8 entradas e o robô da fase.
- **Aceite:** ok do Diego. **A Fase 4 vai para a `main`.**

### Fase 5 — O Dragão-Névoa

**R8 · Referência:** o “morro”, ele acordando, de pé ao lado dela (a escala é tudo), a névoa se abrindo, a tela dos três
rumos e o cartão final.

**N5A · Os três rumos**
- **Entra:** a tela de traçar linhas, por nível, e a ilha em O5 aparecendo.
- **Testes:** os 3 rumos certos se cruzam só em O5; qualquer outra combinação não abre a ilha e não dá erro; apagar e
  refazer.
- **Aceite:** a R8 confere com a Elis em mente: texto curto, linha grossa.

**N5B · Ele se assusta, ele volta**
- **Entra:** o dragão, o susto, os 3 presentes e a aproximação.
- **Testes:** chegando rápido 10 vezes, ele sempre volta; robô faz a amizade nos 3 níveis; nenhum presente some.
- **Aceite:** ≤ 260 chamadas com ele na tela.

**N5C · O nome e a névoa aberta**
- **Entra:** a conversa, o painel do nome, a névoa abrindo nas duas folhas, a chegada dos 14 e o cartão “O mapa
  inteiro”.
- **Testes:** recarregar no meio da cena toca de novo; o cartão aparece uma vez; nome vazio usa a 1.ª sugestão.
- **Aceite:** cena final em até 330 chamadas, ou com a ordem de corte aplicada.

**N5D · Depois do fim e fechamento**
- **Entra:** a passagem limpa, os pedidos novos dos filhotes, o “morro” que passeia, as 4 últimas entradas (32 de 32), robô da
  expansão inteira, recarregar em cada etapa, piloto CSP e `MELHORIAS.md`.
- **Testes:** os 25 pedidos antigos continuam os mesmos, e os novos só aparecem depois do fim.
- **Aceite:** ok do Diego. **A Fase 5 vai para a `main`.**

---

## 7. Riscos

| Risco | Como reduzir |
|---|---|
| A travessia demora demais num computador fraco | é a primeira medida de todas (N0A), antes de qualquer código; se passar de 5 s com a CPU 4 vezes mais lenta, a Z1 é reaberta |
| O jogo salvo dela quebra na versão 3 | teste com o arquivo real; versão antiga não apaga nada (`versao_futura`); Fase 0 sozinha na `main` antes de ter conteúdo |
| O Buraco Azul abre frestas ou some | N4A só cuida disso; o plano B é um buraco de 14 m, com a escuridão feita por cor |
| O fundo do mar dá medo | sem fôlego nem perseguição; lanterna sempre à mão; no Passeio, vai só até 30 m |
| Muita arte nova: 4 biomas, 4 dinossauros, 2 baleias e 1 dragão enorme | uma referência por fase, antes do código; formas simples, sem modelo nem imagem de fora; a versão compacta da seção 8 |
| A dança das abelhas confunde | a referência testa a leitura; no Passeio há seta; a pista repete a dança quantas vezes ela quiser |
| A expansão fica pela metade | cada fase fecha a própria história; parar na Fase 2 ou na 3 ainda deixa um jogo inteiro |
| Dinossauro vivo ensina errado | o “De verdade” diz com todas as letras que eles viveram há milhões de anos e que as aves são parentes deles |
| Ela estranha não ver as ilhas de casa | a passagem fica sempre no mesmo lugar, e o mapa mostra as duas páginas desde o começo |
| Mexer em `voo.js`, `mundo.js` e na água quebra o jogo de hoje | ouro da folha 1 gravado **antes** (N0A) e rodado em toda etapa |

---

## 8. Outras ideias que avaliei

| Ideia | Por que não é a recomendação |
|---|---|
| **Versão compacta (20 etapas):** sem a Fase 4, do Buraco Azul (5 etapas), e sem a Mesa do Mapa (N1D), o filhote perdido (N2D) e a flor da noite (N3D). Os filhotes fujões também saem | é a **alternativa da Z7**. Corta o maior risco técnico. Os três rumos viram dois, e duas linhas já marcam um ponto |
| Um mapa só, A–L | pesa mais e mexe em tudo (seção 4.1) |
| Dinossauros só em fóssil, para montar o esqueleto | é a alternativa da Z4: mais fiel e mais barata, mas encontrar um vivo é o que encanta |
| O dragão dela encolhe no Jardim | pede uma segunda escala de tudo (câmera, voo, colisão). A flor gigante dá a mesma sensação |
| Os filhotes crescerem | continua guardada. Com 7 jovens a mais no Santuário, o lugar mais pesado do jogo piora |
| Um 8.º poder, dado pelo Dragão-Névoa | mexe na barra de poderes, nas teclas e na regra dos 100% |
| Uma corrida com o pterossauro | é relógio contra ela, e a regra 1.1 da J16 proíbe |

---

## 9. Decisões para o Diego

**Decididas em 2026-12-19.** Vale a recomendação em todas, menos:
- **Z15: nenhuma validação com a Elis.** Cada fase vai para a `main` com o ok do Diego, como na F14. *(Contra a
  recomendação.)*
- **Z12 e Z16: sem medida no i3.** O Diego não vai medir lá, e nenhum aceite depende disso. Chamadas e triângulos não
  mudam de um computador para outro; o tempo é medido no Chrome com a CPU 4 vezes mais lenta. A R4 e a Fase 0 podem
  começar.

As opções, como foram propostas:

| # | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| **Z1** | Como o mapa cresce? | **Segunda folha, I–P, atravessando a névoa** | um mapa só, A–L |
| Z2 | Quando abre? | **Na manhã seguinte à Festa dos Filhotes** | logo depois da festa, sem dormir |
| Z3 | Quem faz a névoa? | **Um dragão enorme e tímido, que vira amigo** | ninguém: a névoa é só tempo |
| **Z4** | Os dinossauros | **Vivos, num vale escondido**, com o “De verdade” explicando | só fósseis, para desenterrar e montar |
| Z5 | Nomes das ilhas | **Fixos** (Ilha das Pegadas, Jardim Gigante, Buraco Azul), como na X3 | ela dá os nomes, já que é ela quem faz o mapa |
| Z6 | Ordem | **Pegadas primeiro; as outras duas livres** | tudo livre |
| **Z7** | Tamanho | **As 6 fases, 28 etapas** | compacta, 20 etapas (seção 8) |
| Z8 | Amigo da vez | **Espera no acampamento** | ela busca no Santuário |
| Z9 | Filhotes fujões | **Sim, um por ilha** (brasa, folha e água) | nenhum filhote do lado de lá |
| Z10 | Nome do Dragão-Névoa | **Ela escolhe**, com 3 sugestões | nome fixo |
| Z11 | Pedidos dos filhotes nos lugares novos | **Sim, depois do fim** | não mexer nos pedidos |
| Z12 | Orçamento | **≤ 260 em voo, ≤ 330 nas cenas, nada a mais na folha 1** | subir o teto das cenas para 360 |
| Z13 | Entradas no caderno | **32, em aba nova** | umas 20, só o principal |
| Z14 | Publicação | **Uma fase por vez na `main`**; as Fases 1 e 2 juntas | tudo no fim |
| Z15 | Validação com a Elis | **Uma, depois da Fase 2.** É a primeira com brinquedo novo, e ainda dá para mudar as outras | nenhuma, como na F14 |
| Z16 | Quando o código começa | **A R4 e a Fase 0 primeiro**; o resto conforme a Elis avança na Ilha Misteriosa | começar já |

---

## 10. Fatos

**Conferidos em 2026-12-19:**
- **Pegada × 4:** a altura do quadril é estimada em cerca de 4 vezes o comprimento da pegada (Alexander, 1976). É
  aproximação, e há fatores diferentes por grupo: o texto do jogo diz “mais ou menos”.
  [Acta Palaeontologica Polonica](https://www.app.pan.pl/archive/published/app46/app46-235.pdf)
- **Vale dos Dinossauros, em Sousa (PB):** pegadas de saurópodes e terópodes. É difícil dizer a espécie só pela pegada;
  por isso o jogo pergunta o **grupo**, e não o nome.
  [Pesquisa Fapesp](https://revistapesquisa.fapesp.br/registros-do-cretaceo/)
- **Dança das abelhas:** o ângulo com a vertical do favo é o ângulo entre o Sol e a flor, e a duração do requebrado indica
  a distância. Karl von Frisch, Nobel de 1973.
  [NC State Extension](https://content.ces.ncsu.edu/honey-bee-dance-language) ·
  [Nobel](https://www.nobelprize.org/uploads/2018/06/frisch-lecture.pdf)
- **Buraco azul:** o de Belize tem uns 125 m e era uma caverna seca, com estalactites, quando o mar era mais baixo.
  [Smithsonian](https://www.smithsonianmag.com/travel/visit-vertical-underwater-cave-belize-180958203/) ·
  [Wikipedia](https://en.wikipedia.org/wiki/Great_Blue_Hole)
- **Jubartes em Abrolhos:** reprodução entre julho e novembro. **Quem canta são os machos**, então a mãe do jogo
  **responde com um chamado**, e não com o canto.
  [Pesquisa Fapesp](https://revistapesquisa.fapesp.br/sereias-de-abrolhos/)
- **Névoa do mar:** ar quente e úmido sobre água mais fria.
  [Serviço Meteorológico dos EUA](https://www.weather.gov/media/zhu/ZHU_Training_Page/fog_stuff/fog_guide/fog.pdf)

**Os fatos das Fases 2 a 5** foram conferidos em 2026-12-19, com as fontes na seção 8 do
[plano das Fases 2 a 5](PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md). O que mudou em relação a esta proposta: quem dança é a
abelha-do-mel, e não as nativas sem ferrão; e, das cores que somem, as fontes garantem a ordem, e não os metros. As 7
habilidades da BNCC foram lidas em sites de educação, e não no documento do MEC.

---

## 11. Próximo passo

1. ~~O Diego decide a seção 9.~~ Feito em 2026-12-19.
2. ~~O Claude faz a R4 e escreve o plano das Fases 0 e 1.~~ Feito em 2026-12-19:
   [R4](j16-nevoa-r4/LEIA-ME.md) e [plano](PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md). O plano muda 4 detalhes desta proposta:
   não há campo “folha” nem “mapa 2” no salvo (V1, V2), a parede custa 2 chamadas na folha 1 (V4) e a aba do caderno
   aparece antes da travessia (V8).
3. ~~O Diego dá o ok da R4 e das decisões V1 a V14.~~ Feito em 2026-12-19. A N0A também.
4. ~~O Claude escreve o plano das Fases 2 a 5.~~ Feito em 2026-12-19:
   [plano](PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md). Ele muda 5 detalhes desta proposta (W5, W6, W8, W12 e W14).
   O Diego aprovou as decisões W1 a W18 no mesmo dia; na W11, escolheu que a Elis junte os presentes nas ilhas.
5. **A Fase 0 (N0A–N0D) está pronta na branch local desde 2026-12-19.** Para ir à `main`, falta o ok do Diego. A próxima
   etapa de código é a N1A.

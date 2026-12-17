# Proposta — Ilha Misteriosa, Parte 3: **Os filhotes voam**

> Pedido do Diego (2026-12-17): “Escrever proposta para a parte 3”.
>
> **Isto é uma proposta, não o plano de execução.** Ela serve para o Diego escolher o rumo (seção 8).
> Depois das decisões, o Claude escreve o `PLANO-J16-EXPANSAO-PARTE3.md` no formato da Parte 2
> (etapas, testes, critérios de aceite e prompt), **com a referência R3 renderizada e conferida**, como
> manda a lição do Mercadinho.
>
> Nada foi implementado. As medidas vêm do código da `main` (`247dd88`) e do jogo salvo da Elis de
> 2026-12-16 (`ilhas-dos-dragoes-dragao-coral-2026-12-16.json`).
>
> **Decisões tomadas em 2026-12-17** (seção 8.1): todas como recomendado, menos duas. Os filhotes
> **moram no Santuário, com os pais** depois da festa (F6), e **não há validação com a Elis** antes da
> `main` (F14). O texto abaixo já está ajustado às decisões.
>
> Continua a [`PROPOSTA-J16-EXPANSAO-ILHA-NOVA.md`](PROPOSTA-J16-EXPANSAO-ILHA-NOVA.md), que já esboçava
> a Parte 3 no momento 8 (seção 2.3) e no “Depois do fim” (seção 2.8). As decisões X1 a X12 de lá
> continuam valendo; esta proposta só detalha a Parte 3.

---

## Resumo para o Diego

**A ideia em uma frase:** os 7 filhotes já nasceram e querem voar. A Elis **ensina pelo exemplo**,
com os filhotes voando atrás dela em fila, e depois **leva o bando em V até o Santuário**, onde os pais
esperam. Lá acontece a **Festa dos Filhotes**, e aparece o cartão final da Ilha Misteriosa. Depois do
fim, os filhotes fazem **pedidos de passeio** e ela pode **tirar fotos**.

**Onde a Elis está hoje:** no capítulo 3, na etapa das sementes. Ainda faltam o fim do capítulo 3 e os
4 capítulos da Parte 2 (4 a 7). A Parte 3 só começa depois disso, então há tempo para fazer com calma.

**Por que esta Parte 3:**
- **Fecha a história que a proposta prometeu:** “No fim, você ensina os 7 filhotes a voar e leva todos
  eles, em bando, para visitar os pais.”
- **É a primeira vez que ela comanda um grupo.** Até aqui, ela voou com um amigo por vez. Agora 7
  filhotes copiam o que ela faz.
- **Treina justo o que ela acha difícil:** pousar no lugar certo. A lição 1 é decolar e pousar num
  círculo, e os filhotes pousam atrás dela.
- **Dá vida longa ao jogo depois do fim:** os pedidos dos filhotes usam as 96 entradas que já existem
  e fazem a Elis voltar às ilhas antigas com um motivo novo.
- **Arte quase toda pronta:** os filhotes, os anéis de vento, o Festival e o cartão já existem. O que é
  novo é pouco: o círculo de pouso, a formação em V e os efeitos da festa.

**Tamanho:** umas 7 etapas, mais a referência R3. A Parte 2 teve 7 etapas (2A a 2G).

**O que eu preciso de você:** ~~as decisões F1 a F14~~ **Tomadas em 2026-12-17** (seção 8.1). O próximo passo
é o plano de execução com a referência R3.

---

## 1. Para ler com a Elis

> Os 7 filhotes estão crescendo na Ilha Misteriosa. Eles batem as asinhas, pulam da pedra… e caem
> sentados na areia. “A gente quer voar igual a você!”
>
> Então você vira a **professora de voo**. Você voa na frente, e eles copiam: decolar, pousar, subir,
> descer e fazer curva. Tem filhote apressado, filhote com medo de altura e filhote que pega no sono no
> meio da aula…
>
> Quando todos aprenderem, chega o grande dia: você leva os 7, **voando em V**, até o Santuário do
> Ninho, onde os pais esperam. E aí começa a **Festa dos Filhotes**!

**Duas perguntas para ela** (as respostas entram nas decisões):
1. Qual filhote você acha que vai ter mais medo de voar? (o executor usa no jeito de cada um, seção 2.3)
2. Quando os filhotes pedirem para passear, aonde você acha que eles vão querer ir primeiro?

---

## 2. A Parte 3

### 2.1 Quando começa

**Hoje**, quando a Parte 2 termina, a pista da Coruja vira “Os 7 filhotes nasceram! A ilha está cheia de
vida.” e fica assim para sempre.
- O código lê `parte2.dados.fimVisto` (`parte2.js:2085`), mas **nenhum lugar grava esse campo**.
- A Parte 3 resolve isso: a pista passa a apontar o próximo passo da Parte 3.

**Proposta (F1):**
1. A Parte 3 abre **na manhã seguinte** ao nome do 7.º filhote. É o mesmo padrão do prólogo: “durma e
   venha ver amanhã”.
2. Nessa manhã, a Coruja chama: “Os filhotes estão tentando voar! Vá até a praia do berçário.”
3. Na praia, os 7 filhotes estão em fila, batendo as asas. Uma cena curta, de uns 8 s, mostra um
   tentando decolar e caindo sentado. Nada de dor nem tristeza: ele ri.

### 2.2 A história em 3 momentos

| # | Momento | Quem vai junto | O que ela faz | O que muda |
|---|---|---|---|---|
| 8 | **Escola de voo** | os 7 filhotes, em fila | 3 lições, com anéis de vento e um círculo de pouso | os filhotes aprendem a voar |
| 9 | **O grande voo** | os 7 filhotes, em V | leva o bando da Ilha Misteriosa até o Santuário (uns 375 m) | cada filhote pousa ao lado do pai ou da mãe |
| 10 | **Festa dos Filhotes** | os 7 amigos e os 7 filhotes | assiste à festa e vê o cartão final | os filhotes ganham o primeiro poder |

Depois do fim vêm os **pedidos dos filhotes** e o **modo foto** (seção 2.6), que é o “Depois do fim” da
proposta original (X11).

### 2.3 Momento 8 — Escola de voo

**Como os filhotes copiam: em fila, pelo rastro dela.**
- O jogo guarda por onde ela passou, como uma trilha invisível.
- O 1.º filhote voa pela trilha um pouco atrás dela, o 2.º atrás do 1.º, e assim por diante: uma fila
  de patinhos.
- Se ela decola, eles decolam no mesmo lugar. Se ela passa por um anel, eles passam pelo mesmo anel.
- **Sem relógio e sem erro:** se ela voar rápido demais e a fila esticar, o último filhote para no
  último anel e chama: “Espera a gente!”. A lição continua quando ela volta para perto.

**As 3 lições** (cada uma começa com E num filhote, na praia):

| Lição | O que ela faz | O que os filhotes fazem |
|---|---|---|
| 1 · Decolar e pousar | decola da praia, passa por 1 anel baixo e **pousa no círculo de pouso** (um círculo de areia clara marcado com pedrinhas) | decolam e pousam no círculo, um atrás do outro |
| 2 · Subir e descer | passa por 4 anéis em escada, alto, baixo, alto, baixo, em volta da cratera | sobem e descem atrás dela |
| 3 · Curvas | dá a volta na ilha por 6 anéis e pousa no círculo de novo | fazem a volta inteira em fila |

**O jeito de cada filhote**, que vem das falas dos ovos que já existem (`FALAS_OVOS` em `ilha-nova.js`):
- **brasa**, “o mais apressado”: tenta passar na frente dela, e ela ri;
- **gelo**, “o mais friorento”: na lição 2, não quer subir no anel mais alto. Ela passa de novo, e ele
  vai;
- **lua**, “o mais dorminhoco”: na lição 3, pousa num coqueiro e cochila. Ela volta, e E no coqueiro
  acorda o filhote. É o único “problema” das lições, e nunca é castigo;
- os outros 4 só comentam. Por exemplo, o d’água: “Eu prefiro mergulhar!”.

A resposta da Elis à pergunta 1 da seção 1 pode trocar quem tem medo.

**Por que o círculo de pouso:** ela disse que acha difícil pousar no lugar certo. Com o pouso suave
novo (branch `rajada-no-chao`: freio a partir de 25 m e descida lenta no fim), a lição 1 vira treino.
O tamanho do círculo muda com o nível (seção 2.7).

### 2.4 Momento 9 — O grande voo

1. Depois da lição 3, os filhotes dizem: “Agora a gente quer mostrar para os nossos pais!”
2. Ela decola, e os 7 se arrumam **em V** atrás dela: 3 de cada lado e 1 no meio, atrás.
3. **Rumo:** o Santuário fica a **nordeste** da Ilha Misteriosa, a uns 375 m.
   - No Passeio e na Aventura, a pista mostra o rumo e o marcador de sempre.
   - No Desafio, a Coruja só dá o quadrado (D6) e o rumo por extenso.
4. **O bando voa no ritmo dos filhotes (F5):** enquanto lidera o bando, ela vai no máximo na velocidade
   rápida do dragão jovem (24 m/s), e a Rajada não acelera. Ao apertar R, um filhote diz: “Devagar, a
   gente ainda é pequeno!”.
5. **Chegada:** quando ela passa por cima do Santuário, cada filhote pousa ao lado do poleiro do pai ou
   da mãe (`POLEIROS_SANTUARIO` em `amigos.js`). Uma cena de uns 12 s mostra os 7 reencontros.

**De verdade:** muitas aves grandes migram em V. Cada uma aproveita o ar que sobe da ponta da asa da
que vai na frente e gasta menos força. (Fato a conferir em fonte, seção 9.)

### 2.5 Momento 10 — Festa dos Filhotes

**Quando (F7):**
- Se ela chegar de noite, a festa começa na hora.
- Se chegar de dia, os pais dizem: “A festa é quando escurecer!”, e aparece o botão **Dormir até a
  noite**, igual ao do capítulo 7 (decisão P7 da Parte 2).

**Como é** (uns 40 s, no formato do Festival dos Dragões, `momentoDoFestival` em `jogo.js`):
1. **Abertura:** os 14 dragões no Santuário, 7 adultos e 7 filhotes.
2. **A vez de cada filhote** (uns 4 s cada): o filhote solta o **primeiro poder**, pequenininho, na cor
   da espécie: faisquinha (brasa), garoa (nuvem), folhinhas (folha), bolhas (água), brilho (cristal),
   floquinhos (gelo) e luzinha (lua). O pai ou a mãe responde com o poder grande.
3. **Final:** todos juntos, com fogos nas 7 cores.
4. **Cartão final “Ilha Misteriosa”** (F8), na mesma moldura do cartão do Festival:
   - os 7 filhotes, com nome e dia em que chocaram;
   - os dias de aventura na ilha;
   - a aba “Ilha Misteriosa” do caderno (por exemplo, “26 de 26”);
   - um botão **Tirar foto** (seção 2.6).

**Depois da festa (F6, decidido: no Santuário):** os filhotes **ficam morando no Santuário**, cada um
ao lado do poleiro do pai ou da mãe.
- **O que muda no Santuário:**
  - passam a ser 14 dragões;
  - E num filhote ali faz “brincar” (o mesmo de hoje na ilha) e, depois do fim, “Vamos passear?”
    (seção 2.6);
  - perto dos poleiros, o filhote fica sentado e olha para ela, como faz hoje na ilha.
- **O que muda na Ilha Misteriosa:** fica sem os filhotes. Os cantos deles continuam lá: as fumarolas,
  o lago, a terra, a piscina, o tubo, a casinha e o ninho das tartarugas.
  - **Para a ilha não parecer abandonada**, cada filhote visita o seu canto uma vez por dia, num horário
    que sai do dia do jogo (por exemplo, o d’água nada na piscina de manhã). Se ela chegar nessa hora, ele
    está lá. É só enfeite: não tem tarefa nem aviso.
- **Desempenho:** o Santuário já é o lugar mais pesado do jogo. Os filhotes de lá são **estátua**
  (1 malha) até ela chegar perto (seção 4).

### 2.6 Depois do fim: pedidos dos filhotes e modo foto

**Pedidos dos filhotes (F9, F10):**
- **A cada manhã do jogo, um filhote pede um passeio:** “Quero ver um pinguim!”.
  - O pedido aparece na pista da Coruja e numa página nova do caderno, **“Passeios”**.
  - Se ela não fizer, **nada acontece**: no dia seguinte vem outro pedido. Sem acumular e sem culpa.
- **Como faz:**
  1. E no filhote, no Santuário: “Vamos passear?”. Ele vira a companhia dela, voando ao lado, como o amigo
     do “voar junto” (`companhia.js`).
  2. Ela leva o filhote até o lugar da entrada pedida.
  3. Lá, ele comemora e solta o primeiro poder. A página “Passeios” ganha um carimbo com o desenho da
     entrada.
  4. Ele volta para casa sozinho, ou fica com ela até ela dizer “Até logo”.
- **De onde vêm os pedidos:** das entradas do caderno que têm um lugar fixo no mapa (o campo `onde` de
  `dados.js`). Ficam de fora:
  - o céu (aba `ceu`: lua, estrelas e o resto);
  - as entradas da própria Ilha Misteriosa;
  - as entradas que ela ainda não descobriu. Nunca acontece com a Elis, porque a ilha só abre com 100%,
    mas o código precisa garantir.
- **O sorteio não é sorte:** sai do dia do jogo, sempre igual para o mesmo dia, e não repete a mesma
  entrada até passar por todas.
- **Nada de estrela nova.** As 100 estrelas são proibidas de mudar (teste de ouro). A recompensa é o
  carimbo e a alegria do filhote.

**Modo foto (F11):**
- A tecla **F** (livre hoje) esconde a interface por um instante e salva a tela em PNG na pasta
  Downloads: `ilhas-dos-dragoes-2026-12-20-1532.png`.
- Um clarão branco curto e o aviso “Foto salva!” confirmam.
- No cartão final, o botão **Tirar foto** faz o mesmo.
- **Sem galeria dentro do jogo:** o espaço do jogo salvo no navegador é pequeno para imagens.

### 2.7 Os níveis (os mesmos 3)

| O quê | Passeio | Aventura | Desafio (o da Elis) |
|---|---|---|---|
| Círculo de pouso | raio 8 m | raio 5 m | raio 3,5 m |
| Lição 2 (escada) | 3 anéis, pouca diferença de altura | 4 anéis | 4 anéis, com mais diferença de altura |
| Lição 3 (curvas) | 4 anéis, com seta | 6 anéis, com seta | 6 anéis; a Coruja diz o rumo do próximo, como nos anéis do dragão-nuvem (`amigos.js:1523`) |
| Grande voo | seta e marcador | seta e marcador | só quadrado e rumo por extenso |
| Pedidos | “O pinguim mora na Geleira” + marcador | quadrado + rumo | só o quadrado (“Quero ver um pinguim! Ele mora no G3.”) |

### 2.8 O que se aprende

| Habilidade | Onde |
|---|---|
| **EF04MA16**: descrever deslocamentos com mudanças de direção e sentido | lição 3 (rumo de cada anel), o grande voo e os pedidos (quadrado e rumo) |
| **EF04GE09**: usar os pontos cardeais | o grande voo (nordeste) e os pedidos |
| Revisão das 96 entradas | os pedidos fazem ela reler o caderno para lembrar onde mora cada coisa |
| “De verdade” novos | voo em V e como os filhotes de aves aprendem a voar (seção 9) |

### 2.9 Regras que continuam valendo

Valem todas as regras da seção 2.9 da proposta original:
- sem game over e sem relógio;
- um aviso por vez;
- tudo salvo sozinho;
- textos com 18 px ou mais;
- só texto;
- nada do que ela já tem muda de lugar;
- filhote nunca piora com o tempo.

E mais uma: **nada da Parte 3 tira a Elis da Ilha Misteriosa à força.** Ela pode largar uma lição no
meio, ir para outra ilha e voltar. Os filhotes esperam na praia.

---

## 3. O caderno

**Proposta (F12): 3 entradas novas na aba “Ilha Misteriosa”**, que passa de 26 para 29:

| Entrada | Quando | De verdade (a conferir, seção 9) |
|---|---|---|
| Primeiro voo | no fim da lição 1 | filhotes de aves treinam batendo as asas antes de voar de verdade |
| Voo em V | quando o bando forma o V | aves grandes migram em V para gastar menos força |
| Festa dos Filhotes | no fim da festa | — (a página mostra os 7 filhotes) |

**E uma página especial nova, “Passeios”**, como “Os ovos” e “Quem come quem”: uma grade com os 7
filhotes e os carimbos de cada um. Ela não conta no total da aba.

**Cuidado com a ordem:** se a Elis fechar a aba com 26 de 26 antes da Parte 3 entrar no ar, a aba
“descompleta” para 26 de 29. Hoje isso não acontece: ela está no capítulo 3, com 13 entradas da aba
ainda por descobrir. A alternativa é não criar entradas (F12).

---

## 4. Viabilidade técnica (medida no código)

| Assunto | Como está hoje | O que a Parte 3 pede |
|---|---|---|
| **Onde mora o código** | a expansão carrega em separado (Etapa 2A): `expansao.js`, `parte2.js`, `cena/ilha-parte2.js`; o principal só tem ganchos pela ponte | tudo novo no pedaço: `parte3.js` (lógica pura), `cena/ilha-parte3.js` (peças e cenas) e `bando.js` (fila e V, puro). O principal só ganha ganchos |
| **Jogo salvo** | versão 2. `ilha-nova-base.js:107` guarda o objeto `parte2` como veio, e `normalizarParte2` (no pedaço) confere os campos | um campo novo, `ilhaNova.parte3`: etapa, lições feitas, pedido do dia e carimbos. **O `ilha-nova-base.js` também precisa guardar o `parte3` cru**, senão uma versão antiga em cache apaga o progresso ao salvar. É o mesmo cuidado da P2 |
| **Seguir em fila e em V** | `companhia.js` segue o dragão dela num lugar ao lado, nunca entra no chão (`pisoSeguro`) e se teletransporta quando fica a mais de `DISTANCIA_TELEPORTE` | `bando.js` reaproveita essas regras para 7 filhotes: o rastro dela para a fila e posições fixas atrás dela para o V. Teste puro: nunca abaixo do chão, nunca dois filhotes no mesmo lugar e nunca preso em árvore (sem colisão, como a companhia) |
| **Anéis** | `ANEIS_DE_VENTO` e a regra de passar a até 6 m (`amigos.js:1492`); a peça `anelDeVento` (`cena/pecas.js`) | os mesmos, com os anéis em volta da Ilha Misteriosa. O anel dourado do “próximo” já existe |
| **Pouso no círculo** | o pouso acontece com Shift ou S a menos de 6 m/s (`voo.js`); o pouso suave novo está na branch `rajada-no-chao` | só uma checagem de lugar ao pousar. **A Parte 3 deve sair depois do pouso suave ir para a `main`** |
| **Limite de velocidade no V** | `passoDoVoo` não tem limite externo | um campo novo no contexto, `velocidadeMaxima`, usado só enquanto ela lidera o bando. Testes de voo existentes intactos |
| **Filhotes na tela** | inteiros até 16 m da câmera e **estátua** (1 malha) além disso (`DISTANCIA_ESTATUA_FILHOTE`, `cena/ilha-nova.js:25`); no Leve, sempre estátua. Hoje eles só existem na Ilha Misteriosa (`cena/ilha-nova.js` e `cena/ilha-parte2.js`) | no V, os filhotes ficam a até ~12 m dela, então quase sempre inteiros. **Com F6, os 7 também passam a morar no Santuário:** a cena do Santuário (`cena/amigos.js`) ganha os filhotes, em estátua até ela chegar a uns 16 m de cada um. **O custo de 7 filhotes inteiros voando e o do Santuário com 14 dragões ainda não foram medidos.** A Etapa 3A mede com `?medir` antes de tudo |
| **Chamadas de desenho** | tetos atuais: ≤ 260 perto da ilha e ≤ 330 nas cenas curtas. O Santuário com os 7 adultos já dá **256 chamadas e 604 mil triângulos** (`PLANO-J16-VISUAL.md`) | **F13 (decidido): ≤ 260 em voo e ≤ 330 no Santuário e na festa, no Bonito, medido no i3.** Com F6, o Santuário tem 14 dragões **para sempre**, não só na festa: é o pior caso do jogo inteiro. Ordem de corte: (1) filhotes em estátua, menos o que está perto dela ou o da vez na festa; (2) adultos em estátua, menos o pai ou a mãe da vez; (3) fogos com menos partículas. Medir no i3, no Bonito |
| **Festa** | `momentoDoFestival` (`jogo.js:503`): 50 s, com abertura, a vez de cada amigo, crescer e final; o cartão `#tela-festival` (`index.html:381`) | um roteiro próprio, no mesmo formato, para os 7 filhotes; o cartão ganha uma variante “Ilha Misteriosa” |
| **Pista da Coruja** | `textoDaPistaParte2` devolve `p2.fim` para sempre quando a Parte 2 termina | `textoDaPistaParte3` assume quando a Parte 2 termina. Depois do fim, mostra o pedido do dia |
| **Modo foto** | não existe; o caderno já fotografa cenas fixas (`foto: { tipo: 'cena', … }` em `dados.js`), mas é outra coisa | renderizar um quadro sem a interface e gerar o PNG no mesmo instante (`canvas.toBlob`). **Conferir a CSP** com `npm run conferir`, porque o download usa um endereço `blob:` |
| **Arte nova** | — | círculo de pouso, filhotes em V (os modelos de hoje, na pose de voo), efeitos do primeiro poder de cada filhote, cartão final, página “Passeios” com carimbos e o clarão da foto. **Referência R3 primeiro, feita e conferida pelo Claude**, em DOM/CSS para as telas |

---

## 5. Etapas previstas (esboço; o plano detalha)

| Etapa | O que entra | Termina em |
|---|---|---|
| **R3** | referência renderizada e conferida (Claude): círculo de pouso, anéis da escola em volta da ilha, o V em voo, a festa com os 14 dragões, cartão final, página “Passeios” e o aviso da foto. Critérios em px. **Feita em 2026-12-17:** [j16-expansao-r3/LEIA-ME.md](j16-expansao-r3/LEIA-ME.md) (18 capturas e o que ela mostrou para o plano) | capturas aprovadas pelo Diego |
| **3A · Base** | `parte3` no jogo salvo (e no `ilha-nova-base.js`), abertura na manhã seguinte, pista nova, conserto do `fimVisto`, `bando.js` com testes, **medida dos 7 filhotes inteiros com `?medir`** | testes e medida |
| **3B · Escola de voo** | as 3 lições, o círculo de pouso, o jeito de cada filhote e a entrada “Primeiro voo” | robô faz as 3 lições com a física do jogo, no Desafio |
| **3C · O grande voo** | formação em V, limite de velocidade, chegada e cena dos reencontros | robô leva o bando até o Santuário sem nenhum filhote ficar para trás |
| **3D · Festa e cartão** | roteiro da festa, primeiro poder de cada filhote, cartão final e “Dormir até a noite” | `?medir` na festa ≤ 330 chamadas no Bonito, ou ordem de corte aplicada |
| **3E · Pedidos** | sorteio por dia, companhia do filhote, página “Passeios” e carimbos | teste do sorteio: 30 dias sem repetir e sem entrada impossível |
| **3F · Modo foto** | tecla F, botão no cartão e aviso | `npm run conferir` sem violação de CSP |
| **3G · Fechamento** | desempenho no i3, **tirar o `?medir`** (combinado em `PLANO-J16-EXPANSAO.md`: “Tirar na última etapa da Parte 3”), robô do jogo inteiro e `MELHORIAS.md` | aceite do Diego para ir à `main`, sem validação com a Elis (F14) |

---

## 6. Outras ideias que avaliei

| Ideia | Por que não é a recomendação |
|---|---|
| Os filhotes crescem (jovem, depois adulto) | o tamanho e a malha mudam, e com 14 dragões no Santuário o desempenho piora. Fica para depois, se ela pedir |
| Corrida de anéis contra os filhotes | é relógio contra ela, e a regra 1.1 da J16 proíbe |
| Os 7 filhotes seguindo a Elis o tempo todo, pelo mapa inteiro | pesa demais fora da ilha e cansa (7 vozes). Por isso o passeio é com 1 filhote (F9) |
| Um álbum de fotos dentro do jogo | o `localStorage` tem uns 5 MB, e uma foto tem uns 500 kB a 2 MB. Daria para pouquíssimas fotos |
| Começar o Além da névoa logo em seguida, dentro da Parte 3 | muda a grade do mapa (A–L) e é outra proposta (X1). A Parte 3 fecha a Ilha Misteriosa primeiro |

---

## 7. Riscos

| Risco | Como reduzir |
|---|---|
| Pesa demais no Santuário (14 dragões o tempo todo, F6) e na festa (mais os fogos) | medir na 3A antes de construir; filhotes do Santuário em estátua até ela chegar perto; ordem de corte da seção 4; teto de 330 chamadas (F13) |
| A Ilha Misteriosa parece vazia sem os filhotes (F6) | a visita diária de cada filhote ao seu canto (seção 2.5) |
| Sem validação com a Elis (F14), algo difícil demais passa | os robôs das etapas jogam no Desafio, com a física do jogo; a lição 1 aumenta o círculo depois de 3 tentativas (risco da lição 1, nesta tabela) |
| Um filhote fica preso no terreno ou some | `bando.js` puro, com teste de 2.000 passos aleatórios (como o teste de voo de hoje), teletransporte quando fica longe e sem colisão com árvore |
| A lição 1 frustra (círculo pequeno no Desafio) | o pouso suave vai antes; se ela errar 3 vezes, o círculo cresce para o tamanho da Aventura, sem aviso de erro |
| Falas atropeladas, com 7 filhotes falando | todas pela fila de falas que já existe; no máximo 1 fala de filhote a cada 6 s durante o voo |
| Pedido impossível (entrada sem lugar fixo, só de noite ou dentro de segredo fechado) | filtro com teste que passa por todas as 96 entradas; as que aparecem só de noite entram só em pedido noturno, ou ficam de fora |
| Versão antiga em cache apaga o `parte3` | o `ilha-nova-base.js` guarda o objeto cru, como faz com o `parte2` (seção 4) |
| A aba do caderno “descompleta” (F12) | as entradas novas entram antes de ela fechar a aba, ou F12 = sem entradas novas |
| O robô do teste fica sensível demais (como o da 2E nesta semana) | robôs da Parte 3 com rota em pontos de passagem e folga de chegada; nunca medir pela posição exata |

---

## 8. Decisões para o Diego

### 8.1 Decididas em 2026-12-17

| # | Decisão |
|---|---|
| F1 | **Abre na manhã seguinte ao 7.º nome**, com a Coruja chamando. |
| F2 | **Nenhum amigo adulto na escola:** os filhotes são a companhia. |
| F3 | **3 lições:** decolar e pousar; subir e descer; curvas. |
| F4 | **Fila nas lições e V no grande voo.** |
| F5 | **No máximo 24 m/s e sem Rajada**, só enquanto ela lidera o bando. |
| F6 | **Os filhotes moram no Santuário, com os pais**, depois da festa. *(Contra a recomendação. Consequências: seções 2.5, 4 e 7.)* |
| F7 | **A festa é de noite**; se ela chegar de dia, “Dormir até a noite”. |
| F8 | **Cartão final completo:** os 7 filhotes com nome e dia, dias na ilha, a aba do caderno e o botão Tirar foto. |
| F9 | **1 filhote por vez** no passeio. |
| F10 | **1 pedido por dia do jogo, opcional e sem acumular**, com carimbo na página “Passeios”. |
| F11 | **Modo foto pela tecla F e pelo botão do cartão**; o PNG vai para Downloads. |
| F12 | **3 entradas novas** (Primeiro voo, Voo em V e Festa dos Filhotes): a aba vai de 26 para 29. |
| F13 | **≤ 260 chamadas em voo e ≤ 330 no Santuário e na festa**, no Bonito, medido no i3. |
| F14 | **Sem validação com a Elis.** Vai para a `main` com o aceite do Diego, como nas Partes 1 e 2. *(Contra a recomendação.)* |

**Perguntas da seção 1 para a Elis:** continuam abertas e podem ser respondidas até o plano. Sem
resposta, o executor usa o jeito de cada filhote da seção 2.3.

### 8.2 As opções, como foram propostas

| # | Pergunta | Recomendação | Alternativa |
|---|---|---|---|
| F1 | Quando a Parte 3 abre? | **Na manhã seguinte ao 7.º nome**, com a Coruja chamando | logo depois do 7.º nome, sem dormir |
| F2 | Algum amigo adulto acompanha a escola? | **Não: os filhotes são a companhia.** Os pais ficam no Santuário | o amigo da vez assiste da praia |
| F3 | Quantas lições? | **3** (decolar e pousar, subir e descer, curvas) | 2 (juntar subir, descer e curvas) |
| F4 | Como eles seguem? | **Em fila nas lições, em V no grande voo** | em V o tempo todo |
| F5 | Velocidade ao liderar o bando | **No máximo 24 m/s, sem Rajada**, só enquanto lidera | sem limite; os filhotes se teletransportam se ficarem longe |
| F6 | Onde os filhotes moram depois da festa? | **Na Ilha Misteriosa**, como hoje | no Santuário, com os pais (mais peso no lugar que já é o mais pesado) |
| F7 | Quando é a festa? | **De noite**; se ela chegar de dia, “Dormir até a noite” | na hora, de dia ou de noite |
| F8 | O que vai no cartão final? | **Os 7 filhotes com nome e dia, dias na ilha, a aba do caderno e o botão Tirar foto** | só o texto e os filhotes |
| F9 | Passeio com quantos filhotes? | **1 por vez** | até 2 (a proposta original dizia 2; pesa mais e duplica falas) |
| F10 | Pedidos | **1 por dia do jogo, opcional, sem acumular**, com carimbo na página “Passeios” | só quando ela pede (E no filhote) |
| F11 | Modo foto | **Tecla F e botão no cartão; o PNG vai para Downloads** | só o botão no cartão |
| F12 | Entradas novas no caderno | **3 (Primeiro voo, Voo em V, Festa dos Filhotes)**, de 26 para 29 | nenhuma (a aba fica em 26) |
| F13 | Orçamento | **≤ 260 chamadas em voo e ≤ 330 na festa, no Bonito**, medido no i3 | subir para 360 na festa, se o i3 aguentar |
| F14 | Validação com a Elis | **Uma validação X-3 antes da `main`**: é o fim da história, e vale ver a reação dela. As X-1 e X-2 foram dispensadas | dispensar, como nas Partes 1 e 2 |

---

## 9. Fatos a conferir antes do plano de execução

Estes fatos estão no texto acima. O plano só usa a versão conferida em fonte:
- **Voo em V:** aves grandes (gansos, íbis e pelicanos) voam em V e aproveitam o ar que sobe da asa da
  que vai na frente. Há um estudo com íbis que mediu isso com GPS (Nature, 2014).
- **Filhotes aprendendo a voar:** filhotes de aves fortalecem as asas batendo-as no ninho antes do
  primeiro voo, e muitos pais incentivam de longe.
- **Formação e revezamento:** as aves trocam de lugar na ponta do V ao longo da viagem (conferir se vale
  para as espécies citadas).

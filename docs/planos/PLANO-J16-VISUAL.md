# Plano de Implementação — J16: visual novo do dragão e das ilhas

> Pedido do Diego (2026-12-02): o jogo é um sucesso com a Elis e roda muito bem no computador dela
> (i3 com 8 GB). Dá para gastar um pouco desse desempenho numa **melhoria visual geral no dragão e na
> ilha**.
>
> **Este é o documento de execução.** Ele complementa o
> [plano J16](PLANO-J16-ILHAS-DOS-DRAGOES.md): o protocolo do executor (seção 3 de lá) e os critérios
> comuns (seção 5 de lá) valem aqui inteiros.
>
> **A direção de arte não está só em texto.** Ela está pronta, rodando com os módulos do próprio jogo, em
> [`j16-visual-referencia/`](j16-visual-referencia/). Comece pela folha
> [`antes-e-depois.jpg`](j16-visual-referencia/capturas/antes-e-depois.jpg).
>
> **Aprovado pelo Diego em 2026-12-02** (V1 a V4, na seção 1). Antes da Fase B, falta a Elis ver o dragão novo.

---

## 1. Resumo para o Diego

| O que incomoda hoje | O que muda | Etapa |
|---|---|---|
| O dragão é feito de bolas empilhadas. Na câmera do jogo, por trás, a cabeça é uma bola lisa | Uma pele só, com escamas, barriga em placas, crista nas costas, chifres em V, franja na bochecha, asa com curva de vela e olho redondo | B1, B2 |
| O chão é vazio, com triângulos enormes | Capim e florzinhas em volta dela, que balançam no vento e abrem quando o dragão pisa | A4 |
| A beira da grama e da areia é em zigue-zague | Cores que se misturam; só a rocha inclinada continua facetada | A2 |
| O mar é liso | Espuma que vai e volta na margem, ondinhas e brilho do sol | A3 |
| Há uma faixa branca dura no horizonte, as nuvens são cinza por baixo e as árvores ficam paradas | O céu encontra o mar, as nuvens ficam fofas, as copas têm luz de bola e balançam | A1 |

**O que não muda:** o relevo, os lugares, as estrelas, os bichos, as poses, os nomes, as cores que ela
escolheu, os enfeites ganhos, as colisões e o jogo salvo. O dragão dela tem de continuar sendo **o dragão
dela**: mesma cara, mesmas cores, mesmo tamanho.

### Decisões do Diego

| # | Pergunta | Recomendação | Decisão |
|---|---|---|---|
| V1 | O estilo das capturas está aprovado? | Olhar `antes-e-depois.jpg`, `perto`, `idades` e `especies` | Sim, 2026-12-02 |
| V2 | A Elis vê o dragão novo antes? | Sim, mostrar a captura `idades-depois.jpg` a ela. O dragão é dela, e a mudança de aparência pode estranhar. Se ela preferir o de hoje, a Fase A (ilhas) segue sozinha | Sim: ela vê `idades-depois.jpg` antes da Fase B (falta mostrar) |
| V3 | O JS do jogo pode passar de 130 para 140 kB gzip? | Sim. Hoje são 125,0; a referência inteira soma 11 kB e parte do código velho sai. Deve parar perto de 133 | Sim, 2026-12-02 |
| V4 | Ordem | Ilhas primeiro (Fase A), depois o dragão (Fase B), cada fase numa validação no computador da Elis | Ilhas primeiro, 2026-12-02 |

---

## 2. A referência

Com `npm run dev`:
`http://localhost:5173/docs/planos/j16-visual-referencia/?vista=voo` (junte `&antes` para ver o de hoje e
`&parado` para congelar).

| Vista | O que conferir | Capturas |
|---|---|---|
| `voo` | a câmera que ela mais vê | `voo-antes.jpg`, `voo-depois.jpg` |
| `chao` | capim e dragão andando | `chao-*.jpg` |
| `costas`, `perto` | pele, asa, crista, olho, barriga | `costas-*.jpg`, `perto-*.jpg` |
| `idades` | filhote, jovem e adulto | `idades-*.jpg` |
| `especies` | os 7 amigos com a pele nova | `especies-*.jpg` |
| `praia` | espuma, areia molhada, fundo | `praia-*.jpg` |
| `floresta` | copas, flores, chão misturado | `floresta-*.jpg` |

| Arquivo | Vai para | Serve a |
|---|---|---|
| `ceu-e-copas.js` | `cena/ceu.js`, `cena/espalhar.js` | A1 |
| `chao-suave.js` | `cena/terreno-dados.js`, `cena/terreno.js` | A2 |
| `agua-viva.js` | `cena/agua.js` | A3 |
| `relva.js` | `cena/relva.js` (novo) | A4 |
| `dragao-pele.js` | `cena/dragao-pele.js` (novo) | B1, B2 |

**A referência é o alvo visual, não o código pronto.** Ela só mostra o dia, com o tempo parado. Cada etapa
diz o que falta para valer no jogo: noite, modo Leve, mergulho, troca de cores e trabalho por quadro.

### Números medidos

Mac M1, 1366 × 768, Normal, quadro completo com a espera da placa de vídeo:

| Vista | Hoje | Proposta | Triângulos (hoje → proposta) |
|---|---|---|---|
| voo | 5,9 ms | 7,4 ms | 426 → 481 mil |
| chao | 5,1 ms | 7,5 ms | 277 → 333 mil |
| praia | 5,1 ms | 7,2 ms | 291 → 283 mil |
| floresta | 5,6 ms | 8,0 ms | 438 → 491 mil |

- O quadro fica de **25 % a 47 % mais caro**. No computador da Elis ninguém mediu ainda: “está ótimo” não
  diz quanta folga há, nem se o modo Automático já caiu para o Leve lá. É a primeira coisa da Etapa 0.
- As chamadas da referência (até 325) estão infladas, porque o chão dela não é junto por setor. No jogo, o
  aumento esperado é de +2 (capim e flores) e +1 por dragão em cada passada.
- **Dragão adulto:** 27 malhas e 12,1 mil triângulos → 28 malhas e 13,9 mil. Cabe no limite (30 e 20 mil).

**Orçamento novo** (troca a tabela 2.4 do plano J16, na vista `jogo`, Normal): chamadas ≤ 230, triângulos
≤ 500 mil, JS ≤ 140 kB gzip (V3) e **nenhum trabalho de CPU acima de 4 ms num quadro** por causa do
visual. O Leve não pode ficar mais caro do que é hoje.

---

## 3. Etapas

Regras para todas:
- Branch `j16-visual`, criada da `main`. Um commit por etapa: `J16 visual — Etapa <id>: …`. Nunca mesclar
  nem enviar sem o Diego.
- Ao terminar: `npm test`, `npm run typecheck` e `npm run build` com a saída colada; `?medir` antes e
  depois; console limpo; capturas do jogo ao lado das da referência. Depois, **parar e esperar o ok**.
- O teste de ouro **não pode ser regravado**: nenhuma etapa muda posição de nada.
- Nada de imagem, modelo ou dependência nova.

### Etapa 0 — Medir no computador da Elis

1. Na pausa do jogo, anotar qual qualidade está escolhida (Automático, Leve, Normal ou Bonito) e se
   alguma vez apareceu “Deixei o jogo mais leve para rodar melhor”.
2. Criar a branch e fazer o `?medir` valer também no build de *preview*, para o Diego medir no i3. Ele só
   escreve números no console e não mexe no jogo. Os testes que garantem que as opções de inspeção só valem
   em DEV precisam dessa exceção explícita, e ela **sai na Etapa C1**.
3. Anotar a média de ms em 1 minuto de voo na Ilha do Ninho, na Floresta e na Lagoa.

**Aceite:**
- [x] `?medir` vale no jogo publicado: números na tela a cada 5 s (quadros por segundo, contas, % de quadros
  acima de 22 ms, modo). É a única opção lida fora do DEV, e o teste garante.
- [ ] Números do i3 anotados aqui (falta o Diego).
- [ ] Se a média já passar de 14 ms no Normal, a ordem muda: o capim (A4) entra só no Bonito.

### Fase A — As ilhas

#### Etapa A1 — Céu, nuvens e copas

1. **Céu** (`cena/ceu.js`): o domo escreve a cor linear direto na tela. A névoa passa pelo sRGB, e por isso o
   mesmo `0xcdebff` aparece azul no céu e quase branco no mar. Use o fragment shader da referência, com
   `colorspace_fragment` e **sem** `tonemapping_fragment`: o three aplica a névoa depois do tom. (A
   referência tinha o tom, e sobrava um degrau fraco.)
2. Com a conversão certa, **todas as faixas do dia clareiam**. Ajuste `topo`, `horizonte` e `baixo` das 4
   entradas de `CEU`, não só do dia. `atualizarTempo()` reescreve os três uniforms a cada quadro, então
   mudar o uniform não adianta: mude a tabela. Dia: topo `0x1a72e6`, horizonte `0xc6e9ff`. A noite tem de
   continuar escura o bastante para as 1.600 estrelas, o Cruzeiro do Sul e a Lua.
3. `uSol` acompanha `dirSol`. O brilho em volta do sol some à noite, com o peso que já apaga `astro`.
4. **Nuvens:** `mergeVertices`, normais suaves e o brilho novo. `atualizarTempo()` também muda a cor e o
   brilho delas à noite: confira.
5. **Copas** (`cena/espalhar.js`): `melhorarCopas(instancias)`. Os materiais são compartilhados com peças
   dos lugares (`mat()` tem cache). Por isso o balanço fica dentro de `#ifdef USE_INSTANCING`.
6. No Leve e com **movimento reduzido**, `uTempo` fica parado.

**Aceite:**
- [x] Capturas às 6h, 9h, 17h e 21h, hoje e depois. Sem faixa no horizonte em nenhuma.
- [x] As entradas de Céu do caderno continuam sendo descobertas (testes do céu verdes).
- [x] Nenhum triângulo a mais.

**Feito e aprovado em 2026-12-02.** Folha do jogo, antes e depois, às 6h, 9h, 17h30 e 21h:
[`jogo-a1.jpg`](j16-visual-referencia/capturas/jogo-a1.jpg). Chamadas e triângulos iguais aos de antes nas 13
vistas conferidas; JS em 126,2 kB. Os materiais das copas são **cópias** (`melhorarCopas`), em vez do
`#ifdef`: assim as peças dos lugares não mudam. As copas não se mexem no Leve. A nuvem de chuva também
ficou macia e mais clara. Na referência, `?antes` já mostra o céu e as copas novas: o visual antigo fica nas
capturas.

#### Etapa A2 — O chão macio

1. `dadosDoPedaco` passa a devolver `posicoes`, `normais`, `cores` e `indices` por ponto, como
   `dadosDoPedacoSuave`. `reconstruirSetor` junta os pedaços somando o deslocamento dos índices. Use
   `Uint32Array`.
2. **A diagonal dos triângulos é a mesma de hoje.** `alturaDaMalha` (rios, fita-guia e capim) repete essa
   diagonal; trocada, os rios afundam.
3. **Custo:** cada pedaço de 100 m leva 1,0 ms hoje e 2,5 ms na referência, porque ela chama
   `alturaDoTerreno` 5 vezes por ponto. No jogo, calcule **uma** grade de alturas com uma fileira a mais em
   cada lado e tire as normais dela. Meta: ≤ 1,5 ms. O limite de 2 pedaços por quadro continua.
4. A fileira a mais usa o **mesmo passo** do pedaço. Na divisa entre níveis de detalhe a luz pode diferir um
   pouco: confira a divisa dos 250 m numa captura.
5. A areia molhada e as manchas ficam no shader.
6. **Testes que olham a malha** (`ilhas-dos-dragoes-terreno.test.js`) contam 3 vértices por triângulo: mude
   o teste para ler os índices, com as mesmas conferências de altura.

**Aceite:**
- [x] Capturas `voo`, `praia`, `floresta`, vulcão, gelo e cânion. As faixas do cânion e a neve continuam
  reconhecíveis.
- [x] Nenhum rio, marco, flor ou pé afundado nem flutuando (`?vista=` de cada ilha).
- [x] Tempo de `dadosDoPedaco` na revisão.

**Feito e aprovado em 2026-12-02.** Folha: [`jogo-a2.jpg`](j16-visual-referencia/capturas/jogo-a2.jpg).
- Pedaço de 100 m com passo 4: 0,89 → 0,72 ms. A inclinação sai da própria grade, e na beira usa sempre ±4 m:
  os pontos divididos têm a mesma luz e a mesma cor em qualquer nível de detalhe (teste).
- `alturaDaMalha` fica com a **mais alta** das duas diagonais, então os rios não dependem da diagonal exata
  (o passo 2 exagerava).
- Quadro no M1: até +1 ms no Normal e **+0,4 ms no Leve**, sem as manchas. O Leve devia ficar igual: rever
  na C1 se o computador da Elis estiver nele.

#### Etapa A3 — O mar vivo

1. `cena/agua.js` passa a usar o shader da referência. A profundidade vem de **uma textura** de 512 × 512
   feita uma vez (190 ms no M1). Faça-a na tela de carregamento, em fatias por quadro, para não travar.
2. Sai `recalcularProfundidade()`, que hoje recalcula 19.881 alturas a cada 10 m de voo. É um ganho.
3. **Ligar o que a referência não tem:** `atualizarNoite` (raso e fundo), `uHorizonte` igual à cor da névoa
   em qualquer hora, `aplicarQualidade` (no Leve, sem onda no vértice, sem marola e sem ondinhas; a
   espuma da margem fica) e a saia do mar com o mesmo material.
4. **Por baixo** (mergulho): a normal da marola aponta sempre para cima. Vista do fundo, ela precisa
   inverter com `gl_FrontFacing`. Na referência esse trecho está neutro (`1.0 : 1.0`).
5. O Lago Congelado, os rios e a cachoeira não usam este material: não mexa neles.

**Aceite:**
- [x] Capturas `praia`, `?vista=lagoa`, `?vista=mergulho` e noite.
- [x] Voando a 48 m/s sobre o mar por 20 s, nenhum quadro acima de 4 ms de JavaScript por causa da água.
- [x] O contorno da espuma acompanha a margem nas 6 ilhas, sem “degrau”.

**Feito em 2026-12-02, aguardando o ok do Diego.** Folha:
[`jogo-a3.jpg`](j16-visual-referencia/capturas/jogo-a3.jpg).
- O mapa da profundidade pula o mar além de 1,25 × o raio das ilhas. Os blocos a menos de 320 m ficam prontos
  antes do primeiro quadro; o resto entra aos poucos, cerca de 3 ms por quadro.
- Voo de 12 s em Rajada: o pior 1 % dos quadros caiu de **30 para 7 ms** de contas (era
  `recalcularProfundidade`). Sobra um quadro isolado de 28 ms, que não foi investigado.
- Quadro no M1: até +0,9 ms no Normal e igual no Leve. JS em 127,9 kB.
- Diferenças da referência: as marolas são entortadas pelas manchas (eram listras retas contra o Sol), o
  reflexo do horizonte caiu de 0,24 para 0,14 (o mar do entardecer ficava marrom) e a superfície vista do
  fundo inverte a normal.

#### Etapa A4 — Capim e flores

1. `cena/relva.js`: 2 `InstancedMesh` (até 4.600 tufos e 420 flores) num raio de 42 m do dragão.
2. **A referência refaz tudo de uma vez: 27 ms. Isso trava.** No jogo, divida o chão em quadras de 8 m,
   guarde as já calculadas e calcule no máximo o que cabe em **2 ms por quadro**, começando pelas mais
   perto. O encolhimento na borda, que já está no shader, esconde a chegada das novas.
3. **Onde não nasce:** dentro de `plano` dos `LUGARES` (Ninho, Relógio de Sol, Campo de Pouso, Lago), a
   menos de 1 m de um tronco ou pedra (`obstaculosPerto`), nas fitas dos rios e nos objetos de segredo.
   Nada que se descobre pode ficar tapado: bichos pequenos, plantas do caderno e ✨ ganham 1,5 m limpos.
4. A posição sai da quadra, com `criarSorteio`. A mesma quadra dá sempre o mesmo capim.
5. Nas **Ilhas do Céu** o capim usa `topoDaIlhaDoCeu`.
6. Some acima de 34 m de altura. No Leve, não existe. Com movimento reduzido, fica parado.
7. Não faz sombra, só recebe.

**Aceite:**
- [x] Capturas `chao`, `voo`, `floresta` e uma Ilha do Céu.
- [x] Teste: a mesma quadra gera as mesmas posições; nenhuma posição cai num lugar proibido do passo 3.
- [x] Todos os bichos e plantas do caderno continuam visíveis (as fotos do caderno numa folha só, antes e
  depois).
- [x] Nenhum quadro acima de 4 ms por causa do capim, a pé e em Rajada baixa.

**Feito em 2026-12-13, aguardando o ok do Diego.** Folhas:
[`jogo-a4.jpg`](j16-visual-referencia/capturas/jogo-a4.jpg) (jogo × referência, Ilha do Céu e Leve) e
[`jogo-a4-caderno.jpg`](j16-visual-referencia/capturas/jogo-a4-caderno.jpg) (10 itens do caderno em solo verde, Leve × Normal).
- Quadras de 8 m (`7×7` pontos determinísticos, cache até 600 quadras) com orçamento de `1,2 ms` por quadro: no Chrome headless, `relva.atualizar` fez **0,14 ms** de média (**2,0 ms** máx) a pé e **0,63 ms** de média (**1,7 ms** máx) em Rajada (48 m/s).
- Vista `?vista=jogo` (`?medir` / captura): **207–210 chamadas**, **319,7–385,9 mil triângulos** no Normal (**157 chamadas**, **233,3 mil triângulos** no Leve). JS em **131,84 kB** gzip.
- Grade espacial de áreas proibidas cobre `LUGARES` com `plano`, troncos/pedras de `obstaculosPerto` (pulando `ilhaDoCeu`), fitas dos rios/cachoeira, segredos no chão, bichos pequenos (base e trajeto), plantas do caderno e estrelas perto do chão.
- Os 5 testes em `tests/ilhas-dos-dragoes-relva.test.js` provam determinismo, zonas proibidas, Ilhas do Céu (`topoDaIlhaDoCeu`), corte acima de 34 m, modo Leve, movimento reduzido e orçamento incremental. Falta medir o tempo de placa de vídeo no i3 (Validação V-A).

**Revisão da Etapa A4 (2026-12-13).** Jogando no Chrome sem janela (andar, decolar, Rajada, subir), sem
nenhum erro no console, `relva.atualizar` ficou em 0,7 a 1,5 ms de média, com máximo de 1,9 ms. Corrigido:
- **As pegadas do Faro sumiam no capim.** Elas ficam rente ao chão, e do 3.º passo em diante o capim as
  cobria; no Leve a trilha aparecia inteira. Agora `efeitos.trilhaDoFaro()` diz onde estão as pegadas, e o
  shader do capim encolhe os tufos a menos de 1,3 a 2,1 m dessa linha. Fica um caminho amassado até o alvo,
  sem custo de CPU. Folha: [`jogo-a4-faro.jpg`](j16-visual-referencia/capturas/jogo-a4-faro.jpg)
  (Leve, capim antes e capim depois).
- **Capim e flores usam o mesmo programa de shader.** O three reconhece o programa pelo texto do
  `onBeforeCompile`, que era igual nos dois. Por isso o `clarear` (só do capim) valia também para as flores,
  dependendo de quem compilava primeiro. Agora os dois usam o mesmo material, e há um teste para isso. As
  flores continuam ×1,35, como na referência; a captura `chao` saiu igual pixel a pixel.
- O cache de quadras jogava fora a quadra **guardada** há mais tempo, mesmo se ainda estivesse na tela.
  Agora joga fora a **usada** há mais tempo.
- O teste de 4 ms mede tempo de relógio e falhou uma vez com a suíte inteira rodando. Agora pode repetir
  até 2 vezes.
- Conferido por script: nenhuma entrada do caderno em ponto fixo, de qualquer aba, nem planta espalhada, tem
  tufo a menos de 1,5 m. As exceções são o beija-flor e o vaga-lume, que voam, e o dragão-nuvem, que é maior
  que o capim.

Para o Diego olhar:
- Os 18 `LUGARES` com `plano` ficam sem capim, não só os 4 do passo 3: também os 6 mirantes, a Casa da
  Coruja, a Árvore Oca e o Círculo de Cogumelos (raio de 7 a 14 m). Fica uma clareira. Se preferir capim
  nesses lugares, basta tirá-los da lista.
- Na vista `floresta` são **512 mil triângulos**, acima do teto de 500 mil, que vale para a vista `jogo`
  (lá são 386 mil). Medir no i3 na V-A; se pesar, use a ordem de corte de lá.
- A pé, as flores chegam ao teto de 420. As de longe somem primeiro, porque as quadras vão da mais perto
  para a mais longe.

> **Validação V-A:** preview no computador da Elis, com os números da Etapa 0 repetidos. Se a média passar
> de 18 ms no Normal, corte nesta ordem: tufos pela metade, raio de 30 m, marola fina do mar.

### Fase B — O dragão

#### Etapa B1 — O dragão dela

1. `cena/dragao-pele.js` com `vestirDragao` (antes de `juntarDragao`) e `acabarDragao` (depois). Crie **uma**
   função `montarDragao(opcoes)` que faça os passos na ordem certa e troque por ela **todas** as montagens:
   `tela.js` (3), `cena/retratos.js` e `cena/amigos.js`. Fora delas ninguém chama `criarDragao` direto.
2. A pele é um `SkinnedMesh` preso aos **mesmos nós** que `aplicarPose` já mexe, e fica em `partes.escala`,
   fora dos nós que `juntarDragao` junta. Nenhuma pose muda.
3. **Ligar o que a referência não tem:**
   - `atualizarCoresDragao`: a pele usa `uCorpo` e `uBarriga` (`material.userData.cores`). Sem isso, trocar a
     cor no Armário pinta só a cabeça e as pernas.
   - A luz própria da asa (`M.asa.emissive`) também muda com a cor dela: grave-a pelo papel `asa`.
   - `definirBrilhoLua`: a pele precisa de `uBrilhoLua` em `material.userData`.
   - Ao trocar de idade, descarte a geometria, o material e o `skeleton` da pele antiga.
   - `suavizarTrocaDePose` continua depois de `aplicarPose`.
4. **Os 10 enfeites nas 3 idades.** Os chifres, a crista e o pescoço mudaram de forma: confira chapéu,
   coroas, óculos, lenço, cachecol e mochila. `asas-arco-iris` desenha por cima da asa plana antiga e precisa
   usar a mesma curva (`velaDaAsa`).
5. A boca não se move. O fogo sai dela, e os testes do sopro conferem.
6. As colisões e o alcance das estrelas não mudam: `CORPO_DO_DRAGAO` e `ALCANCE_DA_ESTRELA` ficam iguais.

**Aceite:**
- [x] Capturas `costas`, `perto` e `idades` iguais às da referência.
- [x] Folha com 10 enfeites × 3 idades, sem nada atravessado nem flutuando.
- [x] Folha com as 12 cores de corpo: as escamas aparecem na mais clara e na mais escura.
- [x] Todas as poses (parado, andando, sentado, feliz, voando, planando, soprando, carregando), de lado,
  sem dobra nem buraco na pele.
- [x] ≤ 30 malhas e ≤ 20 mil triângulos, nas 3 idades.

**Feito em 2026-12-13, aguardando o ok do Diego.** Folhas:
[`jogo-b1.jpg`](j16-visual-referencia/capturas/jogo-b1.jpg) (`costas`, `perto` e `idades` × referência),
[`jogo-b1-enfeites.jpg`](j16-visual-referencia/capturas/jogo-b1-enfeites.jpg) (10 enfeites × 3 idades),
[`jogo-b1-cores.jpg`](j16-visual-referencia/capturas/jogo-b1-cores.jpg) (12 cores da `PALETA`) e
[`jogo-b1-poses.jpg`](j16-visual-referencia/capturas/jogo-b1-poses.jpg) (8 poses vistas de lado).
- `Games/ilhas-dos-dragoes/cena/dragao-pele.js` com `vestirDragao`, `acabarDragao`, `montarDragao`, `descartarDragao` e `estatuaDoDragao`; todas as 5 montagens trocadas (`tela.js`, `cena/retratos.js`, `cena/amigos.js`), comprovado por teste.
- `atualizarCoresDragao` atualiza `uCorpo`, `uBarriga` e `color` + `aEmissive` das asas (`papel === 'asa'`); `definirBrilhoLua` atualiza `uBrilhoLua` na pele e nas malhas juntadas.
- `enfeites.js` (idêntico na referência, teste verde) ajustado com `peleArcoIrisVelas` para acompanhar a curva das velas de `velaDaAsa`, golas de `lenco`/`cachecol` para o pescoço novo e altura da `mochila`.
- Testes em `tests/ilhas-dos-dragoes-dragao.test.js` (8/8 verdes): ≤ 30 malhas e ≤ 20 mil triângulos nas 8 espécies × 3 idades (olho otimizado em `trocarOlho` para manter `nuvem` jovem/filhote dentro do teto), `boca` na mesma posição mundial nas 8 poses × 3 idades, e testes de sopro (`tests/ilhas-dos-dragoes-voo-suave.test.js`) verdes.
- Vista `?vista=jogo&estado=demo&medir`: **221 chamadas**, **387.006 triângulos** no Normal (**170 chamadas**, **236.960 triângulos** no Leve), console sem erros. JS em **137,54 kB** gzip.

**Revisão da Etapa B1 (2026-12-13).** Joguei no Chrome sem janela, de dia e de noite, troquei cor e idade
várias vezes e comparei com o jogo de antes da B1. Trocar a cor pinta a pele, crescer não deixa pele velha
na cena, o enfeite volta depois de crescer e o console fica limpo. Corrigido:
- **À noite o dragão ficava claro e o poder da Lua quase não fazia diferença.** A luz própria (×0,10) e o
  contorno da pele e da cabeça valiam igual de dia e de noite; a referência só mostra o dia. Agora os dois
  seguem a luz do dia (`definirLuzDoDia(1 - fatorNoite)`, de 1 de dia a 0,2 à noite), e a Lua, a barriga do
  dragão-brasa e as pintas do dragão-lua continuam acesas. De dia nada muda. Folha:
  [`jogo-b1-noite.jpg`](j16-visual-referencia/capturas/jogo-b1-noite.jpg) (antes da B1, B1 e revisão; sem e
  com a Lua).
- As fotos do caderno ficam guardadas: o dragão sai nelas com a luz da hora da foto (estúdio = dia), não com
  a hora em que ela abriu o caderno.
- **As estátuas do Santuário saíam facetadas.** `estatuaDoDragao` tirava o índice da pele antes de calcular
  as normais, e cada triângulo ficava com a sua. Agora a pele da estátua é lisa como a do dragão vivo, com
  teste (o código antigo deixava 3.841 normais quebradas).
- Teste novo: `tests/ilhas-dos-dragoes-luz-do-dia.test.js`. 1.032 testes, typecheck e build ok; JS em
  **137,97 kB** gzip.

Para o Diego olhar:
- **Chapéu:** os chifres novos, abertos em V, atravessam a aba do chapéu (os antigos ficavam escondidos
  debaixo dele). Lê-se como “chifres passando por furos do chapéu”. Se incomodar, a mudança é de arte: vai
  primeiro para a referência (chapéu mais alto ou com furos).
- As capturas `perto` e `costas` do jogo saíram sem capim, porque nas vistas fixas o capim segue o dragão
  dela, que não existe ali. No jogo o capim aparece normalmente.

#### Etapa B2 — Os amigos

1. Os 7 amigos com a pele nova (captura `especies`). As formas próprias ficam: galhos, cristais, bigode,
   nuvem, lua e as pontas da cauda.
2. **O que a pele cobriu e precisa voltar:** a barriga acesa do dragão-brasa (`brilhoBarriga`) e o brilho
   azul do dragão-lua (`pintasQueBrilham`) eram do material antigo. As pintas continuam, porque são peças à
   parte: confira se não ficaram enterradas.
3. Retratos do caderno, Santuário e Festival com os dragões novos.

**Aceite:**
- [x] Capturas `especies`, `?vista=santuario` e o Festival (na vez de cada amigo).
- [x] As 8 fotos da aba Dragões numa folha só.
- [x] `?medir` no Santuário, com os 7 amigos juntos: é o pior caso.

**Feito em 2026-12-13, aguardando o ok do Diego.** Folhas:
[`jogo-b2-amigos.jpg`](j16-visual-referencia/capturas/jogo-b2-amigos.jpg) (`especies` × referência, `?vista=santuario`, `?vista=noite` e Festival na vez de cada um dos 7 amigos) e
[`jogo-b2-retratos.jpg`](j16-visual-referencia/capturas/jogo-b2-retratos.jpg) (as 8 fotos da aba Dragões do caderno).
- `uBrilhoBarriga` (0,55 no dragão-brasa) e `uBrilhoCorpo` (0x2a3c8f × 0,55 no dragão-lua) ligados no shader da pele; as 7 pintas luminosas do dragão-lua são ajustadas para a casca da pele nova em `vestirDragao`, garantindo visibilidade completa sem enterrar.
- `estatuaDoDragao(dragao)` em `cena/dragao-pele.js` (e `emissiveIntensity: 0` em `criarMaterialDragao()` de `cena/dragao.js` para `juntarComCores` preservar `aEmissive`) congela os amigos sentados a > 16 m no Santuário numa malha só mantendo pose, escamas, barriga e brilhos.
- Testes em `tests/ilhas-dos-dragoes-dragao.test.js` (11/11 verdes): brilhos de `brasa` e `lua`, pintas luminosas, `estatuaDoDragao` e peças próprias das 7 espécies.
- `?medir` em `?vista=santuario` (pior caso, 7 amigos juntos): **256 chamadas**, **604.186 triângulos** (Normal e Bonito), console sem erros. JS em **137,76 kB** gzip.

**Revisão da Etapa B2 (2026-12-14):** confere com o plano.
- Brilhos de volta: a barriga do dragão-brasa e o azul do dragão-lua ficam fora do `uLuzDoDia` (revisão da
  B1) e continuam acesos à noite; as pintas do dragão-lua aparecem na pele (vista `especies` às 22h).
- Festival conferido de novo depois da revisão da B1: cada amigo continua claro na luz da festa.
- A estátua (amigo sentado a mais de 16 m) usa o material colorido das peças: tem a luz própria fixa
  (cor × 0,10) e não tem contorno nem `uLuzDoDia`. Comparado no Santuário, de dia não se vê diferença, e à
  noite só o dragão-lua fica lá, com o brilho azul por cima. **Não mudou**: um material próprio para a
  estátua seria mais um shader para compilar no i3, sem ganho visível. Voltar a isso se aparecer na V-B.
- Limpeza: uma variável sem uso no ajuste das pintas.
- A folha `jogo-b2-amigos.jpg` é de antes da revisão da B1: na vista `noite`, o dragão dela ainda aparece
  claro demais.

> **Validação V-B:** a Elis vê o dragão dela, com o nome, as cores e o enfeite que ela já tinha.

### Etapa C1 — Fechamento

1. Leve, Normal e Bonito, em dia e noite: 6 capturas da vista do jogo.
2. O Automático mede só os primeiros 5 s de voo. Com o visual novo, meça de novo ao mudar de ilha e só
   rebaixe depois de 2 medidas ruins seguidas, para um tropeço de carregamento não tirar o visual dela.
3. Tirar o `?medir` do build (Etapa 0).
4. Atualizar as seções 0, 1.3 e 2.4 do plano J16, o `MELHORIAS.md` e regravar as capturas do jogo.
5. Abrir uma cópia do mundo da Elis de antes da Fase A: tudo no lugar.

**Aceite:**
- [x] 6 capturas da vista do jogo (Leve, Normal, Bonito × Dia e Noite): [`jogo-c1-modos.jpg`](j16-visual-referencia/capturas/jogo-c1-modos.jpg) (**170/173** chamadas e **237–239 mil** triângulos no Leve; **221/222** chamadas e **387 mil** triângulos no Normal e Bonito).
- [x] Qualidade Automática (`qualidade.js`): reavalia ao mudar de ilha e só rebaixa para o Leve após 2 medidas ruins seguidas (> 22 ms); 5 testes verdes em `tests/ilhas-dos-dragoes-qualidade.test.js`.
- [ ] `?medir` fora do build: **adiado** na revisão da C1. A V-A (preview no i3 com os números da Etapa 0) ainda não foi feita e precisa dele; a `main` publicada já tem o `?medir` desde a Etapa 0. Tirar depois da V-A, antes do merge na `main` (voltar o teste de DEV para 1 `location.search`).
- [x] Seções 0 e 2.4 de `PLANO-J16-ILHAS-DOS-DRAGOES.md`, `MELHORIAS.md` e folha atualizada [`jogo-c1-geral.jpg`](j16-visual-referencia/capturas/jogo-c1-geral.jpg) atualizados.
- [x] Cópia do mundo da Elis de antes da Fase A (`LUZ DA NOITE`, adulto, Desafio, 91 estrelas, 96/96 caderno, 7 amigos, 7 poderes, asas arco-íris) testada tanto em teste unitário quanto no navegador real: abre pelo botão “Continuar”, sem erros no console.
- [ ] Validações presenciais no i3 da Elis (Etapa 0 / V-A e mostrar `idades-depois.jpg` / dragão dela em V-B — falta o Diego/Elis).

**Feito em 2026-12-13, aguardando validações presenciais do Diego/Elis.** JS final em **138,01 kB** gzip (`npm test`: 94 arquivos, 1.034 testes verdes; `npm run typecheck` e `npm run build` limpos).

**Revisão da Etapa C1 (2026-12-14):**
- O medidor do Automático (`qualidade.js`) e o seu uso em `tela.js` conferem com o passo 2: nova janela de 5 s
  ao chegar numa ilha (até 1,15 × o raio), sobre o mar a janela continua, e só rebaixa depois de 2 janelas
  ruins seguidas. Escolher “Automático” na pausa recomeça a medida.
- O `?medir` **voltou** ao build de preview (ver o aceite acima): sem ele não dá para fazer a V-A.
- A coluna da noite de `jogo-c1-modos.jpg` foi gravada antes da revisão da B1 e mostrava o dragão claro
  demais à noite. A folha foi **regravada** com o código atual (mesma vista, `hora=12` e `hora=22`).
  O quadro “Noite (Dragão-lua)” de `jogo-c1-geral.jpg` ainda é de antes da revisão.
- Passo 5 conferido de novo no navegador: um mundo avançado no formato de sempre (versão 1, igual ao da
  `main`) abre pelo “Continuar” com nome, idade, 91 estrelas, 96/96, 7 poderes e asas arco-íris, sem
  erro no console e sem ir para `…:quebrado`. Não é a cópia real do computador da Elis: essa fica para a
  V-B. O teste em `ilhas-dos-dragoes-qualidade.test.js` monta o mesmo mundo à mão.
- A seção 1.3 do plano J16 (controles e voo) não tinha nada do visual para atualizar.
- Depois da revisão: 95 arquivos e 1.037 testes verdes, typecheck e build limpos, JS em **138,24 kB** gzip.

---

## 4. Riscos

| Risco | Como reduzir |
|---|---|
| Pesa no i3 | medir antes (Etapa 0) e em cada validação; ordem de corte da V-A; Leve sem custo novo |
| Ela estranha o dragão novo | V2: mostrar antes; a Fase A não depende da B |
| Trancos ao voar rápido | orçamento de 4 ms por quadro; capim por quadras; textura do mar feita uma vez |
| O capim esconde descobertas | lista do que fica limpo (A4, passo 3) com teste |
| A noite clareia demais | capturas nas 4 faixas do dia já na A1 |
| O executor “melhora” a referência | portão de captura em toda etapa; mudança de arte primeiro na referência |

## 5. Prompt

> “Execute a Etapa {id} do `docs/planos/PLANO-J16-VISUAL.md`. Leia antes as seções 2 e 3 dele e a seção 3
> do `PLANO-J16-ILHAS-DOS-DRAGOES.md`. Abra a referência com e sem `&antes`. Mostre os testes, o `?medir` e
> as capturas lado a lado com as da referência, e espere o meu ok.”

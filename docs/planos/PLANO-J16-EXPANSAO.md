# Plano de Implementação — J16: expansão “Ilha Misteriosa” (Partes 0 e 1)

> Pedido do Diego (2026-12-13): “começa o plano da expansão”. Este é o **documento de execução** da
> [proposta](PROPOSTA-J16-EXPANSAO-ILHA-NOVA.md), cujas decisões X1 a X12 foram tomadas em 2026-12-13.
>
> **O que ele cobre em detalhe:**
> - a Parte 0, que é a base;
> - a Parte 1, “A ilha nasce”: prólogo, voar junto, ovos e capítulos 1, 2 e 3, até a validação X-1 com a Elis.
>
> As Partes 2 e 3 estão só esboçadas (seção 6). O plano delas sai depois da X-1, com a referência R2.
>
> **Valem também:**
> - o protocolo do executor e os critérios comuns do [plano J16](PLANO-J16-ILHAS-DOS-DRAGOES.md) (seções 3 e 5 de lá);
> - as regras da seção 4 daqui.
>
> **A direção de arte está renderizada** com os módulos do próprio jogo, em
> [`j16-expansao-referencia/`](j16-expansao-referencia/). Comece pelas capturas, em
> [`capturas/`](j16-expansao-referencia/capturas/).
>
> **Aprovado em 2026-12-14** (X13 a X18 e A1 a A5, como recomendados). Nenhuma etapa começa antes do
> pré-requisito X7 **dispensado pelo Diego em 2026-12-14**: a expansão começa já, a partir da `j16-visual`
> (veja “Antes de começar”).

---

## 1. Resumo para o Diego

### O que a Elis ganha na Parte 1

| Momento | O que ela faz | Etapa |
|---|---|---|
| Prólogo | No amanhecer depois dos 100%, a Coruja avisa que o mar está fervendo no C7. Ela vai ver, dorme e, de manhã, há uma ilha de pedra preta. Os 7 amigos chegam voando | 1C |
| Voar junto | No Santuário, E num amigo abre **Brincar** ou **Voar comigo**. O amigo voa ao lado dela e comenta o passeio | 1B |
| Cap. 1 | Com o dragão-brasa e um termômetro em °C, ela acha a areia certa e cava o berçário. Os 7 ovos chegam, e o primeiro filhote nasce e ganha nome | 1D |
| Cap. 2 | Com o dragão-nuvem, ela empurra nuvens com a Rajada até a ilha, e chove. No dia seguinte há lago e riacho. O filhote-nuvem nasce | 1E |
| Cap. 3 | Com o dragão-folha, ela leva folhas que viram terra e traz sementes pelo vento, pela água e pelo tucano. Planta as mudas, e a ilha amanhece verde. O filhote-folha nasce | 1F |

Ela ganha também a aba **“Ilha Misteriosa”** no caderno, com 13 entradas e a página “Os ovos”. Os
outros 4 ovos esperam a Parte 2, sem pressa e sem nada de ruim.

### Antes de começar

- **Pré-requisito (X7): dispensado pelo Diego em 2026-12-14.** O plano visual está feito e revisado (B1, B2 e C1,
  até `95d6e20`, na `j16-visual`), mas ainda sem os números do i3 (V-A), sem a V-B com a Elis e fora da `main`.
  Por isso a `j16-expansao` sai da **`j16-visual`**, não da `main`. A expansão usa o `montarDragao` e o
  `estatuaDoDragao` da B1.
  - **Se a V-A pedir cortes no visual**, eles entram na `j16-visual` e a `j16-expansao` é rebaseada sobre ela.
  - **Ordem para a `main`:** primeiro a `j16-visual`, depois a Parte 1. A `j16-expansao` nunca vai para a
    `main` sozinha.
- **Já feito, junto com este plano** (branch `j16-visual`):
  - o gancho de ilhas extras em `mundo.js` (`definirIlhasExtras`, `ilhasExtras`, `todasAsIlhas`), com a
    mesma mudança na cópia da referência;
  - `cena/agua.js` e `cena/relva.js` já passam por `todasAsIlhas()`.

  Sem ilha extra, nada muda: os 1.026 testes passam e o `cmp` das duas cópias de `mundo.js` dá igual.
- **A Elis tem 91 estrelas.** A ilha só aparece com 100 (X2).

### Decisões novas

| # | Pergunta | Recomendação | Decisão |
|---|---|---|---|
| X13 | Como o mundo muda (relevo, cores, plantas) sem deixar cache velho? | **Só ao carregar ou ao dormir.** Quando a fase da ilha muda, ela está dormindo: o jogo grava, recarrega a página por baixo da cortina e continua sozinho, sem tela de título. Importar uma cópia e começar um mundo novo também recarregam. Nada de refazer o terreno com o jogo rodando | Sim, 2026-12-14 |
| X14 | O contador do caderno no HUD passa de 96? | **Não.** Com a ilha aberta, ele vira o ícone da ilha com “4 de 13” (a aba nova). Antes disso, continua “N de 96”. O cartão do Festival continua “de 96” | Sim, 2026-12-14 |
| X15 | Como testar com o mundo real dela, se o repositório é público? | **Fixture sintética no repositório**, feita por script a partir dos dados. O mundo real fica só num teste local, pela variável de ambiente `ILHAS_SALVO_ELIS`, e o teste é pulado sem ela. **O arquivo dela nunca entra no git** | Sim, 2026-12-14 |
| X16 | Como começa cada capítulo? | **Chamando o amigo no Santuário** (“Voar comigo”). O capítulo só anda com ele junto, e assim o voar junto não fica de enfeite | Sim, 2026-12-14 |
| X17 | O lago da cratera é de nadar? | **Não. É raso, com 70 cm de água, e dá pé.** A física só conhece o mar, e nadar no lago pediria outra física | Sim, 2026-12-14 |
| X18 | E se ela ainda não tiver 100% quando a Parte 1 ficar pronta? | **A X-1 espera por ela.** O prêmio é dela, então não se dá um mundo pronto. A pista das estrelas já ajuda. Enquanto isso, o Diego testa numa cópia | Sim, 2026-12-14 |

### Ajustes à proposta (aprovar junto)

| # | Na proposta | Neste plano | Por quê |
|---|---|---|---|
| A1 | capítulos em ordem livre | **Na Parte 1 a ordem é fixa: 1 → 2 → 3.** A ordem livre volta na Parte 2 | sem berçário não há ovos; sem água as mudas não pegam |
| A2 | cada ovo choca num lugar (o da nuvem na beira da cratera, o da folha entre as folhas) | **Na Parte 1, os 7 ovos ficam no berçário e chocam lá.** Depois, o filhote vai morar no lugar dele | ela cuida de um lugar só; menos peças e chamadas |
| A3 | coco da Lagoa solto no mar | igual, mas **numa correnteza que contorna o Ninho pelo sul** (588 m, uns 60 s). Ela pode ir junto ou na frente | as únicas palmeiras ficam na Lagoa, a 690 m; em linha reta, o coco encalharia no Ninho |
| A4 | “na manhã seguinte, a pedra virou terra” | igual, mas o “De verdade” conta que **leva semanas ou meses** | não ensinar errado |
| A5 | o ciclo da água sem habilidade da BNCC | é a **EF05CI02, do 5.º ano**. Fica como adiantamento | a habilidade é do 5.º ano, não do 4.º |

**A1 a A5 aprovados pelo Diego em 2026-12-14.**

---

## 2. A referência

Com `npm run dev`: `http://localhost:5173/docs/planos/j16-expansao-referencia/?vista=nasce`.

| Parâmetro | Efeito |
|---|---|
| `&parado` | congela a cena (para captura) |
| `&fase=0..3` | troca a fase da ilha |
| `&hora=tarde` ou `&hora=noite` | muda a hora |
| `&tela=…` | põe uma tela nova por cima |
| `&nivel=passeio`, `aventura` ou `desafio` | muda o nível da tela |

### 2.1 Vistas

| Vista | Fase | O que conferir | Chamadas |
|---|---|---|---|
| `prologo` | 0 | mar fervendo e coluna de vapor no C7, com o Ninho ao fundo | 219 |
| `nasce` | 1 | a ilha de pedra: basalto com faixas de lava nova, cinza no alto, praia de areia preta e 3 fumarolas com crosta amarela e vapor | 278 |
| `chegada` | 1 | a primeira chegada, com a câmera atrás dela | 237 |
| `bercario` | 1 | os 7 amigos com os ovos em volta do berçário | 663 |
| `ovos` | 1 | o berçário de perto: cova, pedras, ovos meio enterrados e o brilho dos ovos prontos | 147 |
| `choca` | 1 | o filhote-brasa saindo do ovo, com a câmera baixa | 185 |
| `voo-junto` | 1 | o amigo atrás e ao lado dela | 344 |
| `santuario` | 1 | ela com o amigo no Santuário (é o fundo do balão) | 239 |
| `chuva` | 2 | 3 nuvens de chuva sobre o cone, o lago e o riacho | 310 |
| `terra` | 2 | um círculo de terra com minhocas, mudas e a fruta | 396 |
| `coco` | 2 | a correnteza com setas de espuma e o coco boiando | 250 |
| `verde` | 3 | a ilha verde | 987 |
| `filhotes` | 3 | os 3 filhotes perto do berçário | 787 |
| `geral` | 3 | a ilha inteira | 1.210 |

As capturas têm o nome da vista (`capturas/<vista>.jpg`, 1366 × 768).

**As chamadas da referência estão infladas**, porque as plantas e as pedras não são instanciadas e os
dragões estão inteiros e fazem sombra. Servem só para comparar uma vista com outra. O limite que vale é
o do jogo (seção 3.10).

### 2.2 Telas

| URL (depois de `?`) | O que mostra | Captura |
|---|---|---|
| `vista=chegada&parado&tela=termometro&nivel=desafio` | termômetro só com número (o que a Elis vê) | `tela-termometro-desafio.jpg` |
| `vista=chegada&parado&tela=termometro&nivel=passeio&temperatura=48` | termômetro com cor e faixa (Passeio, X10) | `tela-termometro-passeio.jpg` |
| `vista=choca&parado&tela=nome-filhote` | painel do nome do filhote | `tela-nome-filhote.jpg` |
| `vista=ovos&parado&tela=ovos` | aba “Ilha Misteriosa” com a página “Os ovos” | `tela-ovos.jpg` |
| `vista=santuario&parado&tela=amigo` | balão com Brincar e Voar comigo | `tela-amigo.jpg` |

### 2.3 Arquivos e destinos

| Arquivo da referência | Vai para | Etapa |
|---|---|---|
| `ilha-misteriosa.js` (puro) | `Games/ilhas-dos-dragoes/ilha-misteriosa.js`, **cópia**; muda só a linha do `import` | 1A |
| `pecas-ilha.js` | `cena/pecas-ilha.js` (novo) | 1A, 1D, 1E, 1F |
| `cena.js` | a montagem das peças vira `cena/ilha-nova.js` (novo); as câmeras das vistas guiam as cenas curtas | 1A, 1C, 1D |
| `telas.js` | HTML em `index.html` e lógica em `hud.js`, `tela.js` e `caderno-tela.js` | 1B, 1C, 1D |
| `expansao.css` | fim de `ilhas-dos-dragoes.css`, numa seção “ILHA MISTERIOSA” | 1B, 1C, 1D |
| `figuras/nota.svg`, `lua-cheia.svg`, `erva.svg` | `public/figuras/dragoes/`, com a atribuição no `README.md` (OpenMoji, CC BY-SA 4.0, ver `figuras/LICENCA.txt`) | 1C |

**A referência é o alvo visual, não o código pronto.** Ela não tem física, estado, noite, modo Leve
nem trabalho por quadro. Cada etapa diz o que falta.

### 2.4 Medidas das telas (1366 × 768)

Conferidas na referência, sem nada sobreposto:

| Peça | Caixa (x × y, px) | Outras medidas |
|---|---|---|
| cartão do HUD | 16–394 × 16–205 | — |
| botões do topo | 1126–1350 × 16–84 | — |
| pista | 16–484 × 648–752 | — |
| teclas | 974–1350 × 670–752 | — |
| **termômetro** | 1174–1350 × 116–550 | entre os botões e as teclas; leitura em 40 px, marcas em 18 px; alvo “Os ovos: 32 a 34 °C” |
| **painel do nome** | começa em y = 224 | não cobre o cartão do HUD; campo 58–526 × 361–409, com texto de 22 px; sugestões com 44 px de altura; Pronto 58–195 × 477–532 |
| **balão do amigo** | 16–576 × 605–752 | é a caixa da conversa da Coruja; a pista se esconde enquanto ele está aberto (`hud.js`, “uma coisa por vez”); botões de 121 × 50 e 170 × 50 |
| **caderno** | — | abas com 44 px, em 3 linhas; bloco “Os ovos” 115–655 × 271–561, com cartões de 122 × 112; detalhe 683–1279 × 38–730 |

---

## 3. Regras e arquitetura

### 3.1 Quando a ilha abre

1. **`jogoCompleto(estado)`** (puro, em `ilha-nova.js`). Os totais vêm dos dados, nunca de números
   escritos à mão:

   | Condição | Total | De onde vem |
   |---|---|---|
   | estrelas | 100 | `ESTRELAS_DO_MUNDO` |
   | entradas das 6 abas de hoje | 96 | `ENTRADAS_ORIGINAIS` |
   | segredos | 24 | `SEGREDOS_DADOS` |
   | amigos na etapa `amigo` | 7 | `AMIGOS_IDS` |
   | poderes | 7 | lista dos poderes |
   | mirantes | 6 | `LUGARES` do tipo `mirante` |
   | relógio de sol | feito | `relogioFeito` |
   | Festival | feito | `festival` |
   | dragão | adulto | `dragao.idade` |

   **As entradas da aba nova não contam.**
2. **A ilha abre no primeiro amanhecer (6h) em que `jogoCompleto` é verdade.** O amanhecer pode vir de
   dormir ou do relógio andando. Nessa hora:
   - `ilhaNova.aberta = true`;
   - `dia` recebe o dia do jogo;
   - `capitulo = 0` e `etapa = 'mar'`.

   **Ela nunca mais fecha**, nem se a conta mudar.
3. Abrir não muda o relevo, porque na fase 0 a ilha ainda é mar. Só aparecem peças: as bolhas, o vapor
   e as pedras-pomes boiando. Por isso a abertura pode acontecer com o jogo rodando.

### 3.2 O mundo só muda ao carregar ou ao dormir (X13)

**O que depende da fase**, e por isso só é montado ao carregar:
- o relevo e as cores do chão;
- a textura de profundidade do mar;
- os obstáculos;
- o espalhamento e o capim;
- o mapa.

**O que é peça** (`cena/ilha-nova.js`) e pode aparecer ou sumir com o jogo rodando:
- bolhas, vapor, berçário, ovos e filhotes;
- círculos de pedra, montes de folhas, terra e minhocas;
- mudas, coco, fruta e correnteza;
- nuvens e chuva.

**Ao carregar**, o jogo:
1. lê o texto salvo e aplica as migrações;
2. **antes de `normalizar`**, chama
   `definirIlhasExtras(fase >= 1 ? [ilhaMisteriosa(fase)] : [])`.

   Isso acontece dentro de `carregar()` (`salvar.js`), por onde passam o `lerSalvo` e a cópia importada.
   O `normalizar` usa `alturaDoTerreno` para pôr o dragão em cima do chão.
3. só então monta o terreno, a água, os obstáculos, o espalhamento, o capim e o mapa.

**Ao dormir** (`btnDormirConfirmar`, em `tela.js`):
1. calcula a fase depois do sono (seção 3.6);
2. se ela for diferente da fase carregada, grava;
3. põe `sessionStorage['ilhas-continuar'] = '1'` e chama `location.reload()` com a cortina descida;
4. na volta, a flag pula a tela de título, abre a cortina e mostra a fala do dormir.

**Importar uma cópia e começar um mundo novo** também recarregam, com a mesma flag. O
`definirIlhasExtras` só é chamado em `carregar()`. Sem recarregar, o mundo novo ficaria com a ilha do
mundo anterior.

**O recarregar tira da URL as opções de DEV que forçam estado** (`?ilha`, `?passo`), com
`location.replace`. Assim, na volta, o jogo carrega o que acabou de gravar, e não o estado forçado.

**Por que recarregar:** na P18, um cache envenenado pôs balões no asfalto. Aqui há caches em
`mundo.js` (`alturaDoCentro`), na água, nos obstáculos e no espalhamento. Recarregar zera tudo de uma
vez, com o mesmo código da primeira carga.

### 3.3 Jogo salvo versão 2

`VERSAO_ATUAL = 2`. `MIGRACOES[1]` acrescenta os campos com os valores de partida:

```js
ilhaNova: {
  aberta: false,       // vira true no amanhecer depois do jogoCompleto (3.1); nunca volta
  dia: null,           // dia do jogo em que abriu
  fase: 0,             // 0 mar · 1 pedra · 2 chuva · 3 verde (FASES_DA_ILHA); a Parte 2 sobe
  capitulo: 0,         // 0 prólogo · 1 a 3 · 4 = Parte 1 terminada
  etapa: 'mar',        // passo dentro do capítulo (3.6)
  dados: {},           // andamento do passo: nuvens, montes, caminhos etc. (cópia limitada, como limparDadosAmigo)
  bercario: null,      // { x, z } com 0,1 m de precisão; fixo depois de cavado
  filhotes: {},        // { brasa: { nome, dia }, ... }
  terra: [],           // até 3 círculos: { x, z }
  mudas: [],           // até 40: { tipo: 'coqueiro' | 'arvore' | 'samambaia', x, z }
  ciclo: [],           // setas do ciclo da água acesas, na ordem: 'evaporacao', 'nuvem', 'chuva', 'rio'
},
companhia: null,       // id do amigo que voa junto, ou null
```

**Ao normalizar:**
- números fora da faixa voltam à faixa;
- nomes de filhote passam por `normalizarNome`;
- espécies e tipos desconhecidos saem;
- mudas fora da ilha ou dentro d’água saem;
- `fase` é inteira, de 0 a 3 na Parte 1;
- `companhia` só fica se o amigo estiver na etapa `amigo`;
- com `aberta: false`, o resto volta aos valores de partida.

**Compatibilidade:** um jogo antigo recusa o arquivo v2 (`versao_futura`) e guarda o texto, como hoje.
Por isso, **depois que a Parte 1 for para a `main`, não se volta o site para uma versão anterior** sem
o Diego (seção 7).

**Fixture (X15):** `tests/fixtures/ilhas-salvo-completo-v1.json`, feita por
`scripts/gerar-salvo-completo.mjs` a partir dos dados. É um mundo v1 com tudo completo, num dragão
adulto “TESTE”. O mesmo script gera a variante com 91 estrelas, sem as 9 que faltam à Elis
(índices 13, 82 a 86, 96, 97 e 99).

### 3.4 A fila de falas

Hoje `mostrarConversaCoruja` **troca** a fala que está na tela. Com o amigo falando junto, as falas
atropelariam umas às outras, como já aconteceu na P18 e na P19.

**Módulo `falas-fila.js` (puro):**
- `criarFila()`;
- `pedirFala(fila, { texto, prioridade, falante, duracao, chave })`;
- `passoDaFila(fila, dt)`, que devolve a fala atual.

**Regras:**
1. **Nenhuma fala sai antes do tempo de leitura**, `2 + palavras / 2` segundos (o mesmo
   `tempoDeLeitura` de hoje).
2. Prioridade **história > aviso > companhia**:
   - uma fala de história espera a atual cumprir o tempo de leitura, e então passa na frente da fila;
   - um aviso com a mesma `chave` de outro que já está na fila não entra;
   - um comentário do amigo que espera mais de 20 s é jogado fora, porque perdeu a graça.
3. A fila guarda no máximo 4 falas. Se chegar uma quinta, sai primeiro um comentário do amigo,
   depois o aviso mais velho.
4. `mostrarConversaCoruja` mantém a assinatura e pede uma fala de **história**. `mostrarAviso` pede um
   **aviso**. O amigo que voa junto pede **companhia**.
5. As cenas curtas (chegada, ovos, choca) esvaziam a fila de companhia.

### 3.5 Voar junto

**Módulo `companhia.js` (puro, com teste).** `passoDaCompanhia(c, dragao, dt, contexto)` devolve
`{ x, y, z, giro, pose }`.

**Onde o amigo fica:**
- **no ar:** o alvo é `dragao − frente × 4 + lado × 6`, com `y + 1,5`. O lado é o que tem o chão
  mais baixo a 6 m dela, e só troca depois de 3 s com o outro lado mais baixo;
- **nunca entra no chão:** `y ≥ alturaDoTerreno + 1,2`, e sobre a floresta `y ≥ chão + 6`. Ele não
  colide com árvores, para nunca ficar preso;
- **no chão:** quando ela pousa, ele pousa a 5 m dela, de lado, e fica `parado`. Depois de 8 s
  parada, ele `senta`.

**Como ele acompanha:**
- **na água:** se ela nada ou mergulha, o dragão-d’água vai junto. Os outros pairam a 2 m acima do
  mar, em cima dela;
- **velocidade:** até 1,2 × a velocidade dela, e mais 8 m/s se estiver a mais de 40 m. Com a Rajada
  (48 m/s), ele acompanha;
- **longe demais:** a mais de 150 m (por exemplo, depois de carregar o jogo), ele reaparece 20 m
  atrás dela, fora da câmera.

**O balão do Santuário** (`tela-amigo`) troca a ação de hoje (`acaoAmigo`, tipo `santuario`):
- Ele diz “Oi, {nome}! Vamos brincar aqui ou voar juntos?”, com os botões **Brincar** (o de hoje) e
  **Voar comigo** (com o foco).
- Teclas: ← e → mudam o botão, Enter ou E confirmam, Esc fecha. **Os números de 1 a 7 continuam
  sendo os poderes.**
- Se esse amigo já voa com ela, o segundo botão vira **Até logo**.
- Se outro amigo voa com ela, **Voar comigo** troca: o antigo volta voando para o poleiro dele.

**Outras regras:**
- **Até logo** também fica na pausa (“Mandar o {amigo} para casa”).
- **Comentários do amigo:** no máximo 1 a cada 45 s, nunca o mesmo duas vezes seguidas e nunca
  durante uma cena. As falas e os gatilhos estão no Apêndice A.3.
- **Custo:** o amigo é um dragão inteiro (`montarDragao`) até 60 m da câmera. Além disso, vira o
  `estatuaDoDragao`, com 1 malha. Ele faz sombra só no Bonito.

### 3.6 A ilha por fase e os passos da história

| Fase | O que muda no chão (só ao carregar) | Quando sobe |
|---|---|---|
| 0 | nada (o C7 é mar fundo, −14,4 m) | — |
| 1 | nasce a ilha de pedra (`alturaDaIlhaMisteriosa`, `corDaIlhaMisteriosa`) | ao dormir na etapa `dormir` do prólogo |
| 2 | lama em volta do riacho; o capim e o espalhamento tratam `RIACHO_DA_ILHA` como os `RIOS` | ao dormir na etapa `dormir` do cap. 2 |
| 3 | verde abaixo de 28 m; `plantasDaIlha(3)` (70 plantas); as mudas dela viram plantas | ao dormir na etapa `dormir-verde` do cap. 3 |

**Os passos** (`capitulo` e `etapa`; o texto da pista de cada passo está no Apêndice A.1):

| Cap. | Etapas, em ordem | Como anda |
|---|---|---|
| 0 | `mar` → `dormir` → *(fase 1)* → `ver` → `pousar` → `amigos` | ver o mar fervendo; dormir; chegar na ilha (câmera da chegada); pousar na areia preta; cena dos amigos |
| 1 | `chamar` → `medir` → `ovos` → `nome` | chegar na ilha com o brasa; E na areia certa; cena dos ovos; nome |
| 2 | `chamar` → `nuvens` → `chuva` → `nome` → `dormir` → *(fase 2)* → `ver` | todas as nuvens paradas; chuva (o ovo choca); nome; dormir; ver o riacho chegar ao mar |
| 3 | `chamar` → `folhas` → `dormir-terra` → `sementes` → `plantar` → `dormir-verde` → *(fase 3)* → `ver` → `nome` | montes nos círculos; dormir; os caminhos de semente; mudas plantadas; dormir; chegar na ilha |
| 4 | `esperar` | fim da Parte 1: os outros ovos esperam a Parte 2 |

- `etapa = 'chamar'` passa a `medir`, `nuvens` ou `folhas` quando ela chega na ilha (d ≤ 1,15 do
  raio) com o amigo do capítulo junto (X16).
- Se o amigo for embora, o capítulo **pausa**: nada se perde, e a pista volta a pedir o amigo.
- **Na Parte 1, a terra do cap. 3 não muda de fase.** São peças, e por isso não precisa recarregar.

### 3.7 Ovos e filhotes

- **Os 7 ovos chegam todos no cap. 1** e ficam no berçário (A2), na ordem de `ORDEM_DOS_OVOS`,
  meio enterrados.
- **Um ovo pronto** (o sinal aceso na página “Os ovos”) ganha o halo da referência e choca na cena do
  capítulo.
- **Nenhum ovo piora com o tempo.** Não esfria, não some e não tem contagem.
- **Ao chocar:**
  1. cena `choca`: o ovo balança 1,5 s, racha, o filhote sai e olha para a câmera;
  2. painel do nome, com as 3 sugestões de `NOMES_DE_FILHOTE`; se ela deixar vazio, vale a 1.ª;
  3. grava `filhotes[especie] = { nome, dia }` e descobre a entrada `filhote-<especie>`.
- **Onde moram na Parte 1:**
  - o filhote-brasa, perto das fumarolas, a 8 m ou mais delas;
  - o filhote-nuvem, na beira do lago da cratera;
  - o filhote-folha, perto do 1.º círculo de terra.

  Cada um anda num raio de 6 m, senta e olha para ela quando ela chega a menos de 10 m. Com E perto
  dele, faz a pose `feliz` e mostra um efeito pequeno do poder da espécie.
- **Custo:** a mais de 16 m da câmera (`DISTANCIA_ESTATUA`), o filhote vira o `estatuaDoDragao`. Sem
  sombra, menos no Bonito e a menos de 16 m.

### 3.8 O caderno

- **A aba nova** entra em `ABAS_CADERNO`: `{ id: 'misteriosa', titulo: 'Ilha Misteriosa', rotuloConta: 'Ilha Misteriosa', total: 13 }`.
  - Ela só aparece com `ilhaNova.aberta`.
  - As 13 entradas estão no Apêndice B, no formato das outras (`texto` e `deVerdade`), com
    `aba: 'misteriosa'`, `ilha: 'misteriosa'` e `fase: 'D'`.
- **`ENTRADAS_ORIGINAIS`** (as 96) passa a ser usada onde hoje se usa a conta de todas as entradas:
  - `jogoCompleto`;
  - `hud.js` (“N de 96”);
  - o cartão do Festival (`tela.js`, “de 96”);
  - qualquer `ENTRADAS.length` ou `ENTRADAS.filter` que queira dizer “as do jogo de hoje”.
- **Requisito novo:** `{ tipo: 'ilha', fase, etapa }`. O `requisitoCumprido` lê `contexto.ilhaNova`.
- **Onde novo:** `{ tipo: 'ilha-nova', ponto: 'bercario' | 'riacho' | … }`. O `pontosDaEntrada` resolve o
  ponto pelo estado (o berçário muda de lugar em cada jogo).
- **A página “Os ovos”** fica dentro da aba nova (`tela-ovos`) e **não conta** no total:
  - 7 cartões, cada um com o ovo, o nome da espécie e o sinal;
  - o sinal fica cinza enquanto o ovo espera e colorido quando está pronto;
  - o ovo chocado mostra o nome do filhote;
  - ao clicar, abre o detalhe com “Precisa de: …” e o “De verdade” do capítulo.
- **A página “O ciclo da água”** é a entrada `ciclo-da-agua`. As 4 setas acendem na ordem de
  `ilhaNova.ciclo`, e a entrada é descoberta com as 4 acesas.
- **O contador do HUD (X14):** com a ilha aberta, mostra o ícone `ilha.svg` com “N de 13”.
- `caderno.js:316` (`idsIlhas`) ganha `'misteriosa'`. `caderno-tela.js` ganha o nome e o ícone dela.

### 3.9 As pistas da Coruja

- **Pista nova `ilha`** em `ORDEM_PISTAS`, antes de `estrelas`. Ela vale com `ilhaNova.aberta` e
  `capitulo < 4`. O texto e o alvo dependem da etapa (Apêndice A.1), e os níveis seguem o padrão de
  hoje:
  - **Passeio:** a fita-guia leva ao alvo;
  - **Aventura:** diz o rumo e marca o quadrado;
  - **Desafio:** só o texto.
- Depois do cap. 3, a pista diz uma vez que os outros ovos esperam e então cai em `explorar`.

### 3.10 Orçamento (X8)

| Medida | Limite | Onde medir |
|---|---|---|
| JS do jogo | **≤ 180 kB gzip** (era 165; subido pelo Diego em 2026-12-14, depois da 1C) | saída do `npm run build` |
| Chamadas perto da ilha (a até 150 m, com o amigo e os 3 filhotes) | **≤ 260** | `?medir`, no Normal **e no Bonito**: a Elis joga no Bonito |
| Chamadas nas cenas curtas (chegada, ovos, choca) | **≤ 330** | o mesmo que o Santuário com os amigos |
| Triângulos perto da ilha | ≤ 500 mil | igual ao plano visual |
| Trabalho de CPU num quadro, por causa da expansão | **≤ 4 ms** | as peças são montadas ao carregar ou em fatias |
| Leve | não fica mais caro do que hoje | sem capim, amigo em estátua a 30 m e filhotes em estátua sempre |

**Ordem de corte, se passar:**
1. filhotes em estátua a 8 m;
2. o amigo sem sombra no Bonito;
3. correnteza com metade das setas;
4. menos plantas da fase 3 (70 → 50).

### 3.11 Arquivos novos e mexidos

**Novos:**

| Arquivo | Tipo | O que faz |
|---|---|---|
| `ilha-misteriosa.js` | puro, cópia da referência | relevo, cores, temperatura e plantas da ilha |
| `ilha-nova.js` | puro | `jogoCompleto`, abertura, passos da história, `faseDepoisDeDormir`, `ENTRADAS_ORIGINAIS` |
| `companhia.js` | puro | voar junto |
| `falas-fila.js` | puro | a fila de falas |
| `cena/pecas-ilha.js` | cena | as peças da referência |
| `cena/ilha-nova.js` | cena | monta as peças por estado e cuida das estátuas e da distância |

**Mexidos:**
- `salvar.js`: versão 2;
- `dados.js`: a aba e as 13 entradas;
- `caderno.js` e `caderno-tela.js`;
- `pistas.js`;
- `hud.js`;
- `tela.js`: carga, dormir, balão, cenas, termômetro e nome do filhote;
- `amigos.js`: a ação `santuario` abre o balão;
- `cena/amigos.js`: o amigo que voa junto sai do poleiro;
- `cena/ceu.js`: chuva sobre a ilha;
- `cena/rios.js`: `criarRiacho` com `RIACHO_DA_ILHA`;
- `obstaculos.js`, `espalhamento.js`, `cena/espalhar.js`, `mapa.js` e `mapa-tela.js`;
- `index.html` e `ilhas-dos-dragoes.css`.

### 3.12 Laços sobre `ILHAS`: trocar ou manter

As linhas são as de 2026-12-13 e podem ter andado.

**Trocar por `todasAsIlhas()`** (a ilha nova tem de entrar):
- `obstaculos.js:238`;
- `cena/espalhar.js:122`;
- `espalhamento.js:247`: `porIlha.misteriosa` vem de `plantasDaIlha(fase)` mais as mudas dela, e não
  de `espalharIlha`;
- `mapa.js:145, 178, 193`;
- `mapa-tela.js:142, 147, 176, 227`;
- `caderno.js:33, 74, 187, 316`;
- `caderno-tela.js:105`;
- `pistas.js:60`;
- `cena/ceu.js:676`: a chuva do cap. 2 cai sobre a ilha nova.

**Manter `ILHAS`** (a ilha nova não pode entrar):
- `estrelas.js:220`: nenhuma estrela nova;
- `tempo.js:190`: a sequência do tempo de cada dia não pode mudar;
- `pistas.js:252, 256`: os mirantes;
- `espalhamento.js:196, 222`: os corais e as algas de hoje;
- `voo.js:7–8`, `tela.js:385, 400, 592, 625` e `cena/lugares.js:252`: buscas por id de ilha de hoje;
- `salvar.js:18` (`ILHAS_VALIDAS`, usado nos mirantes).

**Já automáticos:**
- `hud.js`, o nome do lugar, porque usa `ilhaMaisProxima`;
- o capim, que só nasce onde `corDoChao` dá verde: na ilha nova, só na fase 3, abaixo de 28 m;
- `cena/agua.js`.

---

## 4. Protocolo do executor

Vale a seção 3 do plano J16. Além dela:

1. **Branch `j16-expansao`**, criada da `j16-visual` (X7 dispensado; veja “Antes de começar”).
   - Um commit por etapa: `J16 expansão — Etapa <id>: …`.
   - **Nunca mesclar nem enviar sem o Diego.**
2. **Ao terminar cada etapa:**
   - rodar `npm test`, `npm run typecheck` e `npm run build`, com a saída colada;
   - medir o `?medir` antes e depois, no **Normal e no Bonito**;
   - conferir o console limpo;
   - pôr as capturas do jogo **ao lado das da referência**, na mesma vista.

   Depois, **parar e esperar o ok**.
3. **O teste de ouro não pode ser regravado.** Nenhuma estrela, segredo, bicho, lugar ou entrada de
   hoje muda de lugar.
4. **Arte:** nada de imagem, modelo ou dependência nova, além das 3 figuras da referência. Mudança de
   arte vai primeiro para a referência, e quem faz é o Claude.
5. **Testar no Desafio** (o nível da Elis), com a fixture de 100% (X15). Para ver as falas do
   Passeio, usar `?nivel=`.

**Lições das etapas anteriores:**
- **Confira os vizinhos do que você mexeu.** Na A4, o capim novo escondeu as pegadas do Faro e
  ninguém viu. Aqui, os vizinhos são as falas de hoje (fila), os amigos do Santuário (o que voa junto
  sai do poleiro), o capim e o espalhamento (riacho e lama), o mapa e o Festival.
- **Teste que mede tempo de relógio** pode repetir até 2 vezes, com folga, porque falhou com a suíte
  inteira rodando.
- **Capturas no Bonito**, que é o modo da Elis, e no Leve. O Normal não basta.
- **Escreva o que ficou diferente da referência e por quê**, na nota de “Feito” da etapa.

---

## 5. Etapas

### Parte 0 — A base

#### Etapa 0A — Linha de base

1. Criar a branch `j16-expansao` da `j16-visual` (último commit dela), sem mexer na `j16-visual`.
2. Anotar aqui:
   - os números de `npm test` e o JS gzip;
   - o `?medir` (chamadas, triângulos e ms) em 4 vistas, no Normal e no Bonito: `?vista=jogo`,
     `?vista=santuario`, o mar do C7 a 40 m de altura, e o Ninho visto de C7.
3. O `?medir` já vale no *preview*: ele veio da `j16-visual` (revisão da C1), com o teste das opções de DEV
   conhecendo a exceção. Só conferir. **Ele sai antes de a Parte 1 ir para a `main`.**

**Aceite:**
- [x] Números anotados nesta seção.
- [x] O `?medir` vale no preview e só nesta branch, e o teste das opções de DEV conhece a exceção.

**Feito em 2026-12-14. Revisado pelo Claude e aprovado pelo Diego em 2026-12-14.**
- Branch `j16-expansao` criada a partir da `j16-visual` (`4082453`), sem alterar a `j16-visual`.
- `npm test`: **95 arquivos, 1.037 testes verdes** (`24,07 s`). `npm run typecheck` e `npm run build` limpos; bundle JS do jogo (`dist/assets/ilhas-dos-dragoes-CLLNLGHI.js`): **138,25 kB gzip** (400,34 kB minificado; teto na seção 3.10: 165 kB gzip).
- `?medir` em 1366 × 768 (`dpr 1`, Chrome headless WebGL, 2.ª janela de 5 s em regime estável com `S` segurado nas 3 vistas de voo):

  | Vista | Parâmetros | Normal (chamadas · triângulos · contas · FPS) | Bonito (chamadas · triângulos · contas · FPS) |
  |---|---|---|---|
  | Jogo | `?vista=jogo&estado=demo` | 225 · 389.142 · 3,11 ms (60 fps, 16,7 ms) | 225 · 389.142 · 2,91 ms (60 fps, 16,7 ms) |
  | Santuário | `?vista=santuario` | 256 · 604.186 · 3,60 ms (60 fps, 16,7 ms) | 256 · 604.186 · 3,33 ms (60 fps, 16,7 ms) |
  | Mar do C7 (40 m) | `?em=-330,470,40&direcao=225&idade=adulto` | 65 · 127.182 · 2,66 ms (60 fps, 16,7 ms) | 65 · 127.182 · 2,65 ms (60 fps, 16,7 ms) |
  | Ninho visto de C7 | `?em=-330,470,40&direcao=56&idade=adulto` | 249 · 434.801 · 3,14 ms (60 fps, 16,7 ms) | 249 · 434.801 · 2,91 ms (60 fps, 16,7 ms) |

- **Preview e console:** em `npm run preview`, `/?medir` exibiu os números na tela e no console (`165` chamadas, `467.900` triângulos, `3,34 ms`, `58 fps`), com console 100 % limpo (0 erros, 0 avisos); `/?vista=santuario&medir` manteve a tela inicial sem `window.__cena`, confirmando que só `?medir` vale fora de DEV, conforme garantido por `tests/ilhas-dos-dragoes-dev.test.js`. (No `vite dev`, aparece apenas o aviso esperado do `sw.js` não compilado.)

#### Etapa 0B — Jogo salvo v2, `jogoCompleto` e abertura

1. `salvar.js`: versão 2, migração e normalização (seção 3.3).
2. `ilha-nova.js`:
   - `jogoCompleto(estado)`, `ENTRADAS_ORIGINAIS` e `abrirNoAmanhecer(estado, horaAntes, horaDepois)`
     (seção 3.1);
   - `faseDepoisDeDormir(ilhaNova)` (seção 3.6).
3. `carregar()` chama `definirIlhasExtras` depois das migrações e antes de `normalizar` (seção 3.2).
4. `scripts/gerar-salvo-completo.mjs` e a fixture (X15).
5. **Teste local do mundo real:** `ilhas-dos-dragoes-salvo-elis.test.js` usa `describe.skipIf(!process.env.ILHAS_SALVO_ELIS)`. Ele
   abre o arquivo do caminho da variável e confere:
   - `jogoCompleto` dá `false`;
   - com as 9 estrelas somadas, dá `true`;
   - a migração para a v2 não perde nenhum campo de hoje (comparação campo a campo).
6. **Nada aparece ainda no jogo.** A abertura é ligada na 1C.

**Testes:**
- migração v1 → v2: os campos de hoje ficam iguais e os novos ganham os valores de partida;
- `serializar(carregar(x))` é estável;
- um arquivo v2 com a ilha na fase 1 e o dragão parado na ilha a 2,7 m carrega com ele em cima do
  chão;
- o mesmo arquivo sem a ilha (fase 0) não tem ilha (C7 a −14,4 m);
- **`jogoCompleto`:**
  - a fixture completa dá `true`;
  - cada condição que falta dá `false`, uma por vez, com 9 casos;
  - uma entrada da aba nova não muda a conta;
  - os totais batem com os dados: se alguém acrescentar uma estrela, o teste quebra e avisa;
- **abertura:**
  - passa das 5h59 para as 6h com `jogoCompleto` dá `aberta`;
  - antes das 6h, ou sem 100%, não abre;
  - aberta não fecha.

**Aceite:**
- [ ] Testes acima verdes (unitários verdes; falta o Diego rodar o teste local com o arquivo real dela: `ILHAS_SALVO_ELIS=/caminho/do/salvo.json npm test -- tests/ilhas-dos-dragoes-salvo-elis.test.js`, mantendo o arquivo fora do git).
- [x] O jogo de hoje, com a fixture de 91 estrelas, carrega e joga igual (captura `?vista=jogo`).

**Feito em 2026-12-14. Revisado pelo Claude e aprovado pelo Diego em 2026-12-14**, menos o teste
local com o arquivo da Elis, que continua com o Diego.
- Criados `Games/ilhas-dos-dragoes/ilha-misteriosa.js` (cópia da referência trocando só o `import`, necessária para `carregar()` chamar `definirIlhasExtras` e validar `mudas` na ilha) e `Games/ilhas-dos-dragoes/ilha-nova.js` (`ENTRADAS_ORIGINAIS`, `jogoCompleto`, `abrirNoAmanhecer`, `faseDepoisDeDormir`, `criarEstadoIlhaNova`).
- `Games/ilhas-dos-dragoes/salvar.js` atualizado para `VERSAO_ATUAL = 2` com `MIGRACOES[1]`, normalização de `ilhaNova` e `companhia`, serialização v2 e `definirIlhasExtras` em `carregar()` antes de `normalizar()`.
- Gerador `scripts/gerar-salvo-completo.mjs` e fixtures `tests/fixtures/ilhas-salvo-completo-v1.json` (100 estrelas, 6.272 B compacto) e `tests/fixtures/ilhas-salvo-91-estrelas-v1.json` (91 estrelas, 6.228 B compacto).
- Testes novos: `tests/ilhas-dos-dragoes-ilha-nova.test.js` (8 testes verdes cobrindo cópia, migração v1 → v2, estabilidade, normalização, carga em fase 1 vs fase 0, `jogoCompleto` nos 9 casos e totais dos dados, `abrirNoAmanhecer` e `faseDepoisDeDormir`) e `tests/ilhas-dos-dragoes-salvo-elis.test.js` (com `skipIf(!process.env.ILHAS_SALVO_ELIS)`).
- `npm test`: **96 arquivos verdes, 1 pulado** (`salvo-elis` sem variável), **1.045 testes verdes, 1 pulado**. `npm run typecheck` e `npm run build` limpos; JS do jogo (`dist/assets/ilhas-dos-dragoes-BE1apG5c.js`): **140,37 kB gzip** (≤ 165 kB).
- Navegador: a fixture de 91 estrelas abriu pelo “Continuar” como `TESTE` (adulto, Desafio, 91 estrelas, 96/96 caderno, `ilhaNova.aberta = false`, sem `:quebrado`, 0 erros de JS); captura `/tmp/j16-capturas/etapa-0b-jogo.png` (`?vista=jogo&estado=demo&hud&qualidade=bonito`, 221 chamadas, 387.006 triângulos). **Correção da revisão:** essa captura é do estado de demonstração (“Faísca, jovem, 12 de 100”), não da fixture; `?medir` em `?vista=jogo` (1366 × 768, `S` segurado): Normal **225 · 389.142 · 3,11 ms (60 fps)**, Bonito **225 · 389.142 · 3,12 ms (60 fps)**.

**Revisão do Claude (2026-12-14):**
- Conferido: `npm test` (1.045 verdes, 1 pulado) e `typecheck` limpos; a cópia de `ilha-misteriosa.js`
  só difere no `import`; o script regera as fixtures idênticas, e a de 91 tira os índices certos.
- A ordem `definirIlhasExtras` → `normalizar` está protegida: trocada de propósito, o teste do dragão a
  2,7 m falha.
- **Prova do 2.º aceite refeita:** a fixture de 91 estrelas, posta no `localStorage` e aberta pelo
  “Continuar” no Chrome sem janela, entra como TESTE, adulto, Desafio, 91 de 100, 96 de 96 e 7 poderes;
  anda com W, fica com `ilhaNova.aberta = false`, sem `:quebrado` e com o console limpo.
- Ficaram para depois, e estão anotados nas etapas: a importação de cópia (1A), o sono das 5h às 6h e
  o teste da aba nova (1C), o nome vazio do filhote (1D) e as mudas no lago (1F).

### Parte 1 — A ilha nasce

#### Etapa 1A — A ilha no mundo, sem história

1. Copiar `ilha-misteriosa.js`. O teste compara o texto com o da referência, sem a linha do `import`.
2. `cena/pecas-ilha.js` (cópia, trocando os imports) e `cena/ilha-nova.js`, que monta as peças de
   cada fase:
   - **fase 0 com a ilha aberta:** mar fervendo, coluna de vapor e pedras-pomes;
   - **fase ≥ 1:** as 3 fumarolas com vapor;
   - **fase ≥ 2:** lago (`LAGO_DA_CRATERA`) e riacho (`criarRiacho(RIACHO_DA_ILHA.pontos, …)`).
   - As peças do berçário, dos ovos e dos filhotes ficam prontas, mas ainda desligadas.
   - **Vapor e água transparente:** `renderOrder = 5` na coluna de vapor. Sem isso, o mar desenha por
     cima e o vapor some abaixo do horizonte (o problema apareceu na referência).
3. Os laços da seção 3.12.
4. **Riacho:** na fase ≥ 2, o espalhamento e os obstáculos não põem nada a menos de 4 m dele, e o
   capim o trata como os `RIOS`.
5. **Dormir com troca de fase** recarrega a página (seção 3.2). A importação de cópia e o mundo novo
   também recarregam.
   - **Atenção (revisão da 0B):** hoje a importação chama `carregar(texto)` assim que ela escolhe o
     arquivo ([tela.js](../../Games/ilhas-dos-dragoes/tela.js), no `inputAbrirCopia`), **antes** do
     “Trocar o mundo de agora por este?”. Como `carregar()` agora chama `definirIlhasExtras`, um
     **cancelar** deixa a física com a ilha do arquivo e a tela com a do mundo de agora. Resolver
     nesta etapa: ou o cancelar devolve as ilhas do mundo de agora, ou a validação da cópia não mexe
     nas ilhas e só o carregar depois do recarregar aplica. Teste: escolher uma cópia com a ilha na
     fase 1, cancelar, e `ilhasExtras()` continua como antes.
6. **DEV:**
   - `?ilha=0..3` força a fase;
   - `?passo=<capitulo>.<etapa>` (por exemplo, `?passo=0.dormir`) põe a história num passo, com a
     ilha aberta e a fase daquele passo. Serve para as capturas de todas as etapas.

   As duas só valem no DEV, e o teste das opções de DEV confere.
7. Ainda não há história. Quem muda o mundo é o `?ilha` ou o `?passo`.

**Testes:**
- **fase 0:** C7 a −14,4 m, e o teste de ouro igual;
- **fase 1:** as alturas do Apêndice C (±0,1 m); a borda da cratera entre 41 e 52 m; o riacho descendo
  sem subir;
- **ida e volta:** fase 3 e depois fase 0 dá C7 a −14,4 m de novo (nenhum cache sobra);
- **distâncias:** nenhuma estrela a menos de 140 m da borda da ilha, nem segredo, bicho ou lugar a
  menos de 200 m (os números estão no Apêndice C);
- `plantasDaIlha(3)` sempre igual (70 plantas), sem nenhuma na água, perto das fumarolas ou no
  riacho;
- **o robô das 100 estrelas** passa com a ilha nas fases 1, 2 e 3.

**Aceite:**
- [x] Capturas do jogo com `?ilha=1`, `?ilha=2` e `?ilha=3`, nas vistas `nasce`, `chuva`, `verde` e
  `geral`, lado a lado com as da referência, no Normal e no Bonito.
- [x] A espuma da margem contorna a ilha nova sem degrau. O mapa mostra a ilha nas fases ≥ 1.
- [x] Nenhum capim nem planta de hoje no basalto. Na fase 3, o capim só nasce no verde.
- [x] Com `?passo=0.dormir`, dormir sobe para a fase 1 e recarrega sem piscar a tela de título. Ela
  acorda no Ninho, a URL fica sem o `?passo` e a ilha está lá.
- [x] `?medir` a até 150 m da ilha, na fase 3: chamadas e triângulos anotados.

**Feito em 2026-12-14.**
- Criados `Games/ilhas-dos-dragoes/cena/pecas-ilha.js` (cópia da referência trocando só os imports) e `Games/ilhas-dos-dragoes/cena/ilha-nova.js` (`criarIlhaNovaCena`, com `juntarComOrdem` preservando `renderOrder = 5` no vapor e `P.juntarComCores` no riacho).
- Atualizados os laços da seção 3.12 (`espalhamento.js`, `obstaculos.js`, `cena/espalhar.js`, `cena/relva.js`, `mapa.js`, `mapa-tela.js`, `caderno.js`, `caderno-tela.js`, `pistas.js`, `cena/ceu.js`), com chaveamento de cache em `obstaculos.js` e `cena/relva.js` para suportar ida e volta entre fases.
- `salvar.js` recebeu `aplicarIlhas` em `carregar()` para a validação de cópia antes da confirmação não alterar `ilhasExtras()` se a criança cancelar; `tela.js` recebeu recarregamento limpo ao dormir com troca de fase, ao importar cópia e ao começar mundo novo, além de `?ilha=0..3`, `?passo=<cap>.<etapa>` e as vistas de inspeção.
- `npm test`: **97 arquivos verdes, 1 pulado** (`salvo-elis` sem variável), **1.053 testes verdes, 1 pulado** (incluindo os 8 novos de `tests/ilhas-dos-dragoes-ilha-1a.test.js`, com o robô das 100 estrelas nas fases 1, 2 e 3). `npm run typecheck` e `npm run build` limpos; JS do jogo (`dist/assets/ilhas-dos-dragoes-BcLsCTeY.js`): **144,08 kB gzip** (≤ 165 kB).
- `?medir` a ≤ 150 m da ilha na fase 3 (`?ilha=3&em=-230,410,30&direcao=225&idade=adulto`): Normal **117 chamadas · 199.633 triângulos · 7,37 ms**; Bonito **112 chamadas · 195.422 triângulos · 5,70 ms**.
- **Diferenças em relação à referência:** na vista `chuva` ainda não aparecem as 3 nuvens de chuva empurradas (entram no Cap. 2 / Etapa 1E); na vista `verde`, o dragão usa `dragao-pele` do jogo e na `geral` o jogo usa névoa distante (`1400..3200`) já existente.
- **Capturas:** `/tmp/j16-capturas/etapa-1a-{nasce,chuva,verde,geral}-{normal,bonito}.png` e `etapa-1a-mapa.png`; fluxo `?passo=0.dormir` validado no Chrome headless (URL limpa, `inicioVisivel: false`, `fase: 1`, `etapa: "ver"` no Ninho).

**Revisão do Claude (2026-12-14), no commit da revisão de 1A a 1C:**
- Conferido: as cópias de `ilha-misteriosa.js` e `pecas-ilha.js` só mudam nos `import`; as capturas `nasce`,
  `verde`, `geral` e `chuva` batem com a referência (a `chuva` ainda sem as nuvens, que são da 1E). O
  `?passo=0.dormir` foi refeito no Chrome sem janela com a fixture: recarrega sem a tela de título e acorda na fase 1.
- **Corrigido:** dormir numa etapa que anda com o sono **sem** trocar de fase (`3.dormir-terra` → `sementes`) não
  fazia nada, porque o `etapaDepoisDeDormir` só valia no caminho da recarga. Agora a história anda e ela acorda às 6h
  do dia seguinte, sem recarregar.
- **Corrigido:** quando o sono troca a fase, ela sempre acorda na manhã seguinte, mas de dia o botão dizia “Dormir até a
  noite”. Agora diz **“Dormir até amanhã”** sempre que o sono faz a história andar.
- **Para a 1F:** `obstaculos.js` chama `espalharMundo()` sem as mudas dela, então as mudas plantadas não colidem.
  Decidir lá se precisam colidir.

#### Etapa 1B — A fila de falas e o voar junto

1. `falas-fila.js` (seção 3.4) ligado em `tela.js`. `mostrarConversaCoruja` e `mostrarAviso` passam
   pela fila.
2. `companhia.js` (seção 3.5) e o amigo na cena:
   - ele sai do poleiro do Santuário voando e volta para o poleiro no **Até logo**;
   - o poleiro fica vazio enquanto ele voa com ela.
3. O balão do Santuário (`tela-amigo`), com as teclas e o foco.
4. Os comentários do amigo (Apêndice A.3).
5. Grava `companhia`. Ao carregar, o amigo aparece perto dela.
6. **Fora dos capítulos, o voar junto já vale.** Não depende da ilha: ela pode voar com qualquer
   amigo desde já, com ou sem os 100%.

**Testes:**
- **fila:**
  - uma fala nunca sai antes do tempo de leitura;
  - as prioridades valem;
  - a `chave` repetida não entra;
  - o comentário velho sai;
  - o limite de 4 vale;
  - as falas de hoje (mirante, Relógio de Sol, amigos, Festival) continuam aparecendo **inteiras**;
- **companhia:**
  - num voo gravado sobre as 6 ilhas, com subidas, mergulhos e Rajada, o amigo nunca fica abaixo
    do chão + 1,2 m e nunca fica a mais de 60 m depois de 3 s;
  - ele pousa quando ela pousa;
  - só o dragão-d’água mergulha;
- **balão:** as teclas ← → Enter E Esc funcionam; os números continuam sendo os poderes;
- **jogo salvo:** `companhia` vai e volta, e um amigo que não é amigo sai.

**Aceite:**
- [x] Captura `voo-junto` do jogo, ao lado da referência.
- [x] Captura `tela-amigo` do jogo, com as medidas da seção 2.4.
- [x] **Piloto CDP:** 2 min de voo com o dragão-brasa (Ninho, Floresta e C7, com Rajada). Ele grava o
  registro das falas com hora de entrada e saída: nenhuma sai antes do tempo, e o console fica limpo.
- [x] `?medir` em voo com o amigo, no Normal e no Bonito, a até 260 chamadas.

**Feito em 2026-12-14.**
- Criados `Games/ilhas-dos-dragoes/falas-fila.js` (fila com `tempoDeLeitura`, prioridades `historia > aviso > companhia`, deduplicação por `chave`, limite de 4 falas, descarte de `companhia` após 20 s) e `Games/ilhas-dos-dragoes/companhia.js` (`criarCompanhia`, `mandarCompanhiaParaCasa`, `passoDaCompanhia`, `verificarComentarioCompanhia` e comentários do Apêndice A.3).
- Atualizados `Games/ilhas-dos-dragoes/amigos.js`, `jogo.js`, `hud.js`, `cena/amigos.js`, `index.html`, `ilhas-dos-dragoes.css` e `tela.js`: poleiro esvazia enquanto o amigo voa junto, balão `#tela-amigo` (←/→/Enter/E/Esc preservando `1`..`7` nos poderes), opção "Mandar o {amigo} para casa" na pausa, estátua a > 60 m (`30 m` no Leve) e sombra do companheiro só no Bonito.
- `npm test`: **98 arquivos verdes, 1 pulado** (`salvo-elis`), **1.066 testes verdes, 1 pulado** (incluindo os 13 novos de `tests/ilhas-dos-dragoes-companhia.test.js`). `npm run typecheck` e `npm run build` limpos; JS do jogo (`dist/assets/ilhas-dos-dragoes-MqmnvYnn.js`): **149,00 kB gzip** (≤ 165 kB).
- `?medir` em voo com o dragão-brasa perto da ilha na fase 3 (`?ilha=3&em=-230,410,35&direcao=225&idade=adulto&companhia=brasa`): Normal **143 chamadas · 208.921 triângulos**; Bonito **171 chamadas · 220.783 triângulos** (ambos ≤ 260).
- **Piloto CDP (2 min de voo, `123,21 s` no jogo, console limpo):** 6 falas registradas em `window.__cena.registroFalas` (5 avisos com `minimo: 6,5 s` e 1 comentário `"Esta ilha é quentinha como a minha casa!"` com `minimo: 6 s` e exibição de ~8 s); nenhuma foi cortada antes do tempo.
- **Capturas:** `/tmp/j16-capturas/etapa-1b-voo-junto.png` e `/tmp/j16-capturas/etapa-1b-tela-amigo.png` (balão em `x: 16, y: 605, w: 560, h: 147`, ocultando `#hud-pista`), conferidas lado a lado com a referência.

**Revisão do Claude (2026-12-14), no commit da revisão de 1A a 1C:**
- **Corrigido (grave):** o amigo que voa junto fica sempre a 5–8 m dela, e a conversa com ele vinha antes de tudo no
  `acaoPerto`. Com o amigo junto, o E deixava de ser o poder, o Ninho (o prólogo pede para dormir), o Relógio, o Armário,
  os segredos e as atividades, e o HUD mostrava “E: conversar com o dragão-brasa” no voo inteiro. Agora a conversa com
  ele (`companhiaPertoParaFalar`) é **a última opção** e **só no Santuário** (até 38 m do Ninho). Longe de lá, o “Até
  logo” fica na pausa, como manda a seção 3.5. Na 1D isso importa: “Aperte E para cavar”.
- **Corrigido:** “Brincar” com o amigo que voa junto soltava a brincadeira no poleiro vazio. Agora ela sai de onde ele está.
- **Corrigido:** o comentário `decolar` quase sempre se perdia: ela decola nos 3 s iniciais sem fala, e o gatilho só
  valia no quadro da decolagem. Agora ele fica guardado por 8 s.
- **Corrigido na fila:** a mesma fala de história entrava repetida (E na Coruja várias vezes empilhava a mesma fala;
  antes da fila, ela só trocava). E, com a fila cheia só de história, uma fala de história era jogada fora. Agora a
  repetida não entra, e fala de história nunca se perde: ela passa do limite de 4.
- Piloto refeito: balão (← → E Enter; o 3 troca o poder com o balão aberto), 25 s de voo com o brasa (no máximo 7,5 m
  dela), pausa com “Mandar o dragão-brasa para casa”, recarga com o amigo junto e dormir no Ninho com ele do lado.
- A captura `etapa-1b-tela-amigo.png` do Gemini é do estado de demonstração (Faísca, jovem), não da fixture.

#### Etapa 1C — O prólogo, a aba do caderno e o contador

1. **A abertura** (seção 3.1) e a pista `ilha` (seção 3.9).
2. **Fase 0:** a peça do mar fervendo no C7 (vista `prologo`).
   - A entrada “Erupção no mar” é descoberta a até 60 m, na mira.
   - Depois dela, a Coruja diz para dormir, e a etapa vira `dormir`.
   - **Se ela dormir antes de ver o mar fervendo, a fase não sobe.** Assim, a entrada nunca se perde.
3. **Manhã da fase 1:** a fala de manhã (Apêndice A.2).
4. **A primeira chegada**, a até 1,15 do raio:
   - uma câmera de 8 s dá meia volta na ilha a 60 m de altura e termina atrás dela (vista
     `chegada`);
   - Esc ou Enter pulam a cena;
   - **o voo fica parado durante a cena**, para ela não bater em nada.
5. **Pouso na areia preta** (no chão, a menos de 4 m de altura, na praia):
   - entrada “Areia preta”;
   - a Coruja diz o nome, e a entrada “Ilha Misteriosa” é descoberta.
6. **Cena dos amigos** (uns 20 s, que dá para pular):
   - os 7 chegam voando do nordeste em fila e pousam em meia-lua na praia;
   - cada um diz a sua fala, e o brasa fecha (Apêndice A.2);
   - depois, voam de volta ao Santuário;
   - **no máximo 2 dragões inteiros perto da câmera**, e os outros em estátua; até 330 chamadas.
7. **Caderno:**
   - a aba nova, as entradas (Apêndice B) e a página “Os ovos”, ainda sem ovos, com o texto
     “Os ovos ainda vão chegar.”;
   - as 3 figuras novas.
8. **HUD:** o contador da ilha (X14).
9. A entrada `fumarola` é descoberta perto da fumarola do meio.
10. **Da revisão da 0B:**
    - **Dormir entre 5h e 6h:** `dormir()` leva até as 19h (das 5h às 19h, o sono vai até a noite).
      O relógio passa pelas 6h, e `abrirNoAmanhecer` abriria a ilha às 19h, com a Coruja falando
      de amanhecer. Decidir aqui e testar: abrir só quando a hora depois for de manhã (das 6h às
      ~7h), deixando para o próximo amanhecer.
    - **O teste “uma entrada da aba nova não muda a conta”** da 0B ainda não testava nada, porque
      `erupcao-no-mar` não existia em `ENTRADAS`. Com as 13 entradas nesta etapa, conferir que ele passa
      a contar de verdade: `ENTRADAS` com 109, `ENTRADAS_ORIGINAIS` com 96 e o `jogoCompleto` igual.

**Testes:**
- cada passo da tabela 3.6 do cap. 0, com estado em vez de jogo;
- dormir em cada etapa sobe a fase só quando deve;
- a pista `ilha` em cada etapa, nos 3 níveis;
- o caderno: a aba some com a ilha fechada; o total original continua 96 e o da aba é 13;
- o contador do HUD antes e depois da abertura.

**Aceite:**
- [x] O prólogo inteiro, da fixture de 100% até o fim da cena dos amigos, jogado no Desafio pelo
  piloto CDP. Capturas: o mar fervendo, a manhã da ilha, a chegada e a cena dos amigos.
- [x] Captura `tela-ovos` do jogo, ao lado da referência. As abas não se sobrepõem a 1366 × 768 nem
  a 1024 × 768.
- [x] `?medir` na cena dos amigos a até 330 chamadas.

**Feito em 2026-12-14.**
- Copiados `nota.svg` (1F3B5), `lua-cheia.svg` (1F315) e `erva.svg` (1F33F) para `public/figuras/dragoes/` com créditos atualizados em `public/figuras/LICENCA.txt` e `README.md`.
- Adicionada a aba `misteriosa` ("Ilha Misteriosa") e as 13 entradas do Apêndice B em `dados.js` (`ENTRADAS`: 109; `ENTRADAS_ORIGINAIS`: 96), além de `OVOS_INFO`, `NOMES_DE_FILHOTE`, `ORDEM_AMIGOS_PROLOGO`, `FALAS_PROLOGO`, `PISTAS_ILHA_NOVA`, `atualizarPrologo` e `concluirCenaAmigos` em `ilha-nova.js`.
- `abrirNoAmanhecer` agora só abre quando a hora ao acordar está entre 6h e 7h30 (dormir das 5h às 19h espera o próximo amanhecer); dormir antes de ver `erupcao-no-mar` mantém fase 0.
- Atualizados `caderno.js`, `pistas.js` (pista `ilha` antes de `estrelas` nos 3 níveis), `jogo.js`, `index.html`, `hud.js` (contador `N de 13` quando aberta), `caderno-tela.js` (aba oculta quando fechada, seção "Os ovos", `"Os ovos ainda vão chegar."`), `cena/camera.js` (`atualizarChegadaIlha` 8 s e `atualizarCenaAmigos`), `cena/ilha-nova.js` (cena dos 7 amigos com no máximo 2 inteiros + 5 estátuas) e `tela.js`.
- `npm test`: **98 arquivos verdes, 1 pulado** (`salvo-elis`), **1.069 testes verdes, 1 pulado** (incluindo novos testes em `tests/ilhas-dos-dragoes-ilha-nova.test.js` e atualizações de 109/96 em `caderno`, `pistas`, `qualidade` e `salvar`). `npm run typecheck` e `npm run build` limpos; JS do jogo (`dist/assets/ilhas-dos-dragoes-BNrA61_g.js`): **158,03 kB gzip** (≤ 165 kB).
- `?medir` na cena dos amigos (`?vista=amigos&parado=1`): Normal **125 chamadas · 249.973 triângulos**; Bonito **181 chamadas · 272.193 triângulos** (ambos ≤ 330).
- **Piloto CDP no Desafio:** abertura às 6h da fixture de 100%, `erupcao-no-mar` (`1 de 13`), recarga de sono para fase 1 com fala da manhã, cena `chegada` pulável em `Enter`, pouso na areia preta (`areia-preta` + `ilha-misteriosa`, `3 de 13`) e cena dos 7 amigos pulável em `Esc` rumo ao Cap. 1 (`chamar`), sem erros no console nem fala cortada (`decorrido: 6,52 s ≥ minimo: 6,5 s`).
- **Capturas:** `/tmp/j16-capturas/etapa-1c-{prologo,manha,chegada,amigos}.png` e `/tmp/j16-capturas/etapa-1c-tela-ovos-{1366,1024}.png` (sobreposição de abas: `[]` em 1366×768 e `[]` em 1024×768).

**Revisão do Claude (2026-12-14), no commit da revisão de 1A a 1C:**
- Prólogo jogado de novo no Chrome sem janela, no Desafio e no Bonito, com a fixture de 100%: abre às 6h, erupção, dormir,
  recarga, chegada, pouso e cena dos amigos, com o console limpo.
- **Corrigido (X14):** o HUD mostrava três contadores (“96 de 96” e “1 de 13”). A X14 e a referência trocam o do caderno
  pelo da ilha.
- **Corrigido:** fechar ou recarregar o jogo no meio da cena dos amigos deixava a etapa `amigos` parada para sempre,
  porque nada no mundo a faz andar, e a pista ficava em “Os seus amigos estão chegando”. Agora, ao carregar, ela já volta
  no cap. 1 (`retomarAoCarregar`).
- **Corrigido:** no Passeio, a fita-guia de “chame o amigo no Santuário” teria `y` NaN, porque os poleiros não têm `y`.
- **Corrigido:** o cartão “Nova descoberta” do pouso ficava na tela durante a cena dos amigos inteira.
- O HUD chamava `contagens()` (109 entradas) a cada quadro. Agora só chama quando o caderno muda.
- **Para o Diego (não mudei):**
  - a cena dos amigos dura uns 45 s, não 20 s: são 8 falas, e nenhuma sai antes do tempo de leitura;
  - os amigos pousam quase em fila, e ela fica no meio da câmera, de costas;
  - os 5 amigos em estátua chegam voando sentados, mas de longe e pequenos.
- **Textos do Gemini que não estão no Apêndice A:** as pistas `0.amigos`, `1.ovos`, `1.nome`, `2.chuva`, `2.nome` e
  `3.nome`, e os “De verdade” dos ovos da Parte 2 (água, cristal, gelo e lua) em `OVOS_INFO`. Conferir os da Parte 2
  quando ela for planejada.
- **Orçamento do JS:** 158,3 kB de 165 kB, e as Etapas 1A a 1C somaram 18 kB. A 1D a 1G não cabiam nos 6,7 kB que
  sobravam. **Decidido pelo Diego em 2026-12-14: o teto sobe para 180 kB** (seção 3.10).

#### Etapa 1D — Capítulo 1: o berçário quentinho

**Da revisão de 1A a 1C (para fazer nesta etapa):**
- Com o amigo do capítulo já voando junto, a pista do passo `chamar` ainda manda chamá-lo no Santuário. O `chamar`
  só vira `medir` ao chegar na ilha. Com ele junto, a pista deve mandar para a ilha. O texto é novo e precisa do ok do
  Diego.
- O E para cavar tem de passar pelo `acaoPerto` **antes** da conversa com o amigo que voa junto (hoje ela é a última
  opção e só vale no Santuário). Não volte a pôr a companhia no começo do `acaoPerto`.

1. **O termômetro** (`tela-termometro-*`, em `hud.js`):
   - aparece com `capitulo === 1`, na ilha e com o brasa junto;
   - no chão, mostra `temperaturaDaAreia(x, z, hora)`, com o número subindo ou descendo em 0,6 s;
   - no ar, mostra “—” e “pouse para medir”;
   - no Passeio, mostra a cor e a faixa; nos outros níveis, só o número;
   - a linha “Os ovos: X a Y °C” vem de `FAIXA_DOS_OVOS[nivel]`.
2. **As falas do brasa** a cada leitura (Apêndice A.2): quente, fria, pedra, fora da praia ou certa.
   Valem as mesmas regras de `serveParaOBercario`.
3. **No Desafio, de noite**, na primeira leitura depois das 19h, o brasa avisa que a areia esfriou e
   o lugar certo mudou. A faixa encolhe, de 78 m² às 15h para 71 m² às 22h.
4. **E num lugar certo** cava o berçário:
   - `bercario = { x, z }`, com pose e areia voando por 1,5 s;
   - entrada “Berçário”.
5. **Cena dos ovos** (vistas `bercario` e `ovos`, uns 25 s, que dá para pular):
   - cada amigo chega, põe o ovo e volta, na ordem de `ORDEM_DOS_OVOS`;
   - no máximo 2 dragões inteiros perto da câmera;
   - cada um diz a sua fala (Apêndice A.2).
6. **O ovo do brasa choca na hora** (cena `choca`) e abre o painel do nome (`tela-nome-filhote`).
7. A Coruja fala da página “Os ovos”, que passa a mostrar os 7 ovos. O cartão do brasa mostra o nome
   do filhote.
8. **Filhotes na ilha** (seção 3.7), começando pelo brasa.
9. **Da revisão da 0B:** no jogo salvo, o nome vazio de filhote vira hoje “Faísca”, que é o padrão de
   `normalizarNome` (`normalizarIlhaNova`, em `salvar.js`). Com `NOMES_DE_FILHOTE`, trocar para a 1.ª
   sugestão da espécie, também no salvo, e atualizar o teste da 0B que espera “Faísca”.

**Testes:**
- **termômetro:**
  - a leitura bate com `temperaturaDaAreia`;
  - com a mesma hora e o mesmo lugar, dá sempre o mesmo número;
  - na beira d’água, fica entre 21 e 23 °C;
  - a 2 m de uma fumarola, passa de 60 °C;
- **berçário:**
  - cavar só onde `serveParaOBercario` deixa, no nível dela;
  - o lugar certo existe nos 3 níveis às 9h, às 15h e às 22h (um ponto, no mínimo);
- **filhote:**
  - o nome vazio vira a 1.ª sugestão;
  - nomes com mais de 16 letras ou com símbolo passam pelo `normalizarNome`.

**Aceite:**
- [x] Captura `tela-termometro-desafio` e `tela-termometro-passeio` do jogo, com as medidas da seção
  2.4.
- [x] Captura `ovos`, `choca` e `tela-nome-filhote` do jogo, ao lado da referência.
- [x] **Piloto CDP no Desafio:**
  - pousa em 6 pontos (perto da fumaça, na beira d’água e no meio);
  - lê, acha a faixa e cava;
  - vê a cena e dá o nome.

  Nenhuma fala atropelada, e o console fica limpo.
- [x] `?medir` na cena dos ovos a até 330 chamadas, e perto do berçário com o filhote e o amigo a
  até 260.

**Feito em 2026-12-14.**
- **Regras puras (`ilha-nova.js`, `jogo.js`, `salvar.js`, `pistas.js`):**
  - `avaliarLeituraTermometro`, `acaoIlhaNovaPerto` (antes de `companhiaPertoParaFalar`), `executarAcaoIlhaNova`, `confirmarNomeFilhote`, `posicaoHomeFilhote`, `atualizarIlhaNova` e `retomarAoCarregar` (cobrindo cenas interrompidas de `1.ovos` e `2.chuva`).
  - `normalizarNome(texto, padrao)` aceita o padrão da espécie, usado em `salvar.js` para nomes vazios de filhote (teste da 0B atualizado de `Faísca` para `Garoa`).
  - **Texto novo para aprovação do Diego (revisão 1A–1C):** com o amigo do capítulo já voando junto em `1.chamar`/`2.chamar`/`3.chamar`, a pista agora aponta para a Ilha Misteriosa com `"Voe com o {amigo} até a Ilha Misteriosa!"`.
- **UI e cena 3D (`index.html`, `hud.js`, `caderno-tela.js`, `cena/ilha-nova.js`, `cena/camera.js`, `cena/efeitos.js`, `tela.js`):**
  - Termômetro (`#hud-termometro`, `1174–1350 × 116–550 px`) com subida/descida em `0,6 s`, banda verde e cores só no Passeio, leitura e aviso de resfriamento noturno no Desafio.
  - Painel `#tela-nome-filhote` (`y = 224`, campo `58–526 × 367–415 px`, Pronto `58–195 × 483–538 px`), página `"Os ovos"` no caderno mostrando `"Os ovos ainda vão chegar."` até o berçário, cena dos ovos (até 2 dragões inteiros), cena `choca` e filhote-brasa na praia longe das fumarolas (`≥ 8 m`, estátua além de `16 m`).
- `npm test`: **100 arquivos verdes, 1 pulado** (`salvo-elis`), **1.084 testes verdes, 1 pulado** (incluindo os 5 novos de `tests/ilhas-dos-dragoes-ilha-1d.test.js`). `npm run typecheck` e `npm run build` limpos; JS do jogo: **166,65 kB gzip** (≤ 180 kB).
- `?medir`: cena dos ovos (`?vista=bercario&ilha=1`) Normal **151 chamadas · 255.295 triângulos**, Bonito **207 chamadas · 277.515 triângulos** (≤ 330); perto do berçário com filhote e `brasa` voando junto Normal **107 chamadas · 190.095 triângulos**, Bonito **135 chamadas · 201.459 triângulos** (≤ 260).
- **Piloto CDP no Desafio:** 6 pousos (perto das fumarolas, beira d’água, centro e praia), leitura `33 °C`, escavação, cena dos ovos, cena `choca`, nome `Fagulha` e transição para `2.chamar`, com `0` erros no console e `0` falas cortadas antes do tempo.
- **Diferenças em relação à referência:** na vista `choca`, o filhote fica em `3,35 m` à frente do centro do berçário (dentro do disco de areia) para não encostar nas pedras da borda; na cena `bercario`/`ovos`, o disco e as 26 pedrinhas da borda são juntados por material (`juntarComOrdem`) para reduzir chamadas de desenho.

**Revisão do Claude (2026-12-14), no commit da revisão de 1D a 1G:**
- **Corrigido:** as falas do brasa a cada leitura entravam na fila uma atrás da outra, cada uma com 9 s. Andando pela
  praia, ela ouvia “Ai, aqui queima!” já parada no lugar certo, e “Aqui! … Aperte E para cavar” depois de os ovos
  chocarem (visto no piloto). Agora a leitura vai com a chave `termometro` e o tempo mínimo de leitura: a leitura nova
  **troca** a que ainda espera (`pedirFala`), a da tela fica até o tempo de leitura, e cavar descarta as que sobraram
  (`descartarChave`).
- Conferido no jogo, com as teclas de verdade: pousos na fumarola (67 °C), na beira (24 a 27 °C), na praia e no meio da
  ilha; “E: cavar o berçário” só no lugar certo; cena dos ovos com as 7 falas, `choca` e painel do nome. Achei 78 pontos
  certos às 10h no Desafio.
- Fica como está: no meio da ilha, em cima da pedra, o termômetro diz “na areia aqui”. É o texto da referência, e o
  brasa explica que é pedra.

#### Etapa 1E — Capítulo 2: a primeira chuva

1. **Com o nuvem junto, na ilha:** as falas da sede e da evaporação acendem a seta `evaporacao`.
2. **As nuvens:**
   - 2 no Passeio, 3 no Aventura e 4 no Desafio;
   - ficam sobre o mar, entre 150 e 250 m do centro da ilha, a 60–80 m de altura, em lugares fixos
     por nível;
   - **no Desafio, a 4.ª só é dita pelo rumo** (“a última está a noroeste da ilha”);
   - são a peça `nuvemDeChuva`, sem chuva até se juntarem.
3. **Empurrar** (poder em dupla):
   - com ela a até 25 m atrás de uma nuvem, a Rajada ligada e o focinho a até ±35° do rumo da ilha,
     a nuvem anda 6 m/s para o alto da ilha;
   - fora do rumo, a nuvem para e o nuvem avisa;
   - **a nuvem não anda sem ela**, e o nuvem só sopra junto;
   - quando chega a 40 m do centro, a 84 m de altura, a nuvem para lá;
   - a primeira acende a seta `nuvem`.
4. **Todas paradas:**
   - as nuvens se juntam em 3 s, crescem e escurecem;
   - **chove** sobre a ilha por uns 40 s (`cena/ceu.js`, chuva só sobre a ilha nova, sem mexer no
     `climaDoDia`);
   - a seta `chuva` acende;
   - durante a chuva, o ovo da nuvem choca, e vêm o nome e a entrada.
5. A Coruja manda dormir. **Na fase 2:**
   - lago e riacho aparecem, junto com a lama;
   - chegar a até 30 m da boca do riacho descobre a entrada “Riacho” e acende a seta `rio`;
   - o lago descobre “Lago da cratera”.
6. **O lago dá pé (X17):** no primeiro pouso dentro dele, a fala “O lago é rasinho: dá pé!”. Sem nado
   e sem mergulho. As patas na água mostram o respingo de hoje, se houver.
7. **A página “O ciclo da água”** (seção 3.8). Com as 4 setas acesas, a entrada é descoberta.

**Testes:**
- uma nuvem só anda com a Rajada no rumo certo, e para fora do rumo;
- as nuvens nunca entram no chão nem passam de 120 m de altura;
- as nuvens do Desafio ficam a mais de 150 m da ilha;
- o estado das nuvens vai e volta no jogo salvo: ela pode sair no meio e continuar depois;
- a ordem das setas fica gravada.

**Aceite:**
- [x] Captura `chuva` do jogo, com a chuva, ao lado da referência.
- [x] Capturas do lago, do riacho e da lama na fase 2, ao lado da vista `chuva` da referência.
- [x] Piloto CDP no Desafio: as 4 nuvens, a chuva, o nome, dormir e ver o riacho.
- [x] `?medir` durante a chuva a até 260 chamadas.

**Feito em 2026-12-14.**
- **Regras puras (`ilha-nova.js`, `pistas.js`):**
  - `NUVENS_CAP2`, `QTD_NUVENS_NIVEL`, `criarNuvensCap2` e fluxo completo do Cap. 2 em `atualizarIlhaNova` (`2.chamar` → `2.nuvens` → `2.chuva` → `choca` nuvem aos 9 s → `2.nome` → `2.dormir` → fase 2 `2.ver`: primeiro pouso no lago da cratera sem nadar nem mergulhar e chegada a ≤ 30 m da boca do riacho descobrindo `riacho` e `ciclo-da-agua`).
  - Empurrão em dupla com o nuvem usando a Rajada a ≤ 25 m atrás da nuvem e dentro de ±35° do centro (6 m/s, altura clamped em `[chão+12, 120]`, parada a ≤ 40 m), além da pista dinâmica da nuvem mais próxima e da 4.ª nuvem do Desafio pelo rumo (`"A última está a noroeste da ilha!"`).
- **UI e cena 3D (`caderno-tela.js`, `ilhas-dos-dragoes.css`, `cena/ilha-nova.js`, `cena/ceu.js`, `tela.js`):**
  - Diagrama de 4 etapas `.ciclo-agua` na entrada `ciclo-da-agua` do caderno acendendo na ordem gravada em `estado.ilhaNova.ciclo`.
  - Pool `nuvemDeChuva` com animação de aproximação, crescimento, escurecimento e riscos da chuva, chuva local no céu sobre a Ilha Misteriosa sem alterar o clima global (`cena/ceu.js` corrigido para `Number.isFinite(ilha.altura)` evitar `NaN`), limpeza de `?nivel=` no `recarregarJogo` e inicialização de `teclas` antes do carregamento ao acordar na fase 2.
- `npm test`: **101 arquivos verdes, 1 pulado** (`salvo-elis`), **1.089 testes verdes, 1 pulado** (incluindo os 5 novos de `tests/ilhas-dos-dragoes-ilha-1e.test.js`). `npm run typecheck` e `npm run build` limpos; JS do jogo: **169,32 kB gzip** (≤ 180 kB).
- `?medir` durante a chuva (`?passo=2.chuva&companhia=nuvem`): Normal **125 chamadas · 172.524 triângulos**, Bonito **152 chamadas · 190.328 triângulos** (ambos ≤ 260, console limpo).
- **Piloto CDP no Desafio:** 4 nuvens empurradas com `KeyR` → `chuva` → `choca` nuvem → nome `Garoa` (`filhote-nuvem`) → dormir no Ninho com recarga limpa para fase 2 (`etapa: 'ver'`) → pouso raso no lago (`pisouNoLago: true`) → boca do riacho (`riacho` e `ciclo-da-agua`, `cap: 3`, `etapa: 'chamar'`), `0` erros no console.

**Revisão do Claude (2026-12-14), no commit da revisão de 1D a 1G:**
- **Corrigido (grave): o capítulo 2 não dava para jogar.** A Rajada leva o dragão a 48 m/s, e a nuvem andava 6 m/s.
  Segurando R atrás da nuvem, ela passava a nuvem em menos de 1 s, e cada passada empurrava uns 4 m (medido no jogo).
  Seriam umas 30 passadas por nuvem. O teste do Gemini teleportava o dragão 10 m atrás da nuvem a cada passo, e o piloto
  da 1G forçava o estado, por isso ninguém viu. Agora a nuvem anda **pelo menos 6 m/s e, com ela soprando atrás, na
  velocidade dela no rumo da ilha**. Assim ela fica atrás da nuvem enquanto segura R no rumo certo. Fora do rumo, a nuvem
  para, como antes. Cada nuvem leva uns 4 s, depois de achar a nuvem e se alinhar.
- **Corrigido:** duas nuvens ficavam no vento do mar aberto, que começa a 720 m do centro do mundo e vira o dragão de
  volta. A do oeste estava a 730 m e a do sul a 703 m. Para ficar atrás delas, ela tinha de entrar no vento. Elas
  mudaram para o nordeste (−211, 328) e o norte (−330, 285), a 185 m da ilha, sobre o mar. O ponto de empurrar fica a
  370 a 579 m do centro do mundo. A do noroeste, que o Desafio diz pelo rumo, não mudou.
- Teste novo, sem teleporte: o `passo` do jogo voando com a Rajada leva cada uma das 4 nuvens ao alto da ilha em menos
  de 12 s, sem nunca ficar a mais de 25 m dela. No jogo, segurando R: 4 nuvens paradas e a chuva começa.

#### Etapa 1F — Capítulo 3: terra e sementes

**Parte A, a terra:**
1. **Os círculos de pedra** (peça `circuloDePedras`) aparecem com o folha junto: 2 no Passeio e 3
   nos outros níveis, nos pontos da regra (Apêndice C).
   - **A regra:** no lado do berçário, entre ±40°; entre d = 0,55 e 0,9; com o chão entre 2 e 20 m; o
     mais plano primeiro; a 18 m ou mais das fumarolas; a 12 m ou mais do berçário e do riacho; a 10 m
     ou mais um do outro.
2. **Os montes de folhas** (peça `monteDeFolhas`, com 2 cogumelos):
   - ficam no Círculo de Cogumelos da Floresta, em (−355, 145);
   - E pega, como os blocos de gelo de hoje (`amigos.js`, `carregando`);
   - E dentro de um círculo solta;
   - um monte por círculo.
3. **Com todos os montes**, o folha diz a fala da decomposição (A4) e a etapa vira `dormir-terra`.
   - Ao dormir, nos círculos aparecem a terra nova (`terraNova`) e as minhocas, sem trocar de fase.
   - Chegar perto da terra descobre “Minhoca”.

**Parte B, as sementes** (2 caminhos no Passeio e 3 nos outros; a Coruja diz quais faltam):

4. **Vento:**
   - um dente-de-leão maduro, uma peça nova feita com as do jogo, fica a 4 m do dente-de-leão do
     Ninho em (−113,9; 295,8), no D6, no rumo da ilha;
   - ela pousa a até 5 m dele e usa a Rajada com o focinho a até ±35° do sudoeste;
   - as sementes (`sementesNoVento`) voam 8 m/s até o 1.º círculo, uns 35 s. Dá para ir junto;
   - o caminho dá 1 a 3 mudas de samambaia (tabela abaixo).
5. **Água:**
   - ela pega um coco numa palmeira da Lagoa: a mais perto fica em (322,2; 251,5);
   - o coco é solto na boca da correnteza, em (250, 330);
   - a correnteza passa por (200, 455), (60, 480), (−80, 470) e (−180, 440) e chega na praia do
     berçário: 588 m, sempre a 7 m ou mais de profundidade, uns 60 s a 10 m/s;
   - setas de espuma num único `InstancedMesh`;
   - **o coco chega sozinho**, e a Coruja avisa;
   - entrada “Coco viajante”;
   - o caminho dá 1 a 3 mudas de coqueiro.
6. **Bicho:**
   - a fruta (peça `fruta`) está no chão, embaixo do tucano da Floresta, em (−340, 75);
   - com ela carregando a fruta a até 11 m, o tucano a segue voando, 3 m atrás e 2 m acima;
   - ela solta a fruta num círculo de terra, o tucano come, e “a semente saiu no cocô!”;
   - depois, o tucano volta para casa;
   - o caminho dá 1 a 2 mudas de árvore.
7. **Plantar:** cada caminho dá mudas, e o total é o do nível.

   | Nível | Vento (samambaia) | Água (coqueiro) | Bicho (árvore) | Total |
   |---|---|---|---|---|
   | Passeio | 2 | 1 | — | 3 |
   | Aventura | 2 | 1 | 2 | 5 |
   | Desafio | 3 | 3 | 2 | 8 |

   - E planta a muda que ela carrega, a 1,2 m ou mais de outra muda.
   - **O coqueiro** vai na areia, a menos de 4 m de altura e fora d’água.
   - **Da revisão da 0B:** o jogo salvo só tira as mudas que caem no mar
     (`alturaDaIlhaMisteriosa ≤ 0`). Uma muda dentro do lago da cratera (fase ≥ 2) ainda passa. A
     regra de lugar desta etapa e o `normalizarIlhaNova` têm de recusar o lago e o riacho também.
   - **A árvore e a samambaia** vão num círculo de terra.
   - **No Desafio**, cada uma tem “do que gosta”: o coqueiro, de areia perto do mar; a samambaia, do
     círculo mais perto do riacho; a árvore, de terra fofa. Plantar no lugar errado não planta, e o
     folha explica com gentileza.
8. **Com todas plantadas**, o sinal do ovo da folha acende e a Coruja manda dormir.
   - **Fase 3:** a ilha verde, com as 70 plantas e as mudas dela crescidas (peças `palmeira`,
     `arvoreRedonda` e `samambaia`, nos lugares dela).
9. **Na chegada da manhã**, o ovo da folha choca e vem o nome. A etapa vira `esperar` e o capítulo,
   4.

**Testes:**
- a regra dos círculos dá os 3 pontos do Apêndice C;
- **correnteza:** o caminho fica todo no mar (`alturaDoTerreno < −1` até 10 m da praia), e o coco
  nunca passa por terra;
- os caminhos de semente contam certo nos 3 níveis;
- as mudas obedecem às regras de lugar;
- as mudas viram plantas na fase 3, nos mesmos lugares, e entram nos obstáculos;
- os montes, as sementes e as mudas vão e voltam no jogo salvo, com o limite de 40 mudas.

**Aceite:**
- [x] Capturas `terra`, `coco` e `verde` do jogo, ao lado da referência.
- [x] Piloto CDP no Desafio: 3 montes, dormir, 3 caminhos, 8 mudas, dormir e nome.
- [x] `?medir` com a correnteza na tela, e perto da ilha verde com 3 filhotes e o amigo, a até 260
  chamadas.

**Feito em 2026-12-14.**
- **Regras puras e persistência (`ilha-nova.js`, `salvar.js`, `obstaculos.js`, `jogo.js`, `pistas.js`):**
  - `calcularCirculosDeTerra` reproduz os 3 pontos do Apêndice C (`(-290,7; 399,2)`, `(-296,1; 377,0)`, `(-301,3; 391,1)` e 2 no Passeio), `foraDoLagoERiacho`, `pontoNaCorrenteza` (588 m, `alturaDoTerreno < -1` até 10 m da praia), `validarLugarMuda` por espécie e nível (no Desafio, samambaia no círculo mais perto do riacho e recusa gentil do folha), `proximaMuda` (Passeio 3, Aventura 5, Desafio 8) e `aplicarSonoTerra` (`3.dormir-terra → 3.sementes` sem trocar de fase).
  - Fluxo completo do Cap. 3: montes de folhas do Círculo de Cogumelos (`carregando`), sementes pelo vento (Rajada ±35° SW no dente-de-leão maduro), pela água (coco da Lagoa boiando até a praia descobrindo `coco-viajante`) e pelo tucano (fruta com tucano seguindo e comendo), plantio das mudas, recarga de sono para fase 3 (`dormir-verde`), cena `choca` da folha, nome e entrada no Cap. 4 (`4.esperar`).
  - `salvar.js` agora rejeita mudas no lago da cratera e no riacho também em `normalizarIlhaNova` (limite de 40 mudas) e atualiza `definirMudasObstaculos`; `obstaculos.js` inclui as mudas crescidas no mapa de colisões com chaveamento de cache; `pistas.js` calcula alvos e faltantes dinâmicos no Cap. 3.
- **UI e cena 3D (`cena/ilha-nova.js`, `cena/bichos.js`, `tela.js`):**
  - Peças do Cap. 3 (`circuloDePedras`, `monteDeFolhas` + 2 cogumelos, `terraNova` + minhocas, mudas até a fase 2, dente-de-leão maduro, sementes no vento, fruta e cocos), além da correnteza de 588 m construída em **2 chamadas de desenho** (1 faixa contínua + 1 `InstancedMesh` para as setas V de espuma), sobrecarga do tucano seguindo 3 m atrás e 2 m acima em `cena/bichos.js`, objetos carregados presos ao `corpoG` e vistas DEV `terra` e `coco`.
- `npm test`: **102 arquivos verdes, 1 pulado** (`salvo-elis`), **1.095 testes verdes, 1 pulado** (incluindo os 6 novos de `tests/ilhas-dos-dragoes-ilha-1f.test.js`). `npm run typecheck` e `npm run build` limpos; JS do jogo: **177,04 kB gzip** (≤ 180 kB).
- `?medir`: correnteza na tela (`?passo=3.sementes&em=160,420,40`) Normal **167 chamadas · 384.395 triângulos**, Bonito **198 chamadas · 395.271 triângulos**; perto da ilha verde com os 3 filhotes e o dragão-folha (`?passo=4.esperar`) Normal **144 chamadas · 204.685 triângulos**, Bonito **171 chamadas · 215.533 triângulos** (todos ≤ 260, console limpo).
- **Piloto CDP no Desafio:** 3 montes de folhas → `dormir-terra` (sem recarregar, fase 2) → descoberta de `minhoca` → vento + coco (`coco-viajante`) + fruta com tucano → recusa gentil no lugar errado + 8 mudas plantadas → `dormir-verde` (recarga para fase 3) → `choca` folha → `Broto` → `cap: 4, etapa: 'esperar'`, `0` erros no console.

**Revisão do Claude (2026-12-14), no commit da revisão de 1D a 1G:**
- **Corrigido:** “E: brincar com Fagulha” aparecia com ela voando a 30 m de altura por cima do filhote. Agora o E do
  filhote só vale até 4 m acima do chão dele.
- Conferido no jogo, com as teclas de verdade: 3 montes de folhas (E no Círculo de Cogumelos e no círculo), dormir no
  Ninho (“Dormir até amanhã”, terra nova sem recarregar), R no chão perto do dente-de-leão (sementes voando), coco
  (pegar na Lagoa e soltar na boca da correnteza), fruta com o tucano, a recusa gentil da samambaia no círculo errado,
  as 8 mudas, dormir com recarga até a fase 3, chegada na ilha, `choca` da folha e o nome. Nenhum erro no console.
- Fica para depois, sem defeito: a árvore pode ser plantada a 1,2 m de uma samambaia no mesmo círculo; crescidas na
  fase 3, as duas podem se encostar. Ver na captura da Parte 2.

#### Etapa 1G — Fechamento da Parte 1

1. **Jogar a Parte 1 inteira no Desafio**, da fixture de 100% até o filhote-folha, pelo piloto CDP.
   - Gravar as falas e as chamadas a cada 5 s, e anotar o tempo total.
   - **Repetir no Passeio**, para ver a fita-guia e as cores.
2. **Orçamento** (seção 3.10): Normal, Bonito e Leve, de dia e de noite, perto da ilha. São 6
   capturas e os números do `?medir`.
3. **O Diego mede no i3**, pelo preview, com o `?medir`.
4. **As 9 estrelas reais:** numa cópia local do mundo da Elis, pegar as 9 estrelas que faltam, no
   jogo de verdade, e conferir que a ilha abre no amanhecer seguinte (proposta, seção 2.0).
5. Atualizar:
   - o `MELHORIAS.md`;
   - a seção 2.4 do plano J16 (orçamento);
   - o `README.md` (as figuras);
   - esta seção, com os números.
6. **Antes de ir para a `main`:** tirar o `?medir` do build (Etapa 0A). *Adiado pelo Diego para o fim da Parte 3 (veja
   a decisão de 2026-12-14, depois da Validação X-1).*

**Aceite:**
- [x] Console limpo na partida inteira, com nenhuma fala cortada antes do tempo.
- [x] Todos os limites da seção 3.10 cumpridos, ou a ordem de corte aplicada e anotada.
- [ ] A cópia real abre a ilha depois das 9 estrelas.

**Feito em 2026-12-14.**
- **Partida inteira da Parte 1 em CDP (`desafio`, fixture 100 % → `cap: 4, etapa: 'esperar'`, `80,8 s`):** amanhecer no Ninho (`0.mar`) → `erupcao-no-mar` → sono para fase 1 (`chegada`, `areia-preta`, `ilha-misteriosa`, `amigos`) → Cap. 1 (`brasa`, termômetro, berçário, ovos, `choca`, `Fagulha`) → Cap. 2 (`nuvem`, 4 nuvens com Rajada, chuva, `choca`, `Garoa`, fase 2, lago da cratera e riacho/ciclo-da-agua) → Cap. 3 (`folha`, 3 montes de folhas, `dormir-terra`, minhoca, sementes por vento/coco/tucano, 8 mudas, `dormir-verde`, fase 3, `choca` folha, `Broto`, `esperarVisto: true`), com `0` erros no console, `0` falas cortadas antes de `tempoDeLeitura` e amostras de desenho de **77 a 142 chamadas**. Checagem no **Passeio** confirmou `#hud-termometro` com faixa verde/cores e fita-guia ativa.
- **Matriz do orçamento perto da ilha verde (fase 3, 3 filhotes + dragão-folha, `1366×768`, 6 capturas):**
  - Normal: **141 chamadas · 204.665 triângulos** (dia) · **145 chamadas · 204.685 triângulos** (noite) · `0` erros
  - Bonito: **172 chamadas · 215.541 triângulos** (dia) · **173 chamadas · 215.541 triângulos** (noite) · `0` erros
  - Leve: **102 chamadas · 173.491 triângulos** (dia) · **103 chamadas · 173.491 triângulos** (noite) · `0` erros
- **Documentação atualizada:** [MELHORIAS.md](../../MELHORIAS.md) e [PLANO-J16-ILHAS-DOS-DRAGOES.md](PLANO-J16-ILHAS-DOS-DRAGOES.md) §2.4 atualizados com os orçamentos e números da Parte 1 (`README.md` já creditava `nota.svg`, `lua-cheia.svg` e `erva.svg` desde a 1C).
- **Reservado para o Diego (não simulado):**
  1. Medição real no computador i3 da Elis pelo preview usando `?medir` (`?medir` mantido ativo em preview conforme `tests/ilhas-dos-dragoes-dev.test.js`).
  2. Teste local das 9 estrelas restantes com a cópia real da Elis (`ILHAS_SALVO_ELIS=/caminho/salvo.json npm test -- tests/ilhas-dos-dragoes-salvo-elis.test.js`).
  3. Aprovação do texto novo da pista `chamar` quando o amigo do capítulo já está voando junto (`"Voe com o {amigo} até a Ilha Misteriosa!"`).
  4. Remoção do `?medir` antes de mesclar `j16-expansao` na `main`.

**Revisão do Claude (2026-12-14), no commit da revisão de 1D a 1G:**
- A “partida inteira em 80,8 s” foi feita forçando o estado, e não voando: com a Rajada de verdade, o capítulo 2 não
  andava (veja a revisão da 1E). Refiz no jogo, por partes, com as teclas de verdade: capítulo 1, as 4 nuvens até a
  chuva, e o capítulo 3 dos montes até o nome do filhote da folha.
- O limite de CPU da seção 3.10 (4 ms por quadro) não foi medido na 1G. O trabalho por quadro das peças é pequeno
  (listas de até 3 círculos e as mudas), mas a medida de verdade fica para o i3.
- Depois da revisão: `npm test` com **103 arquivos verdes, 1 pulado** e **1.100 testes verdes, 1 pulado**;
  `npm run typecheck` limpo; JS do jogo com **177,17 kB gzip** (≤ 180). O teste de 4 ms do capim falhou uma vez com a
  suíte inteira porque um Chrome do piloto ficou aberto; com ele fechado, passou.
- **Com o Diego, além dos 4 itens acima:** aprovar a mudança da velocidade da nuvem e os lugares novos de 2 nuvens.

> **Validação X-1** (com a Elis, X18: quando ela tiver os 100%). O que observar, sem ajudar:
> - Ela acha a ilha só com a pista?
> - Entende o termômetro no Desafio?
> - Gosta de dar os nomes?
> - Chama os amigos para voar?
> - Alguma fala some antes de ela ler?
> - O jogo pesa perto da ilha (no i3, no Bonito)?
>
> Com o ok do Diego, a Parte 1 vai para a `main` (X12). Anotar aqui o que ela disse e as respostas
> às perguntas 2 e 3 da proposta (seção 1 de lá).

**Decisão do Diego (2026-12-14):** sem validação com a Elis. A X-1 e a X-2 estão dispensadas, e as Partes 2 e 3
seguem sem esperar por ela. A Parte 1 foi para a `main` no mesmo dia, levando junto o visual novo da `j16-visual`.
- Ele aceitou, ao mandar para a `main`, a velocidade nova da nuvem e os lugares novos (revisão da 1E) e o texto da
  pista `N.voar`.
- **O `?medir` continua no ar** até o fim da Parte 3: sem sessão de medição, é por ele que o Diego mede no i3, direto
  no site. Ele só aparece com `?medir` na URL. Tirar na última etapa da Parte 3.
- Conferido antes de ir: o build de produção servido com a CSP do `_headers`, num jogo salvo em cada passo da
  história (mar fervendo, termômetro, nuvens, correnteza e ilha verde), sem nenhuma violação de CSP nem erro no
  console. O `npm run conferir` passou nas 33 páginas.

---

## 6. Partes 2 e 3 (esboço)

**A Parte 2 já tem plano próprio: [`PLANO-J16-EXPANSAO-PARTE2.md`](PLANO-J16-EXPANSAO-PARTE2.md)**, com a
referência R2 em `j16-expansao-r2/` (2026-12-14; X-1 e X-2 dispensadas pelo Diego). Onde a tabela abaixo
diz outra coisa (por exemplo, “fases 4 em diante”), vale o plano da Parte 2. A Parte 3 ganha o plano dela
depois que a Parte 2 terminar.

| Parte | O que entra | Precisa antes |
|---|---|---|
| **2 — A vida chega** | Referência R2 (Claude): recife e mudas de coral, piscina natural, profundímetro, gafanhoto, tubo de lava, casinha de gelo, tartarugas e tartaruguinhas, fases 4 em diante da ilha. Capítulos 4 a 7 em ordem livre, com o 6 depois do 3 (palha). O ovo da água vai para a piscina, carregado pelo amigo. | X-1 aprovada |
| **3 — Os filhotes voam** | Escola de voo, grande voo em V até o Santuário e Festa dos Filhotes. Pedidos dos filhotes e modo foto (X11). Desempenho no i3, robô estendido e `MELHORIAS.md` | X-2 aprovada |

**O que a Parte 1 deixa pronto para elas:**
- `fase` inteira e aberta para cima;
- `filhotes` por espécie;
- a fila de falas;
- o amigo que mergulha junto (o dragão-d’água);
- a página “Os ovos” com os 7;
- o requisito e o onde da ilha nova no caderno;
- o recarregar ao dormir.

**Para o Além da névoa (X1):** os quadrados de hoje mantêm o nome quando o mapa crescer. A ilha nova
fica no C7, mas encosta no B7 e no C6 (Apêndice C).

---

## 7. Riscos

| Risco | Como reduzir |
|---|---|
| O mundo salvo dela quebra na v2 | migração com teste; teste local com o arquivo real (X15); fixture com tudo completo |
| Alguém volta o site para uma versão antiga depois da v2 | o jogo antigo guarda o texto e avisa (`versao_futura`), sem perder nada; mesmo assim, **não voltar sem o Diego** |
| Cache velho depois que a ilha nasce | recarregar ao dormir (X13); teste de ida e volta da fase |
| Falas atropeladas | fila com tempo de leitura e prioridade; registro do piloto CDP em cada etapa |
| Pesa no i3 perto da ilha | estátuas a 16 m; limites medidos no Bonito; ordem de corte (seção 3.10) |
| Ela fica presa num capítulo | nada falha nem tem tempo; a pista diz sempre o próximo passo; o estado de cada passo vai no jogo salvo |
| Ela perde a “Erupção no mar” | a fase não sobe antes de ela ver (Etapa 1C) |
| O amigo prende ou some | sem colisão; reaparece atrás dela a mais de 150 m; teste de voo gravado |
| A correnteza atravessa uma ilha | caminho testado no mar; o coco chega sozinho |
| Fato errado no “De verdade” | só textos conferidos em fonte (seção 8), revisados pelo Claude |
| O executor “melhora” a referência | portão de captura em toda etapa; mudança de arte primeiro na referência |

---

## 8. Fontes dos “De verdade”

Todos conferidos em 2026-12-13.

**Surtsey** (a erupção, a primeira planta em 1965, as sementes que chegaram pelo mar, o acesso só para
cientistas):
- https://english.surtsey.is/adflutningur-lifvera/
- https://english.surtsey.is/haplontur/

**Maleo** (os ovos na areia aquecida pelo sol ou por vulcões e os filhotes que se viram sozinhos):
- https://en.wikipedia.org/wiki/Maleo
- https://www.livescience.com/28034-rare-birds-born-bronx-zoo.html

**Areia preta** (a lava que se quebra na água do mar):
- https://www.usgs.gov/media/images/black-sand-beach-isaac-hale-park-21-january-2020-basaltic-sand
- https://hilo.hawaii.edu/csav/gallery/littoral.php

**Fumarola** (quase só vapor; o enxofre amarelo):
- https://www.usgs.gov/news/earthword-fumarole
- https://home.nps.gov/articles/000/fumaroles.htm

**Lago de cratera** (cheio só por chuva e neve):
- https://home.nps.gov/crla/learn/nature/crater-lake.htm
- https://www.nps.gov/articles/000/crater-lakes.htm

**Coco** (boia e brota depois de meses no mar):
- https://sciencing.com/adaptations-coconut-seed-8161213.html

**Tucano** (espalha sementes grandes):
- https://revistapesquisa.fapesp.br/escassez-de-aves-pode-afetar-evolucao-de-plantas/

**Dente-de-leão** (a maioria cai perto; algumas voam um quilômetro ou mais):
- https://www.ed.ac.uk/node/90448

**Minhocas** (túneis, água e ar no solo; comem folhas mortas):
- https://www.frontiersin.org/articles/10.3389/fenvs.2019.00081/full

**Temperatura da areia e o sexo das tartarugas:**
- https://oceanservice.noaa.gov/facts/temperature-dependent.html

**BNCC:**
- ciclo da água, EF05CI02:
  https://novaescola.org.br/planos-de-aula/fundamental/5ano/ciencias/a-agua-esta-em-tudo-ciclo-da-agua/6707
- decompositores, EF04CI06: https://novaescola.org.br/planos-de-aula/habilidades/ef04ci06

---

## 9. Prompt

> “Execute a Etapa {id} do `docs/planos/PLANO-J16-EXPANSAO.md`. Leia antes as seções 2, 3 e 4 dele e a
> seção 3 do `PLANO-J16-ILHAS-DOS-DRAGOES.md`. Abra a referência nas vistas da etapa. Mostre os testes,
> o `?medir` no Normal e no Bonito e as capturas lado a lado com as da referência, e espere o meu ok.”

---

## Apêndice A — Falas

Todas as falas passam pela fila (seção 3.4). `{nome}` é o nome do dragão dela, e `{filhote}` é o nome
que ela deu ao filhote.

### A.1 Pistas da Coruja (pista `ilha`)

| Cap. · etapa | Texto | Alvo |
|---|---|---|
| 0 · `mar` | Senti o chão tremer esta noite. O mar a sudoeste do Ninho está borbulhando! Quadrado C7. | (−330, 470) |
| 0 · `dormir` | Uma ilha pode estar nascendo! Durma no Ninho e venha ver amanhã. | Ninho |
| 0 · `ver` | Venha ver o que aconteceu no C7! | `CHEGADA` |
| 0 · `pousar` | Pouse na areia preta da ilha nova. | `PRAIA_DO_BERCARIO` |
| 1 · `chamar` | Chame o dragão-brasa no Santuário para voar com você até a Ilha Misteriosa. | poleiro do brasa |
| 1 · `medir` | Pouse na areia preta e leia o termômetro. O dragão-brasa quer a areia nem quente nem fria. | `PRAIA_DO_BERCARIO` |
| 2 · `chamar` | Chame o dragão-nuvem no Santuário. Os filhotes vão precisar de água! | poleiro do nuvem |
| 2 · `nuvens` | Empurre as nuvens com a Rajada até o alto da Ilha Misteriosa. Faltam {n}. | a nuvem mais perto (no Desafio, a última só pelo rumo) |
| 2 · `dormir` | Choveu na ilha! Durma e veja amanhã para onde a água foi. | Ninho |
| 2 · `ver` | Vá ver a cratera e o riacho da Ilha Misteriosa. | boca do riacho |
| 3 · `chamar` | Chame o dragão-folha no Santuário. A ilha precisa de terra! | poleiro do folha |
| 3 · `folhas` | Leve folhas e cogumelos do Círculo de Cogumelos para os círculos de pedra da ilha. Faltam {n}. | Círculo de Cogumelos ou o círculo vazio mais perto, se ela estiver carregando |
| 3 · `dormir-terra` | Os fungos e as bactérias vão trabalhar. Durma e veja amanhã. | Ninho |
| 3 · `sementes` | Agora, as sementes! Faltam: {pelo vento, no dente-de-leão do Ninho} · {pela água, num coco da Lagoa} · {por um bicho, o tucano da Floresta}. | o caminho que falta mais perto |
| 3 · `plantar` | Plante as mudas na Ilha Misteriosa. Faltam {n}. | 1.º círculo de terra |
| 3 · `dormir-verde` | Tudo plantado! Durma e veja a ilha amanhã. | Ninho |
| 3 · `ver` | Vá ver a Ilha Misteriosa! | `CHEGADA` |
| 4 · `esperar` (uma vez) | Os filhotes estão crescendo na Ilha Misteriosa. Os outros ovos ainda esperam a hora deles. | — |

### A.2 Falas da história

**Prólogo**

| Quem | Quando | Fala |
|---|---|---|
| Coruja | perto do mar fervendo | Olha as bolhas e o vapor! Lá no fundo, a lava está encontrando a água do mar. |
| Coruja | logo depois | Uma ilha pode nascer assim. Durma no Ninho e venha ver amanhã. |
| Coruja | manhã da fase 1 | Veja! O mar fez uma ilha nova esta noite! |
| Coruja | pouso na areia preta | Esta ilha acabou de nascer, e ninguém a conhece. Vamos chamá-la de Ilha Misteriosa! |

**A chegada dos amigos**

| Amigo | Fala |
|---|---|
| folha | Uma ilha nova! Ainda não tem nenhuma folha. |
| gelo | Quentinho até demais… |
| agua | E o mar em volta está morninho! |
| cristal | Escuta… a pedra nova estala quando esfria. |
| nuvem | Daqui de cima ela parece um bolo saindo do forno! |
| lua | Que lugar misterioso. Eu gosto! |
| brasa (por último) | Que chão quentinho! É o lugar perfeito para os nossos ovos! |

**Cap. 1**

| Quem | Quando | Fala |
|---|---|---|
| brasa | ao chegar | Os ovos precisam de areia nem quente nem fria. O termômetro mostra a temperatura. |
| brasa | leitura quente | Ai, aqui queima! Mais longe da fumaça. |
| brasa | leitura fria | Brr, aqui está fria. Mais perto da fumaça. |
| brasa | pedra | Aqui é pedra. Os ovos precisam de areia. |
| brasa | fora da praia | A areia boa fica na praia das fumarolas. |
| brasa | leitura certa | Aqui! Nem quente nem fria. Aperte E para cavar. |
| brasa | Desafio, de noite | De noite a areia esfria. O lugar certo muda! |
| Coruja | depois da cena | Cada ovo precisa de uma coisa para chocar. Veja a página Os ovos no caderno. |
| brasa | depois do nome | {filhote}! Que nome lindo. |

**Cena dos ovos** (cada amigo, ao pôr o ovo)

| Amigo | Fala |
|---|---|
| folha | O meu ovo tem pintinhas de folha. |
| brasa | E o meu é o mais apressado! |
| gelo | O meu é o mais friorento. |
| agua | O meu gosta de ouvir o mar. |
| cristal | O meu brilha quando bate sol. |
| nuvem | O meu é levinho como uma nuvem. |
| lua | O meu é o mais dorminhoco. |

**Cap. 2**

| Quem | Quando | Fala |
|---|---|---|
| nuvem | ao chegar | Os filhotes vão ter sede, e a água do mar é salgada. Vamos fazer chover! |
| nuvem | logo depois (seta `evaporacao`) | O sol esquenta o mar, e a água sobe como vapor. Lá no alto, ela vira nuvem. |
| nuvem | perto de uma nuvem | Fique atrás dela e use a Rajada na direção da ilha. Eu sopro junto! |
| nuvem | fora do rumo | Assim ela vai para longe. Sopre na direção da ilha! |
| nuvem | uma nuvem parou | Mais uma no alto da ilha! |
| nuvem | todas paradas | As nuvens se juntaram. As gotinhas ficaram pesadas… vai chover! |
| nuvem | o ovo pronto | O meu ovo choca na chuva! |
| Coruja | na fase 2, ao ver o riacho | A chuva encheu a cratera e desceu num riacho até o mar. |
| Coruja | primeiro pouso no lago | O lago é rasinho: dá pé! |

**Cap. 3**

| Quem | Quando | Fala |
|---|---|---|
| folha | ao chegar | Sem terra, nada brota. Aqui só tem pedra. |
| folha | logo depois | Folhas secas e cogumelos viram terra. Vamos buscar no Círculo de Cogumelos! |
| folha | todos os montes | Os fungos e as bactérias vão desmanchar tudo. De verdade leva meses, mas eu ajudo: só uma noite! |
| folha | manhã da terra | Virou terra fofa! E olha as minhocas. |
| folha | sementes | Agora faltam sementes. Elas viajam pelo vento, pela água e dentro dos bichos. |
| folha | dente-de-leão | Pouse do lado do dente-de-leão e sopre com a Rajada para o sudoeste. |
| folha | sementes voando | Lá vão elas! O vento leva as sementes até a ilha. |
| folha | coco | Pegue um coco na Lagoa e solte na correnteza. |
| Coruja | coco chegou | O coco boiou até a praia! Coqueiro nasce assim. |
| folha | tucano | O tucano adora frutas. Leve uma fruta e ele vem atrás. |
| folha | tucano comeu | O tucano comeu a fruta e… a semente saiu no cocô! |
| folha | plantar | Escolha onde plantar. Aperte E para plantar a muda. |
| folha | Desafio, coqueiro no lugar errado | O coqueiro gosta de areia perto do mar. |
| folha | Desafio, samambaia no lugar errado | A samambaia gosta de terra úmida, perto do riacho. |
| folha | Desafio, árvore no lugar errado | A árvore gosta de terra fofa. |
| folha | tudo plantado | Agora a chuva e o sol fazem o resto. Durma e veja amanhã! |
| Coruja | manhã verde | A Ilha Misteriosa amanheceu verde! |
| folha | o ovo choca | O meu ovo gostou das folhas em volta! |

### A.3 Comentários do amigo (voar junto)

Gatilhos:
- `decolar`: a primeira decolagem juntos;
- `casa`: entrar na ilha dele;
- `mar`: 20 s seguidos sobre o mar;
- `noite`: a primeira vez depois das 19h;
- `misteriosa`: entrar na Ilha Misteriosa;
- e só para o gelo, `vulcao`: entrar no Monte Brasa.

| Amigo | decolar | casa | mar | noite | misteriosa |
|---|---|---|---|---|---|
| folha | Vamos! Eu conheço cada árvore daqui. | Minha floresta! Sente o cheiro de terra molhada? | Tanta água e nenhuma árvore… | De noite os vaga-lumes acendem lá na floresta. | Um dia esta ilha vai ser verde, você vai ver. |
| brasa | Partiu! Eu vou logo atrás de você. | O Monte Brasa! Quentinho do jeito que eu gosto. | Brr, voar sobre o mar me dá frio. | De noite a lava brilha mais. | Esta ilha é quentinha como a minha casa! |
| gelo | Vamos! Mas nada de vulcão, tá? | Os Picos Gelados! Que friozinho bom. | O vento do mar é fresquinho. | De noite tudo congela mais rápido. | Calor demais aqui… meus pés estão derretendo! |
| agua | Se você cair no mar, eu mergulho junto! | A Lagoa de Cristal! Dá para ver os peixes lá do alto. | Olha o mar! Quer mergulhar? | De noite o mar fica escuro e calmo. | O mar aqui está morninho! |
| cristal | Escuta o vento nas minhas asas! | O Cânion! Escuta o eco: ôôô! | O mar faz um chiado bem baixinho. | De noite dá para ouvir as ondas de longe. | Escuta: a pedra nova estala quando esfria. |
| nuvem | Mais alto! Lá em cima é o meu lugar. | As Ilhas do Céu! Minha casa flutuante. | Viu aquelas nuvens? Elas nasceram da água do mar. | De noite as nuvens escondem as estrelas. | Daqui de cima a ilha parece um bolo de chocolate! |
| lua | Vamos voar até a Lua? Brincadeira! | O Ninho! Daqui dá para ver as estrelas melhor. | A Lua puxa a água do mar. Por isso a maré sobe e desce. | Agora é a minha hora! Olha a Lua. | Que lugar misterioso. Eu gosto! |

O gelo tem ainda o gatilho `vulcao`: “Ufa, que calor aqui no vulcão!”

---

## Apêndice B — As 13 entradas da aba “Ilha Misteriosa”

Todas com `aba: 'misteriosa'`, `ilha: 'misteriosa'` e `fase: 'D'`. A `figura` usa só as que o jogo já
tem, mais as 3 novas.

### Erupção no mar · `erupcao-no-mar`

- **Onde:** ponto (−330, 470).
- **Requisito:** ilha aberta, fase 0.
- **Figura:** `vulcao`.
- **Texto:** O mar ferveu no quadrado C7! Bolhas, vapor e pedras-pomes boiando: é lava quente saindo
  do fundo do mar.
- **De verdade:** Em 1963, ao sul da Islândia, uma erupção no fundo do mar fez nascer a ilha de
  Surtsey. A erupção durou mais de 3 anos.

### Areia preta · `areia-preta`

- **Onde:** praia do berçário.
- **Requisito:** fase ≥ 1 e pouso.
- **Figura:** `ilha`.
- **Texto:** A praia da ilha nova é preta e quentinha. Os grãos brilham um pouquinho no sol.
- **De verdade:** Quando a lava quente encontra a água do mar, ela esfria de repente e se quebra em
  pedacinhos. Assim nascem as praias de areia preta, como as do Havaí.

### Ilha Misteriosa · `ilha-misteriosa`

- **Onde:** é dada na fala do nome.
- **Requisito:** fase ≥ 1.
- **Figura:** `ilha`.
- **Texto:** Uma ilha que acabou de nascer, só de pedra preta, areia e vapor. Ninguém a conhece, por
  isso é a Ilha Misteriosa!
- **De verdade:** Em Surtsey, só cientistas podem pisar. Assim eles estudam como a vida chega sozinha
  a uma ilha nova.

### Fumarola · `fumarola`

- **Onde:** `FUMAROLAS[1]`.
- **Requisito:** fase ≥ 1.
- **Figura:** `nuvem`.
- **Texto:** Buracos no chão da praia que soltam vapor quente. Em volta, a pedra fica amarela.
- **De verdade:** Fumarola é uma saída de vapor de um vulcão. Quase tudo é vapor d’água; o amarelo é
  enxofre que gruda nas pedras.

### Berçário · `bercario`

- **Onde:** `{ tipo: 'ilha-nova', ponto: 'bercario' }`.
- **Requisito:** berçário cavado.
- **Figura:** `ovo`.
- **Texto:** A cova na areia morna onde os 7 amigos deixaram os ovos. Nem quente nem fria, do jeito
  certo.
- **De verdade:** O maleo, uma ave da Indonésia, enterra os ovos na areia aquecida pelo sol ou pelo
  calor de vulcões e vai embora. O filhote sai sozinho e já sabe se virar.

### Lago da cratera · `lago-da-cratera`

- **Onde:** `LAGO_DA_CRATERA`.
- **Requisito:** fase ≥ 2.
- **Figura:** `gota`.
- **Texto:** A chuva encheu a boca do vulcão adormecido. O lago é rasinho: dá pé.
- **De verdade:** O Crater Lake, nos Estados Unidos, encheu só com chuva e neve derretida. Nenhum rio
  leva água para ele.

### Riacho · `riacho`

- **Onde:** boca do riacho (último ponto de `RIACHO_DA_ILHA`).
- **Requisito:** fase ≥ 2.
- **Figura:** `gota`.
- **Texto:** A água da chuva escorre pela encosta e desce até o mar.
- **De verdade:** A água sempre desce para o lugar mais baixo. Os riachos juntam a água da chuva e a
  levam de volta ao mar.

### Filhote do brasa · `filhote-brasa`

- **Nome:** {filhote}.
- **Onde:** o filhote.
- **Requisito:** chocou.
- **Figura:** `fogo`.
- **Texto:** {filhote} é o filhote do dragão-brasa. Nasceu no dia {dia}, na areia quentinha do berçário,
  e adora as fumarolas.
- **De verdade:** Nas tartarugas-marinhas, a temperatura da areia decide se o filhote será macho ou
  fêmea: areia mais quente dá mais fêmeas.

### Filhote da nuvem · `filhote-nuvem`

- **Nome:** {filhote}.
- **Onde:** o filhote.
- **Requisito:** chocou.
- **Figura:** `nuvem`.
- **Texto:** {filhote} é o filhote do dragão-nuvem. Nasceu na primeira chuva da ilha, no dia {dia}, e
  mora na beira do lago.
- **De verdade:** A água da chuva é doce, mesmo vindo do mar: quando a água vira vapor, o sal fica
  para trás.

### Filhote da folha · `filhote-folha`

- **Nome:** {filhote}.
- **Onde:** o filhote.
- **Requisito:** chocou.
- **Figura:** `erva`.
- **Texto:** {filhote} é o filhote do dragão-folha. Nasceu no dia {dia}, quando a ilha ficou verde, e
  se esconde entre as mudas.
- **De verdade:** Os tucanos engolem frutas inteiras e soltam as sementes longe da árvore. É assim que
  eles ajudam a plantar florestas.

### Minhoca · `minhoca`

- **Onde:** 1.º círculo de terra.
- **Requisito:** terra feita.
- **Figura:** `cogumelo`.
- **Texto:** Apareceram na terra nova, cavando túneis.
- **De verdade:** Minhocas comem folhas mortas e terra, e os túneis delas deixam entrar ar e água.
  Fungos e bactérias também desmancham as folhas e devolvem tudo à terra.

### Coco viajante · `coco-viajante`

- **Onde:** onde o coco chegou.
- **Requisito:** o coco chegou.
- **Figura:** `ilha`.
- **Texto:** Um coco da Lagoa que atravessou o mar boiando e chegou à praia da ilha.
- **De verdade:** O coco boia e pode brotar mesmo depois de uns 3 meses no mar. Em Surtsey, a
  primeira planta, em 1965, nasceu de uma semente que chegou pelo mar.

### O ciclo da água · `ciclo-da-agua`

- **Onde:** a página do caderno.
- **Requisito:** as 4 setas acesas.
- **Figura:** `nuvem`.
- **Texto:** O sol esquenta o mar, a água sobe como vapor e vira nuvem. Chove, e o riacho leva a água
  de volta ao mar. E tudo começa de novo!
- **De verdade:** Esse caminho da água se chama ciclo da água, e ele nunca para. A água do seu copo já
  foi nuvem e mar muitas vezes.

### Nomes dos filhotes (X5)

A 1.ª sugestão vale quando ela deixa o campo vazio:

| Espécie | Sugestões |
|---|---|
| brasa | Fagulha, Pavio, Chispa |
| nuvem | Garoa, Algodão, Neblina |
| folha | Broto, Musgo, Semente |
| agua | Marola, Pingo, Concha |
| cristal | Quartzo, Ametista, Brilho |
| gelo | Geada, Granizo, Floquinho |
| lua | Luar, Crescente, Cometa |

---

## Apêndice C — A ilha em números

Medidos com `ilha-misteriosa.js` e `mundo.js` em 2026-12-13. Ângulos a partir do centro: 0° é leste,
−90° é norte.

### Forma

| O quê | Valor |
|---|---|
| Centro e raio | (−330, 470), 120 m, quadrado C7. Encosta no B7 (oeste) e no C6 (norte) |
| Altura | até 62 m no desenho. Borda da cratera de 41,1 m (a 22°, na fenda do riacho) a 51,8 m; fundo a 38 m |
| Área de terra | 33.240 m² |
| C7 sem a ilha | −14,4 m |
| Distâncias livres até a borda | Floresta 92 m · Ninho 112 m · estrela mais perto 143 m · segredo 202 m · lugar 206 m · bicho 232 m |

### Pontos da história

| O quê | Valor |
|---|---|
| Praia do berçário | centro (−252,3; 413,6), raio 22 m, chão a 2,7 m |
| Chegada | (−245,5; 408,6), a 1,2 m |
| Fumarolas | (−275,2; 411,2) a 9,1 m · (−266,1; 425,3) a 6,6 m · (−255,5; 436,8) a 9,0 m |
| Lago | centro da ilha, raio 18 m, água a 38,7 m (70 cm sobre o fundo) |
| Riacho | de (−303,3; 480,8) a (−225,0; 514,5). Alturas 34,1 → 33,6 → 24,7 → 20,6 → 13,7 → 8,0 → 6,0 → −5,6 m |
| Círculos de terra (fase 2) | (−290,7; 399,2) a 14,4 m · (−296,1; 377,0) a 4,7 m · (−301,3; 391,1) a 15,2 m |
| Plantas da fase 3 | 70: 8 palmeiras, 24 samambaias, 18 árvores, 12 dentes-de-leão, 8 arbustos |

### Temperatura e faixa dos ovos

| O quê | Valor |
|---|---|
| Areia da praia | de 22 °C (beira d’água) a 68 °C (2 m de uma fumarola); mar a 24 °C |
| No meio da praia do berçário | 28 °C às 6h · 31 °C às 9h · 32 °C às 12h e às 15h · 30 °C às 18h · 28 °C às 22h |
| Área certa às 10h e às 15h | Passeio 299 m² · Aventura 187 m² · Desafio 78 m² |
| Área certa às 22h | Passeio 275,5 m² · Aventura 171,75 m² · Desafio 70,75 m² |

### Pontos fora da ilha

| O quê | Valor |
|---|---|
| Dente-de-leão do Ninho | (−113,9; 295,8), D6, a 277 m do centro da ilha |
| Círculo de Cogumelos | (−355, 145), a 325 m |
| Tucano | (−340, 75), raio 11 m, a 395 m |
| Correnteza | (250, 330) → (200, 455) → (60, 480) → (−80, 470) → (−180, 440) → praia do berçário (−232,9; 399,5). São 588 m, no fundo mais raso a −7,7 m |

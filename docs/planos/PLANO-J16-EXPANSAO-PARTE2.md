# Plano J16 — Expansão “Ilha Misteriosa”, Parte 2: **A vida chega**

> Plano de execução da Parte 2, escrito pelo Claude em 2026-12-14, junto com a referência R2.
> Continua o `PLANO-J16-EXPANSAO.md` (Parte 1, já na `main`). Valem as seções 2 a 4 dele, salvo onde
> este plano diz outra coisa.
>
> **Referência:** `docs/planos/j16-expansao-r2/` (11 vistas, 12 telas capturadas, 23 capturas). Para abrir:
> `npm run dev` → `http://localhost:5173/docs/planos/j16-expansao-r2/?vista=piscina`.
>
> **Branch:** `j16-expansao-parte2`, que já existe e está igual à `main` (`8963af6`). Um commit por
> etapa. **Nunca mesclar nem enviar sem o Diego.**

---

## 1. Resumo para o Diego

### O que a Elis ganha

Os 4 ovos que esperam no berçário chocam, cada um num capítulo. **Ela escolhe a ordem**, e é o amigo
que ela chama no Santuário que decide o capítulo.

| Cap. | Amigo | O que ela faz | O que a ilha ganha | Choca |
|---|---|---|---|---|
| 4 · O recife novo | dragão-d’água | leva mudas de coral do berçário da Lagoa e prende nas pedras certas, entre 2 e 6 m, lendo o **profundímetro** | recife, peixes e uma **piscina natural** | água |
| 5 · O canto que chama | dragão-cristal | monta o “Quem come quem” (☀️ → capim → gafanhoto → calango → gavião) e chama cada bicho com o Canto | os bichos e a ilha que “canta” | cristal, no **tubo de lava** |
| 6 · A casinha de gelo | dragão-gelo | mede o frio com o termômetro (sol, sombra, tubo, de dia e de noite), acha a encosta da sombra e monta a casinha com gelo da Geleira e palha | a **casinha de gelo** | gelo |
| 7 · A noite das tartarugas | dragão-lua | traz uma tartaruga da Lagoa, que bota na praia; descobre no calendário quando é a Lua cheia; nessa noite, mostra o mar às tartaruguinhas com a Luz da lua | o ninho e as tartaruguinhas | lua |

No fim, os 7 filhotes moram na ilha, e a aba “Ilha Misteriosa” do caderno chega a 26 entradas.

### Antes de começar

- **2A carrega a expansão em separado** (decisão do Diego, 2026-12-14). O código da ilha sai do JS
  principal e vira um pedaço baixado só quando a ilha abre. Com isso, o JS principal cai uns 30 kB,
  e a Parte 2 cresce num orçamento próprio, em vez de estourar os 180 kB.
- **A referência está pronta.** Cada etapa tem as capturas para comparar e os critérios em px
  (seção 2).
- As validações com a Elis estão dispensadas, como na Parte 1 (decisão do Diego, 2026-12-14).

### Decisões novas (propostas pelo Claude; **aprovadas pelo Diego em 2026-12-14**)

| # | Decisão | Por quê |
|---|---|---|
| P1 | **Sem fases em fila na Parte 2.** A `fase` fica em 3, e cada capítulo acende uma **marca** (`recife`, `cadeia`, `casinha`, `tartarugas`). O chão e as peças leem as marcas. | A ordem é livre (A1): fase 4, 5, 6… não dá conta de “fez o 6 antes do 4”. |
| P2 | **O progresso da Parte 2 mora num campo novo, `ilhaNova.parte2`.** O `capitulo`/`etapa` da Parte 1 fica em `4/esperar`. | Um jogo salvo da Parte 2, aberto por uma versão antiga, cai em `4/esperar` e não volta ao prólogo. Hoje, `capitulo` fora de 0..4 vira 0. |
| P3 | **A plataforma do recife e o tubo de lava entram com a Parte 2, sem marca.** A plataforma é um degrau manso debaixo d’água no lado da piscina; o tubo é uma vala coberta por um teto de pedra. | O terreno tem um vértice a cada 4 m. Sem a plataforma, a faixa de 2 a 6 m tinha 8 m de largura num paredão. Uma gruta não sai de um relevo de alturas. |
| P4 | **A piscina natural é uma peça** (anel de pedras e fundo de areia) sobre um lajedo raso e liso do relevo. | Pelo mesmo motivo dos 4 m: a borda de 2 m de largura saía em facetas. |
| P5 | **12 pedras do recife, com bolhas, em profundidades diferentes**: 7 boas, 2 rasas demais (1,2 m), 3 fundas demais (7 a 7,7 m). No Desafio (3 a 6 m), a de 2,2 m também é rasa demais. | Se toda pedra servisse, o profundímetro não decidiria nada. |
| P6 | **O tubo de lava é morno** (28 °C, de dia e de noite). O lugar frio é a encosta da sombra. | Numa ilha recém-nascida, a pedra ainda guarda o calor da lava. É o que acontece de verdade e ensina que “gruta” não quer dizer “frio”. |
| P7 | **Cap. 7: depois de acertar o dia, o dragão-lua oferece “Dormir até a noite da Lua cheia”.** Um sono só pula os dias e para às 19h30 do dia certo. | Dormir 5 vezes seguidas cansa, e a lição (prever o ciclo) já foi feita na resposta. |
| P8 | **O “De verdade” dos corais cita a Biofábrica de Corais (UFPE, Porto de Galinhas)**, não o Coral Vivo. | Conferido em fonte (seção 8): quem cultiva e replanta pedacinhos de coral no Brasil é a Biofábrica. O Coral Vivo faz monitoramento e pesquisa (inclusive corais de proveta), mas não achei berçário nem replantio dele. |
| P9 | **13 entradas novas na aba “Ilha Misteriosa”** (lista no Apêndice B), de 13 para 26. O gafanhoto entra nessa aba, não em “Bichos”. | As 96 entradas de hoje não mudam (regra da proposta, seção 2.2). |
| P10 | **4 “De verdade” dos ovos trocados** (água, cristal, gelo e lua), para falarem do capítulo (Apêndice B). | Os de hoje (`OVOS_INFO`) foram escritos antes do plano: o do cristal fala do vento nas pedras, e não da cadeia; o do gelo diz que “pode nevar até perto do mar”, o que não ensina nada do capítulo. |

---

## 2. A referência R2

**Pasta:** `docs/planos/j16-expansao-r2/`, montada com os módulos do próprio jogo (terreno, água, céu,
dragões, bichos, espalhamento e a cena da ilha da Parte 1). Só o que é novo está na pasta:

| Arquivo | O que tem | Destino no jogo |
|---|---|---|
| `ilha-parte2.js` | puro: plataforma, tubo, piscina, pedras do recife, lugares dos capítulos, faixas por nível, temperaturas do frio e Lua cheia | `Games/ilhas-dos-dragoes/ilha-parte2.js`, trocando só os imports por `./ilha-misteriosa.js` e `./mundo.js`; o teste compara os textos sem os imports |
| `pecas-parte2.js` | as peças novas (só primitivas) | `Games/ilhas-dos-dragoes/cena/pecas-parte2.js`, trocando só os imports |
| `telas.js` | profundímetro, anotações do frio, “Quem come quem”, pergunta da Coruja e faixa da Lua | as funções viram DOM em `hud.js` e `caderno-tela.js`, com as mesmas classes |
| `parte2.css` | só o CSS novo | fim da seção “ILHA MISTERIOSA” de `ilhas-dos-dragoes.css` |
| `cena.js`, `index.html` | as vistas | não vão para o jogo |
| `figuras/` | 5 OpenMoji (sol, gafanhoto, calango, gavião, tartaruga), CC BY-SA 4.0, commit `aeb8bb3a…` | `public/figuras/dragoes/`, com a linha no `LICENCA.txt` de lá |

### 2.1 Vistas

`?vista=<nome>&parado` congela a cena para a captura. Outras opções: `?marcas=recife,cadeia,casinha,tartarugas`
e `?hora=dia|tarde|noite`.

| Vista | O que mostra | Conferir no jogo |
|---|---|---|
| `viveiro` | o berçário de corais na Lagoa: 2 mesas de cano branco a 3,4 m, 12 mudas em fila, 4 boias laranja; o dragão-d’água e ela boiando | as boias se veem de cima, de longe; as mudas se veem pela água |
| `recife` | embaixo d’água: a pedra com a muda presa, ela levando a próxima, as bolhas e as algas | as bolhas sobem do fundo até a superfície |
| `recife-cima` | voando: os anéis de espuma das bolhas na água, um em cima de cada pedra | os anéis aparecem a 30 m, por cima das ondinhas |
| `piscina` | a piscina natural (anel de basalto, fundo de areia clara, corais, 6 peixes-palhaço), o dragão-d’água e o filhote | a borda é contínua, sem buraco; a areia do lajedo é clara |
| `cadeia` | o capinzal com 8 gafanhotos, o calango numa pedra, o gavião rodando, o dragão-cristal | os gafanhotos se leem como gafanhotos a 8 m |
| `tubo` | a boca do tubo de lava na encosta oeste, escura por dentro, com o ovo do cristal lá dentro | o chão do túnel sem capim; o escuro vai fechando |
| `casinha` | a casinha pronta: telhado de palha em 3 camadas, porta de madeira, ovo e blocos lá dentro, samambaias | a porta virada para o sul (para fora da ilha) |
| `casinha-blocos` | antes da palha: os blocos em volta do ovo, pingando; o dragão-gelo trazendo mais um | — |
| `tartaruga` | fim da tarde: a tartaruga no ninho, botando; o rastro dela desde a água | o rastro vai do ninho para o mar |
| `tartaruguinhas` | noite de Lua cheia: 10 tartaruguinhas descendo a praia; ela voando baixo por cima do mar, com a Luz da lua clareando a água e a areia; o caminho de luz; o dragão-lua e o filhote | a Lua aparece; as tartaruguinhas se veem contra a areia |
| `geral` | a ilha vista do alto com as 4 marcas | — |

### 2.2 Telas

`?tela=<nome>&nivel=passeio|aventura|desafio`. Capturas em `capturas/<vista>_tela-<nome>-nivel-<nível>.jpg`.

| Tela | Onde | Níveis |
|---|---|---|
| `profundimetro` | no lugar do termômetro (mesma caixa) | Passeio: faixa verde de 2 a 6 m ao lado da coluna e ponteiro colorido (verde, amarelo se raso, azul se fundo). Aventura e Desafio: só o número. |
| `termometro-frio` | o termômetro da Parte 1 com escala de −10 a 40 °C e, à esquerda dele, “O que eu medi” | Passeio: 2 lugares, só de dia. Aventura e Desafio: 4 lugares, de dia e de noite. |
| `quem-come-quem` | página do caderno (aba “Ilha Misteriosa”) | Passeio: 3 figuras para escolher quem vem depois. Desafio: a 2.ª fila (Sol → flor → beija-flor). |
| `pergunta-sol` | o balão da Coruja com 3 respostas (Do Sol · Da chuva · Da terra) | igual nos 3 |
| `lua-cheia` | a faixa de 8 dias do calendário, por cima do balão do dragão-lua com 3 dias para escolher | Passeio: o dia da Lua cheia já marcado. Aventura: as fases à mostra, ela conta. Desafio: as fases escondidas, só a anotação “Lua cheia no dia 9”. |

### 2.3 Medidas (1366 × 768, medidas nas capturas)

| Peça | Caixa (px) | Critério |
|---|---|---|
| profundímetro | x 1174–1350, y 116–528 | a coluna d’água tem 200 px; 0 m em cima; o ponteiro tem 44 × 6 px; não encosta nas teclas (y ≥ 672) |
| termômetro do frio | x 1174–1350, y 116–572 | o mesmo tubo de 200 px do cap. 1 |
| “O que eu medi” | x 880–1158, y 116–368 (4 linhas) | 16 px de folga até o termômetro; cada número com 20 px |
| balão de pergunta | x 16–576, y 580–752 | 3 botões numa linha só, de 52 px ou mais de altura; nenhum quebra o texto |
| faixa da Lua | x 16–576, y 440–578 | 8 dias numa linha; o “hoje” tem a borda amarela e, no Passeio, a Lua cheia tem a borda verde |
| “Quem come quem” | página esquerda | 5 cartões de 80 × 104 px numa linha, sem passar do vinco do caderno; no Passeio, as 3 opções embaixo |

---

## 3. Regras e arquitetura

### 3.1 A expansão em separado (Etapa 2A)

**Hoje** o código da ilha vai no JS principal: `ilha-nova.js` (58 kB), `cena/ilha-nova.js` (40 kB),
`cena/pecas-ilha.js` (16 kB), `companhia.js` (13 kB) e `ilha-misteriosa.js` (13 kB). São uns 30 kB
gzip, baixados mesmo por quem ainda não completou o jogo (a ilha só abre com 100%).

**Depois da 2A:**

```
JS principal (sempre)                      Pedaço “expansao” (só com a ilha aberta)
─────────────────────                      ────────────────────────────────────────
ilha-nova-base.js  ← estado inicial,        expansao.js  ← entrada do pedaço; reexporta:
  jogoCompleto, abrirNoAmanhecer,             ilha-nova.js, ilha-misteriosa.js, companhia.js,
  passouPelasSeis, TOTAIS, migração           cena/ilha-nova.js, cena/pecas-ilha.js,
falas-fila.js (é de todo o jogo)              ilha-parte2.js, cena/pecas-parte2.js,
expansao-ponte.js ← carrega o pedaço,         a aba “Ilha Misteriosa” do caderno
  guarda o módulo e dá funções que não
  fazem nada enquanto ele não chega
```

1. **`expansao-ponte.js`**:
   - `carregarExpansao()` faz `import('./expansao.js')` **uma vez só** e guarda a promessa.
   - `expansao()` devolve o módulo, ou `null` se ainda não chegou.
   - `jogo.js`, `tela.js`, `hud.js` e `caderno-tela.js` só falam com a ilha por ela:
     `const exp = expansao(); if (exp) exp.atualizarIlhaNova(...)`.
2. **Quando carrega:**
   - **ao abrir o jogo** com `ilhaNova.aberta`: o `await carregarExpansao()` vem **antes de montar o
     mundo** (o chão precisa da ilha). Não existe tela de carregando hoje: se a espera passar de 300 ms,
     o botão “Continuar” mostra “Abrindo…” até o pedaço chegar.
   - **quando a ilha abre** (`abrirNoAmanhecer` virou `aberta`, no sono): começa a baixar na hora, em
     segundo plano. O mar fervendo (fase 0) aparece quando chegar; até lá, o C7 é mar.
   - **se falhar** (sem internet): tenta de novo no próximo sono e no próximo carregamento. O jogo de
     hoje segue igual; o jogo salvo não perde nada (`ilhaNova` é só dado).
3. **O que os módulos de sempre param de importar.** `cena/camera.js`, `cena/relva.js` e
   `espalhamento.js` hoje importam constantes de `ilha-misteriosa.js`. Elas passam a vir **no objeto
   da ilha** que `definirIlhasExtras` recebe:
   - `ilha.chegada`, `ilha.praia` (camera);
   - `ilha.semCapim` (fumarolas e riacho, para a relva);
   - `ilha.plantas` (espalhamento).

   Quem monta o objeto é `ilhaMisteriosa(fase)` (Parte 1) ou `ilhaDaParte2(marcas)` (Parte 2). Os
   módulos de sempre leem `ilhasExtras()`.
4. **`salvar.js`** precisa normalizar `ilhaNova` sem o pedaço. As listas de validação que ele usa
   (`ETAPAS_POR_CAPITULO`, `TIPOS_MUDA_VALIDOS`, `PASSOS_CICLO_VALIDOS`, `NOMES_DE_FILHOTE`,
   `MAX_MUDAS_ILHA`, `foraDoLagoERiacho`, `alturaDaIlhaMisteriosa`) vão para `ilha-nova-base.js`, ou o
   normalizador fica **raso** sem o pedaço (guarda o objeto como veio) e completo com ele.

   **Recomendado: o raso**, porque o normalizador completo precisa da altura da ilha. Detalhes:
   - `normalizarIlhaNova` raso só confere os tipos (`aberta`, `fase`, `capitulo`, `dia`) e guarda o
     resto como veio;
   - o completo roda depois que o pedaço carrega, sempre antes de usar o estado.
5. **Vite:** `import()` com caminho fixo já vira um pedaço próprio. Não precisa de `manualChunks`. O CSP
   (`script-src 'self'`) aceita, porque o pedaço é do mesmo site. Não há service worker.
6. **Testes da 2A:**
   - **grafo de imports:** nenhum arquivo do pedaço é alcançável por import estático a partir de
     `Games/ilhas-dos-dragoes/main` (ou da entrada da página). Um teste lê os `import … from` e segue
     os caminhos.
   - **o jogo sem o pedaço:** com a ponte devolvendo `null`, 600 passos de `passo()` numa fixture com
     a ilha aberta não quebram e não mudam `ilhaNova`.
   - **build:** o `npm run build` mostra 2 arquivos JS do jogo, o principal e o `expansao`. Nenhum dos dois
     tem teto de tamanho (ver 3.11).
   - **o teste de ouro e o salvo da Elis** (`ILHAS_SALVO_ELIS`) passam sem mudança.

### 3.2 O estado da Parte 2

```js
ilhaNova.parte2 = {
  capitulo: null,          // 4..7 enquanto um capítulo está aberto; null no “hub”
  etapa: null,             // a etapa do capítulo aberto (tabela 3.4)
  feitos: [],              // capítulos concluídos, na ordem em que ela fez: [6, 4, …]
  marcas: [],              // MARCAS_DA_PARTE_2 acesas: 'recife', 'cadeia', 'casinha', 'tartarugas'
  dados: {},               // o miúdo do capítulo aberto (mudas presas, bichos que vieram…)
  recife: [],              // índices das pedras com muda (para desenhar depois de pronto)
  medidas: [],             // cap. 6: { lugar, hora: 'dia'|'noite', c } que ela anotou
  ninho: null,             // cap. 7: { dia } em que a tartaruga botou
}
```

- **Fica:** `capitulo: 4, etapa: 'esperar'` da Parte 1. Só a Parte 2 lê `parte2`.
- **Normalizar** (no normalizador completo):
  - `capitulo` ∈ {4, 5, 6, 7, null};
  - `etapa` ∈ `ETAPAS_PARTE_2[capitulo]`;
  - `feitos` e `marcas` sem repetir e só com valores válidos;
  - `recife`, só índices de pedra existentes.
- **Uma marca acende ao dormir**, depois que o capítulo pede (`dormir`). Ela muda o chão (só a
  `recife` muda) e as peças. Valem o X13 e o recarregar ao dormir da Parte 1: **se a marca muda o
  chão, recarrega**.
- **Nada piora com o tempo.** Um capítulo aberto pode ficar aberto para sempre. Se ela chamar outro
  amigo, a Coruja pergunta: “Quer deixar o recife para depois?” e guarda os `dados` do que ficou.

### 3.3 Como um capítulo começa (ordem livre)

- No hub (`parte2.capitulo === null` e a Parte 1 em `4/esperar`):
  - a pista da Coruja sugere o **menor capítulo que falta** (Apêndice A.1);
  - qualquer um vale.
- **O amigo que ela chama no Santuário** (o “Voar comigo” da Parte 1) escolhe o capítulo:
  água → 4, cristal → 5, gelo → 6, lua → 7. A etapa vira `voar`.
- **Chegar na ilha** (d ≤ 1,15 do raio) com o amigo junto passa da etapa `voar` para a 1.ª etapa do
  capítulo. Vale o X16: se o amigo for embora, o capítulo pausa.
- Com o amigo de um capítulo **já feito**, ela só passeia (e ele comenta, como hoje).
- O cap. 6 pede palha, que só existe depois do cap. 3. Na Parte 2 o cap. 3 já está feito, então a
  regra não precisa de código.

### 3.4 As etapas

| Cap. | Etapas, em ordem | Como anda |
|---|---|---|
| 4 | `voar` → `viveiro` → `recife` → `dormir` → *(marca `recife`, recarrega)* → `ver` → `ovo` → `nome` | chegar na ilha; E no viveiro pega uma muda; E numa pedra boa (nadando ou mergulhada, a ≤ 4 m dela) prende; repetir até `MUDAS_DE_CORAL[nivel]`; dormir; chegar na piscina; cena do ovo; nome |
| 5 | `voar` → `pergunta` → `cadeia` → `cantar` → `ovo` → `nome` | chegar na ilha; responder a Coruja; abrir o caderno em “Quem come quem”; trazer os bichos na ordem com o Canto; quando o último chega ao capinzal, a ilha canta e o cristal leva o ovo ao tubo; nome |
| 6 | `voar` → `medir` → `palha` → `gelo` → `montar` → `nome` | ler o termômetro nos lugares do nível (de dia e de noite no Aventura e no Desafio); no Desafio, escolher o mais frio; levar a palha; levar os blocos; E na casinha; nome |
| 7 | `voar` → `tartaruga` → `botar` → `pergunta` → `dormir` → `noite` → `nome` | ir à Lagoa e voltar nadando com a tartaruga atrás; ela bota (cena curta); responder o dia; dormir até a noite da Lua cheia; guiar as tartaruguinhas com a Luz da lua; nome |

**Fim da Parte 2:** os 4 em `feitos`. A pista vira a de `fim` (A.1), e a Parte 3 começa daí.

### 3.5 Capítulo 4 — o recife novo

- **Viveiro** (`VIVEIRO`, Lagoa, F6):
  - E com ela a ≤ 4 m das boias pega uma muda; o modelo é `mudaDeCoral`, nas patas, pose
    `carregando`;
  - só uma muda por vez;
  - a muda não cai nem se perde: se ela fizer outra coisa, continua nas patas.
- **Pedras** (`pedrasDoRecife()`, 12 pedras, C6): cada uma tem `colunaDeBolhas` até a superfície,
  com o anel de espuma em cima.
  - **Profundímetro:** aparece no HUD quando ela está **nadando ou mergulhada** a ≤ 1,15 raio da
    ilha, com uma muda nas patas. Lê `profundidade(x, z)`: os metros **até o fundo, ali**, e não a
    altura dela.
  - **E a ≤ 4 m de uma pedra:**
    - se `pedraBoa(prof, nivel)`, prende: a muda vai para a pedra, com um brilho, e a pedra perde
      as bolhas;
    - se não, uma fala gentil e a muda fica com ela (A.2):
      - “Aqui é raso demais: a onda quebra e arranca a mudinha.”
      - “Aqui é fundo demais: a luz quase não chega, e o coral precisa de luz.”
  - Passeio: o ponteiro do profundímetro fica verde na faixa. Nos outros níveis, só o número.
- **Ao dormir com as mudas presas:**
  - acende `recife` e o jogo recarrega;
  - aparecem o lajedo e a `piscinaNatural`, com 6 peixes-palhaço (o `criarBicho` de hoje, escala
    0,9, nadando em roda);
  - as pedras com muda ganham o coral de enfeite (`pedraDoRecife({ comMuda: true })`).
- **`ver` → `ovo`:** chegar a ≤ 15 m da piscina abre uma cena de 10 s:
  - o dragão-d’água voa do berçário com o ovo nas patas e o põe na pedra dentro da piscina;
  - o ovo balança e choca, com a cena `choca` da Parte 1 e o painel do nome.
- **O filhote-d’água mora na piscina:** nada em roda, a ≤ 4 m do centro.

### 3.6 Capítulo 5 — o canto que chama

- **`pergunta`:** ao chegar, o balão da Coruja com 3 respostas (tela `pergunta-sol`).
  - **Do Sol:** passa para `cadeia`.
  - **Da chuva** ou **Da terra:** fala gentil e pergunta de novo (A.2).
- **`cadeia`:**
  - a pista pede o caderno; a página “Quem come quem” acende o Sol e o capim;
  - cada bicho trazido acende o cartão dele;
  - no Passeio, a página mostra 3 figuras para o próximo elo.
- **Chamar com o Canto** (o poder `canto` de hoje), a ≤ 12 m da casa do bicho (`CASA_DOS_BICHOS`):
  - o gafanhoto mora no campo do Ninho (E6), em `nuvemDeGafanhotos`, que só aparece durante o cap. 5;
  - o calango (Cânion) e o gavião (Monte Brasa) são os bichos de hoje.

  O bicho **segue a Elis** até o capinzal da ilha (`CAPINZAL`):
  - os gafanhotos, numa nuvenzinha que pula atrás dela;
  - o gavião, em círculos por cima;
  - o calango, **nas costas do dragão-cristal**: ele fica preso no lombo do amigo enquanto voam.
- **Ordem errada** (o bicho chega antes da comida dele): ele dá uma volta no capinzal e vai embora
  sozinho, sem perder nada. O cristal diz: “O gavião não achou o que comer. O que ele come?” (A.2)
- **Desafio:** depois da fila principal, a 2.ª (flor → beija-flor):
  - a flor é qualquer arbusto com flor da ilha (`plantasDaIlha`);
  - o beija-flor é o de hoje, da Ilha do Ninho (8; 245).
- **A ilha canta:** com a fila completa, 6 s de som (os sons de bicho de hoje, juntos, na ordem da
  fila). Acende `cadeia` na hora; essa marca não muda o chão. Depois:
  - o cristal leva o ovo do berçário até o tubo (`TUBO`), dentro;
  - o ovo choca no escuro com o brilho lilás (`PointLight` 0xd6b8ff), e vem o nome.
- **Depois do capítulo**, os bichos ficam no capinzal da ilha:
  - os gafanhotos pulam no capim;
  - o calango fica na pedra;
  - o gavião roda a 9 m.

  Os de casa (Cânion e Monte Brasa) continuam lá também, porque são entradas do caderno.
- **O filhote-cristal mora na boca do tubo.**

### 3.7 Capítulo 6 — a casinha de gelo

- **`medir`:** o termômetro da Parte 1, com escala de −10 a 40 °C. A leitura é a do
  `LUGARES_DO_FRIO`, conforme o lugar (raio de 10 m em volta de cada ponto) e a hora:
  - dia, das 6h às 18h; noite, das 18h às 6h;
  - fora de um lugar, o termômetro mostra “—” e “vá a um dos lugares”.

  | Lugar | Ponto | Dia | Noite |
  |---|---|---|---|
  | `praia`: na praia, no sol | `PRAIA_DO_BERCARIO` | 34 | 24 |
  | `norte`: na encosta do sol | `CAPIM_SECO` | 30 | 21 |
  | `tubo`: no tubo de lava | `TUBO` (dentro) | 29 | 28 |
  | `sul`: na encosta da sombra | `CASINHA` | 19 | 14 |

  - **E com o termômetro aberto anota** a leitura em “O que eu medi”.
  - **Passeio:** só `praia` e `sul`, de dia. **Aventura:** os 4, de dia e de noite (8 leituras).
  - **Desafio:** as 8 leituras e, no fim, o balão “Qual foi o lugar mais frio?” com os 4 nomes. Se
    errar, a fala gentil aponta a tabela.
- **`palha`:** o capim seco (`CAPIM_SECO`, 14 tufos, no alto do lado do sol) dá fardos.
  - E num tufo pega um `fardoDePalha`; E na casinha deixa.
  - São 2 fardos em todos os níveis.
- **`gelo`:** os blocos vêm da Geleira, nos 3 lugares de `BLOCOS_GELEIRA` (`amigos.js`). A pose, a
  velocidade com carga (`fatorCarga` de `voo.js`) e o E para pegar são os da atividade do dragão-gelo.
  **O estado não é o de `amigos.js`:** aquela atividade já está concluída no salvo. O estado fica em
  `parte2.dados` (`{ entregues, carregando }`).
  - Quantos: `BLOCOS_DA_CASINHA` (3 / 4 / 6).
  - **É longe:** a Geleira (456; −300) fica a **1,1 km** da casinha. Por isso, em cada viagem o
    dragão-gelo leva **um bloco junto** com ela, preso nas patas dele (a mesma `blocoDeGelo`). São
    2 viagens no Passeio e no Aventura e 3 no Desafio.
  - O bloco pego reaparece no lugar dele na Geleira, para a próxima viagem.
  - Na Parte 2, bloco nas patas não derrete. Se ela fizer outra coisa, o bloco continua com ela.
  - Cada bloco entregue aparece em volta do ovo (`casinhaDeGelo({ palha: false, blocos: n })`).
  - **Derrete devagar:** a poça, sem sumir nada, enquanto não houver palha.
  - O ovo vem do berçário quando ela chega com o 1.º bloco (o gelo traz).
- **`montar`:** E na casinha com tudo:
  - a palha cobre (cena de 3 s, `casinhaDeGelo({ palha: true })`);
  - o termômetro mostra 4 °C “dentro da casinha” e o ovo choca;
  - acende `casinha` (só peças, não recarrega).
- **O filhote-gelo mora em volta da casinha**, a ≤ 6 m.

### 3.8 Capítulo 7 — a noite das tartarugas

- **`tartaruga`:** na Lagoa (`TARTARUGA_DA_LAGOA`), E com ela nadando a ≤ 6 m da tartaruga.
  - A tartaruga **segue a Elis nadando** a 3 m atrás, só no mar (y = 0); se ela voar, a tartaruga
    espera onde está. *(Mudou em 2026-12-15, decisão do Diego: voando baixo, a até 4 m do mar, ela também
    guia; ver a revisão da 2F.)*
  - **O caminho pelo mar:** conferir num teste que existe um caminho de mar da Lagoa até o
    `NINHO_TARTARUGA` sem cruzar ilha, como o da correnteza do cap. 3. A tartaruga segue a Elis e não
    o caminho; o teste só garante que ela pode chegar.
- **`botar`:** a tartaruga a ≤ 12 m do ninho sai da água, sobe a areia até o ninho e bota.
  - Cena de 12 s: o rastro aparece atrás dela, e o ninho fica aberto com os ovos.
  - Depois ela volta ao mar e mergulha.
  - Grava `parte2.ninho = { dia }`.
- **`pergunta`:** o balão do dragão-lua com a faixa de 8 dias (tela `lua-cheia`).
  - A resposta certa é `proximaLuaCheia(hoje + 1)`, a primeira noite de Lua cheia **depois** de
    hoje. Se hoje já for de Lua cheia, é a próxima.
  - Errou: “Conte de 2 em 2: cada Lua dura 2 dias.” e a mesma pergunta.
  - Desafio: a faixa esconde as fases e mostra a anotação “Lua cheia no dia N − 8”.
- **`dormir`:** o balão ganha **“Dormir até a noite da Lua cheia”** (P7).
  - O sono vai até o dia certo, às 19h30, em vez de ir ao amanhecer seguinte.
  - O resto do jogo vê os dias passando como se ela dormisse cada noite: os amigos, a fila de
    pistas e o calendário recebem os dias. Usar o mesmo caminho de “dormir”, chamado N vezes, sem
    mostrar as telas.
  - Recarrega (X13) e acorda na praia do ninho.
- **`noite`:** a partir das 19h30 do dia da Lua cheia:
  - as tartaruguinhas (10, escala 0,34) saem do ninho uma a uma e andam devagar para o lado **mais
    claro**;
  - o mais claro é a Elis com a Luz da lua acesa (o poder `lua` de hoje) a ≤ 25 m;
  - a Luz da lua ganha uma `PointLight` 0xcfe0ff (intensidade 60, alcance 30) e o `caminhoDeLuz`
    no mar, da praia até ela.

  Sem a Luz acesa, elas ficam rodando perto do ninho (é o que acontece de verdade, sem horizonte
  claro). Nada de ruim acontece: elas só esperam.

  Quando as 10 entram no mar:
  - o dragão-lua traz o ovo, que choca na areia, sob a Lua cheia;
  - vem o nome e acende `tartarugas`.
- **O filhote-lua mora na praia do ninho.** As tartaruguinhas não ficam: foram para o mar.

### 3.9 Ovos e filhotes

Vale a seção 3.7 do plano da Parte 1. Os 4 novos:

| Ovo | Sai do berçário | Choca em | Mora |
|---|---|---|---|
| água | levado pelo dragão-d’água | pedra dentro da piscina | piscina (nada) |
| cristal | levado pelo cristal | dentro do tubo | boca do tubo |
| gelo | levado pelo gelo | dentro da casinha | em volta da casinha |
| lua | levado pelo lua | areia do ninho | praia do ninho |

Com os 7 chocados, o berçário fica vazio. A cova fica, com a borda de pedrinhas; não some nada que
ela fez.

### 3.10 O caderno

- **Aba “Ilha Misteriosa”**: 13 entradas novas (Apêndice B), na ordem dos capítulos. Cada uma é
  descoberta quando a etapa diz.
- **Página “Quem come quem”** (tela `quem-come-quem`): fica na aba, depois de “O ciclo da água”.
- **“Os ovos”**: o sinal de cada ovo acende quando o capítulo chega na etapa do ovo.
- **Calendário da Lua**: o de hoje não muda. A faixa de 8 dias é só do balão do cap. 7.

### 3.11 Orçamento

| Item | Teto | Medida |
|---|---|---|
| Perto da ilha, no Bonito | ≤ 260 chamadas e ≤ 280 mil triângulos (medida da Parte 1 com o amigo, fase 3: 171 e 220.783) | `?medir`, na vista `geral` e na `piscina` do jogo |
| Bichos da Parte 2 | estátua a mais de 16 m (as tartaruguinhas, os gafanhotos e os peixes) | — |

**Onde mora o código novo** (decisão do Diego, 2026-12-14, na revisão da 2B):
- toda lógica e tela nova da Parte 2 (profundímetro, termômetro do frio, “Quem come quem”, pergunta da
  Coruja, faixa da Lua) mora no pedaço; o principal (`hud.js`, `caderno-tela.js`, `tela.js`) só ganha o
  gancho pela ponte (`expansao()?.…`);
- as 13 entradas novas do caderno ficam em `dados.js`, no principal: o `salvar.js` confere as entradas, e sem
  o pedaço as descobertas da ilha seriam apagadas ao salvar.
- **as cenas novas** (2E e 2F) entram pelos ganchos que já existem, sem código novo no `tela.js`: a duração em
  `duracaoDaCena`, a câmera e as peças em `quadroDaCena` (devolve onde a casca solta), o esconder em
  `encerrarCenas` (os três em `cena/ilha-parte2.js`), e o que acontece no fim em `fecharCenaParte2`
  (`parte2.js`). O nome pendente ao recarregar sai de `nomePendenteParte2`, que já serve aos 4 capítulos.

**O JS não tem teto de tamanho** (decisão do Diego, 2026-12-14, depois da revisão da 2D). Saíram o teto de 158 kB
do principal e o de 70 kB do pedaço `expansao`. As notas antigas que citam 155, 158 ou 70 kB ficam só como
registro. A regra de “onde mora o código novo” continua valendo. A ordem de corte abaixo é para chamadas e
triângulos, não para o JS.

**Ordem de corte**, se passar:
1. os peixes da piscina viram 3;
2. as algas do recife saem;
3. os gafanhotos parados viram uma `InstancedMesh`.

### 3.12 Arquivos

| Arquivo | Novo/mexe | O quê |
|---|---|---|
| `Games/ilhas-dos-dragoes/expansao-ponte.js` | novo | o carregador (2A) |
| `Games/ilhas-dos-dragoes/expansao.js` | novo | a entrada do pedaço (2A) |
| `Games/ilhas-dos-dragoes/ilha-nova-base.js` | novo | o que fica no principal (2A) |
| `Games/ilhas-dos-dragoes/ilha-parte2.js` | novo | cópia da referência (2B) |
| `Games/ilhas-dos-dragoes/cena/pecas-parte2.js` | novo | cópia da referência (2B) |
| `Games/ilhas-dos-dragoes/parte2.js` | novo | a lógica dos capítulos 4 a 7 (estado, etapas, ações), pura, como `ilha-nova.js` |
| `Games/ilhas-dos-dragoes/cena/ilha-parte2.js` | novo | as peças da Parte 2 na cena, como `cena/ilha-nova.js` |
| `jogo.js`, `tela.js`, `hud.js`, `caderno-tela.js`, `salvar.js` | mexe | pela ponte |
| `cena/camera.js`, `cena/relva.js`, `espalhamento.js` | mexe | dados da ilha pelo objeto (2A) |
| `ilhas-dos-dragoes.css` | mexe | o `parte2.css` no fim |
| `public/figuras/dragoes/` | mexe | as 5 figuras e a licença |

---

## 4. Protocolo do executor

Vale a seção 4 do plano da Parte 1, com estas trocas:

1. **Branch `j16-expansao-parte2`.** Commit por etapa: `J16 expansão — Etapa <id>: …`.
2. **Ao terminar cada etapa:**
   - `npm test`, `npm run typecheck` e `npm run build`, com a saída e o tamanho dos 2 JS;
   - o `?medir` no Normal e no Bonito;
   - o console limpo;
   - as capturas lado a lado com as da R2.

   **Parar e esperar o ok.**
3. **O teste de ouro não pode ser regravado.** O salvo da Elis (`ILHAS_SALVO_ELIS`) tem que carregar
   nas 2 versões: a desta etapa e a da `main`.
4. **Arte:** nada de imagem, modelo ou dependência nova além das 5 figuras da R2. Mudança de arte vai
   primeiro para a referência, e quem faz é o Claude.
5. **Testar no Desafio**, com a fixture de 100% e a Parte 1 completa (`4/esperar` com os 3 filhotes).
6. **Não “melhorar” a referência.** Se algo da R2 não funcionar no jogo, escrever na nota da etapa o
   que ficou diferente e por quê.

**Lições da Parte 1** (o que a revisão das etapas 1D a 1G achou):
- **Teste com o `passo()` de verdade, não com teleporte.** O cap. 2 passava nos testes e era
  impossível de jogar: a nuvem andava mais devagar que o voo, e 2 nuvens ficavam no vento do limite
  do mundo. Todo “chegar”, “seguir” e “levar” desta parte tem um teste que voa ou nada com `passo()`.
- **Fala com `chave`.** Leitura de instrumento (profundímetro e termômetro) usa `chave` e
  `duracao: 0`, para a nova substituir a velha na fila.
- **Altura importa.** Toda ação com E confere a altura, e não só a distância no chão (o filhote que
  aceitava E de 30 m acima).
- **Piloto CDP no fim de cada capítulo** (C1 a C4), com teclas de verdade, do começo ao nome.

---

## 5. Etapas

### Etapa 2A — A expansão em separado

1. Criar `ilha-nova-base.js` com o que o principal precisa:
   - `criarEstadoIlhaNova`, `jogoCompleto`, `passouPelasSeis`, `abrirNoAmanhecer`,
     `TOTAIS_JOGO_COMPLETO`;
   - o normalizador raso (3.1, item 4).

   `ilha-nova.js` reexporta esses nomes, para os testes de hoje não mudarem de import.
2. Criar `expansao.js` e `expansao-ponte.js` (3.1). Trocar os imports estáticos da ilha em `jogo.js`,
   `tela.js`, `caderno-tela.js` e `salvar.js` pela ponte.
3. Passar os dados da ilha para o objeto de `definirIlhasExtras` e tirar os imports de
   `ilha-misteriosa.js` de `cena/camera.js`, `cena/relva.js` e `espalhamento.js` (3.1, item 3).
4. Ao abrir o jogo com a ilha aberta, `await carregarExpansao()` antes de montar o mundo. Ao abrir a
   ilha no sono, carregar em segundo plano.
5. Testes: os 4 da seção 3.1, item 6.

**Aceite:**
- `npm run build` com o pedaço separado;
- o piloto CSP da Parte 1 (build de produção servido com o `_headers`) sem violação, nos 5 salvos (mar
  fervendo, termômetro, nuvens, correnteza e verde);
- no DevTools, um jogo sem 100% **não baixa** o pedaço; um com a ilha aberta baixa uma vez.

**Captura:** nenhuma nova. As 5 do piloto CSP, iguais às da Parte 1.

**Feito em 2026-12-14.**
- Criados `Games/ilhas-dos-dragoes/ilha-nova-base.js` (estado inicial, totais, `jogoCompleto`, `passouPelasSeis`, `abrirNoAmanhecer` e `normalizarIlhaNovaRaso`), `Games/ilhas-dos-dragoes/expansao-ponte.js` (carregador sob demanda com reintentativa em falha e `registrarExpansaoPura` para testes) e `Games/ilhas-dos-dragoes/expansao.js`.
- Removidos todos os imports estáticos da expansão nos módulos principais (`dados.js`, `caderno.js`, `espalhamento.js`, `cena/relva.js`, `cena/camera.js`, `hud.js`, `caderno-tela.js`, `pistas.js`, `salvar.js`, `jogo.js` e `tela.js`), com `await carregarExpansao()` antes do mundo ao abrir com ilha aberta (e “Abrindo…” se passar de 300 ms no botão Continuar) e carga em segundo plano ao abrir a ilha no sono.
- `npm test`: **104 arquivos verdes, 1 pulado** (`salvo-elis` sem variável), **1.103 testes verdes, 1 pulado** (`tests/ilhas-dos-dragoes-expansao-2a.test.js` com grafo de imports estáticos, 600 passos sem o pedaço e normalizador raso; `tests/ilhas-dos-dragoes-relva.test.js` falhou por contenção de CPU na 1.ª corrida paralela e passou solo em 2,1 s e na reexecução da suíte inteira em 27,2 s).
- `npm run typecheck` e `npm run build` limpos: `ilhas-dos-dragoes` **154,25 kB gzip** (447,24 kB, ≤ 155 kB) e `expansao` **27,37 kB gzip** (75,76 kB, ≤ 70 kB).
- Piloto CSP + rede em `dist/` com `dist/_headers`: fixture de 91 estrelas abriu sem baixar `expansao` (0 erros); os 5 salvos da Parte 1 (`0.mar`, `1.medir`, `2.nuvens`, `3.sementes`, `4.esperar`) baixaram `expansao` exatamente 1 vez cada, sem violações de CSP nem erros no console.

**Revisão do Claude (2026-12-14):**
- Conferido: `typecheck` e `build` limpos; `npm test` com 1.109 verdes. A única falha, o tempo por quadro
  do capim (`relva.test.js`), também falha na `main` com a suíte inteira e passa quando roda sozinha: é a
  máquina ocupada, não a 2A.
- O grafo de imports está certo: nenhum dos 9 arquivos do pedaço entra no principal, e a entrada
  `expansao.js` não tem nome repetido entre os módulos (o `PRAIA_DO_BERCARIO` das 2 cópias é o mesmo).
- **Piloto refeito no build de produção, com o `_headers`:** o jogo de 91 estrelas não baixa o pedaço; os
  salvos `1.medir`, `4.esperar` e um da Parte 2 baixam 1 vez, sem erro nem violação de CSP. **Sem o
  pedaço** (pedido cortado), o jogo abre, anda e guarda a `ilhaNova` inteira, com a `parte2`. O
  service worker já põe o pedaço no cache, e por isso a ilha também abre sem internet depois da 1.ª visita.
- O capim da vista `verde` sai igual, pixel por pixel, na `main` e na branch.
- **Orçamento (decidido pelo Diego, ver a 2B).** O principal ficou em 154,40 kB, a 0,6 kB do teto de 155. A queda foi
  de 23 kB, e não dos 30 que eu tinha estimado. O plano punha a aba “Ilha Misteriosa” do caderno no pedaço,
  mas ela ficou em `dados.js`, e está certo que fique: o `salvar.js` confere as entradas do caderno, e sem
  o pedaço (sem internet) as descobertas da ilha seriam apagadas ao salvar. Só as 13 entradas novas da Parte 2
  somam uns 1,8 kB no principal, e a 2C já estoura o teto. Ver a decisão na 2B.
- `?medir` perto da ilha na fase 3 (`?ilha=3&em=-230,410,30&direcao=225&idade=adulto`): Normal **112 chamadas · 196.924 triângulos · 4,49 ms (55 fps)**; Bonito **112 chamadas · 196.132 triângulos · 3,05 ms (57 fps)**, console limpo.

### Etapa 2B — A base da Parte 2

1. Copiar `ilha-parte2.js` e `pecas-parte2.js` da R2 (só os imports mudam) e criar o teste que
   compara os textos.
2. O estado `parte2` (3.2) no salvo, com normalizador, migração (salvo sem `parte2` → o estado vazio)
   e teste de ida e volta.
3. `ilhaDaParte2(marcas)` no lugar de `ilhaMisteriosa(3)` quando a Parte 1 está completa (`4/esperar`).
   - Com isso entram a plataforma e o tubo (P3).
   - Teste: nenhuma muda, berçário, círculo de terra ou filhote da Parte 1 muda de altura mais que
     0,05 m. A plataforma só levanta fundo de mar; a vala fica longe deles.
4. As peças fixas: a `bocaDoTubo` e as 12 pedras do recife com bolhas.
5. O hub: `parte2.js` com as etapas de 3.4, o “Voar comigo” escolhendo o capítulo (3.3) e as pistas
   (A.1).
6. As 5 figuras e o CSS.

**Aceite:**
- o salvo da Elis carrega, e a ilha só ganha a plataforma (debaixo d’água) e o tubo;
- nos testes, chamar cada um dos 4 amigos abre o capítulo dele.

**Captura:** `tubo` (sem o ovo) e `recife-cima` (as bolhas), no Bonito, ao lado das da R2.

**Feito em 2026-12-14.**
- Copiados `Games/ilhas-dos-dragoes/ilha-parte2.js` e `Games/ilhas-dos-dragoes/cena/pecas-parte2.js` da R2 alterando apenas os imports, validados por comparação textual exata.
- Adicionado o estado `ilhaNova.parte2` em `ilha-nova-base.js` (`criarEstadoParte2`), normalização/migração de salvos v2 e delegação da Parte 2 em `ilha-nova.js`, `parte2.js` e `expansao.js`.
- Criado `Games/ilhas-dos-dragoes/cena/ilha-parte2.js` (`bocaDoTubo` e as 12 `pedraDoRecife` com `colunaDeBolhas` mescladas por propriedades do material), integrado em `tela.js` com confirmação ao trocar de capítulo no Santuário (`precisaConfirmarTrocaParte2` / `abrirConfirmacao` / `escolherAmigoParte2`) e as vistas dev `tubo` e `recife-cima`.
- Copiadas as 5 figuras OpenMoji (`sol.svg`, `gafanhoto.svg`, `calango.svg`, `gaviao.svg`, `tartaruga.svg`) para `public/figuras/dragoes/` com atribuição em `public/figuras/LICENCA.txt` e `README.md`, e acrescentado `parte2.css` em `Games/ilhas-dos-dragoes/ilhas-dos-dragoes.css`.
- `npm run typecheck` limpo; `npm test`: **105 arquivos verdes, 1 pulado** (`salvo-elis` sem variável), **1.108 testes verdes, 1 pulado** (inclui `tests/ilhas-dos-dragoes-parte2-2b.test.js` com paridade R2, migração/ida-e-volta v2, diff de altura ≤ 0,05 m em `ilhaDaParte2`, 12 pedras, hub em ordem livre e 26 pistas).
- `npm run build` e `npm run conferir`: `ilhas-dos-dragoes` **154,40 kB gzip** (448,03 kB, ≤ 155 kB), `expansao` **37,14 kB gzip** (103,34 kB, ≤ 70 kB); `npm run conferir` com **33 páginas, 0 com erro** e SW ativo (402 itens).
- `?medir` em `?passo=4.esperar&em=-230,410,30&direcao=225&idade=adulto`: Normal **120 chamadas · 213.296 triângulos · 4,54 ms (55 fps)**; Bonito **104 chamadas · 174.042 triângulos · 2,20 ms (60 fps)**, console limpo. Capturas `tubo` (sem o ovo) e `recife-cima` (com bolhas) no Bonito idênticas em enquadramento e peças às da R2.

**Revisão do Claude (2026-12-14):**
- Conferido: as cópias de `ilha-parte2.js` e `pecas-parte2.js` só mudam nos `import`; o hub, a pausa ao
  trocar de capítulo e as 26 pistas seguem a seção 3.3 e o Apêndice A.1; o normalizador da `parte2` aceita
  só valores válidos. As vistas `tubo` e `recife-cima` batem com a R2.
- **Corrigido (na R2 e no jogo), três coisas que vinham da referência:**
  1. **O lajedo afogava coqueiros.** Com a marca `recife`, ele rebaixava a areia até +2,5 m, e o coqueiro do
     cap. 3 pode ser plantado em qualquer areia de 0,2 a 4 m: 292 pontos válidos perto da piscina ficavam
     até 1 m debaixo d’água. Agora o lajedo só mexe no que está abaixo de +0,2 m. Para o anel da piscina
     não ficar na areia seca, a piscina foi 3,6 m para o mar (d 0,91 → 0,94). O teste de 0,05 m da 2B
     amostrava só alguns pontos e não via isso: agora ele confere, numa grade de 1 m, todo lugar onde
     ela pode ter plantado coqueiro, o berçário em toda a praia e os círculos de terra de cada berçário
     possível, sem e com `recife`. Esse teste falha no código de antes.
  2. **O Desafio tinha 5 pedras boas, não 6.** A pedra de “3 m” sai com 2,9 m no chão de verdade, e no
     Desafio é rasa demais. Com 5 mudas pedidas, não sobrava folga. O alvo foi para 3,3 m (sai com 3,1 m).
     Teste novo: conta as boas pela profundidade do chão, e não pela lista.
  3. **Os anéis de espuma sumiam nas ondas.** O anel ficava a 0,3 m, e a crista do mar chega a 0,52 m
     (`cena/agua.js`). Ele subiu para 0,6 m. Agora os anéis aparecem todos na `recife-cima`.
- Capturas da R2 refeitas: `piscina`, `recife`, `recife-cima`, `geral` e as 2 do profundímetro. As pedras e a
  piscina mudaram no Apêndice C.
- **O salvo da Elis não foi testado aqui** (`ILHAS_SALVO_ELIS` só existe na máquina do Diego). Ela tem 91
  estrelas e a ilha ainda não abriu, então a Parte 2 não mexe em nada que ela já fez. Rodar
  `ILHAS_SALVO_ELIS=<arquivo> npm test -- salvo-elis` antes de mandar para a `main`.
- **Orçamento, aprovado pelo Diego em 2026-12-14.** O teto de 155 kB não cabe a Parte 2. Ficou assim: (a) toda lógica
  e tela nova da Parte 2 (profundímetro, termômetro do frio, “Quem come quem”, pergunta da Coruja, faixa da
  Lua) mora no pedaço, e o principal só ganha o gancho pela ponte; (b) as 13 entradas novas do caderno ficam
  em `dados.js`, pelo motivo da revisão da 2A; (c) o teto do principal passa a **≤ 158 kB**, e o do pedaço
  continua 70 kB. A seção 3.11 já está com isso.

### Etapa 2C — Capítulo 4

Seção 3.5 inteira: viveiro, profundímetro, pedras, falas, dormir, marca `recife` com recarga,
piscina, peixes, cena do ovo, nome e filhote.

**Testes:**
- **Nadando de verdade com `passo()`** do viveiro até cada pedra boa, carregando a muda, e
  prendendo. Em cada nível, prende `MUDAS_DE_CORAL[nivel]` e passa para `dormir`.
- **Pedra ruim:** a muda fica, e a fala é a certa (rasa ou funda).
- **O profundímetro:** a leitura é `profundidade(x, z)`, com `chave` e `duracao: 0`.
- **Recarga:** depois de dormir, `recife` está acesa, o chão da piscina é o lajedo e a peça está lá.

**Captura:** `viveiro`, `recife`, `piscina` e as 2 telas do profundímetro.

**Piloto C1:** do Santuário ao nome, com teclas, no Desafio.

**Feito em 2026-12-14.**
- Implementado o Capítulo 4 completo (seção 3.5 e Apêndices A.2/A.3/B): 13 entradas da Parte 2 em `dados.js` (`misteriosa.total` `13 → 26`) e textos P10 de `OVOS_INFO`; `parte2-telas.js` no pedaço `expansao` (profundímetro 200 px, ponteiro 44×6 px, faixa verde no Passeio); lógica pura em `parte2.js`, `ilha-nova.js`, `jogo.js` e `companhia.js` (boia/viveiro, verificação de altura na coleta e brincadeira, pedras boas/ruins nos 3 níveis, profundímetro com `chave: 'profundimetro'`, sono com recarga `recife` → `4.ver` e cena `ovo-agua`); cena 3D em `cena/ilha-parte2.js`, `cena/ilha-nova.js` e `tela.js` (viveiro com culling próprio, algas no recife, `piscinaNatural`, 6 peixes-palhaço com estátua > 16 m, cena de 10 s do ovo, `filhote-agua` e vistas dev `viveiro`/`recife`/`piscina`/`?tela=profundimetro`).
- `npm run typecheck` limpo; `npm test`: **106 arquivos verdes, 1 pulado** (`salvo-elis`), **1.114 testes verdes, 1 pulado** (inclui `tests/ilhas-dos-dragoes-parte2-2c.test.js` com passos reais de voo/nado/mergulho do viveiro às pedras boas nos 3 níveis, pedras rasas/fundas, profundímetro, recarga com marca `recife` e nomeação).
- `npm run build`: `ilhas-dos-dragoes` **156,27 kB gzip** (454,45 kB, ≤ 158 kB), `expansao` **42,78 kB gzip** (121,27 kB, ≤ 70 kB); `npm run conferir` limpo (**33 páginas, 0 erros**).
- `?medir` em gameplay com marca `recife` (`?passo=p2.4.ver`): geral Normal **120 chamadas · 209.490 triângulos** / Bonito **122 chamadas · 209.316 triângulos**; piscina Normal **110 chamadas · 170.850 triângulos** / Bonito **113 chamadas · 172.770 triângulos**, 0 erros. Capturas (`viveiro`, `recife`, `piscina` e 2× profundímetro; caixa `x 1174–1350, y 116–528`, água 200 px, ponteiro 44×6 px, teclas `y 670`) conferidas contra a R2. Piloto C1 no Desafio com teclas reais concluiu do Santuário à nomeação (`Marola`, `feitos: [4]`, 4 entradas no caderno) com 0 erros de console.

**Revisão do Claude (2026-12-14):**
- Conferido: viveiro, profundímetro (`chave` e `duracao: 0`), pedras boas e ruins nos 3 níveis com as falas do A.2,
  sono com a marca `recife` e recarga, piscina, peixes, as 13 entradas do Apêndice B e os 4 “De verdade” do P10.
  Os testes nadam e voam com `passo()`.
- **Corrigido:**
  1. **Recarregar na hora do nome travava o capítulo.** Ao abrir o jogo, o `tela.js` só reabria o painel do nome
     da Parte 1 (`ilhaNova.etapa === 'nome'`). Na Parte 2 a Parte 1 fica em `4/esperar`, e o `retomarAoCarregar`
     passa `ovo` para `nome`: se a página fechasse durante a cena ou com o painel aberto, ela voltava sem painel
     e sem jeito de nomear. Agora o `tela.js` pergunta ao pedaço (`nomePendenteParte2`).
  2. **A cena do ovo começava com ela onde estivesse**, às vezes voando na frente da câmera. Agora, quando a cena
     começa, ela fica em pé na grama, olhando a piscina, como na vista `piscina` da R2.
  3. **A câmera da cena morava no JS principal.** Saiu do `tela.js` para o pedaço (`quadroDaCena`,
     `duracaoDaCena`, `encerrarCenas` em `cena/ilha-parte2.js`; `fecharCenaParte2` em `parte2.js`), com teste.

### Etapa 2D — Capítulo 5

Seção 3.6 inteira: pergunta, página, gafanhoto, Canto, seguir, calango nas costas, ordem errada,
Desafio com a 2.ª fila, a ilha cantando, ovo no tubo e filhote.

**Testes:**
- **Seguir de verdade com `passo()`:** cada bicho, da casa dele até o capinzal, com ela voando a 30
  m/s.
  - O gafanhoto e o calango não podem ficar para trás mais de 25 m.
  - O calango fica no lombo do cristal até o capinzal.
- **Ordem errada:** o bicho vai embora, e a fila fica como estava.
- **O Canto** longe da casa (> 12 m) não chama.

**Captura:** `cadeia`, `tubo` (com o ovo) e as 4 telas (`quem-come-quem` nos 3 níveis e
`pergunta-sol`).

**Piloto C2.**

**Feito em 2026-12-14.**
- Implementado o Capítulo 5 completo (seção 3.6 e Apêndices A.2/A.3/B/C): lógica pura em `parte2.js` e `ilha-nova.js` (`5.voar → 5.pergunta`, pergunta do Sol com foco/setas, Canto com raio estrito `<= 12 m`, `gafanhoto`/`calango` seguindo sem passar de 25 m a 30 m/s, `calango` nas costas do dragão de cristal, `gaviao`, `beija-flor` no Desafio, saída em 4 s por ordem errada, recarga com marca `cadeia`, cena `ovo-cristal`, entrada no capinzal/tubo); comentário do cristal em `companhia.js`; som `ilhaCanta` em `shared/sons.js`; UI acessível do balão da pergunta e páginas `Quem come quem` (Passeio/Aventura/Desafio e pós-conclusão) em `parte2-telas.js`, `hud.js`, `caderno-tela.js` e `ilhas-dos-dragoes.css`; cena 3D em `cena/ilha-parte2.js` (gafanhoto na casa, calango nas costas, cadeia no capinzal com estátuas > 16 m, ovo cristal iluminado no tubo e filhote de cristal) e vistas dev `cadeia`/`?tela=pergunta-sol`/`?tela=quem-come-quem` em `tela.js`.
- `npm run typecheck` limpo; `npm test`: **107 arquivos verdes, 1 pulado** (`salvo-elis`), **1.119 testes verdes, 1 pulado** (inclui `tests/ilhas-dos-dragoes-parte2-2d.test.js` cobrindo passos reais a 30 m/s, calango no lombo do cristal, ordem errada, Canto > 12 m e recarga com marca `cadeia`).
- `npm run build`: `ilhas-dos-dragoes` **157,12 kB gzip** (457,54 kB, ≤ 158 kB), `expansao` **50,81 kB gzip** (145,36 kB, ≤ 70 kB); `npm run conferir` limpo (**33 páginas, 0 erros**).
- `?medir` em gameplay com marcas `recife` + `cadeia` (`?passo=p2.5.nome`): geral Normal **134 chamadas · 215.094 triângulos** / Bonito **136 chamadas · 214.146 triângulos**; piscina Normal **114 chamadas · 174.208 triângulos** / Bonito **117 chamadas · 175.588 triângulos**, 0 erros. Capturas (`cadeia`, `tubo`, `pergunta-sol` com caixa `x 16–576, y 603–752` e botões em linha sem quebra/estouro, e `quem-come-quem` nos 3 níveis com 5 elos `80×104` a `x2 619 < vincoX 683`) conferidas contra a R2. Piloto C2 no Desafio com teclas reais concluiu do Santuário à nomeação (`Prisma`, `feitos: [5]`, `marcas: ['cadeia']`, 4 entradas novas no caderno) com 0 erros de console.

**Revisão do Claude (2026-12-14):**
- Conferido: pergunta do Sol, página “Quem come quem” nos 3 níveis, o Canto a ≤ 12 m, seguir com `passo()` a 30 m/s,
  o calango no lombo do cristal, ordem errada, a ilha cantando, o ovo no tubo, o nome e a fala do tubo.
  **O Canto é chamado com E** (“E: cantar para o gafanhoto”), com o efeito e o som do poder `canto`; fica assim.
- **O que ficou diferente da R2, e está certo:** na R2 o botão “Da terra” passava 58 px da borda do balão
  (x 634 > 576). O Gemini diminuiu os botões (figura de 28 px, letra de 17 px); a R2 recebeu o mesmo CSS e as
  capturas `pergunta-sol` e as 3 `lua-cheia` foram refeitas.
- **Corrigido:**
  1. **O beija-flor (Desafio) só valia depois do gavião.** Trazido antes, ele ia embora e o cristal dizia “O
     beija-flor não achou o que comer”, com as flores ali. A comida dele é a flor, que sempre está na ilha: agora
     ele vale a qualquer hora, e a fila principal continua com ordem.
  2. **A pista do Canto dizia “quem come {o último trazido}”.** Com o beija-flor antes, ficava “quem come
     beija-flor”. Agora é o elo antes do próximo bicho da fila.
  3. **Os cartões da página tinham quadrados escritos à mão, e errados:** calango em B2 (é B3), gavião em E2
     (é E3) e o Sol com “Ilha do Ninho · E6”. Agora saem de `quadradoDe`, e o Sol diz “No céu”. O beija-flor
     visita **centenas** de flores por dia, não dezenas.
  4. **A câmera da cena do ovo-cristal** saiu do JS principal, como a do cap. 4.
- **Orçamento depois da revisão:** principal **156,71 kB** (era 157,12), pedaço **51,43 kB**.

### Etapa 2E — Capítulo 6

Seção 3.7 inteira: termômetro do frio, anotações, a pergunta do Desafio, palha, blocos (com a
mecânica de hoje), casinha, 4 °C, nome e filhote.

**Testes:**
- **Leitura por lugar e hora:** os 4 lugares × dia/noite e “—” fora deles.
- **Carregar de verdade com `passo()`:** os blocos da Geleira até a casinha (1,1 km em linha reta,
  pelo mar; conferir que o caminho não passa do limite do mundo), com o gelo trazendo o dele junto,
  e os fardos do capim seco.
- **Viagens:** `BLOCOS_DA_CASINHA[nivel] / 2` viagens, arredondando para cima, fecham a etapa.
- **O Desafio:** errar o mais frio dá a fala e não avança.

**Captura:** `casinha-blocos`, `casinha` e as 2 telas `termometro-frio`.

**Piloto C3.**

**Feito em 2026-12-14.**
- Implementado o Capítulo 6 completo (seção 3.7 e Apêndices A.2/A.3/B/C): lógica pura em `parte2.js` e `ilha-nova.js` (`6.voar → 6.medir`, leitura por lugar × dia/noite com `chave: 'termometro'` e `"—"` fora dos 4 pontos, pergunta do lugar mais frio no Desafio, transporte de 2 fardos de palha do capim seco e viagens de gelo da Geleira com o dragão-gelo levando 1 bloco junto em `6.gelo`, montagem para `6.montar`, cena `ovo-gelo` e recarga com marca `casinha`); comentário do gelo perto da casinha em `companhia.js`; termômetro do frio (-10..40 °C), tabela de anotações (2 linhas de dia no Passeio; 4 linhas dia+noite em Aventura/Desafio) e pergunta unificada em `parte2-telas.js`/`hud.js`/`ilhas-dos-dragoes.css`; cena 3D em `cena/ilha-parte2.js` (`capimSeco`, `blocoDeGelo` na Geleira com culling `<= 350 m` e no lombo do dragão-gelo, `casinhaDeGelo`, cena `ovo-gelo` de 6,5 s com casca em 4,8 s e filhote `gelo` morando em volta da casinha) + vistas dev `casinha`, `casinha-blocos` e `termometro-frio` em `tela.js`.
- `npm run typecheck` limpo; `npm test`: **109 arquivos verdes, 1 pulado** (`salvo-elis`), **1.129 testes verdes, 1 pulado** (inclui `tests/ilhas-dos-dragoes-parte2-2e.test.js` com leituras nos 4 lugares × dia/noite, erro+acerto no Desafio e viagens reais com `passo()` da Geleira à casinha `< LIMITE_DO_MUNDO`).
- `npm run build`: `ilhas-dos-dragoes` **156,72 kB gzip** (456,07 kB), `expansao` **56,65 kB gzip** (164,55 kB), SW 402 itens; `npm run conferir` limpo (**33 páginas, 0 com erro**).
- `?medir` (`?passo=p2.6.nome`): geral Normal **137 chamadas · 216.298 triângulos** / Bonito **147 chamadas · 217.018 triângulos**; casinha Normal **76 chamadas · 128.180 triângulos** / Bonito **76 chamadas · 128.180 triângulos**, 0 erros. Capturas (`casinha`, `casinha-blocos`, `termometro-frio` em `passeio` e `aventura` com `term x 1174–1350 y 116–573` e `anot x 878–1158`, todos os números 20 px) conferidas lado a lado com a R2. Piloto C3 no Desafio com teclas reais concluiu do Santuário à nomeação (`Geada`, `feitos: [6]`, `marcas: ['casinha']`, 2 entradas novas no caderno) com 0 erros de console.

**Revisão do Claude (2026-12-15):**
- Conferido: leitura por lugar e hora (raio de 10 m, “—” fora), `chave: 'termometro'`, a pergunta do Desafio,
  os 2 fardos, as viagens (2, 2 e 3, com o gelo levando um bloco), o ovo que sai do berçário no 1.º bloco, os
  4 °C, o nome e o filhote em volta da casinha. A marca `casinha` acende no `montar` e **não recarrega** (a nota
  acima fala em “recarga”, mas o código está certo). O teste carrega com `passo()` da Geleira à casinha.
- **Corrigido:** acabadas as medidas de dia no Aventura e no Desafio, a seta ia para o Ninho e o texto continuava
  “Meça o frio em cada lugar, de dia e de noite”, sem dizer que era para dormir até a noite. Agora o texto troca
  para “Agora falta medir de noite. Durma no Ninho até a noite e meça de novo.” (e o de dia, se for o contrário).
  No Passeio, que só mede de dia, o texto pede “a praia e a encosta da sombra”. Os textos novos ficam em
  `PISTAS_VARIANTES_PARTE_2`, para a tabela do A.1 não mudar.

### Etapa 2F — Capítulo 7

Seção 3.8 inteira: tartaruga seguindo, botar, pergunta, dormir até a Lua cheia, a noite, as
tartaruguinhas e a Luz, nome e filhote.

**Testes:**
- **O caminho de mar** da Lagoa ao ninho, sem cruzar ilha.
- **Seguir nadando com `passo()`:** a tartaruga chega a ≤ 12 m do ninho com ela nadando na frente.
- **A pergunta:** `proximaLuaCheia(hoje + 1)` em 16 dias seguidos, incluindo hoje já ser de Lua
  cheia.
- **Dormir até a Lua cheia:** o dia e a hora certos, o calendário e as pistas como em N sonos.
- **As tartaruguinhas:**
  - sem a Luz, ficam a ≤ 3 m do ninho;
  - com a Luz no mar a 20 m, as 10 chegam na água em ≤ 40 s.

**Captura:** `tartaruga`, `tartaruguinhas` e as 3 telas `lua-cheia`.

**Piloto C4.**

**Feito em 2026-12-14.**
- **Nota sobre a coordenada da tartaruga:** `TARTARUGA_DA_LAGOA` foi ajustada para `{ x: 300, z: 265 }` (costa oeste externa da Lagoa, quadrado F6, profundidade −4,88 m) tanto em `Games/ilhas-dos-dragoes/ilha-parte2.js` quanto em `docs/planos/j16-expansao-r2/ilha-parte2.js`, pois `{ x: 465, z: 235 }` ficava presa dentro do anel fechado do atol da Lagoa (+8,45 m no ponto mais baixo), impedindo seguir nadando em mar aberto até a Ilha Misteriosa.
- Implementado o Capítulo 7 completo (seção 3.8 e Apêndices A.2/A.3/B/C): regras puras em `parte2.js` e `ilha-nova.js` (`7.voar → 7.tartaruga`, chamada com E a ≤ 6 m, `7.botar` com tartaruga seguindo a ≤ 80 m apenas no mar e pausando ao voar até encostar a ≤ 12 m do `NINHO_TARTARUGA`, gravação de `ninho = { dia }`, descoberta `ninho-de-tartaruga`, `diaDaProximaLuaCheia`, `opcoesLuaCheia`, `responderPerguntaLua` com erro sem avançar, `dormirAteLuaCheia` via `dormirNoNinho` N vezes parando às 19h30 do dia certo, `7.noite` com 10 tartaruguinhas ficando a ≤ 2,2 m sem a Luz e indo ao mar em `<= 40 s` com a Luz da lua acesa, cenas `tartaruga-botar` e `ovo-lua`, nomeação de `Luar` com marca `tartarugas`); comentário da Lua à noite no ninho em `companhia.js`; UI em SVG seguro contra CSP da `#hud-faixa-lua` nos 3 níveis (`passeio`, `aventura`, `desafio`) e botão de dormir até a Lua cheia em `parte2-telas.js`; peças/cenas 3D em `cena/ilha-parte2.js` (`tartaruga-marinha` 1,5×, ninho aberto/fechado, rastro, 10 filhotes 0,34× estátua > 16 m, `PointLight` 0xcfe0ff + `caminhoDeLuz`, cenas `tartaruga-botar` 12 s e `ovo-lua` 10 s / casca 8,2 s, filhote `lua` na praia) + ganchos mínimos e vistas dev `tartaruga`/`tartaruguinhas`/`?tela=lua-cheia` em `tela.js` e `cena/ilha-nova.js`.
- `npm run typecheck` limpo; `npm test`: **110 arquivos verdes, 1 pulado** (`salvo-elis`), **1.133 testes verdes, 1 pulado** (inclui `tests/ilhas-dos-dragoes-parte2-2f.test.js` com caminho marítimo contínuo, perseguição real com `passo()`, 16 dias de Lua cheia, N sonos até 19h30 e tartaruguinhas sem/com Luz).
- `npm run build`: `ilhas-dos-dragoes` **156,91 kB gzip** (456,71 kB), `expansao` **62,58 kB gzip** (184,94 kB), SW 402 itens; `npm run conferir` limpo (**33 páginas, 0 com erro**).
- `?medir` (`?passo=p2.7.nome`, vista `geral`): Normal **135 chamadas · 215.406 triângulos · 4,48 ms** / Bonito **144 chamadas · 213.976 triângulos · 4,29 ms**, 0 erros. Capturas `tartaruga`, `tartaruguinhas` e 3× `lua-cheia` (`passeio`, `aventura`, `desafio`; faixa `y 440–582`, balão `y 576–752`, 3 botões alinhados `h: 52`, `x2 <= 364`, 0 erros) conferidas lado a lado com a R2. Piloto C4 no Desafio com teclas reais concluiu do sono noturno ao Santuário até `Luar` (`feitos: [7]`, `marcas: ['tartarugas']`, `cadernoNinho: true`, `cadernoTartaruguinhas: true`, `cadernoFilhote: true`, 0 erros de console).

**Revisão do Claude (2026-12-15):**
- Conferido: a troca da tartaruga para (300; 265) **estava certa**. Enchendo a água a partir de (465; 235), ela
  fica num anel fechado do atol (2.523 células de 3 m, nenhuma passa de 121 m). Também conferidos: o E a ≤ 6 m
  nadando, a tartaruga que espera quando ela voa, a cena de botar, a pergunta (`proximaLuaCheia(hoje + 1)`), o sono
  que alterna dia → 19h → manhã até as 19h de Lua cheia, o recarregar, a cena do ovo e o nome.
- **Corrigido:**
  1. **As tartaruguinhas quase não chegavam ao mar com ela voando.** A pista diz “voe baixo por cima do mar”, mas
     voando sem freio ela passa e se afasta. Fora dos 25 m, as que já tinham andado voltavam para a roda do ninho.
     Num piloto com passadas baixas, só 3 de 10 chegaram em 3 minutos. Agora o mar fica claro onde a Luz passou
     (`dados.ultimaLuz`): depois de acesa, elas seguem o último ponto iluminado, 8 m mar adentro. Com passadas,
     as 10 chegam em 10,7 s, o mesmo tempo de quando ela fica parada nadando. Sem acender a Luz, ou com ela na
     areia, elas continuam perto do ninho.
  2. **A seta do `7.botar` atravessava a Ilha do Ninho.** A reta da Lagoa ao ninho tem 210 m de terra. Seguindo a
     seta, ela saía da água, a tartaruga parava e a pista dizia “Entre na água!”: no piloto, 15 minutos sem
     chegar. Agora, enquanto a reta até a praia não for toda de mar, a seta aponta o próximo ponto de
     `ROTA_DA_TARTARUGA` (a rota do teste, por fora da ilha), e o texto diz “pelo mar, por fora da Ilha do Ninho”.
     Seguindo a seta, ela chega em 206 s nadando e 104 s mergulhando, sem pisar em terra.
  3. **`dormirAteLuaCheia` trocava a `posicao` inteira** por `{ x, y, z, direcao, modo }`. Sem `vy` e
     `velocidade`, o `passo()` seguinte em voo dava `y = NaN`. Agora espalha a posição de antes, como a cena da
     piscina.
  4. **Se ela ficasse acordada até o dia respondido passar**, o sono ia para as 19h30 de um dia sem Lua cheia. Agora
     vai até a próxima Lua cheia, e o relógio nunca volta.
- **Decisão do Diego (2026-12-15): a tartaruga segue também com ela voando baixo.** Nadar é lento (3 m/s;
  mergulhando, 6 m/s): levar a tartaruga da Lagoa ao ninho levava **3,5 minutos nadando** ou **1 min 45 s
  mergulhando**. Agora, voando a até `ALTURA_VOO_BAIXO_TARTARUGA` (4 m) por cima do mar, ela também guia, e a
  tartaruga acompanha a velocidade dela (15 a 34 m/s), a 3 m atrás. Pela seta, voando baixo, chega em **22 s**.
  Com a rajada ela se adianta mais de 80 m: a tartaruga espera, e a pista diz “Volte até ela nadando ou voando
  baixo, rente ao mar!”. Voando mais alto, a tartaruga espera, como antes. A fala do lua (A.2) mudou para
  combinar.
- **Para medir no i3:** a `PointLight` da Luz da lua (e a do tubo, do cap. 5) liga com `visible`. No three, isso
  muda o número de luzes e recompila os shaders da tela na 1.ª vez. Se travar ao acender a Luz, trocar por
  intensidade 0, como em `lugares.js`.

### Etapa 2G — Fechamento da Parte 2

1. **O caderno completo:** as 13 entradas, a página dos ovos com os 7 filhotes e os textos do
   Apêndice B.
2. **Um teste de ponta a ponta** com `passo()`: da fixture `4/esperar`, os 4 capítulos na ordem
   7, 5, 4, 6 (fora da ordem de propósito). No fim, `feitos` tem os 4, as 4 marcas estão acesas e há
   7 filhotes.
3. **`?medir` no Bonito** perto da ilha, nos tetos de 3.11.
4. **O piloto CSP** com 4 salvos novos (um no meio de cada capítulo).
5. **A captura `geral`** ao lado da R2.
6. **`npm run conferir`.**

**Feito em 2026-12-14.**
- Criada a vista dev `geral-parte2` e suporte a `?passo=p2.fim` (com as 4 marcas, 7 filhotes e berçário vazio) em `Games/ilhas-dos-dragoes/tela.js`.
- Criado `tests/ilhas-dos-dragoes-parte2-2g.test.js` cobrindo:
  1. **Caderno completo:** as 26 entradas da aba `misteriosa` (13 da Parte 1 + 13 da Parte 2 com textos exatos do Apêndice B) e os 7 ovos (`ORDEM_DOS_OVOS` e P10 em `OVOS_INFO`).
  2. **Ponta a ponta com `passo()` na ordem `7 → 5 → 4 → 6`:** partindo da fixture `4/esperar`, conclui os 4 capítulos fora de ordem até `feitos: [7, 5, 4, 6]`, todas as 4 marcas (`recife`, `cadeia`, `casinha`, `tartarugas`), 7 filhotes, `parte2Completa === true`, 26 de 26 entradas misteriosas, pista `p2.fim` (`Os 7 filhotes nasceram! A ilha está cheia de vida.`) e ida/volta limpa em `salvar.js`.
- `npm run typecheck` limpo; `npm test`: **111 arquivos verdes, 1 pulado** (`salvo-elis`), **1.135 testes verdes, 1 pulado**.
- `npm run build`: `ilhas-dos-dragoes` **156,91 kB gzip** (456,71 kB), `expansao` **62,58 kB gzip** (184,94 kB), SW 402 itens; `npm run conferir` limpo (**33 páginas, 0 com erro**).
- `?medir` perto da ilha com tudo aceso (`?passo=p2.fim`, 4 marcas + 7 filhotes):
  - `geral` Normal **139 chamadas · 238.378 triângulos · 4,71 ms** / Bonito **148 chamadas · 239.396 triângulos · 4,33 ms** (≤ 260 / ≤ 280 mil).
  - `piscina` Normal **153 chamadas · 252.806 triângulos · 4,72 ms** / Bonito **170 chamadas · 257.636 triângulos · 4,84 ms** (≤ 260 / ≤ 280 mil).
- Captura `geral-parte2.jpg` conferida lado a lado com `docs/planos/j16-expansao-r2/capturas/geral.jpg` (0 erros).
- Piloto CSP em `dist/` servido com `dist/_headers` usando 4 salvos novos no meio de cada capítulo (`cap4-recife`, `cap5-cantar`, `cap6-gelo`, `cap7-noite`): todos carregaram o pedaço `expansao` (HTTP 200) com `csp: []` e 0 erros no console.

**Revisão do Claude (2026-12-15):**
- Conferido: as 26 entradas com os textos do Apêndice B, os 4 “De verdade” dos ovos, a ordem 7 → 5 → 4 → 6 até
  `parte2Completa`, a pista `p2.fim`, a ida e volta no `salvar.js`, e a vista `geral-parte2` com `?passo=p2.fim`.
  O ponta a ponta teleporta entre os lugares; quem anda de verdade com `passo()` são os testes de cada capítulo e
  o teste novo da revisão.
- Teste novo: `tests/ilhas-dos-dragoes-parte2-revisao-2e-2g.test.js` (a seta da tartaruga com `passo()`, as
  tartaruguinhas com ela voando, o sono depois do dia passar e as pistas do cap. 6).
- Depois da revisão: `npm test` **1.140 testes verdes, 1 pulado**; `npm run typecheck` limpo; JS principal
  **156,91 kB** (igual), pedaço `expansao` **63,24 kB**.

**Aceite:** o Diego decide se a Parte 2 vai para a `main`. O `?medir` continua até o fim da Parte 3.

---

## 6. Riscos

| Risco | Como reduzir |
|---|---|
| O pedaço não baixa (sem internet) | a ponte devolve `null`, e o jogo de hoje segue; tenta de novo no sono e ao abrir; teste dos 600 passos sem o pedaço |
| Versão antiga abre um salvo da Parte 2 | `parte2` fica fora do que a Parte 1 valida, e `capitulo` fica em `4/esperar` (P2): a versão antiga perde só a Parte 2 se salvar por cima. **Não voltar sem o Diego.** |
| A plataforma ou o lajedo mexem no que ela fez | teste de 0,05 m na 2B; a plataforma só levanta fundo; o lajedo só mexe no que está abaixo de +0,2 m (onde não dá para plantar coqueiro); teste em grade na 2B |
| A Geleira fica a 1,1 km da casinha | o gelo leva um bloco junto em cada viagem (2, 2 e 3 viagens); o bloco nas patas não derrete |
| A tartaruga se perde | ela segue a Elis, não um caminho; se ficar a mais de 80 m, espera; a pista diz onde ela ficou |
| “Dormir até a Lua cheia” pula coisas do resto do jogo | o mesmo caminho do sono, chamado N vezes (3.8) |
| Fato errado no “De verdade” | só os textos da seção 8, revisados pelo Claude |

---

## 7. Prompt

> “Execute a Etapa {id} do `docs/planos/PLANO-J16-EXPANSAO-PARTE2.md`. Leia antes as seções 1 a 4
> dele e a seção 4 do `PLANO-J16-EXPANSAO.md`. Abra a referência `docs/planos/j16-expansao-r2/` nas
> vistas da etapa. Mostre os testes, o tamanho dos 2 JS, o `?medir` no Normal e no Bonito e as
> capturas lado a lado com as da R2, e espere o meu ok.”

---

## 8. Fontes dos “De verdade”

Todas conferidas em 2026-12-14.

**Corais e a luz** (as algas dentro do coral precisam de luz; por isso os recifes ficam em água clara
e rasa):
- NOAA, “Zooxanthellae… What’s That?”:
  https://oceanservice.noaa.gov/education/tutorial_corals/coral02_zooxanthellae.html
- NOAA, “Where are reef building corals found?”: https://oceanservice.noaa.gov/facts/coralwaters.html

**Berçário de corais no Brasil** (pedacinhos de coral crescem uns meses num berço e depois são
replantados no recife):
- Revista Pesquisa FAPESP, “Berçário de corais”: https://revistapesquisa.fapesp.br/bercario-de-corais/
- Folha de Pernambuco, “Corais são replantados em Porto de Galinhas”:
  https://www.folhape.com.br/noticias/corais-sao-replantados-em-porto-de-galinhas-em-luta-contra/183502/

**Poças de maré** (a vida na piscina natural):
- o “De verdade” de hoje do ovo da água (`OVOS_INFO.agua`) já dizia isso. Fica no filhote; a
  entrada “Piscina natural” usa o texto do Apêndice B.

**Cadeia alimentar** (gafanhoto come capim; o calango come insetos; o gavião-carijó come lagartos):
- calango (*Tropidurus*), dieta de insetos e outros artrópodes:
  https://www.scielo.br/j/paz/a/4TNHcW5VGVZnkQxZ74RZBsx/
- gavião-carijó, dieta generalista com insetos grandes e lagartos:
  https://periodicos.unicesumar.edu.br/index.php/rama/article/download/901/850

**Tubo de lava** (a lava esfria por fora, vira teto, e continua correndo por dentro; quando esvazia,
fica o túnel):
- NPS, “Lava Tubes”: https://www.nps.gov/havo/learn/nature/lava-tubes.htm
- USGS, “Exploring lava tubes, Medicine Lake Volcano”:
  https://www.usgs.gov/observatories/calvo/news/exploring-lava-tubes-medicine-lake-volcano

**Casas de gelo** (o gelo do inverno era guardado coberto de palha ou serragem e durava até o verão):
- Mount Vernon, “Ice House”: https://mountvernon.org/the-estate-gardens/ice
- Wikipédia, “Ice house (building)”: https://en.wikipedia.org/wiki/Ice_house_(building)

**Tartarugas** (os filhotes vão para o lado mais claro do horizonte, que é o mar; as luzes das casas
confundem; o TAMAR protege os ninhos desde 1980):
- USGS, “Brightness of the night sky affects loggerhead hatchling misorientation”:
  https://www.usgs.gov/publications/brightness-night-sky-affects-loggerhead-caretta-caretta-sea-turtle-hatchling
- Projeto TAMAR: https://www.tamar.org.br/ e
  https://www.gov.br/icmbio/pt-br/assuntos/centros-de-pesquisa/tartarugas-marinhas-e-biodiversidade-marinha-do-leste

---

## Apêndice A — Falas

### A.1 Pistas da Coruja

| Chave | Texto |
|---|---|
| `p2.hub` | Os outros ovos estão prontos para chocar! Chame um amigo no Santuário. Que tal o {amigo}? |
| `4.voar` | Voe com o dragão-d’água até a Ilha Misteriosa! |
| `4.viveiro` | O dragão-d’água tem um berçário de corais na Lagoa. Pegue uma mudinha nas boias laranja. |
| `4.recife` | Mergulhe perto das bolhas e olhe o profundímetro. Os corais gostam de 2 a 6 metros. Faltam {n}. |
| `4.dormir` | Os corais estão presos! Durma e veja amanhã o que chegou. |
| `4.ver` | Vá ver as pedras do recife, no noroeste da Ilha Misteriosa. |
| `4.nome` | Escolha o nome do filhote d’água! |
| `5.voar` | Voe com o dragão-cristal até a Ilha Misteriosa! |
| `5.pergunta` | Responda à pergunta da Coruja. |
| `5.cadeia` | Abra o caderno em “Quem come quem” e veja quem falta. |
| `5.cantar` | Chame com o Canto quem come {ultimo}. Ele mora {onde}. |
| `5.nome` | Escolha o nome do filhote do cristal! |
| `6.voar` | Voe com o dragão-gelo até a Ilha Misteriosa! |
| `6.medir` | Meça o frio em cada lugar, de dia e de noite. Onde o ovo do gelo vai ficar? |
| `6.palha` | Leve a palha do capim seco até a encosta da sombra. Faltam {n}. |
| `6.gelo` | Traga blocos de gelo da Geleira para a casinha. O dragão-gelo leva um junto! Faltam {n}. |
| `6.montar` | Agora cubra o gelo com a palha: aperte E na casinha. |
| `6.nome` | Escolha o nome do filhote do gelo! |
| `7.voar` | Voe com o dragão-lua até a Ilha Misteriosa! |
| `7.tartaruga` | Vá à Lagoa e chame uma tartaruga-marinha. Ela vai nadar atrás de você. |
| `7.botar` | Leve a tartaruga até a praia de areia preta. |
| `7.pergunta` | Em que dia vai ser a Lua cheia? Olhe o calendário. |
| `7.dormir` | Durma até a noite da Lua cheia. |
| `7.noite` | As tartaruguinhas estão saindo! Acenda a Luz da lua e voe baixo por cima do mar. |
| `7.nome` | Escolha o nome do filhote da lua! |
| `p2.fim` | Os 7 filhotes nasceram! A ilha está cheia de vida. |

### A.2 Falas da história

| Quando | Quem | Texto |
|---|---|---|
| chegar com o d’água | d’água | Os corais são bichos! Eles têm algas pequenininhas morando dentro, e as algas precisam de sol. |
| pegar a 1.ª muda | d’água | Cuidado com ela! Procure as bolhas: elas mostram as pedras. |
| pedra rasa | d’água | Aqui é raso demais: a onda quebra e arranca a mudinha. |
| pedra funda | d’água | Aqui é fundo demais: a luz quase não chega, e o coral precisa de luz. |
| prender | d’água | Pegou! Agora ela vai crescer devagarinho. |
| ver a piscina | d’água | Olha quem chegou: peixes! E a onda fez uma piscina nas pedras. É o lugar do meu ovo! |
| pergunta certa | Coruja | Isso! O capim usa a luz do Sol para crescer. Tudo começa no Sol. |
| pergunta errada | Coruja | A chuva e a terra ajudam, mas não são comida. Olhe para cima: quem dá luz e calor? |
| bicho fora de ordem | cristal | O {bicho} não achou o que comer. O que ele come? |
| calango nas costas | cristal | Segura firme, calanguinho! |
| a ilha canta | cristal | Escuta! A ilha está cantando. Cada um come alguém e vira comida de outro. |
| tubo, ao chegar | cristal | Um túnel! A lava esfriou por fora e continuou correndo por dentro. |
| ovo do gelo não choca | gelo | Ele precisa de frio, e esta ilha é quentinha. Vamos achar o lugar mais frio! |
| ler no tubo | gelo | Está morno aqui! A pedra ainda guarda o calor da lava. |
| ler na sombra | gelo | Brrr! A sombra é mais fria. E à noite fica mais ainda. |
| palha em cima | gelo | A palha segura o frio dentro. Era assim que guardavam gelo antes da geladeira! |
| tartaruga seguindo | lua | Ela está vindo! Nade ou voe baixinho, rente ao mar, que ela vem atrás. *(era “Nade devagar, ela é calma.”; mudou com a decisão de 2026-12-15)* |
| botar | lua | Ela cavou um buraco e pôs os ovos. Agora volta para o mar. Ela não cuida do ninho: os filhotes se viram sozinhos. |
| pergunta errada | lua | Conte de 2 em 2: cada Lua dura 2 dias. |
| tartaruguinhas sem a Luz | lua | Elas estão perdidas! Procuram o lado mais claro. Acenda a sua Luz por cima do mar! |
| as 10 no mar | lua | Foram todas! Boa viagem, tartaruguinhas! |

### A.3 Comentários do amigo (voar junto), novos

| Amigo | Onde | Texto |
|---|---|---|
| d’água | em cima do recife | Os peixinhos já acharam os corais! |
| cristal | perto do capinzal | Ouviu? É a ilha cantando. |
| gelo | perto da casinha | Fresquinho aqui. O meu filhote adora. |
| lua | na praia do ninho, à noite | Foi aqui que as tartaruguinhas acharam o mar. |

---

## Apêndice B — As 13 entradas novas da aba “Ilha Misteriosa” (e os ovos)

| Id | Nome | Quando descobre | Texto | De verdade |
|---|---|---|---|---|
| `viveiro-de-corais` | Berçário de corais | pegar a 1.ª muda | As mudinhas crescem em mesas de cano até ficar fortes. | No Brasil, cientistas cultivam pedacinhos de coral em berços por uns meses e depois replantam no recife, como em Porto de Galinhas (PE). |
| `recife-novo` | Recife novo | prender a última muda | As mudas presas nas pedras, entre 2 e 6 m. | As algas que moram dentro do coral fazem comida com a luz do Sol. Por isso os corais crescem em água clara e rasa. |
| `piscina-natural` | Piscina natural | ver a piscina | A onda trouxe areia, e as pedras seguraram a água. | Na maré baixa, a água fica presa entre as pedras, e ali moram peixinhos, algas e caranguejos. |
| `filhote-agua` | Filhote d’água | nome | {nome}, que nasceu na piscina natural. | (o de `OVOS_INFO.agua`, P10) |
| `gafanhoto` | Gafanhoto | o 1.º chegar ao capinzal | Come capim e folhas e pula longe com as pernas de trás. | As plantas usam a luz do Sol para fazer o próprio alimento. Quem come planta ganha um pouco dessa energia. |
| `quem-come-quem` | Quem come quem | a ilha cantar | A fila do Sol até o gavião. | Numa cadeia alimentar, a energia passa de quem é comido para quem come, e tudo começa no Sol. |
| `tubo-de-lava` | Tubo de lava | chegar à boca com o cristal | Um túnel na encosta oeste. | A lava esfria por fora e vira um teto, mas continua correndo por dentro. Quando ela acaba, fica o túnel. |
| `filhote-cristal` | Filhote do cristal | nome | {nome}, que nasceu no escuro do tubo. | (P10) |
| `casinha-de-gelo` | Casinha de gelo | montar | Gelo da Geleira coberto de palha, na encosta da sombra. | Antes da geladeira, o gelo do inverno era guardado em casas de gelo, coberto de palha ou serragem, e durava até o verão. |
| `filhote-gelo` | Filhote do gelo | nome | {nome}, que nasceu a 4 °C. | (P10) |
| `ninho-de-tartaruga` | Ninho de tartaruga | botar | Os ovos enterrados na areia preta. | A tartaruga-marinha cava o ninho na praia, bota uns 100 ovos e volta para o mar. No Brasil, o Projeto TAMAR protege os ninhos desde 1980. |
| `tartaruguinhas` | Tartaruguinhas | as 10 no mar | Elas acharam o mar pela luz. | Os filhotes vão para o lado mais claro, que numa praia escura é o mar. As luzes das casas confundem, por isso praia de tartaruga fica no escuro. |
| `filhote-lua` | Filhote da lua | nome | {nome}, que nasceu numa noite de Lua cheia. | (P10) |

**Os 4 “De verdade” dos ovos (P10), no lugar dos de `OVOS_INFO`:**

| Ovo | Texto novo |
|---|---|
| água | Corais, peixes e algas formam um recife: cada um ajuda o outro a viver. |
| cristal | Sem o Sol, o capim não cresce; sem capim, não há gafanhoto; sem gafanhoto, o calango passa fome. |
| gelo | A palha é cheia de ar, e o ar parado segura o frio. É por isso que o gelo coberto demora a derreter. |
| lua | A luz da Lua cheia é a luz do Sol batendo nela. Numa praia escura, é ela que deixa o mar mais claro que a areia. |

---

## Apêndice C — A Parte 2 em números

Medidos com `ilhaDaParte2(['recife'])` ligado (2026-12-14).

| Ponto | x, z | Chão | Quadrado |
|---|---|---|---|
| `PISCINA` (raio 6; lajedo −1 m até 11 m, volta ao chão até 18 m; a areia acima de +0,2 m não muda) | −383; 370,4 | −1,0 | C6 |
| `VIVEIRO` | 356; 216 | −3,4 | F6 |
| `TUBO` (boca; vala de 6,4 × 10 m) | −404,4; 472,6 | 16,6 | B7 |
| `CASINHA` (raio 2) | −331,7; 518 | 35,3 | C7 |
| `CAPIM_SECO` (raio 6) | −316,3; 405,4 | 25,8 | C7 |
| `CAPINZAL` (raio 7) | −255,6; 467,4 | 20,5 | C7 |
| `NINHO_TARTARUGA` (o mar a −48°) | −261,7; 394,2 | 0,6 | C6 |
| `TARTARUGA_DA_LAGOA` | 300; 265 | −4,9 | F6 |
| Casa do gafanhoto | 40; 300 | 22,1 | E6 |

**As 12 pedras do recife** (prof. em m; boa no Aventura = ✓; no Desafio, a de 2,2 m não serve):

| # | x, z | Prof. | Boa |
|---|---|---|---|
| 0 | −365,6; 360,4 | 4,2 | ✓ |
| 1 | −362,2; 370,9 | 1,3 | rasa |
| 2 | −401,3; 385,1 | 3,1 | ✓ |
| 3 | −383,3; 350,3 | 7,7 | fundo |
| 4 | −354,5; 355 | 4,8 | ✓ |
| 5 | −352,3; 365,3 | 2,2 | ✓ (no Desafio, rasa) |
| 6 | −373,2; 351,4 | 7 | fundo |
| 7 | −411,4; 385,8 | 4,7 | ✓ |
| 8 | −405,6; 397 | 1,1 | rasa |
| 9 | −341,7; 358,8 | 3,4 | ✓ |
| 10 | −401,9; 363,4 | 7,5 | fundo |
| 11 | −403,9; 375,4 | 5,4 | ✓ |

**Lua cheia** (`faseDaLua` = 2): dias 1–2, 9–10, 17–18, 25–26… `proximaLuaCheia(12) = 17`.

**Observação:** a piscina e o ninho ficam no **C6**, e as pedras 2, 7, 8, 10 e 11 no **B6**, não no C7 da ilha. As pistas
usam `quadradoDe(x, z)`, nunca um quadrado escrito à mão.

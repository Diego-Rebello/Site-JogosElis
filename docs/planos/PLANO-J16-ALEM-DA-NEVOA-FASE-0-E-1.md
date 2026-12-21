# Plano J16 — “Além da névoa”, Fases 0 e 1: **Fundação** e **A travessia**

> Plano de execução das duas primeiras fases, escrito pelo Claude em 2026-12-19, a partir da
> [proposta](PROPOSTA-J16-ALEM-DA-NEVOA.md) (decisões Z1–Z16 de 2026-12-19) e da referência R4.
> Continua os planos da Ilha Misteriosa, todos na `main`. Vale o protocolo da seção 4 do
> [plano da Parte 3](PLANO-J16-EXPANSAO-PARTE3.md), salvo onde este plano diz outra coisa.
>
> **Referência:** `docs/planos/j16-nevoa-r4/` (9 cenas e 17 telas: 26 capturas). Para abrir: `npm run dev` →
> `http://localhost:5173/docs/planos/j16-nevoa-r4/?vista=parede`. O que cada captura mostra e as medidas em px
> estão no [LEIA-ME da R4](j16-nevoa-r4/LEIA-ME.md).
>
> **Branch:** `j16-alem-da-nevoa`, que sai da `main` (`4b5aeb8`). Um commit por etapa. **Nunca mesclar nem enviar
> sem o Diego.**

---

## 1. Resumo para o Diego

### O que a Elis ganha

| Fase | O que entra | O que ela vê |
|---|---|---|
| **0 · Fundação** (N0A–N0D) | o jogo aprende a ter duas folhas de mapa; o jogo salvo passa para a versão 3 | **nada**. O jogo fica igual ao de hoje |
| **1 · A travessia** (N1A–N1D) | a metade rasgada, a parede de névoa, o acampamento e a Mesa do Mapa | só quando a Fase 2 estiver pronta (Z14) |

O caminho da Fase 1:

| # | Momento | O que ela faz |
|---|---|---|
| 1 | **A metade rasgada** | na manhã seguinte à Festa dos Filhotes, a Coruja mostra que o mapa está rasgado |
| 2 | **A passagem** | voa até a parede branca no H5 e atravessa |
| 3 | **O acampamento** | pousa na praia. O dragão-folha chegou antes e armou a barraca; dá para dormir ali |
| 4 | **A Mesa do Mapa** | põe no papel em branco a passagem, o acampamento e a Ilha das Pegadas |

### Antes de começar

- **A R4 foi aprovada pelo Diego em 2026-12-19**, junto com as decisões V1–V14.
- **O maior risco é o jogo salvo.** Depois que a Fase 0 for para a `main`, uma versão antiga do jogo não abre mais o
  mundo dela (avisa e guarda, sem apagar). Voltar a versão, só com você.
- **Nada é medido no i3 nem validado com a Elis.** Chamadas e triângulos vêm do `?medir` no `npm run dev`. O tempo é
  medido no Chrome com a CPU 4 vezes mais lenta.
- **O `?medir` já saiu do jogo publicado**, numa mudança que está na pasta e ainda não foi para a `main` (V14).

### Decisões novas (propostas pelo Claude; **todas aprovadas pelo Diego em 2026-12-19**)

| # | Decisão | Por quê |
|---|---|---|
| V1 | **As duas folhas usam uma coordenada só, e o x diz em que folha ela está.** Não existe um campo “folha” no salvo, como a proposta previa. | Dois lugares guardando a mesma coisa podem discordar. E os lugares da folha 1 ficam a mais de 1 km: nenhuma regra de distância de hoje dispara na folha 2 por engano. |
| V2 | **A folha 2 não tem névoa de mapa: tem papel.** Só aparece desenhado o que ela pôs na Mesa. O campo “mapa 2” da proposta sai. | É a ideia do brinquedo: ela **faz** o mapa. Com névoa e papel juntos, não dá para saber o que falta. |
| V3 | **Atravessa quem chega voando, na faixa de 320 m da passagem, de frente para a névoa.** Começa em x = 700, e ela aparece em x = 915. Nadando, a Coruja avisa para voar. | Fica dentro dos 720 m em que o vento começa. Passar raspando não atravessa. |
| V4 | **A parede custa até 2 chamadas a mais na folha 1.** É uma exceção à Z12 (“nenhuma a mais”): só depois de aberta, e só olhando para lá. | Sem parede, não há o que procurar. Fechada a névoa, continua valendo zero. |
| V5 | **Só atravessa se o jogo conseguir salvar.** Se o navegador recusar, a névoa devolve, e a Coruja avisa. | A travessia recarrega a página. Sem salvar, ela perderia o que fez. |
| V6 | **A “manhã seguinte” é a próxima vez que der 6 h.** A festa vai das 19 h às 5 h: se acabar às 2 h, abre às 6 h do mesmo dia. | Contando “dia + 1”, ela esperaria mais de um dia. |
| V7 | **Quem voa com ela espera em casa.** O amigo adulto vai para o Santuário e volta para o lado dela quando ela voltar. O filhote do passeio termina o passeio, como quando ela dorme. | Do outro lado só há o amigo da vez (Z8). |
| V8 | **A aba “Além da Névoa” aparece depois que ela vê a folha rasgada, com 3 entradas.** Cada fase soma as dela, até 32. | “3 de 3” é melhor que “3 de 32” com 29 impossíveis. A proposta dizia “depois da travessia”, mas a primeira entrada é ver a parede, antes de atravessar. |
| V9 | **No HUD, o contador da névoa só aparece na folha 2.** | Do lado de cá, o cartão continua igual. |
| V10 | **A conta dos metros só existe com 2 quadrados ou mais.** Na Fase 1, só a Ilha das Pegadas tem conta, e só no Desafio. | Com 1 quadrado, a escala já é a resposta. |
| V11 | **Subir 3 m as folhas da árvore da Coruja.** Hoje elas cobrem a cabeça dela. | Muda um pouco a folha 1, mas a abertura é uma conversa com ela, de perto. |
| V12 | **Com o jogo salvo na folha 2, a tela inicial mostra o acampamento**, e não o Ninho. | A página monta uma folha por vez. |
| V13 | **Sem o pedaço novo (internet caiu no meio), ela acorda no Ninho**, com tudo guardado. | Melhor que uma folha vazia. Para voltar, é só atravessar de novo. |
| V14 | **As mudanças que estão na pasta** (o `?medir` fora do jogo publicado e os registros de decisão) **vão para a `main` junto com a Fase 0.** | Era o combinado: não publicar só por isso. |

---

## 2. A referência R4

Tudo está no [LEIA-ME da R4](j16-nevoa-r4/LEIA-ME.md). Aqui vai só o que cada etapa usa.

| Etapa | Cenas e telas para comparar |
|---|---|
| N0D | `chegada`, sem as peças do acampamento: só a ilha, o mar, o céu e a névoa |
| N1A | `tela-abertura`, `tela-folha-rasgada`, `tela-pista`, `tela-pista-passeio`, `tela-caderno` |
| N1B | `parede-longe`, `parede`, `entrando`, `branco`, `volta`, `tela-cortina`, `tela-pausa` |
| N1C | `chegada`, `acampamento`, `acampamento-noite`, `tela-chegada`, `tela-acampamento` |
| N1D | `mesa`, as 6 `tela-mesa-*`, `tela-mapa-folha-1` e `tela-mapa-folha-2` |

**Arquivos da R4 que vão para o jogo** (só os imports mudam; um teste compara os textos):

| Da R4 | Para o jogo | Etapa | Cuidado |
|---|---|---|---|
| `folhas.js` | `Games/ilhas-dos-dragoes/folhas.js` | N0B | Principal. Não importa nada: o `mundo.js` é que importa dele |
| `ilha-das-pegadas.js` | `Games/ilhas-dos-dragoes/ilha-das-pegadas.js` | N0D | Pedaço `alem`. O miolo é rascunho até a R5 |
| `travessia.js` | `Games/ilhas-dos-dragoes/travessia.js` | N0D (o uso é da N1B) | Pedaço `alem` |
| `pecas-alem.js` | `Games/ilhas-dos-dragoes/cena/pecas-alem.js` | N0D (o uso é da N1B) | Pedaço `alem` |
| `alem.css` | fim de `ilhas-dos-dragoes.css`, “ALÉM DA NÉVOA — FASE 1” | N1A | — |
| `figuras/*.svg` | `public/figuras/dragoes/` | N1A | `nevoa`, `barraca`, `pegada`. Nenhuma existe lá hoje |
| `desenharFolha2` (de `telas.js`) | `alem-telas.js` | N1D | O resto de `telas.js` é marcação-alvo e não vai |

---

## 3. Regras e arquitetura

### 3.1 Onde mora o código

Dois pedaços dinâmicos, cada um com a sua ponte:

| Pedaço | Quando a página carrega | O que tem |
|---|---|---|
| principal | sempre | `folhas.js`, `alem-base.js`, as 3 entradas em `dados.js` e os ganchos |
| `expansao.js` (já existe) | Ilha Misteriosa aberta, ou companhia | nada novo |
| **`alem.js`** (novo) | **`alem.aberta`** | ilha, travessia, peças, telas e lógica da Fase 1 |

- **`alem-ponte.js`** é uma cópia da `expansao-ponte.js`: `carregarAlem()`, `alem()`, `registrarAlemPuro()` e
  `definirAlem()`. O principal só fala com o pedaço por `alem()?.…`.
- **Na folha 2, a página precisa dos dois pedaços antes de montar a cena**: `expansao` (a Ilha Misteriosa na página
  A–H, os filhotes, a companhia) e `alem`.
- **`export *` com nome repetido some sem erro.** O `alem.js` não pode exportar um nome que o `expansao.js` já usa. Um
  teste compara as duas listas.
- **O service worker guarda todos os arquivos do site**, inclusive o `alem.js`. Isso é bom: dá para atravessar sem
  internet. O que se testa é que **a página** não carrega o pedaço com a névoa fechada.

### 3.2 As folhas (V1)

- `folhaDe(x)`: 1 se x < 800, 2 se x ≥ 800. Ninguém voa na divisa: cada lado para a 780 m do centro da folha.
- `quadradoDe(x, z)` e `centroDoQuadrado(nome)`, de `mundo.js`, **continuam com o mesmo nome** e passam a chamar
  `folhas.js`. São dezenas de usos que não precisam mudar.
- **`ilhasDaFolha(folha)`**, novo em `mundo.js`: `todasAsIlhas()` filtrada pelo x do centro.
- **O que está em `definirIlhasExtras`:**

| | Folha 1 | Folha 2 |
|---|---|---|
| Ilha Misteriosa | sim, como hoje | **sim**: a página A–H do mapa precisa dela |
| Ilha das Pegadas | **não**: entraria nas listas e nos mirantes | sim |

- Por isso, **quem monta cena ou lista na folha 2 usa `ilhasDaFolha`**, e não `todasAsIlhas`: `cena/agua.js`,
  `cena/relva.js`, `cena/espalhar.js`, `espalhamento.js`, `obstaculos.js` e `mapa-tela.js`.

### 3.3 O jogo salvo, versão 3

```js
// criarEstadoAlem(), em alem-base.js (principal)
{
  aberta: false,          // a névoa abriu (a Coruja chamou)
  diaAbre: null,          // o dia do jogo em que abre, às 6 h (V6)
  dia: null,              // o dia em que abriu
  etapa: 'esperar',       // tabela 3.5
  mesa: [],               // ids do que ela já pôs no mapa, na ordem
  farois: [],             // Fases 2 a 4
  companhiaDeCasa: null,  // quem voava com ela na folha 1 (V7)
  dados: {},              // andamento da etapa; some quando a etapa muda
}
```

- **Acréscimo de 2026-12-19, para a N0C (decisão W1, aprovada pelo Diego):** entram já os campos `ilhas`, `daVez`,
  `rumos`, `presentes` e `nome`, e os 32 ids do caderno em `IDS_DO_ALEM`. As regras estão na seção 3.2 do
  [plano das Fases 2 a 5](PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md). Assim, o formato não muda mais.
- **Migração 2 → 3:** `{ ...dados, versao: 3, alem: dados.alem ?? criarEstadoAlem() }`.
- **`normalizarAlem(bruto)` fica inteiro no principal**: são 8 campos, e não precisa de versão “rasa”. Regras: `dados`
  passa pelo `limparDadosAmigo` (recebido como argumento: o `alem-base.js` não importa o `salvar.js`); `companhiaDeCasa` só aceita amigo já feito; `aberta: false` zera o resto, menos o
  `diaAbre`. **`mesa` e `farois` guardam textos curtos que o código não conhece** (até 16, de até 32 letras): as
  próximas fases acrescentam lugares sem outra migração.
- **`diaAbre` para quem já passou da festa:** com `parte3.etapa === 'fim'` e sem `diaAbre`, vale o dia da entrada
  `festa-dos-filhotes` + 1.
- **Posição:** o limite de 785 m em `normalizarPosicao` passa a ser contado do centro da folha. **x ≥ 800 com a névoa
  fechada volta para o Ninho.** A regra não depende do pedaço: “Abrir uma cópia” normaliza antes de ele chegar.
- **Alfinete:** x de −800 a 2.400; com a névoa fechada, −800 a 800, como hoje.
- **Quadrado do caderno:** `/^[A-P][1-8]$/`. Hoje um “J5” viraria “D6”.
- **O jogo de hoje abrindo um salvo v3** cai em `versao_futura`: avisa, guarda uma cópia em `CHAVE_QUEBRADO` e não
  apaga.

### 3.4 Como abre (Z2, V6)

1. No fim da Festa dos Filhotes, grava `alem.diaAbre`: o dia de hoje se `hora < 6`, senão o dia seguinte.
2. **Abre quando `dia >= diaAbre` e `hora >= 6`, jogando ou dormindo**, uma vez só: `abrirAlemSeNaHora(estado)`, em
   `alem-base.js`, chamada no `passo` e no `dormirNoNinho`, ao lado da `abrirParte3SeNaHora`.
3. Ao abrir: `aberta: true`, `etapa: 'chamado'`, salva, e o pedaço é carregado em segundo plano. A parede entra na cena
   quando ele chega, sem recarregar: ela não muda o chão.
4. **Se o pedaço não chegar** (sem internet), a conversa normal da Coruja continua, e o jogo tenta de novo na próxima
   vez que ela dormir ou abrir o jogo.

### 3.5 As etapas

| `etapa` | Pista | Termina quando | Próxima |
|---|---|---|---|
| `esperar` | as de hoje | 6 h do `diaAbre` | `chamado` |
| `chamado` | vá à Casa da Coruja | ela fecha a folha rasgada | `passagem` |
| `passagem` | a passagem fica no H5 | atravessa pela 1.ª vez | `acampamento` |
| `acampamento` | pouse na praia, perto da barraca | no chão, a até 12 m da fogueira | `mesa` |
| `mesa` | chegue perto da Mesa do Mapa | os 3 lugares postos e o mapa guardado | `pegadas` |
| `pegadas` | a da Fase 2. Enquanto ela não existe: “Ainda tem névoa demais no resto da ilha.” | — | — |

- **Nas pistas:** um caso novo, `'alem'`, em `ORDEM_PISTAS`, **logo antes de `'ilha'`**. Na folha 1, só vale em
  `chamado` e `passagem`. Depois de atravessar, a pista do lado de cá volta a ser o pedido do dia. Na folha 2, vale
  sempre.
- Depois de aberta, ela pode atravessar quando quiser, para os dois lados.

### 3.6 A travessia

| Tempo | O que acontece |
|---|---|
| 0 s | `vaiAtravessar` diz `ida` ou `volta`. As teclas param. **`estado.posicao` fica parada no ponto de entrada**: só o desenho anda |
| 0–2,2 s (`fechar`) | o dragão segue em frente a 12 m/s, só na tela; a névoa da cena fecha (`entrando` → `branco`); entra a cortina `.cortina-nevoa` |
| fim do `fechar` | 1) `saidaDaPassagem` dá a posição nova; 2) troca a companhia (V7); 3) muda a etapa; 4) **põe tudo em `estado`**; 5) salva e confere; 6) recarrega com a cortina `nevoa` |
| página nova | a cortina já está branca antes do primeiro desenho; mínimo de 1,6 s com a fala |
| 2,2 s (`abrir`) | a cortina abre; as teclas voltam |

- **Por que mudar o `estado` antes de salvar:** o jogo salva outra vez quando a página fecha (`pagehide`, em
  `tela.js`). Se só o texto salvo mudasse, esse segundo salvamento desfaria a travessia.
- **Recarregar no meio** (F5, queda de luz): antes do passo 4, o salvo diz “antes da névoa, de frente para ela”, e a
  travessia recomeça sozinha. Depois, diz “do outro lado”. Nunca no vão.
- **`salvarAgora()` passa a devolver `true` ou `false`.** Com `false`, não recarrega: vira 180°, abre a cortina e a
  Coruja avisa (V5). Vale também quando `podeSalvar` é falso, como nos `?passo=` de teste.
- **O relógio para durante a travessia.**
- **Nadando ou mergulhando na faixa**, a travessia não começa; a Coruja avisa no máximo 1 vez a cada 20 s.
- **Cortina sem quadro escuro:** a sessão guarda `ilhas-cortina = 'nevoa'` (o sono continua com `'1'`). Hoje a cortina é
  lida no fim de `iniciarJogo`, tarde demais. A de névoa é ligada **na primeira linha de `tela.js`**, antes do
  `await`. Se a captura quadro a quadro mostrar uma tela escura antes disso, usar um arquivo pequeno, sem módulo, em
  `public/`, chamado no `<head>`: a CSP não aceita script dentro da página.
- **Movimento reduzido:** os vultos da cortina não se mexem, e `fechar` e `abrir` caem para 0,8 s.
- **Som:** o que já existe (`rajada`, uma vez, ao entrar). Nenhum arquivo novo.

**“Voltar para o Ninho”** (pausa, só na folha 2): a mesma sequência, com a cortina de névoa. Ela acorda ao lado do
Ninho, no chão, no mesmo ponto em que acorda depois de dormir.

### 3.7 O jogo na folha 2

- **`passo()`** (`jogo.js`): na folha 2, **não chama** `explorar` nem `atualizarIlhaNova`, e chama `alem().atualizar`. O
  resto roda igual: tudo o que é da folha 1 está longe.
  - O `explorar` precisa dessa guarda. Em x = 820, o raio de 90 m ainda alcança o quadrado H da folha 1.
- **`acaoPerto()`**: na folha 2, a primeira linha devolve `alem().acaoPerto(estado, contexto)`. Nada da folha 1 compete.
- **Vento** (`voo.js`): o mesmo limite, com o centro da folha.
- **Dormir:** E a até 6 m da fogueira. É o mesmo `dormirAgora`, e ela acorda em `PECAS_DO_ACAMPAMENTO.pouso`.
- **Clima:** a chuva do dia é numa ilha da folha 1. Na folha 2, não chove na Fase 1.
- **Nome do lugar no HUD:** “Ilha das Pegadas” sobre a ilha; fora dela, “Além da névoa”.

### 3.8 A cena por folha

| Parte | Na folha 2 |
|---|---|
| Terreno, água, relva, espalhamento, obstáculos | os mesmos módulos, com o centro da folha |
| Plano do fundo do mar | centrado na folha: hoje ele acaba em x = 2.500 |
| Nuvens | o grupo vai para o centro da folha |
| Névoa e céu | dia `[70, 430]`; noite `[60, 380]`, cor `0x22324a`. Igual em todas as qualidades |
| Cor do mar | `criarAgua` ganha `tons`. Trocar a cor por fora não basta: `atualizarNoite` a repinta |
| Lugares, bichos, amigos, segredos e as 3 cenas da Ilha Misteriosa | **não são montados** |
| Dragão dela, câmera, efeitos, HUD | iguais |

- **`cena/vazia.js`**: objetos com os mesmos métodos e que não fazem nada, para os que não são montados. Métodos usados
  por `tela.js` hoje: `lugares` (`atualizar`, `atualizarEstado`, `objetos.ninho`), `bichos` (`atualizar`, que devolve
  as posições: aqui, `{}`), `amigosCena` (`atualizar`, `iniciarVoo`, `dispararBrincadeira`) e `segredosCena`
  (`atualizar`). Assim, o laço de `tela.js` não ganha um `if` por linha.
- **A folha é decidida antes de montar a cena**, pela posição do salvo. A tela inicial usa a mesma folha (V12).
- **Uma cor só** para névoa, horizonte, parte baixa do céu e cortina. Um teste compara `COR_NEVOA.branco` com o
  `alem.css`.

### 3.9 A Mesa do Mapa

Regras em `travessia.js`, já conferidas na R4. A tela é do pedaço (`alem-telas.js`).

1. E a até 6 m da Mesa abre a tela. O jogo para, como no mapa.
2. Um lugar por vez: passagem (I5), acampamento (J5) e Ilha das Pegadas (K5, o **meio** dela).
3. **O que ela faz, por nível:**

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Pedido | clique no quadrado que pisca | “Fica no quadrado J5. Onde ele está no mapa?” | “Fica 1 quadrado a leste da passagem.” |
| Conta dos metros | não | não; mostra a conta pronta no fim | sim, com 3 respostas |

4. **Errar nunca trava nem marca:** a dica diz o que ela clicou e o que olhar (`dicaDoQuadrado`). Sem som de erro e sem
   contar erro.
5. **A resposta certa vem sempre de `quadradoDe` do lugar de verdade**, nunca de uma letra escrita à mão.
6. Acertou: o símbolo aparece no mapa, `mesa` ganha o id e o jogo salva. Fechar no meio guarda o que foi feito.
7. No 3.º, a ilha aparece desenhada. “Guardar o mapa” fecha.
8. **Pelo teclado:** setas andam pelos quadrados, Enter escolhe, Esc fecha, como no resto do jogo.

### 3.10 O mapa com duas páginas

- As abas A–H e I–P só existem depois que ela vê a folha rasgada. Antes, o mapa é o de hoje, pixel a pixel.
- Abre na página em que ela está. A seta “você está aqui” só aparece nessa página.
- A página I–P é desenhada por `desenharFolha2` a partir de `alem.mesa`, com as funções da ilha, **sem** passar por
  `definirIlhasExtras`.
- A lista da página I–P mostra a Ilha das Pegadas (depois de posta) e “???, ainda tem névoa demais”.
- A marca da passagem aparece na página A–H, no meio do H5, depois da 1.ª travessia.
- O alfinete é um só, e aparece na página dele. A luz dele na cena some quando é da outra folha.

### 3.11 O caderno

- Aba nova, `{ id: 'alem', titulo: 'Além da Névoa', total: 3 }`, com as 3 entradas do Apêndice B, em `dados.js`.
- **Cuidado: `ENTRADAS_ORIGINAIS` é “tudo que não é da aba misteriosa”.** As 3 entradas novas entrariam na conta de 96
  que abre a Ilha Misteriosa, e **a ilha nunca mais abriria** para quem ainda não a abriu. O filtro passa a excluir
  `alem` também. É o teste mais importante da N1A.
- As entradas usam `ilha: 'alem'`, e não `'arquipelago'`: senão mudam a conta de uma ilha de hoje.

| Entrada | Como descobre |
|---|---|
| Névoa do mar | na folha 1, a até 250 m da parede |
| A passagem | na chegada da 1.ª travessia |
| O acampamento | pousar perto da fogueira |

### 3.12 Orçamento (Z12, V4)

| Onde | Teto (Bonito, `?medir` no `npm run dev`) | Como medir |
|---|---|---|
| Folha 1, névoa fechada, nos 6 pontos da N0A | **igual** ao de hoje | `?em=` |
| Folha 1, névoa aberta, nos mesmos 6 pontos | no máximo 2 a mais | idem |
| Voando na folha 2 | ≤ 260 chamadas e ≤ 280 mil triângulos | `?passo=n1.chegada` |
| Acampamento com o dragão-folha | ≤ 330 chamadas | `?passo=n1.acampamento` |
| Travessia, do branco ao jogo | ≤ 5 s com a CPU 4 vezes mais lenta | versão pronta, com `_headers` |

Na R4, a chegada deu 138 chamadas e 277 mil triângulos: **os triângulos estão no limite**. Ordem de corte: (1) metade
das samambaias; (2) terreno com mais detalhe só a até 150 m; (3) parede com 80 tufos em vez de 120.

### 3.13 Arquivos

| Arquivo | Novo/mexe | O quê | Etapa |
|---|---|---|---|
| `folhas.js` | novo | cópia da R4 | N0B |
| `mundo.js` | mexe | `quadradoDe` e `centroDoQuadrado` pela folha; `ilhasDaFolha` | N0B |
| `voo.js` | mexe | centro do vento | N0B |
| `alem-base.js` | novo | estado, normalizador e abertura | N0C, N1A |
| `salvar.js` | mexe | versão 3 (3.3) | N0C |
| `alem.js`, `alem-ponte.js` | novos | o pedaço e a ponte | N0D |
| `ilha-das-pegadas.js` | novo | cópia da R4 | N0D |
| `cena/vazia.js` | novo | 3.8 | N0D |
| `cena/terreno.js`, `agua.js`, `ceu.js`, `relva.js`, `espalhar.js`; `espalhamento.js`, `obstaculos.js` | mexe | centro e ilhas da folha | N0D |
| `tela.js` | mexe | folha antes da cena, travessia, balões, pausa, `?passo=n1.*` | N0D–N1D |
| `jogo.js`, `pistas.js`, `hud.js` | mexe | 3.5 e 3.7 | N0D–N1C |
| `dados.js`, `caderno-tela.js` | mexe | aba e entradas | N1A |
| `alem-fase1.js` | novo | pistas, ações e etapas da Fase 1, puro | N1A–N1D |
| `alem-telas.js` | novo | folha rasgada, Mesa e página I–P | N1A, N1D |
| `travessia.js`, `cena/pecas-alem.js` | novos | cópias da R4 | N0D |
| `cena/alem.js` | novo | cores da folha 2 (N0D); parede, acampamento e o amigo da vez | N0D, N1B, N1C |
| `alem-passos.js` | novo | os `?passo=n1.*`, só no `npm run dev` | N0D |
| `cena/pecas.js` | mexe | a árvore da Coruja (V11) | N1A |
| `mapa-tela.js` | mexe | os 1.600 fixos e as 2 páginas | N0B, N1D |
| `index.html`, `ilhas-dos-dragoes.css` | mexe | cortina, abas, linha da pausa | N1A–N1D |

---

## 4. Protocolo do executor

Vale a seção 4 do [plano da Parte 3](PLANO-J16-EXPANSAO-PARTE3.md), com estas trocas:

1. **Branch `j16-alem-da-nevoa`.** Commit por etapa: `J16 névoa — Etapa <id>: …`.
2. **Ao terminar cada etapa:** `npm test`, `npm run typecheck` e `npm run build`, com a saída e o tamanho dos 3 JS; o
   `?medir` no Normal e no Bonito, nos pontos da 3.12 que a etapa já tem; o console limpo; as capturas ao lado das da
   R4. **Parar e esperar o ok.**
3. **Dois testes de ouro não podem ser regravados:** o de hoje (`ilhas-dos-dragoes-ouro.json`) e o da N0A.
4. **O salvo real da Elis** roda em toda etapa que mexe em `salvar.js`, `dados.js` ou `alem-base.js`:
   `ILHAS_SALVO_ELIS=<arquivo> npm test`. Pedir o arquivo ao Diego; **nunca** colocar no repositório.
5. **Arte:** nada de imagem, modelo ou dependência nova. Mudança de arte vai primeiro para a R4, e quem faz é o Claude.
6. **Não atualizar Vite nem nenhuma dependência.**
7. **Nenhuma medida no i3 e nenhuma validação com a Elis** fazem parte do aceite.
8. **Testar no Desafio**, com uma fixture nova em `tests/apoio/ilhas-alem.js`: a da Parte 3 no `fim` + `alem` na etapa.

**Lições das partes anteriores:**
- **Teste com o `passo()` de verdade**, não com teleporte.
- **Robô com folga:** voa por pontos de passagem e nunca confere posição exata.
- **Captura com a câmera do jogo**, além da câmera da referência. Na 3B, a fila tampava a tela, e só a câmera do jogo
  mostrou.
- **Piloto com teclas de verdade** no fim de N1B, N1C e N1D.

---

## 5. Etapas

### Fase 0 — Fundação

#### Etapa N0A — Linha de base

**Entra:** nenhum código do jogo. Só medidas e testes.

1. **Números da folha 1** em `tests/fixtures/ilhas-folha-1-ouro.json`, com e sem a Ilha Misteriosa: 400 alturas, 400
   quadrados e os 64 centros. Pontos sorteados com semente fixa.
2. **Voo gravado:** 2.000 passos com entrada de semente fixa, do Ninho até a beira leste e de volta. Guarda a posição a
   cada 50 passos.
3. **Chamadas e triângulos** no Normal e no Bonito, em 6 pontos: Ninho, Santuário, G5 olhando para leste, Monte Brasa,
   Ilha Misteriosa e Ilhas do Céu. Anotar neste plano.
4. **Tempo de recarregar**, com a versão pronta, no Mac e com a CPU 4 vezes mais lenta, 5 vezes cada. Medida anterior:
   0,9 a 2 s e 2,7 s.

**Aceite:** tempo de até 5 s com a CPU 4 vezes mais lenta. **Se passar, parar tudo: a Z1 volta para o Diego.**

**Feita em 2026-12-19. Aceite cumprido: 2,7 s.** O código do jogo não mudou.

- **Teste de ouro:** `tests/ilhas-dos-dragoes-folha-1-ouro.test.js` (8 testes), com a fixture
  `ilhas-folha-1-ouro.json` e o apoio `tests/apoio/ilhas-folha-1.js`. Acusou os 3 defeitos postos de propósito: vento
  em 722 m, grade 1 m fora do lugar e costa 0,1% mais irregular.
- **Dois voos gravados**, com as teclas na fixture (o teste não depende do piloto que as gerou): o `vai-e-volta`, de
  2.000 passos, que anda, voa, usa a Rajada, fica 208 passos no vento do limite (até x = 780), mergulha na Lagoa e
  pousa no Ninho; e o `leste-em-z0`, para a N1B comparar com a névoa fechada.
- **Todos os pontos têm x < 800**: de 800 em diante, o quadrado muda de propósito na N0B.

**Chamadas · triângulos**, no mundo do fim da Parte 3, às 10 h, com o jogo parado
(`node docs/planos/j16-nevoa-r4/medir-folha-1.mjs`, com o `npm run dev` ligado). Cada um medido 2 vezes, iguais:

| Ponto | `em` e direção | Normal | Bonito |
|---|---|---|---|
| Ninho | −48, 238 · 129° | 230 · 532.283 | 230 · 532.283 |
| Santuário | −18, 272 · 0° | 270 · 467.194 | 297 · 478.678 |
| G5, olhando para leste | 500, 100, 30 · 90° | 108 · 261.674 | 108 · 261.674 |
| Monte Brasa | 120, −230, 70 · 318° | 156 · 223.622 | 156 · 223.622 |
| Ilha Misteriosa | −150, 420, 40 · 254° | 199 · 243.497 | 201 · 243.569 |
| Ilhas do Céu | −60, −60, 150 · 330° | 169 · 308.654 | 169 · 308.654 |

Com o jogo andando, o Ninho e o Santuário deram o mesmo, com diferença de até 2 chamadas. O Bonito só soma as sombras
dos amigos que estão perto.

**Tempo de recarregar**, do pedido até o painel aparecer e mais 2 quadros desenhados, com a versão pronta, o
`_headers` e o service worker (`node docs/planos/j16-nevoa-r4/medir-recarga.mjs`, depois do `npm run build`):

| | 5 medidas (ms) |
|---|---|
| Mac | 945, 796, 796, 784, 781 |
| CPU 4 vezes mais lenta | 2.683, 2.714, 2.631, 2.685, 2.652 |

Essas medidas usam a placa de vídeo do Mac. Sem placa nenhuma (`SOFTWARE=1`), o painel aparece em até 4,3 s com a CPU
4 vezes mais lenta, mas cada quadro leva uns 3 s e o total passa de 9 s. Não é o caso do aceite: assim não dá para
jogar nem o jogo de hoje.

#### Etapa N0B — As duas folhas

**Entra:** `folhas.js`; `quadradoDe`, `centroDoQuadrado` e `ilhasDaFolha` em `mundo.js`; o centro do vento em `voo.js`; os
1.600 fixos de `mapa-tela.js` passam a vir da folha.

**Testes:**
- o ouro da N0A passa sem regravar, **inclusive o voo gravado**;
- ida e volta dos 128 quadrados, de A1 a P8: `quadradoDe(centroDoQuadrado(q)) === q`;
- 2.000 passos de voo na folha 2, com Rajada: nunca a mais de 780 m do centro, nunca x < 800;
- em (2.110, 20) o quadrado é O5. Hoje sairia H5.

**Aceite:** o jogo de hoje não muda em nada.

**Feita em 2026-12-19.** Testes em `tests/ilhas-dos-dragoes-nevoa-n0b.test.js` (7). O ouro da N0A passou sem regravar.

- O `mundo.js` tem uma cópia em `docs/planos/j16-dragoes-referencia/`, com teste de texto igual. Ela e o `folhas.js`
  acompanham: quem mexer num mexe no outro.
- `centroDoQuadrado` devolve `null` para um nome que não existe. Antes, devolvia um ponto sem sentido.
- O mapa em papel ganhou `doMapa(fx, fz, folha)`, o contrário de `noMapa`. A seta e o alfinete só aparecem na página
  deles.

#### Etapa N0C — O jogo salvo, versão 3

**Entra:** a seção 3.3 inteira. `alem-base.js` nasce aqui, ainda sem a abertura.

**Testes:**
- **o salvo real da Elis** migra e vai e volta igual, campo a campo. O teste de hoje espera `versao: 2`; passa a 3;
- uma fixture de cada momento (começo, 100%, cada parte da Ilha Misteriosa, festa, fim) migra sem perder nada;
- **o `salvar.js` da `main` de hoje** (copiado por `git show` para uma pasta temporária do teste) recebe um salvo v3:
  `ok: false`, `versao_futura`, e o texto fica intacto;
- x = 1.094 com a névoa aberta fica; com a névoa fechada, vai para o Ninho; x = 1.600 e z = 800 vai para o Ninho;
- `mesa` com um id desconhecido vai e volta; com 500 itens, é cortada;
- a entrada com quadrado “J5” continua “J5”;
- “Abrir uma cópia” com um salvo da folha 2, sem nenhum pedaço carregado, guarda a posição;
- **com a W1:** um salvo com as 3 ilhas no meio, os rumos, os presentes, o nome e as 32 entradas vai e volta igual; uma
  etapa de ilha desconhecida e uma entrada ainda sem texto também; o campo `alem` cheio cabe em 4 kB.

**Aceite:** mostrar ao Diego, na nota da etapa, o antes e o depois do salvo da Elis (só a lista de campos que mudaram).
**Depois desta etapa na `main`, não se volta a versão sem ele.**

**Feita em 2026-12-19.** Testes em `tests/ilhas-dos-dragoes-nevoa-n0c.test.js` (19) e `tests/apoio/ilhas-alem.js`.

**O salvo da Elis de 2026-12-16, antes e depois.** Gravado pelo código da `main` e aberto por este, só mudam 2 campos:

| Campo | Antes | Depois |
|---|---|---|
| `versao` | 2 | 3 |
| `alem` | não existia | o estado inicial, com a névoa fechada (186 bytes a mais) |

- O código de verdade da `main`, recebendo o salvo novo, responde `versao_futura` e guarda o texto intacto. Isso foi
  conferido à mão; o teste fixo usa `versaoAtual: 2`, porque um `git show main:` deixaria de valer depois da mesclagem.
- O teste do salvo real esperava a cópia antiga, de 91 estrelas. Agora serve qualquer cópia: campo a mais pode, campo
  mudado ou sumido não.
- Cada `dados` guarda até 2.048 letras (`TAMANHO_MAXIMO_DOS_DADOS`). Passou disso, é arquivo estranho e vira `{}`. O
  `alem` cheio, com as 5 fases, ficou abaixo de 4 kB.
- A beira leste da folha 1 (x = 800) já é da folha 2. O alfinete posto ali fica em 799,99.

#### Etapa N0D — O pedaço novo e a cena por folha

**Entra:** `alem.js`, `alem-ponte.js`, `ilha-das-pegadas.js`, `cena/vazia.js` e a seção 3.8. A vegetação de rascunho da R4
(`montarFolha2`, em `cena.js`) vira uma receita `'pegadas'` em `espalhamento.js`: o `espalharIlha` de hoje não conhece
o bioma dela.

Os `?passo=` de teste (só no `npm run dev`): `n1.chamado`, `n1.passagem`, `n1.chegada`, `n1.acampamento`, `n1.mesa`,
`n1.pegadas`. Nesta etapa, todos só põem o salvo e a posição certos.

**Testes:**
- folha 1: as mesmas chamadas da N0A, nos 6 pontos;
- folha 2: nenhum objeto da folha 1 na cena; o terreno e o mar cobrem de 800 a 2.400; há nuvens num raio de 800 m do
  centro;
- com a névoa fechada, a página não pede o `alem` (lista de pedidos no piloto, com o service worker desligado);
- `alem.js` e `expansao.js` não exportam nomes iguais;
- trocar de qualidade na folha 2 não traz a névoa da folha 1 de volta (`aplicarQualidade`, em `ceu.js`, a repõe hoje);
- `?passo=n1.chegada` sem o pedaço (falha simulada): ela abre no Ninho (V13).

**Capturas:** `?passo=n1.chegada` ao lado da `chegada` da R4.

**Aceite:** `npm run conferir` sem erro; `?passo=n1.chegada` dentro do orçamento; tempo de recarregar na folha 2 de até
5 s. **Com o ok do Diego, a Fase 0 vai para a `main`**, junto com as mudanças da V14.

**Antes de ir para a `main`:** com a Fase 1 ainda fora, `alem.aberta` **não pode virar `true` sozinha**. A
`abrirAlemSeNaHora` só entra na N1A.

**Feita em 2026-12-19. Aceite cumprido.** Testes em `tests/ilhas-dos-dragoes-nevoa-n0d.test.js` (33).

| O que | Medido | Teto |
|---|---|---|
| Folha 1, nos 6 pontos da N0A, com a névoa fechada e aberta | idêntico à tabela da N0A, em chamadas e em triângulos | igual |
| `?passo=n1.chegada`, Bonito | 85 chamadas · 225.916 triângulos | 260 · 280 mil |
| Os outros passos na folha 2 | até 85 chamadas · 232.972 triângulos | 260 · 280 mil |
| Recarregar na folha 2, CPU 4 vezes mais lenta | 1,3 s | 5 s |
| Recarregar na folha 1, CPU 4 vezes mais lenta | 2,7 s, igual à N0A | 5 s |
| `npm run conferir` | 33 páginas, 0 com erro | 0 |

Para medir a folha 2: `medir-folha-1.mjs http://localhost:5173 '' passos=n1.chegada,n1.acampamento`. Captura:
`j16-nevoa-r4/capturas/jogo-n0d-chegada.jpg`, ao lado da `chegada.jpg`.

No navegador, com a versão pronta e sem o service worker, a página com a névoa fechada pede só o `expansao`. Com o
`alem` bloqueado, o `?passo=n1.chegada` e um salvo na folha 2 abrem no Ninho.

O que ficou diferente do plano:
- **`travessia.js` e `cena/pecas-alem.js` vieram já nesta etapa.** As cores da folha 2 e as posições dos `?passo=` são
  deles, e copiar números criaria uma segunda verdade. Nenhum jogo os usa antes da N1B.
- **V13 é decidida no `tela.js`, e não no normalizador** (`acordarNoNinho`, em `salvar.js`). Assim, abrir uma cópia sem
  o pedaço não perde o lugar onde ela estava.
- **As 100 estrelas, o alfinete e a fita do Passeio da folha 1** também não aparecem na folha 2.
- **Amanhecer e tarde** na folha 2 são 65% da cor da névoa e 35% da cor de sempre. O plano só falava do dia e da noite.
- **Um conserto antigo:** em “Novo jogo”, depois de recarregar, a câmera ficava debaixo do mar, atrás do painel. Agora
  ela mostra o Ninho.

**Para a R5:** o capim só nasce nos tons de verde do `mundo.js`, e a ilha usa outros. Por isso ela está sem capim,
igual à R4. Para ter, é usar os mesmos tons, como fez a Ilha Misteriosa.

### Fase 1 — A travessia

#### Etapa N1A — A metade rasgada

**Entra:** a abertura (3.4), o caso `'alem'` nas pistas, a conversa e o cartão “A metade rasgada”, a aba e as 3 entradas
(3.11), as 3 figuras, o `alem.css` e a árvore da Coruja (V11).

Na Casa da Coruja, E com `etapa: 'chamado'` abre o balão da R4 no lugar da conversa normal. Depois do cartão, a Coruja
volta a conversar como sempre.

**Testes:**
- **`ENTRADAS_ORIGINAIS` continua com 96**, e o `jogoCompleto` de um mundo com 100% continua verdadeiro;
- a lista de pedidos dos filhotes continua com os mesmos 25, na mesma ordem;
- sem a Parte 3 no `fim`, nada aparece: nem pista, nem aba, nem abas no mapa;
- festa às 23 h do dia 30 → abre no dia 31, às 6 h; festa às 2 h do dia 31 → abre no dia 31, às 6 h (V6);
- abre jogando e abre dormindo, uma vez só;
- salvo que já estava no `fim` antes desta versão: abre na manhã seguinte;
- em `acampamento` ou depois, na folha 1, a pista é a do pedido do dia;
- sem o pedaço, a Coruja conversa como hoje.

**Capturas:** as da tabela da seção 2, mais a Casa da Coruja antes e depois.

**Aceite:** do sono até “Vou procurar a outra metade!”, com teclas.

**Feita em 2026-12-20** (commit `6d1c096`). Testes em `tests/ilhas-dos-dragoes-nevoa-n1a.test.js` (10).
- Bundles: principal 479,45 kB (gzip 165,07 kB), `expansao` 257,20 kB (gzip 88,37 kB), `alem` 20,08 kB (gzip 8,60 kB).
- `ENTRADAS_ORIGINAIS` permanece com 96 entradas; `ENTRADAS` vai para 128 (`alem`: 3). `listaDePedidos()` continua com 25 entradas.
- Árvore da Coruja elevada em 3 m (`casaDaCoruja` em `cena/pecas.js`), sem alterar `obstaculos.js`.

#### Etapa N1B — A passagem

**Entra:** a parede nas duas folhas, a seção 3.6 inteira, o “Voltar para o Ninho” e as entradas “Névoa do mar” e “A
passagem”. A parede fica em x = 700 na folha 1 e em x = 900 na folha 2.

**Testes:**
- **robô atravessa e volta 10 vezes**, com `passo()` e salvando e carregando em cada lado: a mesma hora, o mesmo dia, a
  mesma companhia, o z de entrada, e a altura entre 14 e 60 m;
- a faixa inteira: z de −160 a 160 atravessa; em z = ±170, o vento devolve;
- de costas, de lado (mais de 80°), nadando, mergulhando e a pé, não atravessa;
- com a névoa fechada, voar para leste em z = 0 dá o mesmo resultado do ouro da N0A;
- recarregar em 5 momentos (antes, no `fechar`, logo depois de salvar, no branco e no `abrir`): sempre numa folha,
  nunca entre 780 e 820;
- **`pagehide` depois de salvar não desfaz a travessia**;
- com o salvamento falhando, ela volta virada para trás, e nada recarrega (V5);
- “Voltar para o Ninho” devolve a companhia.

**Piloto** com teclas, na versão pronta com `_headers`: ida e volta com a CPU 4 vezes mais lenta, gravando a tela
quadro a quadro.

**Aceite:** até 5 s; **nenhum quadro escuro** na gravação; no máximo 2 chamadas a mais na folha 1.

**Feita em 2026-12-20** (commit `0bfe133`). Testes em `tests/ilhas-dos-dragoes-nevoa-n1b.test.js` (8).
- Bundles: principal 483,75 kB (gzip 166,42 kB), `expansao` 257,20 kB (gzip 88,37 kB), `alem` 23,53 kB (gzip 9,97 kB).
- Cortina sem quadro escuro via `public/cortina-nevoa.js` (script externo compatível com `script-src 'self'`).
- `salvarAgora()` devolve booleano; se falhar, reverte a travessia (V5). “Voltar para o Ninho” na pausa devolve a companhia (V7).

#### Etapa N1C — O acampamento

**Entra:** `cena/alem.js` com as peças nos lugares de `PECAS_DO_ACAMPAMENTO`, a luz da fogueira, o dragão-folha
esperando, o balão dele, dormir ali, a tela inicial da folha 2 (V12), o contador do HUD (V9) e a entrada “O
acampamento”.

- O dragão-folha é o mesmo modelo do Santuário. Na folha 2, quem o desenha é `cena/alem.js`: um dono por folha.
- E no dragão-folha (até 8 m) repete o convite. E na fogueira (até 6 m) dorme. E na Mesa (até 6 m) abre a Mesa. Vale o
  mais perto.
- A barraca, a Mesa e a fogueira seguram o dragão, como as outras peças (`obstaculos.js`).

**Testes:**
- todas as peças no chão do terraço: altura de 3,00 m, com erro de até 5 cm; nenhuma dentro de outra;
- dormir às 22 h leva às 6 h do dia seguinte; de dia, leva à noite, como no Ninho; ela acorda no `pouso`;
- dormir na folha 2 não muda nada da Ilha Misteriosa;
- com o dragão-folha voando junto na folha 1, ele está no acampamento na folha 2 e volta para o lado dela depois;
- robô pousa na praia vindo da passagem, nos 3 níveis, e anda até a fogueira sem prender.

**Piloto** com teclas: do Ninho ao acampamento, dormir, e de volta ao Ninho.

**Aceite:** chamadas dentro da 3.12; capturas ao lado das da R4, de dia e de noite.

**Feita em 2026-12-20** (commit `fb1a48d`). Testes em `tests/ilhas-dos-dragoes-nevoa-n1c.test.js` (7).
- Bundles: principal 485,84 kB (gzip 167,06 kB), `expansao` 257,20 kB (gzip 88,37 kB), `alem` 26,45 kB (gzip 10,97 kB).
- Acampamento completo na folha 2 (`cena/alem.js`), obstáculos em `obstaculos.js`, sono independente da Ilha Misteriosa, balão do dragão-folha e contador da névoa no HUD (V9).

#### Etapa N1D — A Mesa do Mapa

**Entra:** as seções 3.9 e 3.10.

**Testes:**
- nos 3 níveis, o quadrado aceito é `quadradoDe` do lugar, conferido para os 64 quadrados: 1 certo e 63 com dica;
- nenhuma dica diz “errado”, e nenhuma fica vazia;
- a conta bate com `metrosEntre`; as 3 respostas são diferentes, e só uma está certa;
- fechar no meio e recarregar: continua no lugar certo, com o que já foi posto;
- só com o teclado, do começo ao fim;
- com a névoa fechada, o HTML do mapa é o de hoje;
- o alfinete posto na página I–P vai e volta no salvo.

**Piloto** com teclas e mouse, no Desafio, errando de propósito uma vez no quadrado e uma na conta.

**Aceite:** capturas iguais às da R4 em 1366 × 768, com as medidas do LEIA-ME (2 px de folga).

**Fim da Fase 1:**
1. Robô da fixture `fim` até `pegadas`, nos 3 níveis, salvando e carregando em cada etapa.
2. Piloto da CSP com 4 salvos (chamado, passagem, acampamento e pegadas).
3. `npm run conferir`.
4. `MELHORIAS.md`.
5. **Não vai para a `main`:** fica na branch até a Fase 2 (Z14). O próximo passo é a R5.

**Feita em 2026-12-20.** Testes em `tests/ilhas-dos-dragoes-nevoa-n1d.test.js` (8), incluindo o robô ponta a ponta (`fim` → `pegadas`) nos 3 níveis.

**Resultados finais da Fase 1 (Etapas N1A–N1D):**
- **Testes:** 143 arquivos passaram | 1 pulado (salvo da Elis), **1.501 testes passaram** | 0 falhas.
- **Typecheck e build:** `tsc --noEmit` limpo; `vite build` + SW (426 endereços).
- **Bundles finais:** principal `489,52 kB` (gzip `168,14 kB`), `expansao` `257,20 kB` (gzip `88,38 kB`), `alem` `36,07 kB` (gzip `14,05 kB`).
- **`npm run conferir`:** 33 páginas, 0 com erro, Service worker ativo (426 itens no cache).
- **Chamadas · triângulos (`medir-folha-1.mjs`):**
  - Folha 1, névoa fechada: idêntico à N0A nos 6 pontos (`Ninho 230·532283`, `Santuário 270·467194 / 297·478678`, `G5 108·261674`, `Monte Brasa 156·223622`, `Ilha Misteriosa 199·243497 / 201·243569`, `Ilhas do Céu 169·308654`).
  - Folha 1, névoa aberta: `Ninho 232·553885` (+2), `G5 110·283276` (+2), demais pontos +0 (dentro do teto V4).
  - Folha 2: `n1.chegada 120·262087` (teto ≤ 260 / ≤ 280 mil), `n1.acampamento 149·278850` (teto ≤ 330), `n1.mesa 123·264376`.
- **Recarga (`medir-recarga.mjs`, `dist/`):** Mac `930, 839, 833, 843, 861 ms`; CPU 4× mais lenta `2.763, 2.722, 2.890, 2.705, 2.748 ms` (teto ≤ 5.000 ms), `erros: []`.
- **Pendente:** não mesclar na `main` até a Fase 2 (Z14); rodar com `ILHAS_SALVO_ELIS` quando o arquivo estiver disponível; próximo passo é a R5.

**Revisão do Claude (2026-12-20).** As 4 etapas foram feitas pelo Gemini. Os 1.501 testes passavam, mas **a Fase 1
não dava para jogar até o fim**. Os robôs dos testes chamam as funções puras e não passam pelo `tela.js`, e nenhum
piloto com teclas tinha sido rodado. Também não havia nenhuma captura do jogo da Fase 1. Joguei com teclas no
Chrome sem janela e deixei o piloto em `j16-nevoa-r4/piloto-fase1.mjs`. Ele faz numa sessão só, salvando de
verdade: sono → Coruja → folha rasgada → parede → travessia → acampamento → Mesa no Desafio (errando o quadrado e a
conta) → volta pela névoa.

Corrigido:

| # | O defeito | O que mudou |
|---|---|---|
| 1 | **A travessia congelava o jogo.** A `travessiaAtiva` estava em `temJanelaAberta()`, e o laço só anda o `fechar` quando não há janela aberta. Ela entrava na névoa e ficava parada para sempre, sem cortina | A travessia saiu de `temJanelaAberta()`. As teclas param por uma variável própria (`teclasParadasPelaNevoa`), durante o `fechar` e **até a cortina acabar de abrir** do outro lado, como a 3.6 pede. Isso não estava feito |
| 2 | **A página nova quebrava** ao abrir depois da travessia: a cortina chamava `movReduzido()` antes da linha do `const` (erro de inicialização). Mesmo sem o defeito 1, ela não chegaria ao outro lado | `movReduzido` virou declaração de função |
| 3 | Com `ilhas-cortina = 'nevoa'` e uma página que não continua o jogo (sem salvo, ou um `?passo=`), **a cortina branca ficava para sempre** | A cortina sai nesse caso |
| 4 | **A folha rasgada** desenhava a névoa do que ela explorou. A fala diz “Minha avó desenhou o mapa inteiro”, e a R4 mostra o mapa inteiro | O mapa vai sem névoa |
| 5 | **Mesa pelo teclado:** o foco começava no I5, que já é a resposta da passagem (um Enter respondia). Na conta e no mapa pronto, o foco ficava no ✕, e o Enter fecharia a Mesa | O foco começa no I1. Na conta, vai para as respostas, e as setas andam entre elas. Depois de um erro, fica na resposta errada. No mapa pronto, vai para “Guardar o mapa” |
| 6 | **Mapa I–P:** os símbolos ficavam no ponto exato de cada lugar, e a seta “você está aqui” tampava a barraca | Ficam no meio do quadrado, como na Mesa e na R4 |
| 7 | **O robô da N1C nadava.** A fixture passa pelo `carregar`, que refaz a lista de ilhas para a folha 1. O “chão” do acampamento virava mar, e o teste aceitava parar a 12 m da fogueira | O teste repõe a ilha. Nos 3 níveis, o robô pousa, anda sem nadar até 6 m da fogueira, e o E é dormir. O teste do sono confere que ela acorda no chão (y = 3) |
| 8 | Atravessar com um filhote passeando limpava o passeio do salvo, mas não o da memória (`passeioParte3`) | Limpa os dois, como o `desfazerPasseioParte3` |

Testes novos em `tests/ilhas-dos-dragoes-nevoa-revisao-f1.test.js`: eles leem o `tela.js` e travam os defeitos 1, 2, 4
e 5. `medir-recarga.mjs` ganhou `CORTINA=nevoa`, para medir com a cortina da travessia.

**Conferido jogando, e está certo:**
- dormir no Ninho na noite da festa abre a névoa às 6 h do dia seguinte;
- a Coruja e a folha rasgada levam a `passagem`;
- a “Névoa do mar” aparece a até 250 m;
- ida e volta: ela sai em x = 915 e x = 685, no mesmo z e na mesma altura; a pista volta a ser o pedido do dia;
- nenhum quadro escuro na gravação da volta;
- V5: com o salvamento recusado, ela vira, nada recarrega e a Coruja avisa;
- V7: o dragão-folha que voava junto espera em casa e volta para o lado dela no “Voltar para o Ninho”;
- o acampamento: o balão, a descoberta e o “1 de 3” no HUD;
- dormir na fogueira: das 22 h às 6 h, acordando no `pouso`;
- a Mesa nos erros e o mapa com duas páginas.

**Para o Diego:**
- **O tempo da travessia nunca tinha sido medido de verdade**, porque ela não funcionava. Os números “Recarga” acima
  são do recarregar na folha 1, com a cortina do sono. Medido agora, com a cortina de névoa e um salvo na folha 2:
  com a CPU 4 vezes mais lenta, o jogo fica pronto em **1.349, 1.372, 1.359, 1.347 e 1.388 ms**, e no Mac, em
  450–780 ms. Somando o branco mínimo de 1,6 s, a cortina começa a abrir em uns 3 s, abaixo do teto de 5 s.
  Comando: `CORTINA=nevoa node docs/planos/j16-nevoa-r4/medir-recarga.mjs 5 <salvo-na-folha-2.json>`.
- As capturas do piloto (qualidade Leve, câmera do jogo) estão em `j16-nevoa-r4/capturas/jogo-f1-*.jpg`. Elas
  ficam ao lado das da R4.
- O dragão-folha do acampamento parece menor que na `tela-acampamento.jpg`, e a chama da fogueira fica atrás dela.
  Os dois vêm da câmera do jogo, que fica logo atrás da Elis. O modelo e a fogueira são os mesmos da R4.

---

## 6. Riscos

| Risco | Como reduzir |
|---|---|
| O mundo dela não abre na versão 3 | o arquivo real em toda etapa que mexe no salvo; a versão antiga avisa e não apaga; a Fase 0 vai sozinha para a `main` |
| A Ilha Misteriosa deixa de abrir por causa das entradas novas | o filtro das 96 e o teste da N1A (3.11) |
| A travessia perde o que ela fez | o `estado` muda antes de salvar; `salvarAgora` confere; teste do `pagehide` |
| Tela escura no meio do branco | a cortina liga na primeira linha; gravação quadro a quadro na N1B |
| Uma peça da folha 1 aparece na folha 2, ou o contrário | `ilhasDaFolha` num lugar só; teste da lista de objetos da cena na N0D |
| O `tela.js`, com 5.113 linhas, fica ainda mais difícil de mexer | `cena/vazia.js` evita um `if` por linha; a lógica nova vai para o pedaço |
| O `voo.js` muda sem querer | o voo gravado da N0A |
| Triângulos na chegada | já está no limite na R4; medir na N0D e aplicar a ordem de corte antes da N1A |
| A Fase 2 demora, e a Fase 1 envelhece na branch | trazer a `main` para a branch no começo de cada etapa |
| Entradas somem se uma versão antiga do v3 abrir um salvo mais novo | o service worker troca a versão ao recarregar; não voltar a `main` sem o Diego |

---

## 7. Prompt

> “Execute a Etapa {id} do `docs/planos/PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md`. Leia antes as seções 1 a 4 dele, a seção
> 4 do `PLANO-J16-EXPANSAO-PARTE3.md` e o `docs/planos/j16-nevoa-r4/LEIA-ME.md`. Abra a referência
> `docs/planos/j16-nevoa-r4/` nas cenas e telas da etapa (tabela da seção 2). Mostre os testes, o tamanho dos 3 JS, o
> `?medir` no Normal e no Bonito e as capturas lado a lado com as da R4, e espere o meu ok.”

---

## 8. Fontes dos “De verdade”

Conferidas em 2026-12-19.

- **Névoa do mar** (ar quente e úmido sobre água mais fria): Serviço Meteorológico dos EUA,
  https://www.weather.gov/media/zhu/ZHU_Training_Page/fog_stuff/fog_guide/fog.pdf
- **Sinais de som na névoa** (o farol não aparecia, e o som avisava; cada estação com o seu toque): U.S. Lighthouse
  Society, https://uslhs.org/node/1725 · Parques da Califórnia, https://parks.ca.gov/?page_id=22026. O canhão de
  Boston, de 1719: https://en.wikipedia.org/wiki/Foghorn
- **Acampamento-base** (o ponto de partida da expedição, com abrigo, comida e equipamento): Merriam-Webster,
  https://www.merriam-webster.com/dictionary/base%20camp · Scholastic,
  https://teacher.scholastic.com/activities/hillary/climb/climb02.htm

**A conferir antes da N1D:** o texto oficial das habilidades da BNCC usadas aqui (EF04GE09, EF04GE10, EF04MA16,
EF04MA20 e EF04MA06). É para o nosso registro: não aparece no jogo.

---

## Apêndice A — Falas

### A.1 Pistas da Coruja

| `etapa` | Passeio | Aventura | Desafio |
|---|---|---|---|
| `chamado` | A Coruja quer te mostrar uma coisa! Siga a seta até a casa dela. | A Coruja quer te mostrar uma coisa! Vá até a casa dela, no Ninho. | igual à Aventura |
| `passagem` | A passagem fica a leste, no meio do mar. Siga a seta até a parede branca! | A passagem fica a leste, no quadrado H5. | A passagem fica no quadrado H5. |
| `acampamento` | Uma ilha que não está em mapa nenhum! Pouse na praia, perto da barraca. | igual | igual |
| `mesa` | Chegue perto da Mesa do Mapa e aperte E. | igual | igual |
| `pegadas` (até a Fase 2) | Ainda tem névoa demais no resto da ilha. | igual | igual |

### A.2 Falas da história

| Quando | Quem | Fala |
|---|---|---|
| E na Casa da Coruja | Coruja | Elis, venha ver uma coisa. Olhe a beirada deste mapa… ele está rasgado! — **Ver o mapa** |
| A folha rasgada | Coruja | Minha avó desenhou o mapa inteiro. A outra metade sumiu na névoa. Ela dizia: “Quem faz a névoa não é mau. É só quietinho.” — **Vou procurar a outra metade!** |
| A travessia, na 1.ª vez | — | Tudo ficou branquinho… e morninho, como um sopro. |
| A travessia, nas outras | — | Lá vamos nós, pela névoa! |
| Na faixa, sem voar | Coruja | A névoa só deixa passar quem vem voando. |
| Não conseguiu salvar | Coruja | A névoa não abriu agora. Chame um adulto: o jogo não está conseguindo guardar o seu mundo. |
| Atravessa com um amigo | o amigo | Eu espero você em casa! |
| Chega ao acampamento | dragão-folha | Cheguei antes e armei a barraca! E olhe só: tem uma mesa com papel em branco. Vamos desenhar a metade que falta? — **Vamos!** / **Agora não** |
| E na fogueira | — | E: dormir no acampamento |
| E na Mesa | — | E: abrir a Mesa do Mapa |
| Mapa pronto | — | O mapa começou! Antes era só papel. Agora tem uma ilha, e foi você quem desenhou. — **Guardar o mapa** |

O nome “Elis” vem de `nomeDaCrianca()` (`tela.js`), como no cartão final da Parte 3: nunca escrito à mão. Se não houver
nome, a fala começa em “Venha ver uma coisa.”

Os pedidos, as dicas e a conta da Mesa estão prontos em `travessia.js`.

---

## Apêndice B — As 3 entradas da aba “Além da Névoa”

```js
entrada({
  id: 'nevoa-do-mar',
  aba: 'alem',
  nome: 'Névoa do mar',
  ilha: 'alem',
  onde: { tipo: 'historia' },
  fase: 'D',
  dica: 'uma parede branca a leste',
  figura: 'nevoa',
  texto: 'Uma parede branca em cima do mar, que nunca sai do lugar. Por dentro ela é morninha. Que estranho…',
  deVerdade: 'A névoa do mar é uma nuvem encostada na água. Ela nasce quando um ar quente e úmido passa por cima de um mar mais frio.',
}),
entrada({
  id: 'a-passagem',
  aba: 'alem',
  nome: 'A passagem',
  ilha: 'alem',
  onde: { tipo: 'historia' },
  fase: 'D',
  dica: 'atravesse a parede branca',
  figura: 'bussola',
  texto: 'O único lugar onde a névoa deixa passar. De um lado é o H5; do outro, o I5.',
  deVerdade: 'Na névoa, os marinheiros não viam nem a luz do farol. Por isso muitos faróis tocavam sinos, canhões e buzinas para avisar os navios.',
}),
entrada({
  id: 'o-acampamento',
  aba: 'alem',
  nome: 'O acampamento',
  ilha: 'alem',
  onde: { tipo: 'historia' },
  fase: 'D',
  dica: 'na praia, do outro lado',
  figura: 'barraca',
  texto: 'Uma barraca, uma fogueira e uma mesa com papel em branco. É a sua casa deste lado da névoa.',
  deVerdade: 'Quem explora um lugar distante monta um acampamento-base: é onde ficam a comida e o equipamento, e para onde todo mundo volta para descansar.',
}),
```

Quem descobre as três é o `alem-fase1.js`, e não a mira da câmera (`onde: historia`). O quadrado gravado é o de onde ela
estava: H5 (ou vizinho), I5 e J5.

---

## Apêndice C — As Fases 0 e 1 em números

| O quê | Valor | De onde |
|---|---|---|
| Folha 2 | centro (1.600, 0), x de 800 a 2.400, colunas I–P | `FOLHAS` |
| Limite | vento a 720 m e parada a 780 m do centro da folha | `voo.js` |
| Passagem | z de −160 a 160; ida em x = 700, sai em 915; volta em x = 900, sai em 685 | `PASSAGEM` |
| Altura de saída | entre 14 e 60 m | `PASSAGEM.alturaDeSaida` |
| Tempos | fecha 2,2 s; branco de 1,6 s ou mais; abre 2,2 s | `TEMPOS` |
| Do Santuário à passagem | 753 m, uns 25 s a 30 m/s | medido na R4 |
| Da chegada à praia | 143 m | medido na R4 |
| Ilha das Pegadas | centro (1.235, 20), raio 185, altura máxima de 48 m | `ILHA_DAS_PEGADAS` |
| Acampamento | (1.094, 20), J5, terraço de 17 m a 3 m da água | `ACAMPAMENTO` |
| Alcance do E | Mesa 6 m, fogueira 6 m, amigo 8 m | `RAIO_DO_E` |
| Mesa | passagem I5, acampamento J5, meio da Ilha das Pegadas K5 | `LUGARES_DA_MESA` |
| A conta | de I5 até K5: 2 × 200 m = 400 m; respostas 200, 400 e 600 | `respostasDaConta` |
| Névoa da cena | dia 70–430 m; noite 60–380 m | R4 |
| Caderno | 3 entradas novas; total de 125 para 128; a conta dos 100% continua em 96 | 3.11 |

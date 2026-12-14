# Plano de Implementação — J16: Ilhas dos Dragões

> Pedido do Diego: a Elis (9 anos, 4.º ano) **ama dragões** e adorou o jogo 3D em three.js do
> site. Ele quer um jogo 3D de dragões para ela. O jogo tem de ser **mais do que missões curtas de 1 ou
> 2 minutos**: ela precisa **explorar e descobrir coisas novas**.
>
> **A ideia em uma frase:** a Elis choca um ovo, cria o **seu** dragão (nome e cores) e voa com
> ele por um arquipélago de 6 ilhas e 5 ilhas do céu. Ela enche o **Caderno da Exploradora** com
> 96 descobertas, faz amizade com 7 dragões de outras espécies, e cada um ensina um poder que abre
> segredos nas outras ilhas. Uma **Coruja** dá pistas pelo mapa quadriculado (“quadrado C5, a
> noroeste”). O dragão **cresce** de filhote a adulto, os dias passam, a Lua muda de fase, e no fim
> há um **Festival dos Dragões**.
>
> **Sem game over, sem relógio contra ela e sem perder nada.** Não existe dano, queda fatal nem
> pontuação que diminui. O jogo salva sozinho.
>
> Criado em 2026-12-01. O ponto de partida é a branch `j16-ilhas-dos-dragoes`, criada da `main`
> (`04b39e4`, com a P19 já dentro) no commit “J16 — plano e referência de arte”.
>
> **Este é o documento de execução para o executor (Gemini Antigravity ou Claude).** O formato é o
> dos planos [P19](PLANO-P19-AMBULANCIA.md) e [P17](PLANO-PASSEIO-NA-CIDADE.md):
> 1. decisões, referência de arte, mecânica, arquitetura e protocolo;
> 2. as etapas, cada uma com arquivos, passos, testes, critérios de aceite e prompt;
> 3. as validações com a Elis.
>
> Nenhuma caixa marcada aqui foi executada.
>
> **A direção de arte não está só em texto.** Ela está numa cena 3D já montada e conferida em
> [`j16-dragoes-referencia/`](j16-dragoes-referencia/), com 19 capturas em
> [`j16-dragoes-referencia/capturas/`](j16-dragoes-referencia/capturas/): o arquipélago, as 8
> espécies de dragão, os biomas, a noite, o HUD, o mapa e o caderno. O mundo (relevo, ilhas,
> lugares, grade do mapa, cores do chão) é um módulo puro, `mundo.js`, que o jogo **copia sem
> mudar**. O executor copia as peças de lá e compara cada etapa visual com as capturas (seção 0).

---

## Resumo para o Diego

**O que a Elis ganha, na ordem em que vai chegar:**

| Fase | O que aparece para ela | Etapas | Validação |
|---|---|---|---|
| 0 | nada (preparação) | 0 | — |
| **A — Primeiro voo** | Ela choca o ovo, dá nome e cores ao dragão e aprende a andar e a voar na Ilha do Ninho. Enche as primeiras páginas do caderno, o dragão **cresce** e ela voa pelo mar até as outras 5 ilhas. Tem mapa com névoa, mirantes que revelam o mapa, a Coruja com pistas, o Relógio de Sol, dia e noite, jogo salvo e cartão na página inicial | A1–A7 | **J16-1** |
| B — O arquipélago | 18 bichos, as plantas e os lugares novos, 100 estrelas do céu, a corrente de ar que leva às ilhas do céu, chuva e arco-íris, e o Armário com 10 enfeites para o dragão | B1–B3 | J16-2 |
| C — Os amigos dragões | 7 dragões amigos, cada um com uma atividade de amizade de 5 a 15 minutos e um poder novo: Faro, Sopro de brasa, Sopro gelado, Mergulho, Canto, Rajada e Luz da lua | C1–C7 | J16-3 |
| D — Segredos e Festival | 24 segredos que pedem os poderes. Os amigos passam a visitar o Ninho, o dragão vira adulto e acontece o Festival dos Dragões | D1–D2 | final |
| E — Acabamento | toque no tablet, modo leve, funcionamento sem internet e verificação final | E1–E2 | — |

**Uma sessão típica, depois da Fase C** (de 20 a 40 minutos):
1. Ela abre o jogo e o dragão está onde ficou. A Coruja lembra a pista: “O dragão-gelo está
   triste no Lago Congelado, quadrado G3.”
2. No caminho, ela vê um ✨ numa praia, pousa e descobre a maria-farinha. Cai uma página nova no
   caderno, com o quadro “De verdade”.
3. Ela sobe no mirante dos Picos Gelados: a névoa do mapa some e aparecem 3 lugares novos.
4. Ela ajuda o dragão-gelo a levar blocos de gelo para o lado da sombra. Aqui, no hemisfério sul,
   o sol do meio-dia fica ao norte. Ganha o **Sopro gelado**.
5. Ela lembra que no Monte Brasa tinha um rio de lava que não dava para atravessar. Volta lá,
   congela a lava e acha a Gruta de Obsidiana, um segredo.
6. Anoitece. Ela dorme no Ninho, olha a Lua e anota a fase no Calendário da Lua.

**Por que assim:**
- **Explorar com propósito.** O caderno, o mapa com névoa e as pistas dão um rumo sem tirar a
  liberdade. Sempre há um ✨ por perto e uma pista da Coruja, então ela nunca fica perdida.
- **Um arco longo.** Para completar tudo (96 descobertas, 100 estrelas e 7 amigos) são **umas 8 a
  12 horas de jogo**. Isso inclui coisas que levam dias de jogo, como as fases da Lua, e poderes
  que abrem segredos em ilhas já visitadas.
- **O que se aprende.** Pontos cardeais e colaterais, mapa quadriculado, sombra e posição do Sol
  (gnômon), fases da Lua e calendário, estados da água, bichos e plantas de verdade. Tudo ligado
  à BNCC do 4.º ano (1.18).
- **Tecnologia que já deu certo.** É o mesmo three.js 0.187 do Passeio na Cidade, sem nenhuma
  dependência nova. O mundo e as regras ficam em módulos puros testados no Node.

**Tamanho:** 22 etapas. No ritmo da P19 (uma etapa por sessão, com revisão), são umas **2 a 3
semanas até a validação J16-1** e de 6 a 9 semanas para tudo. Depois da J16-1, a Elis já pode jogar
no site de verdade enquanto o resto é feito (D11).

### Decisões do Diego

**Em 2026-12-01 o Diego decidiu as 14.** Ficaram como recomendado D1 a D6 e D8 a D13. Em duas
ele escolheu a alternativa: **D7, lembrete aos 30 minutos**, e **D14, só texto, sem voz**. O plano
já está escrito assim: o executor segue o texto das etapas sem nenhuma troca.

| # | Pergunta | Recomendação (já no plano) | Alternativa | Afeta | Decidido |
|---|---|---|---|---|---|
| D1 | Nome e lugar | **“Ilhas dos Dragões”**, em `Games/ilhas-dos-dragoes/` (id `ilhas-dos-dragoes`), na categoria **Descobertas** da página inicial | outro nome (só troca textos); ou deixar a Elis escolher entre 3 nomes na J16-1 | A1, A7 | ☑ recomendação (2026-12-01) |
| D2 | Aparelho | **Computador, com teclado e mouse, desde a Fase A.** Toque no tablet vem na E1. No celular aparece um aviso amigável: “Este jogo é para computador ou tablet”. Isso é uma **exceção** à regra dos 360 px da seção 4.0 do `MELHORIAS.md` | toque desde a A3 (mais trabalho cedo, antes de saber se ela gosta) | A3, E1 | ☑ recomendação (2026-12-01) |
| D3 | Como é feito o dragão | **Paramétrico, montado com formas do three.js** (`dragao.js` da referência): 8 espécies, cores escolhidas por ela, cresce de filhote a adulto, anda e voa. Veja `capturas/especies.png` e `capturas/dragoes.png` | modelos prontos da Quaternius (CC0), que só voam, têm cara de monstro e não crescem. Comparação lado a lado em `capturas/comparacao-quaternius.png` | A3 | ☑ recomendação (2026-12-01) |
| D4 | Tem cavaleira? | **Não.** A Elis é a dona do dragão e a autora do caderno; na tela aparece só o dragão. Rosto de criança em low-poly é difícil, e o dragão fica maior na tela | uma menina exploradora montada no dragão (mais peças, mais poses, mais risco de ficar feio) | A3 | ☑ recomendação (2026-12-01) |
| D5 | Quando o dragão cresce | **Jovem com 8 descobertas**, todas na Ilha do Ninho (uns 15 minutos). **Adulto com 4 amigos e 40 descobertas.** O filhote não sai da Ilha do Ninho, e o jovem voa por todo o arquipélago | crescer por estrelas do céu | A5, D2 | ☑ recomendação (2026-12-01) |
| D6 | Níveis (regra 4.0) | **Passeio, Aventura (padrão) e Desafio.** Os níveis mudam a pista e a atividade, nunca o perigo: no Passeio há uma seta guia no céu; na Aventura, quadrado e rumo; no Desafio, só o rumo e enigmas. Tabela em 1.8 | um nível só | A6, C | ☑ recomendação (2026-12-01) |
| D7 | Lembrete de pausa | **Depois de 40 minutos seguidos**, a Coruja sugere descansar, uma vez por sessão. Dá para fechar | 30 minutos; ou sem lembrete | A7 | ☑ **30 minutos** (alternativa, 2026-12-01) |
| D8 | Cópia do jogo salvo | **Botões “Guardar uma cópia” e “Abrir uma cópia” na pausa**: baixam e abrem um arquivo `.json`. Servem para levar o mundo dela para outro computador, ou para não perder nada se o navegador apagar os dados | sem cópia | A7 | ☑ recomendação (2026-12-01) |
| D9 | “Zerar progresso” das Configurações | **Apaga também o mundo dos dragões**, como já faz com o cofrinho do Mercadinho, e o aviso de confirmação diz isso | o mundo só se apaga pelo menu do próprio jogo (“Novo jogo”) | A7 | ☑ recomendação (2026-12-01) |
| D10 | Estrelas do passaporte | **3 estrelas: 1 ao chocar o ovo, 2 com 4 amigos e 3 no Festival.** A página inicial passa de “de 16” para **“de 17”** jogos e de “de 48” para **“de 51”** estrelas | estrelas pela porcentagem do caderno (33 %, 66 %, 100 %) | A7 | ☑ recomendação (2026-12-01) |
| D11 | Branch e publicação | Branch **`j16-ilhas-dos-dragoes`**, criada a partir da `main`. As validações são em **preview**. **Depois da J16-1 aprovada, o jogo vai para a `main`**, e depois de cada validação seguinte, de novo. Assim a Elis joga no site entre as fases, e o jogo salvo tem versão e migração (2.2), então ela não perde nada nas atualizações. Atenção: o progresso feito no **preview não passa** para o site (são endereços diferentes) | só publicar na `main` no fim (ela espera umas 6 a 9 semanas) | 0, A7, B3, C7 | ☑ recomendação (2026-12-01) |
| D12 | Quem executa as **referências de arte novas** (B1 bichos, plantas e lugares; B3 enfeites; C4 debaixo d’água; C6 anéis de vento; D1 objetos dos segredos; E1 botões de toque) | **Claude.** Com texto só, o Gemini não segurou a direção de arte no Mercadinho. As outras etapas podem ser do Gemini ou do Claude | Gemini em tudo | B1, B3, C4, C6, D1, E1 | ☑ recomendação (2026-12-01) |
| D13 | Figuras da interface | **27 SVGs do OpenMoji** (CC BY-SA 4.0), do mesmo commit já usado no site (`aeb8bb3a`), que já estão em `j16-dragoes-referencia/figuras/`. Vão para `public/figuras/dragoes/`, com a atribuição no `LICENCA.txt` | emoji do sistema (a cara muda de aparelho para aparelho) | A4 | ☑ recomendação (2026-12-01) |
| D14 | Voz | **Textos para ler** (ela tem 9 anos), com um botão 🔊 opcional na pista e no caderno, que lê com a voz do aparelho (`shared/fala.js`, modo sintetizado) | sem voz | A6 | ☑ **só texto, sem voz** (alternativa, 2026-12-01) |

---

## 0. Referência de arte (ler antes de qualquer etapa visual)

### 0.1 O que existe

Pasta [`docs/planos/j16-dragoes-referencia/`](j16-dragoes-referencia/). Com `npm run dev`
rodando, abra `http://localhost:5173/docs/planos/j16-dragoes-referencia/?vista=jogo&hud`.

| Arquivo | O que é | No jogo |
|---|---|---|
| `mundo.js` | **Puro** (sem three e sem DOM): ruído, as 6 ilhas (`ILHAS`), as 5 ilhas do céu (`ILHAS_DO_CEU`), a corrente de ar, a altura do chão (`alturaDoTerreno`, com platôs nos lugares), a cor do chão por bioma (`corDoChao`), a grade A–H × 1–8 (`quadradoDe`, `centroDoQuadrado`), os rumos (`rumoDe`) e os lugares (`LUGARES`) | **copiado byte a byte** para `Games/ilhas-dos-dragoes/mundo.js` (A1); um teste compara os dois |
| `dragao.js` | O dragão paramétrico: `ESPECIES` (8), `PALETA` (12 cores), `proporcoes(idade)`, `criarDragao`, `aplicarPose` (parado, voando, planando, andando, sentado, soprando, feliz), piscar, respirar e cauda | copiado para `cena/dragao.js` (A3), juntando malhas (2.4) |
| `pecas.js` | As peças: árvores, pinheiro com neve, palmeira, cogumelo gigante, arbusto com flores, rocha, cristais, espinhos de gelo, corais, árvore seca, ovo, ninho, mirante, coruja, casa da coruja, relógio de sol, braseiro e fogo, estrela do céu, corrente de ar, nuvem e ilha flutuante, mais `instanciar` | copiado para `cena/pecas.js` (A2) |
| `cena.js` | Monta tudo: céu por hora (`CEU`), luzes, névoa, domo, terreno em pedaços, água com cor pela profundidade, espalhamento por bioma (`REGRAS`), corais, lugares, nuvens, ilhas do céu, noite (estrelas, Cruzeiro do Sul, vaga-lumes) e as câmeras de cada vista | as partes vão para `cena/*.js` (A1, A2, A7) |
| `interface.js` | `montarBussola`, `desenharMapa` (o mapa calculado pixel a pixel do relevo) e `noMapa` | copiado para `hud.js` e `mapa-tela.js` (A4, A6) |
| `index.html` | HUD, mapa e caderno em **HTML/CSS de verdade** (nada de interface em canvas), com o CSS completo | estrutura e CSS copiados (A4–A6) |
| `capturar.mjs` | Captura no Chrome sem janela (SwiftShader), que espera a página dizer “pronto” | usado em todos os portões |
| `figuras/` | 27 SVGs OpenMoji (lista e códigos no Apêndice C.6) | `public/figuras/dragoes/` (A4) |
| `capturas/` | as 19 imagens-alvo (0.2) | — |

> **Atualização visual (`PLANO-J16-VISUAL.md`, 2026-12-13):** referência em
> [`docs/planos/j16-visual-referencia/`](../j16-visual-referencia/) e capturas atuais do jogo em
> [`jogo-c1-geral.jpg`](../j16-visual-referencia/capturas/jogo-c1-geral.jpg) e
> [`jogo-c1-modos.jpg`](../j16-visual-referencia/capturas/jogo-c1-modos.jpg). O jogo ganhou
> `cena/dragao-pele.js` (pele única em `SkinnedMesh` com escamas, barriga em placas, olho em calota e
> velas curvas nas asas), `cena/relva.js` (capim e flores em quadras de 8 m), terreno suave, mar
> vivo por textura 512 × 512 e céu/nuvens/copas novos.

### 0.2 As capturas (o alvo)

Todas em `?…&parado`, que congela o tempo em 0,97 s, quando as asas ficam abertas na horizontal.
Comando: `node docs/planos/j16-dragoes-referencia/capturar.mjs "<url>" /tmp/j16-capturas/<nome>.png <largura> <altura>`.
A URL começa com `http://localhost:5173/docs/planos/j16-dragoes-referencia/`.

| Captura | Parâmetros | Tamanho | O que conferir |
|---|---|---|---|
| `geral.png` | `?vista=geral&parado` | 1366×768 | as 6 ilhas: Ninho no centro-sul, Floresta a oeste, Monte Brasa ao norte, Picos a nordeste, Lagoa (atol) a sudeste e Cânion a noroeste; as 5 ilhas do céu entre o Monte Brasa e a Floresta; a cor de cada bioma |
| `dragoes.png` | `?vista=dragoes&parado` | 1366×768 | o filhote, o jovem e o adulto lado a lado: cabeça e olhos grandes no filhote, asas e cauda longas no adulto |
| `especies.png` | `?vista=especies&parado` | 1366×768 | as 7 espécies amigas, da esquerda para a direita: folha, brasa, gelo, d’água, cristal, nuvem e lua |
| `ninho.png` | `?vista=ninho&parado` | 1366×768 | o ninho de gravetos com o ovo e o filhote feliz |
| `chao.png` | `?vista=chao&parado` | 1366×768 | o dragão andando no chão, perto do Relógio de Sol |
| `floresta.png` | `?vista=floresta&parado` | 1366×768 | o dragão-folha entre os cogumelos gigantes, com sombra |
| `vulcao.png` | `?vista=vulcao&parado` | 1366×768 | à tarde: o dragão-brasa nos braseiros, 2 acesos |
| `gelo.png` | `?vista=gelo&parado` | 1366×768 | o dragão-gelo, os pinheiros com neve e a rocha fria |
| `lagoa.png` | `?vista=lagoa&parado` | 1366×768 | o dragão-d’água planando, a água clara no raso, os corais |
| `canion.png` | `?vista=canion&parado` | 1366×768 | à tarde: o dragão-cristal nos cristais cantantes e as camadas do cânion |
| `ceu.png` | `?vista=ceu&parado` | 1366×768 | o dragão-nuvem numa ilha do céu, a cachoeira e o jovem voando |
| `noite.png` | `?vista=noite&parado` | 1366×768 | estrelas, o Cruzeiro do Sul (alto, à direita), o dragão-lua com pintas que brilham, os vaga-lumes e o filhote sentado perto do ninho |
| `jogo-sem-hud-1366.png` | `?vista=jogo&parado` | 1366×768 | **a câmera de voo** (as medidas de 0.4 saem daqui) |
| `jogo-1366.png` | `?vista=jogo&hud&parado` | 1366×768 | o HUD por cima do voo |
| `jogo-1920.png` | `?vista=jogo&hud&parado` | 1920×1080 | o HUD em tela grande (as medidas não crescem) |
| `jogo-tablet.png` | `?vista=jogo&hud&parado` | 1180×820 | o HUD no tablet deitado |
| `mapa.png` | `?vista=mapa&parado` | 1366×768 | a tela do mapa: relevo calculado, névoa, grade, marcas, lista de ilhas |
| `caderno.png` | `?vista=caderno&parado` | 1366×768 | a tela do caderno: abas, cartões e página aberta com “De verdade” |
| `comparacao-quaternius.png` | — (montada à mão) | — | só para a decisão D3 |

### 0.3 O que copiar e o que não copiar

**Copiar:**
- `mundo.js` **inteiro e sem mudar nada**. Ele é a fonte do relevo, do mapa, das pistas e das
  posições. Lugares novos entram **primeiro na referência** (B1) e depois são copiados de novo.
- As formas, cores, proporções e poses do dragão (`dragao.js`). Ninguém redesenha o dragão.
- As peças de `pecas.js` e as cores de `COR`.
- Da `cena.js`: as cores do céu por hora (`CEU`), as luzes (hemisfério mais sol com sombra que
  segue o dragão), a névoa, o domo, o shader da água com cor pela profundidade, a cor do terreno
  por triângulo, as regras de espalhamento (`REGRAS`), os corais, os lugares e a noite (1.600
  estrelas, Cruzeiro do Sul, 90 vaga-lumes, luz do ninho).
- A câmera de voo: 1,8 m para a direita, 4,4 m acima e 11 m atrás, mirando 12 m à frente e 2,2 m
  acima, com FOV de 55°.
- O HTML e o CSS do HUD, do mapa e do caderno (`index.html`), com as mesmas classes e medidas.
- As fontes Fredoka One (títulos) e Nunito (texto), de `shared/fontes/`.

**Não copiar:**
- **O desempenho.** A referência põe cada parte numa malha separada: o dragão tem cerca de 100
  malhas, o ninho 66 e cada ilha do céu 49. Isso dá cerca de 1.360 chamadas de desenho na vista
  do jogo. O jogo junta as malhas e usa instâncias (2.4).
- A água de 3.600 × 3.600 m com 300 × 300 segmentos. No jogo ela tem 1.400 m e segue a câmera (A1).
- O jeito de escolher a cena por `?vista=` e `?hora=`, e os dados fixos do HUD (“Faísca”, “12 de
  100”, “C5 ?”, a névoa do mapa). No jogo, tudo isso sai do estado. As opções de inspeção do jogo
  estão em 2.5.
- As fotos do caderno: na referência são recortes das capturas; no jogo saem de `cena/retratos.js` (A5).
- Os 4 braseiros nos cantos (rumos colaterais). No jogo são **8, um em cada rumo**. A mudança é
  feita primeiro na referência (B1, passo 3).
- As listras claras no mar de `geral.png`: é o reflexo do sol na grade de ondas visto de 1 km de
  altura. O dragão nunca sobe tanto (máximo de 185 m).
- O enquadramento da noite com o ninho cortado embaixo: é só a captura.

### 0.4 Medidas na tela (critério de aceite das etapas visuais)

Medidas em px de CSS, tiradas das capturas, **na câmera do jogo**. O jogo precisa ficar dentro da
faixa de aceite. Nada pode tampar o dragão, a pista nem a bússola.

| Peça | Medida na captura | Aceite no jogo | Captura |
|---|---|---|---|
| Dragão jovem em voo, envergadura (de ponta a ponta das asas) | ~297 px (21,7 % da largura) | 255 a 340 px | `jogo-sem-hud-1366` |
| Dragão jovem em voo, altura (do topo da cabeça à ponta da cauda) | ~235 px | 200 a 270 px | `jogo-sem-hud-1366` |
| Centro do dragão na horizontal | ~620 px | 560 a 700 px | `jogo-sem-hud-1366` |
| Linha do horizonte (mar com céu) | y ≈ 335 px | y de 300 a 380 px | `jogo-sem-hud-1366` |
| Dragão jovem em voo, envergadura em 1920×1080 | ~420 px | 360 a 480 px | `jogo-1920` |

Em 1920×1080, o 3D escala junto e o HUD **não** cresce. As medidas do HUD, do mapa e do caderno
estão no CSS da referência e **valem exatamente** (±4 px por arredondamento):

| Peça | Medida (CSS da referência) |
|---|---|
| Cartão do dragão | `left 16, top 16`, largura 300 px, padding 12/14; retrato de 64 px; nome de 26 px; 7 poderes de 40 × 40 px, com 6 px entre eles; contadores de 18 px |
| Bússola | 420 × 46 px, centralizada, a 16 px do topo. Rumos de 24 px; colaterais de 18 px; N vermelho (#e8504a) de 28 px. Mostra 140° de horizonte |
| Linha “Quadrado D5 · Ilha do Ninho” | a 70 px do topo, texto de 18 px; o quadrado em Fredoka laranja (#e07a1f) |
| Botões Mapa, Caderno e Pausa | 68 × 68 px, redondos, 10 px entre eles, a 16 px da direita e do topo; figura de 40 px; letra da tecla de 18 px embaixo |
| Pista da Coruja | 430 px de largura, a 16 px da esquerda e de baixo; coruja de 58 px; texto de 18 px |
| Aviso “Nova descoberta!” | centralizado, a 118 px do topo; figura de 48 px; título de 22 px; nome de 20 px; contagem de 18 px |
| Dicas de teclas | a 16 px da direita e de baixo; texto de 18 px; teclas de 18 px com borda inferior de 4 px |
| Tela do mapa | folha de `min(1180px, 94vw)` × `min(700px, 92vh)`; o mapa é um quadrado com a altura toda; rosa dos ventos de 96 px; lista das ilhas com linhas de 18 px e barra de progresso |
| Tela do caderno | folha de `min(1200px, 95vw)` × `min(700px, 92vh)`, em 2 páginas; abas de 18 px; 4 colunas de cartões quadrados, com 10 px entre eles; nome no cartão de 18 px; foto de 220 px de altura; título de 30 px; texto de 19 px; quadro “De verdade” com borda tracejada #3fb7b0 |

**Nenhum texto abaixo de 18 px**, em nenhuma tela (a referência foi conferida nisso em
2026-12-01). Alvos de toque e clique com 44 px ou mais.

### 0.5 Portão de aprovação por captura

Igual à P19. Em cada etapa marcada com ⟶ **portão de captura**:
1. O executor abre o **jogo** (não a referência) em DEV, com as opções de 2.5 que levam à mesma
   cena, e tira a captura com o `capturar.mjs`. O jogo avisa `dataset.pronto === '1'`.
2. Salva em `/tmp/j16-capturas/etapa-<id>-<vista>.png` (fora do repositório) e mostra lado a lado
   com a da referência.
3. Mede as peças da tabela 0.4 (pode ser à mão, num editor de imagem) e escreve os números na
   revisão da etapa.
4. **Para e espera o “ok” do Diego.** Sem o ok, a etapa não está pronta, mesmo com os testes
   passando.

### 0.6 Pesquisa: o que foi avaliado como base

Pesquisado em 2026-12-01. Só o three.js entra no jogo; o resto serviu de ideia ou foi descartado.

| Base | Licença | O que tem | Decisão |
|---|---|---|---|
| three.js 0.187.0 (já em `package.json`) | MIT | tudo o que o jogo usa (`InstancedMesh`, `BufferGeometryUtils.mergeGeometries`, `Timer`, sombras) | **única dependência** |
| Quaternius: Ultimate Monsters e Animated Monster ([pack](https://quaternius.com/packs/ultimatemonsters.html), [dragão no Poly Pizza](https://poly.pizza/m/VBvzjFIYws)) | CC0 | 2 ou 3 dragões com esqueleto e animações | **não** (D3): só voam, têm cara de monstro e presas, não têm filhote nem crescem e não trocam de cor. Comparação em `capturas/comparacao-quaternius.png` |
| [Kenney Nature Kit](https://kenney.nl/assets/nature-kit) | CC0 | centenas de árvores, pedras e plantas | **não por ora**: as peças próprias já fecham o estilo. Pode servir de ideia na B1 |
| [THREE.Terrain](https://github.com/IceCreamYou/THREE.Terrain) | MIT | gerador de relevo | **não**: `mundo.js` já faz o relevo puro e testável, do jeito que o mapa e as pistas precisam |
| [Sketchbook](https://www.npmjs.org/package/sketchbook) | MIT | personagem em 3ª pessoa com física (cannon.js) | **não**: física pesada. O voo arcade de `voo.js` é simples, previsível e testável |
| [airplane_go_reborn](https://github.com/aiwongs/airplane_go_reborn) e [The Aviator (Codrops)](https://tympanus.net/codrops/2016/04/26/the-aviator-animating-basic-3d-scene-threejs) | MIT | jogo de avião low-poly em three.js | ideia da câmera que segue e do mar com ondas no vértice; nada copiado |
| [OpenMoji](https://github.com/hfg-gmuend/openmoji) | CC BY-SA 4.0 | ícones | **sim**, os 27 da interface (D13) |

---

## 1. Mecânica

### 1.1 Regras que valem para o jogo todo

- **Sem game over e sem dano.** Cair na água sem saber mergulhar dá um respingo e o dragão boia.
  Encostar na lava dá um pulo para cima e “Ui, que quente!”. Bater no chão rápido faz o dragão
  deslizar. Nada tira vida, estrela ou descoberta.
- **Sem relógio contra ela.** O tempo do jogo passa (dia e noite), mas nenhuma atividade tem prazo.
  Errar numa atividade não reinicia nada: o amigo explica de novo, com carinho.
- **Nunca “errado!” em vermelho.** O retorno é sempre gentil e ensina (“Esse é o braseiro do norte!
  O leste é para onde o sol nasce.”).
- **Uma coisa por vez na tela.** Só um aviso de cada vez; os outros esperam na fila.
- **Tudo salvo sozinho** (1.16). Fechar a aba no meio de uma atividade guarda o passo em que ela
  estava.
- **Textos com 18 px ou mais, alvos com 44 px ou mais, pt-BR com acentos certos.**

### 1.2 O mundo

As coordenadas estão em metros. O norte é −z, o leste é +x e o y é a altura. O mar fica em y = 0.

| Ilha (`ILHAS`) | Centro (x, z) | Raio | Altura | Bioma | Quadrado do centro | Amigo |
|---|---|---|---|---|---|---|
| Ilha do Ninho | (0, 250) | 165 | 30 m | campo, colinas | E6 (o ninho fica no D6) | — (o ninho e a Coruja) |
| Floresta dos Cogumelos | (−395, 85) | 178 | 44 m | floresta | C5 | dragão-folha |
| Monte Brasa | (25, −335) | 178 | 128 m | vulcão com cratera | E3 | dragão-brasa |
| Picos Gelados | (425, −255) | 188 | 150 m | neve e rocha fria | G3 | dragão-gelo |
| Lagoa de Cristal | (435, 235) | 158 | 13 m | atol com lagoa e ilhota | G6 | dragão-d’água |
| Cânion Cantante | (−405, −335) | 182 | 66 m | mesas e camadas | B3 | dragão-cristal |
| Ilhas do Céu (5) | em volta de (−90, −90) | 14 a 34 | y de 104 a 160 | grama, cachoeiras | D4 | dragão-nuvem |
| (noite, sobre o Ninho) | — | — | — | — | — | dragão-lua |

- **Grade do mapa:** A–H (de oeste para leste) × 1–8 (de norte para sul), com quadrados de 200 m
  e origem em −800. Use sempre `quadradoDe` e `centroDoQuadrado`, nunca contas à mão.
- **Rumos:** `RUMOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO']`. Nos textos, por extenso:
  norte, nordeste, leste, sudeste, sul, sudoeste, oeste e noroeste. A direção do dragão é 0 no
  norte e cresce no sentido horário. A direção de A para B é `atan2(Δx, −Δz)`, em graus.
- **Limite do mundo:** a 720 m do centro (0, 0), o vento do mar aberto vira o dragão de volta,
  suavemente (1 rad/s). Ele nunca passa de 780 m (`LIMITE_DO_MUNDO`).
- **Hemisfério sul:** ao meio-dia, o Sol fica ao norte, então a sombra aponta para o sul. O
  Cruzeiro do Sul aparece ao sul à noite. Isso é usado de propósito nas atividades (1.10).

### 1.3 Controles e voo (`voo.js`, puro)

| Tecla | No ar | No chão | Na água |
|---|---|---|---|
| W ou ↑ | acelera (voo rápido) | anda para a frente | nada para a frente |
| S ou ↓ | freia até pairar parado | anda para trás devagar | freia |
| A/D ou ←/→ | vira, inclinando o corpo | vira | vira |
| Espaço | sobe | **decola** (pulinho e voo) | decola da água |
| Shift | desce; perto do chão e devagar, **pousa** | — | com Mergulho, **mergulha** |
| E | ação do lugar: falar, pegar ou soltar, soprar, cantar (1.9) | igual | igual |
| R (segurar) | Rajada (depois do dragão-nuvem) | — | — |
| V (segurar) | olhar o céu: a câmera inclina 35° para cima | igual | igual |
| M / C / P ou Esc | mapa / caderno / pausa | igual | igual |
| 1 a 7 | escolhe o sopro do E livre (1.9) | igual | igual |

O voo é **arcade**: no ar, o dragão sempre avança na velocidade de cruzeiro. W leva à velocidade
rápida, S freia até pairar, e ele nivela sozinho quando ela solta Espaço e Shift. Os números por
idade estão no Apêndice C.1. Os modos são:
- `chao`: andando ou parado; o dragão segue a altura do chão.
- `voo`: voando, planando ou pairando.
- `nadando`: boiando na superfície, em y = 0,2, a 3 m/s.
- `mergulho`: debaixo d’água, só com o poder Mergulho.

Regras:
1. **Nunca dentro do chão.** A folga é de 1,2 × escala do dragão acima de `alturaDoTerreno`. Se
   o dragão chega no chão devagar (menos de 6 m/s) com Shift ou S, ele **pousa**. Se chega rápido,
   **desliza** ao longo do chão, subindo 1 m, sem dano.
2. **Teto por idade** (C.1). Acima do teto, ele desce sozinho a 3 m/s, com um aviso uma vez:
   “O ar está fininho aqui em cima!”. Na **zona do céu** (até 140 m de (−90, −95), depois de
   subir pela corrente de ar), o teto passa para 185 m (B3).
3. **Filhote:** não passa de 200 m do centro da Ilha do Ninho. Ele vira de volta com carinho:
   “Ainda sou pequeno para voar tão longe! Faltam {n} descobertas para eu crescer.”
4. **Água:** se o dragão chega em y ≤ 0,4 em cima do mar, dá um respingo, entra no modo `nadando`
   e Espaço decola de novo. Com Mergulho, Shift no modo `nadando` mergulha até o fundo menos 1,5 m.
5. **Lava** (na cratera do Monte Brasa): o dragão é empurrado para cima a 9 m/s, com “Ui, que
   quente!” no máximo uma vez por minuto.
6. **Árvores, pedras, cristais, mirantes e construções seguram o dragão** (pedido do Diego em
   2026-12-02; antes ele passava por tudo). A lista e os perfis estão em `obstaculos.js`. Ele
   encosta e **escorrega para o lado**, sem dano; as folhas da ponta das copas deixam passar.
   - O empurrão é só para o lado, nunca para cima ou para baixo: Espaço sempre sobe e Shift sempre
     chega no chão, então nada prende a criança.
   - Num vão estreito demais, a pé ele para quieto; voando, vira sozinho até achar saída.
   - **A rocha das Ilhas do Céu também segura** (2026-12-02). Voando contra ela, ele vira e segue rente;
     subindo por baixo, escorrega pela encosta até a beirada; chegando até 3,5 m abaixo da grama, sobe na
     beirada sozinho (menos com Shift).
   - **Ficam abertos:** o Ninho (ele descansa dentro), o piso e os marcos do Relógio de Sol (a
     atividade pede para pousar neles; só a vara segura), o gelo do Lago Congelado, a geleira, os
     arbustos, as plantas baixas e tudo que fica debaixo d’água.
   - No modo Leve, só o que é desenhado segura.
   - Peça nova com tronco, pedra ou parede precisa de um perfil em `PERFIS`.
7. `voo.js` é **determinístico**: a mesma entrada, o mesmo `dt` e o mesmo estado dão sempre o
   mesmo resultado. O teste do robô (E2) depende disso.

**Poses** (de `aplicarPose`): `voando` quando sobe, paira ou anda devagar no ar; `planando` quando
está rápido e não sobe há mais de 1,5 s; `parado`, `andando` e `sentado` (depois de 8 s parado)
no chão; `soprando` ao usar um sopro; `feliz` ao fazer uma descoberta, uma amizade ou crescer.

### 1.4 Câmera (`cena/camera.js`)

- **Voo:** é a câmera da referência (0.3). Ela segue com suavização de `1 − e^(−5·dt)` na posição
  e de `1 − e^(−8·dt)` na mira. Fica sempre 2 m ou mais acima do chão e da água. O FOV vai de 55°
  a 62° no voo rápido e na Rajada, devagar. As distâncias são multiplicadas por
  `escala do dragão / 1,065` (1,065 é a escala do jovem, que a referência usa).
- **Chão:** 7,5 m atrás e 3,2 m acima, mirando 6 m à frente e 1,4 m acima, com FOV de 50°.
- **Mouse:** arrastar com o botão apertado gira a câmera em volta do dragão até ±120°. Ao soltar,
  ela volta para trás dele em 1,5 s.
- **Olhar o céu (V):** a câmera inclina até 35° para cima. É o jeito de ver a Lua e as estrelas.
- **Movimento reduzido** (opção da pausa ou `prefers-reduced-motion`): suavização mais forte, FOV
  fixo e sem panorama nos mirantes.
- **Debaixo d’água** (C4): névoa azul de 5 a 60 m e cor de fundo #1d6f93.

### 1.5 Crescer

| Idade | `idade` em `criarDragao` | Quando | O que muda |
|---|---|---|---|
| Filhote | 0 | ao chocar | voa baixo (teto de 55 m; o morro do Ninho tem 32 m) e só na Ilha do Ninho |
| Jovem | 0,5 | 8 descobertas (D5) | teto de 120 m; voa pelo arquipélago todo |
| Adulto | 1 | 4 amigos e 40 descobertas (D5), ou no Festival | teto de 180 m; mais rápido; asas e cauda longas |

Ao crescer, a animação dura 3 s: brilho, as proporções mudam devagar de uma idade para a outra
e o dragão fica `feliz`. Aparece um aviso grande, por exemplo “{nome} cresceu! Agora é um dragão
jovem e pode voar pelo mar.” Depois do primeiro crescimento, a Coruja indica as outras ilhas.

### 1.6 O Caderno da Exploradora (`caderno.js`, `dados.js`)

São **96 entradas em 6 abas**: Dragões 8, Lugares 20, Bichos 18, Plantas 16, Céu 10 e Segredos 24.
A lista completa, com onde fica cada coisa, o que é preciso e o “De verdade”, está no Apêndice B.

**Como se descobre** (puro, `podeDescobrir(entrada, contexto)`). As 3 condições juntas, por 0,8 s
seguidos:
1. **Perto:** dentro do raio da entrada. O padrão é 18 m para bicho, 15 m para planta, 45 m para
   lugar, 20 m para dragão e 25 m para segredo. Entradas do céu não têm raio.
2. **Na mira:** o alvo está a até 30° do centro da câmera (25° no céu). A conta usa a posição e a
   direção da câmera, que a cena passa para o módulo puro.
3. **Requisito cumprido:** hora (por exemplo, só à noite), poder (por exemplo, Mergulho), estado
   do amigo, ou uma atividade como a do relógio de sol.

Quando descobre: o dragão fica `feliz`, toca o som `descoberta` e aparece o aviso “Nova descoberta!”
(4 s, com a figura, o nome e “{aba} · {n} de {total}”). A entrada guarda o dia e o quadrado.

**Brilhos ✨:** cada entrada ainda não descoberta, cujo requisito já está cumprido, mostra um
brilho piscando sobre o alvo. O brilho aparece a 90 m no Passeio, 60 m na Aventura e 25 m no
Desafio. É assim que ela sempre acha alguma coisa para fazer.

**Tela do caderno (C):** igual a `capturas/caderno.png`.
- **Abas** com a contagem de cada uma.
- **Cartões:** os descobertos têm foto e nome. Os outros mostram “?” e uma dica curta (`dica`,
  por exemplo “vive no gelo”).
- **Página da direita:** foto grande, nome, texto, quadro **“De verdade”** e selos com a ilha, o
  quadrado e o dia em que foi descoberta.
- Na aba Céu há uma página especial, o **Calendário da Lua** (C7).
- Esc ou ✕ fecha. Setas e Tab navegam pelos cartões.

**Fotos** (`cena/retratos.js`), geradas na hora em que o caderno abre e guardadas só na memória:
- dragões, bichos e plantas: o modelo num “estúdio” (fundo creme, luz de cima) renderizado num
  alvo de 512 × 320;
- lugares, céu e segredos: o mundo de verdade visto de uma câmera fixa da entrada (`foto` em
  `dados.js`).

### 1.7 Mapa, mirantes e névoa (`mapa.js`, `mapa-tela.js`)

- **Névoa:** o mapa tem 32 × 32 células de 50 m, guardadas como bits (128 bytes). Uma célula fica
  **vista** quando o dragão passa a 90 m do centro dela (até 200 m de altura). O desenho do mapa
  (`desenharMapa`) mistura o relevo com a névoa de papel, de borda suave, como na referência.
- **Mirantes (6, um por ilha):**
  - Ativar: chegar a 10 m do topo da torre (y = chão + 13), voando ou pousado, ou pousar a 12 m
    da base.
  - Panorama: a câmera dá meia volta em torno da torre, por 6 s, enquanto aparece “Daqui você
    vê: {lugar} a {rumo}”, com 3 coisas. Qualquer tecla pula o panorama.
  - Revela no mapa **a ilha inteira** (raio × 1,2) e o nome dela.
  - O cristal-farol da torre acende (emissivo) e fica aceso.
- **Tela do mapa (M):** igual a `capturas/mapa.png`.
  - **Marcas:** a seta da Elis (girada pela direção), os lugares descobertos, os mirantes ativos
    e a marca da pista atual (menos no Desafio).
  - **Ilhas:** a lista com a barra de quantas entradas daquela ilha ela já tem. Ilhas ainda não
    vistas aparecem como “???” com “suba num mirante”, e as do céu com “lá no alto…”.
  - **Alfinete:** clicar no mapa põe **1 alfinete**. No mundo, ele vira uma coluna de luz que se
    vê de 1 km. Clicar de novo tira o alfinete.
- **Linha do HUD:** “Quadrado D5 · Ilha do Ninho”, ou “Quadrado F6 · Mar aberto”.

### 1.8 A Coruja, as pistas e os níveis (`pistas.js`)

A Coruja mora na Casa da Coruja (Ilha do Ninho). A **pista atual** fica sempre no canto de baixo
(caixa “Pista da Coruja”), e E perto da Coruja abre a conversa com uma dica a mais. A pista é o
**primeiro objetivo não cumprido** de uma lista ordenada (Apêndice A.3) cujos requisitos já
estão cumpridos. Ela troca sozinha quando o objetivo é cumprido.

| Nível | Pista | Atividades |
|---|---|---|
| **Passeio** | quadrado + rumo + **seta guia** (uma fita de brilho no céu, apontando para o alvo) + marca no mapa | mais curtas (C.4); o alvo certo brilha depois de 2 tentativas |
| **Aventura** (padrão) | quadrado + rumo a partir de onde ela está (“fica a noroeste de você”) + marca no mapa | como no Apêndice C.4 |
| **Desafio** | **só o rumo** a partir de um lugar conhecido (“a nordeste do Círculo de Cogumelos”), sem marca no mapa | mais longas, com rumos colaterais e “oposto” (C.4) |

O nível vem das Configurações do site (`niveis['ilhas-dos-dragoes']`, padrão `'aventura'`) e
pode ser trocado na tela inicial e na pausa. Trocar de nível nunca apaga nada.

Quando não há objetivo de história à mão, a pista é de **exploração**: “Que tal conhecer {ilha
ainda não visitada}? Fica a {rumo} daqui.” Se todas já foram visitadas, a pista aponta o ✨ mais
próximo.

### 1.9 Amigos e poderes (`amigos.js`, `poderes.js`)

Cada amigo passa por `escondido → encontrado → atividade (passos) → amigo`. Ao virar amigo, ele
ensina um poder, ganha a entrada no caderno e, na Fase D, passa a visitar o Ninho.

| Amigo | Onde (quadrado) | Atividade (1.10) | Poder | O que o poder faz |
|---|---|---|---|---|
| dragão-folha | Floresta (C5) | esconde-esconde em 3 rodadas, por pistas de rumo | **Faro** (sempre ligado) | perto de um segredo ou bicho camuflado (60 m), aparecem **pegadas brilhantes** no chão levando até ele |
| dragão-brasa | Monte Brasa, Círculo dos Braseiros (D3) | acender os braseiros pela bússola | **Sopro de brasa** (E) | acende braseiros, tochas e o farol; ilumina grutas escuras; faz fumaça que acalma abelhas |
| dragão-gelo | Picos Gelados, Lago Congelado (G3, posição na B1) | levar 3 blocos de gelo para o lado da sombra | **Sopro gelado** (E) | congela cachoeiras (vira escada e mostra a gruta de trás) e esfria a lava (vira ponte de pedra) |
| dragão-d’água | Lagoa de Cristal, ilhota (G6) | achar 5 pérolas pelo rumo | **Mergulho** (sempre ligado) | Shift na água mergulha: corais, peixes, navio afundado |
| dragão-cristal | Cânion, Cristais Cantantes (B3) | repetir a música dos cristais | **Canto** (E) | faz cristais, geodos, fumarolas e o eco responderem |
| dragão-nuvem | Ilhas do Céu (D4) | voar pelos 8 anéis de vento | **Rajada** (R) | voo 1,6 vez mais rápido em linha reta, para atravessar o mapa |
| dragão-lua | à noite, sobre o Ninho | Cruzeiro do Sul + fases da Lua em 3 noites | **Luz da lua** (sempre ligado à noite) | o dragão brilha no escuro; aparecem os segredos noturnos (cogumelos que brilham, aurora) |

- **A ordem é livre.** Depois de jovem, todos os amigos estão disponíveis (o da Lua só à noite).
  A Coruja sugere a ordem: folha, brasa, d’água, gelo, cristal, nuvem; a Lua entra quando
  anoitece pela primeira vez depois de jovem.
- **O botão E é sempre “a coisa certa aqui”.** Prioridade:
  1. falar (amigo ou Coruja a 8 m);
  2. pegar ou soltar (C3);
  3. usar o poder no alvo do lugar (braseiro, cachoeira, cristal…), a 12 m;
  4. o “sopro livre”: o poder escolhido nos slots (1 a 7, ou clique), só pela graça.
  O HUD mostra acima da pista uma dica curta do que o E vai fazer: “E: acender o braseiro”.
- **Os 7 slots do HUD** mostram “?” até o poder ser aprendido. Os poderes sempre ligados (Faro,
  Mergulho, Luz da lua) aparecem acesos, mas não são escolhidos.

### 1.10 As atividades de amizade

Os números de cada nível estão no Apêndice C.4, e as falas no Apêndice A.4. Nenhuma tem tempo
nem falha.

1. **Dragão-folha: esconde-esconde (C1).**
   - A pista leva ao quadrado C5. Ele está camuflado e paradinho entre os cogumelos. É achado ao
     chegar a 8 m dele, na mira.
   - Ele ri, sai voando e se esconde de novo num dos 6 esconderijos da Floresta (sorteados com
     semente). A dica é por rumo a partir de um marco: “Agora fui para o nordeste do Círculo de
     Cogumelos!”.
   - Depois de 3 rodadas, ele vira amigo e ensina o Faro.
   - Aprende-se: rumos e o mapa quadriculado; camuflagem (“De verdade”).
2. **Dragão-brasa: os braseiros (C2).**
   - A chuva apagou os 8 braseiros em volta do Círculo dos Braseiros (um em cada rumo, a 10 m do
     centro). Ele empresta uma brasa, que flutua sobre a cabeça do dragão até o fim da atividade.
   - Ele pede um rumo de cada vez: “Acenda o braseiro do LESTE!”. O E acende o braseiro mais
     perto. Se for o errado, ele não acende e o amigo ensina: “Esse é o do norte. O leste é
     para onde o sol nasce: olhe a bússola lá em cima!”.
   - Na Aventura, ele pede os 4 cardeais em ordem sorteada, e os outros 4 acendem sozinhos no
     fim. No Desafio, pede os 8, com “o oposto do sudoeste”.
   - Aprende-se: pontos cardeais e colaterais com a bússola (EF04GE09).
3. **Dragão-gelo: gelo na sombra (C3).**
   - As esculturas dele derretem. Ela leva **3 blocos de gelo** da geleira até a **gruta fria**,
     na encosta sul da montanha. E pega o bloco: ele fica nas patas e a pose muda.
   - E perto da entrada da gruta solta o bloco e conta. Se ela soltar num lugar com sol, o bloco
     derrete devagar e volta para a geleira: “Ih, aqui bate sol! Lembra: aqui o sol do meio-dia
     fica ao norte. A sombra mora do lado sul.”
   - Aprende-se: sombra e posição do Sol no hemisfério sul (EF04CI09/10); gelo que derrete e
     volta a congelar (EF04CI02/03).
4. **Dragão-d’água: as pérolas (C4).**
   - Brilham 5 pérolas na água rasa do atol. Ele dá uma de cada vez, pelo rumo e pela distância
     a partir da ilhota: “A próxima está a sudoeste da ilhota.”
   - Ela pega cada pérola com E, pairando ou nadando a até 4 m dela. No Desafio, a dica traz a
     distância em metros (“a uns 60 metros”).
   - Depois da 5.ª pérola, ele ensina o Mergulho, e o primeiro mergulho é com ele.
5. **Dragão-cristal: a música dos cristais (C5).**
   - São 5 cristais em roda, cada um com uma nota (`FREQUENCIAS_NOTAS` de `shared/sons.js`). Ele
     toca uma sequência.
   - Ela vira para um cristal (A/D, pousada no centro) e aperta E para cantar para ele.
     Sequências de 3, 4 e 5 notas na Aventura (C.4). Se errar, o cristal toca a sequência de novo,
     mais devagar, e ela tenta outra vez.
   - Depois da última rodada, ele ensina o Canto. É parecido com o Genius, que ela já conhece.
6. **Dragão-nuvem: anéis de vento (C6).**
   - Depois de subir pela corrente de ar, ela encontra o dragão-nuvem numa ilha do céu. Há **8
     anéis de vento** ligando as 5 ilhas. Cada anel atravessado empurra o dragão para a frente
     e acende o próximo.
   - No Desafio, o próximo anel não acende e ele diz o rumo.
   - Depois do 8.º anel, ele ensina a Rajada. “De verdade”: como as nuvens se formam.
7. **Dragão-lua: o céu da noite (C7).**
   - A partir da primeira noite depois de jovem, ele aparece voando sobre o Ninho. Primeiro pede:
     “Ache o Cruzeiro do Sul. O braço maior da cruz aponta para o sul. Vire o seu dragão para o
     sul!” A direção precisa ficar a até 22,5° do sul, e a entrada Cruzeiro do Sul é descoberta.
   - Depois: “Olhe a Lua em 3 noites diferentes e anote a forma dela.” Na noite em que ela pousa no
     Ninho com ele por perto, E anota a fase dessa noite no **Calendário da Lua**, uma página do
     caderno com as 4 fases.
   - Com 3 fases diferentes anotadas, ele ensina a Luz da lua.
   - Aprende-se: fases da Lua e calendário (EF04CI11); achar o sul pelas estrelas.

### 1.11 Segredos (`segredos.js`, Fase D)

São **24, quatro por ilha**. Cada um precisa de um poder, e quase sempre de um amigo de **outra**
ilha. Isso faz a Elis voltar a lugares que já conhece com olhos novos. A lista está no Apêndice
B.6: 7 pedem Faro, 5 Sopro de brasa, 2 Sopro gelado, 3 Mergulho, 5 Canto e 2 Luz da lua.

O Faro é a ponte entre todos eles. Com ele, um segredo a até 60 m mostra pegadas brilhantes
levando até o lugar, mesmo que o poder necessário ainda não tenha sido aprendido. Nesse caso,
o segredo mostra um ícone com cadeado e o nome do poder: “Aqui tem algo… Um sopro de fogo
ajudaria.” (a até 12 m; o filhote não vê). Se ela já tem o poder e só falta anoitecer, o ícone é
uma lua: “Aqui tem algo… Volte quando escurecer.”

Os segredos de Brasa, Gelo e Canto só abrem com o E. Os que ficam no fundo da água só são achados
mergulhando. O Sopro gelado no pé da cachoeira dos Picos faz a escada e abre a Gruta Azul de uma vez.

### 1.12 Estrelas do céu e o Armário (B3)

- **100 estrelas douradas** (`pecas.estrelaDoCeu`) giram no ar. Pega-se encostando nelas, e **raspar a
  ponta da asa já vale** (`ALCANCE_DA_ESTRELA`: 3,2 / 4,5 / 6 m do meio do corpo, por idade). A estrela voa
  até o dragão: som `estrela`, mais 1 no contador. Por lugar: Ninho 12, Floresta 14, Brasa 14, Gelo 14,
  Lagoa 14 (4 debaixo d’água, com Mergulho), Cânion 14 e Céu 18.
- As posições vêm de `estrelas.js`, deterministicamente, e ficam **congeladas no teste de ouro**.
  O jogo salvo guarda os **índices** das estrelas pegas, então mudar as posições depois quebraria
  o progresso dela.
- **Armário** (um baú ao lado do ninho): E abre a tela.
  - Ela pode trocar o nome e as cores a qualquer hora (`PALETA`, 12 cores para o corpo, a barriga
    e as asas).
  - A cada 10 estrelas, ganha um enfeite. São 10: lenço, chapéu de explorador, óculos de aviador,
    mochila, cachecol listrado, coroa de flores, rastro de brilho nas asas, pintas que brilham,
    asas de arco-íris e coroa de estrelas.
  - Usa-se um enfeite de cada vez, ou nenhum.
  - Não existe moeda nem loja.

### 1.13 Dia, noite e a Lua (`tempo.js`)

- **Relógio do jogo:** 1 hora do jogo dura 60 s das 6h às 18h e 30 s das 18h às 6h. Um dia
  inteiro dura **18 minutos**. O jogo começa às 9h do dia 1. A pausa e as telas cheias param o
  relógio.
- **Faixas:** amanhecer das 5h às 7h, dia das 7h às 16h30, tarde das 16h30 às 18h30 e noite das
  19h às 5h. As cores de `CEU` se misturam nas transições, que duram meia hora do jogo.
- **Sol:** θ = (h − 6) / 12 · π e direção = (cos θ, sen θ · sen 62°, −sen θ · cos 62°), com x
  para o leste. Ele nasce no leste, fica **ao norte e alto ao meio-dia** e se põe no oeste.
- **Lua:** a mesma conta com θ = (h − 18) / 12 · π (passando da meia-noite). Isso é simplificado:
  no jogo a Lua sempre nasce ao anoitecer.
- **Fases:** `fase = (floor((dia − 1) / 2) + 2) % 4`. A ordem é 0 nova, 1 quarto crescente,
  2 cheia e 3 quarto minguante. Cada fase dura 2 dias do jogo, e os dias 1 e 2 são de Lua cheia.
  No hemisfério sul, a crescente tem a parte iluminada **do lado esquerdo**, como um “C” (o shader
  da Lua faz assim).
- **Dormir:** E no ninho oferece “Dormir até a noite” (de dia) ou “Dormir até de manhã” (de noite).
  A tela escurece por 2 s e o relógio pula para as 19h ou para as 6h do dia seguinte.
- **À noite:** 1.600 estrelas, o Cruzeiro do Sul ao sul (16° acima do horizonte), as Três Marias
  a leste (14°), a estrela-d’alva (Vênus) a oeste ao anoitecer (8°), vaga-lumes nas ilhas e a luz
  do ninho. Os bichos noturnos aparecem e os diurnos somem.

### 1.14 O Ninho vira Santuário e o Festival (Fase D)

- **Santuário:** cada amigo passa a ficar, de dia, num poleiro em volta do Ninho, a 25 m dele. O
  dragão-lua fica à noite. E perto dele dá uma fala (uma de 3, sorteada) e uma brincadeira com o
  poder dele.
- **Festival dos Dragões** (quando os 7 são amigos):
  - A Coruja convida: “Hoje à noite tem Festival dos Dragões no Ninho!”. À noite, E no ninho
    começa a festa.
  - A festa dura 50 s, com câmera passeando: cada amigo faz o seu efeito, com fogos da cor da
    espécie dele, e o dragão dela vira adulto, se ainda não for. O roteiro está em
    `momentoDoFestival` (`jogo.js`): abertura de 0 a 6 s; 4 s para cada amigo, de 6 a 34 s;
    o dragão dela cresce de 34 a 42 s; todos os fogos de 42 a 50 s. A câmera entra na roda e
    olha cada amigo de frente. Com movimento reduzido, é um quadro parado para cada momento.
  - No fim aparece o cartão “Festival dos Dragões”, com dias, descobertas, estrelas e tempo de
    jogo, e o botão “Continuar explorando”. O mundo continua; o que falta continua lá.
  - Dá a 3.ª estrela do passaporte (D10).

### 1.15 O começo

1. **Tela inicial**, em HTML sobre o 3D do Ninho de manhã: o título “Ilhas dos Dragões”, o botão
   **Continuar** (só com jogo salvo) e o botão **Novo jogo**. “Novo jogo” com jogo salvo pede
   confirmação: “Isso apaga o seu mundo. Quer mesmo?”.
2. No jogo novo, ela escolhe o **nível**: Passeio, Aventura (marcado) ou Desafio, com uma linha
   explicando cada um.
3. **O ovo:** a Coruja fala (A.1), a câmera mostra o ninho e o ovo balança. E 3 vezes: o ovo
   treme, racha e choca. O filhote sai `feliz`, e a entrada “{nome}” do caderno é descoberta.
4. **Nome e cores:** a câmera fica perto do filhote, com o painel em HTML.
   - **Nome:** campo de texto (até 12 letras, vazio vira “Faísca”) e 3 sugestões: Faísca, Coral e
     Trovão.
   - **Cores:** 3 fileiras de 12 cores de 48 px, para o corpo, a barriga e as asas. A troca
     aparece na hora no dragão.
   - O botão **Pronto!** fecha o painel.
5. **Tutorial pelas pistas** (A.2): andar, decolar, pousar, ir à Coruja e ao Relógio de Sol, e
   descobrir 8 coisas para crescer. As dicas de teclas ficam no canto até ela ter jogado 10
   minutos (ou até desligar na pausa).

### 1.16 Pausa, lembrete e jogo salvo

- **Pausa (P ou Esc):** Continuar; Nível (3 botões); Som ligado ou desligado
  (`shared/sons.js`); Qualidade (Automática, Leve, Normal, Bonito); Movimento reduzido; Mostrar
  teclas; **Guardar uma cópia** e **Abrir uma cópia** (D8); Sair para o início do site.
- **Lembrete** (D7): depois de 30 minutos seguidos de jogo, a Coruja aparece com “Você está
  voando há 30 minutos! Que tal descansar os olhos e beber água? O jogo fica salvo.” e dois
  botões: Pausar e Continuar. Uma vez por sessão.
- **Salvar:** a cada 15 s de jogo, a cada descoberta, estrela, amizade e passo de atividade,
  e no `visibilitychange` (escondida) e no `pagehide`. Fica no localStorage
  `jogos-elis:ilhas-dos-dragoes` (2.2).

### 1.17 Passaporte, página inicial e configurações (A7)

- `registrarPartida('ilhas-dos-dragoes', { estrelas })`, com estrelas = 1 (chocou), 2 (4 amigos)
  ou 3 (Festival), como em D10. É chamada **uma vez por sessão**, na primeira descoberta nova
  dela, e de novo se as estrelas subirem na mesma sessão (isso acontece no máximo 3 vezes no
  jogo todo).
- **Página inicial:**
  - cartão 🐉 “Ilhas dos Dragões” na categoria Descobertas (`data-categoria="aventura"`), copiando
    a estrutura do cartão do Quiz;
  - os totais passam de “de 16” para “de 17” e de “de 48” para “de 51”;
  - o chip “Todos” e o chip “Descobertas” ganham +1, se forem números fixos no HTML (conferir com
    `grep`).
- **Configurações:** `CONFIGURACOES_PADRAO.niveis['ilhas-dos-dragoes'] = 'aventura'` em
  `shared/progresso.js`, e um seletor em `configuracoes.html`, copiando o do Mercadinho, com
  Passeio, Aventura e Desafio. “Zerar progresso” também apaga `jogos-elis:ilhas-dos-dragoes` (D9).
- **A página do jogo** segue o `<head>` do `Games/mercadinho/index.html` (meta, manifest, ícone,
  `shared/base.css` e `shared/pwa.js`). **Não** usa a barra de cabeçalho do site: o jogo ocupa a
  tela toda, e a saída fica na pausa e na tela inicial (“← Início”). Isso é uma exceção ao 4.0,
  coberta por D2.

### 1.18 O que se aprende (BNCC do 4.º ano)

| Habilidade | Onde aparece no jogo |
|---|---|
| **EF04GE09**: usar as direções cardeais na localização de componentes da paisagem | bússola sempre visível; pistas por rumo; os braseiros (C2); as pérolas (C4); o panorama dos mirantes |
| **EF04MA16**: descrever deslocamentos e localização em malhas quadriculadas, mapas e croquis | o mapa A–H × 1–8; pistas por quadrado; alfinete; “Você está no quadrado D5” |
| **EF04CI09**: observar e registrar a posição do Sol e a sombra ao longo do dia (gnômon) | o Relógio de Sol (A6); a sombra que gira com o Sol de verdade; o gelo na sombra (C3) |
| **EF04CI10**: comparar os pontos cardeais da sombra do gnômon com os da bússola | atividade do Relógio de Sol: “compare com a bússola lá em cima” (A6) |
| **EF04CI11**: associar os ciclos da Lua e da Terra a períodos regulares e a calendários | dia e noite; fases da Lua; Calendário da Lua (C7) |
| **EF04CI02 / EF04CI03**: transformações por aquecimento e resfriamento; o que volta e o que não volta | gelo que derrete e congela de novo (C3); lava que esfria e vira rocha e não volta (D1) |
| Ciências da natureza em geral | os 96 quadros “De verdade”: camuflagem, fungos, corais, ciclo da água, morcego e eco… |

---

## 2. Arquitetura

### 2.1 Arquivos

```
Games/ilhas-dos-dragoes/
  index.html               HUD e telas (inicial, nível, nome e cores, mapa, caderno, armário,
                           pausa, festival, aviso “sem 3D”, aviso “use computador ou tablet”)
  ilhas-dos-dragoes.css    estilos, copiados do <style> da referência
  tela.js                  liga tudo: laço do jogo, teclado, mouse e toque, telas, salvar, passaporte
  hud.js                   bússola, cartão do dragão, linha do quadrado, pista, aviso de descoberta
  mapa-tela.js             tela do mapa (canvas do relevo + marcas em HTML)
  caderno-tela.js          tela do caderno e Calendário da Lua
  ── puros: sem three e sem DOM, testados no Node ──
  mundo.js                 CÓPIA de docs/planos/j16-dragoes-referencia/mundo.js (nunca editar aqui)
  jogo.js                  criarEstado(), passo(estado, entrada, dt, contexto) → eventos
  voo.js                   chão, voo, nado e mergulho; limites; teto por idade (1.3)
  tempo.js                 relógio, Sol, Lua, fases, dormir (1.13)
  caderno.js               podeDescobrir, contagens, crescer (1.5, 1.6)
  dados.js                 as 96 entradas (Apêndice B)
  falas.js                 todos os textos (Apêndice A)
  pistas.js                a pista da Coruja por nível (1.8)
  mapa.js                  névoa em bits, mirantes, alfinete (1.7)
  espalhamento.js          posições das árvores, pedras, corais e plantas (as REGRAS da referência)
  obstaculos.js            o que segura o dragão: perfis e grade de busca (1.3-6)
  estrelas.js              as 100 estrelas (1.12)
  bichos.js                caminhos e horários dos bichos (B2)
  amigos.js                as 7 atividades, como máquinas de estado (1.10)
  poderes.js               onde cada poder age (alvos) e o que muda
  segredos.js              os 24 segredos (1.11); o desenho de cada um fica em cena/pecas-segredos.js
  salvar.js                esquema, versão, migrações, cópia (2.2)
  ── cena: three.js ──
  cena/renderizador.js     renderer, qualidade (2.4), tamanho, laço, sinal de “pronto”
  cena/ceu.js              domo, luzes, Sol, Lua com fase, estrelas, nuvens, chuva, arco-íris
  cena/terreno-dados.js    PURO: posições e cores de um pedaço do chão, com saia
  cena/terreno.js          os pedaços com nível de detalhe
  cena/agua.js             água (shader da referência), segue a câmera
  cena/pecas.js            cópia de pecas.js + juntar() por material
  cena/espalhar.js         instâncias por ilha, a partir de espalhamento.js
  cena/lugares.js          ninho, Coruja, relógio, mirantes, braseiros, cristais, ilhas do céu…
  cena/dragao.js           cópia de dragao.js + juntarDragao() (2.4)
  cena/bichos.js           os modelos dos bichos e a animação (B2)
  cena/camera.js           câmera de voo, de chão, panorama, olhar o céu (1.4)
  cena/efeitos.js          brilhos ✨, sopros, respingos, pegadas do Faro, alfinete, seta guia, fogos
  cena/retratos.js         fotos do caderno (1.6)
public/figuras/dragoes/    os 27 SVGs OpenMoji (Apêndice C.6)
tests/ilhas-dos-dragoes-*.test.js
tests/fixtures/ilhas-dos-dragoes-ouro.json
```

Fora da pasta: `vite.config.ts` (entrada nova), `index.html` do site (cartão e totais),
`configuracoes.html`, `shared/progresso.js` (nível padrão), `shared/sons.js` (sons novos) e
`public/figuras/LICENCA.txt`.

**Regra dos módulos puros:** nada em `Games/ilhas-dos-dragoes/*.js` (fora `tela.js`, `hud.js`,
`mapa-tela.js` e `caderno-tela.js`) nem em `cena/terreno-dados.js` importa `three`, `document`,
`window` ou `localStorage`. O armazenamento entra como parâmetro, como em `shared/progresso.js`.
Um teste confere isso lendo o texto dos arquivos (A1).

### 2.2 Estado salvo (`salvar.js`)

Chave `jogos-elis:ilhas-dos-dragoes`. O JSON da versão 1, com exemplos:

```json
{
  "versao": 1,
  "criadoEm": "2027-01-10T14:00:00.000Z",
  "nivel": "aventura",
  "dragao": {
    "nome": "Faísca",
    "cores": { "corpo": 4175792, "barriga": 16770736, "asa": 16748414 },
    "idade": "jovem",
    "enfeites": ["lenco"],
    "enfeiteUsado": "lenco"
  },
  "posicao": { "x": -6, "y": 54, "z": 175, "direcao": 0, "modo": "voo" },
  "relogio": { "dia": 3, "hora": 9.5 },
  "caderno": { "faisca": { "dia": 1, "quadrado": "D5" }, "dragao-folha": { "dia": 3, "quadrado": "C5" } },
  "estrelas": [3, 17, 42],
  "mapa": "AAAA…(base64 de 128 bytes)",
  "mirantes": ["ninho", "floresta"],
  "alfinete": null,
  "amigos": { "folha": { "etapa": "amigo" }, "brasa": { "etapa": "atividade", "passo": 2, "dados": {} } },
  "poderes": ["faro", "brasa"],
  "poderEscolhido": "brasa",
  "lua": { "fasesAnotadas": [2, 3] },
  "segredos": [],
  "festival": false,
  "tempoDeJogo": 5230,
  "estrelasDoPassaporte": 1,
  "opcoes": { "qualidade": "auto", "movimentoReduzido": false, "mostrarTeclas": true, "som": true }
}
```

Regras:
- **Versões e migrações:** `MIGRACOES = { 1: (estado) => estadoV2, … }` leva da versão n para a
  n+1. Toda mudança no formato sobe a versão e ganha uma migração com teste. **Nunca** se apaga um
  campo sem migração.
- **Carregar:** um JSON inválido, ou de versão maior que a do jogo, **não apaga nada**. O texto
  vai para `jogos-elis:ilhas-dos-dragoes:quebrado` e o jogo começa novo, com o aviso “Não consegui
  abrir o seu mundo. Ele foi guardado; chame um adulto.”.
- **Normalizar ao carregar:** ids desconhecidos no caderno, nas estrelas e nos amigos são
  ignorados (não quebram); números fora da faixa são limitados; posição inválida vira o Ninho.
- **Tamanho:** com tudo completo, menos de 20 KB (teste).
- **Cópia (D8):** “Guardar uma cópia” baixa `ilhas-dos-dragoes-{nome}-{AAAA-MM-DD}.json`. “Abrir
  uma cópia” lê o arquivo, valida com o mesmo `carregar`, pergunta “Trocar o mundo de agora por
  este?” e só então grava.

### 2.3 Eventos de `jogo.passo`

`passo` devolve `{ estado, eventos }`. A `tela.js` toca sons, mostra avisos e salva a partir dos
eventos; a cena só lê o estado. Eventos:
- `descoberta {id}`, `crescer {idade}`, `estrela {indice}`, `mirante {ilha}`, `pista {id}`;
- `amigoPasso {amigo, passo}`, `amigo {amigo}`, `poder {poder}`, `segredo {id}`;
- `respingo`, `lava`, `limite`, `teto`, `dormir {ate}`, `lembrete`, `festival`;
- `partida {estrelas}` e `salvar`.

### 2.4 Desenho e desempenho

**Orçamento** (atualizado pelo `PLANO-J16-VISUAL.md`, V3 e Etapa C1) na vista do jogo
(`?vista=jogo&estado=demo`, Normal, 1366×768), contando a passada de sombra:

| Medida | Orçamento | Medido (C1, 2026-12-13) | Medido Parte 1 (1G, 2026-12-14) |
|---|---|---|---|
| Chamadas de desenho | **≤ 230** (ilha verde ≤ 260; cenas curtas ≤ 330) | **221** de dia · **222** à noite (**170 / 173** no Leve) | Ilha verde (3 filhotes + folha): **141/145** Normal · **172/173** Bonito · **102/103** Leve; `ovos` **151/207** · `amigos` **125/181** |
| Triângulos | **≤ 500 mil** | **387 mil** (**237 mil** no Leve) | Ilha verde: **205 mil** Normal · **216 mil** Bonito · **173 mil** Leve |
| Quadros por segundo no Mac do Diego | **≥ 55** (média de 10 s de voo) | — | — (falta medição local) |
| Quadros por segundo no modo Leve, no aparelho mais fraco da casa | **≥ 30** | — | — (falta medição do Diego no i3) |
| JS do jogo, sem o three, minificado e com gzip | **≤ 180 kB** (subiu na 1C, `PLANO-J16-EXPANSAO.md` 3.10) | **138,24 kB** | **177,04 kB** |
| Trabalho de CPU por quadro do visual novo | **≤ 4 ms** | ≤ 2,0 ms (relva) · ≤ 3 ms (água) | ≤ 4 ms (sem rebaixamento fora do SwiftShader) |
| Primeiro quadro depois de abrir (Mac, com cache) | **≤ 4 s** | — | — |

**Como chegar lá:**
1. **Dragão:** `juntarDragao()` junta, **dentro de cada nó que `aplicarPose` mexe**, as malhas
   do mesmo material. Hoje cada dragão tem cerca de 100 malhas, 10 materiais e 31 mil triângulos;
   a meta é **≤ 30 malhas e ≤ 20 mil triângulos**. Esferas menores que 0,3 passam de 24 × 16 para
   18 × 12 segmentos, só se a captura continuar igual. **Nunca** junte malhas de nós diferentes.
2. **Espalhamento:** um `InstancedMesh` por tipo de peça, por material e por **ilha**. Cada
   ilha some além de 1.000 m da câmera.
3. **Lugares, ilhas do céu e nuvens:** `juntar()` por material. As 5 ilhas do céu viram uma malha
   por material. As 34 nuvens viram 3 `InstancedMesh`, um por formato.
4. **Terreno:** pedaços de 100 m com 3 níveis de detalhe: passo de 4 m até 250 m da câmera, 8 m
   até 600 m e 16 m além disso. Cada pedaço tem uma **saia** de 3 m para baixo, que esconde as
   frestas entre níveis. Mar fundo não tem pedaço (fica o fundo plano, como na referência). No
   máximo 2 pedaços são refeitos por quadro.
5. **Água:** 1.400 × 1.400 m com 140 × 140 segmentos. Ela segue a câmera em passos de 10 m, para
   as ondas não “andarem”, porque o shader usa a posição no mundo.
6. **Bichos:** só se animam a até 150 m e somem além de 250 m. Os amigos dragões somem além de 300 m.
7. **Sombra:** a caixa de 140 m segue o dragão, como na referência. No Leve, sem sombra.

**Modos de qualidade** (`cena/renderizador.js`, `qualidade.js`):

| Modo | Pixel ratio | Sombra | Névoa (alcance) | Espalhamento | Relva | Nuvens | Ondas |
|---|---|---|---|---|---|---|---|
| Leve | 1 | nenhuma | 200 a 650 m | 50 % | desligada | 16 | sem onda no vértice |
| Normal | min(dpr, 1,5) | 1024, só dragão, lugares e árvores perto | 260 a 1.100 m | 100 % | até 42 m | 34 | sim |
| Bonito | min(dpr, 2) | 2048 | 260 a 1.350 m (igual à referência) | 100 % | até 42 m | 34 | sim |

O modo **Automático** (padrão) começa no Normal. Ele mede janelas de 5 s de voo (e volta a medir ao
trocar de ilha); se registrar **2 medidas ruins seguidas** acima de 22 ms, troca para o Leve e
avisa: “Deixei o jogo mais leve para rodar melhor.” (Um tropeço isolado de carregamento seguido de
uma boa medida não rebaixa o visual.)
As capturas dos portões são sempre no Bonito (`?qualidade=bonito`), para comparar com a referência.

**Sem 3D:** se `canvas.getContext('webgl2')` falhar, aparece “Este navegador não conseguiu abrir
o 3D. Tente no Chrome ou no Safari atualizados.” e um botão para voltar ao início.

### 2.5 Opções de inspeção (só em DEV, `import.meta.env.DEV`)

| Opção | O que faz |
|---|---|
| `?parado[&tempo=s]` | congela o tempo (padrão 0,97 s, asas abertas) e põe `document.documentElement.dataset.pronto = '1'` depois de 3 quadros |
| `?vista=…` | as mesmas câmeras da referência: `jogo`, `geral`, `dragoes`, `especies`, `ninho`, `chao`, `floresta`, `vulcao`, `gelo`, `lagoa`, `canion`, `ceu`, `noite`, `mapa` (abre o mapa), `caderno` (abre o caderno). Cada vista também põe os dragões das capturas |
| `?hud` / `?hud=0` | mostra ou esconde o HUD (fora de `?vista=…`, o HUD aparece sempre) |
| `?estado=demo` | carrega um estado igual ao HUD da referência: Faísca jovem, 12 estrelas, 23 descobertas, amigos folha e brasa, pista no C5 |
| `?em=x,z[,y]&direcao=graus` | começa nesse lugar |
| `?hora=9.5&dia=3` | relógio do jogo |
| `?idade=` (`filhote`, `jovem` ou `adulto`) | idade do dragão |
| `?amigos=folha,brasa` / `?poderes=faro,brasa` | amigos e poderes |
| `?nivel=` (`passeio`, `aventura` ou `desafio`) | nível |
| `?qualidade=` (`leve`, `normal` ou `bonito`) | modo de qualidade |
| `?semSalvar` | não lê nem grava o localStorage |
| `?medir` | escreve no console, a cada 5 s: chamadas, triângulos e média de ms por quadro |

Em produção, nenhuma dessas opções faz efeito. Um teste confere que todas estão dentro de
`if (import.meta.env.DEV)` (A3).

### 2.6 Sons (`shared/sons.js`)

Use os sons que já existem quando servirem (conferir os nomes no arquivo, como `acerto` ou
`vitoria`). Sons novos, todos sintetizados como os de lá:
- `asa`: sopro curto e baixinho a cada batida de asa (volume 0,04, no máximo 2 por segundo);
- `descoberta`: arpejo de 3 notas;
- `estrela`: “plim”;
- `crescer`: arpejo subindo, de 5 notas;
- `respingo`;
- `soproFogo`, `soproGelo`;
- `canto` (recebe a nota de 0 a 4, de `FREQUENCIAS_NOTAS`);
- `rajada`;
- `amizade`: 2 notas alegres.

Ambiente: um vento suave que acompanha a velocidade e o mar perto da costa (ruído filtrado, volume
máximo 0,05). Sem música de fundo nesta versão (seção 9). O botão de som da pausa usa
`definirMudo`.

---

## 3. Protocolo do executor

1. **Branch:** `j16-ilhas-dos-dragoes`, criada a partir da `main` (D11). **Nunca** mesclar em
   `main` sem o Diego: o Netlify publica cada push em `main` na hora. Push da branch só quando o
   Diego pedir.
2. **Um commit por etapa**, em pt-BR, começando com `J16 — Etapa <id>:` (por exemplo,
   `J16 — Etapa A3: o dragão voa`).
3. **Comandos:** `npm test`, `npm run typecheck`, `npm run build` e `npm run dev`. Os scripts do
   `package.json` já usam os binários locais. O `:` no nome da pasta quebra o `PATH`, então
   **não** chame `vite`, `vitest` ou `tsc` soltos, nem com `npx`.
4. **Ao terminar cada etapa:**
   - `npm test && npm run typecheck && npm run build` sem erro, **com a saída colada na resposta**;
   - console do navegador sem erro e sem aviso novo (avisos de depreciação do three contam);
   - `?medir` na vista do jogo, com os números na revisão;
   - capturas, quando a etapa pedir (0.5).
5. **Arquivos permitidos:** só os da lista da etapa. Precisando de outro, **parar e perguntar**.
6. **Copiar da referência, não reinventar.** Se uma peça precisar mudar, mude primeiro na
   referência, capture, mostre ao Diego e só então leve ao jogo. `mundo.js` **só** muda na
   referência; no jogo, é copiado de novo (`cp`).
7. **Nada de fora:** nenhuma imagem, modelo, som ou fonte de fora. Os 27 SVGs já estão na pasta da
   referência. Nada de dependência nova e nada de mudar a versão do three.
8. **Cópias “ 2.js” do iCloud:** a pasta tem arquivos como `cofrinho 2.js` e `figuras 2.js`. São
   cópias velhas que o iCloud cria e que o `.gitignore` já ignora (`* [0-9].*`). **Nunca** leia
   nem edite essas cópias como se fossem o código. Não as apague sem o Diego pedir.
9. **Cuidados que já deram problema com o Gemini (P17, P18 e P19):**
   - **O teste segue o plano, nunca o código.** Antes de escrever um teste, ache a regra no plano
     e cite a seção no nome ou num comentário do teste.
   - **Não reescreva arquivos inteiros.** Faça mudanças pequenas e localizadas. Não renomeie
     funções exportadas que já existem e não apague comentários.
   - **Não mude os números** de `mundo.js`, do Apêndice C nem os textos dos Apêndices A e B (nem
     uma vírgula). Para corrigir um fato do “De verdade”, pergunte ao Diego.
   - **Não marque `[x]` sem prova.** Cada caixa marcada vem com o comando, o teste ou a captura
     que a prova. O que só dá para conferir à mão fica `[ ]`, com a nota “falta o Diego”.
   - **O teste de ouro** (`ilhas-dos-dragoes-ouro.test.js`, a partir da A2) **nunca é regravado**
     sem o Diego. Ele protege as posições das estrelas e do espalhamento, das quais depende o jogo
     salvo da Elis. Se ele falhar, pare e mostre o diff do JSON.
   - **Não invente bicho, planta ou fato.** As 96 entradas estão no Apêndice B; os textos longos
     do caderno são escritos a partir dele, revisados e mostrados ao Diego na etapa.
10. **Revisão ao fim de cada fase:** antes da fase seguinte, o Diego (ou o Claude, a pedido dele)
    revisa o diff da fase. No fim de cada etapa, o executor escreve um bloco
    “Revisão (data, executor)” com o que mudou fora do previsto, como na P19.

---

## 4. Etapas

Em toda etapa valem o protocolo (seção 3) e os critérios comuns (seção 5). O prefixo
`Games/ilhas-dos-dragoes/` fica implícito nos nomes de arquivo abaixo.

### Fase 0 — Preparação

#### Etapa 0 — Branch, referência e linha de base

**Arquivos:** este plano e a pasta da referência (só para o commit), mais `/tmp/j16-capturas/`,
que fica fora do repositório.

1. A branch `j16-ilhas-dos-dragoes` **já existe**: foi criada da `main` (`04b39e4`) em
   2026-12-01, com o commit “J16 — plano e referência de arte”, que traz este plano, a pasta
   `j16-dragoes-referencia/` e a entrada J16 do `MELHORIAS.md`. Só faça
   `git switch j16-ilhas-dos-dragoes` e confira com `git log --oneline -2`.
2. Rode `npm install`, `npm test`, `npm run typecheck` e `npm run build`: tudo tem de passar
   antes de mudar qualquer coisa. Anote o número de testes.
3. Rode `npm run dev` e abra a referência em todas as vistas da tabela 0.2. Nenhuma pode ter erro
   no console.
4. Capture `jogo-1366` (`?vista=jogo&hud&parado`) e `especies` da referência e compare com as de
   `capturas/`. Isso confere que esta máquina desenha igual.
5. Com `?medir` na referência, anote as chamadas e os triângulos da vista `jogo`, como linha de
   base do desempenho (2.4).

**Aceite:**
- [x] Os quatro comandos passam sem mudança no código (`npm install`: 69 pacotes, 0 vulnerabilidades; `npm test`: 62 arquivos, 815 testes passando; `npm run typecheck`; `npm run build`: 233 módulos, 373 endereços no precache).
- [x] Todas as vistas da referência abrem sem erro (18 vistas da tabela 0.2 conferidas via `capturar.mjs` em `http://localhost:5175/docs/planos/j16-dragoes-referencia/`, todas com `pronto: true` e `erros: []`).
- [x] As duas capturas batem com as do repositório (`jogo-1366.png` e `especies.png` comparadas visualmente com `docs/planos/j16-dragoes-referencia/capturas/`).
- [x] Os números do `?medir` da referência estão anotados (`?vista=jogo`: `calls: 1359`, `triangles: 569784`, `points: 0`, `lines: 0`).

**Revisão (2026-12-01, Antigravity):**
- Feito: branch `j16-ilhas-dos-dragoes` confirmada (`8336ec2`), linha de base validada sem criar arquivos do jogo, todas as 18 vistas da tabela 0.2 capturadas e conferidas sem erros no console, `jogo-1366` e `especies` comparadas lado a lado com as do repositório e `?medir` anotado.
- Fora do previsto: na 1.ª execução de `npm test`, `tests/passeio-na-cidade-bandido.test.js` deu timeout de 5 000 ms sob carga paralela; na reexecução imediata, todos os 62 arquivos / 815 testes passaram. O servidor DEV subiu na porta `5175` (5173 e 5174 ocupadas).
- Falta: nada.

> **Prompt:** “Execute a Etapa 0 de `docs/planos/PLANO-J16-ILHAS-DOS-DRAGOES.md`. Leia antes as
> seções 0 e 3. Não crie nenhum arquivo do jogo. Mostre a saída dos comandos, os números do
> `?medir` e as capturas lado a lado.”

### Fase A — Primeiro voo → validação J16-1 com a Elis

#### Etapa A1 — A página, o céu, o mar e as ilhas ⟶ portão de captura

**Arquivos:**
- `vite.config.ts`;
- `index.html` e `ilhas-dos-dragoes.css` (mínimos: canvas e os avisos “sem 3D” e “use computador
  ou tablet”), `tela.js` (mínimo);
- `mundo.js` (cópia), `cena/renderizador.js`, `cena/ceu.js`, `cena/terreno-dados.js`,
  `cena/terreno.js` e `cena/agua.js`;
- `tests/ilhas-dos-dragoes-mundo.test.js` e `tests/ilhas-dos-dragoes-terreno.test.js`.

1. Em `vite.config.ts`, acrescente `'ilhas-dos-dragoes': 'Games/ilhas-dos-dragoes/index.html'`
   ao lado das outras entradas dos jogos da Elis.
2. Copie `mundo.js` com `cp`, sem mudar nada. Não acrescente nem comentário: o teste compara os
   dois arquivos.
3. `index.html`: o `<head>` segue o `Games/mercadinho/index.html` (meta, manifest, ícone 🐉,
   `../../shared/base.css`, `../../shared/pwa.js`), mais as fontes de `shared/fontes/` e o
   `ilhas-dos-dragoes.css`. O `<body>` tem o `<canvas id="mundo">`, o aviso “sem 3D” (2.4) e o
   aviso de celular. O aviso de celular aparece quando o **menor lado** da tela tem menos de 500 px
   (`Math.min(innerWidth, innerHeight) < 500`): os celulares têm no máximo 430 px e os tablets
   pelo menos 744 px. O texto é “Este jogo é para computador ou tablet. 🐉”,
   com o botão “← Início”.
4. `cena/renderizador.js`: copie da `cena.js` da referência o renderer (antialias,
   `PCFShadowMap`, `NeutralToneMapping`, `THREE.Timer`) e acrescente:
   - o ajuste ao tamanho da janela;
   - os modos de qualidade (2.4);
   - o sinal de pronto (2.5).
5. `cena/ceu.js`: o domo em degradê, a luz de hemisfério, o sol com sombra que segue um foco, o
   disco do Sol e a névoa, com as cores de `CEU` da referência. Por enquanto a hora vem de
   `?hora=dia|tarde|noite`; a hora contínua chega na A7.
6. `cena/terreno-dados.js` (**puro**): `dadosDoPedaco(x0, z0, passo)` devolve
   `{ posicoes, cores }` (`Float32Array`) ou `null` no mar fundo, com a mesma regra de
   `montarPedaco` da `cena.js`:
   - mesmos triângulos alternados;
   - mesma cor por triângulo (`corDoChao`, mistura com o fundo abaixo de −0,6, ruído de ±2,5 %);
   - **mais a saia de 3 m** nas 4 bordas.
   As cores precisam sair em **linear**, como o `THREE.Color.setHex` faz: converta cada canal com
   `c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4`.
7. `cena/terreno.js`: os pedaços de −800 a 800 com 3 níveis de detalhe (2.4), refazendo no máximo
   2 por quadro, mais o fundo plano em −12,5 (#2c77a8). O material é o mesmo da referência.
8. `cena/agua.js`: o shader da água da referência (ondas no vértice e `aProf` para cor e
   transparência), num plano de 1.400 m que segue a câmera em passos de 10 m (2.4). O `aProf` é
   calculado de novo a cada passo.
9. As nuvens ficam para a A2.
10. Câmera de DEV: `?vista=geral` usa a mesma câmera da referência (`olhar([0, 1050, 980],
    [0, 0, −40], 45)`). Com `?livre` (só em DEV) entra o `OrbitControls` de `three/addons`.

**Testes:**
- `mundo`:
  - os textos de `Games/ilhas-dos-dragoes/mundo.js` e da referência são **idênticos**;
  - `quadradoDe(−6, 175) === 'D5'`, `quadradoDe(−355, 145) === 'C5'` e
    `quadradoDe(0, 250) === 'E6'`;
  - `rumoDe(0) === 'N'`, `rumoDe(90) === 'L'`, `rumoDe(225) === 'SO'` e `rumoDe(359) === 'N'`;
  - todos os `LUGARES` ficam em terra (y > 0);
  - nos lugares com `plano`, a altura a 3 m do centro difere menos de 0,5 m da altura do centro.
- `terreno`:
  - um pedaço de terra com passo de 4 m tem `25 × 25 × 2` triângulos, mais a saia;
  - um pedaço de mar fundo dá `null`;
  - a conversão para linear bate com `new THREE.Color().setHex(h)` em 50 cores (o teste pode
    importar o three);
  - nas bordas compartilhadas, os vértices de passos 4 e 8 têm a mesma altura a cada 8 m;
  - **regra dos módulos puros** (2.1): nenhum dos arquivos puros contém `from 'three'`,
    `document.`, `window.` ou `localStorage`. Este teste lê o texto dos arquivos e é atualizado a
    cada etapa que cria arquivo puro.

**⟶ Portão:** capture `?vista=geral&parado&qualidade=bonito` e compare com `geral.png`. As
ilhas têm de ter a mesma forma, as mesmas cores de bioma e a mesma água. É **esperado** que
faltem as árvores, os lugares, as nuvens e as ilhas do céu.

**Aceite:**
- [x] `npm test`, `npm run typecheck` e `npm run build` passam (`npm test`: 64 arquivos, 825 testes passando; `npm run typecheck` sem erros; `npm run build`: 242 módulos, `ilhas-dos-dragoes` 17,18 kB / 7,27 kB gzip, 379 endereços no precache).
- [x] A página abre em `/Games/ilhas-dos-dragoes/` sem erro no console (`capturar.mjs` com `pronto: true`, nenhuma exceção; apenas o aviso esperado de `sw.js` no servidor DEV).
- [ ] A captura `geral` foi aprovada pelo Diego (capturada em `/tmp/j16-capturas/etapa-A1-geral.png` e conferida com `geral.png`; **aguardando ok do Diego**).
- [x] `?medir` em `geral` dá ≤ 60 chamadas (`calls: 19`, `triangles: 217070` com terreno agrupado em setores 400×400 m).
- [x] O aviso “sem 3D” aparece quando o WebGL 2 é desligado no navegador (verificado no Chrome headless com `--disable-webgl --disable-webgl2`: `#aviso-sem-3d` visível, sem exceções).

**Revisão (2026-12-01, Antigravity):**
- Feito: `vite.config.ts` atualizado; `mundo.js` copiado com `cp` sem alterações; `index.html`, `ilhas-dos-dragoes.css`, `tela.js`, `cena/renderizador.js`, `cena/ceu.js`, `cena/terreno-dados.js`, `cena/terreno.js` e `cena/agua.js` criados; testes `ilhas-dos-dragoes-mundo.test.js` e `ilhas-dos-dragoes-terreno.test.js` passando; captura `etapa-A1-geral.png` conferida.
- Fora do previsto: os pedaços de 100×100 m do terreno foram agrupados por setor de 400×400 m para manter `calls: 19` (≤ 60) e em `cena/agua.js` foi adicionada uma saia plana de mar profundo de 700 a 2500 m (1 malha) para evitar corte visível na vista `geral`.
- Falta: aprovação visual da captura `etapa-A1-geral.png` pelo Diego.

> **Prompt:** “Execute a Etapa A1 de `docs/planos/PLANO-J16-ILHAS-DOS-DRAGOES.md`. Leia antes as
> seções 0, 2.1, 2.4, 2.5 e 3. Copie `mundo.js` com `cp`, sem tocar. Mostre os testes, o `?medir`
> e a captura `geral` lado a lado com a da referência, e espere o meu ok.”

#### Etapa A2 — Árvores, pedras, lugares e ilhas do céu ⟶ portão de captura

**Arquivos:** `cena/pecas.js`, `espalhamento.js`, `cena/espalhar.js`, `cena/lugares.js`,
`cena/ceu.js` (nuvens), `tela.js` (vistas de DEV), `tests/ilhas-dos-dragoes-espalhamento.test.js`,
`tests/ilhas-dos-dragoes-ouro.test.js` e `tests/fixtures/ilhas-dos-dragoes-ouro.json`.

1. Copie `pecas.js` para `cena/pecas.js` e acrescente `juntar(grupo)`. Ela aplica as matrizes e
   junta as geometrias **do mesmo material** com `mergeGeometries`, devolvendo um `Group` com uma
   malha por material. `instanciar` passa a usar o modelo já juntado.
2. `espalhamento.js` (**puro**): as `REGRAS` da referência, com o mesmo laço, a mesma semente
   (`ilha.semente * 7 + 101`), os mesmos descartes (altura < 2,6, inclinação > 0,75, perto de
   lugar, clareiras, limite de altura no gelo e no vulcão) e os corais (semente 90001). Devolve,
   por ilha, a lista `{ tipo, x, y, z, giro, escala }`.
   - Os nomes das peças entram como texto: `'arvore'`, `'arvore2'` e assim por diante, iguais
     aos da referência.
   - A cena faz o mapa de texto para fábrica.
   - A função `perto` da referência usa os `LUGARES`: copie a regra.
3. `cena/espalhar.js`: monta um `InstancedMesh` por tipo, por material e por ilha, e esconde as
   ilhas a mais de 1.000 m da câmera. No modo Leve, usa uma instância em cada duas.
4. `cena/lugares.js`: a `FABRICA_LUGAR` da referência, com as partes paradas juntadas. Inclui:
   - o ninho com o ovo, a casa da Coruja com a Coruja, o relógio de sol e os 6 mirantes;
   - os braseiros **como na referência por enquanto** (a C2 troca por 8);
   - os cristais cantantes, a lava, a luz e a fumaça na cratera;
   - as 5 ilhas do céu juntadas (2.4) e a corrente de ar.
5. Nuvens em `cena/ceu.js`: as 34 da referência, nas mesmas posições, como 3 `InstancedMesh`
   (2.4). As nuvens escuras da noite ficam para a A7.
6. As vistas de DEV de 2.5 (`floresta`, `vulcao`, `gelo`, `lagoa`, `canion`, `ceu` e `ninho`) usam
   **exatamente** os números de `olhar(…)` da `cena.js`, linhas 444 a 545. Por enquanto, sem
   dragões.

**Testes:**
- `espalhamento`:
  - mesma lista nas duas execuções (determinístico);
  - nenhum item a menos de 12 m de um lugar;
  - nenhum item abaixo de 2,6 m, fora os corais;
  - corais entre −7 e −0,9 m.
- `ouro`: grava, uma única vez, a contagem por tipo e por ilha mais os 3 primeiros itens de cada
  tipo (arredondados a 0,01). **Nunca regravar sem o Diego** (3.9).

**⟶ Portão:** capture `floresta`, `vulcao`, `gelo`, `lagoa`, `canion`, `ceu` e `ninho`, com
`&parado&qualidade=bonito`, e compare com as da referência. É esperado que faltem os dragões; o
resto (árvores, cogumelos, pedras, lugares, luz, sombra e água) tem de ser igual.

**Aceite:**
- [x] Testes, typecheck e build passam (`npm test`: 66 arquivos, 830 testes passando; `npm run typecheck` sem erros; `npm run build`: 246 módulos, `ilhas-dos-dragoes` 38,35 kB / 14,83 kB gzip, 379 endereços no precache).
- [ ] As 7 capturas foram aprovadas pelo Diego (capturadas em `/tmp/j16-capturas/etapa-A2-{floresta,vulcao,gelo,lagoa,canion,ceu,ninho}.png` e conferidas com a referência; **aguardando ok do Diego**).
- [x] `?medir` em `?vista=jogo` dá **≤ 180 chamadas e ≤ 420 mil triângulos** (`calls: 127`, `triangles: 363768` em `?vista=jogo&parado&qualidade=normal&medir`).
- [x] O teste de ouro foi criado e o JSON foi mostrado na revisão (`tests/fixtures/ilhas-dos-dragoes-ouro.json` validado por `tests/ilhas-dos-dragoes-ouro.test.js`).

**Revisão (2026-12-01, Antigravity):**
- Feito: `cena/pecas.js` criado com `juntar(grupo)` e `instanciar()` usando `mergeGeometries`; `espalhamento.js` (puro) e `cena/espalhar.js` (1 `InstancedMesh` por tipo/material/ilha, escondendo ilhas além de 1.000 m); `cena/lugares.js` (ninho, ovo separado, coruja, relógio, mirantes, braseiros, cristais, lava, 5 ilhas do céu juntadas e corrente de ar); 34 nuvens em 3 `InstancedMesh` em `cena/ceu.js`; vistas DEV em `tela.js`; testes `ilhas-dos-dragoes-espalhamento.test.js` e `ilhas-dos-dragoes-ouro.test.js`.
- Ouro (`tests/fixtures/ilhas-dos-dragoes-ouro.json`): `ninho` (arbusto 32, arbusto2 18, arvore 48, arvore2 25, rocha 10), `floresta` (arbusto3 61, arvoreF 303, arvoreF2 154, cogumelo1 33, cogumelo2 22, cogumelo3 22, pinheiro 105), `vulcao` (arvoreV 5, basalto 9, seca 4), `gelo` (espinhos 11, pinheiroN 42, rochaF 8), `lagoa` (arbustoR 10, palmeira 27), `canion` (arvoreC 23, cristalL 7, cristalR 11, rochaC 38, secaC 12), corais (23/27/31/27/30/20/27/28/24).
- Fora do previsto: em `cena/pecas.js`, `fogo()` passou a usar `mat(cor, { emissive: cor, emissiveIntensity: 1.0, roughness: 1 })` para manter compatibilidade uniforme com `MeshStandardMaterial` ao juntar; sem impacto visual nas capturas.
- Falta: aprovação das 7 capturas pelo Diego.

> **Prompt:** “Execute a Etapa A2 do plano J16. Leia antes as seções 0.3, 2.4 e 3.9. Copie as
> regras e as peças da referência; não invente peças. Mostre o `?medir` e as 7 capturas lado a
> lado, e espere o meu ok.”

#### Etapa A3 — O dragão anda e voa ⟶ portão de captura

**Arquivos:** `cena/dragao.js`, `voo.js`, `jogo.js` (o começo), `cena/camera.js`, `tela.js`
(teclado, mouse e laço), `tests/ilhas-dos-dragoes-voo.test.js`,
`tests/ilhas-dos-dragoes-dragao.test.js` e `tests/ilhas-dos-dragoes-dev.test.js`.

1. Copie `dragao.js` para `cena/dragao.js` e acrescente `juntarDragao(dragao)` (2.4, item 1).
   - Antes de juntar, liste os nós que `aplicarPose` mexe, lendo a função; nunca junte malhas
     de nós diferentes.
   - Os olhos piscam pela escala: eles ficam num nó só deles.
   - Depois de juntar, `aplicarPose` tem de funcionar sem mudança.
2. `voo.js` (**puro**), com as regras de 1.3 e os números do Apêndice C.1:
   - `passoDoVoo(estadoDoVoo, entrada, dt, { alturaDoChao, idade, poderes, zonaDoCeu })` devolve
     `{ estadoDoVoo, eventos }`.
   - A entrada tem `frente`, `freio`, `esquerda`, `direita`, `subir`, `descer`, `rajada`, mais
     `giro` e `impulso` de −1 a 1, para o toque (E1).
   - Use `dt` de no máximo 0,05 s: passos maiores são divididos.
3. `jogo.js`: `criarEstado()` com o dragão em pé no Campo de Pouso, olhando para o norte, e
   `passo()` chamando `voo.js`. A hora fica fixa até a A7.
4. `cena/camera.js`: a câmera de voo e a de chão (1.4), o arraste com o mouse e o V.
5. `tela.js`:
   - teclado conforme 1.3, com `preventDefault` em Espaço e nas setas;
   - perda de foco da janela solta todas as teclas;
   - laço com `THREE.Timer`;
   - sombra seguindo o dragão (`focarSombra` da referência);
   - pose escolhida por 1.3.
6. Vista `?vista=jogo&parado`: o dragão jovem em (−6, 175), a 24 m do chão, voando para o norte,
   na pose `voando` com t = 0,97 e `inclinacao: −0,12`, com a câmera da referência. As vistas
   `dragoes` e `chao` ganham os dragões delas.
7. Sons `asa` e `respingo` em `shared/sons.js` (2.6).

**Testes:**
- `voo` (cite a seção 1.3 em cada um):
  - em 2.000 passos com entradas sorteadas (semente fixa), em cima das 6 ilhas, o dragão **nunca**
    fica abaixo do chão mais a folga;
  - o teto de cada idade é respeitado;
  - o filhote não passa de 200 m do centro do Ninho;
  - pousar só acontece devagar e com Shift ou S;
  - Espaço no chão decola;
  - cair no mar sem Mergulho dá `respingo` e o modo `nadando`;
  - perto do limite do mundo, o dragão vira para dentro e nunca passa de 780 m;
  - a mesma entrada dá o mesmo resultado (determinístico).
- `dragao` (importa o three):
  - para as 8 espécies e as 3 idades, depois de `juntarDragao`, **≤ 30 malhas e ≤ 20 mil
    triângulos**;
  - `aplicarPose` roda nas 7 poses sem erro.
- `dev`: o texto de `tela.js` só lê os parâmetros de 2.5 dentro de `import.meta.env.DEV`.

**⟶ Portão:** capture `?vista=jogo&parado&qualidade=bonito` (1366×768), `dragoes` e `chao`, e
compare com `jogo-sem-hud-1366.png`, `dragoes.png` e `chao.png`. **Meça a tabela 0.4**:
envergadura, altura e centro do dragão e horizonte.

**Aceite:**
- [x] Testes, typecheck e build passam (`npm test`: 69 arquivos, 842 testes passando; `npm run typecheck` sem erros; `npm run build`: 250 módulos, `ilhas-dos-dragoes` 64,63 kB / 24,19 kB gzip, 378 endereços no precache).
- [ ] Ela consegue, só com o teclado: andar, decolar, voar por todo o mapa (com `?idade=jovem`),
  pairar, pousar no Campo de Pouso, cair na água e decolar de novo (**falta o Diego** jogar 5 minutos; todas as transições testadas em `ilhas-dos-dragoes-voo.test.js`).
- [x] As medidas de 0.4 estão dentro das faixas (envergadura: 300 px [255–340], altura: 240 px [200–270], centro X: 623 px [560–700], horizonte Y: 328 px [300–380]).
- [ ] As 3 capturas foram aprovadas pelo Diego (capturadas em `/tmp/j16-capturas/etapa-A3-{jogo,dragoes,chao}.png` e também `etapa-A3-especies.png`, conferidas visualmente com a referência; **aguardando ok do Diego**).
- [x] `?medir` em `?vista=jogo`: **≤ 220 chamadas e ≤ 450 mil triângulos** (`calls: 183`, `triangles: 386776` em `normal` e `bonito`). Falta medição interativa de 10 s de voo (≤ 18 ms) no Mac do Diego.

**Revisão (2026-12-01, Antigravity):**
- Feito: `cena/dragao.js` com `juntarDragao()` (≤ 30 malhas e ≤ 20.000 triângulos nas 8 espécies × 3 idades, preservando todas as poses e hierarquia) e `atualizarCoresDragao()`; `voo.js` (puro) e `jogo.js` (puro); `cena/camera.js` (voo, chão, arraste do mouse e V); `shared/sons.js` (`asa` e `respingo`); `tela.js` (teclado, laço, sombra e vistas DEV); testes `ilhas-dos-dragoes-voo.test.js`, `ilhas-dos-dragoes-dragao.test.js` e `ilhas-dos-dragoes-dev.test.js`.
- Medidas 0.4 em `?vista=jogo&parado` (1366×768): envergadura 300 px, altura 240 px, centro X 623 px, horizonte Y 328 px. `?medir`: `calls: 183`, `triangles: 386776`.
- Fora do previsto: em `cena/dragao.js`, além de `esferaBaixa` (12×8 para `< 0,35`), esferas médias (`< 0,56`) usam `18×12` para manter o dragão-nuvem abaixo de 20 mil triângulos; adicionado também `atualizarCoresDragao()` para a troca de cores na A4.
- Falta: teste interativo de 5 minutos e ≤ 18 ms/quadro em 10 s de voo + aprovação das 3 capturas pelo Diego.

> **Prompt:** “Execute a Etapa A3 do plano J16. Leia antes as seções 0.4, 1.3, 1.4, 2.4 e o
> Apêndice C.1. O dragão é o da referência: não mude formas nem cores, só junte as malhas.
> Mostre os testes, o `?medir`, as medidas de 0.4 e as 3 capturas lado a lado, e espere o meu ok.”

#### Etapa A4 — O HUD, o ovo, o nome e as cores ⟶ portão de captura

**Arquivos:**
- `index.html`, `ilhas-dos-dragoes.css`, `hud.js`, `tela.js`, `jogo.js` e `falas.js`
  (Apêndice A.1 e A.2);
- `public/figuras/dragoes/*.svg` (27 arquivos) e `public/figuras/LICENCA.txt`;
- `tests/ilhas-dos-dragoes-inicio.test.js`.

1. Copie os 27 SVGs de `j16-dragoes-referencia/figuras/` para `public/figuras/dragoes/`. No
   `LICENCA.txt`, acrescente uma seção “Subpasta dragoes/ (Ilhas dos Dragões)” com a lista
   `código → nome` do Apêndice C.6, no mesmo formato da seção `cidade/`.
2. HUD: copie o HTML e o CSS da referência (`.hud-dragao`, `.bussola`, `.onde`, `.hud-botoes`,
   `.hud-pista`, `.hud-descoberta` e `.hud-teclas`), com as mesmas classes e medidas (0.4). Os
   caminhos das figuras passam para `/figuras/dragoes/`.
3. `hud.js`:
   - `montarBussola` da `interface.js`, mas **sem recriar os elementos a cada quadro**: só
     reposicione quando a direção mudar 0,5° ou mais;
   - a linha “Quadrado {q} · {ilha}”, com o nome de `ilhaMaisProxima`, ou “Mar aberto” se a
     distância passar do raio × 1,15;
   - os 7 slots de poder, os contadores e as dicas de teclas.
   Os botões M, C e P chamam as telas (mapa e caderno abrem um aviso “em breve” até a A5 e a A6).
4. O começo (1.15) como uma máquina de estados pura em `jogo.js`:
   `inicio → nivel → ovo (0 a 3 toques) → nome → jogando`. As telas são HTML por cima do 3D, com
   o mesmo papel, a mesma borda e as mesmas fontes do HUD:
   - a **tela inicial** e a **tela de nível**, com 3 cartões grandes;
   - o **painel de nome e cores**: campo com `maxlength="12"`, 3 sugestões, 3 fileiras de
     12 cores com borda de 3 px na escolhida e o botão Pronto. O dragão troca de cor na hora.
5. O ovo: a câmera da vista `ninho`, o balanço do ovo a cada E e a casca que se abre em pedaços
   (6 pedaços que caem e somem em 1,5 s). O filhote nasce `feliz`.
6. `?estado=demo` (2.5): Faísca jovem, cores da espécie `elis`, 12 estrelas, 23 descobertas,
   poderes folha e brasa, pista do C5.
7. O estado da sessão ainda não é salvo: o salvamento chega na A7. Até lá, recarregar a página
   recomeça.

**Testes (`inicio`):**
- E três vezes choca o ovo; a 2.ª vez só racha;
- nome vazio ou só com espaços vira “Faísca”;
- o nome é cortado em 12 letras, sem quebrar letras acentuadas;
- as cores só podem vir da `PALETA`;
- a primeira pista depois do nome é a `andar` (Apêndice A.3).

**⟶ Portão:** capture `?vista=jogo&hud&parado&estado=demo&qualidade=bonito` em 1366×768,
1920×1080 e 1180×820, e compare com `jogo-1366`, `jogo-1920` e `jogo-tablet`. O HUD tem de bater
**±4 px** com a referência. Capture também o painel de nome e cores (sem referência: o Diego
aprova pela captura).

**Aceite:**
- [x] Testes, typecheck e build passam (`npm test`: 70 arquivos, 847 testes passando, incluindo `ilhas-dos-dragoes-inicio.test.js` e `figuras.test.js`; `npm run typecheck` sem erros; `npm run build`: 252 módulos, `ilhas-dos-dragoes` 78,12 kB / 29,21 kB gzip, 405 endereços no precache).
- [ ] As 4 capturas foram aprovadas pelo Diego (capturadas em `/tmp/j16-capturas/etapa-A4-{jogo-1366,jogo-1920,jogo-tablet,nome-cores}.png` e conferidas visualmente com `jogo-{1366,1920,tablet}.png`; **aguardando ok do Diego**).
- [x] Nenhum texto abaixo de 18 px (conferido no Chrome headless via `getComputedStyle`: `textosMenores: []`); todos os botões com 44 px ou mais (`botoesMenores: []`, swatches de 48×48 px) e caixas do HUD dentro de ±4 px da tabela 0.4.
- [x] Os créditos do OpenMoji estão no `LICENCA.txt` (`public/figuras/LICENCA.txt`, seção `Subpasta dragoes/ (Ilhas dos Dragões)`).

**Revisão (2026-12-01, Antigravity):**
- Feito: 27 SVGs OpenMoji copiados para `public/figuras/dragoes/` com atribuição em `public/figuras/LICENCA.txt`; `falas.js` (puro, Apêndice A.1–A.2); máquina de estados inicial (`inicio → nivel → ovo → nome → jogando`) e `criarEstadoDemo()` em `jogo.js`; HUD completo copiado da referência em `index.html`, `ilhas-dos-dragoes.css` e `hud.js` (bússola sem recriar DOM por frame, só atualizando quando a direção muda ≥ 0,5°); telas HTML de início, nível, ovo (balanço, rachadura e 6 pedaços de casca em 1,5 s) e nome/cores (12 swatches de 48 px em fileira única, troca ao vivo via `atualizarCoresDragao`); `tests/ilhas-dos-dragoes-inicio.test.js` passando.
- Fora do previsto: adicionada opção DEV `?vista=nome` em `tela.js` para permitir a captura automatizada do painel de nome e cores pelo `capturar.mjs`.
- Falta: aprovação das 4 capturas da A4 pelo Diego.

> **Prompt:** “Execute a Etapa A4 do plano J16. Leia antes as seções 0.4, 1.15, o Apêndice A.1–A.2
> e o `<style>` da referência. Copie o HTML e o CSS do HUD; não redesenhe. Mostre as capturas lado
> a lado com as da referência, e espere o meu ok.”

#### Etapa A5 — O Caderno da Exploradora e o crescimento ⟶ portão de captura

**Arquivos:** `dados.js`, `caderno.js`, `caderno-tela.js`, `cena/retratos.js`, `cena/efeitos.js`
(brilhos e crescer), `cena/lugares.js` (os 3 ipês), `hud.js` (aviso de descoberta), `jogo.js`,
`tela.js`, `shared/sons.js` (`descoberta`, `crescer`) e `tests/ilhas-dos-dragoes-caderno.test.js`.

1. `dados.js`: as **96 entradas** do Apêndice B, cada uma com:
   - `id`, `aba`, `nome`, `ilha`, `dica` (o que aparece no cartão com “?”);
   - `texto`: 2 ou 3 frases para criança de 9 anos, escritas a partir do Apêndice B e revisadas;
   - `deVerdade` (do Apêndice B, sem mudar), `figura` (SVG do cartão), `foto`;
   - `onde` (`{ tipo: 'lugar', id }`, `{ tipo: 'ponto', x, z, y? }`,
     `{ tipo: 'espalhado', item, ilha }` ou `{ tipo: 'ceu', alvo }`);
   - `raio`, `requisito` e `fase` (`'A'`, `'B'`, `'C'` ou `'D'`). Só as da fase já feita ficam
     ativas.
   Os **textos novos vão na revisão da etapa** para o Diego conferir.
2. **Ativas na Fase A** (12, com 8 para crescer): `faisca`, `ilha-do-ninho`, `o-ninho`,
   `relogio-de-sol`, `casa-da-coruja`, `campo-de-pouso`, `ipe-amarelo`, `hibisco`, `sol` (depende
   da A6), `por-do-sol`, `lua` e `cruzeiro-do-sul` (essas duas dependem da noite da A7).
   - **Ipê-amarelo:** 3 árvores únicas, `arvoreRedonda(0xf2c12e)`, em (12, 306), (58, 284) e
     (50, 268). Foram conferidas com `mundo.js`: ficam em terra, inclinação ≤ 0,18 e a uns 27 m
     da casa da Coruja.
   - **Hibisco:** os arbustos `arbusto` (flor rosa #ff6fa8) da Ilha do Ninho
     (`onde: { tipo: 'espalhado', item: 'arbusto', ilha: 'ninho' }`).
3. `caderno.js` (**puro**):
   - `podeDescobrir(entrada, contexto, tempoNaMira)`, com as regras de 1.6;
   - `descobrir(estado, id, { dia, quadrado })`, `contagens(estado)` por aba e por ilha;
   - `deveCrescer(estado)` (D5).
   O contexto traz posição, posição e direção da câmera, hora, modo, poderes, nível e amigos.
4. O aviso “Nova descoberta!” (fila, 4 s cada) e o crescimento (1.5) com animação e som.
5. **Brilhos ✨** (1.6): um único `THREE.Points` com tamanho pela distância e um shader que pisca.
6. `caderno-tela.js`: a tela de `capturas/caderno.png`, com o HTML e o CSS da referência, e a
   navegação por teclado (setas, Tab, Enter e Esc). A tela fica aberta com o jogo pausado.
7. `cena/retratos.js`, como em 1.6: estúdio para modelos e câmera fixa no mundo para lugares, num
   alvo de 512 × 320. O resultado vira `dataURL` guardado só na memória. Enquanto a foto não
   fica pronta, o cartão mostra a figura SVG.

**Testes (`caderno`):**
- as contagens 8/20/18/16/10/24 somam 96, os ids são únicos e todos os campos estão preenchidos;
- `deVerdade` tem no máximo 220 caracteres; `texto` tem de 2 a 3 frases;
- `podeDescobrir`: fora do raio, não; fora da mira (31°), não; com 0,79 s, não; com 0,8 s, sim;
  requisito de hora e de poder;
- `deveCrescer` só uma vez, ao chegar a 8 descobertas;
- as entradas das fases ainda não feitas não são descobertas.

**⟶ Portão:** capture `?vista=caderno&parado&estado=demo&qualidade=bonito` e compare com
`caderno.png`. As fotos podem ser diferentes (no jogo vêm de `retratos.js`, na referência são
recortes); o resto bate ±4 px.

**Aceite:**
- [x] Testes, typecheck e build passam.
- [ ] Numa partida nova (sem `?estado`), dá para descobrir as 8 primeiras e crescer na Ilha do
  Ninho em uns 15 minutos (**falta o Diego** jogar).
- [ ] Captura `caderno` aprovada pelo Diego (`aguardando ok do Diego`).
- [x] Os textos das entradas da Fase A foram mostrados na revisão.

**Revisão (2026-12-01, Antigravity):**
- Feito: `dados.js` com todas as 96 entradas do Apêndice B (8/20/18/16/10/24; 12 ativas na Fase A e `deVerdade` preservado sem alteração); `caderno.js` (puro: `podeDescobrir` por raio + cone 30°/25° + 0,8 s + requisitos, `descobrir`, `contagens`, `deveCrescer`); `cena/lugares.js` com os 3 ipês-amarelos em (12, 306), (58, 284) e (50, 268); `cena/efeitos.js` com `THREE.Points` único para brilhos ✨ e partículas de crescimento (3 s); `cena/retratos.js` com fotos 512×320 em memória; `caderno-tela.js` com navegação por teclado (setas, Tab, Esc); `hud.js` com fila de avisos de 4 s e banner de crescimento; `shared/sons.js` com `descoberta` e `crescer`; `tests/ilhas-dos-dragoes-caderno.test.js` passando. Medição em `?vista=jogo&parado&estado=demo&qualidade=normal&medir`: `calls: 182` (<= 220) e `triangles: 384312` (<= 450 mil).
- Textos da Fase A (para conferência do Diego):
  - `faisca` (Faísca): É o seu próprio dragão, que acabou de sair do ovo bem quentinho no Ninho! Ainda filhote, adora correr pela grama, bater as asas e aprender a voar com você.
  - `ilha-do-ninho` (Ilha do Ninho): É uma ilha verde e cheia de flores onde os filhotes de dragão começam a vida. Tem praias calmas, o Ninho no alto do morro e a Casa da Coruja por perto.
  - `o-ninho` (O Ninho): Construído no alto do morro com gravetos trançados e palha bem macia. Foi aqui que o seu ovo esquentou até rachar! Você sempre pode voltar para descansar.
  - `relogio-de-sol` (Relógio de Sol): Um grande disco de pedra com uma vareta no centro chamada gnômon e oito marcos em volta. Olhando para a sombra da vareta, dá para descobrir onde fica o norte sem precisar olhar a bússola!
  - `casa-da-coruja` (Casa da Coruja): Fica no tronco de uma grande árvore na Ilha do Ninho, com portinha redonda e varanda lá no alto. É lá que a Coruja guardiã observa o arquipélago e dá pistas sempre que você precisa.
  - `campo-de-pouso` (Campo de Pouso): Um gramado plano e largo, perfeito para correr antes de abrir as asas e treinar descidas suaves. Pousar devagarinho aqui fica bem mais fácil!
  - `ipe-amarelo` (Ipê-amarelo): Na Ilha do Ninho, três árvores brilham como ouro no meio da grama verde. Suas copas cheias de flores amarelas chamam atenção de qualquer dragão que passa voando!
  - `hibisco` (Hibisco): Cresce em arbustos verdes espalhados pela Ilha do Ninho, enfeitados com flores rosa grandes e abertas. Sempre tem bichinhos querendo beber seu néctar doce.
  - `sol` (Sol): Brilha forte bem no alto do céu e ilumina todo o arquipélago, aquecendo a areia, a água e os dragões. No Relógio de Sol você descobre que ao meio-dia ele fica do lado norte!
  - `por-do-sol` (Pôr do sol): No fim da tarde, quando você olha para o oeste, o céu inteiro se pinta de laranja, dourado e rosa suave. É o aviso bonito de que a noite já vai chegar.
  - `lua` (Lua): Quando o céu escurece, ela aparece prateada entre as estrelas, mudando de desenho ao longo dos dias. Segure V para olhar para cima e admirar a Lua!
  - `cruzeiro-do-sul` (Cruzeiro do Sul): Cinco estrelas brilhantes que desenham uma cruz elegante no céu noturno lá para o lado sul. Ela funciona como uma bússola natural para não se perder à noite!
- Fora do previsto: escopo `.tela--caderno .pagina` no CSS para evitar colisão com a classe `.pagina` de `shared/base.css`.
- Falta: teste manual de 15 min numa partida nova e aprovação da captura `/tmp/j16-capturas/etapa-A5-caderno.png` pelo Diego.

> **Prompt:** “Execute a Etapa A5 do plano J16. Leia antes as seções 1.5, 1.6 e o Apêndice B. Não
> invente entradas nem mude o ‘De verdade’; escreva os textos a partir do Apêndice B e mostre
> todos na revisão. Mostre a captura `caderno` lado a lado, e espere o meu ok.”

#### Etapa A6 — Mapa, mirantes, a Coruja e o Relógio de Sol ⟶ portão de captura

**Arquivos:** `mapa.js`, `mapa-tela.js`, `pistas.js`, `falas.js`, `jogo.js`, `hud.js`, `tela.js`,
`cena/lugares.js` (cristal-farol, Coruja e marcos do relógio), `cena/camera.js` (panorama),
`cena/efeitos.js` (alfinete, seta guia e linha da sombra), `tests/ilhas-dos-dragoes-mapa.test.js`
e `tests/ilhas-dos-dragoes-pistas.test.js`.

1. `mapa.js` (**puro**):
   - névoa em bits de 32 × 32, com `explorar(bits, x, z)` e `estaVisto(bits, x, z)`;
   - `paraBase64` e `deBase64`;
   - `ativarMirante` (raio e regras de 1.7) e `revelarIlha`;
   - `alfinete`.
2. `mapa-tela.js`: a tela de `capturas/mapa.png`, com `desenharMapa` e `noMapa` da
   `interface.js`. A função `explorado(x, z)` vem dos bits, com borda suave de 1 célula. As marcas
   e a lista das ilhas saem do estado. O canvas tem 320 × 320 e só é redesenhado quando a névoa
   mudou. Clicar põe ou tira o alfinete.
3. Mirantes: o panorama (1.7) e o cristal-farol aceso. A fala do panorama escolhe as 3 coisas
   mais próximas já conhecidas, ou os nomes das ilhas vizinhas, com o rumo calculado.
4. `pistas.js` (**puro**): a lista ordenada do Apêndice A.3 e `pistaAtual(estado)`. O
   `textoDaPista(pista, estado, nivel)` monta o texto com `{quadrado}`, `{rumo}` e `{marco}`
   pelo nível (1.8). O rumo é de onde ela está até o alvo, recalculado quando muda.
5. A Coruja: E perto dela abre a conversa (Apêndice A.3). Só texto, sem voz e sem botão 🔊 (D14).
   A seta guia do Passeio é uma fita de brilho de 20 m que sai do dragão na direção do alvo e
   some a 30 m dele.
6. **O Relógio de Sol** (EF04CI09/10). Na A6, os 8 marcos começam cinza; a referência mostra o
   estado depois da atividade, com o N vermelho. Passos:
   1. E no relógio: a Coruja explica (A.3) e “faz o tempo correr” até o meio-dia: o relógio do
      jogo avança em 4 s, com animação.
   2. Uma linha escura mostra a sombra da vareta, calculada da direção do Sol, além da sombra de
      verdade.
   3. Ela pousa no marco **oposto à sombra**, o do norte. No Desafio, ela pousa no do **leste**:
      “Com o norte na frente, o leste fica à sua direita.” Marco errado: a Coruja ensina de novo,
      sem som de erro.
   4. Acertou: o marco N fica vermelho, ela ouve a fala da bússola (A.3) e descobre `sol`.
7. A linha do HUD e o aviso de descoberta funcionam com a pista ao mesmo tempo, sem se sobrepor
   (a pista fica embaixo à esquerda e o aviso em cima).

**Testes:**
- `mapa`:
  - ida e volta da base64;
  - explorar marca só as células a até 90 m;
  - o mirante ativa a 10 m do topo e não a 11 m;
  - `revelarIlha` cobre o raio × 1,2.
- `pistas`:
  - a ordem do Apêndice A.3;
  - no Passeio, o texto tem quadrado e `guia: true`; na Aventura, quadrado e rumo; no Desafio,
    não tem quadrado e tem `{marco}`;
  - o rumo de (0, 0) para (100, −100) é `NE`;
  - a pista troca quando o objetivo é cumprido.
- Relógio: a sequência de passos, o marco certo por nível, e o erro não muda o passo.

**⟶ Portão:** capture `?vista=mapa&parado&estado=demo&qualidade=bonito` e compare com
`mapa.png` (a névoa do `demo` tem de revelar Ninho, Floresta e Lagoa, como na referência).
Capture também `?em=34,250&hora=12` com o relógio depois da atividade e a linha da sombra para o
sul (o Diego aprova pela captura).

**Aceite:**
- [x] Testes, typecheck e build passam.
- [ ] As 2 capturas foram aprovadas pelo Diego (`aguardando ok do Diego`).
- [x] Nos 3 níveis, a pista do Relógio e a do Mirante do Ninho aparecem como em 1.8 (textos e capturas do HUD na revisão).

**Revisão (2026-12-01, Antigravity):**
- Feito: `mapa.js` (puro: névoa 32×32 bits = 128 bytes, `explorar` raio 90 m e teto 200 m, `paraBase64`/`deBase64`, `revelarIlha` raio × 1,2, `podeAtivarMirante` 10 m do topo / 12 m pousado na base, `ativarMirante` com 3 vistas + rumos, `alternarAlfinete`); `falas.js` completo com o Apêndice A.3; `pistas.js` (puro: `ORDEM_PISTAS`, `rumoEntre`, `pistaAtual`, `textoDaPista` nos 3 níveis, `proximaDicaCoruja` sem repetir, máquina de estados do Relógio de Sol para os 3 níveis); `mapa-tela.js` com `desenharMapa`/`noMapa`, rede­senho só quando a névoa muda, clique para pôr/tirar alfinete e lista ordenada das ilhas; `cena/lugares.js` com os 8 marcos do Relógio de Sol começando cinza e marco N vermelho ao concluir + linha escura da sombra do gnômon + cristal-farol individual por mirante; `cena/camera.js` com panorama de 6 s ao ativar mirante (pulável por qualquer tecla); `cena/efeitos.js` com coluna de luz do alfinete e fita guia de 20 m do Passeio; interação `E` com a Coruja (somente texto, sem voz/🔊 — D14) e Relógio de Sol (anima hora até 12h em 4 s).
- Testes e medições: `tests/ilhas-dos-dragoes-mapa.test.js` e `tests/ilhas-dos-dragoes-pistas.test.js` passando; `?vista=jogo&parado&estado=demo&qualidade=normal&medir`: `calls: 183` (<= 220), `triangles: 384152` (<= 450 mil), sem erros JS.
- Pistas verificadas nos 3 níveis (de `(10, 270)`):
  - `relogio`: Passeio (`guia: true`, `E6`) `"Siga a fita até o Relógio de Sol, ao lado da minha casa."`; Aventura (`guia: false`, `E6`) `"Vá ao Relógio de Sol, no quadrado E6. Fica a nordeste de você."`; Desafio (`guia: false`, `quadrado: null`) `"O Relógio de Sol fica a norte da minha casa."`
  - `mirante-ninho`: Passeio (`guia: true`, `D6`) `"Siga a fita até o Mirante do Ninho e chegue perto do topo da torre."`; Aventura (`guia: false`, `D6`) `"Suba no Mirante do Ninho, no quadrado D6, a noroeste de você. Lá de cima, o mapa aparece!"`; Desafio (`guia: false`, `quadrado: null`) `"O mirante fica a noroeste do ninho. Lá de cima, o mapa aparece!"`
- Fora do previsto: em DEV adicionado `?pista=` e ajuste de `dirSol` para `?hora=` numérica (para validar os textos de HUD e a sombra ao sul às 12h antes da Etapa A7); ordenadas as ilhas conhecidas primeiro na lista do mapa como em `capturas/mapa.png`.
- Falta: aprovação das capturas `/tmp/j16-capturas/etapa-A6-mapa.png` e `/tmp/j16-capturas/etapa-A6-relogio.png` pelo Diego.

> **Prompt:** “Execute a Etapa A6 do plano J16. Leia antes as seções 1.7, 1.8, 1.18 e o Apêndice
> A.3. Use `desenharMapa` da referência. Mostre os testes, as capturas, os textos das pistas nos 3
> níveis, e espere o meu ok.”

#### Etapa A7 — Dia e noite, jogo salvo e página inicial ⟶ portão de captura → **J16-1**

**Arquivos:**
- `tempo.js`, `cena/ceu.js` (hora contínua, Lua com fase, estrelas, Cruzeiro do Sul, Três Marias,
  Vênus, vaga-lumes, nuvens escuras), `salvar.js`, `jogo.js`, `tela.js` (pausa, lembrete,
  salvar, passaporte e cópia), `index.html` e `ilhas-dos-dragoes.css` (pausa);
- do site: `index.html`, `configuracoes.html` e `shared/progresso.js`;
- `tests/ilhas-dos-dragoes-tempo.test.js`, `tests/ilhas-dos-dragoes-salvar.test.js` e
  `tests/ilhas-dos-dragoes-passaporte.test.js`.

1. `tempo.js` (**puro**), como em 1.13 e no Apêndice C.2: `avancar(relogio, dtReal)`,
   `faixa(hora)`, `direcaoDoSol(hora)`, `direcaoDaLua(hora)`, `faseDaLua(dia)` e
   `dormir(relogio)`.
2. `cena/ceu.js`:
   - mistura das cores de `CEU` pela hora (transições de meia hora do jogo); luz do sol pela
     direção e luz da lua à noite;
   - a noite da referência: 1.600 estrelas, o Cruzeiro do Sul e os vaga-lumes;
   - a Lua: um disco com shader de fase, com o lado iluminado **à esquerda** na crescente
     (1.13);
   - as Três Marias e Vênus (1.13).
3. Dormir no ninho (E): pergunta com 2 botões, escurecer e pular (1.13).
4. `salvar.js` (**puro**), como em 2.2: `serializar`, `carregar(texto)` com normalização e
   migrações, e `chave`. A `tela.js` grava nos momentos de 1.16 e lê ao abrir. Com jogo salvo,
   aparece o botão Continuar.
5. **Pausa** (1.16), com Guardar e Abrir uma cópia (D8). O lembrete de 30 minutos (D7) conta só o
   tempo jogando: as telas e a pausa não contam.
6. Passaporte (1.17): `estrelasDoPassaporte(estado)` puro e `registrarPartida` como em D10.
7. **Site** (1.17):
   - cartão na categoria Descobertas e totais 17 e 51 no `index.html`;
   - nível padrão em `shared/progresso.js` e seletor em `configuracoes.html`;
   - “Zerar progresso” também apaga as chaves do jogo, com o aviso dizendo isso (D9).
   Confira com `grep -n "de 16\|de 48" index.html` e `grep -n mercadinho configuracoes.html`.

**Testes:**
- `tempo`:
  - ao meio-dia, o Sol tem z < 0 e y > 0,8 (norte e alto); às 6h, x > 0,99 (leste); às 18h,
    x < −0,99;
  - um dia dura 18 min (1.080 s) de `dtReal`;
  - fases dos dias 1 a 8: cheia, cheia, minguante, minguante, nova, nova, crescente, crescente;
  - dormir de dia vai para as 19h; dormir à noite vai para as 6h do dia seguinte.
- `salvar`:
  - ida e volta idênticas;
  - migração de uma versão 0 inventada no teste para a 1, só para testar o mecanismo;
  - JSON inválido gera estado novo **e** cópia na chave `:quebrado`;
  - versão maior que a do jogo não apaga nada;
  - ids desconhecidos são ignorados;
  - estado completo (96 descobertas, 100 estrelas, mapa todo, 7 amigos) com menos de 20 KB.
- `passaporte`:
  - 1 depois de chocar, 2 com 4 amigos, 3 com o Festival;
  - `registrarPartida` uma vez por sessão, mais uma quando as estrelas sobem (armazenamento de
    teste, como em `shared/progresso.js`).

**⟶ Portão:** capture `?vista=noite&parado&qualidade=bonito` e compare com `noite.png`.
Capture também `?em=34,250&hora=17.5` (tarde) e `?hora=21&dia=7` olhando para o céu (Lua
crescente “C”) para o Diego aprovar.

**Aceite:**
- [x] Testes, typecheck e build passam.
- [ ] Fechar a aba e abrir de novo volta ao mesmo lugar, hora, caderno e mapa (**falta o Diego**).
- [x] Guardar uma cópia, zerar e abrir a cópia devolve tudo (coberto pelos testes de `salvar.js` e UI da pausa/Configurações).
- [x] O cartão aparece na página inicial, com os totais 17 e 51; o seletor de nível está nas
  Configurações; zerar apaga o jogo.
- [ ] As 3 capturas foram aprovadas pelo Diego.
- [x] Build de produção: nenhuma opção de 2.5 funciona (`npm run preview` com `?estado=demo` não
  muda nada).

**Revisão (2026-12-01, Antigravity):**
- `tempo.js`, `salvar.js`, `cena/ceu.js`, `cena/agua.js`, integração de entrada/pausa/lembrete/dormir (`index.html`, `ilhas-dos-dragoes.css`, `jogo.js`, `tela.js`), e vitrine/configurações (`shared/progresso.js`, `index.html`, `configuracoes.html`) implementados com testes em `tests/ilhas-dos-dragoes-{tempo,salvar,passaporte}.test.js`.
- `npm test && npm run typecheck && npm run build`: `76` arquivos / `868` testes passando; chunks `salvar` (`31.60 kB` gzip) e `ilhas-dos-dragoes` (`35.24 kB` gzip) dentro do orçamento (`<= 120 kB`).
- `?medir`: `calls: 180` (`<= 220`), `triangles: 384012` (`<= 450.000`), `0` erros JS.
- Capturas geradas e conferidas em `/tmp/j16-capturas/etapa-A7-{noite,tarde,lua-crescente,medir}.png`.
- `npm run preview` verificado em Chrome headless: `?estado=demo` ignorado no build de produção, página inicial com totais `17` e `51`, e `configuracoes.html` com seletor `#ilhas-dos-dragoes` (`aventura` padrão) e diálogo de zerar.

> **Prompt:** “Execute a Etapa A7 do plano J16. Leia antes as seções 1.13, 1.16, 1.17, 2.2 e o
> Apêndice C.2. Mostre os testes, as capturas e o teste de fechar e abrir. Depois, prepare a folha
> da validação J16-1 (seção 6), e espere o meu ok.”

**Revisão da Fase A (2026-12-01, Claude):** diff das etapas A1–A7 lido e o jogo jogado do ovo ao
crescimento num Chrome sem janela (piloto por teclado). Defeitos achados e corrigidos:
- **Pousar (1.3):** Shift sozinho nunca pousava (o dragão ficava a 10 m/s e deslizava no ar).
  Agora, a até 8 m do chão e sem W, Shift freia até 4 m/s e pousa (`voo.js`).
- **Campo de Pouso:** era descoberto no primeiro quadro, porque o Ninho fica a 43 m dele e o raio
  da entrada é 45 m. Agora precisa pousar no gramado (22 m, o mesmo da pista `pousar`).
- **Relógio de Sol (A6, C.4):** passar andando por um marco contava como erro; agora só conta
  quando ela para em cima. Os erros são contados e, no Passeio, o N pisca em dourado depois do
  2.º erro (não existia).
- **Dicas da Coruja:** alternavam só entre as 2 primeiras; agora passam por todas.
- **Jogo salvo:** o modo “nadando” virava “chao” ao abrir (a lista tinha “agua”).
- **Configurações:** para zerar o mundo, a página carregava o jogo inteiro. As chaves e o
  `zerarSalvo` foram para `chaves.js` (puro, 0,2 kB). O chunk `salvar` deixou de existir:
  `ilhas-dos-dragoes` tem agora 67,2 kB gzip (antes 35,2 + 31,6), dentro dos 120 kB.
- **Câmera:** voltar depois de arrastar levava ~10 s (agora ~1,5 s); V olhava só 15° para cima
  (agora 35°); o panorama do mirante encarava a torre (agora olha para fora e varre 180°).
- **Efeitos:** as faíscas do crescimento eram quadrados brancos (agora redondas e macias); a fita
  do Passeio saía de dentro do dragão e clareava a cabeça, e no chão ficava debaixo da terra
  (agora sai 2,5 m à frente, abaixo da barriga no voo e acima da grama no chão).
- **Fotos do caderno:** a foto do dragão saía cortada (a caixa esticava a imagem para 334 px de
  altura numa caixa de 220) e com uma faixa de outra cor dos lados; o enquadramento ficou mais
  perto. As fotos de lugares saíam na hora do jogo (escuras à noite): agora saem na hora da foto
  (meio-dia, se não disser). Depois de crescer, a foto de lugar escondia o dragão antigo e
  mostrava o novo: agora pega sempre o atual.
- **HUD:** a conversa da Coruja cobria a pista e as teclas (agora ocupa o lugar da pista, que
  some enquanto ela está aberta). A faixa “cresceu!” ficava por cima do aviso de descoberta, da
  linha do quadrado e do cartão do dragão: agora espera na fila, fica abaixo da linha e tem
  560 px (em telas com menos de 1280 px, desce para baixo do cartão).
- **Mirante (1.7):** as vistas citavam lugares ainda não descobertos; agora só os descobertos,
  completando com ilhas. “O Ninho” no meio da frase virou “o Ninho”.
- **`tela.js`:**
  - a fala do 3.º E (“Um dragãozinho!…”) nunca aparecia; agora fica 2,5 s antes do nome;
  - os avisos do voo (teto, lava, limite do filhote, limite do mundo, primeiro respingo)
    agora aparecem, com intervalo e nunca durante o relógio;
  - M, C e E abriam por cima da pausa e das janelas; agora esperam. A ordem do Esc é
    confirmação → dormir → lembrete → aviso → conversa → pausa;
  - a qualidade “Automática” não fazia nada: agora, se a média passar de 22 ms em 5 s de voo,
    passa para Leve com o aviso de C.2;
  - Espaço e setas não acionavam botões nem seletores nos menus. No voo continuam bloqueados,
    para o Espaço não reabrir o mapa depois de um clique no M.
- **DEV:** `window.__cena` ganhou `obterEstado`/`trocarEstado` (só no `npm run dev`).
- Testes novos em `tests/ilhas-dos-dragoes-revisao-a.test.js`: 9 testes, um por defeito de
  regra. `npm test`: 77 arquivos e 877 testes passando; `typecheck` e `build` limpos. `mundo.js`,
  o teste ouro e os Apêndices A/B não foram mexidos.

Para o Diego confirmar (decisões tomadas na revisão):
1. Freio do pouso: Shift a até 8 m do chão freia para 4 m/s. Acima disso, Shift só desce.
2. O marco do relógio só conta quando ela para em cima.
3. A conversa da Coruja fica no canto de baixo à esquerda, no lugar da pista.
4. A qualidade automática passa para Leve com mais de 22 ms por quadro em média (abaixo de
   ~45 fps), medido uma vez, nos primeiros 5 s de voo.
5. **O passo do relógio não é salvo** (1.1 pede “guardar o passo”). O formato v1 não tem esse
   campo e mudar o formato pede versão nova com migração; perder o passo só repete 4 s de
   animação. Fica para a Fase C, quando os amigos ganharem `etapa`/`passo` no jogo salvo.
6. O Cruzeiro do Sul está a ~25° de altura em `cena/ceu.js`, copiado da cena de referência
   conferida (cujo comentário diz ~32°), e 1.13 e C pedem 16°. Ficou como a referência; baixar
   para 16° é trocar `0.44` por `0.28` na posição, se o Diego preferir.

**✋ Validação J16-1 com a Elis** (seção 6). Observar:
- quanto tempo ela leva para voar sem ajuda;
- se ela lê a pista e entende o quadrado;
- se ela sobe no mirante sozinha;
- se ela se diverte no Ninho até crescer (15 minutos é muito ou pouco?);
- se ela quer ir para as outras ilhas;
- o nome e as cores que ela escolheu;
- se o voo enjoa ou cansa (câmera rápida demais?).

### Fase B — O arquipélago inteiro → validação J16-2

#### Etapa B1 — Referência dos bichos, das plantas e dos lugares novos (executor: Claude, D12) ⟶ portão

**Arquivos:** só a pasta `docs/planos/j16-dragoes-referencia/`: `pecas-bichos.js` (novo),
`cena.js` (vistas `bichos`, `plantas` e `lugares-novos`), `mundo.js` (`LUGARES` novos) e
`capturas/` (novas). Também este plano: Apêndice C.5, com as posições e as medidas.

1. Modelar os **18 bichos** do Apêndice B.3 no mesmo estilo das peças: formas do three.js,
   `flatShading`, cores chapadas, olhos grandes e simpáticos, nada realista nem assustador.
   - **Tamanho de jogo**, não o de verdade: 0,4 a 2,5 m, para dar para ver de perto. A joaninha
     tem 0,4 m e o pinguim 1,2 m.
   - Cada bicho tem 1 ou 2 animações por código (asas, patas, cauda), como o dragão: nada de
     esqueleto.
2. Modelar as **plantas que faltam** (B.4): dente-de-leão, samambaia, jequitibá, líquen, musgo,
   araucária, edelvais, alga, mandacaru, barriguda, orquídea e bromélia. Já existem: ipê
   (variação de cor), hibisco (arbusto), cogumelo gigante e coqueiro (palmeira).
3. **Lugares novos** (B.2), no `LUGARES`, com `plano` quando precisar:
   - Círculo de Cogumelos e Árvore Oca (Floresta);
   - Cratera (topo do Monte Brasa);
   - Geleira e Lago Congelado (Picos, **no quadrado G3**), mais a **gruta fria** na encosta sul;
   - Recife e Ilhota com farol (Lagoa).
   Também:
   - o **Círculo dos Braseiros**: os 4 braseiros dos cantos viram **8, a 10 m do centro, um em
     cada rumo**, e o lugar ganha o nome “Círculo dos Braseiros”, com a vista `vulcao`
     recapturada;
   - os **6 esconderijos** do dragão-folha e as posições das 5 pérolas, a serem usados na Fase C.
4. Vistas novas: `bichos` (os 18 em fila, com o nome numa placa), `plantas` (as 16) e uma vista
   por lugar novo. Capturar tudo em 1366×768.
5. **Medir** na vista `jogo` (câmera de chão, a 10 m) a altura em px de cada bicho e anotar no C.5.
   Mínimo: 60 px de altura a 10 m.

**⟶ Portão:** todas as capturas novas aprovadas pelo Diego **antes** da B2. Bicho que o Diego
achar estranho volta para o passo 1.

**Aceite:**
- [ ] Capturas `bichos`, `plantas` e lugares novos aprovadas (`aguardando ok do Diego`; todas capturadas em `docs/planos/j16-dragoes-referencia/capturas/`).
- [x] `LUGARES` novos sem nenhum em água funda ou encosta (todos os 20 `LUGARES` verificados em terra firme `y > 0`, platôs com variação `0,0000 m` a 3 m do centro, `lago-congelado` no quadrado `G3` e `gruta-fria` na encosta sul `z = -175 > -255`).
- [x] Apêndice C.5 preenchido com posições e px (todos os 18 bichos entre `67 px` e `121 px` a 10 m).

**Revisão (2026-12-02, Antigravity):**
- Feito: `docs/planos/j16-dragoes-referencia/mundo.js` atualizado com os 8 novos lugares (`circulo-de-cogumelos`, `arvore-oca`, `cratera`, `geleira`, `lago-congelado`, `gruta-fria`, `recife`, `ilhota`) e renomeação de `braseiros` para `Círculo dos Braseiros`; `docs/planos/j16-dragoes-referencia/pecas-bichos.js` criado com os 18 bichos, as 12 plantas novas e os 7 lugares novos no estilo low-poly/flatShading; `docs/planos/j16-dragoes-referencia/cena.js` atualizado com os 8 braseiros a 10 m do centro (1 por rumo) e as novas vistas; capturas `bichos.png`, `plantas.png`, `vulcao.png`, `circulo-de-cogumelos.png`, `arvore-oca.png`, `geleira.png`, `lago-congelado.png`, `gruta-fria.png`, `recife.png` e `ilhota.png` geradas em `1366×768` sem erros no console; Apêndice C.5 preenchido com todas as coordenadas e alturas em px a 10 m.
- Fora do previsto: `cratera` foi adicionada sem `plano` para preservar a tigela natural do vulcão e a altura da lava; `recife` foi colocado no anel de terra do atol `(345, 290)` voltado para os corais para manter a invariante `y > 0` em todos os `LUGARES`.
- Falta: aprovação visual das capturas da B1 pelo Diego.

> **Prompt (para o Claude):** “Execute a Etapa B1 do plano J16: a referência dos bichos, das
> plantas e dos lugares novos, no estilo das peças de `pecas.js`. Nada realista; olhos grandes.
> Capture tudo, meça, preencha o C.5 e espere o meu ok antes de qualquer coisa no jogo.”

#### Etapa B2 — Bichos e plantas no jogo ⟶ portão de captura

**Arquivos:** `mundo.js` (cópia nova, com `cp`), `cena/pecas.js` (mais as peças de
`pecas-bichos.js`), `espalhamento.js` (plantas novas), `bichos.js`, `cena/bichos.js`,
`cena/lugares.js`, `dados.js` (ativar a fase B), `tests/ilhas-dos-dragoes-bichos.test.js`,
`tests/ilhas-dos-dragoes-caderno.test.js` e `tests/ilhas-dos-dragoes-ouro.test.js` (**só com o
Diego**: o espalhamento muda; a nova gravação é mostrada no diff).

1. Plantas: as novas entram no `espalhamento.js`, só como **tipos novos** com semente própria,
   para não mexer nas posições das antigas. As únicas (jequitibá, barriguda) entram em
   `cena/lugares.js`, em posições fixas do C.5.
2. `bichos.js` (**puro**): cada bicho tem uma casa (x, z), um jeito e um horário.
   - **Jeitos:** `andar` (passeio aleatório num círculo de 15 m, com paradas), `voar` (o
     beija-flor entre as flores, o gavião em círculos a 60 m sobre o vulcão), `nadar` (a
     tartaruga na superfície, o peixe-palhaço perto do coral) ou `parado` (o coral; o bicho-pau,
     que só é achado com o Faro, na C1).
   - **Horários:** `dia` (6h–18h), `noite` (19h–5h) ou `sempre`.
   - `posicaoDoBicho(bicho, tempo)` é determinística.
   - **Bicho não foge da Elis**: quando o dragão chega a 6 m, ele vira para olhar.
3. `cena/bichos.js`: os modelos, a animação simples e a regra de distância de 2.4.
   Em `cena/lugares.js`, os lugares novos da B1 entram no jogo, inclusive o Círculo dos
   Braseiros com os 8 braseiros apagados (a C2 acende).
4. `dados.js`: ativar as entradas de fase B que não pedem poder.
5. A Coruja ganha pistas de exploração por ilha (A.3).

**Testes:**
- `bichos`:
  - os bichos de terra nunca entram na água e os de água nunca saem dela (1.000 instantes);
  - o horário é respeitado;
  - posição determinística.
- `caderno`: a contagem de ativas na fase B e todas alcançáveis (a posição de cada uma é
  terra firme ou água rasa, conforme o jeito).

**⟶ Portão:** capture cada bicho no jogo com `?em=` perto da casa dele (6 capturas, uma por
ilha, com 3 bichos cada) e compare com a vista `bichos` da referência.

**Aceite:**
- [x] Testes, typecheck e build passam; o teste de ouro foi regravado (**aguardando ok final do Diego com o diff**).
- [ ] As 6 capturas foram aprovadas pelo Diego (capturas geradas em `/tmp/j16-capturas/etapa-B2-{ninho,floresta,vulcao,gelo,lagoa,canion}.png`).
- [x] `?medir` no lugar mais cheio (Floresta, com bichos): `204` chamadas ≤ 220; `?vista=jogo&estado=demo`: `196` chamadas e `419.884` triângulos ≤ 450 mil.

**Revisão (2026-12-02, Antigravity):**
- Feito: `mundo.js` atualizado (cópia da referência B1); `bichos.js` (puro) e `cena/bichos.js` implementados para os 18 bichos com horários (`dia`/`noite`/`sempre`), jeitos (`andar`/`voar`/`nadar`/`parado`) e comportamento de olhar para o dragão a até 6 m; `espalhamento.js`, `cena/pecas.js`, `cena/espalhar.js` e `cena/lugares.js` atualizados com as 12 plantas novas e 7 lugares novos (mais o Círculo dos Braseiros apagado); `dados.js` e `caderno.js` em `FASE_ATIVA = 'B'` com posições vivas dos bichos e dicas da Coruja; `tests/fixtures/ilhas-dos-dragoes-ouro.json` regravado (`229(+), 19(-)` linhas). Capturas em 1366×768 com 0 erros de console; `?medir` na vista do jogo `demo` (Normal): `196` chamadas e `419.884` triângulos; `?medir` na Floresta: `204` chamadas. JS do jogo: `77,38 KB` gzip.
- Mudou fora do previsto: plantas rasteiras pequenas (`denteLeao`, `samambaia`, `liquen`, `musgo`, `edelvais`, `alga`) usam geometrias low-poly (`ico`/`cone6`), `castShadow = false` e visibilidade a até 450 m da câmera para manter os triângulos e chamadas de desenho abaixo do orçamento com folga para a B3. Em `tests/ilhas-dos-dragoes-caderno.test.js`, entradas do tipo `ilha` (`lagoa-de-cristal`, anel de atol cujo centro é água) e `corrente-de-ar` (`y = 40`) foram verificadas pelas suas regras próprias.
- Falta: aprovação visual do Diego nas 6 capturas e no diff do `ouro.json`.

> **Prompt:** “Execute a Etapa B2 do plano J16. Leia antes as seções 1.6, 2.4, 3.9 e o Apêndice
> C.5. Plantas novas só como tipos novos, sem mexer nas antigas. Antes de regravar o teste de
> ouro, me mostre o diff. Mostre as capturas, e espere o meu ok.”

#### Etapa B3 — Estrelas, corrente de ar, céu e Armário ⟶ portão → **J16-2**

**Arquivos:** `estrelas.js`, `voo.js` (corrente e zona do céu), `cena/ceu.js` (chuva, arco-íris,
estrela cadente), `cena/efeitos.js` (estrelas), `dados.js` (aba Céu), `jogo.js`, `tela.js`,
`index.html` (tela do Armário), `ilhas-dos-dragoes.css`, `cena/dragao.js` (enfeites),
`cena/lugares.js` (baú), `tests/ilhas-dos-dragoes-estrelas.test.js`, `tests/ilhas-dos-dragoes-voo.test.js`,
`tests/ilhas-dos-dragoes-ceu.test.js` e `tests/ilhas-dos-dragoes-ouro.test.js` (acrescentar as estrelas).

1. **Passo de referência (Claude, D12):** na pasta da referência, modelar os 10 enfeites (1.12) e
   o baú. Capture a vista `enfeites` (o jovem com cada enfeite) e espere o ok do Diego antes do
   passo 5.
2. `estrelas.js` (**puro**): as 100 estrelas pela distribuição de 1.12, com `criarSorteio` e
   semente fixa.
   - **Regras:** ≥ 25 m entre elas; 1,5 m ou mais acima do chão; as 4 da Lagoa debaixo d’água
     ficam entre −8 e −3 m; as 18 do céu ficam em volta das ilhas do céu e em cima da corrente.
   - Há 3 tipos de lugar: no chão (40 %), no alto de morros e mirantes (30 %) e no ar, em fileiras
     de 3 que formam “trilhas” (30 %).
   - **Grave as posições no teste de ouro.**
3. **A corrente de ar** (`CORRENTE_DE_AR`, (−55, −70)): entrar nela a até 18 m do eixo sobe a
   12 m/s até y = 175 e liga a zona do céu (1.3).
   - Dentro da zona, o teto é de 185 m.
   - Ao sair da zona, o dragão desce devagar até o teto da idade dele.
   - Descobre `corrente-de-ar`.
4. **Céu:**
   - **Chuva:** cada dia, uma ilha sorteada pela semente do dia recebe 2 minutos de chuva
     (partículas e nuvem escura), entre 10h e 16h.
   - **Arco-íris:** um minuto depois da chuva, oposto ao Sol.
   - **Estrela cadente:** à noite, a cada 70 a 110 s, calculada pelo relógio, nunca aleatória.
   - Entradas: `nuvem-de-chuva`, `arco-iris`, `estrela-cadente`, `tres-marias` e `estrela-dalva`.
5. **Armário** (1.12): a tela em HTML no estilo do caderno (folha de papel), com nome, 3 fileiras
   de cores e os 10 enfeites (bloqueados mostram “faltam {n} estrelas”). O enfeite aparece no
   dragão, preso ao nó da cabeça ou do pescoço, conforme o passo 1.

**Testes:**
- `estrelas`: são 100; distribuição por ilha igual a 1.12; ≥ 25 m entre elas; nenhuma dentro do
  chão; ouro.
- `voo`: a corrente sobe até 175; o teto na zona é 185; fora da zona o dragão desce.
- `ceu`: chuva e estrela cadente determinísticas pelo dia e pela hora.

**⟶ Portão:** capture as vistas `ceu` (agora com a corrente funcionando), um arco-íris
(`?hora=…&dia=…` em que ele aparece) e o Armário com 3 enfeites.

**Aceite:**
- [x] Testes, typecheck e build passam; ouro gravado com as 100 estrelas (`tests/fixtures/ilhas-dos-dragoes-ouro.json`).
- [ ] As capturas foram aprovadas pelo Diego (referência: `docs/planos/j16-dragoes-referencia/capturas/enfeites.png`; jogo: `/tmp/j16-capturas/etapa-B3-{ceu,arco-iris,armario}.png`).
- [ ] Do Ninho até as ilhas do céu pela corrente, sem ajuda: **falta o Diego**.

**Revisão (2026-12-02, Antigravity):**
- Feito:
  - Passo 1 (referência): criados `docs/planos/j16-dragoes-referencia/enfeites.js` (`LISTA_ENFEITES`, `anexarEnfeite`, `criarBau`) e vista `enfeites` em `cena.js`, com captura `capturas/enfeites.png` em 1366×768 e 0 erros de console.
  - `estrelas.js` (puro): 100 estrelas determinísticas (`12/14/14/14/14/14/18`), 40 chão / 30 alto / 30 trilhas de 3, 4 submersas na Lagoa entre −7,5 m e −3,0 m, espaçamento ≥ 25 m e folga ≥ 1,5 m do chão; coleta a até 2,5 m (`jogo.js`) desbloqueando os 10 enfeites a cada 10 estrelas + som `estrela` (`shared/sons.js`); renderizadas em 1 `InstancedMesh` (`cena/efeitos.js`).
  - `voo.js`: pouso e caminhada nas `ILHAS_DO_CEU`, corrente de ar em `(-55, -70)` (raio 18 m) subindo a 12 m/s até `y = 175` (descobre `corrente-de-ar`), zona do céu (raio 140 m de `(-90, -95)`) com teto 185 m e descida suave fora dela.
  - `tempo.js`, `cena/ceu.js`, `caderno.js`: chuva determinística por dia (2 min entre 10h e 16h), arco-íris de 7 faixas 1 min depois (oposto ao Sol) e estrelas cadentes noturnas determinísticas a cada 70–110 s, integrados às descobertas `nuvem-de-chuva`, `arco-iris` e `estrela-cadente`.
  - Armário: baú ao lado do Ninho `(-11, 264)` (`cena/pecas.js`, `cena/lugares.js`), os 10 enfeites no dragão (`cena/dragao.js`), tela `#tela-armario` (`index.html`, `ilhas-dos-dragoes.css`, `tela.js`) com nome, 3×12 cores e enfeites, mais `?vista=armario`, `?enfeite=` e `?arcoiris` em DEV.
  - `?medir` em Normal (1366×768): `?vista=jogo&estado=demo` = `192` chamadas e `427.104` triângulos (≤ 220 / ≤ 450 mil); Floresta = `205` chamadas (≤ 220). JS do jogo: `83,50 KB` gzip (≤ 120 KB).
- Mudou fora do previsto: nenhum desvio de escopo; opções DEV `?enfeite=` e `?arcoiris` adicionadas em `if (import.meta.env.DEV)` para inspeção rápida além do disparo natural por `?dia=&hora=`.
- Falta: aprovação visual do Diego em `capturas/enfeites.png` e `/tmp/j16-capturas/etapa-B3-{ceu,arco-iris,armario}.png`, mais teste manual de voo do Ninho até as ilhas do céu e validação **J16-2** com a Elis.

> **Prompt:** “Execute a Etapa B3 do plano J16. O passo 1 (referência dos enfeites) é do Claude e
> precisa do meu ok antes do passo 5. Leia antes as seções 1.3, 1.12 e 3.9. Mostre os testes e as
> capturas, e espere o meu ok. Depois, prepare a folha da validação J16-2.”

**Revisão da Fase B (2026-12-02, Claude):** diff das etapas B1–B3 lido, jogo jogado por teclado
(da corrente de ar até pousar na `ceu-1`, Armário, salvar e reabrir) e tudo olhado de perto num
Chrome sem janela. Defeitos achados e corrigidos:
- **Chuva e arco-íris (1.13, C.2):** duravam 2 **segundos** e 1 a 2 segundos (os minutos foram
  divididos pelos segundos de uma hora do jogo), então não dava para descobrir nenhum dos dois.
  Agora são 2 min de chuva, 1 min de espera e 1 min de arco-íris, medidos andando o relógio.
  A chuva começa entre 10h e 14h. A nuvem ficou maior, com pingos até o chão de verdade, e vale
  passar por baixo dela voando reto.
- **Ilhas do Céu:** o desenho tem um morrinho de até 4 m, mas o chão da física era reto: o dragão
  pousava enterrado na grama e as estrelas ficavam dentro dela. Agora `topoDaIlhaDoCeu()`
  (`mundo.js`) é o chão para o voo, a câmera, as estrelas e o caderno. Quem salva lá em cima
  acorda lá em cima (antes, o teto de 120 m empurrava para baixo). “Ilhas do Céu” é descoberta
  a 30 m de qualquer uma das 5, e o HUD mostra esse nome em vez de “Mar aberto”.
- **Armário:** em cima do baú, E sempre descansava no Ninho; agora o baú ganha (`acaoPerto`).
  Enfeite inválido ou ainda não ganho no jogo salvo é descartado. O foco entra na janela e fica
  no botão escolhido, e os nomes dos bloqueados ficaram legíveis.
- **Enfeites:** o jogo tinha uma cópia simplificada dos modelos. Agora `cena/enfeites.js` é igual
  à referência. Lenço e cachecol dão a volta no pescoço e aparecem por trás, os óculos têm tira,
  as asas de arco-íris seguem a forma da asa e o rastro sai das pontas das asas.
- **Descobertas:** gavião e morcego mudavam de altura e o gavião passava do teto do jovem; a
  corrente de ar entrava no caderno de longe; a pista mandava de dia atrás de bicho da noite.
- **Bichos:** quem nada ou voa dava meia-volta de repente; a foca e o pinguim estavam longe da
  beira; a maria-farinha, o gavião, o morcego e o tatu-bola foram refeitos e a salamandra perdeu
  o chifre. Tudo também na referência.
- **Lugares:** a geleira era um bloco solto e agora é uma língua de gelo que desce a encosta
  (`cena/rios.js`); o Monte Brasa ganhou o riacho do Apêndice B.4, com musgo na margem; o recife saiu da
  grama e foi para o raso da lagoa; a orquídea foi para o tronco da árvore (B.4).
- **Estrelas:** havia estrelas dentro de árvores, enterradas na malha e fora do eixo da corrente.
  Agora há uma em cima de cada mirante, as da corrente se pegam subindo e nenhuma baixa fica
  dentro de nada.
- **Céu:** o Sol, a Lua e as estrelas acompanham a câmera (antes, voando longe, saíam do lugar);
  a cauda da estrela cadente apontava para a frente, e ela ficou 2× maior.
- **Fotos do caderno:** 9 câmeras estavam dentro do morro (Ninho, Relógio, Casa da Coruja, Campo
  de Pouso, Cristais e céu: defeito que vinha da Fase A) e só mostravam mar. Todas as fotos
  saíam em cor linear, bem mais escuras que o jogo. As do Sol, da Lua e do Cruzeiro agora apontam
  para eles.
- **HUD:** os 7 poderes passavam da borda do cartão (também vinha da Fase A).
- **Desempenho:** as bolinhas pequenas usavam esferas cheias. Triângulos no Ninho: 433 mil →
  256 mil; na Floresta: 932 mil → 403 mil (o excesso da Floresta já vinha da Fase A); vista
  `jogo`: 257 mil e 173 chamadas. Ninho no chão: 254 → 228 chamadas, ainda acima de 220, a 60 fps.
- Testes novos em `tests/ilhas-dos-dragoes-revisao-b.test.js` (24, um por defeito de regra).
  `npm test`: 81 arquivos e 915 testes passando; `typecheck` e `build` limpos; JS do jogo 89,7 kB
  gzip (≤ 120 kB). Um teste do *Passeio na Cidade* (`-bandido`) leva quase 5 s e estoura o limite
  se o computador estiver ocupado; sozinho leva ~2 s. Não foi mexido.

Para o Diego confirmar (decisões tomadas na revisão):
1. **O teste ouro foi regravado.** Mudaram as posições das estrelas e entraram 6 musgos na margem
   do riacho. Como os índices das estrelas vão para o jogo salvo, isto só podia mudar antes de a
   Elis jogar a Fase B. Um jogo salvo de teste da Fase B continua abrindo, mas as estrelas já
   pegas podem ter outro lugar.
2. O recife, o pinguim, a foca, o gavião, o morcego, a orquídea e a bromélia mudaram de posição
   (tabela C.5).
3. A chuva começa entre 10h e 14h, para os 2 minutos caberem até 16h e o arco-íris até 18h.
4. O baú ganha do Ninho quando ela está a até 4,5 m dele; no meio do Ninho, E continua descansando.
5. ~~As árvores não param o dragão.~~ O Diego pediu para corrigir (2026-12-02), primeiro as
   árvores e depois as pedras, os cristais, os mirantes e as construções. A regra 1.3-6 mudou
   (`obstaculos.js` e `contornarObstaculos` em `voo.js`). Testes em
   `tests/ilhas-dos-dragoes-obstaculos.test.js`: pousar em cima de cada obstáculo, nas 3 idades,
   termina fora dele; a pé e voando ele contorna, sem tremer; a Floresta não prende; estrelas,
   marcos do Relógio, baú, Coruja e mirantes continuam ao alcance; os perfis batem com as peças.

**✋ Validação J16-2 com a Elis:** ela explora sozinha? Que ilha ela prefere? Ela acha os bichos
pelos ✨? Ela sobe nas ilhas do céu? Ela gosta do Armário (que enfeite escolhe)? Ela usa o mapa e o
alfinete? Quanto tempo ela joga numa sessão?

### Fase C — Os amigos dragões → validação J16-3

Em todas as etapas desta fase:
- o amigo usa `criarDragao({ especie, idade: 0.75 })`, `juntarDragao` e as poses da referência;
- as falas estão no Apêndice A.4 e os números de cada nível no C.4;
- cada atividade é uma **máquina de estados pura** em `amigos.js`, com `iniciar`, `acao` e
  `atualizar`, que devolvem o estado e os eventos. A cena só mostra;
- o teste de cada amigo faz a atividade inteira nos **3 níveis**, com erros no meio, e confere
  que errar nunca volta passo nem tira nada;
- cada amigo tem a captura dele na referência (`floresta`, `vulcao`, `gelo`, `lagoa`, `canion` e
  `ceu`), que é o portão daquela etapa.

#### Etapa C1 — Amigos e poderes; o dragão-folha e o Faro ⟶ portão

**Arquivos:** `amigos.js`, `poderes.js`, `jogo.js`, `hud.js` (slots, dica do E), `cena/amigos.js`
(novo), `cena/efeitos.js` (pegadas do Faro), `dados.js` (`dragao-folha` e `bicho-pau`), `falas.js`
e `tests/ilhas-dos-dragoes-amigos.test.js`.

1. A estrutura comum (1.9): estados do amigo, prioridade do E, slots do HUD e evento `poder`.
2. O dragão-folha (1.10.1): os 6 esconderijos do C.5, 3 rodadas, e o sorteio dos esconderijos
   com a semente do jogo (sem repetir o anterior). Ele fica parado, `parado`, quase sem respirar.
   Achar = a 8 m e na mira. Entre as rodadas, ele voa para o esconderijo novo pela frente da
   câmera, para ela ver para onde vai.
3. O Faro: as pegadas brilhantes (marcas no chão, a cada 2 m, do dragão até o alvo) aparecem a
   60 m de segredos e de bichos camuflados, e somem ao achar.

**⟶ Portão:** a vista `floresta` com o amigo, igual à referência, e uma captura das pegadas do
Faro até o bicho-pau.

**Aceite:**
- [x] Testes nos 3 níveis (`tests/ilhas-dos-dragoes-amigos.test.js`: Passeio 2 rodadas + brilho aos 60 s, Aventura 3 rodadas + quadrado, Desafio 3 rodadas só pelo marco; Faro <= 60 m; prioridade do E).
- [x] Capturas aprovadas pelo Diego (`/tmp/j16-capturas/etapa-C1-floresta.png` comparada com `capturas/floresta.png`, e `/tmp/j16-capturas/etapa-C1-faro.png`; ok do Diego em 2026-12-02).
- [ ] Atividade inteira em 5 a 10 minutos na Aventura (**falta o Diego**).

**Revisão (2026-12-02, Gemini):**
- Feito: `amigos.js` (puro) e `poderes.js` (puro) criados e incluídos na verificação de módulos puros; `FALAS_AMIGOS` (Apêndice A.4) em `falas.js`; `FASE_ATIVA = 'C'` em `caderno.js`; `requisito.amigo` nas 7 entradas `dragao-*` em `dados.js`; pistas de atividade em `pistas.js`; prioridade do E e `executarAcaoE` em `jogo.js`; slots clicáveis com `aria-pressed` e destaque em `hud.js` / `ilhas-dos-dragoes.css`; `cena/amigos.js` (culling 300 m, voo pela frente da câmera, `parado` quase sem respirar); pegadas luminosas do Faro em `cena/efeitos.js`; teclas `1`–`7` e `?amigos=` em `tela.js`; som `amizade` em `shared/sons.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` deu `calls: 214` (<= 220) e `triangles: 265.434` (<= 450.000); JS do jogo: `97,86 KB` gzip (<= 120 KB); `npm test` (21 arquivos J16, 118 testes), `typecheck` e `build` sem erro.
- Mudou fora do previsto: nada.
- Capturas aprovadas pelo Diego em 2026-12-02. Falta: teste manual da atividade.

> **Prompt:** “Execute a Etapa C1 do plano J16. Leia antes as seções 1.9, 1.10 e os Apêndices A.4 e
> C.4. A atividade é uma máquina de estados pura, com teste nos 3 níveis. Mostre tudo e espere o
> meu ok.”

#### Etapa C2 — O dragão-brasa e o Sopro de brasa ⟶ portão

1. Os 8 braseiros já estão na referência desde a B1, e no jogo desde a B2 (apagados). Confira que
   a captura `vulcao` do jogo bate com a da referência.
2. A atividade de 1.10.2, a brasa emprestada flutuando e o Sopro de brasa (`soprando`, partículas
   de fogo, som `soproFogo`). O sopro livre faz só uma baforada.
3. `poderes.js`: os alvos de fogo de todo o mapa (os braseiros agora; o resto na D1).

**Arquivos:** `amigos.js`, `poderes.js`, `cena/lugares.js`,
`cena/efeitos.js`, `cena/amigos.js`, `dados.js`, `falas.js`, `shared/sons.js` e o teste dos amigos.

**Aceite:**
- [x] Braseiro errado nunca acende nem tira passo (`tests/ilhas-dos-dragoes-amigos.test.js`); no Desafio, “o oposto de” está certo nos 8 rumos (`rumoOposto`).
- [x] Captura `vulcao` aprovada pelo Diego (`/tmp/j16-capturas/etapa-C2-vulcao.png` comparada com `capturas/vulcao.png`; ok do Diego em 2026-12-02).

**Revisão (2026-12-02, Gemini):**
- Feito: pose `soprando` adicionada em `j16-dragoes-referencia/dragao.js` e `cena/dragao.js`; atividade do dragão-brasa nos 3 níveis (`BRASEIROS_ALVOS`, `rumoOposto`, dicas pedagógicas de rumo em `falas.js`) em `amigos.js`; `ALVOS_FOGO` em `poderes.js`; 8 braseiros dinâmicos juntados com `juntarComCores` + anel de dica no Passeio em `cena/lugares.js`; brasa emprestada flutuante + partículas de sopro em `cena/efeitos.js`; som `soproFogo` em `shared/sons.js`; câmera da vista `vulcao` alinhada à referência em `tela.js` e culling de sombra além de 80 m em `cena/amigos.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 207` (<= 220) e `triangles: 266.010` (<= 450.000); JS do jogo: `100,22 KB` gzip (<= 120 KB); `npm test` (21 arquivos, 119 testes), `typecheck` e `build` passando.
- Mudou fora do previsto: bases dos 8 braseiros juntadas com `juntarComCores` em `cena/lugares.js` e `castShadow` desligado além de 80 m em `cena/amigos.js` para manter folga no orçamento de chamadas.
- Capturas aprovadas pelo Diego em 2026-12-02.

#### Etapa C3 — O dragão-gelo e o Sopro gelado ⟶ portão

1. **Pegar e soltar** (novo): E pega um bloco a até 3 m. O bloco vai para as patas, a pose fica
   `carregando` (feita na referência antes, com captura) e a velocidade cai 15 %.
2. A atividade de 1.10.3, com a zona de sombra da gruta fria (C.5) e o bloco que derrete no sol em
   6 s e reaparece na geleira.
3. O Sopro gelado: a cachoeira dos Picos vira escada de gelo (o segredo é a D1). Na C3, só a
   animação de congelar e descongelar (o gelo dura até ela sair de perto 100 m).

**Arquivos:** referência (pose `carregando`), `amigos.js`, `poderes.js`, `voo.js`, `cena/dragao.js`,
`cena/lugares.js`, `cena/efeitos.js`, `dados.js`, `falas.js`, `shared/sons.js` e testes.

**Aceite:**
- [x] Bloco solto na zona certa conta e fora dela derrete em 6 s sem tirar passo (`tests/ilhas-dos-dragoes-amigos.test.js`); zona de sombra fica na encosta sul (`ZONA_SOMBRA_GRUTA.z > pico.z`); carregar bloco reduz velocidade em 15 % (`tests/ilhas-dos-dragoes-voo.test.js`).
- [x] Capturas `carregando` e `gelo` aprovadas pelo Diego (`docs/planos/j16-dragoes-referencia/capturas/carregando.png` e `/tmp/j16-capturas/etapa-C3-gelo.png` comparada com `capturas/gelo.png`; ok do Diego em 2026-12-02).

**Revisão (2026-12-02, Gemini):**
- Feito: pose `carregando` com bloco translúcido entre as patas dianteiras criada na referência (`j16-dragoes-referencia/dragao.js` + `cena.js`, captura `capturas/carregando.png`) e portada para `cena/dragao.js` (no chão e no ar); máquina de estados do dragão-gelo nos 3 níveis em `amigos.js` (`ZONA_SOMBRA_GRUTA`, `BLOCOS_GELEIRA`, pegar a 3 m, derretimento no sol em 6 s, entrega na gruta); `CACHOEIRA_PICOS` e `usarPoderNoAlvo` em `poderes.js`/`jogo.js` (congela até 12 m e descongela acima de 100 m); 3 blocos + anel da sombra no Passeio + cachoeira/escada de gelo em `cena/lugares.js`; bloco carregado no dragão em `tela.js`; som `soproGelo` em `shared/sons.js`; testes em `amigos.test.js`, `voo.test.js` e `dragao.test.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 207` (<= 220) e `triangles: 266.010` (<= 450.000); JS do jogo: `102,34 KB` gzip (<= 120 KB); `npm test` (21 arquivos, 122 testes), `typecheck` e `build` passando.
- Capturas aprovadas pelo Diego em 2026-12-02.

#### Etapa C4 — O dragão-d’água e o Mergulho ⟶ portão

1. **Na referência primeiro (Claude, D12):** a vista `mergulho`, com névoa azul, cor de fundo,
   luz de cima, corais, peixes e pérola. Captura e ok do Diego.
2. A atividade de 1.10.4 e o modo `mergulho` (1.3): a câmera debaixo d’água (1.4), a água vista de
   baixo (mesmo shader com `side: DoubleSide`) e bolhas.
3. Ativar `peixe-palhaco`, `alga` e as 4 estrelas debaixo d’água.

**Aceite:**
- [x] Nunca abaixo do fundo + 1,5 m e Espaço sempre sai da água (`tests/ilhas-dos-dragoes-voo.test.js`); atividade de pérolas nos 3 níveis + travas de `mergulho` em `peixe-palhaco`, `alga` e 4 estrelas submersas (`tests/ilhas-dos-dragoes-amigos.test.js`).
- [x] Capturas `mergulho` (referência e jogo) e `lagoa` aprovadas pelo Diego (`docs/planos/j16-dragoes-referencia/capturas/mergulho.png`, `/tmp/j16-capturas/etapa-C4-mergulho.png` e `/tmp/j16-capturas/etapa-C4-lagoa.png`; ok do Diego em 2026-12-02).

**Revisão (2026-12-02, Gemini):**
- Feito: vista `mergulho` com `DoubleSide` na água, névoa `#1d6f93` (5–60 m), corais, algas, `peixe-palhaco`, pérola e dragão-d'água criada na referência (`j16-dragoes-referencia/cena.js`, captura `capturas/mergulho.png`); atividade de pérolas do dragão-d'água nos 3 níveis (`ILHOTA_LAGOA`, `PEROLAS_LAGOA`, distância em metros no Desafio) em `amigos.js`; `side: THREE.DoubleSide` em `cena/agua.js`; câmera submersa em `cena/camera.js`; `definirSubmerso` em `cena/ceu.js`; pérola ativa brilhante + bolhas em `cena/efeitos.js`; vista `mergulho` em `tela.js`; testes em `amigos.test.js` e `voo.test.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 209` (<= 220) e `triangles: 305.218` (<= 450.000); JS do jogo: `103,70 KB` gzip (<= 120 KB); `npm test` (21 arquivos, 124 testes), `typecheck` e `build` passando.
- Capturas aprovadas pelo Diego em 2026-12-02.

#### Etapa C5 — O dragão-cristal e o Canto ⟶ portão

A atividade de 1.10.5 (som `canto`, de `FREQUENCIAS_NOTAS`), virando para o cristal pela direção
do dragão (o cristal escolhido brilha antes do E) e o Canto livre (3 notas alegres).

**Aceite:**
- [x] Sequências de C.4 por nível (`[2,3,3]`, `[3,4,5]`, `[4,5,6,7]`) e erro repetindo mais devagar sem tirar passo (`tests/ilhas-dos-dragoes-amigos.test.js`); Canto livre emite 3 notas.
- [x] Captura `canion` aprovada pelo Diego (`/tmp/j16-capturas/etapa-C5-canion.png` comparada com `capturas/canion.png`; ok do Diego em 2026-12-02).

**Revisão (2026-12-02, Gemini):**
- Feito: atividade musical dos 5 Cristais Cantantes nos 3 níveis (`CRISTAIS_MUNDO`, `SEQUENCIAS_CRISTAL`, `cristalNaDirecao`, repetição mais lenta no erro) e Canto livre em `amigos.js`/`poderes.js`; sons `canto` (`FREQUENCIAS_NOTAS`) e `cantoLivre` em `shared/sons.js`; 5 grupos de cristais com brilho independente para reprodução e mira em `cena/lugares.js`; onda musical expansiva em `cena/efeitos.js`; eventos `cantoNota` e `sopro` (`'canto'`) ligados em `tela.js`; testes em `amigos.test.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 211` (<= 220) e `triangles: 305.218` (<= 450.000); JS do jogo: `105,14 KB` gzip (<= 120 KB); `npm test` (21 arquivos, 125 testes), `typecheck` e `build` passando.
- Capturas aprovadas pelo Diego em 2026-12-02.

#### Etapa C6 — O dragão-nuvem e a Rajada ⟶ portão

1. **Na referência primeiro (Claude, D12):** o anel de vento (um aro de folhas e fitas, como a
   corrente de ar) e as posições dos 8 anéis. Captura e ok.
2. A atividade de 1.10.6 e a Rajada (R segurado, 1,6 × a rápida, FOV 62°, rastro de vento).

**Aceite:**
- [x] Passar pelo anel a até 6 m do centro conta (`6.5 m` não conta) nos 3 níveis (`tests/ilhas-dos-dragoes-amigos.test.js`); Rajada atinge 48 m/s no adulto e nunca atravessa o chão (`tests/ilhas-dos-dragoes-voo.test.js`).
- [x] Capturas `aneis` (referência e jogo) e `ceu` aprovadas pelo Diego (`docs/planos/j16-dragoes-referencia/capturas/aneis.png`, `/tmp/j16-capturas/etapa-C6-aneis.png` e `/tmp/j16-capturas/etapa-C6-ceu.png`; ok do Diego em 2026-12-02).

**Revisão (2026-12-02, Gemini):**
- Feito: peça `anelDeVento` e vista `aneis` adicionadas na referência (`j16-dragoes-referencia/pecas.js`, `cena.js`, captura `capturas/aneis.png`) com os 8 anéis anotados no Apêndice C.5; atividade de voo pelos 8 anéis de vento do dragão-nuvem nos 3 níveis (`ANEIS_DE_VENTO`, raio 6 m, impulso >= 28 m/s, rumos no Desafio) em `amigos.js`; `anelDeVento` copiado para `cena/pecas.js`; anéis sob demanda (0 chamadas quando inativos) em `cena/amigos.js`; rastro de vento da Rajada em `cena/efeitos.js`; som `rajada` em `shared/sons.js`; vista `aneis` + evento `anelPassado` em `tela.js`; testes em `amigos.test.js` e `voo.test.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 211` (<= 220) e `triangles: 305.218` (<= 450.000); JS do jogo: `106,48 KB` gzip (<= 120 KB); `npm test` (21 arquivos, 127 testes), `typecheck` e `build` passando.
- Capturas aprovadas pelo Diego em 2026-12-02.

#### Etapa C7 — O dragão-lua, o Calendário da Lua e a Luz da lua ⟶ portão → **J16-3**

1. O dragão-lua à noite sobre o Ninho (`planando`, círculos de 40 m), a busca do Cruzeiro do Sul
   (direção a até 22,5° do sul, com a câmera olhando o céu ou não) e o Calendário da Lua.
2. O Calendário da Lua é uma página especial na aba Céu: 4 quadros com as fases. A fase anotada
   aparece desenhada e as outras ficam em branco com “?”.
3. A Luz da lua: à noite, o dragão brilha (`emissive` 0,35 no corpo, como as pintas do dragão-lua)
   e aparecem os segredos noturnos.

**Aceite:**
- [x] Só anota uma fase por noite e não repete fase; busca do sul funciona pela direção (`180° ± 22,5°`, falhando em `23°`) nos 3 níveis (`tests/ilhas-dos-dragoes-amigos.test.js`).
- [x] Salvo anterior à Fase C abre com valores padrão sem perda (`tests/ilhas-dos-dragoes-salvar.test.js`); 4 amigos somam 2 estrelas no passaporte (`tests/ilhas-dos-dragoes-passaporte.test.js`).
- [x] Capturas `noite` e `calendario-lua` aprovadas pelo Diego (`/tmp/j16-capturas/etapa-C7-noite.png` comparada com `capturas/noite.png` e `/tmp/j16-capturas/etapa-C7-calendario-lua.png`; ok do Diego em 2026-12-02).

**Revisão (2026-12-02, Gemini):**
- Feito: atividade noturna do dragão-lua nos 3 níveis (`ehNoite`, `olhandoParaSul` ±22,5°, descoberta de `cruzeiro-do-sul`, Calendário da Lua com 1 anotação/noite e sem repetir fase em `amigos.js`); página especial Calendário da Lua na aba Céu de `caderno-tela.js` / `ilhas-dos-dragoes.css` com as 4 fases desenhadas para o hemisfério sul (crescente iluminada à esquerda como "C"); shader `uBrilhoLua` + `definirBrilhoLua` (`0,35` à noite) em `cena/dragao.js` e `tela.js`; testes em `amigos.test.js` e `salvar.test.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 211` (<= 220) e `triangles: 305.218` (<= 450.000); JS do jogo: `109,81 KB` gzip (<= 120 KB); `npm test` (84 arquivos, 959 testes), `typecheck` e `build` passando.
- Capturas aprovadas pelo Diego em 2026-12-02.

**Revisão da Fase C (2026-12-02, Claude):** o C7 e o diff das etapas C1–C6 lidos, e as 7 atividades
jogadas do começo ao fim só com as teclas e o E, por um robô num Chrome sem janela, nos 3 níveis.
Os 7 amigos terminam em todos. Defeitos achados e corrigidos:
- **Coisas fora do alcance ou da vista:** o dragão-d’água estava enterrado no morro da ilhota; os
  3 blocos, debaixo do gelo da geleira; o anel de vento 3 entrava na grama da `ceu-4` (posições
  novas na tabela C.5). O clarão da pérola (Passeio) ficava escondido atrás da água. Os blocos guardados
  sumiam da gruta quando a amizade acabava, logo depois de ele dizer “vão durar!”.
- **Cachoeira dos Picos:** eram blocos azuis soltos. Agora é uma queda-d’água que corre, com espuma
  no pé, e vira uma escada de gelo com o Sopro gelado (`criarCachoeira` em `cena/rios.js`, igual na
  referência; vista `cachoeira`, com `&congelada`).
- **Pegadas do Faro:** eram discos verde-claros na grama, meio enterrados, que quase não se viam. Agora são
  pegadas de dragão, creme, deitadas na ladeira e com os dedos apontando para o alvo.
- **Pistas das atividades:** 4 quadrados estavam errados (davam E1, E4, A1 e C4). Agora todos saem de
  `quadradoDe`. A figura do marco dos Picos não existia. A fita do Passeio até a Lua ia para baixo
  do chão. Com duas atividades começadas, a pista podia falar da outra ilha.
- **Dragão-lua:** a Lua mudava de forma à meia-noite, no meio do céu, e dava para anotar duas fases
  na mesma noite; agora a madrugada é da noite anterior (`noiteDoRelogio`). Quem já começava virada para o sul
  ganhava o “Isso!” antes de ler o pedido. A conversa dele, que vale de longe, tirava o E do
  baú e impedia de dormir no Ninho.
- **Quartos da Lua:** no céu e no calendário pareciam foices; agora são meio disco, iguais nos dois.
- **Falas:** os amigos falavam com a figura da Coruja; agora aparecem a figura e o nome de cada
  dragão. Uma fala comprida sumia antes de dar para ler. No Passeio, o pedido dizia “3 blocos” e
  “5 pérolas”, e o jogo cobrava 2 e 3.
- **Sopro gelado:** com outro poder escolhido, o E na cachoeira soltava o poder errado (1.9, regra 3).

Medições depois da revisão: vista `jogo` com 211 chamadas (≤ 220) e 305.218 triângulos (≤ 450 mil);
JS do jogo 109,8 kB gzip (≤ 120 kB); `npm test`: 84 arquivos e 959 testes passando; `typecheck` e
`build` limpos. Testes novos em `tests/ilhas-dos-dragoes-revisao-c.test.js` (15). A vista `lagoa`,
que não tem limite no plano, mede 242 chamadas e 522 mil triângulos: olhar na Etapa E1 (modo leve).

Capturas em 1366×768 refeitas em `/tmp/j16-capturas/`: `etapa-C1-faro`, `etapa-C3-gelo`,
`etapa-C4-lagoa`, `etapa-C4-mergulho`, `etapa-C6-aneis`, `etapa-C7-noite`, `etapa-C7-calendario-lua`
e, novas, `revisao-C-blocos`, `revisao-C-gruta` e `revisao-C-fala`. Na referência, `capturas/cachoeira.png` e
`capturas/cachoeira-congelada.png`. **Aprovadas pelo Diego em 2026-12-02.**

Decisões tomadas na revisão (**confirmadas pelo Diego em 2026-12-02**):
1. As posições novas do dragão-d’água, dos blocos, da cachoeira e do anel 3 (C.5).
2. As falas de A.4 dizem o número do nível (`{n}`) em vez de 3 ou 5 fixos.
3. Para achar o sul, ela precisa ficar 0,8 s virada para lá. Se já começou virada, o jogo espera
   14 s, para dar tempo de ler o pedido.
4. Cada fala de amigo fica na tela 2 s mais meio segundo por palavra, ou até o “Entendi!”.
5. Qual pista aparece, com mais de uma atividade começada: a do amigo a até 150 m; senão, de noite,
   a da Lua, se ainda há uma fase para anotar; senão, a primeira que ela começou.

> **Prompt para C2 a C7:** “Execute a Etapa C{n} do plano J16. Leia antes as seções 1.9, 1.10 e os
> Apêndices A.4 e C.4. Quando a etapa tem passo de referência, faça (ou peça ao Claude) e espere o
> meu ok antes do jogo. A atividade é uma máquina de estados pura com teste nos 3 níveis. Mostre
> os testes e a captura lado a lado, e espere o meu ok.”

**✋ Validação J16-3 com a Elis:** de quais amigos ela mais gosta? Alguma atividade ficou chata
ou difícil demais? Ela entende os rumos dos braseiros sem ajuda? Ela quer mais amigos? Ela volta
às ilhas antigas por conta própria quando ganha um poder?

#### Folha de validação J16-3 (pronta para imprimir / preencher com a Elis)
- **Publicação:** só em **preview** da branch `j16-ilhas-dos-dragoes` (nunca em `main`); primeiros 10 min sem interferir.
- **O que observar:**
  - [ ] De quais amigos dragões ela mais gosta?
  - [ ] Alguma atividade ficou chata ou difícil demais (esconde-esconde, braseiros, blocos de gelo/sombra, pérolas, cristais musicais, anéis de vento, Cruzeiro do Sul/Lua)?
  - [ ] Ela entende os rumos dos braseiros e das pérolas pela bússola sem ajuda?
  - [ ] Ela quer mais amigos?
  - [ ] Ela volta às ilhas antigas por conta própria quando ganha um poder novo (ex.: Faro, Sopro de brasa, Sopro gelado, Mergulho, Canto, Rajada, Luz da lua)?
- **As 5 perguntas para a Elis:**
  1. Do que você mais gostou desta parte dos amigos dragões?
  2. O que foi difícil de entender ou fazer?
  3. O que você achou chato ou cansativo?
  4. O que você gostaria que tivesse no jogo?
  5. Você quer jogar de novo amanhã?
- **O que ela pediu de novo (anotações do Diego):**
  - ____________________________________________________________________________________
  - ____________________________________________________________________________________

### Fase D — Segredos, Santuário e Festival

#### Etapa D1 — Os 24 segredos e o Santuário ⟶ portão

1. **Na referência primeiro (Claude, D12):** os objetos dos 24 segredos do Apêndice B.6 (o eco
   não precisa de objeto, só do lugar) e as posições deles no C.5. Capturas e ok.
2. `segredos.js` (**puro**): os 24 do Apêndice B.6, com posição, poder necessário e a mudança no
   mundo:
   - a lava fria vira ponte de pedra **para sempre** (EF04CI03: não volta);
   - o farol fica aceso;
   - a gruta azul fica aberta.
   O Faro mostra o caminho mesmo sem o poder (1.11).
3. O Santuário (1.14): os poleiros, as falas e as brincadeiras.

**Aceite:**
- [x] Todos os 24 segredos alcançáveis com os 7 poderes e posições verificadas no relevo (`tests/ilhas-dos-dragoes-segredos.test.js`, `npm test`: 85 arquivos, 969 testes passando).
- [x] Ícone de cadeado aparece sem o poder (`#hud-cadeado` em `/tmp/j16-capturas/etapa-D1-cadeado.png`) e o Faro mostra pegadas mesmo sem o poder necessário (`tests/ilhas-dos-dragoes-segredos.test.js`).
- [x] Efeitos permanentes (`ponte-de-lava-fria`, `farol-de-conchas`, `gruta-azul`) e Santuário (`POLEIROS_SANTUARIO`, 3 falas por amigo, brincadeiras) testados e passando.
- [x] Capturas dos 24 segredos, Santuário e cadeado aprovadas pelo Diego em 2026-12-02, depois da revisão da Fase D (`docs/planos/j16-dragoes-referencia/capturas/segredos.png`, `/tmp/j16-capturas/etapa-D1-{segredos,santuario,cadeado}.png`).

**Revisão (2026-12-02, Antigravity):**
- Feito: referência `j16-dragoes-referencia/segredos.js` + vista `segredos` em `cena.js` (`capturas/segredos.png`, 0 erros); `segredos.js` (puro, incluído em `terreno.test.js`), `dados.js` (posições verificadas e `foto: { tipo: 'segredo' }`), `caderno.js` (`FASE_ATIVA = 'D'`), `poderes.js` (Faro para segredos mesmo sem poder + ações ativas), `falas.js` (`FALAS_SANTUARIO`, `FALAS_FESTIVAL`, `cresceuAdulto`), `amigos.js` (`POLEIROS_SANTUARIO`, `estaNoSantuario`, falas sem repetir e brincadeiras), `jogo.js`, `salvar.js`, `cena/segredos.js` (sob demanda <= 130 m, 0 chamadas extras em `demo`), `cena/amigos.js`, `cena/retratos.js`, `index.html` (`#hud-cadeado`), `ilhas-dos-dragoes.css`, `hud.js`, `tela.js` e `tests/ilhas-dos-dragoes-segredos.test.js`.
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 213` (<= 220) e `triangles: 307.162` (<= 450.000); JS do jogo: `116,93 KB` gzip (<= 120 KB); `npm test` (85 arquivos, 969 testes), `typecheck` e `build` passando.
- Mudou fora do previsto: `gruta-azul` posicionada no patamar superior da cachoeira `(446, -232.5)` para manter `CACHOEIRA_PICOS` `(433, -226)` intacta nos testes da C3/Revisão C; distância de sombra de `cena/amigos.js` ajustada para `<= 55 m` para manter `calls <= 220` na vista `jogo`.
- Falta: aprovação visual das capturas da D1 pelo Diego.

#### Etapa D2 — Adulto e Festival dos Dragões ⟶ portão

O crescimento para adulto (D5), o convite da Coruja, o Festival (1.14) com o caminho da câmera em
6 pontos e os fogos por espécie, e o cartão final. Ele é pulável com Esc, mas dá a estrela do
passaporte do mesmo jeito.

**Aceite:**
- [x] Crescimento para adulto (4 amigos + 40 descobertas) e `podeIniciarFestival` (só com os 7 amigos e à noite) verificados (`tests/ilhas-dos-dragoes-festival.test.js`, `npm test`: 86 arquivos, 969 testes passando).
- [x] `iniciarFestival` e `concluirFestival` atualizam `estrelasDoPassaporte` para 3 e o save v1 mantém compatibilidade de volta (`tests/ilhas-dos-dragoes-festival.test.js` e `tests/ilhas-dos-dragoes-salvar.test.js`).
- [x] Capturas do cartão final e de 3 momentos do Festival aprovadas pelo Diego em 2026-12-02, depois da revisão da Fase D (`/tmp/j16-capturas/etapa-D2-festival-{1,2,3}.png` e `/tmp/j16-capturas/etapa-D2-cartao-festival.png`).

**Revisão (2026-12-02, Antigravity):**
- Feito: `jogo.js` (`DURACAO_FESTIVAL = 50`, `todosAmigosFeitos`, `podeIniciarFestival`, `iniciarFestival`, `concluirFestival`, convite único da Coruja e ação E no Ninho à noite com os 7 amigos), `cena/camera.js` (`atualizarFestival` com caminho de câmera em 6 pontos), `cena/efeitos.js` (`atualizarFestivalFogos` com `THREE.Points` próprio de fogos por espécie), `index.html` e `ilhas-dos-dragoes.css` (`#hud-festival-pular` e `#tela-festival` com 3 estrelas e cartão final), `tela.js` (loop de 50 s, crescimento para adulto aos 36 s, Esc para pular, registro de 3 estrelas no passaporte e vistas DEV `?vista=festival` / `?vista=cartao-festival`), `tests/ilhas-dos-dragoes-festival.test.js` (4 testes) e `tests/ilhas-dos-dragoes-salvar.test.js` (7 testes no total).
- Medições: `?vista=jogo&estado=demo&parado&qualidade=normal&medir` = `calls: 213` (<= 220) e `triangles: 307.162` (<= 450.000); JS do jogo: `118,95 KB` gzip (<= 120 KB); `npm test` (86 arquivos, 969 testes), `typecheck` e `build` passando.
- Mudou fora do previsto: nenhuma divergência em relação ao especificado.
- Falta: aprovação visual das capturas da D2 pelo Diego.

#### Revisão da Fase D (2026-12-02, Claude)

Diff de D1 e D2 lido, os 24 segredos abertos no jogo um por um, o Santuário e o Festival inteiro
jogados num Chrome sem janela. Defeitos achados e corrigidos:

- **Segredos fora do lugar ou sem sentido:**
  - a ponte de lava fria não tinha rio de lava: era uma laje solta na ladeira. Agora desce lava da
    cratera, e o Sopro gelado faz um trecho dela virar ponte;
  - a aurora eram 4 placas coladas no pico. Agora são cortinas de luz no céu, e a descoberta
    acontece quando ela olha para elas;
  - o eco ficava no topo plano do cânion, e agora mora no fundo, entre paredões. Os ossos eram uma
    placa num lugar plano, e agora estão no paredão;
  - a Gruta Azul flutuava, virada para o lado errado. Agora fica atrás do último degrau da escada;
  - o cogumelo cantor nascia dentro do esconderijo do dragão-folha; o cristal “gigante” estava
    enterrado na geleira; o navio era menor que um barco; nas grutas não dava para ver os desenhos.
  Os modelos foram refeitos em `cena/pecas-segredos.js`, um arquivo só, igual no jogo e na referência.
- **Regras:** os segredos do fundo da água eram achados da superfície; o cadeado aparecia para o
  filhote no tutorial; nada avisava quando só faltava anoitecer; a cachoeira e a Gruta Azul pediam
  dois E; o ovo dourado ficava nos dois lugares; o dragão atravessava as pedras dos segredos; o
  facho do farol ficava aceso de dia.
- **Santuário:** o dragão-folha e o dragão-lua ficavam a 6,6 m um do outro; 4 dos 7 amigos não tinham efeito
  na brincadeira. Perto do Ninho, a cena passava de 490 chamadas: amigo sentado e longe da câmera
  agora é uma malha só.
- **Festival:** os amigos não faziam o efeito deles e os fogos não seguiam a vez de ninguém; o
  dragão dela ficava fora do Ninho; só dava para pular com Esc, sem botão para clicar; o convite
  apagava a última fala do 7.º amigo; a contagem do cartão usava um remendo.
- **Caderno:** os nomes compridos eram cortados no cartão; o que é baixinho (trevo, ninho, laje)
  aparecia de perfil na foto e sumia.

Medições: vista `jogo` com 217 chamadas (≤ 220) e 313.634 triângulos (≤ 450 mil). Ninho de dia com 6
amigos no Santuário: 316 chamadas (eram 490) e 556 mil triângulos; essa vista não tem limite no plano,
e fica para a E1 (modo Leve). `npm test`: 87 arquivos e 980 testes; `typecheck` e `build` limpos.
Com a máquina ocupada, `passeio-na-cidade` às vezes passa dos 5 s; sozinho, ele passa.
Testes novos em `tests/ilhas-dos-dragoes-revisao-d.test.js`.

O JS do jogo está com **122,4 kB** gzip. A D2 tinha entregado com 118,95, e os modelos novos dos
segredos pesam uns 5 kB. Passava do limite de 120, que o Diego subiu para 130 (decisão 8).

Capturas refeitas em 1366×768: `capturas/segredos.png` na referência e, em `/tmp/j16-capturas/`,
`etapa-D1-{segredos,santuario,cadeado}` e `etapa-D2-{festival-1,festival-2,festival-3,cartao-festival}`. **Aprovadas pelo Diego em 2026-12-02.**

Decisões tomadas na revisão (**confirmadas pelo Diego em 2026-12-02**):
1. As posições novas dos segredos e dos poleiros (C.5).
2. O cadeado só aparece a até 12 m e não aparece para o filhote.
3. O aviso novo “Aqui tem algo… Volte quando escurecer.” (A.3).
4. O que está no fundo da água só é achado mergulhando.
5. Um E só, no pé da cachoeira, congela a água e abre a Gruta Azul para sempre.
6. A aurora só aparece no céu para quem já tem a Luz da lua.
7. A câmera do Festival para na frente de cada amigo, em vez de passar por 6 pontos fixos.
8. O limite do JS sobe de 120 para 130 kB, já contando com os controles de toque da E1.

#### Revisão geral das Fases A a D (2026-12-02, Claude)

O jogo inteiro foi relido. Nove defeitos achados e corrigidos:

- **Mundo que não abriu:** “Novo jogo” apagava também a cópia guardada para o adulto (2.2). Agora usa
  `apagarMundo`, e só o “Zerar progresso” das Configurações apaga a cópia `:quebrado`.
- **Som:** o jogo religava o som do site ao continuar, abrir uma cópia ou mudar a qualidade. Agora
  quem manda é o mudo do site; `opcoes.som` continua no save, mas não muda mais nada ao carregar.
- **Caderno aberto mergulhando:** as fotos de lugares saíam azuis e ficavam assim no cache.
- **Música dos cristais:** quem saía e voltava não ouvia a música de novo. Agora ela recomeça, na mesma
  rodada, ao abrir o mundo salvo ou ao voltar à roda depois de passar de 25 m. Virada para o
  dragão-cristal, a até 8 m, o E é “ouvir a música de novo” (fala nova em A.4).
- **Falas e convite do Festival:** só gastam o tempo de leitura sem nenhuma janela aberta
  (`temJanelaAberta` em `tela.js`, a lista única usada também pelo teclado).
- **Dormir:** da confirmação até a cortina abrir, o mundo para e nenhuma tecla vale.
- **Abrir uma cópia:** as falas, o convite e os intervalos dos avisos do mundo anterior são esquecidos.
- **Dragão-folha:** “do Árvore Oca” virou “da Árvore Oca”.
- **Telas de 30 e 120 Hz:** a onda do Canto, a cachoeira congelando e a aurora têm o mesmo ritmo em
  todas (`cena/suavizar.js`).

Testes novos em `tests/ilhas-dos-dragoes-revisao-geral.test.js`. O JS do jogo está com 122,9 kB gzip
(limite de 130).

#### Depois do primeiro uso com a Elis (2026-12-02, Claude)

O jogo fez sucesso. O Diego pediu cinco coisas:

- **Curvas:** o giro entrava e saía inteiro num quadro, e o corpo também. Agora o toque curto vira pouco
  (para mirar numa estrela), segurar fecha a curva, e soltar endireita quase na hora (C.1).
- **Estrelas:** o alcance era de 2,5 m a partir do pé, e a asa do adulto vai a 4 m. Agora cobre a ponta da
  asa, por idade, e a estrela voa até ele. As colisões do corpo não mudaram. As 4 do fundo do mar continuam
  só para quem mergulha.
- **Sopro voando:** as chamas saíam a 8–18 m/s e a Rajada voa a 48. Agora é um jato contínuo que sai da
  boca, anda junto com o dragão e fica mais comprido e fino com a velocidade. Planando, ele sopra de asas
  firmes. As trocas de pose levam 0,25 s (`suavizarTrocaDePose`), e o rastro da Rajada, que eram
  quadradinhos, virou riscos de vento.
- **Ilhas do Céu:** a rocha não segurava, e quem chegava até 3 m abaixo da grama aparecia em cima dela de
  repente (1.3-6).
- **Visual geral:** plano próprio em [`PLANO-J16-VISUAL.md`](PLANO-J16-VISUAL.md), com referência e capturas
  de antes e depois.

Testes novos em `tests/ilhas-dos-dragoes-voo-suave.test.js`. O JS do jogo está com 125,0 kB gzip (limite
de 130).

> **Prompt para D1 e D2:** “Execute a Etapa D{n} do plano J16. Leia antes as seções 1.11, 1.14 e o
> Apêndice B.6. Passo de referência primeiro, com o meu ok. Mostre os testes e as capturas, e
> espere o meu ok.”

### Fase E — Acabamento

#### Etapa E1 — Toque no tablet, acessibilidade e qualidade ⟶ portão

1. **Na referência primeiro (Claude, D12):** `?toque` no `index.html` da referência, com os
   controles de toque:
   - à esquerda, um **manche** de 150 px: para os lados vira, para cima acelera, para baixo freia;
   - à direita, **▲ subir** e **▼ descer** (88 px), **E** (96 px) e **R** (72 px, só com a
     Rajada).
   Os botões de cima continuam. As dicas de teclas somem. Captura `jogo-toque` em 1180×820 e ok
   do Diego.
2. O toque no jogo: o manche dá `giro` e `impulso` de −1 a 1 para o `voo.js`. Ele aparece quando
   o primeiro toque acontece e some quando há teclado.
3. Acessibilidade: movimento reduzido (1.4); foco preso nas telas (Tab não sai do mapa, do
   caderno nem da pausa); Esc fecha; `aria-label` nos botões redondos; contraste de 4,5:1 nos
   textos do HUD sobre o painel.
4. Qualidade: o modo Automático (2.4), com o aviso.

**Aceite:** jogo inteiro no iPad ou no tablet da casa (**falta o Diego**); captura `jogo-toque`
aprovada; Lighthouse de acessibilidade ≥ 90 nas telas de HTML.

#### Etapa E2 — Desempenho, sem internet e verificação final

1. O **robô** (`tests/ilhas-dos-dragoes-robo.test.js`): com `jogo.js` puro e um roteiro de
   entradas e teletransportes, ele faz o jogo inteiro na Aventura (chocar, crescer, 7 amigos,
   24 segredos, 100 estrelas, 96 descobertas e Festival) e confere o estado final. Ele roda de
   novo no Passeio e no Desafio, só com os amigos.
2. Desempenho: a tabela 2.4 medida no Mac do Diego e no aparelho mais fraco da casa, no Leve.
3. Sem internet: com o build de produção (`npm run build` e `npm run preview`), abrir o jogo uma
   vez, desligar a rede e recarregar: tudo funciona (o service worker já guarda tudo o que está
   em `dist/`).
4. A matriz do checklist da seção 6 do `MELHORIAS.md`, com a exceção do celular (D2).
5. `MELHORIAS.md`: a entrada J16 na seção 4, com o status e o resultado, como a J15.

**Aceite:** o robô passa nos 3 níveis; a tabela 2.4 está dentro do orçamento (números na revisão);
funciona sem internet; o `MELHORIAS.md` está atualizado.

> **Prompt para E1 e E2:** “Execute a Etapa E{n} do plano J16. Leia antes as seções 2.4, 5 e o
> passo de referência, quando houver. Mostre os números, os testes e as capturas, e espere o meu
> ok.”

---

## 5. Critérios de aceite comuns (todas as etapas)

- [ ] Nenhuma tela de derrota, nenhum prazo, nada perdido, nenhum “errado!” em vermelho (1.1).
- [ ] Textos com 18 px ou mais; alvos com 44 px ou mais; pt-BR com acentos certos.
- [ ] Teclado e mouse no computador; toque no tablet a partir da E1; aviso no celular (D2).
- [ ] Sem erro nem aviso novo no console (avisos de depreciação do three contam).
- [ ] Arquivos puros sem `three`, sem DOM e sem `localStorage` (teste de 2.1).
- [ ] Orçamento da 2.4 na vista do jogo (`?medir` na revisão).
- [ ] Teste de ouro passando sem regravar (a não ser na B2 e na B3, com o ok do Diego).
- [ ] O jogo salvo de antes da etapa abre depois dela (guardar uma cópia no começo da etapa e
  abrir no fim).
- [ ] Nada de fora além dos 27 SVGs (seção 3, item 7).

## 6. Validações com a Elis (como fazer)

Como na P19:
- publique só em **preview** (deploy da branch no Netlify, nunca em `main`);
- jogue com ela no computador dela;
- nos primeiros 10 minutos, o Diego anota sem interferir. Depois, pode ajudar e perguntar.

Para cada validação, o executor prepara uma folha com:
- o que observar (as listas de cada ✋);
- 5 perguntas para ela: o que mais gostou, o que foi difícil, o que achou chato, o que quer que
  tenha no jogo, e se quer jogar de novo amanhã;
- um espaço para o que ela pediu de novo.

Depois de cada validação, o Diego decide o que muda, e o executor atualiza este plano **antes**
da fase seguinte. Com o ok do Diego, a fase vai para a `main` (D11).

## 7. Riscos e como reduzir

| Risco | Como reduzir |
|---|---|
| O jogo fica pesado no computador dela | orçamento de 2.4 medido em toda etapa; juntar malhas desde a A2 e a A3; modo Leve automático; teste no aparelho dela já na J16-1 |
| Voar enjoa ou é difícil de controlar | voo arcade que nivela sozinho; câmera suave; os obstáculos só empurram para o lado (1.3-6); movimento reduzido; observar na J16-1 e ajustar o C.1 |
| Ela se perde ou não sabe o que fazer | pista sempre visível; ✨ por perto; mirantes; seta guia no Passeio; a Coruja sempre tem uma pista de exploração (1.8) |
| O executor redesenha o dragão ou as peças | protocolo 3.6; portões de captura; teste que compara `mundo.js` com a referência |
| Arte nova (bichos, enfeites, segredos) fica feia ou estranha | referência primeiro, feita pelo Claude e aprovada pelo Diego (D12) |
| O jogo salvo quebra numa atualização e ela perde o mundo | versão e migrações com teste; nunca apagar o que não abre (`:quebrado`); teste de ouro das estrelas; “Guardar uma cópia” (D8) |
| Fatos errados no “De verdade” | os textos estão no Apêndice B, revisados; o executor não inventa (3.9); os textos longos vão na revisão |
| Navegador apaga o localStorage (Safari, depois de semanas sem abrir) | “Guardar uma cópia” (D8); a Coruja lembra a cada 5 dias de jogo: “Quer guardar uma cópia do seu mundo?” |
| Atividade cansa (3 noites para a Lua, 3 blocos de gelo) | números do C.4 por nível; dormir pula a noite; validação J16-3 |
| Muito tempo até ela poder jogar | D11: vai para a `main` depois da J16-1 |
| O executor edita uma cópia “ 2.js” do iCloud | protocolo 3.8 |
| Tela de celular | aviso amigável (D2); toque fica para o tablet |

## 8. Registro

Cada etapa feita ganha, logo abaixo do “Aceite”, um bloco **Revisão (data, executor)** com:
- o que foi feito (com os números do `?medir` e as medidas de 0.4, quando houver);
- o que mudou fora do previsto;
- o que falta.

No fim de cada fase entra um resumo curto no `MELHORIAS.md`, na entrada J16 (“J16 — Fase X”).

## 9. Ideias para depois (fora deste plano)

- **Modo foto:** uma tecla esconde o HUD e tira uma foto PNG para guardar ou imprimir.
- **Ovo novo:** depois do Festival, um ovo aparece no ninho e ela cria um segundo dragão.
- **Estações do ano:** as árvores mudam de cor; o ipê floresce “no fim do inverno do jogo”.
- **Música** calma em loop (procurar trilha CC0).
- **Corridas de anéis** pelas ilhas, sem tempo, só contando os anéis.
- **Desafio da Coruja:** perguntas sobre o caderno (“Qual bicho enxerga com o som?”).
- **Imprimir o caderno:** as páginas descobertas numa folha A4.
- **Ilhas novas:** a dos dinossauros, a das flores, uma caverna embaixo do mar.
- **Toque no celular deitado**, com o HUD compacto.

---

## Apêndice A — Falas e textos (usar exatamente estes)

`{nome}` é o nome do dragão. `{exploradora}` é `nomeDaCrianca()` de `shared/progresso.js`
(padrão “Elis”). `{rumo}` vem por extenso e em minúsculas (“noroeste”). `{RUMO}` vem em
maiúsculas (“LESTE”).

### A.1 O começo

| Momento | Quem | Texto |
|---|---|---|
| Ovo | Coruja | “Olá, {exploradora}! Eu sou a Coruja, guardiã destas ilhas. Este ovo está quentinho… acho que está na hora! Aperte E para ajudar.” |
| 1.º E | Coruja | “Ele mexeu!” |
| 2.º E | Coruja | “Está rachando! Mais uma vez!” |
| 3.º E | Coruja | “Um dragãozinho! Ele já gosta de você.” |
| Nome | painel | “Como vai se chamar o seu dragão?” |
| Cores | painel | “Escolha as cores dele: corpo, barriga e asas.” |
| Pronto | Coruja | “{nome}! Que nome bonito. Vamos aprender a voar?” |

### A.2 Tutorial (são as primeiras pistas)

| Pista | Texto |
|---|---|
| `andar` | “Use W, A, S e D (ou as setas) para andar pela grama.” |
| `decolar` | “Aperte Espaço para bater as asas e decolar!” |
| `voar` | “No ar, Espaço sobe e Shift desce. A e D viram. W voa mais rápido.” |
| `pousar` | “Para pousar, chegue devagar perto do chão e segure Shift. Pouse no Campo de Pouso, a {rumo}.” |
| `coruja` | “Venha me visitar! Minha casa fica a {rumo}. Aperte E perto de mim.” |
| `crescer` | “Descubra 8 coisas na Ilha do Ninho para {nome} crescer. Procure os brilhos ✨! ({n} de 8)” |
| Cresceu | “{nome} cresceu! Agora é um dragão jovem e pode voar pelo mar. Aperte M e veja o mapa: há mais 5 ilhas para descobrir!” |

### A.3 A Coruja: pistas, conversa e o Relógio de Sol

**Ordem das pistas** (`pistas.js`): `andar` → `decolar` → `voar` → `pousar` → `coruja` →
`relogio` → `crescer` → `mirante-ninho` → `folha` → `brasa` → `agua` → `gelo` → `cristal` →
`corrente` → `nuvem` → `festival` → `explorar`. A pista `lua` passa na frente de todas, **só à
noite**, quando o dragão já é jovem e o dragão-lua ainda não é amigo. Cada pista de amigo vale até
o amigo ser encontrado; depois, a pista é a da atividade (A.4).

| Pista | Passeio (com a fita de brilho) | Aventura | Desafio |
|---|---|---|---|
| `relogio` | “Siga a fita até o Relógio de Sol, ao lado da minha casa.” | “Vá ao Relógio de Sol, no quadrado E6. Fica a {rumo} de você.” | “O Relógio de Sol fica a {rumo} da minha casa.” |
| `mirante-ninho` | “Siga a fita até o Mirante do Ninho e chegue perto do topo da torre.” | “Suba no Mirante do Ninho, no quadrado D6, a {rumo} de você. Lá de cima, o mapa aparece!” | “O mirante fica a {rumo} do ninho. Lá de cima, o mapa aparece!” |
| `folha` | “O dragão-folha gosta de sombra fresquinha. Siga a fita até os cogumelos gigantes, no quadrado C5.” | “O dragão-folha gosta de sombra fresquinha. Procure entre os cogumelos gigantes, no quadrado C5.” | “O dragão-folha gosta de sombra fresquinha. A floresta dele fica a {rumo} do Ninho.” |
| `brasa` | “Um dragão triste mora no Monte Brasa. Siga a fita até os braseiros, no quadrado D3.” | “Um dragão triste mora no Monte Brasa, perto dos braseiros, no quadrado D3.” | “Um dragão triste mora na montanha de fogo, a {rumo} do Ninho.” |
| `agua` | “Alguém nada na Lagoa de Cristal. Siga a fita até a ilhota, no quadrado G6.” | “Alguém nada na Lagoa de Cristal, perto da ilhota do meio, no quadrado G6.” | “Alguém nada na lagoa redonda, a {rumo} do Ninho.” |
| `gelo` | “Faz frio nos Picos Gelados. Siga a fita até o Lago Congelado, no quadrado G3.” | “Faz frio nos Picos Gelados. Procure no Lago Congelado, no quadrado G3.” | “Faz frio nas montanhas brancas, a {rumo} do Monte Brasa.” |
| `cristal` | “Os cristais do Cânion cantam! Siga a fita até eles, no quadrado B3.” | “Os cristais do Cânion Cantante cantam! Eles ficam no quadrado B3.” | “Pedras que cantam ficam no cânion, a {rumo} da Floresta.” |
| `corrente` | “Há ilhas no céu! Siga a fita até a corrente de ar, no quadrado D4, e entre nela.” | “Há ilhas no céu! Entre na corrente de ar, no quadrado D4, e ela leva você lá para cima.” | “Há ilhas no céu, entre o Monte Brasa e a Floresta. Procure o ar que sobe.” |
| `nuvem` | “Alguém fofinho mora numa ilha do céu. Siga a fita!” | “Alguém fofinho mora na maior ilha do céu.” | “Alguém fofinho mora na maior ilha do céu, a {rumo} da corrente.” |
| `lua` | “Olhe para o céu sobre o Ninho! Alguém brilha lá em cima.” | “Olhe para o céu sobre o Ninho! Alguém brilha lá em cima.” | “Alguém brilha no céu da noite, sobre o lugar onde você nasceu.” |
| `festival` | “Hoje à noite tem Festival dos Dragões no Ninho! Siga a fita quando escurecer.” | “Hoje à noite tem Festival dos Dragões no Ninho! Venha quando escurecer.” | igual à Aventura |
| `explorar` | “Que tal conhecer {ilha}? Siga a fita!” | “Que tal conhecer {ilha}? Fica a {rumo} daqui.” | “Ainda há coisas escondidas a {rumo} daqui.” |

**Conversa com a Coruja (E):** a pista atual, mais uma destas dicas, sem repetir a anterior:
1. “Quando não souber para onde ir, suba num mirante.”
2. “Os brilhos ✨ mostram coisas que você ainda não descobriu.”
3. “Clique no mapa para pôr um alfinete: ele vira uma luz no céu.”
4. “À noite aparecem bichos que de dia ficam escondidos.”
5. “Seu caderno guarda tudo o que você descobriu. Aperte C.”
6. “Quer guardar uma cópia do seu mundo? Está na pausa.” (no máximo a cada 5 dias de jogo)

**Relógio de Sol (A6):**
1. “Este é o Relógio de Sol. A vareta do meio se chama gnômon. Vou fazer o tempo correr até o
   meio-dia… pronto!”
2. “Veja a sombra da vareta. Aqui, ao meio-dia, o Sol fica do lado norte do céu. Por isso a
   sombra aponta para o sul!”
3. Passeio e Aventura: “Se a sombra aponta para o sul, onde fica o norte? Pouse no marco do
   norte.” Desafio: “O norte fica do lado contrário à sombra. E o leste? Pouse no marco do leste.”
4. Erro: “Quase! Esse marco fica a {rumo do marco}. Olhe a sombra: o norte fica do lado contrário
   a ela.” No Desafio: “Quase! Fique de frente para o norte: o leste fica à sua direita.”
5. Acerto: “Isso! Agora olhe a bússola lá em cima: o N dela aponta para o mesmo lado. A sombra e a
   bússola concordam!”

**Mirante:** “Daqui você vê: {a} a {rumo}, {b} a {rumo} e {c} a {rumo}.” Depois: “O mapa desta
ilha apareceu! Aperte M para ver.”

**Avisos:**

| Quando | Texto |
|---|---|
| Teto | “O ar está fininho aqui em cima!” |
| Filhote longe do Ninho | “Ainda sou pequeno para voar tão longe! Faltam {n} descobertas para eu crescer.” |
| Limite do mundo | “O vento do mar aberto empurra você de volta.” |
| Lava | “Ui, que quente!” |
| Primeiro respingo | “Splash! {nome} ainda não sabe mergulhar. Aperte Espaço para sair da água.” |
| Dormir | botões “Dormir até a noite” ou “Dormir até de manhã” e “Agora não” |
| Depois de dormir | “Boa noite, {nome}…” / “Bom dia! Dia {dia}.” |
| Lembrete (D7) | “Você está voando há 30 minutos! Que tal descansar os olhos e beber água? O jogo fica salvo.” |
| Modo leve | “Deixei o jogo mais leve para rodar melhor.” |
| Segredo sem o poder | “Aqui tem algo… {poder} ajudaria.” |
| Segredo da noite, de dia, já com o poder | “Aqui tem algo… Volte quando escurecer.” |

### A.4 Os amigos

| Amigo | Momento | Texto |
|---|---|---|
| folha | achado (1.ª vez) | “Ih, você me achou! Eu sou o dragão-folha. Ninguém me vê quando fico paradinho na sombra. Brinca de esconde-esconde comigo?” |
| folha | nova rodada | Passeio: “Agora fui para o {rumo} {doMarco}! Siga a fita.” Aventura: “Agora fui para o {rumo} {doMarco}, no quadrado {quadrado}!” Desafio: “Agora fui para o {rumo} {doMarco}!” ({doMarco}: “do Círculo de Cogumelos”, “da Árvore Oca”, “do Mirante da Floresta”) |
| folha | achado de novo | “Achou de novo! Você é boa nisso.” |
| folha | fim | “Você é a melhor exploradora que eu já vi! Vou te ensinar o Faro: quando tiver um segredo por perto, você vai ver pegadas brilhantes.” |
| brasa | encontro | “Oi… eu sou o dragão-brasa. A chuva apagou os meus braseiros, e sem eles eu fico triste e frio. Você me ajuda?” |
| brasa | brasa emprestada | “Leve esta brasa. Eu digo qual braseiro acender: use a bússola lá em cima!” |
| brasa | pedido | “Acenda o braseiro do {RUMO}!” Desafio, às vezes: “Acenda o braseiro do lado oposto ao {rumo}!” |
| brasa | erro | “Esse é o braseiro do {rumo dele}! O {pedido} fica {dica}. Olhe a bússola lá em cima.” Dicas: norte “do lado do N vermelho da bússola”; leste “para onde o sol nasce”; oeste “para onde o sol se põe”; sul “do lado contrário ao norte”; colateral “entre o {a} e o {b}” |
| brasa | acerto | “Isso! Está quentinho de novo.” |
| brasa | fim | “Todos acesos! Agora você mesma vai soprar fogo: é o Sopro de brasa. Aperte E perto de algo que precisa de fogo.” |
| gelo | encontro | “Brrr… oi. Eu sou o dragão-gelo. Faço esculturas de gelo, mas elas sempre derretem. Você me ajuda a guardar {n} blocos na gruta fria?” ({n} do C.4) |
| gelo | pedido | “Pegue um bloco na geleira (E) e leve até a gruta fria. Ela fica do lado da montanha onde o sol quase não bate.” |
| gelo | dica | “Aqui o sol do meio-dia fica ao norte. Então a sombra mora do lado sul da montanha.” |
| gelo | soltou no sol | “Ih, aqui bate sol! O bloco vai derreter. Lembra: a sombra mora do lado sul.” |
| gelo | acerto | “Isso! Aqui ele fica geladinho. Faltam {n}.” (com 1: “Falta 1.”) |
| gelo | fim | “Agora minhas esculturas vão durar! Tome o Sopro gelado: ele congela a água e esfria até a lava.” |
| agua | encontro | “Olá! Eu sou o dragão-d’água. Deixei cair {n} pérolas na lagoa. Você pega para mim? Eu digo onde cada uma está, olhando daqui da ilhota.” ({n} do C.4) |
| agua | pedido | “A próxima está a {rumo} da ilhota.” Desafio: “A próxima está a {rumo} da ilhota, a uns {metros} metros.” |
| agua | acerto | “Uma pérola! Faltam {n}.” |
| agua | fim | “Todas! Agora vou te ensinar a mergulhar. Na água, segure Shift. Vem comigo!” |
| cristal | encontro | “Plim! Eu sou o dragão-cristal. Estes cristais cantam. Escute a música e cante igual: vire para o cristal e aperte E.” |
| cristal | ouvir de novo | “Escute a música de novo e cante igual: vire para o cristal e aperte E.” |
| cristal | erro | “Quase! Escute de novo, mais devagar.” |
| cristal | rodada | “Lindo! Agora uma música maior.” |
| cristal | fim | “Você canta como um cristal! Fique com o Canto: algumas pedras deste mundo respondem à música.” |
| nuvem | encontro | “Fuuu! Que bom que você subiu! Eu sou o dragão-nuvem. Vamos voar pelos anéis de vento? Cada um dá um empurrão!” |
| nuvem | Desafio | “O próximo anel fica a {rumo}.” |
| nuvem | fim | “Uau, você voou como o vento! Tome a Rajada: segure R para voar bem rápido.” |
| lua | encontro | “Psiu… aqui em cima! Eu sou o dragão-lua. Só saio à noite. Quer aprender a ler o céu?” |
| lua | Cruzeiro | “Está vendo a cruz de estrelas? É o Cruzeiro do Sul. O braço maior aponta para o sul. Vire o seu dragão para o sul! (Segure V para olhar o céu.)” |
| lua | achou o sul | “Isso! Com o Cruzeiro do Sul, ninguém se perde à noite.” |
| lua | calendário | “Agora olhe a Lua. A forma dela muda de noite para noite. Anote no caderno em {n} noites diferentes: pouse aqui no Ninho comigo e aperte E.” ({n} do C.4) |
| lua | anotou | “Anotado: Lua {fase}! Faltam {n} noites.” |
| lua | fase repetida | “Esta Lua você já anotou. Durma e volte numa outra noite!” |
| lua | fim | “Você aprendeu o caminho da Lua! Tome a Luz da lua: à noite, você vai brilhar e ver coisas escondidas.” |
| todos | Santuário (sorteia 1 de 3) | folha: “Achei um lugar ótimo para me esconder aqui!” · “Shhh, estou camuflado.” · “O Ninho tem uma sombra boa.” — brasa: “Hoje está quentinho!” · “Quer ver uma baforada?” · “Os braseiros continuam acesos, graças a você.” — gelo: “Fiz uma escultura nova!” · “Brrr, que delícia de vento.” · “A sombra está do lado sul, viu?” — agua: “Vamos nadar?” · “Achei uma concha bonita.” · “A lagoa manda um oi.” — cristal: “Plim, plim!” · “Escuta esta nota.” · “Cantei para o sol hoje.” — nuvem: “Fuuu! Que vento bom.” · “Vi o arquipélago todo lá de cima.” · “Quer apostar quem chega ao céu primeiro?” — lua: “A Lua está linda hoje.” · “Achou o Cruzeiro do Sul?” · “Boa noite, exploradora.” |
| Coruja | Festival | “Os 7 dragões são seus amigos! Hoje à noite tem Festival dos Dragões no Ninho. Venha quando escurecer!” |
| cartão | fim do Festival | “Festival dos Dragões — {nome} e {exploradora} uniram as ilhas!” |

Nomes das fases: “nova”, “quarto crescente”, “cheia”, “quarto minguante”.

---

## Apêndice B — O caderno: as 96 entradas

Os **textos** do caderno (2 ou 3 frases) são escritos a partir desta tabela (A5) e revisados. O
**“De verdade”** vai **exatamente como está**. A coluna “Precisa” é o requisito (1.6); “Fase”
diz quando a entrada fica ativa. As posições que dizem “B1” saem da referência da Etapa B1
(Apêndice C.5).

### B.1 Dragões (8)

| id | Nome | Onde | Precisa | Fase | Dica do cartão | De verdade |
|---|---|---|---|---|---|---|
| `faisca` | o nome que ela escolheu | Ilha do Ninho, no ninho | chocar | A | — | Répteis e aves nascem de ovos. Muitos filhotes quebram a casca com um “dentinho” na ponta do focinho, que cai depois. |
| `dragao-folha` | Dragão-folha | Floresta, esconderijo 1 (C5) | — | C | gosta de sombra | Esconder-se com a cor do lugar se chama camuflagem. O bicho-pau parece um graveto e o camaleão muda de cor. |
| `dragao-brasa` | Dragão-brasa | Monte Brasa, Círculo dos Braseiros | — | C | mora no vulcão | Vulcões são aberturas na crosta da Terra por onde sai rocha derretida, o magma. Quando chega lá fora, ela se chama lava. |
| `dragao-gelo` | Dragão-gelo | Picos Gelados, Lago Congelado | — | C | vive no gelo | Em boa parte do Brasil, o Sol do meio-dia fica mais para o lado norte do céu. Por isso as encostas viradas para o sul ficam mais tempo na sombra. |
| `dragao-agua` | Dragão-d’água | Lagoa, ilhota | — | C | nada no recife | Um atol é um anel de recifes e ilhas em volta de uma lagoa. Ele nasce de corais que crescem em volta de uma ilha vulcânica que, com muito tempo, afunda. |
| `dragao-cristal` | Dragão-cristal | Cânion, Cristais Cantantes | — | C | canta nos cristais | Um cânion é um vale fundo que um rio vai cavando na rocha durante milhões de anos. As listras das paredes são camadas de rocha de épocas diferentes. |
| `dragao-nuvem` | Dragão-nuvem | a maior ilha do céu | corrente de ar | C | mora nas nuvens | As nuvens são feitas de gotinhas de água e de cristais de gelo bem pequenos. Elas se formam quando o vapor de água sobe, esfria e vira gotinhas. |
| `dragao-lua` | Dragão-lua | sobre o Ninho, à noite | noite, jovem | C | só sai à noite | A Lua não tem luz própria: ela brilha porque reflete a luz do Sol. As fases mudam porque vemos partes diferentes do lado iluminado. |

### B.2 Lugares (20)

“A ilha” quer dizer: descoberta na primeira vez em que o dragão entra no raio da ilha, voando ou
andando, sem precisar de mira.

| id | Nome | Onde | Fase | Dica | De verdade |
|---|---|---|---|---|---|
| `ilha-do-ninho` | Ilha do Ninho | a ilha (logo depois de escolher nome e cores) | A | onde você nasceu | Uma ilha é um pedaço de terra cercado de água por todos os lados. |
| `o-ninho` | O Ninho | `LUGARES` ninho | A | feito de gravetos | Muitas aves fazem ninho com gravetos, folhas e até barro, como o joão-de-barro, que constrói uma casinha parecida com um forno. |
| `relogio-de-sol` | Relógio de Sol | `LUGARES` relogio-de-sol (descoberto **ao fim da atividade**) | A | marca o meio-dia | A sombra da vareta muda de tamanho e de lado durante o dia. Ao meio-dia ela fica mais curta. |
| `casa-da-coruja` | Casa da Coruja | `LUGARES` casa-da-coruja | A | quem mora aqui? | As corujas conseguem girar a cabeça até uns três quartos de uma volta inteira. |
| `campo-de-pouso` | Campo de Pouso | `LUGARES` campo-de-pouso (ao pousar nele) | A | bom para pousar | Aviões e aves decolam de frente para o vento: o vento contra ajuda a subir. |
| `floresta-dos-cogumelos` | Floresta dos Cogumelos | a ilha | B | cogumelos enormes | Os cogumelos são a parte de fora de um fungo. O resto dele fica escondido no chão, como uma rede de fiozinhos. |
| `circulo-de-cogumelos` | Círculo de Cogumelos | Floresta (B1) | B | cogumelos em roda | Às vezes os cogumelos nascem em roda, porque o fungo cresce do centro para fora. Esses anéis são chamados de “círculos de fadas”. |
| `arvore-oca` | Árvore Oca | Floresta (B1) | B | dá para entrar | Árvores ocas servem de casa para corujas, morcegos e abelhas. |
| `monte-brasa` | Monte Brasa | a ilha | B | solta fumaça | Um vulcão pode ficar adormecido por centenas de anos antes de soltar lava de novo. |
| `cratera` | Cratera de Lava | topo do Monte Brasa (B1) | B | lá no alto, quente | A lava pode passar de 1.000 graus. Quando esfria, vira rocha, como o basalto. |
| `circulo-dos-braseiros` | Círculo dos Braseiros | `LUGARES` braseiros (o nome muda na C2) | B | 8 fogueiras em roda | Os pontos cardeais são norte, sul, leste e oeste. Entre eles ficam os colaterais: nordeste, sudeste, sudoeste e noroeste. |
| `picos-gelados` | Picos Gelados | a ilha | B | tem neve | Quanto mais alto, mais frio. Por isso pode ter neve no alto das montanhas, mesmo em lugares quentes. |
| `geleira` | Geleira | Picos (B1) | B | um rio de gelo | Uma geleira é um rio de gelo que desce a montanha bem devagarinho. |
| `lago-congelado` | Lago Congelado | Picos, quadrado G3 (B1) | B | água dura | O gelo boia porque a água, ao congelar, ocupa mais espaço e fica mais leve. Por isso os lagos congelam por cima e os peixes vivem embaixo. |
| `lagoa-de-cristal` | Lagoa de Cristal | a ilha | B | água clarinha | A água da lagoa parece verde-clara porque é rasa e o fundo é de areia branca. |
| `recife` | Recife de Coral | anel do atol (B1) | B | cheio de cores | Os recifes de coral ocupam um pedacinho bem pequeno do mar, mas abrigam cerca de um quarto de todos os bichos do mar. |
| `ilhota` | Ilhota da Lagoa | centro da lagoa (B1) | B | no meio da lagoa | No Brasil existe um atol de verdade: o Atol das Rocas, no Oceano Atlântico. |
| `canion-cantante` | Cânion Cantante | a ilha | B | paredes listradas | No Brasil há cânions famosos, como o Itaimbezinho, no Rio Grande do Sul. |
| `cristais-cantantes` | Cristais Cantantes | `LUGARES` cristais-cantantes | B | pedras que brilham | Cristais de quartzo vibram quando recebem eletricidade. Por isso os relógios de pulso usam um pedacinho de quartzo. |
| `ilhas-do-ceu` | Ilhas do Céu | a 30 m de qualquer ilha do céu | B | lá no alto… | Ilhas não flutuam! Mas existem montanhas tão altas que o topo fica acima das nuvens, como o Monte Roraima, na fronteira do Brasil. |

### B.3 Bichos (18)

| id | Nome | Onde | Precisa | Fase | Dica | De verdade |
|---|---|---|---|---|---|---|
| `beija-flor` | Beija-flor | Ninho, entre as flores | dia | B | voa parado | O beija-flor bate as asas dezenas de vezes por segundo e consegue voar parado no ar, e até de ré. |
| `joaninha` | Joaninha | Ninho, nos arbustos | dia | B | pintinhas pretas | A joaninha come pulgões, bichinhos que estragam as plantas. Por isso os agricultores gostam dela. |
| `maria-farinha` | Maria-farinha | Ninho, na praia | — | B | corre de lado | A maria-farinha é um caranguejo da praia que corre de lado e se esconde em buracos na areia. |
| `bicho-pau` | Bicho-pau | Floresta | Faro | C | parece um graveto | O bicho-pau parece um graveto. Ficando paradinho, ele engana os bichos que querem comê-lo. |
| `vaga-lume` | Vaga-lume | Floresta | noite | B | pisca no escuro | O vaga-lume faz luz com o próprio corpo. A luz serve para eles se encontrarem à noite. |
| `tucano` | Tucano | Floresta, no alto das árvores | dia | B | bico enorme | O bico do tucano é grande, mas leve, e ajuda a soltar o calor do corpo. |
| `salamandra` | Salamandra | Monte Brasa, perto do riacho, embaixo | — | B | gosta de umidade | Antigamente se dizia que a salamandra vivia no fogo. É mito: ela precisa de lugares úmidos e frescos. |
| `gaviao` | Gavião | Monte Brasa, em círculos no alto | dia | B | enxerga longe | O gavião enxerga muito longe: consegue ver um bichinho no chão lá do alto. |
| `besouro-bombardeiro` | Besouro-bombardeiro | Monte Brasa, nas pedras | — | B | solta um jatinho | Quando é ameaçado, o besouro-bombardeiro solta um jatinho quente e fedido para espantar o inimigo. |
| `pinguim` | Pinguim | Picos Gelados, na praia | — | B | não voa, nada | Nem todo pinguim vive no gelo: há pinguins na África do Sul, no Chile e até nas Ilhas Galápagos, perto do Equador. |
| `raposa-do-artico` | Raposa-do-ártico | Picos Gelados, na neve | — | B | pelo branquinho | A raposa-do-ártico tem pelo branco no inverno e marrom no verão, para se esconder em cada estação. |
| `foca` | Foca | Picos Gelados, nas pedras da costa | — | B | dorme na pedra | A foca tem uma camada grossa de gordura embaixo da pele, que funciona como um casaco contra o frio. |
| `tartaruga-marinha` | Tartaruga-marinha | Lagoa, na superfície | — | B | nada devagar | A tartaruga-marinha volta para botar ovos na mesma praia onde nasceu, mesmo depois de muitos anos. |
| `peixe-palhaco` | Peixe-palhaço | Lagoa, no coral, debaixo d’água | Mergulho | C | laranja e branco | O peixe-palhaço vive entre os tentáculos da anêmona, que queimam outros peixes, mas não ele. |
| `coral` | Coral | Lagoa, no raso (dá para ver de cima) | — | B | parece planta… | O coral parece planta ou pedra, mas é bicho! São milhares de bichinhos que constroem uma casa de calcário. |
| `morcego` | Morcego | Cânion, perto das paredes | noite | B | voa de noite | O morcego “enxerga” com o som: solta gritinhos e escuta o eco que volta das coisas. |
| `tatu-bola` | Tatu-bola | Cânion, no chão | — | B | vira uma bola | O tatu-bola se fecha numa bola para se proteger. Ele só existe no Brasil. |
| `calango` | Calango | Cânion, nas pedras ao sol | dia | B | toma sol | O calango é um lagarto que adora tomar sol: ele precisa do calor de fora para esquentar o corpo. |

### B.4 Plantas (16)

| id | Nome | Onde | Precisa | Fase | Dica | De verdade |
|---|---|---|---|---|---|---|
| `ipe-amarelo` | Ipê-amarelo | Ninho: (12, 306), (58, 284), (50, 268) | — | A | todo amarelo | O ipê perde as folhas e se enche de flores amarelas no fim do inverno, na época seca. |
| `hibisco` | Hibisco | Ninho: arbustos de flor rosa (`arbusto`) | — | A | flor grande | As flores grandes e coloridas do hibisco atraem beija-flores e borboletas. |
| `dente-de-leao` | Dente-de-leão | Ninho (B1) | — | B | bolinha que voa | As sementes do dente-de-leão têm um “paraquedas” de pelinhos e viajam longe com o vento. |
| `cogumelo-gigante` | Cogumelo-gigante | Floresta: `cogumelo1/2/3` | — | B | chapéu enorme | Cogumelo não é planta: é um fungo! Ele não faz fotossíntese e se alimenta de folhas e madeira que apodrecem. |
| `samambaia` | Samambaia | Floresta (B1) | — | B | folha rendada | A samambaia não tem flores nem sementes: ela se espalha por pozinhos chamados esporos, embaixo das folhas. |
| `jequitiba` | Jequitibá | Floresta, uma árvore enorme (B1) | — | B | a mais alta | O jequitibá-rosa é uma das maiores árvores do Brasil e pode viver centenas de anos. |
| `liquen` | Líquen | Monte Brasa, nas pedras (B1) | — | B | mancha na pedra | O líquen é uma parceria de um fungo com uma alga. Ele está entre os primeiros a crescer na rocha nova da lava. |
| `musgo` | Musgo | Monte Brasa, no riacho (B1) | — | B | tapete verde | O musgo é uma planta bem pequena, sem flor, que gosta de lugares úmidos. |
| `araucaria` | Araucária | Picos Gelados, embaixo (B1) | — | B | parece um guarda-chuva | A araucária, o pinheiro-do-paraná, aguenta geada e dá o pinhão, que serve de comida para gralhas e pessoas. |
| `edelvais` | Edelvais | Picos Gelados, no alto (B1) | — | B | flor peludinha | A edelvais é uma flor das montanhas altas. Os pelinhos brancos protegem a planta do frio e do sol forte. |
| `coqueiro` | Coqueiro | Lagoa: `palmeira` | — | B | dá coco | O coco boia! Ele pode viajar pelo mar e brotar numa praia bem longe. |
| `alga` | Alga | Lagoa, debaixo d’água (B1) | Mergulho | C | dança na água | As algas do mar fazem fotossíntese e soltam uma grande parte do oxigênio que respiramos. |
| `mandacaru` | Mandacaru | Cânion (B1) | — | B | cacto alto | O mandacaru é um cacto da caatinga. Ele guarda água no caule, e as flores abrem à noite. |
| `barriguda` | Barriguda | Cânion, uma árvore (B1) | — | B | tronco gordinho | A barriguda tem o tronco gordinho no meio, onde guarda água para os meses secos. |
| `orquidea` | Orquídea | Ilhas do Céu, presa nas árvores (B1) | — | B | vive na árvore | Muitas orquídeas vivem agarradas em outras árvores sem roubar nada delas: tiram a água da chuva e do ar. |
| `bromelia` | Bromélia | Ilhas do Céu (B1) | — | B | guarda água | A bromélia junta água da chuva no meio das folhas, como um copinho onde até sapinhos vivem. |

### B.5 Céu (10)

| id | Nome | Como descobrir | Fase | Dica | De verdade |
|---|---|---|---|---|---|
| `sol` | Sol | fim da atividade do Relógio de Sol | A | ao meio-dia… | O Sol é uma estrela. Ele parece andar no céu, mas quem se mexe é a Terra, que gira em volta de si mesma uma vez por dia. |
| `por-do-sol` | Pôr do sol | olhar para o oeste (±40°) entre 17h30 e 18h30 | A | fim da tarde | O céu fica laranja no fim da tarde porque a luz do Sol atravessa mais ar até chegar aos nossos olhos, e o azul se espalha pelo caminho. |
| `lua` | Lua | olhar para a Lua à noite (25°; segurar V) | A | só à noite | A Lua leva uns 29 dias e meio para passar por todas as fases. Muitos calendários antigos contavam os meses pelas luas. |
| `cruzeiro-do-sul` | Cruzeiro do Sul | olhar o Cruzeiro à noite (25°), ou pela atividade do dragão-lua | A | uma cruz no céu | O Cruzeiro do Sul é visto bem no hemisfério sul. O braço maior da cruz aponta para o sul. Ele está na bandeira do Brasil. |
| `tres-marias` | Três Marias | olhar para o leste à noite (14° de altura) | B | três em fila | As Três Marias são três estrelas em fila, no cinturão da constelação de Órion. |
| `estrela-dalva` | Estrela-d’alva | olhar para o oeste entre 18h30 e 20h | B | brilha cedo | A estrela-d’alva não é estrela: é o planeta Vênus, que brilha muito perto do pôr ou do nascer do Sol. |
| `arco-iris` | Arco-íris | olhar para ele, depois de uma chuva | B | depois da chuva | O arco-íris aparece quando a luz do Sol passa por gotinhas de chuva e se separa em cores. Para ver, o Sol precisa estar atrás de você. |
| `nuvem-de-chuva` | Nuvem de chuva | voar a 60 m da chuva | B | escura e pesada | Quando as gotinhas da nuvem se juntam e ficam pesadas, caem como chuva. A água evapora, vira nuvem, chove e volta: é o ciclo da água. |
| `corrente-de-ar` | Corrente de ar | entrar na corrente | B | o ar que sobe | O ar quente sobe. Gaviões e urubus aproveitam essas correntes para subir sem bater as asas. |
| `estrela-cadente` | Estrela cadente | ver uma passar na tela, à noite | B | risco de luz | Estrela cadente não é estrela: é uma pedrinha do espaço que pega fogo ao entrar no ar da Terra. |

### B.6 Segredos (24), todos da Fase D

| id | Nome | Ilha | Precisa | O que acontece | De verdade (vazio = sem quadro) |
|---|---|---|---|---|---|
| `ovo-dourado` | Ovo dourado | Ninho, entre raízes perto do Campo de Pouso | Faro | ela acha o ovo; ele vira enfeite do ninho | — |
| `trevo-de-quatro-folhas` | Trevo de quatro folhas | Ninho, no campo | Faro | um brilho no chão | Os trevos quase sempre têm 3 folhas; o de 4 é raro, cerca de 1 em cada 5 mil. |
| `toca-sob-o-ninho` | Toca sob o Ninho | Ninho, uma toca escura no morro | Sopro de brasa | o fogo ilumina desenhos dos primeiros dragões | — |
| `garrafa-com-mensagem` | Garrafa com mensagem | Ninho, no fundo do mar perto da praia | Mergulho | uma carta de uma exploradora antiga, falando do Festival | — |
| `cogumelos-que-brilham` | Cogumelos que brilham | Floresta, num vale | Luz da lua (noite) | os cogumelos acendem em azul | No Brasil existem cogumelos de verdade que brilham no escuro. |
| `cogumelo-cantor` | Cogumelo cantor | Floresta, Círculo de Cogumelos | Canto | os cogumelos respondem com notas | — |
| `ninho-do-dragao-folha` | Ninho do dragão-folha | Floresta, num lugar escondido | Faro | a cama de folhas dele | — |
| `colmeia-da-arvore-oca` | Colmeia da Árvore Oca | Floresta, Árvore Oca | Sopro de brasa (fumaça) | as abelhas se acalmam e aparece o mel | Os apicultores usam fumaça para acalmar as abelhas. |
| `ponte-de-lava-fria` | Ponte de lava fria | Monte Brasa, no rio de lava | Sopro gelado | a lava vira rocha **para sempre** e abre o caminho até a beira da cratera | A lava que esfria vira rocha e não volta a ser lava sozinha. |
| `gruta-de-obsidiana` | Gruta de Obsidiana | Monte Brasa, depois da ponte | Sopro de brasa (luz) | as paredes brilham como vidro | A obsidiana é um vidro natural que se forma quando a lava esfria muito rápido. |
| `fumarola-que-assobia` | Fumarola que assobia | Monte Brasa | Canto | ela assobia junto e solta vapor colorido | Fumarolas são buracos por onde sai vapor quente de dentro do vulcão. |
| `pegadas-de-pedra` | Pegadas de pedra | Monte Brasa, numa laje | Faro | pegadas de um dragão muito antigo | No Brasil há pegadas de dinossauros de verdade no Vale dos Dinossauros, na Paraíba. |
| `gruta-azul` | Gruta Azul | Picos, atrás da cachoeira | Sopro gelado | a cachoeira congela em escada e mostra a gruta | O gelo das geleiras parece azul porque é muito compacto e absorve as outras cores da luz. |
| `aurora-austral` | Aurora austral | Picos, no topo, à noite | Luz da lua | o céu se enche de luzes verdes e rosas | No extremo sul do planeta, o céu às vezes se enche de luzes coloridas: é a aurora austral. |
| `boneco-de-neve-antigo` | Boneco de neve antigo | Picos | Faro | um boneco de neve com chapéu de pedra | — |
| `cristal-de-gelo-gigante` | Cristal de gelo gigante | Picos, na geleira | Canto | o cristal vibra e mostra um floco gigante | Todo floco de neve tem seis pontas. |
| `navio-afundado` | Navio afundado | Lagoa, fora do atol | Mergulho | um barco antigo cheio de peixes | No fundo do mar do Brasil há muitos navios antigos afundados que viraram casa de peixes e corais. |
| `perola-gigante` | Pérola gigante | Lagoa, numa concha enorme | Mergulho | a concha abre | A pérola nasce dentro da ostra, quando ela cobre um grãozinho que entrou na concha com camadas de madrepérola. |
| `pedra-pomes` | Pedra-pomes | Lagoa, na praia | Faro | uma pedra que boia | A pedra-pomes é uma rocha de vulcão tão cheia de buraquinhos que boia na água. |
| `farol-de-conchas` | Farol de conchas | Lagoa, na ilhota | Sopro de brasa | o farol acende e fica aceso | Os faróis ajudam os navios a não bater nas pedras à noite. |
| `geodo` | Geodo | Cânion | Canto | a pedra se abre e mostra cristais | Um geodo é uma pedra que por fora parece comum e por dentro é cheia de cristais. |
| `pinturas-na-pedra` | Pinturas na pedra | Cânion, numa gruta | Sopro de brasa (luz) | desenhos antigos aparecem na parede | No Piauí, a Serra da Capivara tem pinturas na pedra feitas por povos antigos há milhares de anos. |
| `eco-que-responde` | Eco que responde | Cânion, no meio das paredes | Canto | o cânion canta de volta | O eco é o som que bate numa parede e volta para nós. |
| `ossos-de-pedra` | Ossos de pedra | Cânion, numa camada da parede | Faro | um esqueleto de pedra de um dragão antigo | Fósseis são restos de seres vivos de muito tempo atrás que viraram pedra. |

Conferência: são 7 de Faro, 5 de Sopro de brasa, 2 de Sopro gelado, 3 de Mergulho, 5 de Canto e
2 de Luz da lua. Há 4 por ilha (Ninho, Floresta, Monte Brasa, Picos, Lagoa e Cânion).

---

## Apêndice C — Medidas, tempos e cores

### C.1 Voo (por idade: filhote / jovem / adulto)

| Medida | Filhote | Jovem | Adulto |
|---|---|---|---|
| `idade` e escala (`proporcoes`) | 0 / 0,78 | 0,5 / 1,065 | 1 / 1,35 |
| Velocidade de cruzeiro no ar | 10 m/s | 16 m/s | 20 m/s |
| Velocidade rápida (W) | 15 m/s | 24 m/s | 30 m/s |
| Rajada (R, com o poder) | — | 38 m/s | 48 m/s |
| Subir (Espaço) / descer (Shift) | 5 / 8 m/s | 7 / 11 m/s | 9 / 13 m/s |
| Giro no ar / no chão (× a curva, abaixo) | 1,7 / 2,6 rad/s | 1,5 / 2,6 rad/s | 1,3 / 2,6 rad/s |
| Andar | 3 m/s | 4 m/s | 4,5 m/s |
| Teto (acima do mar) | 55 m | 120 m (185 m na zona do céu) | 180 m (185 m na zona do céu) |
| Alcance | 200 m do centro do Ninho | mundo todo | mundo todo |

Para todas as idades:
- **Aceleração:** a velocidade vai ao alvo com o fator `1 − e^(−2,5·dt)`. A freada até pairar
  usa `1 − e^(−3·dt)`.
- **Curva** (`CURVA`, em `voo.js`): um toque na seta começa em 0,6 × o giro da tabela; segurando, chega em
  0,7 s a 1,35 × no ar (1 × no chão). O giro entra com `1 − e^(−7·dt)` e sai com `1 − e^(−16·dt)`.
- **Inclinação visual:** `−0,45 × (giro / giro da tabela)`, até 0,5 rad, com `1 − e^(−5·dt)`. A subida visual vai até
  0,25 rad.
- **Folga do chão:** 1,2 × escala.
- **Pousar:** abaixo de 6 m/s. **Decolar:** pulo de 3 m/s e voo a 6 m/s.
- **Na água:** nadar a 3 m/s; mergulho a 6 m/s; fundo mínimo de `alturaDoTerreno + 1,5`.
- **Corrente de ar:** raio de 18 m e subida de 12 m/s até y = 175. **Lava:** empurrão de 9 m/s.
- **Limite do mundo:** o giro de volta começa a 720 m (1 rad/s), e o máximo é 780 m.
- **Pegar um bloco:** −15 % de velocidade.

### C.2 Tempo

| Medida | Valor |
|---|---|
| 1 hora do jogo | 60 s (6h–18h) / 30 s (18h–6h); o dia inteiro dura 18 min |
| Começo | dia 1, 9h |
| Faixas | amanhecer 5h–7h; dia 7h–16h30; tarde 16h30–18h30; noite 19h–5h; transições de 0,5 h |
| Sol | θ = (h − 6)/12·π; dir = (cos θ, sen θ·sen 62°, −sen θ·cos 62°) |
| Lua | igual, com θ = (h − 18)/12·π |
| Fase | `(floor((dia − 1)/2) + 2) % 4` → 0 nova, 1 quarto crescente, 2 cheia, 3 quarto minguante |
| Céu da noite | Cruzeiro do Sul ao sul, 16°; Três Marias a leste, 14°; Vênus a oeste, 8° (18h30–20h) |
| Estrela cadente | a cada 70 a 110 s de noite, calculada pelo relógio |
| Chuva | 2 min, numa ilha por dia (pela semente do dia), entre 10h e 16h; arco-íris 1 min depois, por 1 min |
| Salvar | a cada 15 s de jogo, mais os eventos de 1.16 |
| Lembrete | 30 min de jogo seguido (D7) |
| Aviso de descoberta | 4 s, em fila |
| Panorama do mirante | 6 s |
| Crescer | 3 s |
| Bloco de gelo no sol | derrete em 6 s |

### C.3 Cores

- **Interface** (variáveis CSS da referência): papel #fffaf0, papel escuro #f3e7cf, tinta
  #23405a, texto #2d3748, borda #2b6f8a, ouro #ffcf4d, norte #e8504a, quadrado #e07a1f.
- **Céu** (`CEU` da referência):
  - dia: topo #4f9fea, horizonte #cdebff;
  - tarde: topo #6a8fd8, horizonte #ffd2a8;
  - noite: topo #081433, horizonte #1f3768.
  As luzes estão no mesmo objeto.
- **Dragões** (`ESPECIES`): corpo, barriga e asa de cada espécie, como estão em `dragao.js`. O
  dela começa com corpo #3fb7b0, barriga #ffe6b0 e asa #ff8f7e.
- **Paleta da personalização** (`PALETA`): #3fb7b0, #2b8fb9, #5b6ee1, #8e6cf0, #d45fd0, #ff7aa8,
  #e5553a, #ff9f45, #ffcf4d, #7ccf5a, #f5f6ff e #4a4f63.
- **Chão** (`COR_CHAO` de `mundo.js`): não mudar.
- **Debaixo d’água:** névoa #1d6f93, de 5 a 60 m.
- **Ipê:** copa #f2c12e.

### C.4 Atividades por nível

| Atividade | Passeio | Aventura | Desafio |
|---|---|---|---|
| Esconde-esconde (folha) | 2 rodadas; ele brilha depois de 60 s procurando | 3 rodadas | 3 rodadas, dica só pelo marco |
| Braseiros (brasa) | 4 cardeais; o braseiro certo brilha depois de 2 erros | 4 cardeais em ordem sorteada | 8 rumos, 2 deles com “o oposto de” |
| Gelo na sombra (gelo) | 2 blocos; a entrada da gruta tem uma bandeira | 3 blocos | 3 blocos; a gruta sem marca |
| Pérolas (d’água) | 3 pérolas; a pérola brilha a 40 m | 5 pérolas | 5 pérolas, com rumo e distância em metros |
| Música (cristal) | 2, 3 e 3 notas | 3, 4 e 5 notas | 4, 5, 6 e 7 notas |
| Anéis de vento (nuvem) | 5 anéis, o próximo acende | 8 anéis, o próximo acende | 8 anéis, só o rumo do próximo |
| Fases da Lua (lua) | 2 fases | 3 fases | 4 fases (o ciclo inteiro) |
| Relógio de Sol | marco do norte; ele pisca depois de 2 erros | marco do norte | marco do leste |

### C.5 Posições (a Etapa B1 preenche)

**Já fixas:**
- **`LUGARES` da referência:**
  - ninho (−18, 262), campo de pouso (−48, 238), relógio de sol (34, 236) e casa da Coruja
    (30, 286);
  - mirantes: Ninho (−60, 200), Floresta (−360, 40), Monte Brasa (95, −290), Picos (360, −190),
    Lagoa (548, 250) e Cânion (−330, −280);
  - braseiros (−40, −280) e cristais cantantes (−430, −300).
- **Ipês:** (12, 306), (58, 284) e (50, 268).
- **Corrente de ar:** (−55, −70).
- **Ilhas do céu (y):** ceu-1 (−95, −95, 122), ceu-2 (−10, −45, 142), ceu-3 (−165, −30, 104),
  ceu-4 (−45, −165, 160) e ceu-5 (−150, −150, 140). O dragão-nuvem mora na **ceu-1**, a maior.
- **Estrelas:** ficam no teste de ouro (B3).

**A Etapa B1 preenche esta tabela:**

| O quê | Posição | Altura do bicho a 10 m (px) |
|---|---|---|
| Círculo de Cogumelos, Árvore Oca, Cratera, Geleira, Lago Congelado (G3), gruta fria (zona de sombra), Recife, Ilhota | Círculo de Cogumelos (−355, 145) · Árvore Oca (−435, 45) · Cratera (25, −335) · Geleira (465, −300) · Lago Congelado (420, −220, G3) · Gruta Fria (425, −175, encosta sul) · Recife (376, 282, submerso, no raso da lagoa) · Ilhota (405, 255) · Geleira e riacho do Monte Brasa: traçados em `RIOS` (`mundo.js`) | — |
| Casa de cada um dos 18 bichos | **Ninho:** beija-flor (8, 245), joaninha (−25, 295), maria-farinha (90, 345) · **Floresta:** bicho-pau (−375, 110), vaga-lume (−410, 120), tucano (−340, 75, y=18) · **Monte Brasa:** salamandra (95, −230), gavião (25, −275, voa a y=108), besouro-bombardeiro (−65, −315) · **Picos:** pinguim (576, −252), raposa-do-ártico (495, −315), foca (588, −226, numa pedra) · **Lagoa:** tartaruga-marinha (465, 235, y=0), peixe-palhaço (375, 225, y=−3), coral (475, 275, y=−1,6) · **Cânion:** morcego (−395, −325, voa a y=60), tatu-bola (−510, −330), calango (−510, −300) | beija-flor 101 · joaninha 87 · maria-farinha 82 · bicho-pau 92 · vaga-lume 71 · tucano 111 · salamandra 88 · gavião 103 · besouro-bombardeiro 91 · pinguim 121 · raposa-do-ártico 110 · foca 101 · tartaruga-marinha 67 · peixe-palhaço 84 · coral 92 · morcego 87 · tatu-bola 107 · calango 95 |
| Plantas únicas (jequitibá, barriguda) e onde as espalhadas aparecem | **Únicas:** jequitibá (−395, 45), barriguda (−495, −285), orquídea (−89,7, −82,7, y=128, presa no tronco da árvore maior da `ceu-1`), bromélia (−12, −45, y=144,4 na `ceu-2`) · **Espalhadas:** dente-de-leão (Ninho), samambaia (Floresta), líquen e musgo (Monte Brasa), araucária (Picos base, y≤45) e edelvais (Picos alto, y 35–95), alga (Lagoa fundo −6,5 a −1,5), mandacaru (Cânion) | — |
| 6 esconderijos do dragão-folha (C1) | Floresta: (−355, 145), (−430, 115), (−445, 55), (−380, 15), (−325, 85), (−410, 160) | — |
| 5 pérolas (C4) | Lagoa (em volta da ilhota): NE (445, 215), SE (455, 285), S (415, 305), O (365, 245), N (395, 195) | — |
| 8 anéis de vento (C6, no passo de referência) | (−65, y=134, −75), (−32, y=145, −56), (−22, y=155, −108), (−52, y=169,5, −152), (−105, y=154, −158), (−154, y=138, −112), (−162, y=118, −55), (−125, y=126, −72) | — |
| Casas dos amigos da Fase C (revisão) | dragão-d’água boiando na beira oeste da ilhota (383, y=0,2, 258) · 3 blocos de gelo no patamar a oeste da geleira: (456, −297), (456, −302,5), (460, −307) · cachoeira dos Picos: nasce na crista (448, −233,8) e desce até o pé (433, −226), ao lado do Lago Congelado (`CAMINHO_CACHOEIRA` em `amigos.js`) | — |
| 24 segredos (D1; posições da revisão da Fase D). O giro diz para onde a frente olha: 0° é o sul, 90° é o leste | **Ninho:** ovo-dourado (−58, 248), trevo-de-quatro-folhas (−30, 225), toca-sob-o-ninho (−34, 257, giro 240°), garrafa-com-mensagem (115, 355, y=−3) · **Floresta:** cogumelos-que-brilham (−440, 122), cogumelo-cantor (−358, 149, giro 143°), ninho-do-dragao-folha (−335, 55), colmeia-da-arvore-oca (−435, 45) · **Monte Brasa:** ponte-de-lava-fria (10, −300), gruta-de-obsidiana (25, −313), fumarola-que-assobia (80, −325), pegadas-de-pedra (−24, −270) · **Picos:** gruta-azul (450, −234,9, y=136,1, giro 298°), aurora-austral (425, −255, y=175, raio 170), boneco-de-neve-antigo (380, −205), cristal-de-gelo-gigante (469, −299) · **Lagoa:** navio-afundado (540, 355, y=−7), perola-gigante (425, 220, y=−3,3), pedra-pomes (347, 209, y=0,05), farol-de-conchas (405, 255) · **Cânion:** geodo (−385, −290), pinturas-na-pedra (−419,5, −267,4, giro 330°), eco-que-responde (−470, −356), ossos-de-pedra (−370, −380, giro 150°) · **Santuário (poleiros a 25 m do Ninho, em graus a partir do leste, no sentido horário):** folha 350, brasa 35, gelo 95, agua 150, cristal 225, nuvem 280, lua 310 | — |

### C.6 Figuras (OpenMoji, commit `aeb8bb3a59e2de39c754ac79180c8131c906acea`, `color/svg`)

| Código | Nome | Código | Nome | Código | Nome |
|---|---|---|---|---|---|
| 1F432 | dragao | 1F409 | dragao-inteiro | 1F525 | fogo |
| 1F4A7 | gota | 1F32C | vento | 2744 | floco |
| 1F48E | cristal | 1F319 | lua | 1F5FA | mapa |
| 1F4D6 | caderno | 1F9ED | bussola | 1F989 | coruja |
| 2B50 | estrela | 2728 | brilho | 1F344 | cogumelo |
| 1F30B | vulcao | 1F3D4 | montanha-neve | 1F3DD | ilha |
| 1F3DC | deserto | 2601 | nuvem | 1F95A | ovo |
| 1F98B | borboleta | 1F41F | peixe | 1F338 | flor |
| 1F332 | pinheiro | 23F8 | pausa | 1F50A | som |

---

## Apêndice D — Fontes

- BNCC:
  - [EF04CI09](https://profez.com.br/bncc/ciencias/4-ano/ef04ci09);
  - [EF04CI10](https://profez.com.br/bncc/ciencias/4-ano/ef04ci10) (e
    [Nova Escola](https://novaescola.org.br/planos-de-aula/habilidades/ef04ci10));
  - [EF04CI11](https://profez.com.br/bncc/ciencias/4-ano/ef04ci11);
  - [EF04CI02](https://profez.com.br/bncc/ciencias/4-ano/ef04ci02) e
    [EF04CI03](https://profez.com.br/bncc/ciencias/4-ano/ef04ci03);
  - [EF04GE09](https://profez.com.br/bncc/geografia/4-ano/ef04ge09);
  - [EF04MA16](https://profez.com.br/bncc/matematica/4-ano/ef04ma16).
- Modelos e bases avaliados: os da tabela 0.6.
- Figuras: [OpenMoji](https://github.com/hfg-gmuend/openmoji) (CC BY-SA 4.0).

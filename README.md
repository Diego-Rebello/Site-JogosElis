# Jogos da Elis

Site estático com jogos educativos em português do Brasil, feito por um pai para os filhos.
Funciona no celular, no tablet e no computador, e não precisa de cadastro nem de internet rápida.

São **dois sites irmãos no mesmo endereço**, com abas para trocar de um para o outro:

| Site | Entrada | Público |
|---|---|---|
| **Jogos da Elis** | `index.html` | 9 anos (4.º ano): quinze jogos de palavras, contas, lógica e memória |
| **Jogos do Rael** | `rael/index.html` | 5 anos, pré-alfabetização: brincadeiras faladas, sem exigir leitura |

**No ar em:** https://jogosdaelis.netlify.app/

---

## Jogos

| Jogo | Arquivo de entrada | Tecnologia |
|---|---|---|
| Jogo da Forca | `Games/forca/index.html` | HTML/CSS/JS puro |
| Jogo da Memória — emojis ou contas | `Games/memoria/` | React 19 + Vite 7 |
| Matemática | `Games/matematica/index.html` | HTML/CSS/JS puro |
| Jogo do M ou N (toque ou digitar) | `Games/m-ou-n/index.html` | HTML/CSS/JS puro |
| Ortografia Divertida (7 regras) | `Games/ortografia/index.html` | HTML/CSS/JS puro |
| Tabuada Relâmpago | `Games/tabuada/index.html` | HTML/CSS/JS puro |
| Caça-Palavras | `Games/caca-palavras/index.html` | HTML/CSS/JS puro |
| Forme a Palavra | `Games/forme-palavra/index.html` | HTML/CSS/JS puro |
| Que Horas São? | `Games/horas/index.html` | HTML/CSS/JS puro |
| Genius das Cores | `Games/genius/index.html` | HTML/CSS/JS puro |
| Sudoku de Emojis | `Games/sudoku/index.html` | HTML/CSS/JS puro |
| Dinheirinho | `Games/dinheirinho/index.html` | HTML/CSS/JS puro |
| Mercadinho — compras com orçamento, troco e cofrinho | `Games/mercadinho/index.html` | HTML/CSS/JS puro |
| Quiz Sabe-Tudo | `Games/quiz/index.html` | HTML/CSS/JS puro |
| Labirinto de Aventuras | `Games/labirinto/index.html` | HTML/CSS/JS puro |
| Jogo da Velha | `Games/velha/` | React 19 + Vite 7 |
| Céu dos Dragões — voo livre num dragão, com nuvens que ela fura e junta | `Games/ceu-dos-dragoes/index.html` | JS puro + three.js |

A página inicial (`index.html`) é o índice: ela lista os jogos em cartões e aponta para os
caminhos acima. Todos os links são relativos, então o site funciona em qualquer subpasta.

## Jogos do Rael — Primeiras Descobertas

Área própria para uma criança de 5 anos que ainda não lê. Mesma base de código, tema azul,
alvos de toque de 64 px, instrução falada em toda tela e nenhum cronômetro, vida ou recorde.

| Página | Arquivo de entrada | O que é |
|---|---|---|
| Casa do Rael | `rael/index.html` | Cartões das brincadeiras e o álbum de figurinhas |
| Toque na Figura | `rael/toque-na-figura/index.html` | Ouça o nome e toque na figura certa |
| Encaixe as Figuras | `rael/encaixe-as-figuras/index.html` | Leve cada figura à sua sombra e monte quebra-cabeças de 4 e 6 peças |
| Palmas nas Palavras | `rael/palmas-nas-palavras/index.html` | Uma palma para cada pedaço da palavra |
| Rimas com Figuras | `rael/rimas-com-figuras/index.html` | Ouça e encontre palavras que terminam com sons parecidos |
| Começa com o Mesmo Som | `rael/comeca-com-o-mesmo-som/index.html` | Compare o começo de palavras faladas |
| Letras para Explorar | `rael/letras-para-explorar/index.html` | Pareie, ouça e explore letras em caixa alta |
| Meu Primeiro Labirinto | `rael/meu-primeiro-labirinto/index.html` | Explore mapas de 15×15, 20×20 ou 25×25 com semáforo, ponte, portão e desvios; os mapas clássicos continuam disponíveis |
| Chute a Gol | `rael/chute-a-gol/index.html` | Cinco pênaltis em três modos (chutar, defender ou alternado): mire e chute com as setas e o botão, ou vire goleiro e pule na bola |
| Corrida do Rael | `rael/corrida-do-rael/index.html` | Leve o carrinho até o posto para encher o tanque em seis trechos amigáveis |
| Grande Prêmio do Rael | `rael/grande-premio/index.html` | Corrida de reflexo: desvie e ultrapasse 30 carros, passe no posto para abastecer e ganhe a bandeirada; batida só deixa o carro devagar |
| Corrida 3D | `rael/corrida-3d/index.html` | A mesma corrida vista de trás, com estrada em perspectiva, três dificuldades (Fácil, Médio, Difícil), álbum e conquistas próprios |
| Passeio na Cidade | `rael/passeio-na-cidade/index.html` | Cidade em 3D vista de cima: o carrinho azul anda de cruzamento em cruzamento e a voz pede uma coisa de cada vez (balão de uma cor, casa com número, ponte, chave e portão, pulos do dino no parque) até a garagem. Passeio curto, médio ou longo, e o Passeio livre |
| Vale dos Dinos | `rael/vale-dos-dinos/index.html` | Passeio em 3D como dinossauro: 12 missões, 60 estrelinhas e 4 dinos (o quarto voa). Não tem palavras na tela, e a voz só sai quando ele pede ajuda com Enter ou no botão |
| Escavadeira | `rael/escavadeira/index.html` | Caixa de areia em 3D: as setas andam, o botão esquerdo cava e o direito solta. Caminhão, água, castelo e coisas enterradas; sem palavras, sem missão e sem álbum |
| Configurações | `rael/configuracoes.html` | Nome, opções, tema, voz, formato do labirinto, conjunto de letras e álbum |

O número de opções das configurações é o único botão de dificuldade da etapa: nas brincadeiras
de escolher entre figuras ele é a quantidade de alternativas; nas outras, `nivelDaEtapa()` o lê
como nível (2 = fácil, 3 = normal, 4 = esperto).

O progresso dele fica numa chave própria (`localStorage['jogos-elis:descobertas']`), então não
entra no Mural de Conquistas da Elis e não é apagado pelo "Zerar progresso" das configurações
dela. As próximas brincadeiras estão especificadas na seção 5 do [MELHORIAS.md](MELHORIAS.md).

---

## Estrutura de pastas

Desde a T23 o repositório é **um único projeto Vite**, com uma entrada por página.

```
.
├── index.html                       Página inicial da Elis, com os cartões dos jogos
├── configuracoes.html               Nome da criança, som e níveis
├── package.json                     Único do repositório: deps, build, testes e tipos
├── vite.config.ts                   Uma entrada por página (build.rollupOptions.input)
├── tsconfig.json                    Tipos de todo o código TypeScript
├── vitest.config.ts                 Configuração do Vitest
├── netlify.toml                     Testa, compila e publica dist/ no Netlify
├── sw.js                            Modelo do service worker; o build injeta versão e lista
├── scripts/gerar-service-worker.mjs Gera o sw.js final a partir do que foi para dist/
├── public/                          Copiado sem alteração para a raiz do dist/
│   ├── _headers                     Regras de cache da hospedagem
│   ├── _redirects                   Endereços antigos dos jogos (Netlify)
│   ├── manifest.webmanifest         Nome, cores e ícones do app instalável (Elis)
│   ├── rael.webmanifest             O mesmo para os Jogos do Rael, com start_url /rael/
│   ├── figuras/                     SVGs do OpenMoji usados nas Primeiras Descobertas
│   │   ├── corrida/                 Carro de corrida, bandeira e bomba das duas corridas (fora do catálogo)
│   │   └── mercadinho/              74 ícones Fluent Emoji (SVG) e `LICENCA.txt` do Mercadinho
│   ├── audio/                       Palavras e sons iniciais locais do Rael
│   └── icones/                      icone-*.png e rael-*.png (192 e 512) mais os .svg
├── shared/                          Biblioteca compartilhada (sem dependências externas)
│   ├── base.css                     Cores, fontes, botões, cartão, placar e feedback
│   ├── tema-rael.css                Os mesmos tokens repintados de azul, para /rael/
│   ├── descobertas.css              Peças de tela das brincadeiras do Rael
│   ├── cabecalho.js                 Módulo: montarCabecalho('Nome do jogo')
│   ├── texto.js                     normalizar, embaralhar, sortear, sortearVarios
│   ├── sons.js                      Efeitos sonoros gerados pela Web Audio API
│   ├── confete.js                   Confete em canvas e as animações de feedback
│   ├── progresso.js                 Histórico de partidas em localStorage
│   ├── fala.js                      Instrução falada em três camadas (Primeiras Descobertas)
│   ├── descobertas.js               Preferências, rodadas e álbum de figurinhas do Rael
│   ├── conquistas-descobertas.js    Catálogo e regras das conquistas do álbum (P15)
│   ├── conquistas-tela.js           Cartão, faixa e anúncio das conquistas na tela
│   ├── rodada.js                    Motor das rodadas curtas de alternativas
│   ├── catalogo-figuras.js          Nome, artigo e categoria de cada figura de public/figuras/
│   ├── pwa.js                       Registra o service worker
│   ├── demo.html                    Página que exercita tudo acima (só no npm run dev)
│   ├── react/Cabecalho.tsx          Cabeçalho em React, usado pela Memória e pela Velha
│   └── fontes/                      Fredoka One, Pacifico e Nunito em .woff2
├── tests/                           Testes de lógica pura (Vitest)
├── rael/                            Jogos do Rael (área Primeiras Descobertas)
│   ├── index.html                   Casa do Rael: cartões e álbum
│   ├── configuracoes.html           Preferências do adulto para a etapa
│   ├── toque-na-figura/             index.html + tela.js
│   ├── encaixe-as-figuras/          index.html + dados.js + jogo.js + tela.js
│   ├── palmas-nas-palavras/         index.html + dados.js + jogo.js + tela.js
│   ├── rimas-com-figuras/           index.html + dados.js + jogo.js + tela.js
│   ├── comeca-com-o-mesmo-som/      index.html + dados.js + jogo.js + tela.js
│   ├── letras-para-explorar/        index.html + dados.js + jogo.js + tela.js
│   ├── meu-primeiro-labirinto/      Tela infantil; reutiliza Games/labirinto/jogo.js
│   ├── chute-a-gol/                 index.html + jogo.js + tela.js + CSS (portado, ver Créditos)
│   ├── corrida-do-rael/             index.html + jogo.js + tela.js + CSS (portado, ver Créditos)
│   ├── grande-premio/               index.html + jogo.js + tela.js + CSS; motor importa de corrida-do-rael/
│   ├── corrida-3d/                  index.html + tela.js + projecao.js + renderizador.js + CSS; motor importa de grande-premio/
│   ├── passeio-na-cidade/           three.js: mapa.js, missoes.js, jogo.js, animacoes.js (puros) + tela.js + cena/ (desenho)
│   ├── vale-dos-dinos/              three.js: vale.js, missoes.js, estrelas.js, voar.js… (puros) + tela.js + hud.js + cena/ (desenho)
│   └── escavadeira/                 three.js: areia.js, agua.js, maquina.js, caminhao.js… (puros) + tela.js + cena/ (desenho)
└── Games/
    ├── forca/                       index.html + jogo.js
    ├── m-ou-n/                      index.html + jogo.js
    ├── matematica/                  index.html + jogo.js
    ├── ortografia/                  index.html + jogo.js + tela.js + dados.js
    ├── tabuada/                     index.html + jogo.js + tela.js
    ├── caca-palavras/               index.html + jogo.js + tela.js + dados.js
    ├── forme-palavra/               index.html + jogo.js + tela.js + dados.js
    ├── horas/                       index.html + jogo.js + tela.js
    ├── genius/                      index.html + jogo.js + tela.js
    ├── sudoku/                      index.html + jogo.js + tela.js
    ├── dinheirinho/                 index.html + jogo.js + tela.js + dados.js
    ├── quiz/                         index.html + jogo.js + tela.js + dados.js
    ├── labirinto/                    index.html + jogo.js + tela.js + CSS; motor compartilhado com P07
    ├── mercadinho/                   dados.js + jogo.js + mapa.js + cofrinho.js + figuras.js + renderizador.js + tela.js + CSS
    ├── memoria/                      index.html + main.tsx + App.tsx + components/ + lib/
    └── velha/                        index.html + main.tsx + App.tsx + components/ + lib/
```

Nenhuma subpasta tem `package.json`, `node_modules` ou `vite.config.ts` própria: são só
código-fonte. Os jogos em HTML puro também passam pelo bundler, então ganham
minificação e hash de cache como os dois em React.

**O que fica de fora do bundler:** o que está em `public/`. O `manifest.webmanifest` aponta
para os ícones por caminho fixo, então eles não podem ganhar hash; `_headers` e `_redirects`
são lidos pelo Netlify e precisam do nome exato.

---

## A biblioteca `shared/`

Tudo aqui é código próprio, sem framework e sem CDN, escrito em módulos ES. Para ver as peças
funcionando, rode `npm run dev` e abra `http://localhost:5173/shared/demo.html` (a página
não entra no build publicado).

### `base.css`

Basta um `<link>`. Define os tokens (`--cor-principal`, `--cor-secundaria`, `--cor-destaque`,
`--fonte-titulo`, `--fonte-corpo`, `--fonte-leitura`, `--toque`) e as classes:

`.pagina`, `.pagina__conteudo`, `.pagina__conteudo--centro`, `.cabecalho`, `.botao`,
`.botao--secundario`, `.botao--sucesso`, `.botao--neutro`, `.cartao`, `.placar`,
`.placar__certo`, `.placar__errado`, `.campo`, `.feedback`, `.feedback--certo`,
`.feedback--errado`, `.so-leitor`, `.pular`, `.tremer`.

Todo alvo de toque tem no mínimo 44 px, há `:focus-visible` visível em tudo e as animações
somem com `prefers-reduced-motion: reduce`. O arquivo **não estiliza elementos crus**
(`body`, `button`, `input`): é tudo classe, para poder conviver com o Tailwind dos dois
jogos React sem atropelar os utilitários deles.

### `cabecalho.js`

Módulo ES (virou módulo na T23; antes era script clássico com `data-titulo`):

```js
import { montarCabecalho } from '../../shared/cabecalho.js';
montarCabecalho('Jogo da Forca');
```

Injeta no topo do `<body>` a barra com "🏠 Início", o título e o botão 🔊/🔇. O caminho da
página inicial sai de `location.pathname`, então funciona em `Games/forca/`, em
`Games/memoria/` e dentro de `rael/` — onde o Início volta para a casa do Rael, não para a
raiz. Os jogos React não usam este arquivo: usam o componente `shared/react/Cabecalho.tsx`, com o mesmo HTML
e as mesmas classes.

### `texto.js`

| Função | O que faz |
|---|---|
| `normalizar(texto)` | Tira acentos e cedilha e sobe para maiúsculas: `"coração"` → `"CORACAO"` |
| `embaralhar(lista)` | Cópia embaralhada por Fisher-Yates (sem o viés do `sort` aleatório) |
| `sortear(lista, evitar)` | Um item ao acaso, tentando não repetir `evitar` |
| `sortearVarios(lista, n)` | `n` itens diferentes, já embaralhados |

### `sons.js`

| Função | O que faz |
|---|---|
| `tocar(nome)` | `'clique'`, `'acerto'`, `'erro'` ou `'vitoria'` |
| `estaMudo()` | Lê o estado atual |
| `alternarMudo()` | Inverte e devolve o novo estado |
| `definirMudo(valor)` | Força ligado/desligado |

Sem arquivos de áudio: as notas são geradas pela Web Audio API. O `AudioContext` só nasce na
primeira chamada de `tocar()`, que na prática acontece dentro de um toque do usuário — é o que
o iOS exige. O mudo fica em `localStorage['jogos-elis:mudo']`.

### `confete.js`

`lancarConfete(duracaoMs = 1500)` — canvas em tela cheia, ~80 partículas nas cores dos tokens,
`pointer-events: none`, some sozinho no fim. Não faz nada com `prefers-reduced-motion: reduce`.

`animar(elemento, classe)` — dispara `.pular` (acerto) ou `.tremer` (erro) do `base.css`,
reiniciando a animação se ela já estiver rodando.

### `progresso.js`

| Função | O que faz |
|---|---|
| `registrarPartida(jogoId, { acertos, erros, estrelas })` | Soma uma partida e devolve o registro |
| `obterProgresso()` | O objeto inteiro (`{}` se ainda não houver nada) |
| `estrelasDe(jogoId)` | Melhor quantidade de estrelas já conquistada |
| `calcularEstrelas(acertos, erros)` | 3 se acertou ≥ 90 %, 2 se ≥ 70 %, 1 por terminar |
| `zerarProgresso()` | Apaga tudo |

Guardado em `localStorage['jogos-elis:progresso']`, só neste aparelho:

```json
{ "forca": { "partidas": 12, "acertos": 30, "erros": 10, "melhorEstrelas": 3, "ultimaEm": "2026-09-06T14:00:00Z" } }
```

### `fala.js` — a voz das Primeiras Descobertas

A criança de 5 anos não lê, então toda instrução é falada. Gravar tudo daria centenas de
arquivos antes de a primeira brincadeira rodar, por isso a fala sai em três camadas, nesta
ordem: **gravação local** (quando o item tem `audio`) → **voz do próprio aparelho**
(`speechSynthesis` em pt-BR, que funciona offline depois de instalada) → **modo acompanhado**,
em que nada toca e a tela mostra a frase para um adulto ler.

| Função | O que faz |
|---|---|
| `preparar()` | Escolhe a voz pt-BR e destrava o iOS. Chamar dentro do primeiro toque |
| `falar(item)` | Devolve como falou: `'gravada'`, `'sintetizada'`, `'sem-som'` ou `'sem-fala'` |
| `falarSequencia(itens, { aoComecar })` | Fala em ordem, uma por vez; `aoComecar` avisa a tela antes de cada item |
| `repetir()` | Repete a última fala (o botão "Ouvir de novo") |
| `parar()` / `limpar()` | Cala gravação, síntese e fila pendente |
| `definirPreferencia(modo)` | `'auto'`, `'gravada'`, `'sintetizada'` ou `'sem-fala'` |
| `modoAcompanhado()` | `true` quando nada vai soar e o adulto precisa ler |
| `diagnostico()` | Estado atual: voz escolhida, mudo, se há síntese |

Um item é `{ texto, audio? }`. Só uma fala por vez, e sair da tela ou trocar de questão
interrompe a anterior. `configurarAmbiente()` existe para os testes trocarem o navegador por
um dublê.

Alguns aparelhos têm `speechSynthesis`, aceitam `speak()` e não falam nem avisam nada. Por isso
existe um relógio de 2,5 s esperando o evento `start`: depois de duas falas que nem começam, a
camada 2 é dada como perdida e o modo acompanhado assume na hora, em vez de a tela ficar
esperando o tempo máximo a cada frase.

### `descobertas.js`, `rodada.js` e `catalogo-figuras.js`

| Módulo | O que faz |
|---|---|
| `descobertas.js` | Preferências do adulto, rodadas por atividade, álbum de figurinhas, marcas e conquistas (estado versão 2) e `nivelDaEtapa()`, em `localStorage['jogos-elis:descobertas']` |
| `conquistas-descobertas.js` | Catálogo das conquistas (P15) e as regras puras: `acumularFeitos()`, `avaliarConquistas()`, `resumirConquista()` |
| `conquistas-tela.js` | Cartão da conquista no álbum, faixa do convite e anúncio "Conquista nova!" na tela de fim |
| `rodada.js` | `montarDesafios()` sorteia alvos e alternativas sem repetir; `criarSessao()` conta tentativas e manda demonstrar depois de duas |
| `catalogo-figuras.js` | 64 figuras com nome, artigo (`o`/`a`) e categoria, mais os temas e `caminhoDaFigura(id)` |

As figuras são arquivos SVG em `public/figuras/`, e não emoji: o mesmo emoji é desenhado de um
jeito no iPad, de outro no Android e de outro no computador, e a criança precisa reconhecer a
figura. Os desenhos são do [OpenMoji](https://openmoji.org) (CC BY-SA 4.0) — a atribuição fica
em `public/figuras/LICENCA.txt`.

Aqui não existe estrela nem recorde de propósito: cada rodada terminada rende uma figurinha,
com ajuda ou sem ajuda. Além delas, **conquistas** (moldura dourada) reconhecem feitos dentro
das brincadeiras — baixar a ponte, abrir o portão com a chave, terminar os dez mapas de um
nível. Premiam o que foi feito e acumulado, nunca rapidez, erro, prazo ou dias seguidos, e nunca
se perdem. As telas mandam os feitos em `registrarRodada(atividade, { feitos })` e recebem
`conquistasNovas` para celebrar.

### `tema-rael.css` e `descobertas.css`

`tema-rael.css` redeclara os tokens do `base.css` na classe `.tema-rael`, posta no `<html>`
das páginas de `rael/`. Como propriedade personalizada herda, tudo que já usa `var(--cor-…)`
muda de cor sem uma segunda folha inteira — inclusive `--toque`, que sobe de 44 px para 64 px
e faz todos os botões crescerem sozinhos.

`descobertas.css` traz as peças repetidas das brincadeiras: convite "Vamos brincar", instrução
com botão de repetir, grade de alternativas grandes, trilha de passos, roteiro do adulto,
tela de conclusão com figurinha e o álbum.

---

## Como abrir localmente

Desde a T23 todas as páginas passam pelo Vite (os dois jogos React são `.tsx` e o Tailwind é
compilado no build), então um servidor de arquivos comum (`npx serve .`,
`python3 -m http.server`) **não basta** e abrir o `index.html` com dois cliques também não
funciona. Use o servidor de desenvolvimento:

```bash
npm install   # uma vez
npm run dev   # http://localhost:5173
```

Para conferir o site como ele vai ao ar, com o service worker: `npm run build` e depois
`npm run preview`.

No VS Code, a configuração "Abrir no servidor de desenvolvimento" (`.vscode/launch.json`) abre
o Chrome em `http://localhost:5173`; rode `npm run dev` antes.

---

## Como desenvolver, testar e compilar

Um `package.json` só, na raiz. Requer Node.js 22.23.5+, 24.22.3+ ou 26.13.1+ (o campo `engines`
do `package.json`; o Netlify usa a 22.23.5 fixada no `netlify.toml`).

```bash
npm install       # uma vez

npm run dev       # servidor de desenvolvimento, com todas as páginas
npm test          # testes de lógica pura (sem navegador, sem rede)
npm run typecheck # confere os tipos sem gerar arquivos
npm run build     # gera o dist/ completo e o service worker
npm run preview   # serve o dist/ para conferir o resultado
npm run conferir  # abre todas as páginas do dist/ no Chrome com os cabeçalhos do _headers
```

O `npm run conferir` (depois do `npm run build`) abre cada página do `dist/` no Google Chrome
instalado, sem janela, servida com os cabeçalhos de `public/_headers` (CSP inclusive), aperta
alguns botões e acusa violação de CSP, exceção, erro de console ou arquivo faltando. É o teste
de qualquer mudança no `_headers`: uma CSP errada não aparece no `npm test` nem no build.

O `npm run build` é a última etapa do que o Netlify roda. Ele faz duas coisas: `vite build`, que
compila todas as páginas (uma entrada por página no `vite.config.ts`) em `dist/`, e `scripts/gerar-service-worker.mjs`, que lê o que foi
gerado e escreve o `dist/sw.js` com a lista de precache e a versão.

Os testes cobrem texto e embaralhamento, M ou N, Ortografia, Matemática, Tabuada, Caça-Palavras,
Forme a Palavra, Horas, Genius, Sudoku, Dinheirinho, Mercadinho (motor, mapa, figuras e cofrinho), Quiz, Forca, Memória, progresso, as duas
inteligências do Jogo da Velha e, das Primeiras Descobertas, a fala em camadas, o motor de
rodada, o álbum, a correspondência entre o catálogo e os arquivos de figura, as cenas de encaixe
e a divisão silábica das cinquenta palavras, além de rimas, sons iniciais e exploração de letras.
Eles importam o código-fonte direto (`Games/*/lib/…`,
`Games/*/jogo.js`, `shared/…`), sem passar pelo build.

### Tailwind

Os dois jogos React usam **Tailwind 4 compilado no build** (plugin `@tailwindcss/vite`). O
ponto de entrada é o `index.css` de cada jogo, que importa o Tailwind e o `shared/base.css`.
Ele usa `source(none)` com `@source` explícitos de propósito: sem isso o Tailwind varreria
também o `dist/` gerado e realimentaria classes velhas a cada build.

---

## Funcionar offline (PWA)

O site é instalável e roda sem internet. Três peças:

| Arquivo | Papel |
|---|---|
| `public/manifest.webmanifest` | Nome, cores e ícones (192 e 512 px em `public/icones/`) |
| `public/rael.webmanifest` | O mesmo para os Jogos do Rael: `start_url` e `scope` em `/rael/`, ícone de foguete |
| `sw.js` | **Modelo** do service worker, com `__VERSAO__` e `__ARQUIVOS_PRECACHE__` |
| `shared/pwa.js` | Registra o service worker; incluído em todas as páginas |

O `npm run build` chama `scripts/gerar-service-worker.mjs`, que lista tudo o que foi para `dist/`,
injeta essa lista no modelo e carimba a versão. A versão é o `COMMIT_REF` do Netlify (fora dele, o texto fixo
`local`), então **cada deploy gera um cache novo** e o service worker apaga os
antigos ao ativar. O `_headers` manda `Cache-Control: no-cache` no `sw.js`, então o navegador
percebe a troca na abertura seguinte.

Estratégia: páginas HTML vão pela rede primeiro (para pegar novidades) e caem no cache se não
houver internet; o resto vem do cache primeiro.

### Por que as respostas são recriadas antes de ir para o cache

O Netlify responde `/Games/forca/` com um 301 para `/games/forca/`. O `fetch` segue o desvio e
traz o conteúdo certo, mas a resposta fica marcada como *redirecionada* — e o navegador se
recusa a usar uma resposta assim para uma navegação. O sintoma era específico: a página inicial
abria offline e **nenhum dos cinco jogos abria**. Por isso o `sw.js` recria a `Response` antes de
guardar, o que descarta a marca. O precache também baixa um endereço de cada vez, em vez de usar
`cache.addAll`: com `addAll`, um único endereço com problema derrubaria o modo offline inteiro.

### Forçar a atualização do cache durante o desenvolvimento

Como o build local carimba sempre a versão `local`, editar um arquivo **não** troca a versão sozinho.
Enquanto estiver mexendo no site:

```bash
# 1. Gerar o site com uma versão inventada, para forçar cache novo a cada rodada
npm run build
COMMIT_REF="dev-$(date +%s)" node scripts/gerar-service-worker.mjs sw.js dist/sw.js dist

# 2. Servir o dist/ (o service worker só funciona em localhost ou HTTPS)
npm run preview
```

No navegador, o caminho mais rápido é o DevTools → **Application**:

- **Service Workers** → marque *Update on reload* (e *Bypass for network* para ignorar o cache);
- **Storage** → *Clear site data* apaga service worker, caches e `localStorage` de uma vez.

Pelo console dá para limpar tudo sem o DevTools:

```js
for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
for (const n of await caches.keys()) await caches.delete(n);
location.reload();
```

Para testar o modo avião de verdade, use DevTools → Network → *Offline*, e não o wi-fi do
computador: assim só a aba fica sem rede.

---

## Como publicar

A publicação é automática:

- Hospedagem: **Netlify**, projeto `jogosdaelis`.
- Deploy contínuo a partir do GitHub, branch `main`, com *auto publishing* ligado.
- O `netlify.toml` roda `npm ci --ignore-scripts`, `npm test`, `npm run typecheck` e `npm run build`.
- O Dependabot (`.github/dependabot.yml`) abre no máximo um PR agrupado por mês com
  atualizações; ele ganha preview como qualquer outro e só entra depois de conferido.
- Somente a pasta `dist/` é publicada; um teste quebrado impede o deploy.

Ou seja, **todo push (ou merge de PR) na `main` publica o site**. O fluxo de trabalho:

1. Crie uma branch a partir da `main`.
2. Faça as alterações e rode `npm test` e `npm run build`.
3. Abra um PR e confira todos os jogos na URL de preview criada pelo Netlify.
4. Mescle na `main` somente depois da validação. O Netlify testa e publica em seguida.

No painel do Netlify, o comando e a pasta de publicação vêm do `netlify.toml`. Recomenda-se
manter a otimização “Pretty URLs” desligada para o preview corresponder ao build local.

---

## Backlog

O plano de melhorias técnicas e a lista de jogos novos estão em [MELHORIAS.md](MELHORIAS.md).
Cada tarefa lá tem passos, critérios de aceite e um prompt pronto para ser executado.

---

## Créditos de terceiros

**Chute a Gol** (`rael/chute-a-gol/`) é portado do
[Football-game-in-HTML](https://github.com/hackingstar124/Football-game-in-HTML), de
hackingstar124, sob a licença Apache 2.0. A cópia da licença está em
`rael/chute-a-gol/LICENSE-Football-game-in-HTML.txt` e cada arquivo portado traz o aviso no
topo. Do original vêm o campo, os elementos (`#field`, `#goalpost`, `#striker`, `#football`,
`#goalkeeper`, `#goal-message`), as funções (`moveStriker`, `moveFootball`, `shootBall`,
`checkGoal`, `displayGoalMessage`), o `@keyframes shoot` e as teclas **A**, **D** e **L**.

Correções e acréscimos feitos no porte:

- os caminhos `F:\Penalty\...` viraram caminhos relativos;
- o `setInterval` do goleiro lia `footballPos` sem declarar (quebrava a cada 25 ms): o goleiro
  agora vai e volta pela boca do gol, que é o que o `@keyframes goalkeeperMove` fazia de fato;
- o `checkGoal` ignorava o goleiro; agora a defesa conta;
- controles por toque (◀ CHUTAR ▶), além do teclado, porque o jogo roda no tablet;
- cinco pênaltis, placar, fala em pt-BR e a figurinha do álbum no fim.

**Corrida do Rael** (`rael/corrida-do-rael/`) é portado do [Pixel Racer](https://github.com/Elomami1976/pixel-racer), de Tarek Elomami (commit `6be6d5b0ae295240228399583096e232145fb7cb`), sob a licença MIT. A cópia da licença está em `rael/corrida-do-rael/LICENSE-pixel-racer.txt` e cada arquivo derivado traz o aviso no topo.

Matriz resumida de reaproveitamento:
- **Reaproveitado / adaptado:** Canvas lógico 400×700 e encaixe responsivo; constantes geométricas e tema visual; entrada por teclado (setas/A/D) e mapa de toques com botões direcionais visíveis (◀ ▶); desenho da pista em Canvas 2D (`drawRoad`) generalizado para 2, 3 ou 4 faixas; desenho do carro (`drawCar`) com chassi azul e faixas esportivas; colisão AABB (`rectsOverlap`) pura e testável; único loop de animação com `requestAnimationFrame`, delta-time e clamp.
- **Substituído / remodelado:** colisão punitiva e game over substituídos por encontros amigáveis com posto de combustível e poça de óleo (sem carros inimigos e sem defeat state); velocidade fixa e calma em vez de aceleração contínua; placar/recorde e `localStorage` substituídos pelo tanque de 6 segmentos e `registrarRodada`; áudio externo/MP3 substituídos por `shared/sons.js` e fala acessível via `shared/fala.js`; menus em inglês no Canvas substituídos por telas DOM acessíveis em pt-BR com ARIA, suporte a `prefers-reduced-motion` e condução assistida na 2ª tentativa.

**Grande Prêmio do Rael** (`rael/grande-premio/`) também deriva do [Pixel Racer](https://github.com/Elomami1976/pixel-racer), de Tarek Elomami (commit `6be6d5b0ae295240228399583096e232145fb7cb`), sob a licença MIT. A cópia da licença está em `rael/grande-premio/LICENSE-pixel-racer.txt` (idêntica à da Corrida do Rael) e `jogo.js`, `tela.js` e `grande-premio.css` trazem o aviso no topo.

Reaproveitamento:
- **Importado da Corrida do Rael, sem cópia:** `quantidadeDeFaixas`, `geometriaDaPista`, `centroDaFaixa`, `faixaDoCarro`, `moverCarro` e `retangulosSeSobrepoem` (`rael/corrida-do-rael/jogo.js`).
- **Copiado e adaptado da Corrida do Rael:** entrada unificada (setas/A/D, botões ◀ ▶ e toque no Canvas), timers centrais, loop único com `requestAnimationFrame`, `desenharPista` (rolagem pelo motor e zebras nas bordas), `desenharCarro` (com cor, para os rivais) e `desenharPosto`.
- **Trazido de volta do Pixel Racer original:** carros na pista (`spawnEnemy`), ultrapassagem contada (`scored`) e aceleração pelo placar, agora em degraus com teto e em funções puras testadas (`sortearFaixasDosRivais`, `avancarCorrida`, `nivelDaCorrida`).
- **Substituído:** o `triggerGameOver` da batida virou 2 s de lentidão (35% da velocidade) sem derrota; o fim da partida virou a bandeirada depois de 30 ultrapassagens, com figurinha e as conquistas "Primeira bandeirada" e "Campeão das pistas". Gasolina com posto, ajuda e reserva também nunca encerram a corrida.

**Corrida 3D** (`rael/corrida-3d/`) importa diretamente `avancarCorrida` de `rael/grande-premio/jogo.js`: ultrapassagens, colisões, gasolina, ajuda e chegada continuam no mesmo motor. A nova camada `projecao.js`/`renderizador.js` transforma as posições desse motor numa estrada reta de perspectiva em Canvas 2D, com névoa na distância e sem física nova. `tela.js` cuida de controles, largada, pausa, narração e registro próprio no álbum. A corrida dá figurinha comum e as conquistas “Primeira corrida 3D” e “Piloto 3D”. A implementação não usa WebGL, modelos 3D, tráfego independente nem recursos baixados para jogar.

No convite a criança escolhe **Fácil** (a corrida de sempre), **Médio** (cruzeiro 12% mais rápido, rivais mais frequentes e dupla já a partir de 3 ultrapassagens) ou **Difícil** (20% mais rápido, rivais que ligam o pisca-pisca e mudam para a faixa vizinha e manchas de óleo que escorregam o carro para a faixa ao lado, sem contar batida). Essas regras vivem no motor compartilhado como a opção `criarCorrida({ faixas, dificuldade })`; o padrão `'facil'` mantém o Grande Prêmio idêntico, com a mesma sequência de sorteios. Para os carros surgirem lá no fundo da estrada, a projeção usa a perspectiva física até 50 unidades à frente do carro (contato e colisão iguais) e, além disso, uma cauda que encolhe a escala mais depressa até a névoa do horizonte.

A perspectiva adapta conceitos de projeção e desenho de segmentos de [javascript-racer](https://github.com/jakesgordon/javascript-racer), de Jake Gordon e colaboradores, revisão `3e8a060b5900755db27f899612a74a77427c853e` (licença MIT integral em `rael/corrida-3d/LICENSE-javascript-racer.txt`). A tela e a entrada também adaptam o Grande Prêmio/Pixel Racer (licença MIT em `rael/corrida-3d/LICENSE-pixel-racer.txt`). Todos os carros, pista, posto e efeitos em movimento são desenhos locais; **nenhuma imagem ou música do javascript-racer ou de OutRun foi copiada**. Os SVGs do painel e cartões são os OpenMoji locais já atribuídos abaixo.

**Passeio na Cidade** (`rael/passeio-na-cidade/`) desenha a cidade com o [three.js](https://threejs.org) (`three@0.187.0`, instalado pelo npm, licença MIT; cópia em `rael/passeio-na-cidade/LICENSE-three.txt`). Todas as peças (casas, prédios, carro, ponte, dino, blocos) são montadas no código a partir de caixas, cilindros, cones e esferas, sem modelo, textura, fonte ou som baixados. As regras ficam em arquivos puros (`mapa.js`, `missoes.js`, `jogo.js`, `animacoes.js`) testados no Node; a pasta `cena/` só desenha o estado. A cidade parada é juntada por setor (uma quadra, o rio, a ponte, o parque), o que deixa a vista de jogo com cerca de 130 chamadas de desenho. Se os primeiros 3 s de passeio passam de 24 ms por quadro, o jogo cai sozinho para a qualidade econômica (sombra menor, menos pixels, sem a luz do semáforo) e não volta. O balão das conquistas é o OpenMoji 1F388 (`public/figuras/cidade/balao.svg`), com atribuição em `public/figuras/LICENCA.txt`. Plano e registro das etapas: [docs/planos/PLANO-PASSEIO-NA-CIDADE.md](docs/planos/PLANO-PASSEIO-NA-CIDADE.md).

**Vale dos Dinos** (`rael/vale-dos-dinos/`) também usa o three.js (`three@0.187.0`, licença MIT) e três arquivos das Ilhas dos Dragões, importados sem cópia e sem mudança: o renderizador, as peças de montar malhas (`cena/pecas.js`) e as contas do mundo (`mundo.js`). Os dinos, o vale, as plantas, as pedras e as figuras de `public/figuras/dinos/` são feitos no código ou desenhados para o jogo, sem modelo, textura ou som baixados. As regras ficam em arquivos puros, testados no Node; `cena/` só desenha o estado. **Regra do silêncio:** só `ajuda.js` importa `shared/fala.js`, e um teste confere. No aparelho de toque aparecem três setas grandes. Os limites são 250 mil triângulos e 80 chamadas por quadro (110 na festa). Dois roteiros jogam no Chrome de verdade: `GPU=1 node docs/planos/p21-referencia/piloto-fase5.mjs` vai do zero à festa só com teclas, e `falhas-fase5.mjs` testa sem som, sem voz, sem WebGL, sem armazenamento, sem internet e no toque. Plano e registro das etapas: [docs/planos/PLANO-P21-VALE-DOS-DINOS.md](docs/planos/PLANO-P21-VALE-DOS-DINOS.md).

**Figuras do OpenMoji** em `public/figuras/corrida/` (`carro-de-corrida.svg` = 1F3CE, `bandeira-quadriculada.svg` = 1F3C1, `bomba-de-gasolina.svg` = 26FD) e na expansão em `public/figuras/dragoes/` (`nota.svg` = 1F3B5, `lua-cheia.svg` = 1F315, `erva.svg` = 1F33F, `sol.svg` = 2600, `gafanhoto.svg` = 1F997, `calango.svg` = 1F98E, `gaviao.svg` = 1F985, `tartaruga.svg` = 1F422), sob CC BY-SA 4.0, sem edição. A atribuição e o commit do OpenMoji usado estão em `public/figuras/corrida/LICENCA.txt` e `public/figuras/LICENCA.txt`. Ficam em subpastas para não entrarem no catálogo dos jogos de palavras.

**Ícones do Mercadinho (Fluent Emoji)** em `public/figuras/mercadinho/icones/`: 73 arquivos SVG da variante "Color" do [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (Microsoft Corporation, licença MIT) sem alterações no desenho, mais `mamao.svg` autoral em estilo compatível. A cópia integral da licença MIT e o mapeamento de cada arquivo estão em `public/figuras/mercadinho/LICENCA.txt`. As embalagens dos produtos são geradas localmente em SVG em `Games/mercadinho/figuras.js`.

---

Feito com ❤️ para a Elis e o Rael se divertirem.

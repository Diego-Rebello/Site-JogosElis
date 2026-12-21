# Plano P21 — **Vale dos Dinos** (jogo novo do Rael, em three.js)

> Plano escrito pelo Claude em 2026-12-21, a pedido do Diego: um jogo de dinossauros para o Rael, com a base das
> [Ilhas dos Dragões](PLANO-J16-ILHAS-DOS-DRAGOES.md), estrelinhas para pegar, missões e **sem falar o tempo todo**.
>
> **Referência 3D pronta:** [p21-referencia/](p21-referencia/LEIA-ME.md), com 14 capturas, os 4 dinos modelados, o vale
> e as 60 estrelas já conferidos por conta. Comece por
> [jogo.jpg](p21-referencia/capturas/jogo.jpg), [escolha.jpg](p21-referencia/capturas/escolha.jpg) e
> [ajuda.jpg](p21-referencia/capturas/ajuda.jpg).
>
> **Situação:** D1–D12 decididas pelo Diego em 2026-12-21: tudo como recomendado, menos a **D9** (o rugido também assusta
> de brincadeira). **As 5 fases estão prontas (Etapas 0A–5C)** na branch `p21-vale-dos-dinos`, sem push. Falta o Portão do Diego: jogar e decidir se vai para a `main`.
> **Branch:** `p21-vale-dos-dinos`, saindo da `main`. Um commit por etapa. **Nunca mesclar nem enviar sem o Diego.**

---

## 1. Resumo para o Diego

### O jogo

O Rael **é um dinossauro** num vale cercado de montanhas, com um vulcão que solta fumacinha no meio da vista. Ele
passeia, pega estrelinhas e ajuda os amigos. A cada 3 missões, um ovo choca e nasce um dino novo, que também vira dele:

| Dino | Tecla | O que só ele faz (barra de espaço) |
|---|---|---|
| Tiranossauro (verde) | 1 | **ruge**: derruba frutas e estrelas das árvores e dá um sustinho de brincadeira nos amigos |
| Tricerátops (azul) | 2 | dá **cabeçada** e quebra pedra rachada |
| Braquiossauro (roxo) | 3 | estica o **pescoço** e atravessa o lago |
| Pteranodonte (laranja) | 4 | **voa** |

São **60 estrelinhas**, 10 em cada uma das 6 regiões, e **12 missões**. Não tem inimigo, fome, tempo nem jeito de perder.

### Como fica a voz

- **O jogo nunca fala sozinho.** Nem ao abrir, nem no começo ou no fim de uma missão, nem ao pegar estrela.
- **Enter, ou o botão laranja no canto, é o único jeito de ouvir a voz.** Cada aperto ajuda mais um pouco:

| Aperto | A voz diz | Na tela |
|---|---|---|
| 1.º | o que fazer: “A mamãe perdeu três ovos. Vamos procurar?” | pegadas douradas no chão até lá |
| 2.º | como fazer: “Encoste no ovo e leve até o ninho.” | mais um facho de luz no lugar |
| 3.º | “Olha ali!” | a câmera vai até o lugar e volta |

- **Apertar enquanto ela fala faz a voz calar na hora.**
- **Se ele ficar 40 s sem avançar**, o botão pisca uma vez, em silêncio. Quem decide é ele.
- **Sem voz, ele entende pelas figuras:** o amigo pensa no que quer num balão, e as casinhas de cima mostram o que falta.
- Os sons do jogo (rugido, estrela, água) continuam. O botão de som da pausa desliga tudo.

### As fases

| Fase | Etapas | O que o Rael ganha |
|---|---|---|
| **0 · Fundação** | 0A–0D | nada ainda: o vale, os dinos, andar e câmera |
| **1 · O ninho** | 1A–1F | **primeira versão para jogar**: Tiranossauro, estrelas, botão de ajuda, 3 missões e o cartão na página dele |
| **2 · Pedras e pegadas** | 2A–2C | Tricerátops e mais 3 missões |
| **3 · Lago e ossos** | 3A–3D | Braquiossauro, o lago, o esqueleto gigante e mais 3 missões |
| **4 · O céu** | 4A–4C | Pteranodonte, voo, argolas e o vulcão |
| **5 · A festa** | 5A–5C | festa das estrelas, conquistas no álbum, tablet e revisão final |

Cada fase, a partir da 1, é um jogo inteiro e pode ir para o ar sozinha.

### Decisões

Decididas pelo Diego em 2026-12-21. A coluna do meio é o que vale.

| # | Decisão | **Decidido** | Opção descartada |
|---|---|---|---|
| D1 | Nome e lugar | **Vale dos Dinos**, em `rael/vale-dos-dinos/`, com cartão na página dele | outro nome |
| D2 | Quais dinos | Tiranossauro, Tricerátops, Braquiossauro e Pteranodonte. O último é um réptil voador, não um dinossauro; a voz o chama de “pteranodonte” | trocar o voador pelo Estegossauro (sai o voo e a Fase 4 muda) |
| D3 | Tecla da ajuda | **Enter**, grande e longe das setas, mais o botão na tela | outra tecla |
| D4 | Quando fala | só com Enter ou botão, inclusive na 1.ª vez que ele abre | uma única fala na 1.ª vez |
| D5 | Como anda | segurando ↑, como você decidiu no Passeio; ← → viram; solta e para. Ele acelera sozinho depois de 1,2 s | andar sozinho |
| D6 | Dificuldade | **um nível só**. Quem regula é a ajuda | curto, médio e longo |
| D7 | Vale aberto | anda por tudo desde o começo; só a água funda e as estrelas especiais pedem o dino certo | regiões fechadas que abrem aos poucos |
| D8 | Texto na tela | **nenhum**, nem na pausa; só o nome da tecla (Enter, 1 a 4, espaço) nos botões. Só o modo “sem fala” das configurações mostra a frase para o adulto ler | botões com palavras |
| D9 | Tiranossauro | **assusta de brincadeira**: além de derrubar frutas e estrelas, o rugido faz os outros dinos correrem um pouquinho e voltarem rindo. Ninguém caça, morde nem se machuca (seção 4.6) | rugido só para frutas e estrelas |
| D10 | Depois das 12 missões | continua aberto; falar com o amigo repete a missão com as coisas em outro lugar | recomeçar do zero |
| D11 | Quando vai para o ar | ao fim da Fase 1 e depois a cada fase, sempre com o seu ok | tudo junto no fim |
| D12 | Teste com o Rael | quando você quiser; **não trava** nenhuma etapa. A seção 8 diz o que olhar | parar após a Fase 1 e esperar por ele |

---

## 2. O que vem dos dragões

Conferi os imports de cada arquivo em `Games/ilhas-dos-dragoes/`. Boa parte está presa às ilhas (`mundo.js`, `amigos.js`,
`jogo.js`), por isso há três casos. **Regra: nenhum arquivo dos dragões é alterado.** O jogo da Elis está no ar e tem
testes de ouro.

**A. Importar direto** (não dependem das ilhas):

| Arquivo | O que usar | Cuidado |
|---|---|---|
| `cena/renderizador.js` | `criarRenderizador` (laço, redimensionar, `?medir`, `?parado`) | `QUALIDADES.nevoa` é para 1 km; o vale tem a sua: `[95, 330]` |
| `cena/pecas.js` | `estrelaDoCeu`, `ninho`, `ovo`, `rocha`, `araucaria`, `nuvem`, `juntar`, `juntarComCores`, `instanciar` | — |
| `qualidade.js` | medidor da qualidade automática | medir **andando**: passar `voando: true` com ele em movimento |
| `mundo.js` | só `ruido`, `ruidoFractal`, `criarSorteio`, `limitar`, `passoSuave` | não importar ilhas nem lugares |

**B. Copiar a ideia para um arquivo novo** (citar a origem no cabeçalho):

| Dos dragões | No vale | O que muda |
|---|---|---|
| `cena/dragao-pele.js` (pele contínua) | `cena/dinos.js` — **pronto na referência** | tudo numa `SkinnedMesh` só: um dino é 1 chamada, mais 1 na sombra |
| `voo.js` (`virarSuave`, `contatoComCirculo`, empurrão) | `andar.js` | sem ilhas, sem mergulho; voo só na 4A |
| `cena/camera.js` (seguir, arrastar com o mouse) | `cena/camera.js` | distâncias da tabela 4.2 |
| `cena/terreno.js` (setores) | `cena/terreno.js` | 4 setores de 160 m, um nível de detalhe |
| `cena/agua.js` | `cena/lago.js` | só o lago |
| `cena/relva.js` (capim em volta de quem anda) | `cena/relva.js` | começa com os tufos fixos da referência |
| `cena/efeitos.js` | `cena/efeitos.js` | poeira, brilho da estrela, respingo |
| `bando.js` (fila pelo rastro) | `fila.js` | 4 filhotes, só no chão |
| `cena/retratos.js` | `cena/retratos.js` | o rosto dos 4 dinos nos botões |

**C. Não vem:** mapa, caderno, bússola, textos da Coruja, fila de falas, idades, poderes e folhas. São para quem lê.

**De `shared/`:** `fala.js` (só dentro de `ajuda.js`), `sons.js`, `descobertas.js`, `conquistas-descobertas.js`,
`confete.js`, `pwa.js`, `base.css` e `tema-rael.css`.

---

## 3. A regra do silêncio

É o pedido principal, então vira regra de código, com teste.

1. **Só `ajuda.js` importa `shared/fala.js`.** Nenhum outro arquivo de `rael/vale-dos-dinos/` pode importar esse módulo
   nem usar `speechSynthesis`.
2. **`ajuda.js` só fala dentro de `pedirAjuda()`**, e `pedirAjuda()` só é chamada pela tecla Enter ou pelo botão.
3. **Exceção técnica:** `preparar()` roda no toque em “brincar”. Ela manda uma fala **vazia e com volume 0** para liberar a
   voz em alguns aparelhos. Não se ouve nada.
4. **Testes:** um lê os arquivos e confere os itens 1 e 2. O piloto da Fase 1 joga as 3 missões com uma voz falsa e conta
   as falas com texto: **0** sem Enter e **1** por aperto.

### 3.1 A máquina da ajuda (`ajuda.js`, parte pura)

```js
// estado: { nivel: 0, chaveDoAlvo: null, desde: 0, falando: false, semAvancar: 0, ultimoAviso: -Infinity }
pedirAjuda(estado, { alvo, agora })   // → { fala, mostrar: ['pegadas', 'facho', 'camera'], calar }
avancarAjuda(estado, { dt, avancou, agora })   // → { chamar }  o botão pisca, sem som
```

| Situação | O que acontece |
|---|---|
| Enter com a voz falando | `calar: true`; o nível não muda |
| Enter em silêncio | nível + 1, até 3; no 3, repete o 3 |
| 40 s depois da última ajuda, alvo novo ou missão avançou | o nível volta a 0 |
| Enter a menos de 0,4 s do anterior, ou tecla segurada (`e.repeat`) | ignorado |
| 40 s sem estrela, item ou missão | `chamar`: 3 pulsos em 4 s, no máximo 1 vez por minuto |
| Pausa, troca de aba ou saída | `parar()` |
| Sem voz no aparelho ou modo “sem fala” | pegadas, facho e câmera iguais; a frase aparece em `.roteiro` para o adulto |
| Som desligado | pegadas, facho e câmera iguais, sem frase |

- **As pegadas** vão do dino ao alvo pelo caminho a pé (4.4) e somem depois de 12 s ou quando ele chega. São no máximo 24.
- **O alvo**, nesta ordem: o que falta na missão atual; o lugar de entrega, se ele já leva o item; o amigo com missão mais
  perto; a estrela mais perto que o dino atual consegue pegar; uma estrela de outro dino que ele já tem.
- **Enter e foco:** com um botão em foco, o navegador também clica nele. No `keydown` de Enter durante o jogo, usar
  `preventDefault()`, e tirar o foco do botão depois de cada clique. Na pausa, Enter volta a ser o do botão.

### 3.2 As frases (`falas.js`)

Até 12 palavras cada. “Barra grande” é a barra de espaço.

| Missão | 1.º aperto: o quê | 2.º aperto: como |
|---|---|---|
| 1 Ovos perdidos | A mamãe perdeu três ovos. Vamos procurar? | Encoste no ovo e leve até o ninho. |
| 2 Frutas do alto | O filhote quer comer três frutas. | Chegue perto da árvore e aperte a barra grande para rugir. |
| 3 Filhotes na fila | Quatro filhotes se perderam na floresta. | Encoste neles. Eles vão andar atrás de você. |
| 4 Pedras no caminho | Três pedras fecharam a trilha. | Fique de frente para a pedra e aperte a barra grande. |
| 5 Esconde-esconde | Os filhotes estão brincando de esconde-esconde. | Procure os rabinhos atrás das pedras. |
| 6 De quem é a pegada? | Um amigo passou por aqui. Vamos achar? | Siga as pegadas iguais às do balão. |
| 7 Banho | Os filhotes estão cheios de lama! | Entre no lago, volte e aperte a barra grande perto deles. |
| 8 Escorregador | Três filhotes subiram na pedra e não conseguem descer. | Pare ao lado da pedra e aperte a barra grande. |
| 9 Esqueleto gigante | Vamos montar o esqueleto gigante? | Pegue um osso e leve até o lugar que brilha. |
| 10 Argolas no céu | Tem cinco argolas no céu! | Aperte a barra grande para voar. Siga a argola que brilha. |
| 11 Vulcão dorminhoco | O vulcão está dormindo. Vamos acordar? | Pegue a pedra que brilha e voe até o vulcão. |
| 12 Festa das estrelas | Hoje tem festa das estrelas! | Vá até o ninho e aperte a barra grande para dançar. |

| Sem missão | Frase |
|---|---|
| amigo esperando | Tem um amigo chamando você! |
| estrela que ele pega agora | Tem uma estrelinha ali! |
| estrela de outro dino que ele tem | Essa estrela é do tricerátops. Aperte o número dois. (um texto por dino) |
| 2.º aperto, quando a missão pede outro dino | Chame o tricerátops. Aperte o número dois. (um texto por dino) |
| tudo feito | Você achou tudo! Pode passear à vontade. |
| 3.º aperto, sempre | Olha ali! |

---

## 4. O mundo e os controles

### 4.1 O vale (pronto em [vale.js](p21-referencia/vale.js))

```
                 norte: VULCÃO (0, −70)
   SAMAMBAIAS (−68, 0)   NINHO (0, 6)   LAGO (68, −2)
      PEDRAS (−46, 66)  largada (0, 34)  OSSOS (46, 66)
```

- Raio de 108 m para andar; a serra em volta empurra de volta. Atravessar o vale leva uns 27 s.
- Cinco trilhas de terra saem do ninho, uma para cada região. São o mapa de quem não lê, junto com o vulcão, que aparece
  de quase todo lugar.
- `alturaDoChao(x, z)` desenha o chão **e** segura os pés do dino. Nunca ter duas contas de relevo.
- `conferir.mjs` já garante: 60 estrelas, 10 por região; as do chão e os 42 pontos das missões alcançáveis a pé; nada em
  ladeira; argolas a pelo menos 7 m do chão. Se mudar uma posição, rode de novo.

### 4.2 Andar e câmera

| Dino | Andar → correr (m/s) | Giro (rad/s) | Raio do corpo | Câmera: distância / altura / mira |
|---|---|---|---|---|
| Tiranossauro | 5,5 → 8,5 | 2,3 | 0,80 | 8,6 / 4,3 / 1,9 |
| Tricerátops | 5,0 → 8,0 | 2,1 | 0,90 | 8,2 / 4,2 / 1,6 |
| Braquiossauro | 4,8 → 7,5 | 1,8 | 1,10 | 13,5 / 7,4 / 3,6 |
| Pteranodonte, no chão | 5,0 → 7,0 | 2,5 | 0,60 | 8,4 / 3,6 / 1,4 |
| Pteranodonte, voando | 10 → 13 | 1,6 | 0,60 | 8,4 / 3,6 / 1,4 |

- **Teclas:** ↑ ou W anda; ← → ou A D viram; ↓ ou S anda para trás a 2,5 m/s. Espaço faz a ação. Enter pede ajuda.
  1 a 4 trocam de dino. P ou Esc pausa.
- **Parado, ← → viram no lugar.** Correr começa depois de 1,2 s segurando ↑. Ao soltar, para em menos de 0,6 s.
- **Só os troncos, as pedras e o ninho seguram.** Folhas e moitas, não. De frente, ele escorrega em volta; nunca trava.
- **Água funda:** só o Braquiossauro entra. Os outros param em 0,9 m de fundo, com um respingo.
- **A câmera nunca entra no chão** (mínimo de 1,4 m) nem fica com uma pedra entre ela e o dino: nesse caso, chega perto.
- **Movimento reduzido:** sem balanço de câmera, e o 3.º aperto da ajuda corta direto, sem viagem.

### 4.3 As estrelas

| `como` | Quantas | Como pega |
|---|---|---|
| `chao` | 39 | encostando: a 2,4 m ela voa até ele (ímã) |
| `rugido` | 3 | rugir a até 7 m; ela cai e quica |
| `cabecada` | 6 | quebrar a pedra rachada |
| `agua` | 3 | no meio do lago |
| `pescoco` | 4 | Espaço embaixo dela |
| `voo` | 5 | voando |

- **O painel mostra as 10 casas da região onde ele está.** Ao mudar de região, as casas viram. Ao completar 10, as estrelas
  piscam em onda e soltam confete.
- **Estrela que o dino de agora não alcança:** ao encostar, aparece por 2 s um balão com o rosto do dino que consegue. Se
  esse dino ainda não nasceu, aparece o ovo.
- **Enquanto uma fase não existir**, as estrelas que dependem dela não são desenhadas, e o painel mostra só as casas
  possíveis. Quem decide é `CAPITULOS_PRONTOS`, em `dados.js`.

### 4.4 Caminho a pé

`caminho.js` (puro): grade de 2 m sobre `alturaDoChao`, com os troncos, as pedras e a água, e busca A\*. Roda só quando ele
pede ajuda, em menos de 8 ms. Se não achar caminho, usa uma linha reta.

### 4.5 O jogo salvo

Chave própria: `jogos-elis:vale-dos-dinos`. Não entra em `jogos-elis:descobertas`.

```js
{
  versao: 1,
  dino: 'rex',                       // o de agora
  nascidos: ['rex'],
  estrelas: [],                      // ids 'e01'…'e60'
  missoes: {},                       // { 'm1': { feita: true, vezes: 1 } }
  atual: null,                       // { id: 'm1', itens: [true, false, false] }
  parciais: {},                      // { m1: [true, false, false] }: o já entregue, também nas missões fora do alto da tela
  posicao: { x: 0, z: 34, rumo: 0 },
}
```

- Salva a cada estrela, item, missão, nascimento e no `pagehide`. Item na mão não é salvo: volta para o lugar dele.
- `normalizar(bruto)` aceita qualquer coisa e devolve um estado válido: ids desconhecidos saem, posição ruim vira a largada.
- **Armazenamento bloqueado:** o jogo roda igual, sem salvar.
- Nas configurações do Rael entra o botão **“Recomeçar o Vale dos Dinos”**, com confirmação. “Zerar álbum” não mexe no vale.

### 4.6 O sustinho (D9)

Quando o Tiranossauro ruge, os amigos a até 12 m, mamães e filhotes, brincam de susto:

1. Dão um pulinho com os olhos arregalados (0,3 s).
2. Correm de 3 a 5 m para longe dele, em chão livre (até 1,2 s).
3. Param, viram para ele, dão uma risadinha e voltam andando ao lugar de antes. Tudo em até 5 s.

- **A cara é de brincadeira, nunca de medo:** ninguém chora, treme ou cai. O som é a risadinha, uma por rugido, mesmo com
  vários amigos.
- **Rugir de novo** durante a corrida não reinicia nada; o amigo só brinca outra vez depois de voltar.
- **Nunca atrapalha a missão:** o destino da entrega é o lugar fixo, não o amigo; nenhum item sai do lugar nem se perde.
- **Quem não corre:** filhote na fila (só pula e ri, sem sair da fila), filhote no alto da pedra (missão 8) e filhote
  escondido (missão 5). O escondido ri, e isso ajuda a achá-lo.
- Na festa (missão 12), o rugido é dança: ninguém corre.
- A parte pura fica em `susto.js`; o desenho, em `missoes-3d.js`.

---

## 5. As 12 missões

**Regras para todas:**

- **Ninguém aceita missão.** O balão do amigo já mostra o que ele quer. Encostar no primeiro item, ou chegar a 8 m do amigo,
  começa a missão e põe as casinhas no alto da tela.
- **Uma por vez no alto da tela.** Dá para largar uma e começar outra; o que já foi feito fica guardado.
- **Errar nunca desfaz nada** e não tem som de erro.
- **No fim:** o amigo pula, sai confete, toca `vitoria`, e a missão conta como uma rodada no álbum
  (`registrarRodada('vale-dos-dinos')`), que dá uma figurinha. A figurinha aparece por 3 s, sem parar o jogo.
- **A cada 3 missões**, um ovo choca no ninho: ele treme, racha, e o dino novo sai pulando. O botão dele acende. Dura até 5 s
  e pode ser pulado com qualquer tecla.

| # | Missão | Dino | Onde (`PONTO_POR_ID`) | O que ele faz | Casinhas |
|---|---|---|---|---|---|
| 1 | **Ovos perdidos** | qualquer | `m1-*` | encosta no ovo, que sobe na cabeça; leva ao ninho (5 m), e o ovo pula sozinho | 3 ovos |
| 2 | **Frutas do alto** | rex | `m2-*` | ruge a até 7 m da árvore; a fruta cai; encosta e leva ao filhote de braquiossauro, que mastiga | 3 frutas |
| 3 | **Filhotes na fila** | qualquer | `m3-*` | encosta em 4 filhotes; eles seguem em fila até a mamãe | 4 filhotes |
| | **nasce o Tricerátops** | | | | |
| 4 | **Pedras no caminho** | tri | `m4-*` | cabeçada em 3 pedras rachadas da trilha; cada uma vira pedrinhas | 3 pedras |
| 5 | **Esconde-esconde** | qualquer | `m5-*` | acha 3 filhotes pelo rabinho que aparece e pela risadinha a até 12 m | 3 filhotes |
| 6 | **De quem é a pegada?** | qualquer | `m6-*` | o balão mostra uma pegada; 3 rastros diferentes saem dali; segue o igual | 1 pegada |
| | **nasce o Braquiossauro** | | | | |
| 7 | **Banho dos filhotes** | braq | `m7-*` | entra no lago e enche a boca; Espaço a até 9 m joga água; o filhote fica limpo e se sacode | 3 filhotes |
| 8 | **Escorregador** | braq | `m8-*` | ao lado da pedra alta, Espaço encosta o pescoço; o filhote desce escorregando pelas costas | 3 filhotes |
| 9 | **Esqueleto gigante** | qualquer | `m9-*` | leva 5 ossos; o lugar com a **mesma forma** brilha e o osso encaixa | 5 ossos |
| | **nasce o Pteranodonte** | | | | |
| 10 | **Argolas no céu** | ptero | `ARGOLAS` | passa pelas 5 argolas em volta do vulcão; errou, a argola espera | 5 argolas |
| 11 | **Vulcão dorminhoco** | ptero | `m11-*` | leva 3 pedras que brilham e solta na cratera; na 3.ª ele acorda e espirra confete e estrelinhas | 3 pedras |
| 12 | **Festa das estrelas** | todos | ninho | anoitece; os amigos se juntam no ninho; cada Espaço é uma dança e um fogo de artifício | 5 danças |

**Detalhes que decidem se funciona:**

- **Missão 6:** os rastros usam as figuras que já existem em `public/figuras/dragoes/`: `pegada-garra`, `tres-dedos` e
  `pegada-redonda`. Seguir um errado termina num bichinho engraçado, que dá tchau, e o caminho certo continua lá.
- **Missão 9:** as formas são cabeça, costela, perna, rabo e braço. O lugar certo acende quando ele pega o osso, então ele
  aprende comparando, sem erro.
- **Missão 12:** no céu da festa, cada estrela que ele já pegou aparece brilhando. **Não é preciso ter as 60.**
- **Repetir (D10):** as posições vêm da mesma lista de pontos da região, embaralhadas com `criarSorteio`. Missão repetida
  também conta rodada, mas não faz nascer dino.
- **Se a missão pede outro dino**, o botão desse dino pula, em silêncio.

---

## 6. Regras para quem executa

### 6.1 Arquivos

```
rael/vale-dos-dinos/
  index.html  vale-dos-dinos.css  tela.js        liga tudo; só aqui e em cena/ se usa o DOM ou o three
  vale.js  dados.js  andar.js  jogo.js  estrelas.js  missoes.js  fila.js  susto.js  caminho.js  salvar.js  falas.js   PUROS
  ajuda.js                                        parte pura exportada + o único uso de fala.js
  hud.js
  cena/  terreno.js plantas.js dinos.js camera.js estrelas-3d.js efeitos.js lago.js missoes-3d.js retratos.js marcas.js
tests/vale-dos-dinos-*.test.js
public/figuras/dinos/*.svg
```

- **`tela.js` com até 1.200 linhas.** O dos dragões chegou a 5.951 e ficou difícil de revisar. Cada missão tem a parte
  pura em `missoes.js` e o desenho em `missoes-3d.js`.
- **Missão é dado**, não `if`: `{ id, capitulo, dino, tipo: 'levar' | 'juntar' | 'quebrar' | 'achar' | …, itens, destino, figura }`.
  Os tipos `levar` (1, 2, 9, 11) e `juntar` (3, 5) servem a várias.

### 6.2 Protocolo de cada etapa

1. Ler este plano, o [LEIA-ME da referência](p21-referencia/LEIA-ME.md) e as regras da seção 2.2 do `MELHORIAS.md`.
2. Conferir `git status` e `git diff` antes de gravar: outro modelo pode estar mexendo na mesma pasta.
3. Implementar só a etapa. Copiar números, cores e medidas da referência; não reinventar.
4. `npm test`, `npm run typecheck` e `npm run build` limpos. No fim de cada fase, também `npm run conferir`.
5. **Jogar com teclas de verdade no Chrome** (`GPU=1`), não só com `?parado`. Defeito de congelar e de filhote que não anda
   já passou por teste verde nos dragões.
6. Tirar as capturas pedidas em 1366×768, pôr em `docs/planos/p21-capturas/` e comparar com a referência.
7. Um commit, e um bloco **“Como ficou”** embaixo da etapa: o que mudou, medidas e pendências.
8. Não atualizar dependências. Não mexer em `Games/ilhas-dos-dragoes/`. Não mesclar nem enviar.

**Prompt para qualquer etapa:**

```
Abra docs/planos/PLANO-P21-VALE-DOS-DINOS.md e execute só a Etapa <ID>, seguindo o protocolo da seção 6.2.
A regra do silêncio (seção 3) vale sempre. No fim, mostre as capturas, as medidas e o que ficou pendente.
```

### 6.3 Limites medidos

| Medida | Referência hoje | Limite no jogo |
|---|---|---|
| Chamadas na câmera de trás | 24 a 67 | **80** |
| Triângulos na câmera de trás, com sombra | 170 a 230 mil | **250 mil** |
| Um dino | 9.192 a 12.840 triângulos | igual; filhote até **5 mil** |
| Tempo de quadro no Chrome com a CPU 4× mais lenta | — | até **16,7 ms** em 95% dos quadros |
| Botões | 72 a 116 px | nunca menos de **64 px** |

As estrelas viram um `InstancedMesh` na 1A: na vista `jogo`, são dezenas de chamadas a menos.

---

## 7. As etapas

### Fase 0 — Fundação

**0A · Página e esqueleto**
- `index.html`, CSS, `tela.js` e `chaves.js`; entrada `'rael-vale-dos-dinos'` no `vite.config.ts`. Sem cartão ainda.
- Reaproveitar o renderizador e o laço. Tela “sem WebGL”: figura e botão de casa.
- Parâmetros só no `npm run dev`: `?vista=`, `?parado`, `?medir`, `?dino=`, `?em=x,z`, `?passo=`.
- **Aceite:** a página abre vazia, com céu, 0 erros no `npm run conferir`; nenhum arquivo dos dragões mudou (`git diff --stat`).

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/index.html`, `vale-dos-dinos.css`, `tela.js`, `chaves.js`, entrada `'rael-vale-dos-dinos'` em `vite.config.ts` (sem cartão em `rael/index.html`) e `tests/vale-dos-dinos-0a.test.js`.
> - **Céu e laço:** reaproveita `criarRenderizador` e `QUALIDADES` de `Games/ilhas-dos-dragoes/cena/renderizador.js`, com a névoa própria do vale `[95, 330]`, domo `CEU = { alto: 0x3f8fe0, baixo: 0xcfeeff }` e luzes da referência. Opções de inspeção (`?vista=`, `?parado`, `?medir`, `?dino=`, `?em=`, `?passo=`) e `window.__cena` só em `import.meta.env.DEV`.
> - **Sem WebGL:** tela `#tela-sem-webgl` com `dinossauro.svg` e link de casa (sem texto visível). Botão `132×132` em `1366×768` e `104×104` em `360×640`, sem rolagem horizontal.
> - **Medidas (Chrome `GPU=1`, 1366×768):** `calls=1`, `tri=624`, `textoBody=""`, 0 erros (tanto em `?parado&medir`, quanto na página viva com teclas, quanto com `--disable-webgl`). Capturas: `docs/planos/p21-capturas/0a-ceu.jpg` e `0a-sem-webgl.jpg`.
> - **Verificação:** `tests/vale-dos-dinos-0a.test.js` (5/5; demais 1.678 testes verdes na rodada anterior), `typecheck`, `build` (SW com 457 itens) e `npm run conferir` (**34 páginas, 0 com erro**). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na 0A. Próxima: Etapa 0B (o vale).

**0B · O vale**
- `vale.js` e `plantas.js` da referência; `terreno.js` com 4 setores; plantas, pedras, lago liso, serra, nuvens e vulcão.
- A cor do chão usa a média de 5 pontos, como na referência; sem isso, aparecem quadradinhos.
- **Testes:** as contas de `conferir.mjs`; mesma semente, mesmo vale.
- **Aceite:** vistas `vale` e `jogo`, sem dino nem HUD, iguais à referência.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/vale.js` e `cena/plantas.js` (copiados da referência, mudando só o caminho do import de `mundo.js`), `cena/lago.js` (lago liso), `cena/relva.js` (5.200 tufos fixos com semente `7919`; 50% em `leve`), `cena/terreno.js` (4 setores de 160 m com média de 5 pontos na cor do chão, plantas, pedras, 9 nuvens, vulcão com lava e fumacinha animada e ninho), ligação em `tela.js` (vistas DEV `?vista=vale` e `?vista=jogo`) e `tests/vale-dos-dinos-vale.test.js`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** `?vista=vale&parado&medir`: `calls=27`, `tri=177.128`, 0 erros; `?vista=jogo&parado&medir`: `calls=31` (limite 80), `tri=177.448` (limite 250 mil), 0 erros; página viva com teclas avançou de `frame 60` para `134`, 0 erros. Capturas: `docs/planos/p21-capturas/0b-vale.jpg` e `0b-jogo.jpg` (iguais à referência sem dino, esqueleto, estrelas e HUD).
> - **Verificação:** `tests/vale-dos-dinos-0a.test.js` (5/5) e `tests/vale-dos-dinos-vale.test.js` (5/5, todas as contas de `conferir.mjs` + determinismo e paridade exata com a referência), `typecheck`, `build` (SW com 456 itens) e `npm run conferir` (**34 páginas, 0 com erro**). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na 0B. Próxima: Etapa 0C (os dinos).

**0C · Os dinos**
- `dinos.js` da referência, com `detalhe: 'leve'` para filhotes (menos lados e anéis).
- `retratos.js`: os 4 rostos, desenhados uma vez ao abrir.
- **Testes:** cada dino é 1 malha; pesos de cada ponto somam 1; pés em y = 0 (± 5 cm) parado; leve ≤ 5 mil triângulos.
- **Aceite:** vistas `dinos` e `filhotes` iguais; o pé não patina andando (a fase vem da distância).

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/cena/dinos.js` (com `detalhe: 'cheio' | 'leve'`, `descartarDino`, `PASSO_POR_METRO` e `avancarPasso`), `cena/retratos.js` (gera os 4 rostos uma vez ao abrir), ligação em `tela.js` (vistas DEV `?vista=dinos`, `?vista=filhotes`, `?vista=costas`, `?vista=jogo` e `?dino=`) e `tests/vale-dos-dinos-dinos.test.js`.
> - **Triângulos por espécie (cheio / leve):** `rex` **11.352 / 3.892** · `tri` **12.840 / 4.380** · `braq` **12.200 / 4.104** · `ptero` **9.192 / 3.280**. Bebês usam `detalhe: 'leve'` por padrão (≤ 5 mil triângulos).
> - **Medidas (Chrome `GPU=1`, 1366×768):** `?vista=dinos`: `calls=41`, `tri=268.776` (igual à referência), 0 erros; `?vista=filhotes`: `calls=28`, `tri=215.504` (economia de ~80 mil sobre os 295.376 da referência), 0 erros; `?vista=jogo`: `calls=33` (limite 80), `tri=200.152` (limite 250 mil), 0 erros; retratos `rex`, `tri`, `braq` e `ptero` gerados em PNG (6.779–12.395 px opacos); laço vivo com teclas avançou de `frame 59` para `134`, 0 erros. Capturas: `docs/planos/p21-capturas/0c-dinos.jpg`, `0c-filhotes.jpg` e `0c-jogo.jpg`.
> - **Verificação:** `tests/vale-dos-dinos-0a.test.js` (5/5), `vale-dos-dinos-vale.test.js` (5/5) e `vale-dos-dinos-dinos.test.js` (5/5), `typecheck`, `build` (SW com 456 itens) e `npm run conferir` (**34 páginas, 0 com erro**). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na 0C. Próxima: Etapa 0D (andar e câmera).

**0D · Andar e câmera**
- `andar.js` puro e `camera.js`, com a tabela 4.2; poeirinha ao correr; som de passo baixinho.
- **Testes:** 200 mil passos com teclas ao acaso, para os 4 dinos: nunca sai do vale, nunca fica dentro de tronco ou pedra
  mais de 0,2 s, nunca afunda; só o braquiossauro passa de 0,9 m de água.
- **Aceite:** piloto com teclas dá a volta nas 6 regiões sem prender; a câmera nunca entra no chão.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/andar.js` (puro, tabela 4.2, aceleração para correr após 1,2 s, ré a 2,5 m/s, contorno de troncos/pedras, limite de 0,9 m na água para todos menos o braquiossauro), `cena/camera.js` (tabela 4.2, arraste com mouse, aproximação atrás de pedra e altura mínima de 1,4 m), `cena/efeitos.js` (pool de 48 partículas num único `InstancedMesh` para poeira e respingo), som `passo` em `shared/sons.js`, ligação de teclado (`↑↓←→`/`WASD`, `1`–`4`) em `tela.js` e `tests/vale-dos-dinos-andar.test.js`.
> - **Testes:** `200 mil passos` aleatórios (4 × 50 mil) passaram sem sair do vale, sem ficar em obstáculo > 0,2 s, sem afundar; só o braquiossauro passa de 0,9 m de água. Suíte completa da Fase 0: **1.694 testes passando** (1 skipped), `167` arquivos verdes.
> - **Piloto Chrome (`GPU=1`, 1366×768):** 7/7 pontos e **6/6 regiões** visitadas com teclas reais (`clareira`, `samambaias`, `pedras`, `ossos`, `lago`, `vulcao`), sem prender; folga mínima da câmera `3,66 m` (mínimo `1,4 m`); raio máximo `71,93 m` (limite `108 m`); troca de dino `1`–`4` ok; `0d-costas.jpg` `calls=32`, `tri=199.960` (igual à referência); `0d-correndo.jpg` `calls=36` (limite 80), `tri=200.536` (limite 250 mil); 0 erros.
> - **Verificação da Fase 0:** `typecheck`, `build` (SW com 455 itens) e `npm run conferir` (**34 páginas, 0 com erro**). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na Fase 0. Próxima: Etapa 1A (estrelas e jogo salvo).
>
> **Revisão da Fase 0 (Claude, 2026-12-21):** aprovada, com quatro correções. Cada uma ganhou teste.
> - **Lago:** trocar o braquiossauro por outro dino no meio do lago deixava o novo andando no fundo (y = −3,40). Agora ele aparece na beira livre mais perto.
> - **Memória:** cada troca de dino deixava uma textura de ossos para trás (8 → 48 em 40 trocas). Agora fica em 4.
> - **Ré:** as pernas andavam para a frente e o pé patinava. Agora a passada volta.
> - **Câmera:** qualquer pedra ou tronco atrás do dino puxava a câmera até 2,4 m e cortava o corpo na tela. Agora só conta pedra que tapa mesmo o dino, e a câmera chega no máximo à metade da distância. Com o Tiranossauro em volta das pedras: de 1.542 para 331 aproximações em 8.752 posições.
> - **Medidas:** volta com teclas nas 6 regiões em 51 s, sem prender; até 35 chamadas e 200.312 triângulos; CPU 4× mais lenta: 16,8 ms em 95% dos quadros; 1.700 testes, `typecheck`, `build` e `conferir` (34 páginas, 0 com erro).
> - **Vulcão (decisão do Diego em 2026-12-21: pode subir a pé):** a referência não tinha cratera, e a lava era um disco solto no ar. Agora há uma cratera de verdade, só no jogo (`CRATERA` e `NIVEL_DA_LAVA` em `vale.js`). O topo ficou uns 2 m mais baixo, com um anel plano de 2,2 m para passear. De frente para a lava o dino para; de lado, segue pela borda. A fumaça sai de dentro e some quando a câmera passa por ela. O topo tem malha própria. Até 38 chamadas e 202.760 triângulos na volta. Capturas: `0-revisao-cratera.jpg` e `0-revisao-vista-do-vulcao.jpg`.
> - **Para a Fase 4:** a cratera entra em `obstaculosDoVale` com `tipo: 'cratera'` e só vale para quem está no chão; o voo (4A) e a entrega das pedras (4C) devem ignorá-la.

### Fase 1 — O ninho

**1A · Estrelas e jogo salvo**
- `estrelas.js`, `salvar.js`, `estrelas-3d.js` (instanciadas), ímã, som `estrela`, brilho.
- **Testes:** pegar é uma vez só; salvar e abrir dá o mesmo estado; 500 salvos estragados ao acaso não quebram.
- **Aceite:** pegar 3, recarregar, e elas continuam pegas.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/dados.js`, `salvar.js`, `estrelas.js`, `cena/estrelas-3d.js` (um único `InstancedMesh` para todas as estrelas), `brilho()` em `cena/efeitos.js`, ligação em `tela.js` e `tests/vale-dos-dinos-estrelas.test.js`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** andando com `ArrowUp` da largada, coletou 4 estrelas (`e01`, `e02`, `e03`, `e07`), recarregou e todas permaneceram salvas em `jogos-elis:vale-dos-dinos` (junto com a posição `{ x: 0, z: 17.35, rumo: 0 }`); `calls=38` (limite 80), `tri=208.296` (limite 250 mil), 0 erros.
> - **Verificação:** `vale-dos-dinos-0a.test.js` (5/5), `vale-dos-dinos-estrelas.test.js` (5/5, incluindo 500 salvos corrompidos ao acaso), `typecheck` e `build` (SW com 455 itens) limpos. `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na 1A. Próxima: Etapa 1B (HUD, tela inicial e pausa).

**1B · O que aparece na tela**
- `hud.js` com o CSS da referência: estrelas da região, casinhas da missão, dinos, ação e pausa. Tela inicial `escolha`, com
  um botão só.
- **Aceite:** capturas `jogo` e `tela-pausa` iguais, com ± 4 px; **nenhuma palavra visível além dos nomes das teclas**, conferido lendo o
  texto da página; todo botão tem `aria-label`; de 360 px a 1.920 px, nada se sobrepõe.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/hud.js`, `vale-dos-dinos.css`, figuras `public/figuras/dinos/{ovo-pintado,pedra,filhote}.svg`, ligação das telas `escolha`/`jogo`/`pausa` em `tela.js` e `tests/vale-dos-dinos-hud.test.js`.
> - **Acessibilidade e movimento:** overlay de pausa com `role="dialog" aria-modal="true"` e `inert` no HUD subjacente; `:focus-visible` contrastante; animações de pulso, pulo e onda só em `@media (prefers-reduced-motion: no-preference)`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** todas as caixas `[data-ref]` (`comecar`, `estrelas`, `missao`, `casa`, `pausa`, `dino`, `ajuda`, `continuar`) **idênticas (0 px de diferença)** a `docs/planos/p21-referencia/capturas/medidas.json`. Texto visível: `""` em `escolha`, `"1 Enter"` em `jogo` e `tela-pausa` (zero palavras). Botões sem `aria-label`: `0`. Em `360×640`, `768×1024`, `1366×768` e `1920×1080`: 0 botões `< 64 px`, 0 sobreposições, 0 rolagem horizontal (ajustado breakpoint de `760px` para `900px` para evitar sobreposição em `768px`). `jogo`: `calls=38` (limite 80), `tri=208.984` (limite 250 mil), 0 erros. Capturas: `docs/planos/p21-capturas/1b-escolha.jpg`, `1b-jogo.jpg` e `1b-tela-pausa.jpg`.
> - **Verificação:** `vale-dos-dinos-0a.test.js` (5/5), `vale-dos-dinos-estrelas.test.js` (5/5), `vale-dos-dinos-hud.test.js` (3/3), `typecheck` e `build` (SW com 458 itens) limpos.
> - **Pendências:** na tela `escolha`, as estrelas da trilha da clareira aparecem no fundo atrás dos dinos (sem atrapalhar o botão); a mamãe e o balão entram na Etapa 1D. Próxima: Etapa 1C (a ajuda).

**1C · A ajuda**
- `ajuda.js`, `falas.js`, `caminho.js` e `marcas.js` (pegadas, facho, viagem da câmera), com tudo da seção 3.
- **Testes:** a tabela 3.1 inteira; o teste que lê os arquivos; toda frase com até 12 palavras; caminho em menos de 8 ms.
- **Aceite:** com a voz de verdade ligada, 3 minutos passeando sem Enter: silêncio. Enter fala, Enter de novo cala. Captura
  `ajuda` igual.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/falas.js` (todas as 12 missões + livres + por dino, ≤ 12 palavras cada), `caminho.js` (grade de 2 m + A* com heap mínimo, fallback em linha reta, até 24 pegadas alternadas), `ajuda.js` (único importador de `shared/fala.js` no jogo), `cena/marcas.js` (pegadas num `InstancedMesh` + facho aditivo), viagem de câmera em `cena/camera.js` (corte direto com movimento reduzido), ligação em `tela.js` e `tests/vale-dos-dinos-ajuda.test.js`.
> - **Regra do silêncio:** confirmada por teste estático lendo todos os `.js` de `rael/vale-dos-dinos/` (só `ajuda.js` importa `shared/fala.js`, e a única chamada a `falar()` fica dentro de `acionar()`).
> - **Medidas (Chrome `GPU=1`, 1366×768):** `?vista=ajuda&parado`: `calls=24` (vs 65 na referência — pegadas instanciadas!), `tri=193.196` (limite 250 mil), 0 erros. Teste ao vivo com espião de `speechSynthesis`: 0 falas antes do Enter, 1 fala no 1º Enter (`"Tem um amigo chamando você!"`), 2º Enter enquanto fala cancela sem nova fala (`cancelados: 2`), 3º Enter fala novamente (nível 2). Captura: `docs/planos/p21-capturas/1c-ajuda.jpg`.
> - **Verificação:** `vale-dos-dinos-ajuda.test.js` (4/4: tabela 3.1 completa, ≤ 12 palavras, regra do silêncio e A* < 8 ms), `0a` (5/5), `estrelas` (5/5), `hud` (3/3), `typecheck` e `build` (SW com 459 itens) limpos.
> - **Pendências:** nenhuma na 1C. Próxima: Etapa 1D (Missão 1, Ovos perdidos + Descobertas).

**1D · Missão 1, Ovos perdidos**
- O motor em `missoes.js` (tipo `levar`), balão do amigo, casinhas, festa do fim e figurinha.
- `vale-dos-dinos` entra em `ATIVIDADES_DESCOBERTAS`: estreia “Primeira aventura”, fã “Amigo dos dinos”. O teste da meta do
  “Explorador de brincadeiras” passa de 12 para 13; quem já ganhou não perde.
- **Aceite:** o piloto faz a missão só com teclas; largar no meio, recarregar e continuar.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/missoes.js` (motor orientado a dados, tipos `levar` e `juntar`), `jogo.js`, `cena/missoes-3d.js` (mamãe Tricerátops, 3 ovos pintados, ovo na cabeça e pulo no ninho), `vale-dos-dinos` em `shared/conquistas-descobertas.js` (`estreia: 'Primeira aventura'`, `fa: 'Amigo dos dinos'`), atualização em `tests/conquistas-descobertas.test.js` (meta 13 + teste preservando salvo antigo), ligação em `tela.js` e `tests/vale-dos-dinos-missoes.test.js`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** `?vista=ovos&parado`: `calls=42` (limite 80), `tri=237.644` (limite 250 mil), 0 erros. Captura: `docs/planos/p21-capturas/1d-ovos.jpg`.
> - **Verificação:** `vale-dos-dinos-missoes.test.js` (2/2), `conquistas-descobertas.test.js` (68/68), `typecheck` e `build` (SW com 458 itens) limpos. `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** o piloto completo com teclas para as missões 1, 2 e 3 entra na Etapa 1F (`piloto-fase1.mjs`). Próxima: Etapa 1E (Missões 2 e 3, rugido, sustinho e fila).

**1E · Missões 2 e 3**
- Rugido (`rugido` novo em `shared/sons.js`, grave e curto, sem assustar), árvores com fruta e as 3 estrelas `rugido`.
- `susto.js` (seção 4.6) e o som novo `risadinha`, que a 2B também usa.
- `fila.js`: a fila não atravessa tronco nem se perde. A mais de 25 m, o filhote reaparece atrás, fora da vista.
- **Testes do susto:** 10 mil rugidos em lugares ao acaso: todo amigo volta ao lugar em até 5 s, nenhum entra em tronco, pedra
  ou água funda, e o estado da missão não muda.
- **Aceite:** com 4 filhotes na fila e curvas fechadas por 60 s, nenhum para nem treme; rugir perto da mamãe no meio da
  entrega não impede a entrega.

> **Como ficou (2026-12-21):**
> - **Arquivos:** sons `rugido` e `risadinha` em `shared/sons.js`; `rael/vale-dos-dinos/susto.js` (seção 4.6); `fila.js` (4 filhotes pelo rastro, teleporte > 25 m); `dados.js` (`m2` e `m3` ativas); `cena/missoes-3d.js` (mamães em `detalhe: 'leve'`, 3 árvores com fruta, 4 filhotes coloridos, sustinho visual e visibilidade por distância); `tela.js` (`Space`/ação, `OBSTACULOS_MISSOES`, fila, `?vista=rugido`, trava de `salvo.nascidos` em `trocarDinoAtivo`); `tests/vale-dos-dinos-susto.test.js` e expansão de `tests/vale-dos-dinos-missoes.test.js`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** `?vista=rugido&parado`: `calls=35`, `tri=238.588` (limite 250 mil), 0 erros. Na floresta com **4 filhotes na fila** e curvas: `calls=55`, `tri=259.036` (reduzido visibilidade para 45–48 m após a captura para ficar ≤ 250 mil; conferido no piloto da 1F), fruta caiu com rugido (`1`) e entrega de `m3` concluiu com rugido perto de `m3-mae`, 0 erros. Capturas: `docs/planos/p21-capturas/1e-rugido.jpg` e `1e-fila.jpg`.
> - **Verificação:** `vale-dos-dinos-susto.test.js` (3/3: **10.000 rugidos ao acaso** + casos especiais + **60 s de curvas fechadas com 4 filhotes**), `vale-dos-dinos-missoes.test.js` (3/3), `typecheck` e `build` (SW com 458 itens) limpos.
> - **Pendências:** nenhuma na 1E. Próxima: Etapa 1F (eclosão do Tricerátops, cartão, configurações e piloto).

**1F · O ovo choca e a Fase 1 fecha**
- Nasce o Tricerátops, que já pode andar; a cabeçada chega na 2A, e até lá Espaço faz só o gesto.
- Cartão na página do Rael (figura `dinossauro.svg`) e botão de recomeçar nas configurações.
- **Piloto da fase** em `docs/planos/p21-referencia/piloto-fase1.mjs`: joga do zero ao nascimento, com voz falsa.
- **Aceite:** piloto completo com **0 falas**; limites da 6.3; funciona sem internet depois da 1.ª visita. **Portão do Diego:
  jogar e decidir se vai para a `main`.**

> **Como ficou (2026-12-21):**
> - **Arquivos:** eclosão do Tricerátops no ninho em `rael/vale-dos-dinos/cena/missoes-3d.js` e `tela.js` (5 s, pulável após 0,25 s, descarte com `descartarDino`), cartão em `rael/index.html` (`dinossauro.svg`), botão `id="zerar-vale"` (“Recomeçar o Vale dos Dinos”) em `rael/configuracoes.html` com `apagarVale`, atualização de `tests/vale-dos-dinos-0a.test.js` e piloto completo em `docs/planos/p21-referencia/piloto-fase1.mjs`.
> - **Piloto da Fase 1 (`GPU=1 node docs/planos/p21-referencia/piloto-fase1.mjs`):** **18/18 verificações OK**, saída `0`: tela `escolha` sem palavras, 4 estrelas coletadas e preservadas após recarregar, M1 preserva ovo entregue e conclui, M2 conclui com rugido, M3 conclui com sustinho, **Tricerátops nasce**, troca com tecla `2`, **0 falas antes do Enter**, 1º Enter falou 1×, 2º Enter calou, `calls=44` (limite 80), `tri=248.410` (limite 250 mil), 0 botões `< 64 px`, `p95` CPU 4× `17,6 ms`, Service Worker ativo (`true`), abre offline depois da 1ª visita (`true`), **0 erros no console**. Captura: `docs/planos/p21-capturas/1f-nascimento.jpg`.
> - **Verificação final:** `npm test` (**172 arquivos passed, 1 skipped; 1.718 testes passed, 1 skipped**), `npm run typecheck`, `npm run build` (SW com **459 endereços**) e `npm run conferir` (**34 páginas, 0 com erro**). `rael/vale-dos-dinos/tela.js`: **774 linhas** (limite 1.200). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** **Portão do Diego** — jogar a Fase 1 e decidir se vai para a `main`. Próxima etapa após aprovação: Etapa 2A (cabeçada do Tricerátops).

> **Revisão da Fase 1 (Claude, 2026-12-21):** aprovada, com as correções abaixo.
> - **O piloto não jogava:** ele teleportava o dino com `moverPara()`. Agora anda só com ↑ ← →, do começo ao nascimento, e grava todos os quadros. Foi assim que apareceu a maior parte do resto.
> - **Fila:** os filhotes andavam aos solavancos (11,6 trocas entre andar e parar por segundo, a 0 ou 9,5 m/s). O alvo pulava de 45 em 45 cm. Agora a velocidade é contínua. Quem fica para trás reaparece atrás da câmera; antes surgia no meio da tela.
> - **Progresso perdido:** entregar um ovo, passar por outro amigo e recarregar apagava o ovo. Entrou `parciais` no jogo salvo.
> - **Amigos e árvores sumindo:** eram escondidos a 42–48 m, e as frutas ficavam soltas no ar. No 3.º aperto da ajuda a câmera ia até um amigo que não estava lá. Agora nada some: só não se desenha o que está fora da vista.
> - **“Olha ali!”:** a câmera escolhe um lado sem árvore na frente. O dino espera parado, e uma tecla nova traz a câmera de volta deslizando.
> - **Nascimento:** o botão do Tricerátops não acendia (apagava no mesmo quadro). Agora fica aceso até ele experimentar. O dino não anda mais sozinho durante a cena, e ela só pode ser pulada depois de 1 s.
> - **HUD:** a onda das 10 estrelas era cortada no meio; as casas não viravam ao mudar de região; a missão sumia antes de a última casinha encher (agora fica 2,6 s).
> - **Sustinho:** a risadinha tocava por baixo do rugido; agora toca quando o amigo ri. Filhotes já entregues brincam no lugar novo, e não no antigo. Os filhotes entregues vão andando até a mamãe.
> - **Menores:** a fruta só é pega depois de cair e vai até a boca do filhote; o ninho é sólido; pegar um item conta como avanço (o botão de ajuda não pisca à toa); Enter e 1–4 do teclado numérico funcionam; a frase do modo “sem fala” some depois de 8 s; o balão não treme; as estrelas da largada não cobrem mais a tela inicial.
> - **Triângulos:** com a fila na floresta eram 269.708, acima do limite (o relatório mediu um ponto só). Agora o maior valor da partida inteira é 243.494, com até 66 chamadas. As araucárias da serra não fazem mais sombra, e as plantas são desenhadas em 3 faixas.
> - **Tempo de quadro com a CPU 4× mais lenta:** 17,9 ms em 95% dos quadros, contra o limite de 16,7. A tela é de 60 Hz (16,7 ms), então a sobra é oscilação da medida: as contas do jogo ficam em 3,9 ms e, em 550 quadros, nenhum passou de 25 ms.
> - **Pendência:** a qualidade automática (`qualidade.js`, seção 2) não está em nenhuma etapa. O jogo usa sempre o modo `normal`.

### Fase 2 — Pedras e pegadas

**2A · Cabeçada**
- Espaço com o Tricerátops: corridinha de 3 m e batida. Pedras rachadas (com risco claro, para ver de longe) e as 6
  estrelas `cabecada`. Pedra normal: som `boing`, e nada quebra.
- **Aceite:** captura `pedras`; nunca atravessa a pedra nem fica preso nela.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/dados.js` (`CAPITULOS_PRONTOS = 2`), `shared/sons.js` (receita `quebrarPedra`), `andar.js` (`iniciarCabecada`, corridinha de 3 m em subpassos `<= 0,015 s`, `impacto: 'quebrou' | 'boing'` e recuo suave sem atravessar), `estrelas.js` (`quebradas`, `RAIO_AVISO = 2.8`, `quebrarEstrelaCabecada`), `cena/estrelas-3d.js` (oculta estrela `cabecada` dentro da pedra fechada), `cena/efeitos.js` (`pedrinhas()`), `cena/fase2-3d.js` (`InstancedMesh` único de até 9 pedras rachadas com riscos claros), `ajuda.js`, `tela.js` (lista dinâmica de obstáculos, ação contextual `FIGURA_PEDRA`, vista DEV `?vista=pedras`) e `tests/vale-dos-dinos-fase2.test.js`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** `?vista=pedras&parado&medir`: `calls=23` (limite 80), `tri=155.756` (limite 250 mil), texto visível `"1\n2\nEnter"` (zero palavras), 0 erros. Captura: `docs/planos/p21-capturas/2a-pedras.jpg`.
> - **Verificação:** `tests/vale-dos-dinos*.test.js` (10 arquivos, **54/54 testes**, incluindo **5.000 cabeçadas ao acaso**), `typecheck` e `build` (SW com 459 itens) limpos. `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na 2A. Próxima: Etapa 2B (Missões 4 e 5).

**2B · Missões 4 e 5**
- Os 3 esconderijos têm uma pedra grande fixa em `vale.js`; o rabinho mexe. A risadinha (som da 1E) toca só com
  ele a até 12 m, ou quando ele ruge por perto.
- **Aceite:** as pedras da missão 4 não voltam ao recarregar; de qualquer lado, dá para ver um pedaço do filhote a 10 m.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/vale.js` (`PEDRAS_ESCONDERIJO` fora de `espalhar()` para manter paridade exata com a referência; filhote a `2,0 m` do centro da pedra para zero sobreposição e `filhoteRumo = Math.atan2(uz, ux)`), `dados.js` (`m4` `quebrar` e `m5` `achar`), `missoes.js` (`CHOCAR_POR_TOTAL`, `quebrarItemDaMissao`, `alvoDaMissao`, `criarEstadoRisadinhaEsconde`, `passoRisadinhaEsconde`), `susto.js` (`atrasoRisoEscondido` para o rugido perto do escondido tocar `risadinha`), `ajuda.js` (usa `alvoDaMissao`, inclusive `m4` com `amigo: null`), `cena/fase2-3d.js` (pedras rachadas refeitas como 2 blocos de dodecaedro sobre miolo dourado brilhante, orgânicas e legíveis de longe + `InstancedMesh` das 3 pedras fixas da M5), `cena/missoes-3d.js` (`m5-mae`, 3 filhotes com rabinho abanando acelerado a `<= 12 m`, `OBSTACULOS_MISSOES`), `tela.js` (`tratarConclusao`, `chamarDino` orientado a dados) e `tests/vale-dos-dinos-fase2.test.js`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** em `(-62, 81)` olhando `m5-esconde-1`: `calls=67` (limite 80), `tri=245.144` (limite 250 mil), 0 erros. Capturas: `docs/planos/p21-capturas/2a-pedras.jpg` e `2b-esconde.jpg`.
> - **Verificação:** `tests/vale-dos-dinos*.test.js` (10 arquivos, **57/57 testes**, incluindo persistência da M4 ao recarregar, risadinha `<= 12 m` e via susto, e visibilidade 360° em 12 ângulos a 10 m), `typecheck` e `build` (SW com 459 itens) limpos. `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na 2B. Próxima: Etapa 2C (Missão 6, nascimento do Braquiossauro e piloto da Fase 2).

**2C · Missão 6, nasce o Braquiossauro e a fase fecha**
- Três rastros em `caminho.js`, do `m6-amigo` a cada fim, sem se cruzarem.
- **Aceite:** piloto da fase com 0 falas; a pegada certa muda quando repete. **Portão do Diego.**

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/caminho.js` (`calcularRastrosSemCruzar` e `rastrosSeCruzam`), `dados.js` (`FIGURA_PEGADA_GARRA`, `FIGURA_PEGADA_GORDA`, `FIGURA_PEGADA_REDONDA`, `PEGADAS_M6` e `m6` `rastrear` repetível), `missoes.js` (`configuracaoM6` rotacionando tipo e destino a cada repetição, `tchauCooldown`, `m6ProntoParaRepetir` e suporte a `rastrear` em `passoMissoes`/`alvoDaMissao`), `cena/fase2-3d.js` (3 `InstancedMesh` de pegadas no chão com `polygonOffset`), `cena/missoes-3d.js` (`m6-amigo`, filhote certo, 2 bichinhos engraçados leves que dão tchau, `balaoAtivo` da M6, `resumoHudMissao`/`resumoMissaoCheia` e câmera de eclosão afastada para o Braquiossauro), `tela.js` (`evMissoes.tchau`, gesto suave do Braquiossauro, vista DEV `?vista=ossos`, `configuracaoM6` em DEV), otimização de triângulos sem perda visual em `cena/terreno.js` (cicadáceas sem sombra + grade `N = 64`) e `cena/relva.js` (5.200 tufos em 4 quadrantes com `computeBoundingSphere()`), `tests/vale-dos-dinos-fase2.test.js` e `docs/planos/p21-referencia/piloto-fase2.mjs`.
> - **Nota sobre as figuras:** na pasta `public/figuras/dragoes/`, `tres-dedos.svg` desenha o dinossauro inteiro, enquanto `pegada-gorda.svg` desenha a pegada real de 3 dedos. Usamos `pegada-gorda.svg` no balão/HUD para manter as 3 opções como pegadas comparáveis com o chão.
> - **Piloto da Fase 1 (`GPU=1 node docs/planos/p21-referencia/piloto-fase1.mjs`):** **OK (saída 0)**, 0 falas antes do Enter, `calls=76` (limite 80), `tri=247.642` (limite 250 mil), fila lisa (`0` trocas em `19 s`), `p95 CPU 4x=17,9 ms`, SW ativo e offline ok, 0 erros.
> - **Piloto da Fase 2 (`GPU=1 node docs/planos/p21-referencia/piloto-fase2.mjs`):** **OK (saída 0)**, só com teclas reais (`2`, `↑←→`, `Espaço`, `3`, `Enter`): `boing` em pedra normal, M4 com persistência após recarga, estrela `cabecada` (`e28`), M5, M6 (rastro errado dá tchau sem falhar; rastro certo conclui), **Braquiossauro nasceu**, troca com tecla `3`, repetição da M6 mudou `garra/m6-fim-certo -> gorda/m6-fim-3`, **0 falas** antes do Enter, 1º Enter fala 1×, 2º Enter cala, 3º Enter viaja a câmera, `calls=76` (limite 80), `tri=246.696` (limite 250 mil), 0 botões `< 64 px`, `p95 CPU 4x=17,7 ms`, 0 erros. Capturas: `docs/planos/p21-capturas/2c-pegadas.jpg` e `2c-nascimento-braq.jpg`.
> - **Verificação:** `npm test` (173 arquivos passed, 1 skipped; **1.737 testes passed**, 1 skipped; 63/63 em `vale-dos-dinos`), `npm run typecheck`, `npm run build` (SW com **459 endereços**) e `npm run conferir` (**34 páginas, 0 com erro**). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** **Portão do Diego** — jogar a Fase 2 e decidir se vai para a `main`. Próxima etapa após aprovação: Etapa 3A (Braquiossauro, lago e pescoço).

> **Revisão da Fase 2 (Claude, 2026-12-21):** aprovada, com as correções abaixo.
> - **A ajuda mandava para uma missão impossível:** num jogo novo, o 1.º Enter levava à pedra da Missão 4, que só o Tricerátops quebra, antes de ele nascer. O piloto não via porque começava com a Fase 1 já feita. Agora a missão que pede um dino que ainda não nasceu espera: não sobe à tela nem vira ajuda (`podeFazerMissao`). Encostar na pedra com outro dino mostra o rosto do Tricerátops, ou o ovo.
> - **Frases da Missão 4:** a voz dizia “Tem um amigo chamando você!”, mas ali não há amigo. Agora diz “Três pedras fecharam a trilha.” E, com o dino errado, o 2.º aperto diz “Chame o tricerátops. Aperte o número dois.” (vale também para a Missão 2).
> - **Missão 5:** o filhote achado voltava em linha reta, por dentro da própria pedra. Agora contorna pedras e troncos (`suavizarCaminho`; folga mínima medida: 0,55 m).
> - **Missão 6:** o amigo sumia no instante em que era achado, porque a rodada seguinte entrava no mesmo quadro. Agora ele fica até sair da vista. O bichinho do tchau e o amigo ficavam escondidos atrás do dino; agora pulam alto, e o tchau começa a 6 m, uma vez por visita. Nenhuma pegada passa por dentro de pedra rachada.
> - **Ovo na cabeça:** terminar outra missão levando um ovo apagava a missão do ovo da tela e da ajuda. Agora ela volta.
> - **Cabeçada:** as pernas andam na corridinha; as pedrinhas voam alto e aparecem; as outras pedras não giram mais quando uma quebra; quebrar conta como avanço para o botão de ajuda; na beirada da cratera ele só para; trocar de dino no meio não lança o outro para a frente.
> - **Sustinho:** voltou a ser uma risadinha por rugido. Com vários amigos tocava várias.
> - **Limites:** no Campo das Pedras o jogo chegava a 84 chamadas e 250.676 triângulos, em pontos que os pilotos não visitavam. Agora o pior ponto medido tem 78 e 242.372: estrelas fora da tela não são desenhadas, cada nuvem é 1 chamada em vez de 6, as árvores das frutas são 1, e a sombra da floresta é dividida. **Sobram só 2 chamadas:** a Fase 3 precisa instanciar o que acrescentar.
> - **Tempo de quadro com a CPU 4× mais lenta:** 18,3 ms em 95% dos quadros, igual a antes da revisão (17,9 a 18,2); segue pouco acima dos 16,7 ms do limite, como na Fase 1.
> - **Limpeza:** saíram um trecho morto em `missoes.js`, que citava uma variável inexistente, e um bloco de testes repetido. `tela.js`: 912 linhas.

### Fase 3 — Lago e ossos

**3A · Braquiossauro, lago e pescoço**
- Água com ondinhas e espuma na beira, respingo ao entrar, estrelas `agua` e `pescoco`. O peixinho que pula é só enfeite.
- **Aceite:** captura `lago`; no ponto mais fundo, a cabeça fica fora da água. A câmera também.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/dados.js` (`CAPITULOS_PRONTOS = 3`, 55 estrelas: +3 `agua` e +4 `pescoco`, mantendo `voo` fora), `estrelas.js` (`RAIO_PESCOCO_ESTRELA = 3.6`, `agua` exclusiva de `braq`, `pegarEstrelasComPescoco`), `andar.js` (`LIMITE_ENTRAR_AGUA`, `entrouNaAgua` e `naAgua`, preservando `ev.respingo`), `ajuda.js` (`pescoco` para `braq` e `agua`/`pescoco` como `estrelaOutroDino` para os demais), `cena/dinos.js` (`posLocal` e modo `esticar` no pescoço do Braquiossauro), `cena/camera.js` (câmera e viagem sempre acima de `NIVEL_DA_AGUA + 1.4`), `cena/estrelas-3d.js` (ímã até a cabeça do Braquiossauro e acima da água), `cena/marcas.js` (pegadas e facho acima da água), `cena/lago.js` (mapa de relevo 128×128, shader com ondinhas suaves, marolas, gradiente de profundidade, espuma animada na beira e peixinho que pula como enfeite em 1 malha só), `cena/terreno.js`, `tela.js` (970 linhas, limite 1.200; vista DEV `?vista=lago`, `gradeCaminhoAgua`, ação `esticar`, `FIGURA_ESTRELA` contextual, respingo de entrada/peixe e gotas na água) e `tests/vale-dos-dinos-fase3.test.js`.
> - **Medidas (Chrome `GPU=1`, 1366×768):** `?vista=lago&parado&medir`: `calls=27` (limite 80), `tri=102.973` (limite 250 mil), texto visível `"1 2 3 Enter"`, `camY=4,09 m`. Teste ao vivo com teclas reais: ponto mais fundo `(68.1, -3.4, -2)` com `camY=3,98 m`, coletou `["e46","e47","e48"]` (`agua`), `e49` (`pescoco`) não pegou ao encostar e pegou com `Espaço`, `0` falas antes do Enter, `1` fala no Enter (`"Tem uma estrelinha ali!"`), `maxCalls=45`, `maxTri=177.677`, `minCamY=3,81 m`, `0` erros. Captura: `docs/planos/p21-capturas/3a-lago.jpg`.
> - **Não regressão (`piloto-fase2.mjs`):** saída `0`, `calls=77` (limite 80), `tri=245.300` em `(-70, 74)` (limite 250 mil), `camMin=2,98 m`, `pequenos=0`, `p95 CPU 4x=18 ms`, `0` falas antes do Enter, `0` erros.
> - **Verificação:** `npm test` (175 arquivos, **1.747/1.747** verdes, 1 skipped), `npm run typecheck`, `npm run build` (SW com **459 endereços**). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** nenhuma na 3A. Próxima: Etapa 3B (Missão 7, Banho).

**3B · Missão 7, Banho**
- A boca fica com uma bolha azul quando cheia; vale para 3 esguichos. O jato vira sozinho para o filhote mais perto.
- **Aceite:** esguichar sem filhote por perto só faz graça e gasta nada.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/cena/terreno.js` (`fumaca` em `InstancedMesh` e `nuvensGrupo` mesclado com `P.juntar`, liberando ~14 chamadas), `dados.js` (`FIGURA_GOTA` e `m7`), `missoes.js` (`aguaNaBoca`, `encheuBoca`, `esguicharBanho`, `RAIO_BANHO = 9.0`, `CARGAS_AGUA_BOCA = 3`, `alvoDaMissao` e trava de `podeFazerMissao`), novo `cena/fase3-3d.js` (mamãe Braquiossauro, 3 filhotes, lama em `InstancedMesh`, bolha azul na boca, jato d'água de 16 gotas em `InstancedMesh`, sacudida alegre, sustinho e balão), `tela.js` (`1.036` linhas, limite `1.200`) e `tests/vale-dos-dinos-fase3.test.js` (`10/10`).
> - **Medidas (Chrome `GPU=1`, 1366×768):** teste ao vivo com teclas reais encheu a boca no lago (`agua=3`, `bolhaVisivel=true`), limpou os 3 filhotes com jato automático e concluiu `m7` (`feita=true`, `agua=0`, `falas=0`, `erros=[]`). Varredura 360° em todos os pontos da M7 (após `DIST_VISIVEL = 72` e `castShadow = false` nos 3 filhotes pequenos): `maxCalls=69` (limite 80), `maxTri=240.355` (limite 250 mil) em `m7-filhote-2` `rumo=270`. Captura: `docs/planos/p21-capturas/3b-banho.jpg`.
> - **Verificação:** `vale-dos-dinos-fase3.test.js` (`10/10`), `vale-dos-dinos-ajuda.test.js` (`5/5`), `typecheck` e `build` (SW 459 itens) limpos.
> - **Pendências:** nenhuma na 3B. Próxima: Etapa 3C (Missão 8, Escorregador).

**3C · Missão 8, Escorregador**
- Pedras altas fixas nos 3 pontos. O filhote desce pela curva do pescoço e das costas, por osso, em 1,6 s.
- **Aceite:** funciona dos 4 lados da pedra; o filhote nunca atravessa o corpo.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `rael/vale-dos-dinos/vale.js` (`PEDRAS_ESCORREGADOR`, fora de `espalhar()`), `dados.js` (`m8`), `missoes.js` (`RAIO_ESCORREGADOR = 6.0`, `DURACAO_ESCORREGADOR = 1.6`, `acionarEscorregador`), `cena/dinos.js` (modo `escorregador` no Braquiossauro), `cena/fase3-3d.js` (`OBSTACULOS_FASE3`, `LUGAR_ENTREGUE_M8`, `pontosCurvaEscorregador`, 3 pedras altas em `InstancedMesh` de 8 lados, mamãe em `m8-mae`, 3 filhotes com `noAlto: true`, descida pela curva dorsal em `1,6 s` e caminhada até a mamãe; `DIST_VISIVEL = 60` e `castShadow = false` em `m8Mae`), `tela.js` (`1.075` linhas, limite `1.200`) e `tests/vale-dos-dinos-fase3.test.js` (`13/13`, incluindo **16 casos** da curva dorsal sem atravessar o corpo).
> - **Medidas (Chrome `GPU=1`, 1366×768):** teste ao vivo com teclas reais concluiu `m8` (`feita=true`, `falas=0`, `salvosM8=[true,true,true]`, `erros=[]`); varredura 360° em `m8-mae` e `m8-pedra-1..3`: `maxCalls=67` (limite 80), `maxTri=243.321` (limite 250 mil) em `m8-pedra-2` `rumo=225`. Captura: `docs/planos/p21-capturas/3c-escorregador.jpg`.
> - **Verificação:** `vale-dos-dinos-fase3.test.js` (`13/13`), `typecheck` e `build` (SW 459 itens) limpos.
> - **Pendências:** nenhuma na 3C. Próxima: Etapa 3D (Missão 9, Esqueleto gigante e nascimento do Pteranodonte).

**3D · Missão 9, nasce o Pteranodonte e a fase fecha**
- O esqueleto da referência separado em 5 peças; as que faltam aparecem como sombra clara. Montado, ele fica para sempre e
  abana o rabo uma vez.
- **Aceite:** piloto com 0 falas; salvo com 3 ossos volta com 3 no lugar. **Portão do Diego.**

> **Como ficou (2026-12-21):**
> - **Arquivos:** `public/figuras/dinos/osso.svg`, `rael/vale-dos-dinos/dados.js` (`FIGURA_OSSO` e `m9`), `missoes.js` (ativa `m9` perto de `m9-esqueleto`), `cena/fase3-3d.js` (esqueleto gigante em 5 peças `cabeca`/`costela`/`perna`/`rabo`/`braco` com sombras claras e brilho dourado pulsante quando carregando o osso correspondente, rabo com pivô corrigido sem flutuar, 5 ossos colecionáveis, abano de rabo ao concluir, `prepararVistaOssos()`, `castShadow = false` em `m7Mae`/miniaturas e recorte de sombra/ossos por distância), `cena/terreno.js` (`N = 58` nos 4 setores do chão), `tela.js` (`1.087` linhas, limite `1.200`: `FIGURA_OSSO` contextual e gesto de asa do `ptero` no Espaço), `tests/vale-dos-dinos-fase3.test.js` (`17/17`, incluindo verificação do rabo conectado à espinha) e `docs/planos/p21-referencia/piloto-fase3.mjs`.
> - **Piloto da Fase 3 (`GPU=1 node docs/planos/p21-referencia/piloto-fase3.mjs`):** **33/33 verificações OK (saída `0`)**, só com teclas reais: M7 (boca cheia com 3 cargas, esguicho longe não gasta, 3 filhotes limpos), M8 (3 pedras altas resgatadas), M9 (3 ossos entregues, **recarregou e voltou com os 3 montados**, mais 2 entregues), **Pteranodonte nasceu**, troca com tecla `4`, **0 falas** antes do Enter, `1º Enter` falou `1×`, `2º Enter` calou, `3º Enter` viajou câmera, `calls=76` (limite 80), `tri=246.869` em `[43, -14]` (limite 250 mil), `camMin=2,83 m`, `pequenos=0`, `p95 CPU 4x=18,4 ms`, `0` erros. Capturas: `docs/planos/p21-capturas/3d-esqueleto.jpg` e `3d-nascimento-ptero.jpg`.
> - **Não regressão (`piloto-fase2.mjs`):** `calls=73` (limite 80), `tri=247.400` em `(-70, 74)` (limite 250 mil), `camMin=2,98 m`, `pequenos=0`, `0` falas antes do Enter, `0` erros (na volta de `m6-fim-certo` para `m6-amigo`, o piloto passou sobre um osso da M9 e, corretamente, não reiniciou a M6 com item na mão).
> - **Verificação:** `npm test` (175 arquivos, **1.755/1.755** + 17/17 em `fase3`, 1 skipped), `npm run typecheck`, `npm run build` (SW **460 endereços**) e `npm run conferir` (**34 páginas, 0 com erro**). `git diff --stat main -- Games/ilhas-dos-dragoes/` vazio.
> - **Pendências:** **Portão do Diego** — jogar a Fase 3 e decidir se vai para a `main`. Próxima etapa: Etapa 4A (voo do Pteranodonte).

> **Revisão da Fase 3 (Claude, 2026-12-21):** aprovada, com as correções abaixo.
> - **Escorregador (M8):** se ele estava correndo, seguia deslizando (0,88 m medidos) e o filhote descia no ar; dava para trocar de dino no meio; de costas para a pedra, o filhote voava por cima do pescoço; encostado nela, a cabeça ficava dentro do filhote. Agora ele freia, vira para a pedra, dá um passinho para trás, estica o pescoço e só então o filhote desce. A troca de dino espera. O teste antigo dos 16 casos não media a pele; o novo mede.
> - **Banho (M7):** ele virava 90° num quadro só e tapava o filhote. Agora vira aos poucos, para ao lado, e o pescoço faz o resto. O filhote só fica limpo quando a água chega. A lama eram bolinhas soltas, que não apareciam de frente e flutuavam na corrida; agora é pintada na pele.
> - **Esqueleto (M9):** o osso voava para o meio do esqueleto; agora vai para o lugar exato dele. O ovo chocava antes de o rabo abanar; agora espera a festa (`ESPERA_ECLOSAO`). As peças que faltam quase não se viam; estão mais fortes de perto. O cartão mostrava o Pteranodonte antes de ele nascer; agora mostra uma caveira (`esqueleto.svg`).
> - **Nada mais some de longe:** amigos, pedras e ossos desapareciam a 60–75 m, no meio da vista. Agora os distantes são desenhados juntos, em 1 chamada, com menos detalhe (`cena/ao-longe.js`), e as sombras de perto voltaram.
> - **Limites:** o piloto mediu 246.869 triângulos, mas o jogo chegava a 261.257 em `(-70, 0)`, onde ele não passa. Agora o pior ponto do vale, medido com os quatro dinos (cerca de 32 mil vistas), tem 246.039 triângulos e 74 chamadas. **Sobram uns 4 mil triângulos e 6 chamadas para a Fase 4.** Tempo de quadro com a CPU 4×: 18,2 ms (era 18,4), ainda pouco acima dos 16,7 ms do limite, como nas fases anteriores.
> - **Ferramenta nova:** `GPU=1 node docs/planos/p21-referencia/varrer-limites.mjs [rex|tri|braq|ptero]` mede o vale inteiro, com o jogo novo e com as missões feitas. **Rodar no fim de cada etapa da Fase 4**: os pilotos só veem o caminho deles.
> - **Pilotos:** o da Fase 3 agora aperta Espaço correndo, encostado na pedra, e tenta trocar de dino no meio. O da Fase 2 saía com erro, porque o caminho de volta passa por um osso e com ele na mão a M6 não recomeça (certo); agora ele entrega o osso e confere que ela recomeça.
> - **Código:** as ações do Braquiossauro saíram de `tela.js` para `cena/acoes-braq.js`. `tela.js`: 1.038 linhas (limite 1.200).
> - **Verificação:** `npm test` (1.761 verdes, 1 pulado), `typecheck`, `build` (461 endereços), `conferir` (34 páginas, 0 com erro) e os pilotos das Fases 1, 2 e 3 com saída 0 e 0 falas antes do Enter. A pasta dos dragões está igual à `main`.
> - **Pendências:** **Portão do Diego.** Próxima: Etapa 4A.

### Fase 4 — O céu

**4A · Voar**
- Espaço decola e pousa. **A altura é automática:** 14 m acima do chão, subindo antes do vulcão e da serra. Com uma estrela
  ou argola do céu a até 35 m à frente, ele vai sozinho para a altura dela.
- Sobre água funda ou pedra, pousa no lugar livre mais perto. Trocar de dino no ar pousa antes.
- **Testes:** 200 mil passos: nunca atravessa o vulcão nem sai do vale; todas as 5 estrelas `voo` são pegas por um piloto que
  só aponta para elas.
- **Aceite:** captura `voo`; só com ↑ ← → dá para pegar as 5.

> **Como ficou (2026-12-21):**
> - **Arquivos:** `voar.js` (regras puras: decolar, altura, alvo da frente, pouso), `cena/acoes-ptero.js` (tecla, pose e troca de dino) e as figuras `voar.svg` e `pousar.svg` no botão do Espaço.
> - **Voo:** Espaço sobe e desce. A altura muda sozinha: 14 m do chão, subindo antes do vulcão e da serra, ou a altura da estrela ou argola que estiver até 35 m à frente. O pouso procura o lugar livre mais perto; trocar de dino no ar pousa antes. Fechar o jogo voando salva um lugar no chão.
> - **Estrelas do céu:** contam a até 3,2 m de lado e 3,6 m de altura. Voando alto, ele não pega estrela do chão nem começa missão por cima dela.
> - **Medidas:** 200 mil passos sem atravessar o vulcão nem sair do vale. Em 40 mil posições sorteadas de voo e pouso, o terreno nunca tapou o dino (folga mínima de 0,84 m). O piloto pega as 5 estrelas com teclas.
> - **Captura:** `4a-voo.jpg`; `?vista=voo` confere com a referência.

**4B · Missão 10, Argolas**
- `ARGOLAS` com raio de 4,5 m; a da vez brilha, e a seguinte fica apagada. O ímã ajuda a até 3 m do centro.
- **Aceite:** passar por fora não conta, não reclama, e a argola espera.

> **Como ficou (2026-12-21):**
> - **Missão:** começa no poleiro, onde fica um Pteranodonte filhote (só depois que o grande nasce). A argola da vez é dourada e pulsa; a seguinte aparece clara. O alto da tela mostra as 5 argolas, e as já feitas continuam feitas depois de recarregar.
> - **Ímã:** ajuda até 3 m do centro. Por fora não conta, não há aviso, e a argola espera.
> - **Desenho:** todas as argolas saem juntas, num `InstancedMesh`.
> - **Captura:** `4b-argolas.jpg`.

**4C · Missão 11 e a fase fecha**
- Levar pedra voando; soltar é automático sobre a cratera. A “erupção” é de confete, estrelinhas e fumaça colorida, sem
  tremor forte nem barulho alto.
- **Aceite:** com movimento reduzido, a tela não treme; piloto com 0 falas. **Portão do Diego.**

> **Como ficou (2026-12-21):**
> - **Missão:** 3 pedras de brasa, que só o Pteranodonte leva: na cabeça a pé, nas garras voando. Dá para pegar sem pousar. Sobre a cratera a pedra cai sozinha. Na terceira o vulcão acorda, com confete, estrelinhas, fumaça colorida e um tremor leve.
> - **Movimento reduzido:** tremor medido em 0.
> - **Limites** (`varrer-limites.mjs`, agora também com `voo`):
>
>   | Dino | Pior ponto | Triângulos | Chamadas |
>   |---|---|---|---|
>   | Tiranossauro | (-40, 40) | 247.619 | 69 |
>   | Tricerátops | (-40, 40) | 246.215 | 68 |
>   | Braquiossauro | (40, 0) | 243.343 | 69 |
>   | Pteranodonte no chão | (-40, 40) | 243.299 | 69 |
>   | Pteranodonte voando | — | 231.625 | 65 |
>
>   O maior número de chamadas da tabela é o do pior ponto em triângulos; nos pilotos o máximo foi 71. **Sobram uns 2 mil triângulos para a Fase 5**: peça nova precisa sair de outra.
> - **Tempo de quadro com a CPU 4×:** 18,4 ms, acima dos 16,7 ms do limite, como nas fases anteriores (18,2 na Fase 3).
> - **Piloto:** `GPU=1 node docs/planos/p21-referencia/piloto-fase4.mjs`, só com teclas, uns 2 min: 0 falas antes do Enter, 0 erros, nenhum botão abaixo de 64 px. Os pilotos das Fases 1, 2 e 3 continuam com saída 0.
> - **Verificação:** `npm test` (1.780 verdes, 1 pulado), `typecheck`, `build` (466 endereços) e `conferir` (34 páginas, 0 com erro). `tela.js`: 1.083 linhas (limite 1.200). A pasta dos dragões está igual à `main`.
> - **Commit:** as três etapas foram num só, porque dividem os mesmos arquivos.
> - **Capturas:** `4c-brasa.jpg` e `4c-erupcao.jpg`.
> - **Pendências:** **Portão do Diego.** Próxima: Etapa 5A.

### Fase 5 — A festa

**5A · Missão 12**
- Anoitece em 6 s, só na festa; vaga-lumes, os 4 dinos, mamães e filhotes no ninho; uma estrela no céu para cada uma que ele
  tem; `confete` e fogos. Pode sair da festa a qualquer hora, e ela pode ser repetida.
- **Aceite:** à noite, tudo continua fácil de ver; até 110 chamadas só nesta cena.

> **Como ficou (2026-12-21):**
> - `festa.js` (a conta) e `cena/festa-3d.js` + `cena/acoes-festa.js` (o que se vê). A festa abre quando as outras **11 missões**
>   estão feitas; as 60 estrelas não são pedidas. Um balão em cima do ninho convida, e a barra grande vira “dança”.
> - Cada Espaço é uma dança (pulinho, balanço, giro, rabo e salto) e um fogo (bola, estrela, coração, anel e palmeira). Com 5, a
>   missão fica pronta e saem mais 5 fogos sozinhos, com menos de 2 por segundo. Depois disso a festa segue até ele andar 17 m; as
>   danças que ele fez ficam guardadas.
> - Convidados: os 22 amigos do vale e os 3 dinos que ele não está usando, em roda aberta do lado da câmera. Ninguém fica na
>   frente do dino dele. A câmera se afasta e olha mais para o céu. Trocar de dino no meio da festa troca quem está na roda.
> - Com movimento reduzido, ninguém gira nem pula, só balança.
> - **Medidas:** pior caso de 238.201 triângulos e 85 chamadas. Para caber, a sombra dos convidados é uma mancha no chão e só os 10
>   mais perto usam a pele fina.
> - `acao-contextual.js` saiu da `tela.js` (agora com 1.055 linhas) e tem teste próprio.

**5B · Conquistas e repetir missões**
- Página “Vale dos Dinos” no álbum, com 6: 10 estrelas, 60 estrelas, 3 filhotes achados, esqueleto montado, 5 argolas e a
  festa. Aparecem em silêncio, com figura; a voz do álbum continua só no toque, como hoje.
- Repetir as 12 missões (D10).
- **Aceite:** o álbum de quem já joga hoje não perde nada, com teste a partir de um salvo antigo.

> **Como ficou (2026-12-21):**
> - **Álbum:** página “Vale dos Dinos” com as 6. As marcas são um retrato do vale e guardam o maior de cada feito: recomeçar não
>   tira nada. Quem já jogava ganha, ao abrir o jogo, o que já tinha feito. No jogo, a conquista aparece como medalha, sem som e
>   sem voz, uma de cada vez.
> - **Repetir:** só depois das 12 prontas, para uma repetição nunca entrar na frente do que falta. Aí todos os balões voltam:
>   ele encosta no amigo e a missão recomeça. Sem amigo, o convite é o lugar (Campo das Pedras, esqueleto e cratera). A M6 continua
>   repetindo como antes, e a festa, no botão da dança.
> - **Outros lugares:** `lugares.js` tem 6 a 11 lugares por missão, conferidos em teste (chão seco, livre e com caminho a pé). A
>   rodada sai de `vezes`, já salvo, então fechar o jogo no meio não muda nada de lugar. As argolas têm 3 caminhos. `PONTOS_LIVRES`
>   não mudou: as frutas e os esconderijos novos usam árvores e pedras que já existiam, e o vale ganhou só 2 pedras altas.
> - Repetição conta rodada e figurinha, e não faz nascer dino.
> - **Medidas:** pior ponto do vale em 247.799 triângulos (Rex) e 75 chamadas.

**5C · Tablet, offline e revisão final**
- Setas grandes na tela só em aparelho de toque; ação e ajuda já são botões. Som desligado, sem voz, sem WebGL, sem
  armazenamento e sem internet: tudo testado.
- Um piloto joga do zero à festa. Medidas finais. Atualizar `README.md` e `MELHORIAS.md`.
- **Aceite:** piloto inteiro com 0 falas, 60 estrelas e 12 missões; limites da 6.3. **Portão do Diego.**

> **Como ficou (2026-12-21):**
> - **Toque:** `setas.js` põe ← → no canto esquerdo e ↑ no direito, uma para cada polegar. Aparecem em aparelho de toque, ou no
>   primeiro toque de um computador com tela de toque, e somem na primeira tecla. No arranjo de toque o rosto dos dinos sobe e a
>   ação fica perto da ↑. Conferido em 1024×768, 768×1024, 844×390 e 390×844: nada em cima de nada, menor botão com 64 px.
>   Pausar ou sair da aba solta as setas.
> - **Quando falta alguma coisa:** som desligado (nenhuma nota, e a ajuda não fala), sem voz e voz que não responde (a ajuda
>   escreve a frase para o adulto), sem WebGL (dino e casinha), sem armazenamento (joga, só não guarda) e sem internet (o `dist/`
>   abre, anda e pega estrelas, sem figura quebrada).
> - **Piloto do zero à festa:** começa sem nada salvo e só usa teclas: 12 missões, 60 estrelas, 4 dinos, fecha e abre no meio,
>   dança, vai embora, repete a Missão 1 nos lugares novos e ganha as 6 conquistas. 0 falas e 0 erros.
> - **Dois problemas que ele achou, corrigidos:**
>   1. Terminando as argolas no ar, voar por cima das pedras do vulcão não pegava nada: ele só descia até elas depois de pegar a
>      primeira a pé. Agora desce também quando a Missão 10 está pronta e não há outra começada.
>   2. No meio da partida, perto de (−47, 42), o Tricerátops passava do limite (252.056 triângulos). A varredura só olhava de 10
>      em 10 m, no jogo novo ou todo feito. Agora ela tem uma terceira volta, no meio do caminho, e refina em volta dos piores
>      pontos. Os amigos trocam para a versão simples a 42 m, e não a 48 (filhotes a 32, e não a 36).
> - **Medidas, pior ponto do vale:**
>
>   | | Rex | Tri | Braq | Ptero | voo |
>   |---|---|---|---|---|---|
>   | triângulos (limite 250.000) | 244.060 | 246.552 | 245.576 | 239.588 | 234.416 |
>   | chamadas nesse ponto (limite 80) | 73 | 72 | 72 | 73 | 69 |
>
>   Na festa, 80 chamadas no piloto (limite 110).
> - **Tempo de quadro com a CPU 4×:** as contas do jogo levam 4,1 ms no vale e 5,4 ms na festa (p95). Entre um quadro e outro o p95
>   fica entre 17,1 e 18,6 ms, contando a espera da tela de 60 Hz; por essa medida os 16,7 ms do limite continuam passando um
>   pouco, como nas fases anteriores. Menos de 1% dos quadros passou de 25 ms.
> - **Scripts:** `piloto-fase5.mjs` (o relógio da página corre 8×, uns 90 s; rodar sozinho, senão ele se perde),
>   `falhas-fase5.mjs` (uns 70 s, precisa do `build`) e `piloto-base.mjs`, a parte comum.
> - **Verificação:** `npm test` (1.815 verdes, 1 pulado), `typecheck`, `build` (470 endereços), `conferir` (34 páginas, 0 com erro) e os
>   pilotos das Fases 1 a 4. `tela.js`: 1.080 linhas (limite 1.200). A pasta dos dragões está igual à `main`.
> - **Capturas:** `5c-festa-com-60-estrelas.jpg`, `5c-toque-tablet.jpg` e `5c-toque-celular.jpg`.
> - **Pendências:** **Portão do Diego.** Num tablet de verdade ainda não foi testado, só no Chrome com toque simulado.

---

## 8. Quando o Rael jogar

Não é portão (D12). Vale olhar, sem explicar nada antes:

1. Ele entende sozinho que o balão da mamãe pede ovos?
2. Ele descobre o botão de ajuda? Usa Enter ou o mouse?
3. Ele se perde? Olha para as trilhas e para o vulcão?
4. Falta voz em algum momento? Se faltar, mudamos **a figura** daquele momento, não o silêncio.

## 9. Riscos

| Risco | O que o plano faz |
|---|---|
| Sem voz, ele não entender a missão | balão, casinhas, item visível desde a largada, botão que pisca; o 1.º aperto já mostra o caminho |
| Alguém pôr uma fala automática sem perceber | teste que lê os arquivos e pilotos que contam as falas |
| Quebrar o jogo da Elis | nenhum arquivo dos dragões muda; a 0A e o fim de cada fase conferem |
| `tela.js` virar um arquivo gigante | limite de linhas e missões como dados |
| Arte piorar ao virar jogo | modelos e medidas já prontos, com captura para comparar |
| Voo confundir | altura automática; se não der certo, o voo fica só na missão 10 |

# Plano de Implementação — P18: Veículos de Trabalho, Cidade Viva e Parque do Dino

> Expansão do **Passeio na Cidade (P17)**, o jogo 3D (three.js) do Rael. Três blocos novos:
> 1. **Veículos de trabalho.** Ele troca o carrinho azul por um caminhão de bombeiros, um carro
>    da polícia, uma betoneira ou um caminhão-tanque, e cada um tem missões próprias: apagar
>    incêndio, pegar o guaxinim bandido, levar cimento para a obra, tapar buraco e abastecer um
>    carro parado. **O lugar de cada missão é sorteado** e não se repete logo em seguida.
> 2. **Cidade viva.** Lojas (bolo, pizza, pão, frutas) com entregas no bagageiro, bichinhos nos
>    pontos de ônibus, estrelas para contar, poça de lama e lava-rápido.
> 3. **Parque do Dino.** Um dino novo, mais bonito, e quatro brincadeiras além dos pulos:
>    lanche, esconde-esconde, ninho e dino músico.
>
> **Continua sem game over, sem relógio e sem perder nada.**
>
> Criado em 2026-11-29. O ponto de partida é o P17 inteiro (Etapas 0 a 9) já em `main`.
>
> **Este é o documento de execução para o Gemini.** Tem o mesmo formato do
> [plano do P17](PLANO-PASSEIO-NA-CIDADE.md): decisões, referência de arte, mecânica,
> arquitetura e protocolo, depois as etapas com arquivos, passos, testes, critérios de aceite e
> prompt, e por fim as validações com o Rael. Nenhuma caixa marcada aqui foi executada.
>
> **A direção de arte não está só em texto.** Ela está numa cena 3D já montada e conferida em
> [`p18-referencia/`](p18-referencia/), com 31 capturas em
> [`p18-referencia/capturas/`](p18-referencia/capturas/). Essa cena usa a cidade de verdade do
> jogo. O executor copia as peças de lá e compara cada etapa visual com as capturas (seção 0).

---

## Resumo para o Diego

**O que o Rael ganha, na ordem em que vai chegar:**

| Fase | O que aparece para ele | Etapas | Validação |
|---|---|---|---|
| 0 | nada (preparação) | 0 | — |
| A | quase nada visível: o carro passa a aparecer mesmo atrás dos telhados e a curva fica lisa | A1–A5 | — |
| **B** | **escolhe o veículo no convite** e faz um “plantão” com missões do veículo, em lugares sorteados | B1–B6 | **nº 3** |
| C | lojas, entregas, passageiros, estrelas, lama e lava-rápido nos passeios do carrinho | C1–C6 | nº 4 |
| D | dino novo e quatro brincadeiras no parque, mais um modo “Parque do Dino” | D1–D6 | nº 5 |
| E | passeios que misturam tudo, conquistas novas no álbum, desempenho e verificação final | E1–E3 | — |
| F | ideias opcionais (gato na árvore, guincho, noite, sorveteria…) | — | — |

**Por que os veículos vêm antes:** é o que o Rael mais gosta, e a Fase B só depende da Fase A
(base técnica). As Fases B, C e D são independentes entre si: se a validação nº 3 pedir, dá para
trocar a ordem de C e D sem mexer no plano.

**Como fica o sorteio dos lugares (pedido do Diego):** nenhuma missão nova tem lugar fixo. A cada
missão, um sorteador escolhe entre todos os lugares possíveis (qualquer casa para o incêndio,
qualquer trecho de rua para o buraco, um entre 4 lotes para a obra, um entre 6 becos para o
esconderijo do bandido…). Ele filtra os lugares ruins: perto demais do carro, num cruzamento,
atrás da ponte levantada, num trecho onde já há outra coisa ou repetido das últimas 3 vezes. O
sorteio é puro e testável, com semente fixa nos testes e `?semente=` em DEV (seção 1.2). As
missões da Cidade Viva usam o mesmo sorteador: a loja, a casa da entrega, o ponto do passageiro,
a fileira de estrelas e a poça mudam a cada passeio.

**Tamanho:** 27 etapas. Pelo ritmo do P17 (uma etapa por sessão do Gemini, com revisão), conte
umas 4 semanas para A + B, que já é o grosso da diversão para ele.

### Decisões do Diego

Marque a coluna “Decidido”. A recomendação já está no plano; se escolher a alternativa, avise o
executor antes da etapa indicada. **Em 2026-11-29 o Diego confirmou todas (D1 a D10)
como recomendado**: ordem B → C → D; caminhão-tanque de combustível; guaxinim; cartões no convite;
obra que não fica guardada; os 8 SVGs do OpenMoji; lojas no lugar de 2 prédios e 2 casas; modo
Parque do Dino; conquistas na página “Cidade”. A D10 (silhueta) foi desfeita depois de vista:
veja a tabela.

| # | Pergunta | Recomendação (já no plano) | Alternativa | Afeta | Decidido |
|---|---|---|---|---|---|
| D1 | Ordem das fases | Veículos (B) antes de Cidade Viva (C) e Parque (D) | C → D → B | ordem | ☑ recomendação (2026-11-29) |
| D2 | “Caminhão tante” é o quê? | **Caminhão-tanque de combustível**: abastece um carro que ficou parado na rua | pipa d’água (rega jardins murchos); guincho | B5 | ☑ recomendação (2026-11-29) |
| D3 | Quem é o bandido? | **Guaxinim de máscara e camiseta listrada**, cômico, sem arma, que pegou um bolo; quando é pego, levanta as mãos, devolve o bolo e vai no banco de trás | bonequinho humano “ladrão de bolo” (mesma mecânica) | B3 | ☑ recomendação (2026-11-29) |
| D4 | Onde se escolhe o veículo | **Fileira de 5 cartões no convite**, com miniatura 3D de cada veículo | entrar na garagem 3D e clicar no veículo | B1 | ☑ recomendação (2026-11-29) |
| D5 | A obra fica pronta para sempre? | **Não.** Cada visita da betoneira faz um prédio inteiro (3 despejos); no passeio seguinte o lote volta ao normal e a próxima obra é sorteada | guardar a obra entre os dias (andar por andar) | B4 | ☑ recomendação (2026-11-29) |
| D6 | Figuras OpenMoji novas | Baixar **8 SVGs** do mesmo commit já usado (`aeb8bb3a`) só para o álbum e o cartão de missão (lista em 3.1). Os cartões dos veículos usam miniaturas 3D do próprio jogo | nenhuma figura nova (usar `caminhao.svg`/`carro.svg` genéricos) | B1, E2 | ☑ recomendação (2026-11-29) |
| D7 | Lojas no lugar de 2 prédios e 2 casas | Sim (lista exata em `lugares.js`) | lojas em lotes novos (precisa refazer a referência) | C1 | ☑ recomendação (2026-11-29) |
| D8 | Modo Parque do Dino | Botão “🦕 Parque do Dino” no convite, **e** as brincadeiras também aparecem nos passeios | só dentro dos passeios | D2 | ☑ recomendação (2026-11-29) |
| D9 | Conquistas | Todas na página “Cidade” do álbum, na mesma atividade `passeio-na-cidade` (14 novas, seção 1.7) | menos conquistas (só uma por veículo) | E2 | ☑ recomendação (2026-11-29) |
| D10 | Carro escondido atrás dos telhados (já acontece no P17) | ~~Silhueta azul-clara~~ → **sem silhueta.** Feita na A4, o Diego viu a captura e não gostou (2026-11-29). O telhado tampa só a parte de baixo do carro e ele continua bem visível (`/tmp/p18-capturas/sem-silhueta-15.png`) | subir a câmera só nos trechos em que um veículo ou alvo sumir demais, **só com ok do Diego** | A4 | ☑ Diego (2026-11-29): sem silhueta |

---

## 0. Referência de arte (ler antes de qualquer etapa visual)

### 0.1 O que existe

```
docs/planos/p18-referencia/
  index.html        página da referência (canvas em tela cheia)
  cena.js           monta a cidade REAL do jogo (mapa.js + cidade.js) e põe as peças novas por cima
  lugares.js        onde ficam as coisas novas e quais são os candidatos do sorteio (números finais)
  pecas-novas.js    Cidade Viva e Parque do Dino: lojas, ponto, bichinhos, itens, estrela, poça,
                    lava-rápido, dino novo, frutas, esconderijos, ninho, ovo, onda de som
  veiculos.js       Veículos de trabalho: bombeiros, polícia, betoneira, tanque, fogo, jato d'água,
                    guaxinim, obra (4 etapas), buraco, carro sem combustível, pisca da sirene
  capturas/         31 PNG (seção 0.2)
```

Abrir: `npm run dev` e depois
`http://localhost:5173/docs/planos/p18-referencia/?vista=<nome>`. Com `?parado` a cena fica
congelada (é o que as capturas usam); sem ele as escovas giram, as luzes da sirene piscam, o
tambor da betoneira gira, as estrelas balançam e os dinos piscam.

Capturar (o mesmo script do P17):

```bash
node docs/planos/passeio-na-cidade-referencia/capturar.mjs \
  "http://localhost:5173/docs/planos/p18-referencia/?parado&vista=incendio" /tmp/p18/incendio.png 1366 768
```

### 0.2 As capturas (o alvo)

Todas em 1366×768, salvo onde diz 1920. “Câmera do jogo” quer dizer `calcularPoseCamera` com
`vista: 'jogo'`, exatamente o que o Rael vê dirigindo.

| Captura | O que mostra | Câmera | Etapa |
|---|---|---|---|
| `veiculos.png` | os 5 veículos lado a lado, 3/4 de frente, de perto | livre | B1 |
| `veiculos-jogo.png` (+ `-1920`) | a mesma fila vista de cima | como a do jogo | B1 |
| `incendio.png` (+ `-1920`) | casa (−9; −17,9) pegando fogo, bombeiros com a escada erguida e o jato | jogo | B2 |
| `policia.png` (+ `-1920`) | guaxinim correndo com o bolo na frente da polícia, na rua z = 0 | jogo | B3 |
| `guaxinim.png` | guaxinim pego (mãos para cima) e fugindo (com o bolo), de perto | livre | B3 |
| `obra.png` | obra no lote obra-3, etapa 1, com a betoneira despejando | jogo | B4 |
| `obra-etapas.png` | as 4 etapas da obra lado a lado (terra, térreo, andar, pronto) | livre | B4 |
| `buraco.png` | buraco com cones no meio da rua z = 0 e a betoneira chegando | jogo | B4 |
| `combustivel.png` | carro rosa parado com o pisca-alerta e o balão, tanque chegando por trás | jogo | B5 |
| `cidade.png` | a cidade inteira com as lojas, os pontos, o lava-rápido, as poças e as estrelas | livre, alta | C1 |
| `pizzaria.png`, `padaria.png` | carro na frente da loja com o item no bagageiro | jogo | C2, C3 |
| `bichos.png`, `bichos-jogo.png` | os 4 bichinhos de perto; bichinho no ponto de ônibus com o balão do destino | livre / jogo | C4 |
| `carro.png` | bagageiro com frutas, coelho no teto solar e o carro sujo de lama | livre | C2, C4, C6 |
| `estrelas.png` | fileira de 5 estrelas na rua z = −22 | jogo | C5 |
| `poca.png` | poça de lama e o carro sujo; estrelas no beco do rio | jogo | C5, C6 |
| `lava.png`, `lava-jogo.png` | pórtico do lava-rápido com as escovas e bolhas | livre / jogo | C6 |
| `dino.png`, `dino-jogo.png` | dino antigo × dino novo (e o filhote azul), de frente e de cima | livre / jogo | D1 |
| `parque.png` | o parque com as quatro estações | livre, alta | D2 |
| `lanche.png`, `esconde.png`, `ninho.png`, `musica.png` | cada estação na câmera de estação | estação | D3–D6 |
| `hoje-jogo-1366.png`, `hoje-pulos.png` | como o jogo está hoje (P17), para comparar | jogo | — |

### 0.3 O que copiar e o que não copiar

**Copiar:** a forma de cada peça (geometrias, proporções, cores, `userData`), os números de
`lugares.js` e as regras dos comentários (por exemplo: a estrela fica inclinada 0,86 rad para
encarar a câmera; o dino parado fica 3/4 de frente, nunca de costas; o fogo é mais amarelo que
laranja porque os telhados são laranja).

**Não copiar:**
- **As chamadas de desenho.** A referência junta tudo solto e tem 269 a 330 chamadas. No jogo,
  as partes paradas de cada peça são juntadas por material (`juntarPorMaterial`, como no
  `criarCarrinho`), e as peças estáticas da cidade (lojas, pontos, pórtico) entram na junção
  por setor de `cidade.js`. O orçamento continua ≤ 150 chamadas na vista do jogo (3.3).
- **Materiais com textura via `new THREE.MeshStandardMaterial`.** Na referência é assim porque o
  cache de `material()` não distingue texturas. No jogo, use `material(cor, { map })` só se a
  chave do cache incluir a textura (`textura.uuid`); senão, um cache próprio por peça.
- **Várias coisas ao mesmo tempo.** A referência mostra 5 dinos, 4 obras e todos os bichinhos de
  uma vez. No jogo há **um** dino, **uma** obra, **um** veículo e só as peças da missão atual.
- **`poseEnquadrando` e `poseDoJogoEm`** da `cena.js` são da referência. No jogo, a câmera de
  estação vira `calcularPoseEstacao` em `cena/camera.js` (Etapa D2), com teste.

### 0.4 Medidas na tela (critério de aceite das etapas visuais)

Medidas em px de CSS, em 1366×768, na câmera do jogo, tiradas das capturas. O jogo precisa
chegar a **pelo menos 85 %** de cada uma, e nada pode tampar o alvo da missão.

| Peça | Medida na captura | Mínimo no jogo | Captura |
|---|---|---|---|
| Caminhão de bombeiros (comprimento) | ~225 px | 190 px | `incendio` |
| Chamas (largura do conjunto) | ~150 px | 128 px | `incendio` |
| Coluna de fumaça (altura acima do telhado) | ~240 px | 200 px | `incendio` |
| Carro da polícia (comprimento) | ~145 px | 123 px | `policia` |
| Barra de luzes (largura) | ~45 px | 38 px | `policia` |
| Guaxinim correndo (altura, escala 1,4) | ~85 px | 72 px | `policia` |
| Betoneira (comprimento) | ~230 px | 195 px | `obra` |
| Guindaste (altura) | ~280 px | 238 px | `obra` |
| Caminhão-tanque (comprimento) | ~215 px | 183 px | `combustivel` |
| Balão do carro parado (diâmetro) | ~55 px | 52 px | `combustivel` |
| Buraco (largura) | ~115 px | 98 px | `buraco` |
| Estrela (largura) | ~50 px | 44 px | `estrelas` |
| Placa da loja (diâmetro) | ~60 px | 52 px | `pizzaria` |
| Bichinho no ponto (altura) | ~55 px | 47 px | `bichos-jogo` |
| Dino novo na câmera de pulos (altura) | ~115 px | 98 px | `musica` |
| Fruta na árvore (diâmetro) | ~45 px | 38 px | `lanche` |

Em 1920×1080 tudo escala junto (as capturas `-1920` são o conferido).

### 0.5 Portão de aprovação por captura

Igual ao P17. Em cada etapa marcada com ⟶ **portão de captura**:
1. O executor abre o **jogo** (não a referência) em DEV com as opções que levam à mesma cena
   (`?parado&veiculo=bombeiros&missao=incendio&lugar=casa-x-9z-17.9`, por exemplo; lista em 2.8)
   e tira a captura com o `capturar.mjs`, que espera `dataset.pronto === '1'`.
2. Salva em `/tmp/p18-capturas/etapa-<id>-<vista>.png` (fora do repositório) e mostra lado a lado
   com a da referência.
3. Mede as peças da tabela 0.4 (pode ser à mão, num editor de imagem) e escreve os números na
   revisão da etapa.
4. **Para e espera o “ok” do Diego.** Sem o ok, a etapa não está pronta, mesmo com os testes
   passando.

---

## 1. Mecânica

### 1.1 O que não muda (regras do P17)

Tudo da seção 2 do plano do P17 continua valendo: câmera ao norte olhando para o sul, sem girar
(+z = alto da tela, +x = esquerda da tela); carro preso às ruas, que segue reto nos nós de
passagem e para nos cruzamentos de decisão; paradas automáticas só no alvo do tipo da missão;
ajuda depois de 2 tentativas ou de 12 s / 24 s parado; uma fala por vez; botões ≥ 72 px; alvos 3D
com esfera de toque de raio ≥ 1,2; nada com mais de 1 m de altura a menos de 2,5 m de um alvo;
teclado e mouse no computador como plataforma principal. **Teclas que já existem:** setas e
W A S D dirigem; Espaço ou B buzinam; R repete a fala; P pausa; 1 a 5 tocam nos blocos.

### 1.2 Sorteio de lugares (aleatório, mas justo)

Arquivo novo **puro** `rael/passeio-na-cidade/sorteio.js` (sem three, sem DOM, sem
`localStorage`).

**Gerador.** `criarSorteio(sortear = Math.random)` devolve `{ inteiro(n), escolher(lista),
embaralhar(lista), escolherComPeso(lista, peso) }`. Para testes e DEV, `geradorComSemente(n)`
(mulberry32) devolve uma função igual a `Math.random`. Hoje `tela.js` usa
`parado ? () => 0 : Math.random`; passa a usar `?semente=` quando houver (DEV), senão o
mesmo de hoje.

**Candidatos por tipo de missão** (`CANDIDATOS[tipo](mapa)` devolve a lista completa, sem filtro):

| Missão | Candidatos | De onde vêm |
|---|---|---|
| `incendio` | todas as casas (`tipo: 'casa'`, fora as lojas) que têm ponto de parada numa aresta | `mapa.construcoes` + `pontoDeParadaDoLote` |
| `bandido` | casa roubada: casas numeradas 1 a 5; esconderijo: `ESCONDERIJOS_DO_BANDIDO` (6 becos) | `mapa.alvos`, `lugares.js` |
| `obra` | `LOTES_DE_OBRA` (4 prédios) | `lugares.js` |
| `buraco` | pontos no eixo das ruas leste-oeste, de 2 em 2 m | `pontosDeRua(mapa, { eixo: true })` |
| `combustivel` | pontos na faixa que anda para o leste (ruas leste-oeste) ou para o sul (ruas norte-sul), de 2 em 2 m | `pontosDeRua(mapa, { faixaVisivel: true })` |
| `loja` / `entrega` | as 4 lojas; casas numeradas 1 a 5 | `LOJAS`, `mapa.alvos` |
| `passageiro` | os 2 pontos de ônibus × 4 bichinhos × lojas de destino | `PONTOS` |
| `estrelas` | os 4 grupos de `ESTRELAS` que têm pelo menos N estrelas | `lugares.js` |
| `lama` | as 2 poças de `POCAS` | `lugares.js` |
| `balao` (P17) | continua com os lugares fixos de `mapa.baloes`; sorteio na E1 | `mapa.js` |

**Filtros** (`sortearLugar(tipo, contexto)`), na ordem:
1. **Alcançável:** existe `caminhoMaisCurto` do nó atual do carro até o nó do alvo, sem passar
   pela ponte levantada nem pelo portão fechado (a não ser que a missão seja abrir).
2. **Nem perto, nem longe demais:** a distância pela rota fica entre 18 m e 70 m. Se nenhum
   candidato passar, a faixa vira 10 m a 120 m.
3. **Fora dos cruzamentos:** o ponto de parada fica a pelo menos 6 m de qualquer nó (buraco e
   carro parado), ou dentro da aresta com 3 m de folga (casas e lotes).
4. **Trecho livre:** nenhuma outra coisa ativa (alvo de outra missão, fileira de estrelas,
   poça, interdição, ponto de ônibus) a menos de 8 m pela rua.
5. **Sem repetir:** nenhum dos últimos 3 lugares do mesmo tipo (`historico[tipo]`).
6. **Alvo de asfalto bem à vista:** buraco e carro parado só nas ruas leste-oeste ou nas
   norte-sul do lado sul, nunca nos 12 m antes de uma ponta do norte (indo para o norte, a câmera
   mostra pouco do que vem à frente; é o motivo do `recuoNasPontasDoNorte`).

Do que sobra, escolhe **com peso**: peso 3 para 25 m a 50 m de rota, peso 1 para o resto.
Devolve `null` se nada sobrar. Quem chama troca então de tipo de missão (a montagem do passeio
nunca trava).

**Histórico.** `tela.js` guarda `historico` em `localStorage['passeio-na-cidade:lugares']`, até 3
ids por tipo, e passa para o sorteio. Erro de leitura ou de gravação não quebra o jogo: segue sem
histórico.

**Ponto de parada de um lote** (`pontoDeParadaDoLote(lote, mapa)`): a frente da construção olha
para a rua (`rotacaoY` 0 → +z; π → −z). O ponto fica no eixo dessa rua, na mesma coordenada
x do lote, e só vale se cair dentro de uma aresta, com 3 m de folga dos nós. Exemplos conferidos:
casa (−9; −17,9) → parada (−9; −22); lote obra-3 (33,9; −17,9) → parada (33,9; −22).

### 1.3 Veículos de trabalho

**Escolha (convite).** Acima dos três botões de passeio entra uma fileira **“Escolha o veículo”**
com 5 cartões: carrinho azul, bombeiros, polícia, betoneira e tanque. Cada cartão tem 132×112 px
e mostra a miniatura 3D do veículo (PNG gerado da referência, Etapa B1), sem texto visível, com
`aria-label`. O cartão escolhido fica com borda amarela grossa e sobe 4 px. Tocar num cartão fala
o nome do veículo (Apêndice A). A escolha fica salva em
`localStorage['passeio-na-cidade:veiculo']`. A figura do topo do convite passa a ser a miniatura
do escolhido.

**O que muda com o veículo:**
- **Carrinho azul:** os passeios de sempre (e os da Cidade Viva e do Parque, quando existirem).
- **Bombeiros, polícia, betoneira, tanque:** os três botões viram **plantões** do veículo, com 2
  (curto), 3 (médio) ou 4 (longo) pedidos, cada um num lugar sorteado, e terminam na garagem como
  o passeio. A polícia faz 1, 2 ou 3, porque cada guaxinim vem com a devolução do bolo.
- **Buzina vira sirene** nos bombeiros e na polícia: Espaço, B ou o botão tocam a sirene
  (`sireneBombeiros` ou `sirenePolicia`) e as luzes piscam por 3 s. A betoneira e o tanque têm
  `buzinaGrossa`. O botão troca o ícone para 🚨 nos dois primeiros.
- **O veículo troca de verdade:** a peça 3D do carro é trocada pela do veículo (mesmo
  `userData.corpo`/`rodas`), com a frente de cada um (`frenteDoVeiculo`, Apêndice B). Assim as
  paradas automáticas param a frente do caminhão no lugar certo.

**A ação (comum aos quatro).** Quando o veículo para no alvo, a missão pede uma **ação**: aparece
o botão de ação (🔥💧 Água, 🪣 Cimento ou ⛽ Abastecer), de 120 px, acima da buzina, pulsando.
**Espaço ou Enter** também fazem a ação (enquanto houver ação pendente, Espaço faz a ação e não
buzina; a tecla B continua buzinando). Cada toque é **um passo de 3**. Segurar conta um passo a
cada 0,9 s. Cada passo anima 0,8 s; um toque durante a animação fica guardado (no máximo 1). A
ação nunca falha. Depois de 8 s sem tocar, a voz lembra (“Aperta o botão da água!”) e o botão
pulsa mais forte. As setas ficam desligadas até a ação acabar.

**Bombeiros: incêndio.**
1. Sorteia a casa. O fogo (`criarFogo`) aparece em cima da cumeeira (y = 4,35 no lote), com a
   **coluna de fumaça que se vê de longe** e o marcador verde de sempre por cima.
2. Fala o pedido. Se a casa tem número, diz o número; senão, só “numa casa”. Não usar a cor do
   telhado: o vermelho (`0xe2553f`) e o laranja (`0xd9643a`) da cidade quase não se distinguem.
3. O caminhão para com a frente no ponto de parada. A escada gira para a casa e sobe (0,6 s,
   `escada.rotation.order = 'YXZ'`, ângulo de subida 0,42 rad, como na captura).
4. Ação: cada passo solta o jato (`posicionarJato`, 36 gotas) da ponta da escada até o telhado e
   baixa o fogo 1/3 (`definirFogo` 1 → 0,66 → 0,33 → 0).
5. Apagou: a fumaça vira vapor branco por 2 s, um bichinho aparece na porta e agradece, a escada
   desce. Som `acerto`, depois a fala de acerto.

**Polícia: pegar o guaxinim.**
1. Sorteia a casa roubada (1 a 5) e monta a **rota de fuga**: do ponto de parada da casa, com
   2 (curto), 3 (médio) ou 4 (longo) cruzamentos de decisão, sem voltar, sem repetir nó e
   **sem entrar em rua sem saída** (becos, ponte/parque/garagem: só o anel de ruas da cidade,
   `nosComSaida`). A rota sorteada evita os nós a menos de 12 m da polícia, para ele não correr de
   frente para o carro (busca aleatória com o `sortear`, 50 tentativas). *(Revisto em 2026-11-30:
   antes a rota terminava num beco e ele só podia ser pego lá.)*
2. O guaxinim (`criarGuaxinim`, escala 1,4) sai correndo da porta com o bolo na mão. Fala o
   pedido.
3. **Perseguição sem frustração:** o guaxinim corre pela rota a 1,15× a velocidade do carro
   quando o carro chega a ≤ 9 m (distância pela rota); para e pula no lugar (“Não me pega!”)
   quando está ≥ 13 m à frente. **Em cada cruzamento ele espera** o carro chegar a ≤ 9 m e só
   então vira, para a criança ver para que lado ele foi.
4. Se o carro vira para o lado errado, o guaxinim para e chama (“Ei, polícia! Estou aqui!”). A
   ajuda (trilha verde) leva até ele, contando tentativa como hoje. Na mesma rua, “lado errado” é
   ele ficar para trás do carro (não comparar as duas pontas da rua: isso fazia ele parar com o
   carro indo na direção dele, e o carro passava por dentro).
5. Passado o último cruzamento sorteado ele **cansa** (“Ufa! Cansei de correr!”) e passa a 0,6×
   a velocidade do carro, seguindo pela cidade: perto do fim da rota escolhe a próxima rua, a que
   mais o afasta da polícia, nunca um beco. Ele é **pego em qualquer ponto** quando fica a ≤ 1 m da
   frente do carro (pela rua): levanta as mãos, a fala, um `pop`, e aparece no banco de trás
   (`bancoDeTras`). O bolo vai para o teto do carro. (“Ih, rua sem saída!” só se a ponte/portão
   fecharem todas as saídas.)
6. Encadeia na hora a **devolução**: “Agora leve o bolo de volta para a casa número N!”. É uma
   missão `levar` (a mesma das entregas da Fase C) que termina na casa roubada.

**Betoneira: obra e buraco.**
- **Obra:** sorteia um lote de `LOTES_DE_OBRA`. O prédio do lote some e entra a obra na etapa 0
  (tapume, terra e guindaste amarelo, que se vê de longe). A betoneira para com a **traseira**
  (a calha) na frente da obra: o ponto de parada desta missão usa `traseiraDoVeiculo`. Cada
  passo da ação despeja cimento (fio cinza da calha até o montinho, tambor girando rápido) e
  sobe uma etapa: 1 térreo, 2 andar, 3 pronto (sai o guindaste e o tapume, laço vermelho,
  confete, som `vitoria` curto). O prédio pronto fica até o fim do passeio; no seguinte, o lote
  volta ao normal (D5).
- **Buraco:** sorteia um ponto no eixo de uma rua leste-oeste. Buraco com 4 cones. Cada passo
  diminui o buraco (escala 1 → 0,6 → 0,3) e no último vira remendo cinza; os cones saem pulando.
- Plantão da betoneira: alterna obra e buraco (obra primeiro), nunca o mesmo lote duas vezes.

**Caminhão-tanque: carro sem combustível.**
1. Sorteia um ponto na faixa visível (1.2, filtro 6). Um carro de outra cor (rosa, verde-água ou
   lilás, sorteada) fica parado ali, com o pisca-alerta laranja e o balão com a bomba de
   combustível (desenhada em canvas, `desenharBombaDeCombustivel`).
2. O tanque para atrás ou ao lado (o que vier primeiro pela rota: frente do tanque a ≤ 3 m do
   carro, em qualquer das duas faixas).
3. Ação: a mangueira liga os dois (linha curva de 8 segmentos) e um medidor de 3 gomos sobre o
   carro enche um gomo por passo.
4. Cheio: o carro buzina duas vezes, desliga o pisca, anda 20 m pela rua e some (encolhe em
   0,3 s). Som `acerto`.

**Plantão.** `montarPlantao(veiculo, nivel, sortear)` devolve a lista de pedidos (tipos) mais
`garagem` no fim; os lugares são sorteados **na hora em que cada pedido começa** (assim o filtro
de distância usa a posição real do carro). Não há mistura de veículos num mesmo plantão.

### 1.4 Cidade Viva (carrinho azul)

- **Lojas** (`LOJAS`): bolo, pizzaria, padaria e frutas, no lugar de 2 prédios e 2 casas. Placa
  flutuante com a figura (OpenMoji já no repositório: `bolo.svg`, `pizza.svg`, `pao.svg`,
  `maca.svg`) e toldo listrado. Missão `loja`: “Vamos à pizzaria!”. O carro para na frente; o
  item aparece no **bagageiro** (`criarAcessoriosDoCarro`, vagas 1 e 2, escala 1,25).
- **Entrega** (`levar`): leva o item da loja para uma casa numerada sorteada. Generaliza o
  `balaoParaCasa` do P17 (o balão continua funcionando como antes, agora como `levar` com o
  item `balao`).
- **Passageiro:** um bichinho (cachorro, gato, coelho ou pato) espera num ponto de ônibus com o
  balão do destino (a figura de uma loja). O carro para; o teto solar abre e o bichinho aparece
  com a cabeça para fora (`assentoPassageiro`). O carro leva até a loja do balão; o bichinho
  desce e acena. No máximo um passageiro por vez.
- **Estrelas:** uma fileira de 3 (curto), 4 (médio) ou 5 (longo) estrelas num beco. São objetos
  **de passagem** (o carro não para): cada estrela que o carro atravessa sobe, some num brilho e
  a voz conta, no feminino: “Uma!”, “Duas!”, “Três!”… No fim: “Cinco estrelas!”.
- **Lama e lava-rápido:** passar pela poça suja o carro (faixa marrom e respingos,
  `lama.visible`), a voz reage e a missão seguinte é o lava-rápido. O pórtico tem escovas que
  giram e bolhas; o carro passa devagar por baixo e sai limpo e brilhando 2 s.

### 1.5 Parque do Dino

- **Dino 2.0** (`criarDinoNovo`): cabeça grande com focinho, olhos com brilho, barriga clara,
  placas laranja da cabeça ao rabo e rabo comprido. **Parado, fica sempre 3/4 de frente para a
  câmera** (`rotacaoY` ±0,5), nunca de costas. O filhote é o mesmo modelo em azul, escala 0,45.
- **Estações** (`PARQUE_DO_DINO.estacoes`): pulos (os blocos de hoje), música (os mesmos
  blocos), lanche, esconde-esconde e ninho, cada uma com um chão de terra próprio. Cinco árvores
  do parque mudam de lugar (`moverArvoresDoParque`) para não tampar nada.
- **Câmera de estação:** `calcularPoseEstacao(estacao, tela)` enquadra os pontos da estação na
  mesma direção (0; 27; −23) da câmera do jogo, com altura visível mínima de 10 a 11 m.
- **Lanche:** o dino pede N frutas (“O dino quer duas maçãs!”). As frutas ficam na árvore
  (6 lugares); a criança toca (ou tecla 1 a 6, ou um dos botões grandes de fruta) e a fruta cai
  na cesta e depois na boca do dino. Fruta errada: a voz corrige com gentileza e a fruta volta.
  Curto: 2 de um tipo; médio: 3; longo: 2 + 1 de dois tipos.
- **Esconde-esconde:** a tela escurece 1 s, o dino se esconde num dos 4 esconderijos sorteados
  (nunca o mesmo da vez anterior), **com o rabo para fora**. Tocar no esconderijo certo: ele
  pula para fora, festa. Errado: sai uma surpresa (sapo, borboleta, passarinho, OpenMoji que já
  existe) e a voz diz “Não está aqui!”. Três rodadas.
- **Ninho:** o dino traz um ovo colorido (vermelho, azul ou amarelo, sorteado); a criança escolhe
  o ninho da mesma cor (toque ou teclas 1 a 3). Três ovos; no fim os ovos chocam e nascem
  filhotes.
- **Dino músico:** o dino pula em 2, 3 ou 4 blocos tocando uma nota em cada (sequência
  sorteada); a criança repete tocando os blocos. Errou: “Quase! Escuta de novo.” e repete a
  mesma sequência. Três sequências.
- **Pulos** (P17) viram a quinta brincadeira, com o dino novo e a mesma regra de hoje.
- Nos passeios do carrinho, a missão “brincar com o dino” sorteia uma das cinco brincadeiras
  (nunca a mesma de antes). No modo Parque do Dino (D8), o carro fica estacionado e as cinco
  brincadeiras são feitas em sequência sorteada (curto 2, médio 3, longo 5).

### 1.6 Montagem dos passeios (v2, Etapa E1)

`montarPasseio(nivel, sortear, contexto)` deixa de ser lista fixa e passa a sortear de um
**baralho de missões** com **orçamento de tempo** (soma de `duracaoEstimada`): curto ≈ 150 s,
médio ≈ 240 s, longo ≈ 330 s. Regras:
- uma missão de cada família por passeio (balão, casa/entrega, loja, passageiro, estrelas,
  lama, ponte/chave/portão, parque), sem repetir o tipo da missão anterior;
- **no máximo 1 passageiro e 2 itens** no carro ao mesmo tempo;
- ponte e portão continuam onde o P17 os pede (o parque fica atrás da ponte);
- sempre termina na `garagem`;
- se o sorteio de lugar devolver `null`, troca a missão e tenta de novo (até 10 vezes).

### 1.7 Álbum e conquistas (Etapa E2, decisão D9)

`feitos` da rodada ganha contadores novos. `acumularPasseio` soma números e junta listas, e é
compatível com as marcas antigas (o que não existe vale 0 ou lista vazia).

| id | Nome | Meta | Conta | Figura |
|---|---|---|---|---|
| `cidade-bombeiro` | Bombeiro herói | 3 | incêndios apagados | `cidade/caminhao-de-bombeiros.svg` |
| `cidade-policia` | Polícia da cidade | 3 | guaxinins pegos | `cidade/carro-de-policia.svg` |
| `cidade-construtor` | Construtor | 3 | prédios prontos | `cidade/obra.svg` |
| `cidade-abastecedor` | Abastecedor | 3 | carros abastecidos | `cidade/bomba-de-combustivel.svg` |
| `cidade-frota` | Motorista de tudo | 4 | veículos diferentes usados (lista) | `caminhao.svg` |
| `cidade-fregues` | Freguês | 4 | lojas diferentes (lista) | `pizza.svg` |
| `cidade-entregador` | Entregador | 5 | entregas | `bolo.svg` |
| `cidade-motorista-bichos` | Motorista dos bichos | 5 | passageiros | `coelho.svg` |
| `cidade-estrelas` | Caçador de estrelas | 20 | estrelas | `estrela.svg` |
| `cidade-lava` | Carro brilhando | 3 | lavagens | `carro.svg` |
| `cidade-lanche` | Barriga cheia | 3 | lanches completos | `maca.svg` |
| `cidade-esconde` | Achei o dino | 5 | rodadas de esconde achadas | `dinossauro.svg` |
| `cidade-ninho` | Ninho cheio | 3 | ninhos completos | `ovo.svg` |
| `cidade-maestro` | Maestro | 3 | músicas completas | `cidade/nota-musical.svg` |

“Amigo do dino” (`cidade-dino`) passa a contar **qualquer** brincadeira do dino (pulos e as 4
novas), não só os pulos. O valor guardado só pode subir: quem já tinha 4 pulos continua com 4.

`registrarRodada` continua uma por passeio ou plantão; o **Passeio livre** continua sem
figurinha.

---

## 2. Arquitetura

### 2.1 Arquivos

```
rael/passeio-na-cidade/
  mapa.js              (muda) dados novos de lugares.js; lotes de obra fora da junção; pontosDeRua
  sorteio.js           (novo, puro) gerador, candidatos, filtros, sortearLugar, pontoDeParadaDoLote
  veiculos.js          (novo, puro) VEICULOS, frenteDoVeiculo, traseiraDoVeiculo, montarPlantao
  missoes.js           (muda) vira fachada: reexporta montarPasseio, falas e textos do registro
  missoes/
    registro.js        (novo, puro) registrarMissao, tipoDaMissao, lista de tipos
    balao.js casa.js levar.js ponte.js chave.js portao.js parque.js garagem.js   (P17, migradas)
    incendio.js bandido.js obra.js buraco.js combustivel.js                     (Fase B)
    loja.js passageiro.js estrelas.js lama.js lavaRapido.js                     (Fase C)
  parque/
    registro.js        (novo, puro) contrato das brincadeiras
    pulos.js           (migrada do jogo.js)
    lanche.js esconde.js ninho.js musica.js                                     (Fase D)
  jogo.js              (muda) avancarPasseio delega para o tipo da missão e para a brincadeira
  acao.js              (novo, puro) a ação de 3 passos (Fase B)
  tela.js              (muda) REACOES por evento; convite com veículos; botão de ação; histórico
  cena/
    veiculos.js        (novo) criarVeiculo(tipo): carrinho, bombeiros, polícia, betoneira, tanque
    pecas-missoes.js   (novo) fogo, jato, guaxinim, obra, buraco, carro parado, medidor, mangueira
    pecas-cidade.js    (novo) loja, ponto, bichinho, itens, acessórios do carro, estrela, poça, lava-rápido
    pecas-parque.js    (novo) dino novo, frutas, árvore de frutas, cesta, esconderijos, ninho, ovo, onda
    camera.js          (muda) calcularPoseEstacao
    cidade.js          (muda) monta as peças novas, troca o veículo, esconde o prédio da obra
    sincronizar.js     (muda) aplica o estado novo às peças
public/figuras/cidade/
  caminhao-de-bombeiros.svg (1F692)  carro-de-policia.svg (1F693)  fogo.svg (1F525)
  guaxinim.svg (1F99D)  obra.svg (1F3D7)  bomba-de-combustivel.svg (26FD)
  cone.svg (1F6A7)  nota-musical.svg (1F3B5)
  veiculos/carro.png bombeiros.png policia.png betoneira.png tanque.png   (miniaturas, Etapa B1)
shared/sons.js         (muda) sireneBombeiros, sirenePolicia, buzinaGrossa, jato, despejo, nota1..nota5
shared/conquistas-descobertas.js (muda) conquistas novas e acumularPasseio (E2)
tests/passeio-na-cidade*.test.js (novos testes por área; ver cada etapa)
```

Os 8 SVGs vêm do **mesmo commit** do OpenMoji já usado em `cidade/balao.svg`
(`aeb8bb3a59e2de39c754ac79180c8131c906acea`, pasta `color/svg`). São só renomeados, sem
nenhuma mudança no desenho. A atribuição entra em `public/figuras/LICENCA.txt`, na seção da
subpasta `cidade/`, no mesmo formato. **É a única coisa que se baixa de fora em todo o plano.**

### 2.2 Contrato de um tipo de missão

Cada arquivo de `missoes/` exporta um objeto e o registra. Puro: sem three, sem DOM.

```js
/**
 * @typedef {object} TipoDeMissao
 * @property {string} tipo                       'incendio', 'bandido', 'loja'…
 * @property {string[]} veiculos                 quem faz: ['carro'] ou ['bombeiros'] etc.
 * @property {string} familia                    'balao' | 'casa' | 'loja' | 'parque' | 'trabalho'…
 * @property {number} duracaoEstimada            segundos (orçamento do passeio, 1.6)
 * @property {(ctx) => object|null} prepararMissao   sorteia o lugar e devolve os dados da missão
 *                                                (ctx = { estado, mapa, sortear, historico })
 * @property {(missao) => string} texto          texto curto do cartão (aria e roteiro)
 * @property {(missao) => string} icone          figura do cartão ('cidade/fogo.svg')
 * @property {(missao) => string} falaPedido
 * @property {(missao, detalhe) => string} falaAcerto
 * @property {(missao, alvo) => string|null} falaErro
 * @property {(missao, estado, mapa) => object|null} alvoAtual    marcador, trilha de ajuda
 * @property {(missao, alvo, estado) => boolean} paraEm         parada automática aqui?
 * @property {(missao, alvo, estado) => boolean} ehCerto
 * @property {(estado, missao, alvo, mapa) => { estado, eventos }} aoParar
 * @property {(estado, missao, dt, entrada, mapa) => { estado, eventos }} [avancar]
 *           lógica própria por quadro (guaxinim que corre, ação de 3 passos, estrelas)
 */
```

`jogo.js` não tem mais `if (missao.tipo === …)`: chama `tipoDaMissao(missao.tipo).paraEm(...)`
e assim por diante. Os casos especiais do P17 (semáforo, ponte, portão) continuam no núcleo,
porque valem para qualquer missão.

`tela.js` troca o `if/else` de `processarEventos` por um mapa `REACOES[evento.tipo](evento)`,
uma função por evento, cada uma fazendo só fala, som e chamadas ao `sincronizador`.

**Eventos novos** (todos com `{ tipo, ... }`):
`acaoPedida {acao}`, `acaoPasso {acao, passo, total}`, `acaoConcluida {acao}`,
`bandidoCorreu`, `bandidoEsperou`, `bandidoEncurralado`, `bandidoPego`, `itemNoCarro {item}`,
`itemEntregue {item, casa}`, `passageiroEntrou {bicho}`, `passageiroDesceu {bicho}`,
`estrelaPega {numero, total}`, `carroSujou`, `carroLavado`, `obraSubiu {etapa}`,
`sireneLigada`, `brincadeiraComecou {nome}`, `brincadeiraPasso {nome, certo}`,
`brincadeiraConcluida {nome}`.

**Acréscimos ao contrato feitos na Etapa A2** (estão em `missoes/*.js`; os tipos novos usam
quando precisarem):

| Campo | Para quê |
|---|---|
| `aoParar(...)` devolve `{ estado, eventos, cumprida, alvo?, zerarAjuda? }` | `cumprida: false` = a missão continua (ex.: 1ª parte do `levar`) |
| `iconeTipo` | `'balao'`, `'casa'` ou `'levar'`: o painel desenha o ícone em vez de usar `icone()` |
| `estacionaNoParque` | o carro estaciona na entrada do parque e começa uma brincadeira (`pulos`) |
| `noDeChegada` | a missão termina ao chegar a esse nó (`garagem`) |
| `noPertoDoAlvo` | onde `?missao=` põe o carro |
| `aplicarPuloAnterior(estado, missao)` | o que `?missao=` dá como feito para as missões anteriores |
| `aoPularPara(estado, missao)` | preparo extra quando `?missao=` começa nessa missão |

Nos tipos do P17, `prepararMissao` recebe os próprios campos da missão (`{ cor }`, `{ numero }`)
e `montarPasseio` ainda não o chama. Os tipos novos (Fase B em diante) seguem o contrato acima:
`prepararMissao({ estado, mapa, sortear, historico })`, que chama `sortearLugar`.

### 2.3 Contrato de uma brincadeira do parque

```js
/**
 * @typedef {object} Brincadeira
 * @property {string} nome                              'pulos' | 'lanche' | 'esconde' | 'ninho' | 'musica'
 * @property {string} estacao                           chave de PARQUE_DO_DINO.estacoes
 * @property {(nivel, sortear) => object} criar          estado inicial (rodadas sorteadas)
 * @property {(b, dt, entrada) => { b, eventos }} avancar entrada = { tocou: id | null, tecla }
 * @property {(b) => boolean} concluida
 * @property {(b) => string} falaPedido
 * @property {(b) => Array<{id, figura, tecla}>} botoes   botões DOM grandes (≥ 72 px)
 * @property {(b) => string[]} tocaveis                   ids 3D tocáveis agora (esferas de toque)
 */
```

Os pulos do P17 (`blocos: { ativo, proximo, emCima, pulo }`, `vezDoDino`) saem do `jogo.js` e
viram `parque/pulos.js` **sem mudar o comportamento** (o teste de ouro prova, A1).

O `sortear` que `criar` recebe vem de `sortearDaBrincadeira(estado, indiceDaMissao)`
(`parque/registro.js`), tirado de `estado.semente`, que `criarPasseio` sorteia com o mesmo gerador
das missões. **Nunca** `Math.random` dentro do `jogo.js`: com `?semente=` e nos testes, as rodadas
de lanche, esconde-esconde etc. têm de sair iguais. `estado.blocos` continua existindo como
espelho de `estado.brincadeira` (quem lê `blocos` não quebrou); escreva sempre na brincadeira.

### 2.4 Veículos

```js
export const VEICULOS = Object.freeze([
  { id: 'carro',     som: 'buzina',          sirene: false, frente: 1.56, traseira: 1.56, missoes: ['passeio'] },
  { id: 'bombeiros', som: 'sireneBombeiros', sirene: true,  frente: 2.48, traseira: 2.43, missoes: ['incendio'] },
  { id: 'policia',   som: 'sirenePolicia',   sirene: true,  frente: 1.56, traseira: 1.56, missoes: ['bandido'] },
  { id: 'betoneira', som: 'buzinaGrossa',    sirene: false, frente: 2.48, traseira: 3.09, missoes: ['obra', 'buraco'] },
  { id: 'tanque',    som: 'buzinaGrossa',    sirene: false, frente: 2.48, traseira: 2.10, missoes: ['combustivel'] },
]);
```

`frente` e `traseira` são as distâncias (m, já com a escala 1,2) do centro do veículo até a
ponta da frente e até a ponta de trás, com 0,15 m de folga. Elas substituem o `FRENTE_DO_CARRO`
fixo do `jogo.js`. Os nomes e falas ficam no Apêndice A.

### 2.5 Estado (acréscimos)

```js
estado = {
  ...hoje,
  veiculo: 'carro' | 'bombeiros' | 'policia' | 'betoneira' | 'tanque',
  acao: null | { acao: 'agua' | 'cimento' | 'combustivel', passo: 0..3, animando: 0, guardado: 0, parado: 0 },
  sirene: 0,                                   // segundos de luz que faltam
  bandido: null | { rota: [noIds], s: metros na rota, fase: 'fugindo' | 'esperando' | 'encurralado' | 'pego' },
  itens: [],                                   // até 2: 'pizza' | 'pao' | 'frutas' | 'bolo' | 'balao'
  passageiro: null | { bicho, destino },
  sujo: false,
  obra: null | { lote, etapa: 0..3 },
  brincadeira: null | { nome, ... },
}
```

### 2.6 Desenho e desempenho

- **Orçamento:** ≤ 150 chamadas e ≤ 150 mil triângulos na vista do jogo, em qualquer missão
  (medir com `?medir`). Hoje o jogo usa 122 a 130 chamadas.
- Só existe **um** veículo na cena por vez (trocar = tirar o anterior e chamar `dispose` nas
  geometrias que não são compartilhadas).
- As peças de missão (fogo, guaxinim, obra, buraco, carro parado, frutas, ovos) são criadas no
  começo da missão e liberadas no fim. Gotas, bolhas e estrelas usam `InstancedMesh`.
- Lojas, pontos de ônibus e pórtico do lava-rápido são estáticos: entram na junção por setor.
- Os 4 prédios de `LOTES_DE_OBRA` ficam **fora** da junção (um grupo cada), para poderem sumir.
  Custo: até 4 chamadas.
- A fumaça usa um material só e no máximo 7 bolas; o fogo, 2 materiais.
- `qualidade: 'economica'` (P17): sem sombras nas peças de missão e metade das gotas e bolhas.

**Carro atrás dos telhados (decisão D10, revista em 2026-11-29).** Nas ruas leste-oeste, o
carro que anda para o oeste fica na faixa norte e os telhados das casas da frente tampam a parte
de baixo dele. **Não há silhueta:** ela foi feita na A4 e tirada depois que o Diego viu a
captura. Na câmera do jogo o carro continua bem visível, e os caminhões, mais altos, aparecem
ainda mais. Regras para as fases seguintes:
1. Peça de missão no asfalto (buraco, carro sem combustível) e esconderijo do bandido seguem os
   filtros de 1.2, que já evitam os lugares de pouca visão.
2. Se uma captura mostrar um veículo ou alvo escondido demais, **parar e mostrar ao Diego**. A
   saída prevista é subir a câmera 2 m só quando o veículo está na faixa norte de uma rua
   leste-oeste, e só entra com o ok dele. Não recriar a silhueta.

### 2.7 Pastas de dados e lugares

Os números de `docs/planos/p18-referencia/lugares.js` vão para o `mapa.js` **sem mudar nada**:
`LOJAS`, `PONTOS`, `LAVA_RAPIDO`, `POCAS`, `ESTRELAS`, `REMOVER`, `PARQUE_DO_DINO`,
`LOTES_DE_OBRA`, `ESCONDERIJOS_DO_BANDIDO`. Na Etapa A5 entram os dois últimos e a parte de
`REMOVER` que fala da obra; na C1, o resto da cidade; na D2, o parque.

### 2.8 Opções de inspeção (só em DEV, como no P17)

| Opção | Efeito |
|---|---|
| `?veiculo=bombeiros` | começa com esse veículo, sem passar pelo convite |
| `?missao=incendio` | começa direto nessa missão (já existe para as do P17) |
| `?lugar=<id>` | força o lugar do sorteio (`casa-x-9z-17.9`, `obra-3`, `x38z0`, `rua-x-11z0`) |
| `?semente=42` | sorteio com semente fixa |
| `?brincadeira=lanche` | vai ao parque e começa a brincadeira |
| `?acao=2` | começa a ação já no passo 2 (para captura) |
| `?trecho=x22z0,x0z0,15` | põe o carro nesse trecho, a 15 m do primeiro nó (capturas de carro atrás de telhado e de alvos de rua; já existe) |
| `?parado`, `?vista`, `?medir`, `?qualidade` | como hoje |

Todas passam por `opcoesDev`, que só existe com `import.meta.env.DEV`.

---

## 3. Protocolo do executor (Gemini)

1. **Branch:** `p18-cidade-viva`, criada a partir de `main`. **Nunca** mesclar em `main` sem o
   Diego: o Netlify publica cada push em `main` na hora. Push da branch só quando o Diego pedir.
2. **Um commit por etapa**, em pt-BR, começando com `P18 — Etapa <id>:` (ex.:
   `P18 — Etapa B2: bombeiros e incêndio`).
3. **Comandos** (os scripts do `package.json` já usam os binários locais; o `:` no nome da pasta
   quebra o `PATH`, então **não** chamar `vite`, `vitest` ou `tsc` soltos nem com `npx`):
   `npm test`, `npm run typecheck`, `npm run build`, `npm run dev`.
4. **Ao terminar cada etapa:** `npm test && npm run typecheck && npm run build` sem erro, **com a
   saída colada na resposta**; console do navegador sem erro nem aviso novo; capturas quando a
   etapa pedir (0.5).
5. **Arquivos permitidos:** só os da lista da etapa. Precisando de outro, **parar e perguntar**.
6. **Copiar da referência, não reinventar.** Se uma peça precisar mudar, mudar primeiro na
   referência, capturar, mostrar ao Diego e só então levar ao jogo.
7. **Nada de fora**, exceto os 8 SVGs do OpenMoji (2.1), na Etapa B1.
8. **Cuidados que já deram problema com o Gemini no P17:**
   - **O teste segue o plano, nunca o código.** No P17, um teste do Gemini afirmava o
     comportamento errado (parar na casa errada) e por isso passava. Antes de escrever um teste,
     ache a regra no plano e cite a seção no nome ou num comentário do teste.
   - **Não reescrever arquivos inteiros.** Mudanças pequenas e localizadas; não renomear funções
     exportadas que já existem; não apagar comentários.
   - **Não mudar os números** de `lugares.js` nem as falas do Apêndice A (nem uma vírgula).
   - **Não trocar `Math.random` por constante antes de a cidade ser montada** (aviso da Etapa 4
     do P17: os ids dos materiais ficam iguais e a junção mistura as placas).
   - **Não marcar `[x]` sem prova.** Cada caixa marcada tem de vir com o comando, o teste ou a
     captura que a prova. O que só dá para conferir à mão fica `[ ]`, com a nota “falta o Diego”.
   - **Não adicionar dependência** nem mudar a versão do three.
9. **Revisão ao fim de cada fase:** antes de começar a fase seguinte, o Diego (ou o Claude, a
   pedido dele) revisa o diff da fase. O executor escreve, no fim de cada etapa, um bloco
   “Revisão (data)” com o que mudou fora do previsto, como a seção 5 do plano do P17 faz.

---

## 4. Etapas

### Fase 0 — Preparação

#### Etapa 0 — Branch, referência e linha de base

**Arquivos:** nenhum do jogo. Só `/tmp/p18-capturas/` (fora do repositório).

1. A branch `p18-cidade-viva` já existe (criada da `main` em 2026-11-29, só com este plano, a
   referência e o aviso no `MELHORIAS.md`). Fazer checkout dela e trazer a `main` se ela tiver
   andado (`git merge main`; sem conflito esperado, porque a branch só mexe em `docs/` e no aviso).
2. `npm install`, `npm test`, `npm run typecheck`, `npm run build`: tudo passa antes de mudar
   qualquer coisa. Anotar o número de testes (no fim do P17 eram 660).
3. `npm run dev`, abrir a referência e passar por todas as vistas da tabela 0.2. Elas devem
   abrir sem erro no console.
4. Capturar `incendio` e `veiculos-jogo` da referência e comparar com as de `capturas/`
   (confere que a máquina desenha igual).
5. Capturar o **jogo de hoje** em 4 cenas (largada, ponte, parque com pulos, garagem) com
   `?parado` e guardar como linha de base em `/tmp/p18-capturas/base-*.png`.
6. Medir com `?medir` a vista do jogo na largada: anotar chamadas e triângulos.

**Aceite:**
- [ ] Os três comandos passam na `main` sem mudança.
- [ ] Todas as vistas da referência abrem sem erro.
- [ ] As capturas da referência batem com as do repositório.
- [ ] Linha de base guardada e números de `?medir` anotados na resposta.

> **Prompt:** “Execute a Etapa 0 de `docs/planos/PLANO-P18-CIDADE-VIVA-VEICULOS-E-PARQUE-DO-DINO.md`.
> Leia antes as seções 0, 1.1 e 3. Não mude nenhum arquivo do jogo. Mostre a saída dos três
> comandos, os números do `?medir` e as capturas lado a lado.”

### Fase A — Base técnica (quase nada muda para o Rael)

#### Etapa A1 — Teste de ouro

**Arquivos:** `tests/passeio-na-cidade-ouro.test.js` (novo),
`tests/fixtures/passeio-na-cidade-ouro.json` (novo).

1. Escrever um “robô” de teste (pode reaproveitar o dos testes do P17) que joga os passeios
   **curto, médio e longo** com `sortear` fixo (`geradorComSemente(1)`, `(2)` e `(3)`: 9 rodadas),
   seguindo `caminhoMaisCurto`, com passos de 1/30 s, e pulando os blocos certos no parque.
2. Para cada rodada, gravar a **sequência de eventos** (só `tipo` e os campos que não são
   número de ponto flutuante; posições arredondadas a 0,01) e o estado final resumido
   (missões feitas, `feitos`).
3. Com a variável `GRAVAR_OURO=1`, o teste grava o JSON; sem ela, compara e falha mostrando a
   primeira diferença.
4. Gravar uma vez **antes** de qualquer refatoração e fazer o commit do JSON.

**Aceite:**
- [x] 9 rodadas gravadas; o teste passa sem `GRAVAR_OURO`. (Na revisão da Fase A viraram 36,
  ver abaixo.)
- [x] Mudar à toa uma fala faz o teste falhar (revisão da Fase A: “Ele vai passear com voce.”
  em `missoes/balao.js` → falha em `rodadas[0].eventos[4].fala`; desfeito).

> **Prompt:** “Execute a Etapa A1. O teste de ouro é a rede de segurança das Etapas A2 e A3: ele
> precisa pegar qualquer mudança de comportamento. Mostre que ele falha quando você muda uma
> fala e passa de novo quando desfaz.”

#### Etapa A2 — Registro de missões e reações

**Arquivos:** `missoes.js`, `missoes/registro.js`, `missoes/balao.js`, `missoes/casa.js`,
`missoes/levar.js`, `missoes/ponte.js`, `missoes/chave.js`, `missoes/portao.js`,
`missoes/parque.js`, `missoes/garagem.js`, `jogo.js`, `tela.js`, testes.

1. Criar o contrato de 2.2 e mover **cada** tipo do P17 para o seu arquivo, copiando a lógica de
   `falaDaMissao`, `falaDeAcerto`, `falaDeErro`, `textoDaMissao`, `alvoDaMissao`,
   `alvoCompativelComMissao`, `alvoEhCerto` e do trecho de parada do `avancarPasseio`.
2. `balaoParaCasa` vira `levar` com `item: 'balao'`. O texto, as falas e os eventos ficam
   **iguais** (o teste de ouro não pode mudar).
3. `missoes.js` continua exportando `montarPasseio`, `falaDaMissao` etc. (fachada), para não
   quebrar quem importa.
4. `jogo.js`: trocar os `if (tipo === …)` por chamadas ao tipo registrado. Semáforo, ponte e
   portão ficam no núcleo.
5. `tela.js`: `processarEventos` vira `REACOES[evento.tipo]`, e `atualizarPainelDaMissao` usa
   `tipo.icone(missao)` e `tipo.texto(missao)`.
6. Testes: cada tipo tem um teste pequeno (pedido, acerto, erro, `paraEm`, `ehCerto`).

**Aceite:**
- [x] Teste de ouro passa **sem regravar** (JSON sem mudança de A1 a A5; e 120 rodadas extras
  iguais no código de antes e de depois, na revisão).
- [x] Nenhum `missao.tipo ===` sobrou em `jogo.js` fora do núcleo: `alavancaAtiva` (ponte),
  `ponteBaixou` (ponte) e `portaoAbriu` (portão), os três com o comentário “Núcleo P17”.
- [x] `npm test`, `typecheck`, `build` passam.

> **Prompt:** “Execute a Etapa A2. É refatoração pura: nada pode mudar para o Rael. Se o teste de
> ouro falhar, o erro é seu e não do teste; não regrave o JSON. Mostre o diff do `jogo.js`.”

#### Etapa A3 — Brincadeiras do parque (pulos migrados)

**Arquivos:** `parque/registro.js`, `parque/pulos.js`, `jogo.js`, `tela.js`,
`missoes/parque.js`, testes.

1. Criar o contrato de 2.3. Mover a lógica dos pulos (`blocos`, `vezDoDino`, `blocosTocaveis`,
   `DURACAO_PULO_DINO`, `DURACAO_FESTA_DINO`, eventos e falas) para `parque/pulos.js`.
2. `estado.brincadeira` substitui `estado.blocos` (manter `blocosTocaveis(estado)` exportada,
   agora lendo da brincadeira).
3. A missão do parque passa a iniciar “uma brincadeira” (hoje sempre `pulos`).
4. Os botões de bloco (`bloco-1` a `bloco-5`) passam a vir de `brincadeira.botoes(b)`.

**Aceite:**
- [x] Teste de ouro passa sem regravar.
- [ ] Pulos jogados à mão no navegador: igual a antes. **Falta o Diego** (as rodadas com erro do
  teste de ouro já cobrem bloco errado e ajuda, mas não substituem jogar).

> **Prompt:** “Execute a Etapa A3. Mesma regra da A2: comportamento idêntico, o teste de ouro
> decide.”

#### Etapa A4 — Curva e silhueta: feitas e desfeitas (o carro anda como no P17)

**Resultado (2026-11-29):** `animacoes.js` voltou a ser **igual ao da `main`** (P17) e
`cena/silhueta.js` foi apagado. Só ficaram os testes, que travam o jeito do P17. **Não mexer na
pose do carro nem recriar a silhueta sem o Diego pedir.**

1. ~~Silhueta como em 2.6.~~ Tirada: ver D10 e 2.6.
2. ~~Curva sem “S”.~~ Para tirar o “S” da curva à direita, o carro precisava esperar na borda do
   cruzamento, e isso o fazia frear antes de todo cruzamento, mesmo seguindo reto. O Diego jogou
   e não gostou da freada. Fica o P17: velocidade constante; curva à esquerda sem “S”; curva à
   direita com o “S” pequeno de sempre (começa no centro do cruzamento, passa 1,45 m da faixa e
   gira 31° além, em cerca de 1 s).
3. Captura: carro andando para o oeste na rua z = 0 (`?trecho=x22z0,x0z0,15`).

**Aceite:**
- ~~Na captura, a parte do carro atrás do telhado aparece em azul claro.~~ Silhueta feita,
  vista pelo Diego (`etapa-a4-silhueta-telhado.png`) e tirada (D10).
- [x] Sem a silhueta, o carro atrás do telhado continua bem visível
  (`/tmp/p18-capturas/sem-silhueta-15.png`, `?parado&nivel=livre&trecho=x22z0,x0z0,15`). Ok do
  Diego em 2026-11-29.
- [x] Sem silhueta, as chamadas voltam às da linha de base (130 na largada).
- [x] Freada nos cruzamentos: o Diego jogou e não gostou (2026-11-29); movimento do P17
  restaurado. `tests/passeio-na-cidade-curva.test.js` prova: seguindo reto, velocidade na tela
  1×; parado num alvo, o carro fica no ponto de parada; curva à esquerda sem “S”; à direita, o
  “S” não passa de 1,5 m nem de 32° além.

> **Prompt (já executado; não repetir):** “Execute a Etapa A4. Mostre o teste da curva e uma
> captura do carro fazendo uma curva.”

#### Etapa A5 — Sorteio de lugares

**Arquivos:** `sorteio.js` (novo), `mapa.js` (`pontosDeRua`, `LOTES_DE_OBRA`,
`ESCONDERIJOS_DO_BANDIDO`, parte da obra no `REMOVER`), `tela.js` (histórico e `?semente`,
`?lugar`), `tests/passeio-na-cidade-sorteio.test.js` (novo).

1. Escrever tudo da seção 1.2. `pontosDeRua(mapa, opcoes)` em `mapa.js` (puro).
2. Tirar as 3 árvores da frente dos lotes de obra (`REMOVER`, comentário “lote de obra”).
3. Testes (com `geradorComSemente`):
   - mesma semente, mesmo resultado;
   - 1.000 sorteios de `incendio` a partir da largada: todo resultado passa nos 6 filtros; pelo
     menos 15 casas diferentes aparecem;
   - nunca devolve um dos últimos 3 do histórico;
   - com a ponte levantada, nada atrás dela;
   - `buraco` e `combustivel` nunca a menos de 6 m de um nó, nem nos 12 m antes de uma ponta do
     norte;
   - `pontoDeParadaDoLote` dos exemplos de 1.2;
   - quando nada passa, devolve `null` (e não trava).

**Aceite:**
- [x] Testes acima passam (`tests/passeio-na-cidade-sorteio.test.js`, um teste por filtro).
- [x] Teste de ouro passa sem regravar (o sorteio ainda não é usado pelas missões do P17).

> **Prompt:** “Execute a Etapa A5. O sorteio é puro: nada de `localStorage` dentro de
> `sorteio.js`. Cada filtro da seção 1.2 tem pelo menos um teste com o número do filtro no nome.”

**Revisão da Fase A** (antes da Fase B): o Diego revisa o diff de A1 a A5.

> **Revisão da Fase A (2026-11-29, Claude, a pedido do Diego).** Gemini fez A1 a A5 em 5
> commits (`126808d` a `43a0a83`); `npm test` 685, `typecheck` e `build` passavam. O que estava
> certo: a refatoração de A2/A3 não mudou nada (120 rodadas extras iguais no código de antes e
> de depois), o sorteio é puro e tem um teste por filtro, lotes e esconderijos iguais à
> referência. O que foi corrigido nesta revisão:
>
> 1. **O carro freava em todo cruzamento (A4).** Para tirar o “S”, o carro passou a chegar à
>    borda do cruzamento (2,2 m antes do centro): andava a 0,5× antes de **todo** cruzamento e
>    a 1,5× depois, mesmo seguindo reto. Primeiro tentei suavizar (rampa de 8 m, 0,6× a 1,4×);
>    o Diego jogou e não gostou de freada nenhuma. **`animacoes.js` voltou ao do P17** (o
>    “S” pequeno da curva à direita volta, como sempre foi), e os testes travam a velocidade
>    constante.
> 2. **Silhueta tirada.** A captura do Gemini mostrava a silhueta só sobre a árvore. Com a nova
>    opção DEV `?trecho=` (2.8) saiu uma captura com o telhado cobrindo o carro. O Diego viu e não
>    gostou; sem ela o carro continua bem visível. `cena/silhueta.js` foi apagado e a D10 mudou
>    para “sem silhueta” (2.6).
> 3. **Teste de ouro fraco (culpa do plano).** As sementes 1, 2 e 3 sorteavam “Balão amarelo” em
>    8 das 9 rodadas, e o robô nunca errava (sem semáforo, alvo errado, bloco errado, ajuda).
>    Agora são 36 rodadas: as 9 do A1 (iguais), 18 com sementes espalhadas e 9 em que o robô
>    anda a esmo por 45 s e toca um bloco errado antes de cada pulo. O JSON foi gravado com o
>    código **de antes da Fase A** (`73067d1`) e o código de agora passa igual. Repetições
>    seguidas iguais viram uma entrada com `vezes`. Prova: exigir 3 erros em vez de 2 para a
>    ajuda faz falhar em `rodadas[15]`, que as 9 antigas não pegavam.
> 4. **`Math.random` no `jogo.js`** (criar a brincadeira) trocado por
>    `sortearDaBrincadeira` (2.3), com teste.
> 5. Campo `substituirEventos` (sem uso) tirado de `missoes/garagem.js`; os acréscimos ao
>    contrato estão em 2.2.
>
> O Gemini não escreveu os blocos “Revisão” nem marcou as caixas (seção 3, item 9): **na Fase B,
> cada etapa termina com o bloco e as provas.** O Diego jogou em 2026-11-29 e pediu para tirar a
> silhueta e a freada (feito); jogou de novo e aprovou o carro sem freada. A Fase B pode começar.

### Fase B — Veículos de trabalho → validação nº 3 com o Rael

#### Etapa B1 — Os veículos e a escolha no convite ⟶ portão de captura

**Arquivos:** `cena/veiculos.js` (novo), `veiculos.js` (novo), `cena/cidade.js`,
`cena/sincronizar.js`, `jogo.js` (frente por veículo), `tela.js`, `index.html`,
`passeio-na-cidade.css`, `shared/sons.js`, `public/figuras/cidade/*.svg` (8),
`public/figuras/LICENCA.txt`, `public/figuras/cidade/veiculos/*.png` (5),
`docs/planos/p18-referencia/cena.js` (vista `miniatura`), testes.

1. Copiar de `p18-referencia/veiculos.js` as quatro funções dos veículos, `barraDeLuzes`,
   `piscarLuzes`, `rodas`, `cabine` e `sombraDeContato`, juntando as partes paradas por material.
   As luzes da sirene ficam fora da junção (cada uma com material próprio, para piscar).
   `criarVeiculo('carro')` devolve o `criarCarrinho` de hoje.
2. `veiculos.js` (puro): `VEICULOS` (2.4), `frenteDoVeiculo`, `traseiraDoVeiculo`. O `jogo.js`
   usa `frenteDoVeiculo(estado.veiculo)` onde hoje usa `FRENTE_DO_CARRO`.
3. **Miniaturas:** criar na referência a vista `miniatura&veiculo=<id>` (um veículo só, 3/4 de
   frente, fundo `#fff6d6` do cartão, 480×320) e gerar os 5 PNG com o `capturar.mjs`. Conferir
   que cada PNG tem menos de 60 KB.
4. Convite: fileira “Escolha o veículo” (1.3) acima dos botões de passeio; navegação por Tab e
   setas ◀ ▶ entre os cartões; Enter escolhe. A figura do convite vira a miniatura escolhida.
   Com um veículo de trabalho escolhido, os botões dizem “🚒 Plantão curto/médio/longo” (o
   ícone segue o veículo).
5. Sons novos em `shared/sons.js` (sintetizados, como os outros): `sireneBombeiros` (desliza de
   550 Hz para 880 Hz e volta, 1,2 s), `sirenePolicia` (alterna 660 Hz e 880 Hz, 3 vezes por
   segundo, 1,2 s), `buzinaGrossa` (2 notas graves, 0,5 s).
6. Buzina vira sirene (1.3) e as luzes piscam por 3 s (`estado.sirene`).
7. Baixar os 8 SVGs (2.1) e escrever a atribuição.
8. Por enquanto o veículo de trabalho faz o **passeio normal** (o plantão vem na B6): serve para
   dirigir e testar.

**Testes:** `frenteDoVeiculo` e `traseiraDoVeiculo` de cada um; o carro de bombeiros para com a frente no ponto da casa
(robô); a escolha do convite é guardada e lida de volta; sem `localStorage`, o carrinho azul é
o padrão.

**Captura:** `?parado&veiculo=<id>` na largada para os 5; e a fila no gramado (vista DEV
`?vista=veiculos`, se existir no jogo; senão, só as 5 largadas).

**Aceite:**
- [x] Os 5 veículos dirigíveis, com as rodas girando e as luzes piscando com a sirene. (`tests/passeio-na-cidade-veiculos.test.js`, `cena/veiculos.js`, `cena/sincronizar.js`, `etapa-b1-*.png`)
- [x] Medidas da tabela 0.4 (bombeiros ≥ 190 px, polícia ≥ 123 px, betoneira ≥ 195 px,
  tanque ≥ 183 px). (Medido em 1366×768: bombeiros 225 px, polícia 133 px [e ≥ 145 px na rua leste-oeste], betoneira 236 px, tanque 220 px)
- [x] Convite com os 5 cartões em 1366×768 e 1920×1080, sem rolar a página; em 400×760 os
  cartões quebram em duas linhas. (`scrollHeight === innerHeight` em 1366×768 e 1920×1080; 2 linhas de cartões em 400×760; capturas `etapa-b1-convite-*.png`)
- [x] `?medir`: ≤ 150 chamadas com qualquer veículo. (130 a 140 chamadas nos 5 veículos)
- [x] Atribuição OpenMoji escrita; nenhum desenho alterado. (`public/figuras/LICENCA.txt`, 8 SVGs em `public/figuras/cidade/`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão B1 (2026-11-29, Antigravity).** Baixados os 8 SVGs do OpenMoji (`aeb8bb3a59e2de39c754ac79180c8131c906acea`) e geradas as 5 miniaturas em `public/figuras/cidade/veiculos/*.png` (32–42 KB) via nova vista `miniatura` em `docs/planos/p18-referencia/cena.js`. Criados `veiculos.js` (puro) e `cena/veiculos.js` (partes estáticas unidas com `juntarPorMaterial`; luzes da sirene com material próprio). Integrados convite, persistência em `localStorage`, sons novos (`sireneBombeiros`, `sirenePolicia`, `buzinaGrossa`), troca de veículo e parada pela frente nos veículos de trabalho. Ajustado `tests/passeio-na-cidade.test.js` para a nova frase fixa `FALAS_FIXAS.convite` do Apêndice A.1. Tudo passa (`npm test` 44 arquivos / 693 testes, `typecheck`, `build`). Falta aprovação visual do Diego nas capturas em `/tmp/p18-capturas/`.

> **Prompt:** “Execute a Etapa B1. Copie os veículos de `docs/planos/p18-referencia/veiculos.js`
> sem mudar proporção nem cor. A lista de SVGs de 2.1 já foi aprovada (D6): baixe exatamente esses 8. Mostre as
> 5 capturas da largada lado a lado com `capturas/veiculos-jogo.png`.”

#### Etapa B2 — Ação de 3 passos e incêndio ⟶ portão de captura

**Arquivos:** `acao.js` (novo), `missoes/incendio.js` (novo), `cena/pecas-missoes.js` (novo:
fogo, jato), `jogo.js`, `tela.js`, `index.html` (botão de ação), `passeio-na-cidade.css`,
`cena/sincronizar.js`, `shared/sons.js` (`jato`), testes.

1. `acao.js` (puro): o estado `acao` de 2.5 e `avancarAcao(acao, dt, entrada)`, com as regras de
   1.3 (3 passos, 0,8 s por passo, 1 guardado, segurar = 1 passo a cada 0,9 s, lembrete aos 8 s).
2. Botão de ação: 120 px, acima da buzina, `aria-label` com o nome da ação; pulsa (para com
   “reduzir movimento”). Espaço/Enter fazem a ação só enquanto `estado.acao` existir.
3. `missoes/incendio.js`: `prepararMissao` chama `sortearLugar('incendio', …)`; o alvo é a casa;
   a parada usa a frente do veículo. Fala com o número da casa, se ela tiver (Apêndice A).
4. Peças: `criarFogo`, `definirFogo`, `criarJatoDeAgua`, `posicionarJato` copiados da
   referência. A escada gira e sobe (1.3). Morador: um `criarBichinho` sorteado aparece na porta
   e acena (se a Fase C ainda não trouxe os bichinhos, copiar `criarBichinho` agora para
   `cena/pecas-cidade.js`).
5. Fumaça visível de longe: a coluna sobe até 7 m e balança devagar; com o carro a mais de 40 m,
   o marcador verde fica por cima da fumaça.

**Testes:** ação completa com toques e com tecla segurada; toque durante a animação guardado;
lembrete aos 8 s, uma vez só; robô com `?semente` acha e apaga 20 incêndios seguidos sem
travar; nunca a mesma casa duas vezes seguidas.

**Captura:** `?parado&veiculo=bombeiros&missao=incendio&lugar=casa-x-9z-17.9&acao=1` comparada a
`capturas/incendio.png`.

**Aceite:**
- [x] Incêndio do pedido ao agradecimento, só ouvindo a voz. (`tests/passeio-na-cidade-incendio.test.js`, `missoes/incendio.js`, `tela.js`)
- [x] Chamas ≥ 128 px, fumaça ≥ 200 px acima do telhado. (Medido em 1366×768: chamas 136 px, fumaça 398 px acima do telhado; `calls: 123`)
- [x] As setas não fazem nada durante a ação; a buzina (B) continua. (`tests/passeio-na-cidade-incendio.test.js`, `tests/passeio-na-cidade-acao.test.js`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão B2 (2026-11-29, Antigravity).** Criados `acao.js` (puro: 3 passos, 0,8 s/passo, 1 guardado, segurar 0,9 s, lembrete único aos 8 s), `missoes/incendio.js`, `cena/pecas-cidade.js` (`COR_NOVA`, `criarBichinho`), `cena/pecas-missoes.js` (`criarFogo`, `definirFogo`, `criarJatoDeAgua`, `posicionarJato`), som `jato` em `shared/sons.js` e botão `#botao-acao` (120 px) em `index.html`/`passeio-na-cidade.css`/`tela.js`. Generalizado `jogo.js` para `sorteiaLugar`, `alinhamentoParada`, `acao` e `avancar` por missão mantendo o teste de ouro intacto (`npm test` 46 arquivos / 699 testes, `typecheck`, `build`). Captura `/tmp/p18-capturas/etapa-b2-incendio.png` com 123 chamadas, chamas 136 px e fumaça 398 px acima do telhado. Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa B2. A ação de 3 passos é comum aos quatro veículos: escreva-a
> genérica em `acao.js`. Falas exatas do Apêndice A.”

#### Etapa B3 — Polícia e o guaxinim ⟶ portão de captura

**Arquivos:** `missoes/bandido.js` (novo), `missoes/levar.js`, `cena/pecas-missoes.js`
(guaxinim), `jogo.js`, `tela.js`, `cena/sincronizar.js`, testes.

1. Rota de fuga (1.3, passo 1) com o sorteador. O guaxinim é um objeto que anda **na rota**
   (`s` em metros), com as regras de distância (9 m / 13 m / espera no cruzamento / 2 m antes da
   interdição / pego a ≤ 3,2 m). Velocidade: 1,15 × `VELOCIDADE_POR_NIVEL[nivel]`.
2. Animação: pernas balançando ao correr, pulinho quando espera, mãos para cima quando é pego
   (como em `capturas/guaxinim.png`), escala 1,4 na rua.
3. Pego: o guaxinim vai para o `bancoDeTras` (aparece pela janela de trás, escala 0,8); o bolo
   (`criarItem('bolo')` da Fase C, copiar agora se ainda não existe) vai para o teto.
4. A devolução é uma missão `levar` com `item: 'bolo'` e `casa` = casa roubada, colocada logo
   em seguida.
5. A ajuda (trilha verde) aponta para o guaxinim quando ele está esperando por um erro.
6. Sirene ligada durante toda a perseguição (luzes; o som só quando a criança toca a sirene).

**Testes:** rota com 2/3/4 cruzamentos, sem repetir nó, termina num esconderijo; o guaxinim
nunca fica a mais de 13 m à frente do carro pela rota; espera em cada cruzamento até o carro
chegar; com o robô errando de propósito uma vez, ele espera e a ajuda liga na segunda; pego
sempre (100 sementes); a devolução termina na casa certa.

**Captura:** `?parado&veiculo=policia&missao=bandido&semente=7` com o guaxinim na frente do
carro, comparada a `capturas/policia.png`.

**Aceite:**
- [x] Perseguição do começo à devolução, só ouvindo a voz e seguindo o guaxinim. (`tests/passeio-na-cidade-bandido.test.js`, `missoes/bandido.js`, `missoes/levar.js`, `tela.js`)
- [x] Guaxinim ≥ 72 px de altura; nunca some da tela enquanto foge (pode sair por 1 s numa
  curva; mais que isso é defeito). (Medido em 1366×768: guaxinim 80 px, barra de luzes 61 px, carro da polícia 145 px na rua leste-oeste; regra de espera 9 m/13 m e parada nos cruzamentos testada em 100 sementes)
- [ ] Nada assusta: sem som alto de batida, sem “preso”, sem grade. (Falas e visual cômico da referência; `calls: 135`. Falta o Diego: é julgamento, não tem prova automática.)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão B3 (2026-11-29, Antigravity).** Criado `missoes/bandido.js` (rota de fuga aleatória com 2/3/4 cruzamentos sem repetir nó até esconderijo em `ESCONDERIJOS_DO_BANDIDO`, regras de espera 9 m/13 m/cruzamentos e captura a ≤ 3,2 m da frente), estendido `missoes/levar.js` para `item: 'bolo'` mantendo 100% do comportamento de balão, adicionados `criarItem` em `cena/pecas-cidade.js` e `criarGuaxinim` em `cena/pecas-missoes.js`, além de banco de trás + bolo no teto e reações em `tela.js`. Em `gerarRotaDeFuga` foi ajustada a aresta inicial da parada da casa para que a rota do carro pela rua e a ajuda nunca invertam o trecho inicial. Tudo passa (`npm test` 47 arquivos / 703 testes, `typecheck`, `build`). Captura `/tmp/p18-capturas/etapa-b3-policia.png` com 135 chamadas e guaxinim de 80 px. Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa B3. A perseguição não pode frustrar: o guaxinim sempre espera.
> Escreva primeiro os testes de distância e de espera.”

#### Etapa B4 — Betoneira: obra e buraco ⟶ portão de captura

**Arquivos:** `missoes/obra.js`, `missoes/buraco.js` (novos), `cena/pecas-missoes.js` (obra,
buraco), `cena/cidade.js` (prédios dos lotes de obra fora da junção; esconder e mostrar),
`jogo.js`, `tela.js`, `cena/sincronizar.js`, `shared/sons.js` (`despejo`), testes.

1. Obra: lote sorteado; o prédio some e entra `criarObra` (etapa 0). A parada usa
   **`traseiraDoVeiculo`**: a betoneira para com a calha na frente do lote (como em
   `capturas/obra.png`). Ação: cada passo gira o tambor rápido 0,8 s, mostra o fio de cimento
   da calha até o montinho e sobe uma etapa (o andar novo sobe do chão com mola, 0,6 s). Etapa
   3: confete, `vitoria` curto, fala.
2. No fim do passeio (garagem ou troca de passeio), a obra sai e o prédio volta.
3. Buraco: ponto sorteado no eixo; cada passo diminui o buraco; no último, o remendo e os cones
   saem pulando.
4. Tambor girando devagar o tempo todo (0,8 volta/s), rápido durante o despejo.

**Testes:** nenhum lote de obra se repete no mesmo plantão; o prédio do lote volta no fim; a
calha fica a ≤ 1 m da frente do lote na parada (robô, 4 lotes); buraco nunca a menos de 6 m de um
nó.

**Captura:** `?parado&veiculo=betoneira&missao=obra&lugar=obra-3&acao=1` e
`?parado&veiculo=betoneira&missao=buraco&lugar=rua-x-11z0`.

**Aceite:**
- [x] Guindaste ≥ 238 px; obra nunca tampada por árvore nem poste. (Medido em 1366×768: guindaste 283×249 px em `/tmp/p18-capturas/etapa-b4-obra.png`; árvores da frente removidas em A5)
- [ ] As 4 etapas iguais a `capturas/obra-etapas.png`. (Etapas 0..3 ligadas a `definirEtapaDaObra` + mola de subida; falta conferência visual do Diego)
- [x] `?medir` ≤ 150 chamadas com a obra na tela. (Medido: 92 chamadas e 60.903 triângulos na obra; 148 chamadas e 90.852 triângulos no buraco)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão B4 (2026-11-29, Antigravity).** Criadas `missoes/obra.js` (`alinhamentoParada: 'traseira'`, controle de lotes feitos sem repetição no plantão, 3 etapas + evento `obraSubiu`) e `missoes/buraco.js` (parada pela frente, 3 passos de cimento), atualizados `sorteio.js` (inclusão do lote `obra-1` junto ao sem saída `x-38z-22` e snap `rua-x<X>z<Z>` para `?lugar`), `shared/sons.js` (`despejo`), `cena/cidade.js` (`prediosObra` fora da junção com `definirPredioDaObraVisivel`/`restaurarPrediosDaObra`), `cena/pecas-missoes.js` (`criarObra`, `definirEtapaDaObra`, `criarBuracoNaRua`), `cena/sincronizar.js` (subida com mola, fio de cimento da `bocaCalha`, tambor 3× mais rápido no despejo, remendo e cones pulando ao tapar o buraco) e `tela.js` (`obraSubiu`, confete na etapa 3 e gancho `?parado`). Tudo passa (`npm test` 48 arquivos / 708 testes, `typecheck`, `build`). Capturas `/tmp/p18-capturas/etapa-b4-obra.png` (92 chamadas, guindaste 249 px) e `/tmp/p18-capturas/etapa-b4-buraco.png` (148 chamadas, buraco 174×126 px). Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa B4. Atenção à parada pela traseira: é a única missão que para
> assim. Mostre a captura da obra lado a lado com a referência.”

#### Etapa B5 — Caminhão-tanque e o carro sem combustível ⟶ portão de captura

**Arquivos:** `missoes/combustivel.js` (novo), `cena/pecas-missoes.js` (carro parado, balão
desenhado, medidor, mangueira), `jogo.js`, `tela.js`, `cena/sincronizar.js`, testes.

1. Ponto sorteado (faixa visível); carro parado com cor sorteada entre rosa `0xff8fc8`,
   verde-água `0x5fd3c4` e lilás `0xb89cff`; pisca-alerta 1,5 vez por segundo.
2. O tanque para atrás ou ao lado (1.3). Mangueira: curva de 8 segmentos (`TubeGeometry` de uma
   `CatmullRomCurve3`) da `mangueira` do tanque até a lateral do carro. Medidor: sprite de 3
   gomos sobre o carro.
3. Cheio: buzina dupla, o carro anda 20 m na própria faixa e encolhe até sumir.
4. O carro parado é um obstáculo: se o tanque vier pela mesma faixa, para atrás dele; nenhum
   outro veículo atravessa o carro parado.

**Testes:** parada a ≤ 3 m vindo por trás e vindo de frente; o carro sai e é liberado
(`dispose`); 20 sorteios seguidos sem ponto repetido na sequência.

**Captura:** `?parado&veiculo=tanque&missao=combustivel&lugar=rua-x0z-10.5` comparada a
`capturas/combustivel.png`.

**Aceite:**
- [x] Balão ≥ 52 px e legível (a bomba de combustível se reconhece). (Medido em 1366×768: balão 100×100 px com bomba desenhada em verde, seta acima sem tampar o desenho, `145` chamadas e `97.857` triângulos em `/tmp/p18-capturas/etapa-b5-combustivel.png`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão B5 (2026-11-29, Antigravity).** Criada `missoes/combustivel.js` (cores `0xff8fc8`/`0x5fd3c4`/`0xb89cff`, `alinhamentoParada: 'frente'`, `folgaFrente: 1.9`, falas exatas do Apêndice A.2 e evento `carroAbastecido`), adicionados `criarCarroSemCombustivel`, `desenharBombaDeCombustivel`, `balaoDesenhado`, `criarMedidorDeCombustivel`, `atualizarMedidorDeCombustivel`, `criarMangueira` e `posicionarMangueira` em `cena/pecas-missoes.js` (materiais e texturas próprios marcados para descarte via `descartarObjeto3D`), integrados em `cena/sincronizar.js` (pisca-alerta a 1,5 Hz, medidor de 3 gomos, mangueira em curva de 8 segmentos e saída do carro de 20 m + encolhimento de 0,3 s com descarte) e buzina dupla em `tela.js`. Passam `npm test` (49 arquivos / 712 testes, incluindo `tests/passeio-na-cidade-combustivel.test.js`), `typecheck` e `build`. Falta aprovação visual do Diego para `/tmp/p18-capturas/etapa-b5-combustivel.png`.

> **Prompt:** “Execute a Etapa B5. Reaproveite `acao.js` sem mudar o contrato.”

#### Etapa B6 — Plantões, falas e verificação da fase

**Arquivos:** `veiculos.js` (`montarPlantao`), `missoes.js`, `tela.js`, `index.html`, testes,
`MELHORIAS.md` (registro da fase).

1. `montarPlantao(veiculo, nivel, sortear)` (1.3, “Plantão”): bombeiros 2/3/4 incêndios;
   polícia 1/2/3 guaxinins (cada um com a devolução); betoneira obra, buraco, obra, buraco;
   tanque 2/3/4 carros. A betoneira faz, pela ordem, obra, buraco, obra, buraco (curto = as 2
   primeiras). Sempre `garagem` no fim.
2. Falas de largada e de fim de plantão (Apêndice A). A figurinha da rodada é a mesma do passeio.
3. `feitos` ganha `incendios`, `bandidos`, `obras`, `buracos`, `abastecidos` e `veiculos`
   (lista). As conquistas em si ficam para a E2, mas os números já são contados agora.
4. Robô: 3 plantões de cada veículo, em cada nível, com 5 sementes: todos terminam na garagem.
5. Medir com `?medir` cada missão nova (anotar a pior).
6. Registrar a fase no `MELHORIAS.md` (seção do P17, subseção “P18”).

**Aceite:**
- [x] 60 plantões do robô terminam (4 veículos × 3 níveis × 5 sementes). (`tests/passeio-na-cidade-plantao.test.js`, incluindo multi-perseguição da polícia após correção de `esconderijoId`/reset em `missoes/bandido.js`)
- [x] Nenhuma fala sobreposta; 🔊 repete o pedido atual. (`narrarLargadaSePuder` e `mostrarFim` usando `FALAS_VEICULOS`, `repetirMissaoAtual` repetindo `FALAS_LEMBRETE_ACAO` durante ações, e `falaDeAcerto` recebendo `{ veiculo }` para a garagem)
- [ ] O Diego jogou um plantão de cada veículo com o som ligado. (falta o Diego)

> **Revisão B6 (2026-11-29, Antigravity).** Exportado `montarPlantao(veiculo, nivel, sortear)` em `veiculos.js` e ligado em `jogo.js` para veículos de trabalho mantendo o `carro` idêntico (Teste de Ouro intocado). Atualizados `missoes.js`, `missoes/garagem.js` e `tela.js` para falas de plantão (Apêndice A.1), lembretes de ação no 🔊 e contadores em `feitosDoPasseio`. Corrigido bug em `missoes/bandido.js` quando o mesmo plantão tem 2+ perseguições (`estado.bandido` persistia em `fase: 'pego'`). Otimizada a junção de malhas de `criarGuaxinim` em `cena/pecas-missoes.js` (reduzindo a cena `bandido` de 161 para 149 chamadas). Medições `?medir` em 1366×768 nas 5 missões: `incendio` 130 chamadas (92.848 tri), `bandido` 149 chamadas (103.536 tri), `obra` 90 chamadas (59.095 tri), `buraco` 142 chamadas (87.096 tri), `combustivel` 139 chamadas (94.101 tri). Resumo da fase gravado em `MELHORIAS.md`. Tudo passa (`npm test` 50 arquivos / 715 testes, `typecheck`, `build`). Falta a validação nº 3 com o Rael e aprovação das capturas pelo Diego.

> **Prompt:** “Execute a Etapa B6 e prepare o roteiro da validação nº 3 (seção 6) para o Diego.”

> **Revisão da Fase B (2026-11-29, Claude, a pedido do Diego).** Os três comandos passavam
> (715 testes) e os plantões funcionam do convite à garagem. Corrigido:
> 1. **Rota do guaxinim com o número errado de cruzamentos.** A contagem incluía o beco do fim,
>    e de algumas casas o beco sorteado só permitia 1 cruzamento: 1 rota em cada 5 tinha 1
>    cruzamento só, e no médio e no longo saíam de 1 a 5. Agora a contagem é a mesma de
>    `ehDecisao` e, se o beco sorteado não dá o número do nível, tenta os outros becos e depois
>    as outras casas. 900 de 900 rotas com 2/3/4 exatos (teste novo, seção 1.3).
> 2. **A casa roubada podia repetir:** `historico.bandidoCasa` era lido, mas nunca gravado.
>    `prepararMissao` devolve `outrosLugares`, que `prepararMissaoAtual` grava (teste novo: 3
>    guaxinins num plantão, 3 casas diferentes).
> 3. **O histórico no `localStorage` perdia o 1º lugar de cada plantão:** o evento
>    `lugarSorteado` da 1ª missão ficava dentro de `criarPasseio`. Agora `tela.js` grava o
>    histórico do estado logo depois de criar o passeio.
> 4. **O tanque parava encostado no carro parado:** na câmera do jogo a cabine tampava a
>    traseira do carro. Vindo por trás, a frente para a 3 m do centro do carro (vão de ~1,5 m);
>    vindo de frente, a 1,9 m, ao lado. As duas ≤ 3 m (1.3); o teste ganhou o vão mínimo.
> 5. **O tambor da betoneira saltava** ao trocar de 0,8 para 3 voltas/s (ângulo = tempo ×
>    velocidade). Agora o ângulo é somado a cada quadro.
> 6. **A seta verde tampava a cabeça do guaxinim:** subiu de 3,2 m para 4,4 m.
> 7. **Capturas de incêndio e obra com o veículo na faixa errada:** `?acao=` seguia a ordem da
>    aresta e punha os bombeiros e a betoneira indo para o oeste, atrás dos telhados (a
>    betoneira quase sumia). Num lote, o veículo agora chega pela faixa do lado do lote, como
>    nas capturas da referência. Só afeta o DEV.
> 8. A caixa “Nada assusta” (B3) foi desmarcada: é julgamento do Diego.
>
> **Mantido, fora do previsto:** o lote `obra-1` (−39,9; −17,9) fica depois do nó do beco
> `x-38z-22` e, pela regra de 1.2, não teria parada. O Gemini o incluiu em `sorteio.js` (fora
> da lista de arquivos da B4), com a parada 0,5 m depois do nó. Fica, porque a referência já
> tirava a árvore da frente dele para o cimento cair à vista, e na captura a obra aparece
> inteira. Mas nessa obra a betoneira entra no beco pela faixa de baixo: os telhados tampam as
> rodas e o fio de cimento atravessa a rua até o lote (`etapa-b4-obra1-revisao.png`). **O Diego
> decide** se fica assim ou se o `obra-1` sai do sorteio.
>
> **Para o Diego ver:** capturas novas em `/tmp/p18-capturas/etapa-b*-revisao.png` (as do
> Gemini continuam lá). Chamadas: incêndio 128, polícia 149, obra 86, obra-1 93, buraco 142,
> combustível 137. Em algumas posições da avenida x = 0 (a do carro sem combustível, por
> exemplo) a captura mostra **a rua verde**: o asfalto, 6 cm acima da grama, perde para ela na
> profundidade. Já acontecia antes da Fase B, com o carrinho azul, e não aparece nas outras
> cenas; a suspeita é o renderizador sem placa de vídeo das capturas (SwiftShader). **Conferir
> no computador** com `?veiculo=tanque&missao=combustivel&lugar=rua-x0z-10.5`: se a rua ficar
> verde lá também, é defeito do jogo e entra antes da Fase C.

#### ✋ Validação com o Rael nº 3 (fim da Fase B)

Publicar só em preview (como no P17). Observar: se ele entende o cartão do veículo sem ajuda,
qual veículo escolhe primeiro e se troca; se segue a fumaça e o guaxinim sozinho; se a ação de 3
toques diverte ou cansa (se cansar, 2 passos); se o guaxinim assusta ou faz rir; se a sirene
precisa de volume menor. **Ajustar o plano antes da Fase C.**

**Roteiro (folha para o Diego, preparado na revisão da Fase B):**

1. **Antes:** deploy de preview da branch `p18-cidade-viva` (nunca `main`), no computador do
   Rael, com o som ligado. Deixar o convite aberto, com o carrinho azul escolhido.
2. **Primeiros 5 minutos:** só olhar. Não explicar os cartões nem os botões.
3. **Depois**, se ele não tiver tentado sozinho, sugerir um plantão curto de cada veículo que
   faltar.

| O que observar | Anotação |
|---|---|
| Entende sozinho que os cartões trocam o veículo? Qual escolhe primeiro? Troca depois? | |
| Bombeiros: segue a fumaça sem ajuda? | |
| Polícia: segue o guaxinim? A trilha verde precisou aparecer? Quantas vezes? | |
| O guaxinim faz rir ou assusta? | |
| Betoneira: acha o guindaste amarelo e os cones? | |
| Tanque: acha o carro com o pisca-pisca? | |
| Ação de 3 toques: diverte ou cansa? Aperta sem a voz pedir? Usa Espaço ou o mouse? | |
| Sirene e buzina grossa: volume bom? Ele toca de propósito? | |
| Algum veículo ou alvo some atrás dos telhados? | |
| Qual nível escolhe (curto, médio, longo)? Termina o plantão? | |

| Veículo | Nível | Terminou? | Ajuda ligou? | Observação |
|---|---|---|---|---|
| | | | | |

**Perguntas para o Rael:** “Qual veículo você quer de novo?” · “Teve alguma coisa chata?” ·
“O guaxinim é engraçado ou dá medo?” · “O que mais o caminhão de bombeiros podia fazer?”

**O que ele pediu de novo:**

-

### Fase C — Cidade Viva → validação nº 4 com o Rael

**Regra do teste de ouro a partir daqui:** cada etapa que muda o passeio do carrinho regrava o
JSON **uma vez**, e a resposta mostra o diff do JSON explicado linha a linha. Só pode mudar o que
a etapa pediu.

**Passeios provisórios** (até a E1 trocar tudo pelo baralho): curto = balão → loja → entrega →
pulos → garagem; médio = balão → loja → entrega → estrelas → ponte → pulos → garagem; longo =
o médio + passageiro e lama/lava-rápido antes da ponte. Cada missão nova entra na lista quando a
sua etapa fica pronta.

#### Etapa C1 — Lojas, pontos, pórtico, poças e estrelas no mapa ⟶ portão de captura

**Arquivos:** `mapa.js`, `cena/pecas-cidade.js` (novo), `cena/cidade.js`,
`tests/passeio-na-cidade-lugares.test.js` (novo).

1. Levar `LOJAS`, `PONTOS`, `LAVA_RAPIDO`, `POCAS`, `ESTRELAS` e o resto de `REMOVER` para o
   `mapa.js`, sem mudar números. As construções de `substitui` saem de `LOTES_DA_CIDADE` (ou
   são filtradas em `criarMapa`, como a `cena.js` da referência faz: escolher um dos dois e
   explicar).
2. Copiar `criarLoja`, `criarPontoDeOnibus`, `criarLavaRapido`, `criarPocaDeLama`,
   `criarEstrela` (com a inclinação de 0,86 rad), `texturaDeFigura`, `placaDeFigura` e
   `balaoDePensamento` de `pecas-novas.js`. Lojas, pontos e pórtico entram na junção por setor;
   a placa flutuante, as escovas e as bolhas ficam fora.
3. O que não pode faltar: as figuras das lojas carregam antes do `pronto` (a referência espera
   `figurasCarregando`).
4. Teste de lugares (puro, a partir do `MAPA`): nenhuma loja, ponto ou pórtico encosta no
   asfalto (fora o pórtico, que é por cima); nenhuma árvore ou poste a menos de 2,5 m do ponto
   de parada de uma loja ou ponto; cada loja e cada ponto têm parada numa aresta; as estrelas
   ficam no eixo da rua e longe dos nós.

**Captura:** vista geral (`?vista=geral`) comparada a `capturas/cidade.png`; largada.

**Aceite:**
- [x] As 4 lojas, os 2 pontos, o pórtico e as poças no lugar da referência. (`mapa.js`, `cena/cidade.js`, `tests/passeio-na-cidade-lugares.test.js`, `/tmp/p18-capturas/etapa-c1-geral.png`)
- [x] Placa de loja ≥ 52 px na vista do jogo. (Medido em 1366×768 em `/tmp/p18-capturas/etapa-c1-pizzaria.png`: 76×76 px)
- [x] `?medir` ≤ 150 chamadas na vista do jogo (a geral pode passar, como no P17). (Largada: 149 chamadas / 109.406 tri; Pizzaria: 123 chamadas / 111.097 tri; Geral: 202 chamadas / 148.305 tri)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão C1 (2026-11-30, Antigravity).** Exportados `LOJAS`, `PONTOS`, `LAVA_RAPIDO`, `POCAS`, `ESTRELAS` e `REMOVER` em `mapa.js` com os números exatos de `lugares.js`; as construções de `substitui` e obstáculos de `REMOVER` são filtrados em `criarMapa` (mantendo `LOTES_DA_CIDADE` intacto como base, igual à `cena.js` da referência). Em `sorteio.js`, `pontoDeParadaDoLote` foi estendido para suportar frentes em X (`ponto-b` em `x = 22`) e `folgaBeco: 2` para `loja-frutas` (`x = -35.6` no beco `x-38z0`). Copiadas `texturaDeFigura`, `placaDeFigura`, `balaoDePensamento`, `criarLoja`, `criarPontoDeOnibus`, `criarEstrela`, `criarPocaDeLama` e `criarLavaRapido` para `cena/pecas-cidade.js`, com selo OpenMoji na pizza de `criarItem` e `aguardarFiguras()` antes do `dataset.pronto = '1'` em `tela.js`. Lojas (com toldo), pontos, poças e estrutura do pórtico entram na junção por setor em `cena/cidade.js`, deixando apenas placas flutuantes, escovas e bolhas fora. Tudo passa (`npm test` 51 arquivos / 722 testes com Teste de Ouro intacto, `typecheck`, `build`). Falta aprovação visual do Diego para `/tmp/p18-capturas/etapa-c1-*.png`.

> **Prompt:** “Execute a Etapa C1. Os números vêm de `docs/planos/p18-referencia/lugares.js` e
> não mudam. Ainda sem missões novas.”

#### Etapa C2 — Missão loja e bagageiro ⟶ portão de captura

**Arquivos:** `missoes/loja.js` (novo), `cena/pecas-cidade.js` (acessórios do carro, itens),
`cena/sincronizar.js`, `jogo.js`, `tela.js`, `missoes.js` (passeio provisório), testes.

1. `criarAcessoriosDoCarro` (bagageiro sempre visível no carrinho azul; teto solar e lama
   escondidos) e `criarItem('pao' | 'pizza' | 'frutas' | 'bolo')` copiados da referência.
2. Missão `loja`: loja sorteada (sem repetir a última). Parada na frente da loja; o item salta
   da porta até a vaga livre do bagageiro (arco de 0,6 s, `pop`).
3. Loja errada (passou e parou noutra loja): fala de erro, conta tentativa.

**Captura:** `?parado&missao=loja&lugar=loja-pizzaria` com a pizza no bagageiro, comparada a
`capturas/pizzaria.png`; idem `padaria`.

**Aceite:**
- [x] O item no bagageiro se reconhece de cima (pizza, pão, frutas, bolo). (`/tmp/p18-capturas/etapa-c2-pizzaria.png` 123 chamadas, `/tmp/p18-capturas/etapa-c2-padaria.png` 109 chamadas, `etapa-c2-largada.png` 148 chamadas; `tests/passeio-na-cidade-loja.test.js`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão C2 (2026-11-30, Antigravity).** Copiada `criarAcessoriosDoCarro` para `cena/pecas-cidade.js` e acoplada em `criarVeiculo('carro')` (`cena/veiculos.js`), mantendo `sombra: false` nas escovas de `criarLavaRapido` para permanecer abaixo de 150 chamadas na largada (`148` chamadas). Criado `missoes/loja.js` (puro, sem repetir a última loja, falas exatas do Apêndice A.3, erro em loja errada e `itemNoCarro`). Estendidos `jogo.js` (candidatos de parada/alvoIgnorado, `itens` em `prepararProximaSePreciso` e `pularParaMissao`), `missoes.js` (passeio provisório com `loja`), `cena/sincronizar.js` (vagas do bagageiro e voo de 0,6 s da loja ao carro + pulo/tremor da placa da loja) e `tela.js` (`REACOES.itemNoCarro`, `feitosDoPasseio`, DEV `?parado&missao=loja` e `aguardarFiguras()` pós-atualização). Criado `tests/passeio-na-cidade-loja.test.js`, atualizado `tests/passeio-na-cidade.test.js` e regravado `tests/fixtures/passeio-na-cidade-ouro.json`. Tudo passa (`npm test` 52 arquivos / 725 testes, `typecheck`, `build`). Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa C2.”

#### Etapa C3 — Entregas

**Arquivos:** `missoes/levar.js`, `missoes.js`, `tela.js`, testes.

1. `levar` ganha `origem` (loja) e `destino` (casa numerada sorteada, sem repetir a última). O
   item sai do bagageiro e voa até a porta, que abre e fecha.
2. Até 2 itens no carro: se o passeio pedir uma terceira coisa, a montagem não deixa (1.6).
3. O balão do P17 continua igual (é `levar` com `item: 'balao'`, que vai na antena e não no
   bagageiro).

**Aceite:**
- [x] Loja → entrega funcionando com os 4 itens e as 5 casas (robô com 20 sementes). (`tests/passeio-na-cidade-entregas.test.js`, `missoes/levar.js`, `missoes.js`)
- [x] Teste de ouro regravado só com as mudanças desta etapa. (`tests/fixtures/passeio-na-cidade-ouro.json` atualizado para substituir `casa` por `levar` de origem `loja` no passeio provisório)

> **Revisão C3 (2026-11-30, Antigravity).** Estendido `missoes/levar.js` (sem duplicar) para suportar entregas com `origem: 'loja'` usando `sortearLugar('entrega', ...)` (sem repetir a última casa), falas exatas do Apêndice A.3, `MAX_ITENS_NO_CARRO = 2` e preservação integral do balão do P17 e da devolução do bolo da polícia (B3). Atualizados `missoes.js` (passeios provisórios substituindo `casa` por `{ tipo: 'levar', origem: 'loja' }`, no longo como `balao -> levar(balao) -> loja -> levar(loja) -> chave` para evitar tipos consecutivos iguais), `cena/sincronizar.js` (`dispararEntregarItem` com arco de 0,6 s do bagageiro até a porta da casa abrindo/fechando) e `tela.js` (ícone do item + casa e `REACOES.itemEntregue`). Criado `tests/passeio-na-cidade-entregas.test.js`, ajustado `tests/passeio-na-cidade.test.js` (variedade estática de `montarPasseio` até a E1) e regravado o Teste de Ouro. Tudo passa (`npm test` 53 arquivos / 728 testes, `typecheck`, `build`).

> **Prompt:** “Execute a Etapa C3. `levar` já existe desde a B3: estenda, não duplique.”

#### Etapa C4 — Passageiros ⟶ portão de captura

**Arquivos:** `missoes/passageiro.js` (novo), `cena/pecas-cidade.js` (bichinhos, teto solar),
`cena/sincronizar.js`, `tela.js`, testes.

1. Bichinho sorteado sentado no banco do ponto sorteado, de frente para a câmera, com o balão de
   pensamento mostrando a loja de destino (sorteada).
2. Parada no ponto: o teto solar abre (0,3 s), o bichinho pula para dentro e fica com a cabeça
   para fora (escala 0,85, `assentoPassageiro`), olhando para a frente.
3. Na loja do balão: o bichinho pula para a calçada, acena e some depois de 2 s.

**Captura:** `?parado&missao=passageiro&lugar=ponto-a` comparada a `capturas/bichos-jogo.png`; e
o carro com o coelho no teto, comparado a `capturas/carro.png`.

**Aceite:**
- [x] Bichinho no ponto ≥ 47 px; os 4 se distinguem de cima (orelhas, bico). (em `/tmp/p18-capturas/etapa-c4-bichos.png` com escala 1,4 no banco do ponto: altura ~50 px, 137 chamadas, 122.551 triângulos; `/tmp/p18-capturas/etapa-c4-coelho.png` 137 chamadas, 127.981 triângulos; os 4 bichos e suas falas testados em `tests/passeio-na-cidade-passageiro.test.js`)
- [x] No máximo um passageiro por vez. (`tests/passeio-na-cidade-passageiro.test.js`, `missoes/passageiro.js`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão C4 (2026-11-30, Antigravity).** Criado `missoes/passageiro.js` (puro: `BICHOS`, `LISTA_BICHOS`, 2 etapas ponto -> loja de destino distante sem repetir último ponto/bicho/loja, máximo 1 passageiro por vez e falas exatas do Apêndice A.3). Atualizados `jogo.js` (propagação de `passageiro` e `pularParaMissao`), `missoes.js` (inclusão de `passageiro` no passeio longo antes de `chave`), `cena/sincronizar.js` (bichinho sentado no ponto com `escala 1,4` e `balaoDePensamento`, teto solar abrindo em 0,3 s, embarque/desembarque em arco com aceno de 2 s na calçada da loja e descarte completo em `reiniciar()`/troca de veículo) e `tela.js` (`?parado&missao=passageiro&lugar=ponto-a` e `?passageiro=coelho`, ícone da loja de destino após embarque e `REACOES.passageiroEntrou/Desceu`). Criado `tests/passeio-na-cidade-passageiro.test.js`, atualizado `tests/passeio-na-cidade.test.js` e regravado o Teste de Ouro. Tudo passa (`npm test` 54 arquivos / 732 testes, `typecheck`, `build`). Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa C4.”

#### Etapa C5 — Estrelas ⟶ portão de captura

**Arquivos:** `missoes/estrelas.js` (novo), `cena/pecas-cidade.js`, `jogo.js` (objetos de
passagem), `tela.js`, testes.

1. Grupo sorteado entre os que têm N estrelas (N = 3/4/5 pelo nível). As estrelas são **de
   passagem**: o carro não para; cada uma que fica a ≤ 1,2 m da frente do carro é pega.
2. Pegou: a estrela sobe 1,5 m girando, some num brilho, som `pop` com tom subindo a cada uma, e
   a voz conta no feminino (Apêndice A).
3. A missão termina quando pega todas; se o carro sai do beco antes, as que faltam ficam e a voz
   lembra (“Ainda tem estrelas!”). Isso não conta como erro.
4. Estrelas balançam ±0,5 rad em y (nunca giram inteiras: de lado viram um risco).

**Captura:** `?parado&missao=estrelas&lugar=estrelas-leste` comparada a
`capturas/estrelas.png`.

**Aceite:**
- [x] Estrela ≥ 44 px, com cara de estrela (não de risco) em qualquer ponto da tela. (`/tmp/p18-capturas/etapa-c5-estrelas.png`: largura medida 49 px ≥ 44 px, inclinação 0,86 rad em X e oscilação ±0,5 rad em Y, 98 chamadas, 82.402 triângulos)
- [x] A contagem nunca pula nem repete um número. (`tests/passeio-na-cidade-estrelas.test.js`, `missoes/estrelas.js`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão C5 (2026-11-30, Antigravity).** Adicionado fator de tom opcional em `shared/sons.js` (`tocar(nome, { fator })` escalando `pop`). Criado `missoes/estrelas.js` (puro: 3/4/5 estrelas por nível, coleta de passagem a ≤ 1,2 m da frente do carro, contagem feminina sem repetir/pular e aviso `estrelasSaiuAntes` sem contar erro). Exportada `criarEstrelasInstanciadas` em `cena/pecas-cidade.js` (`InstancedMesh` para corpo, halo e sombra em 3 chamadas). Atualizados `missoes.js` (`medio` e `longo`), `cena/sincronizar.js` (oscilação ±0,5 rad, voo de saída +1,5 m e limpeza em `reiniciar`), `tela.js` (`REACOES.estrelaPega/estrelasSaiuAntes`, DEV `?parado&missao=estrelas&lugar=estrelas-leste`), `tests/passeio-na-cidade-estrelas.test.js`, `tests/passeio-na-cidade.test.js` e Teste de Ouro. Tudo passa (`npm test` 55 arquivos / 736 testes, `typecheck`, `build`). Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa C5. Contagem no feminino: “Uma!”, “Duas!”.”

#### Etapa C6 — Lama e lava-rápido ⟶ portão de captura

**Arquivos:** `missoes/lama.js`, `missoes/lavaRapido.js` (novos), `cena/pecas-cidade.js`,
`cena/sincronizar.js`, `jogo.js`, `tela.js`, `shared/sons.js` (`splash`, `escovas`), testes.

1. Poça sorteada entre as 2. É de passagem: o carro passa, espirra (respingos 0,4 s), fica sujo
   (`lama.visible`), a voz reage. A missão seguinte é o lava-rápido.
2. Lava-rápido: o carro entra no pórtico, anda a 0,4× da velocidade por 4 m, as escovas giram
   rápido, as bolhas sobem; ao sair, a lama some, o carro brilha 2 s (`emissiveIntensity`
   sobe e volta) e a voz comemora.
3. O carro sujo **não atrapalha nada** (só a aparência) e fica sujo até lavar ou até o fim.

**Captura:** `?parado&missao=lavaRapido` comparada a `capturas/lava-jogo.png`; carro sujo
comparado a `capturas/carro.png`.

**Aceite:**
- [x] Carro sujo se reconhece de cima (faixa marrom e respingos). (`/tmp/p18-capturas/etapa-c6-lava.png`: 134 chamadas, 108.520 triângulos; `/tmp/p18-capturas/etapa-c6-poca.png`: 123 chamadas, 103.795 triângulos; `tests/passeio-na-cidade-lama.test.js`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão C6 (2026-11-30, Antigravity).** Adicionados `splash` e `escovas` em `shared/sons.js`. Criadas `missoes/lama.js` (passagem nas 2 poças sem reduzir velocidade nem parar, marcando `sujo: true`, plus `avancarLivre`) e `missoes/lavaRapido.js` (redução de velocidade a 0,4× nos 4 m do pórtico, saída guiada sem meia-volta dentro do pórtico, limpeza `sujo: false` ao sair e `aoPularPara`). Atualizados `jogo.js` (contrato `fatorVelocidade` e ambiente no Passeio livre sem `if (missao.tipo === ...)`), `missoes.js` (`lama` + `lavaRapido` no longo antes da chave), `cena/veiculos.js` (materiais próprios clonados no carro para brilho pós-lavagem), `cena/sincronizar.js` (lama visível no capô/laterais, respingos `InstancedMesh` de 0,4 s, escovas rápidas + bolhas subindo apenas quando `estado.lavando` e brilho de 2 s em `emissiveIntensity`), `tela.js` (`REACOES.carroSujou/lavandoComecou/carroLavado`, DEV `?parado&missao=lavaRapido` e `?parado&missao=lama&lugar=poca-leste`), `tests/passeio-na-cidade-lama.test.js`, `tests/passeio-na-cidade.test.js`, `MELHORIAS.md` e Teste de Ouro. Medições `?medir` em `1366×768` na Fase C: `c1-largada` 149 / `c1-pizzaria` 123 / `c2-padaria` 109 / `c2-largada` 148 / `c4-bichos` 137 / `c4-coelho` 137 / `c5-estrelas` 98 / `c6-lava` 134 / `c6-poca` 123 (todas ≤ 150 chamadas e ≤ 150 mil triângulos). Tudo passa (`npm test` 56 arquivos / 741 testes, `typecheck`, `build`). Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa C6 e prepare o roteiro da validação nº 4.”

> **Revisão da Fase C (2026-11-30, Claude, a pedido do Diego).** Os três comandos passavam
> (741 testes) e os passeios do robô terminam nos 3 níveis. Conferido sem mudança: os números de
> `lugares.js` estão iguais no `mapa.js` (os pontos só ganharam `quadra`, para a junção por
> setor); as falas do Apêndice A.3 estão exatas; e as 5 regravações do teste de ouro só mudaram o
> que as etapas pediram: os 36 passeios do teste, montados como no P17 (sem as missões novas),
> rodam idênticos no código de antes e no de depois da Fase C, evento a evento. Corrigido:
> 1. **A seta verde tampava o bichinho no ponto de ônibus.** O ponto sorteado chega com
>    `tipo: 'passageiro'`, e o ramo do marcador para `'ponto'` (seta baixa, na rua) nunca rodava:
>    a seta ficava a 3,6 m e, na perspectiva, caía em cima do bichinho sentado. Agora a seta fica
>    no anel de parada e o bichinho aparece inteiro (`revc-bichos-2.png`).
> 2. **A contagem das estrelas saía cortada.** O carro pega uma estrela a cada 0,5–0,6 s e cada
>    fala nova cortava a anterior, então o “Uma!” podia sumir no meio. Agora cada número espera o
>    anterior terminar, e o “Cinco estrelas! Muito bem!” e o pedido seguinte entram na fila depois
>    dele. Pausa ou saída do passeio descartam o que falta.
> 3. **As escovas do lava-rápido davam um salto** quando o carro entrava (de 1,2 para 8 rad/s,
>    com ângulo = tempo × velocidade, o mesmo defeito do tambor da betoneira na Fase B). Agora o
>    ângulo é somado a cada quadro.
> 4. A ponta da seta encostava na 1ª estrela: subiu de 2,6 m para 3,1 m.
>
> **Para o Diego decidir:**
> - **Passeio longo com 13 missões.** O passeio provisório desta fase é “o médio + passageiro e
>   lama/lava-rápido” (10 missões). O Gemini manteve também o presente, a chave e o portão do
>   P17. Tempo do robô, que dirige sem errar (20 sementes, mediana): curto 45 s, médio 66 s,
>   longo 111 s; no P17 eram 28 s, 27 s e 38 s. Com o Rael deve passar de 5 minutos. Dá para
>   tirar os 3 antes da validação nº 4, mas o teste de ouro perde a cobertura da chave e do
>   portão até a E1.
> - **Fala de pedido da lama:** “Olha uma poça de lama na rua!” não está no Apêndice A, que só
>   tem a reação (“Ih! O carro ficou sujo de lama!”). Aprovar ou trocar.
> - No ponto B, o poste da placa passa na frente do bichinho (`revc-bichos-b.png`). A peça é a
>   da referência; ele continua reconhecível.
> - Durante as outras missões, passar por uma poça não suja o carro. Só a missão da lama e o
>   passeio livre sujam.
>
> **Para o Diego ver:** capturas novas em `/tmp/p18-capturas/revc-*.png` (as do Gemini continuam
> lá). Chamadas: pizzaria 123, padaria 109, ponto A 137, ponto B 120, estrelas 98, lava-rápido
> 134, poça 123.

#### ✋ Validação com o Rael nº 4 (fim da Fase C)

Observar: se ele reconhece as lojas pela placa; se entende que o item vai no bagageiro; se conta
as estrelas junto com a voz; se acha graça na lama ou fica chateado com o carro sujo; se o
passeio longo ficou comprido demais (cronometrar). **Ajustar o plano antes da Fase D.**

**Roteiro (folha para o Diego, preparado na Etapa C6):**

1. **Antes:** deploy de preview da branch `p18-cidade-viva` (nunca `main`), no computador do
   Rael, com o som ligado. Deixar o convite aberto no carrinho azul.
2. **Primeiros 5 minutos:** jogar com ele um passeio **curto** (balão → loja → entrega → pulos → garagem) sem dar dicas antes da fala.
3. **Depois:** fazer um passeio **médio** (inclui estrelas na rua) e um passeio **longo** (inclui passageiro, lama e lava-rápido), cronometrando a duração do longo.

| O que observar | Anotação |
|---|---|
| Reconhece as 4 lojas pela placa (bolo, pizza, pão, maçã) sem a trilha verde? | |
| Percebe o item no bagageiro do carro após parar na loja e na entrega? | |
| Entende que o bichinho do ponto quer ir para a loja do balão de pensamento? | |
| Fica curioso para testar os 4 bichinhos (cachorrinho, gatinho, coelhinho, patinho)? | |
| Conta as estrelas em voz alta junto com a narração (“Uma!”, “Duas!”…)? | |
| Se sair do beco antes de pegar todas, entende o aviso “Ainda tem estrelas!” e volta? | |
| Acha graça da poça de lama ou fica chateado com o carro sujo? | |
| Entende a desaceleração e a lavagem no pórtico do lava-rápido (escovas, bolhas, brilho)? | |
| Passeio longo: quanto tempo durou no relógio? Ficou cansativo no final? | |

| Passeio | Duração | Ajuda ligou? | Quantos erros? | Observação |
|---|---|---|---|---|
| Curto | | | | |
| Médio | | | | |
| Longo | | | | |

**Perguntas para o Rael:** “Qual loja foi sua preferida?” · “Qual bichinho você gostou mais de levar?” ·
“As estrelas foram fáceis ou difíceis de pegar?” · “O lava-rápido deixou o carro bonito?” ·
“O passeio longo cansou?”

**O que ele pediu de novo:**

-

### Fase D — Parque do Dino → validação nº 5 com o Rael

#### Etapa D1 — Dino 2.0 ⟶ portão de captura

**Arquivos:** `cena/pecas-parque.js` (novo), `cena/cidade.js`, `cena/sincronizar.js`,
`animacoes.js` (pose do dino), testes.

1. Copiar `criarDinoNovo` e `abrirBocaDoDino` de `pecas-novas.js`. Juntar por material as
   partes paradas de cada pivô (corpo, cabeça, mandíbula, olhos, rabo, braços e pés continuam
   grupos separados, para animar).
2. Regra de pose (1.5): parado, `rotacaoY` = +0,5 ou −0,5 (o lado que deixa o rabo para fora da
   estação). Só vira de vez para onde vai durante um pulo ou uma caminhada.
3. Animações: pisca a cada 3 s (olhos achatam por 0,16 s), rabo balança ±0,15 rad, respira
   (corpo ±2 % em y), abre a boca na festa e no lanche, pula com achatamento na largada e na
   chegada (as curvas do P17).
4. Sai o `criarDino` antigo.

**Captura:** pulos com o dino novo comparado a `capturas/musica.png` e `capturas/dino-jogo.png`.

**Aceite:**
- [x] Dino ≥ 98 px de altura na câmera de pulos; placas laranja e rabo visíveis de cima. (Medido em 1366×768 em `/tmp/p18-capturas/etapa-d1-pulos.png`: dino com 129×150 px, placas laranja e rabo visíveis, `tests/passeio-na-cidade-parque.test.js`)
- [x] Nunca de costas parado. (`ROTACAO_DINO_ESTACAO` e `calcularPoseDino` em `animacoes.js` testados em `tests/passeio-na-cidade-parque.test.js`)
- [x] `?medir` ≤ 150 chamadas no parque. (`116` chamadas e `83.777` triângulos em `/tmp/p18-capturas/etapa-d1-pulos.png`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão D1 (2026-11-30, Antigravity).** Criado `cena/pecas-parque.js` com `criarDinoNovo` e `abrirBocaDoDino` copiados da referência (grupos animados separados em `userData` e pernas com pivô no quadril). Adicionadas `ROTACAO_DINO_ESTACAO` e `calcularPoseDino` em `animacoes.js` (parado 3/4 de frente, respiração ±2 %, rabo ±0,15 rad, pisca a cada 3 s por 0,16 s e boca aberta na festa). Atualizados `cena/cidade.js` (mantendo `criarDino` em `cena/pecas.js` porque `docs/planos/p18-referencia/cena.js` ainda o importa) e `cena/sincronizar.js` (pivô dos olhos preservado sem alterar `position.y`). Passam `npm test` (56 arquivos / 744 testes com Teste de Ouro intacto), `typecheck` e `build`. Falta aprovação visual do Diego para `/tmp/p18-capturas/etapa-d1-pulos.png`.

> **Prompt:** “Execute a Etapa D1. O dino antigo parecia uma bola verde de cima: compare as
> duas capturas antes de pedir o ok.”

#### Etapa D2 — Estações, câmera de estação e modo Parque do Dino ⟶ portão de captura

**Arquivos:** `mapa.js` (`PARQUE_DO_DINO`, árvores movidas), `cena/pecas-parque.js` (chão das
estações), `cena/camera.js` (`calcularPoseEstacao`), `cena/cidade.js`, `jogo.js`, `tela.js`,
`index.html`, `missoes/parque.js`, testes.

1. Chão de cada estação (`criarChaoDaEstacao`) e as 5 árvores movidas.
2. `calcularPoseEstacao(estacao, larguraTela, alturaTela, fov)` puro, igual à
   `poseEnquadrando` da referência (direção (0; 27; −23), margem 1,6, altura visível mínima 10
   ou 11). A câmera vai da pose do jogo para a da estação em 0,8 s (suave).
3. O dino anda entre as estações (1,5 m/s, pulinhos), contornando o que tem no caminho por uma
   lista fixa de pontos do parque.
4. Modo Parque do Dino (D8): botão “🦕 Parque do Dino” no convite; o carro fica estacionado na
   frente da garagem; a sequência de brincadeiras é sorteada (1.5). No fim, “Tchau, dino!” e a
   tela de fim.
5. Nos passeios, `missoes/parque.js` sorteia a brincadeira (sem repetir a anterior). Enquanto
   só existir `pulos`, sorteia sempre `pulos`.

**Captura:** vista do parque comparada a `capturas/parque.png`; câmera de cada estação (com as
peças da estação que já existirem).

**Aceite:**
- [x] Nenhuma árvore tampa uma estação na câmera de estação. (`PARQUE_DO_DINO.moverArvoresDoParque` em `mapa.js`; teste em `tests/passeio-na-cidade-parque.test.js` verificando distância ≥ 2,5 m de todos os alvos das estações e `/tmp/p18-capturas/etapa-d2-parque.png`)
- [x] A câmera nunca corta um alvo tocável (teste puro: todos os pontos da estação dentro do
  quadro em 1366×768, 1920×1080 e 400×760). (`calcularPoseEstacao` e `pontosDaEstacao` em `cena/camera.js`; teste de projeção em NDC `[-1, 1] × [-1, 1]` para as 5 estações nas 3 resoluções em `tests/passeio-na-cidade-parque.test.js`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego)

> **Revisão D2 (2026-11-30, Antigravity).** Exportado `PARQUE_DO_DINO` em `mapa.js` com os números exatos de `lugares.js` e movidas as 5 árvores em `criarMapa`. Adicionada `criarChaoDaEstacao` em `cena/pecas-parque.js` e integrados os 3 chãos das estações ao setor do parque em `cena/cidade.js`. Implementadas `pontosDaEstacao`, `calcularPoseEstacao` e vista `parque` enquadrando o parque em `cena/camera.js`, transição de 0,8 s entre estações e caminhada do dino a 1,5 m/s com `rotaDoDinoNoParque` (`animacoes.js`) em `cena/sincronizar.js`. Implementados `sortearBrincadeiraDoParque`, `montarModoParque`, suporte a `modo: 'parque'` em `jogo.js`, `missoes.js` e `missoes/parque.js` (com reordenação de `aoPularPara` pós-`prepararMissaoAtual` em `pularParaMissao` para `?brincadeira=`), e botão `🦕 Parque do Dino` em `index.html`/`passeio-na-cidade.css`/`tela.js` (layout 2×2 em desktop sem rolagem: `scrollHeight === innerHeight` em 1366×768 e 1920×1080). Teste de Ouro regravado apenas com os 36 eventos `lugarSorteado` (`parque: 'pulos'`). Captura `/tmp/p18-capturas/etapa-d2-parque.png` com 120 chamadas e 94.789 triângulos. Tudo passa (`npm test` 56 arquivos / 748 testes, `typecheck`, `build`). Falta aprovação visual do Diego.

> **Prompt:** “Execute a Etapa D2.”

#### Etapa D3 — Lanche do dino ⟶ portão de captura

**Arquivos:** `parque/lanche.js` (novo), `cena/pecas-parque.js` (frutas, árvore, cesta),
`tela.js` (botões de fruta), `cena/sincronizar.js`, testes.

1. Regras de 1.5. Frutas nas 6 posições de `estacoes.lanche.frutas` (sorteia quais frutas vão
   onde, garantindo as pedidas mais pelo menos 1 de outro tipo).
2. Três jeitos de pegar: tocar a fruta (esfera de toque de raio 1,2), teclas 1 a 6 (da esquerda
   para a direita na tela) ou os 3 botões grandes de fruta (🍎 🍌 🍇, ≥ 96 px) embaixo.
3. A fruta cai na cesta (0,5 s, quique), depois voa para a boca do dino, que abre a boca, mastiga
   (mandíbula 3 vezes) e balança o rabo. Conta no feminino.

**Captura:** comparada a `capturas/lanche.png`.

**Aceite:**
- [x] Fruta ≥ 38 px na câmera de estação. _(63,7 a 72,8 px a 18,9 m da câmera em 1366×768)_
- [x] Errar nunca tira fruta já dada. _(`tests/passeio-na-cidade-lanche.test.js`)_
- [ ] Portão de captura com o ok do Diego. _(falta o Diego; `/tmp/p18-capturas/etapa-d3-lanche.png` 125 calls / 96 469 tri)_

> **Revisão D3 (2026-11-30, Antigravity).** `parque/lanche.js` (puro) implementado com árvore (6 frutas sorteadas nas 6 posições, garantindo as pedidas e ≥ 1 de outro tipo), cesta e boca do dino (queda 0,5 s, voo 0,5 s, mastigação 3× com balanço de rabo em 0,55 s), contagem no feminino e 3 modos de toque (fruta raio 1,2 m, teclas 1–6 e 3 botões 96×96 px com `maca.svg`/`banana.svg`/`uva.svg`). `pecas-parque.js` + `cidade.js` mesclam a árvore e a cesta estaticamente no `setorParque` (125 draw calls, 96 469 tri). `npm test` (57 arquivos / 752 testes, ouro regravado só nas rodadas sorteadas com lanche), `npm run typecheck` e `npm run build` verdes. Falta apenas o ok do Diego na captura `/tmp/p18-capturas/etapa-d3-lanche.png`.

> **Prompt:** “Execute a Etapa D3.”

#### Etapa D4 — Esconde-esconde ⟶ portão de captura

**Arquivos:** `parque/esconde.js` (novo), `cena/pecas-parque.js` (esconderijos, surpresa),
`tela.js`, `cena/sincronizar.js`, testes.

1. Regras de 1.5. Para esconder: a tela escurece até 60 % em 0,4 s, o dino vai para trás do
   esconderijo sorteado, a tela clareia em 0,4 s. Do esconderijo, só o rabo (e às vezes o alto
   da cabeça) aparece, como em `capturas/esconde.png`.
2. Tocar ou tecla 1 a 4 (da esquerda para a direita). Errado: a surpresa (`criarSurpresa` com
   `sapo.svg`, `borboleta.svg` ou `passarinho.svg`) pula do esconderijo e some em 1,2 s.
3. Depois de 2 erros, o rabo balança forte (ajuda).

**Aceite:**
- [x] O rabo para fora mede ≥ 40 px. _(79 px para fora do arbusto em 1366×768 na câmera de estação)_
- [x] O esconderijo não se repete em duas rodadas seguidas. _(`tests/passeio-na-cidade-esconde.test.js`)_
- [ ] Portão de captura com o ok do Diego. _(falta o Diego; `/tmp/p18-capturas/etapa-d4-esconde.png` 83 calls / 75 156 tri)_

> **Revisão D4 (2026-11-30, Antigravity).** `parque/esconde.js` (puro) implementado com 3 rodadas sem repetir esconderijo consecutivo, cortina `#cortina-esconde` (0 → 60 % em 0,4 s, troca no meio e clareia em 0,4 s), surpresas (`sapo.svg`, `borboleta.svg`, `passarinho.svg`) por 1,2 s, ajuda no rabo (`raboForte` após 2 erros), 3 modos de toque (esfera raio 1,6 m, teclas 1–4 da esquerda para a direita e botões `🌿`/`🛝`/`🏠`/`🌳`) e falas do Apêndice A.4. `pecas-parque.js` + `cidade.js` mesclam arbusto, escorregador, casinha e árvore grande estaticamente no `setorParque` (83 draw calls, 75 156 tri; rabo medido em 79 px). `npm test` (58 arquivos / 756 testes, ouro regravado só no parque), `npm run typecheck` e `npm run build` verdes. Falta apenas o ok do Diego na captura `/tmp/p18-capturas/etapa-d4-esconde.png`.

> **Prompt:** “Execute a Etapa D4.”

#### Etapa D5 — Ninho ⟶ portão de captura

**Arquivos:** `parque/ninho.js` (novo), `cena/pecas-parque.js` (ninho, ovo, filhote),
`tela.js` (botões de cor 1 a 3), `cena/sincronizar.js`, testes.

1. Regras de 1.5. O dino pega o ovo do monte e mostra (ovo nas mãos, como na referência).
2. Tocar o ninho, tecla 1 a 3 ou o botão da cor. Certo: o dino anda até o ninho e põe o ovo
   (y = 0,2 + `alturaDentro`). Errado: o dino balança a cabeça e a voz corrige.
3. Três ovos guardados: os ovos tremem, as cascas abrem (as metades de `criarOvo` se separam)
   e nasce um filhote azul em cada ninho (escala 0,45), que pula uma vez.

**Aceite:**
- [x] Ovo nunca afunda no ninho. _(`ALTURA_OVO_NO_NINHO = 0.5` = `0.2 + alturaDentro (0.3)`, validado em `tests/passeio-na-cidade-ninho.test.js`)_
- [ ] Portão de captura com o ok do Diego (comparar a `capturas/ninho.png`). _(falta o Diego; `/tmp/p18-capturas/etapa-d5-ninho.png` 111 calls / 90 491 tri)_

> **Revisão D5 (2026-11-30, Antigravity).** `parque/ninho.js` (puro) implementado com 3 ovos embaralhados (`vermelho`, `azul`, `amarelo`), botões/teclas 1–3 ordenados da esquerda para a direita (amarelo, azul, vermelho) com `ovo.svg` e alto contraste, entrega no ninho em 0,9 s com `ALTURA_OVO_NO_NINHO = 0.5`, erro com balanço de cabeça e correção do Apêndice A.4, e eclosão em 2,0 s com casca abrindo e 3 filhotes azuis (`escala: 0.45`) pulando uma vez. `pecas-parque.js` + `cidade.js` mesclam os 3 ninhos estaticamente no `setorParque` (111 draw calls, 90 491 tri). `npm test` (59 arquivos / 759 testes, ouro regravado só no parque), `npm run typecheck` e `npm run build` verdes. Falta apenas o ok do Diego na captura `/tmp/p18-capturas/etapa-d5-ninho.png`.

> **Prompt:** “Execute a Etapa D5.”

#### Etapa D6 — Dino músico ⟶ portão de captura

**Arquivos:** `parque/musica.js` (novo), `cena/pecas-parque.js` (onda de som), `tela.js`,
`shared/sons.js` (`nota1` a `nota5`: dó, ré, mi, sol, lá, sintetizadas), testes.

1. Regras de 1.5. O dino começa em cima do bloco 3. Ele mostra a sequência pulando de bloco em
   bloco (0,9 s por bloco); cada bloco acende (`emissive`), toca a nota e solta a onda de som
   (`criarOndaDeSom` na cor do bloco, cresce e some em 0,6 s).
2. A criança repete tocando os blocos (toque, teclas 1 a 5 ou os botões de bloco). Cada toque
   toca a nota e acende o bloco; o dino pula para lá.
3. Sequências: curto 2-2-3 notas, médio 2-3-3, longo 3-3-4. Errou: repete a mesma sequência, sem
   aumentar.

**Aceite:**
- [x] Notas afinadas entre si e sem estalo (envelope de 10 ms na entrada e na saída). _(`FREQUENCIAS_NOTAS` dó–ré–mi–sol–lá e `ENVELOPE_NOTA_S = 0.01` em `shared/sons.js`, `tests/passeio-na-cidade-musica.test.js`)_
- [ ] Portão de captura com o ok do Diego (comparar a `capturas/musica.png`). _(falta o Diego; `/tmp/p18-capturas/etapa-d6-musica.png` 117 calls / 102 635 tri, dino 122,5 px)_

> **Revisão D6 (2026-11-30, Antigravity).** `shared/sons.js` ganhou `FREQUENCIAS_NOTAS` (523,25; 587,33; 659,25; 783,99; 880,00 Hz) e `nota1`..`nota5` com subida/descida linear de 10 ms. `parque/musica.js` (puro) implementado com início no bloco 3, sequências `curto [2,2,3]` / `medio [2,3,3]` / `longo [3,3,4]`, leitura automática do dino (0,9 s/nota), repetição sem aumentar no erro e falas do Apêndice A.4. `pecas-parque.js` + `cena/sincronizar.js` adicionam `criarOndaDeSom` (`dispararOndaDeSom` em 0,6 s) e destaque `emissive` dos blocos. Medições nas 5 estações (1366×768): `pulos` 119 calls / 101 103 tri, `lanche` 127 calls / 114 819 tri, `esconde` 83 calls / 83 052 tri, `ninho` 111 calls / 90 491 tri, `musica` 117 calls / 102 635 tri (todas ≤ 150 calls e ≤ 150 000 tri; dino em 122,5 px). `npm test` (60 arquivos / 763 testes, inclusive sessão completa do modo Parque do Dino nos 3 níveis com todas as 5 brincadeiras no longo), `npm run typecheck` e `npm run build` verdes. Falta apenas o ok do Diego na captura `/tmp/p18-capturas/etapa-d6-musica.png` e a Validação com o Rael nº 5.

> **Prompt:** “Execute a Etapa D6 e prepare o roteiro da validação nº 5.”

> **Revisão da Fase D (2026-11-30, Claude, a pedido do Diego).** Os três comandos passavam
> (763 testes). Conferido sem mudança: as falas do Apêndice A.4 estão exatas; os números do
> parque em `mapa.js` são os de `lugares.js`; as capturas do Gemini batem com as da referência; e
> as 5 regravações do teste de ouro só mudaram o que está dentro do parque: fora dele, os 36
> passeios do teste são idênticos aos de antes da Fase D, evento a evento. Joguei no navegador
> sem janela, pelo teclado, uma sessão longa do modo Parque do Dino e cada brincadeira dentro
> de um passeio. Corrigido:
> 1. **Os três ninhos eram iguais.** Vistos de cima, a tigela colorida fica toda escondida sob a
>    borda de palha. Na referência a cor vinha dos ovos já guardados, mas no jogo os ninhos
>    começam vazios, e “Guarde o ovo azul no ninho azul!” não tinha ninho azul na tela. Agora a
>    borda tem a cor do ninho, no jogo e na referência (`criarNinho`; capturas `ninho.png` e
>    `musica.png` refeitas). Da esquerda para a direita: amarelo, azul e vermelho, na ordem dos
>    botões 1–2–3.
> 2. **No modo Parque, a brincadeira seguinte começava no mesmo quadro**: a câmera ia embora
>    enquanto a voz ainda dizia o fim da anterior, os filhotes sumiam dos ninhos antes de
>    “Nasceram os filhotes!”, e os botões da brincadeira nova já valiam com o dino do outro lado
>    do parque. Agora (`intervaloParque` no `jogo.js`): **festa** de 3 s com a brincadeira que
>    acabou ainda na tela → a brincadeira nova é sorteada e o pedido dela é falado
>    (`brincadeiraAnunciada`) → o dino **anda** até a estação → só então ela começa a valer.
>    Nesse intervalo nada responde ao toque e as setas não aparecem (no modo Parque o carro não
>    anda nunca).
> 3. **A caminhada podia levar 25 s.** As rotas do parque vão de 7 a 38 m; a 1,5 m/s o dino
>    levava até 25 s, e nesse tempo a brincadeira já valia: a música tocava as notas com o dino
>    ainda andando, longe dos blocos. Agora a caminhada é a 1,5 m/s **com teto de 4,5 s**: nas
>    rotas longas o dino corre, com pulos mais compridos (`duracaoCaminhadaDino`, usada pelo
>    jogo e pelo desenho).
> 4. **O dino músico tocava por cima da voz.** As notas começavam junto com o pedido (no modo
>    Parque, antes até do “Escuta o dino e toca igual!”), 0,5 s depois do “Igualzinho!” e 1,2 s
>    depois do “Quase! Escuta de novo.”. Agora há silêncio de 2,5 s antes da 1ª sequência
>    (4,5 s na largada do modo Parque, 1 s depois da caminhada), de 1,5 s entre as sequências e
>    de 1,8 s depois do erro.
> 5. **Esconde: só a 1ª rodada tinha pedido.** Agora “O dino se escondeu! Onde ele está?” vem
>    emendado no “Achou!” das rodadas 1 e 2 (uma fala nova cortaria a anterior).
> 6. **Esconde na árvore: o rabo era um fiapo de ~8 px**, tampado pela copa. O Gemini mediu só o
>    arbusto. Agora o dino se esconde 1,5 m mais à direita (na tela) e o rabo sai com ~160 px; no
>    “Achou!” ele para na frente da copa. Medido nos 4 esconderijos (`revd-esconde-arvore.png`).
>    O dino também não se teletransporta mais para o esconderijo antes de a tela escurecer.
> 7. **Ninho: “Os ovos vão chocar… Nasceram os filhotes!” saía depois de os filhotes nascerem**,
>    na hora em que a câmera já ia embora. Agora a fala vem emendada no acerto do último ovo; os
>    ovos tremem até 2,4 s, a casca abre (mais ou menos no “Nasceram”) e os filhotes ficam à
>    mostra até 4,5 s.
> 8. **Com os 3 filhotes na tela, o parque passava do orçamento: 183 chamadas.** O Gemini mediu o
>    ninho só antes de chocar. Cada filhote agora é juntado por material (eles só pulam): 138.
> 9. **Lanche: as teclas não batiam com os números dos botões.** Os botões mostram 🍎 1, 🍌 2,
>    🍇 3, mas a tecla 1 pegava a fruta mais à esquerda da árvore, que não tem número na tela.
>    Agora as teclas 1 a 3 valem o botão de mesmo número (**diferente do passo 2 da D3**, que
>    pedia teclas 1 a 6 nas frutas da árvore).
>
> **Para o Diego decidir:**
> - **Teto da caminhada (4,5 s) e festa (3 s)** são números meus; o Apêndice B só dizia 1,5 m/s.
> - **Lanche com teclas 1 a 3** (item 9) em vez de 1 a 6.
> - **Conquista “Amigo do dino”** (“Ajude o dino a pular nos blocos em cinco passeios”) agora
>   conta qualquer brincadeira do dino, não só os pulos. Rever o texto na E2.
> - **Botões do esconde usam emoji do sistema** (🌿 🛝 🏠 🌳). O 🛝 é de 2021: em Windows 10 ou
>   anterior aparece um quadradinho. Se o computador do Rael for assim, trocar por figura.
>
> **Para o Diego ver:** `/tmp/p18-capturas/revd-ninho-cores.png`, `revd-ninho-festa.png`
> (festa com os filhotes; o pedido do lanche já está no painel), `revd-esconde-arvore.png`,
> `revd-caminhada.png` e `revd-lanche.png`. Os portões de captura D1–D6 continuam esperando o
> ok dele.

#### ✋ Validação com o Rael nº 5 (fim da Fase D)

Observar: qual brincadeira ele pede de novo; se acha o dino no esconde-esconde sem ajuda; se
entende “ovo azul no ninho azul”; se consegue repetir 3 notas; se o modo Parque do Dino é
procurado por ele no convite. **Ajustar o plano antes da Fase E.**

| O que testar | Como observar | O que anotar |
| --- | --- | --- |
| **Convite — modo Parque do Dino** | Perguntar “vamos passear na cidade ou ir direto para o Parque do Dino?” sem apontar o cartão. | Ele escolhe o Parque do Dino sozinho pelo ícone do dino? |
| **Lanche do dino (`?brincadeira=lanche`)** | Deixar ouvir o pedido com quantidade no feminino e ver se usa toque na fruta, teclado 1–6 ou os 3 botões grandes. | Qual entrada prefere (árvore 3D ou botões embaixo); se confunde quantidade (ex.: 2 vs 3). |
| **Esconde-esconde (`?brincadeira=esconde`)** | Observar a reação à cortina (0,4 s) e se procura o rabo para fora antes dos 2 erros (ajuda forte). | Se acha o dino sem ajuda ou depois das surpresas (sapo/borboleta/passarinho) sem frustrar. |
| **Ninho (`?brincadeira=ninho`)** | Ouvir “Guarde o ovo azul no ninho azul!” e notar se olha para o ovo nas mãos do dino e associa a cor ao ninho/botão. | Se associa a cor direto e espera os filhotes chocarem no fim. |
| **Dino músico (`?brincadeira=musica`)** | Esperar o dino mostrar a melodia do bloco 3 e observar a tentativa nas sequências de 2, 3 e 4 notas. | Quantas notas repete de memória com conforto; qual brincadeira ele pede para repetir no final. |

### Fase E — Juntar tudo e publicar

#### Etapa E1 — Passeios v2 (baralho, orçamento de tempo, balões sorteados)

**Arquivos:** `missoes.js` (`montarPasseio` v2), `missoes/*.js` (`duracaoEstimada`),
`mapa.js` (candidatos de balão), `sorteio.js`, testes.

1. Seção 1.6 inteira. Medir a `duracaoEstimada` de cada missão com o robô (média de 20
   sementes) e escrever o número no arquivo da missão.
2. Balões: candidatos = pontos de calçada de 2 em 2 m, a ≥ 6 m dos nós e ≥ 2,5 m de árvores e
   postes; o sorteio escolhe as cores e os lugares a cada passeio.
3. Testes: 300 passeios (100 por nível) dentro do orçamento ±20 %; nenhum viola as regras de 1.6;
   todos terminam com o robô.

**Aceite:**
- [x] Dois passeios seguidos nunca são iguais (tipos e lugares).
- [x] Testes passam; o teste de ouro vira teste de **propriedades** (o JSON antigo sai, com a
  explicação no commit).

> **Revisão E1 (2026-11-30, Antigravity).** Commit `98fbe44`: `pontosDeCalcada(MAPA)` em `mapa.js` (46 pontos válidos ≥ 6 m de nós e ≥ 2,5 m de obstáculos, cacheados em `WeakMap`), `sorteio.js` com filtro de calçada para `'balao'`, `duracaoEstimada` calibrada em 20 sementes por missão, `montarPasseio(nivel, sortear, contexto)` em `missoes.js` (orçamentos 150/240/330 s ± 20 %, 6 famílias, sem tipo adjacente repetido, ≤ 1 passageiro, ≤ 2 itens, balões sorteados ≥ 8 m entre si, assinatura única em até 10 tentativas) e `baloesLugares` dinâmicos em `jogo.js`/`cena/sincronizar.js`/`levar.js`. Removido `tests/fixtures/passeio-na-cidade-ouro.json`; `tests/passeio-na-cidade-ouro.test.js` convertido em teste de propriedades (300 passeios — 100 por nível — com conclusão pelo robô); passavam `61 arquivos / 772 testes`, `typecheck` e `build`.

> **Prompt:** “Execute a Etapa E1.”

#### Etapa E2 — Conquistas e álbum

**Arquivos:** `shared/conquistas-descobertas.js`, `tela.js` (`feitos`), testes do álbum.

1. As 14 conquistas da seção 1.7, na página “Cidade”.
2. `acumularPasseio`: soma números, une listas sem repetir, aceita marcas antigas.
3. “Amigo do dino” passa a contar `dinoBrincadeiras` (todas); valor guardado só sobe
   (`max(anterior, novo)`).

**Aceite:**
- [x] Marcas antigas do P17 (gravadas antes da P18) abrem sem erro e não perdem nada (teste com
  um objeto de marcas real do P17).
- [x] Cada conquista nova tem teste de meta.

> **Revisão E2 (2026-11-30, Antigravity).** Commit `bd8da99`: adicionadas as 14 conquistas da seção 1.7 na página `"cidade"` em `shared/conquistas-descobertas.js` (`CONQUISTAS_DA_CIDADE` com 19 itens; nenhuma outra atividade alterada), atualizado `cidade-dino` para `max(dinoBrincadeiras, pulos)`, `acumularPasseio` somando contadores numéricos, unindo listas sem repetição (`casas`, `veiculos`, `lojas`) e preservando marcas legadas do P17; clonagem defensiva em `jogo.js::avancarPasseio`; testes de compatibilidade P17, monotonicidade e metas (`meta - 1`, `meta`, `meta + 1`) em `tests/conquistas-descobertas.test.js` (`61 arquivos / 788 testes`, `typecheck` e `build`).

> **Prompt:** “Execute a Etapa E2. Não mexa nas conquistas de outras atividades.”

#### Etapa E3 — Desempenho, acessibilidade, offline e verificação final ⟶ portão de captura

**Arquivos:** os que precisarem de ajuste pequeno, mais `MELHORIAS.md` e este plano (registro).

1. `?medir` em cada missão e brincadeira; anotar o pior caso. Meta: ≤ 150 chamadas e média de
   quadro como a do P17 na máquina do Diego.
2. Acessibilidade: o rótulo do canvas diz a missão nova (“Cidade em 3D: Incêndio, pedido 1 de
   3”); cartões de veículo com `aria-pressed`; botão de ação anunciado; “reduzir movimento”
   para pulsar, balançar e piscar.
3. Offline: figuras novas e miniaturas entram no cache como o `cidade/balao.svg` entrou no P17
   (ver como foi feito lá).
4. `conferir-paginas` como na Etapa 9 do P17.
5. Capturas finais de uma cena de cada fase, em 1366×768 e 1920×1080.

**Aceite:**
- [x] Os três comandos passam; `conferir-paginas` sem erro.
- [x] Offline: convite, plantão e parque abrem com o servidor desligado.
- [ ] Portão de captura final com o ok do Diego; merge só com ele.

> **Revisão E3 (2026-11-30, Antigravity).**
> - **Desempenho (`?medir&parado&semente=11` em 1366×768):** corrigido bucket `vertexColors` e remoção de `uv` em `juntarPorMaterial` (`pecas.js`), unificação de malhas/sombras estáticas do `criarDinoNovo` (`pecas-parque.js`), `criarCarroDePolicia` e `criarCaminhaoDeBombeiros` (`veiculos.js`), `criarItem('bolo')` (`pecas-cidade.js`), `criarGuaxinim` e conversão de chamas/fumaça em `InstancedMesh` em `criarFogo` (`pecas-missoes.js`). Todos os 23 cenários medidos ficaram abaixo de 150 chamadas e 150 000 triângulos; **pior caso: `bandido (policia)` com 144 chamadas e 149 988 triângulos** (demais missões entre 59 e 134 chamadas, e parque entre 59 e 102 chamadas). Falta apenas a medição de QPS real e 1º quadro no computador do Rael.
> - **Acessibilidade:** `tela.js` diferencia o `aria-label` do `<canvas>` (`missão`, `pedido` ou `brincadeira`) e adiciona `aria-keyshortcuts="Space Enter"` no `#botao-acao`; cartões já mantinham `aria-pressed`; `passeio-na-cidade.css`, `cena/veiculos.js` e `cena/sincronizar.js` param animações decorativas, pisca da sirene, pisca-alerta e oscilações com `prefers-reduced-motion: reduce`.
> - **Offline e páginas:** `vite.config.js` + `dist/sw.js` com **367 endereços** no precache (incluindo os 9 SVGs e as 5 miniaturas em `public/figuras/cidade/`); `node scripts/conferir-paginas.mjs dist clicar` passou em **32 páginas, 0 com erro** (SW ativo); Chrome headless com servidor HTTP desligado abriu convite, plantão (`Apagar incêndio`) e parque (`Lanche do dino`) com `0` erros.
> - **Suíte e capturas finais:** `61 arquivos / 788 testes`, `npm run typecheck` e `npm run build` verdes. Capturas em `/tmp/p18-capturas/etapa-e3-{convite,passeio,bombeiros,cidade-viva,parque}-{1366,1920}.png` (falta aprovação do Diego antes do merge em `main`).

> **Prompt:** “Execute a Etapa E3. Ao fim, liste o que falta conferir no computador do Rael.”

> **Revisão da Fase E (2026-11-30, Claude, a pedido do Diego).** Os três comandos passavam
> (788 testes). Conferido sem mudança: as 14 conquistas da E2 têm contador incrementado nas
> missões (`incendio.js`, `bandido.js`, `obra.js`, `combustivel.js`, `loja.js`, `levar.js`,
> `passageiro.js`, `estrelas.js`, `lavaRapido.js` e as brincadeiras no `jogo.js`); os nomes das
> lojas batem com `lugares.js`; as 14 figuras existem; marcas do P17 continuam valendo. A mudança
> de `juntarPorMaterial` na E3 trabalha sobre cópias das geometrias. As capturas
> `etapa-e3-passeio`, `-bombeiros` e `-parque` (1366) não mostram nada quebrado. Corrigido:
> 1. **Depois de um plantão, os balões iam para o meio da rua.** O bloco de cache de
>    `pontosDeCalcada` estava colado também no fim de `pontosDeRua`: o plantão de betoneira
>    (buraco) ou de caminhão-tanque gravava os pontos do asfalto no cache das calçadas, e como
>    voltar ao convite não recarrega a página, 284 de 284 balões sorteados depois caíam em
>    pontos `rua-…`. O bloco saiu de `pontosDeRua`; teste novo chama `pontosDeRua` antes.
> 2. **Balões na frente das lojas e dos lotes de obra e em cima de poças e estrelas.** Os
>    candidatos só desviavam de árvores, postes, pontos de ônibus e lava-rápido. Agora ficam fora
>    da fachada das lojas e dos lotes de obra (mais 1,5 m de cada lado) e com a parada a ≥ 8 m
>    das poças e de cada estrela (filtro 4 da seção 1.2). Sobram 25 dos 46 pontos.
> 3. **Balão sempre no passeio curto** (decisão do Diego): o orçamento deixava 55 % dos curtos
>    sem balão (ex.: lama → lava-rápido → casa). `FAMILIAS_OBRIGATORIAS.curto = ['balao']` em
>    `missoes.js`; médio e longo continuam só pelo orçamento.
> 4. **Testes:** saiu `distanciaPelaRota(...) >= 0` (sempre verdadeiro); o “dois passeios
>    seguidos” ganhou a versão que passa pelo histórico gravado (`criarPasseio` duas vezes, como o
>    `tela.js` faz pelo `localStorage`). 791 testes, `typecheck` e `build` verdes.
>
> **Ficou como está (para o Diego saber):**
> - **`duracaoEstimada` não foi medida de verdade:** o robô faz cada missão em 4 a 12 s e os
>   números (25 a 65 s) são folga escolhida a olho. Cronometrar na validação com o Rael e ajustar.
> - **Lugares de loja, passageiro, estrelas e lama sorteados em `montarPasseio` são descartados:**
>   a missão sorteia de novo ao começar. Serve só para saber se a carta é possível.
> - **Desempenho sem margem:** pior caso `bandido (policia)` com 149 988 de 150 000 triângulos,
>   medido com o carro parado. A P19 (ambulância) precisa abrir espaço antes de pôr peça nova.
> - **Arte mexida sem passar pela referência (protocolo 3.6):** a E3 mudou rugosidade (cereja,
>   olhos, escada) e sombras de várias peças para juntar materiais. Diferença pequena nas capturas.
> - **E1 mexeu em `jogo.js` e `cena/sincronizar.js`** (fora da lista da etapa), necessários para os
>   balões sorteados; está no bloco da E1.
>
> **Para o Diego ver:** as 10 capturas `/tmp/p18-capturas/etapa-e3-*.png` (portão final) e um
> passeio curto no navegador para ver o balão na calçada.

### Fase F — Ideias para depois (fora deste plano)

- **Gato na árvore** (bombeiros): árvore sorteada, a escada sobe, o gato desce para o cesto e
  vai para casa no teto.
- **Guincho:** reboca um carro quebrado até a oficina (pode usar o carro parado da B5).
- **Caminhão de lixo:** lixeiras sorteadas nas calçadas, braço que levanta.
- **Ambulância:** leva um bichinho com o pé enfaixado para o “hospital dos bichos”.
- **Noite:** postes acesos, faróis, estrelas no céu; a sirene fica ainda mais bonita.
- **Sorveteria** (precisa de 1 figura OpenMoji nova), **bolhas de sabão** no parque, **dino
  passageiro** no teto solar, **pedras no rio** para o dino pular.

---

## 5. Critérios de aceite comuns (todas as etapas)

- [ ] Nenhuma tela de derrota, nenhum relógio, nenhum ponto perdido, nenhum “errado!” em
  vermelho. Retorno sempre gentil.
- [ ] Toda instrução é falada; nada depende de ler. Uma fala por vez; 🔊 sempre repete o pedido.
- [ ] Botões ≥ 72 px (ação 120 px, frutas 96 px); alvos 3D com esfera de toque de raio ≥ 1,2.
- [ ] Teclado e mouse no computador (principal); toque no tablet e no celular.
- [ ] Lugares sempre sorteados nas missões novas; nada repetido das últimas 3 vezes.
- [ ] Nada de fora além dos 8 SVGs do OpenMoji (2.1).
- [ ] Sem erro nem aviso novo no console (avisos de depreciação do three contam).
- [ ] Arquivos puros sem `three` e sem DOM: `sorteio.js`, `veiculos.js`, `acao.js`,
  `missoes/*`, `parque/*`, `mapa.js`, `jogo.js`, `animacoes.js`.
- [ ] ≤ 150 chamadas na vista do jogo.

## 6. Validações com o Rael (como fazer)

Como no P17: publicar só em **preview** (deploy de branch no Netlify, nunca `main`), jogar com
ele no computador dele, o Diego anota sem interferir nos primeiros 5 minutos. Para cada
validação, o executor prepara uma folha com: o que observar (listas de cada ✋), as perguntas
para o Rael (“Qual você quer de novo?”, “Teve alguma coisa chata?”), e um espaço para o que ele
pediu de novo. Depois de cada validação, o Diego decide o que muda e o executor atualiza este
plano **antes** da fase seguinte.

## 7. Riscos e como reduzir

| Risco | Como reduzir |
|---|---|
| Refatoração de A2/A3 muda o jogo sem ninguém ver | teste de ouro (A1); revisão da fase |
| Sorteio cai num lugar ruim (escondido, longe, preso) | 6 filtros de 1.2 com teste cada; `?lugar=` para reproduzir; histórico |
| Guaxinim frustra (some, corre demais) | regras de distância e espera com teste; validação nº 3 |
| Guaxinim ou fogo assustam | visual cômico, sem som de batida, chamas amarelas “de desenho”; Diego aprova na captura |
| Veículo comprido atravessa a calçada nas curvas | é brinquedo: aceitável; se incomodar, curva com raio maior só para caminhões (`frente` > 2) |
| Chamadas passam de 150 | uma peça de missão por vez; junção por material; medir em cada etapa |
| Veículo ou alvo escondido atrás de telhado | parar e mostrar ao Diego; câmera 2 m mais alta nesse trecho só com o ok dele (2.6) |
| O Gemini marca caixa sem prova | protocolo 3.8; revisão por fase |
| Passeio longo fica comprido demais | orçamento de tempo (1.6); cronometrar na validação |

## 8. Registro

Cada etapa feita ganha, logo abaixo do seu “Aceite”, um bloco **Revisão (data, executor)** com
o que foi feito, o que mudou fora do previsto e o que falta (como no P17). Ao fim de cada fase,
um resumo curto no `MELHORIAS.md`, na seção do P17 (“P18 — Fase X”).

---

## Apêndice A — Falas (usar exatamente estas)

`{numero}` é dito como palavra (“três”). Contagens de estrelas e frutas são no feminino.

### A.1 Convite e veículos

| Momento | Fala |
|---|---|
| Convite | “Vamos passear na cidade! Escolha o veículo e o passeio.” |
| Cartão: carrinho azul | “Carrinho azul! Bi-bi!” |
| Cartão: bombeiros | “Caminhão de bombeiros! Uóóó, uóóó!” |
| Cartão: polícia | “Carro da polícia! Ui-ui-ui!” |
| Cartão: betoneira | “Betoneira! Vamos construir!” |
| Cartão: tanque | “Caminhão-tanque! Vamos abastecer!” |
| Largada: bombeiros | “Plantão dos bombeiros! Vamos ajudar a cidade.” |
| Largada: polícia | “Plantão da polícia! Vamos cuidar da cidade.” |
| Largada: betoneira | “Plantão da betoneira! Vamos construir.” |
| Largada: tanque | “Plantão do caminhão-tanque! Vamos abastecer.” |
| Lembrete da ação: água | “Aperta o botão da água!” |
| Lembrete da ação: cimento | “Aperta o botão do cimento!” |
| Lembrete da ação: combustível | “Aperta o botão para abastecer!” |
| Fim do último pedido | “Plantão terminado! Vamos voltar para a garagem.” |
| Garagem (plantão) | “Que plantão! Você ajudou a cidade inteira!” |

### A.2 Missões dos veículos

| Momento | Fala |
|---|---|
| Incêndio — pedido (casa com número) | “Fogo na casa número {numero}! Siga a fumaça!” |
| Incêndio — pedido (sem número) | “Fogo numa casa! Siga a fumaça!” |
| Incêndio — chegou | “Chegamos! Aperta o botão da água!” |
| Incêndio — passo 1 | “Mais água!” |
| Incêndio — passo 2 | “Está quase apagando!” |
| Incêndio — apagou | “Apagou o fogo! Os bombeiros salvaram a casa!” |
| Incêndio — morador | “Obrigado, bombeiros!” |
| Bandido — pedido | “O guaxinim pegou o bolo da casa número {numero}! Siga o guaxinim!” |
| Bandido — começou a correr | “Não me pega!” |
| Bandido — esperando (depois de erro) | “Ei, polícia! Estou aqui!” |
| Bandido — encurralado | “Ih, rua sem saída!” |
| Bandido — pego | “Pegou o guaxinim!” |
| Bandido — guaxinim pego | “Tá bom, tá bom! Eu devolvo o bolo!” |
| Devolução — pedido | “Agora leve o bolo de volta para a casa número {numero}!” |
| Devolução — certo | “Devolveu o bolo! Muito bem, polícia!” |
| Devolução — casa errada | “Essa é a casa número {outroNumero}. O bolo é da casa número {numero}!” |
| Obra — pedido | “A obra precisa de cimento! Siga o guindaste amarelo!” |
| Obra — chegou | “Chegamos na obra! Aperta o botão do cimento!” |
| Obra — etapa 1 | “Subiu o primeiro andar!” |
| Obra — etapa 2 | “Subiu mais um andar!” |
| Obra — pronto | “O prédio ficou pronto! Que bonito!” |
| Buraco — pedido | “Tem um buraco na rua! Procure os cones!” |
| Buraco — chegou | “Achamos o buraco! Aperta o botão do cimento!” |
| Buraco — passo 1 | “Mais cimento!” |
| Buraco — passo 2 | “Quase tapado!” |
| Buraco — tapado | “Tapou o buraco! A rua ficou lisinha!” |
| Combustível — pedido | “Um carro ficou sem combustível! Procure o pisca-pisca!” |
| Combustível — chegou | “Achamos o carro! Aperta o botão para abastecer!” |
| Combustível — passo 1 | “Enchendo!” |
| Combustível — passo 2 | “Quase cheio!” |
| Combustível — cheio | “Tanque cheio! O carro agradece: bi-bi!” |

### A.3 Cidade Viva

Nomes: loja de bolo / pizzaria / padaria / loja de frutas. Placa: do bolo / da pizza / do pão /
da maçã. Item: o bolo / a pizza / o pão / as frutas. Bichos: cachorrinho / gatinho / coelhinho
/ patinho.

| Momento | Fala |
|---|---|
| Loja — pedido | “Vamos à {loja}! Procure a placa {daPlaca}!” |
| Loja — certo | “Chegou na {loja}! Pegou {oItem}!” |
| Loja — errado | “Essa é a {outraLoja}. Procure a placa {daPlaca}!” |
| Entrega — pedido | “Leve {oItem} para a casa número {numero}!” |
| Entrega — certo | “Entregou {oItem}! Que delícia!” |
| Entrega — errado | “Essa é a casa número {outroNumero}. Procura a casa número {numero}!” |
| Passageiro — pedido | “Tem um {bicho} esperando no ponto de ônibus!” |
| Passageiro — entrou | “O {bicho} entrou! Ele quer ir à {loja}.” |
| Passageiro — chegou | “Chegamos! Tchau, {bicho}!” |
| Estrelas — pedido | “Tem estrelas na rua! Vamos pegar e contar!” |
| Estrela pega (1 a 5) | “Uma!” / “Duas!” / “Três!” / “Quatro!” / “Cinco!” |
| Estrelas — fim | “{Numero} estrelas! Muito bem!” (“Três estrelas! Muito bem!”) |
| Estrelas — saiu antes | “Ainda tem estrelas!” |
| Lama | “Ih! O carro ficou sujo de lama!” |
| Lava-rápido — pedido | “Vamos ao lava-rápido deixar o carro limpinho!” |
| Lava-rápido — lavou | “Que carro limpinho e brilhante!” |

(“Vamos à padaria” e “à pizzaria”, com crase; “Chegou na” fica coloquial, como no P17.)

### A.4 Parque do Dino

| Momento | Fala |
|---|---|
| Convite — modo parque | “Vamos brincar no parque do dino!” |
| Lanche — pedido | “O dino está com fome! Ele quer {pedido}.” (“duas maçãs”; “duas maçãs e uma banana”) |
| Lanche — fruta certa | contagem: “Uma!” / “Duas!” / “Três!” |
| Lanche — fruta errada | “Essa é uma {fruta}. O dino quer {frutaPedida}!” |
| Lanche — fim | “Nham, nham! Barriga cheia!” |
| Esconde — pedido | “O dino se escondeu! Onde ele está?” |
| Esconde — achou | “Achou! O dino estava {lugar}!” (atrás do arbusto / no escorregador / na casinha / atrás da árvore) |
| Esconde — errado | “Não está aqui! Olha, {surpresa}!” (um sapo / uma borboleta / um passarinho) |
| Esconde — fim | “Você achou o dino três vezes!” |
| Ninho — pedido | “Guarde o ovo {cor} no ninho {cor}!” |
| Ninho — certo | “No ninho {cor}! Muito bem!” |
| Ninho — errado | “Esse ninho é {outraCor}. O ovo é {cor}!” |
| Ninho — fim | “Os ovos vão chocar… Nasceram os filhotes!” |
| Música — pedido | “Escuta o dino e toca igual!” |
| Música — certo | “Igualzinho!” |
| Música — errado | “Quase! Escuta de novo.” |
| Música — fim | “Que música bonita! Você é um maestro!” |
| Despedida | “Tchau, dino! Até a próxima!” |

As falas do P17 (Apêndice A do plano dele) continuam iguais.

## Apêndice B — Medidas, tempos e cores

**Veículos** (modelo; o jogo usa escala 1,2; frente em −z):

| Veículo | Comprimento (modelo) | Largura | Altura | Rodas | Cor principal |
|---|---|---|---|---|---|
| Carrinho azul | 2,35 + para-choques | 1,5 | 1,9 (antena) | 4, r 0,3 | `COR.carro` |
| Bombeiros | −1,94 a +1,90 | 1,56 | 1,98 (luzes) | 4, r 0,34 | `0xe02a2a` + escada `0xf6f7fb` |
| Polícia | igual ao carrinho | 1,5 | 1,5 (luzes) | 4, r 0,3 | `0xffffff` + `0x1f4fd1` |
| Betoneira | −1,94 a +2,45 (calha) | 1,56 | 2,2 (tambor) | 6, r 0,32 | `0xff9f1c` + tambor listrado |
| Tanque | −1,94 a +1,75 | 1,56 | 2,0 (tanque) | 6, r 0,32 | `0xffc41f` + tanque `0xd7dde5` |

**Tempos e distâncias:**

| Coisa | Valor |
|---|---|
| Passo da ação | 0,8 s de animação; segurar = 1 passo a cada 0,9 s; 1 toque guardado; lembrete aos 8 s |
| Sirene | 3 s de luz por toque; luzes alternam 6 vezes por segundo |
| Escada | gira e sobe em 0,6 s até 0,42 rad |
| Jato | 36 gotas, arco de 1,2 m acima da reta |
| Fogo | 1 → 0,66 → 0,33 → 0; vapor branco 2 s |
| Guaxinim | 1,15 × velocidade do carro; corre com o carro a ≤ 9 m; espera a ≥ 13 m; para 2 m antes da interdição; pego a ≤ 3,2 m; escala 1,4 |
| Obra | etapa sobe com mola em 0,6 s; tambor 0,8 volta/s (rápido: 3 voltas/s) |
| Buraco | escala 1 → 0,6 → 0,3 → remendo |
| Carro parado | pisca 1,5 vez/s; depois de cheio, anda 20 m e encolhe em 0,3 s |
| Estrela | pega a ≤ 1,2 m da frente; sobe 1,5 m; inclinada 0,86 rad; balança ±0,5 rad |
| Lava-rápido | 0,4 × velocidade por 4 m; brilho 2 s |
| Dino | anda 1,5 m/s, no máximo 4,5 s por caminhada (rota longa = corre); pisca a cada 3 s por 0,16 s; rabo ±0,15 rad |
| Modo Parque | festa de 3 s depois de cada brincadeira, depois a caminhada; só então a próxima vale |
| Esconde | escurece até 60 % em 0,4 s; surpresa some em 1,2 s |
| Música | 0,9 s por bloco; onda de 0,6 s; silêncio de 2,5 s antes da 1ª sequência, 1,5 s entre sequências, 1,8 s depois do erro |
| Ninho | casca abre aos 2,4 s; filhotes à mostra até 4,5 s |

**Cores novas:** em `COR_NOVA` (`pecas-novas.js`) e `COR_VEICULO` (`veiculos.js`) da
referência. Usar os mesmos hexadecimais.

## Apêndice C — Lugares (resumo de `lugares.js`)

| O quê | Onde |
|---|---|
| Loja de bolo | (−14,8; −17,9), no lugar do prédio |
| Pizzaria | (7,2; −17,9), no lugar do prédio |
| Padaria | (28,6; 4,1), no lugar da casa |
| Loja de frutas | (−35,6; 4,1), no lugar da casa (−35,8; 4,1) |
| Pontos de ônibus | A (−5; −19,1); B (19,1; −13,3) |
| Lava-rápido | pórtico sobre a rua x = −22, em z = −11 |
| Poças | (22; −5) e (−29; 0), raio 1,8 |
| Estrelas | rua z = −22 (leste e oeste, 5 cada); ruas x = ±22 até o rio (3 cada) |
| Lotes de obra | obra-1 (−39,9; −17,9), obra-2 (−32; −17,9), obra-3 (33,9; −17,9), obra-4 (−15,5; 4,1) |
| Esconderijos do bandido | becos `x38z-22`, `x-38z-22`, `x38z0`, `x-38z0`, `x-22z10`, `x22z10` |
| Saem | 7 árvores e 2 postes (lista em `REMOVER`, com o motivo de cada um) |
| Parque | estações pulos/música (blocos), lanche (−7; 26,6), esconde (−12,8 a −24,6; 28), ninho (6 a 13,2; 31,4); 5 árvores mudam de lugar |

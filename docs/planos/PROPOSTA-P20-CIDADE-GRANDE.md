# Proposta — P20: Cidade Grande (expansão do Passeio na Cidade)

> **O que é este documento:** a proposta da expansão, para o Diego decidir. Ela ainda **não** é o
> plano de execução. Depois das decisões da seção 7, eu escrevo o
> `PLANO-P20-CIDADE-GRANDE.md` (etapas com critérios de aceite e prompts para o executor) e a
> **referência renderizada** em `docs/planos/p20-referencia/` (bairros, câmera de trás, carro de
> passeio e helicóptero em primitivas, com capturas conferidas), como na P18, na P19 e na J16.
>
> Escrita em 2026-12-15, a partir da `main` em `b9fec54` (com a P17, a P18 e a P19). Os números
> da seção 1 foram medidos no código e no navegador nesse dia.

---

## Resumo para o Diego

**Os 6 pedidos e o que proponho para cada um:**

| # | Pedido | Proposta | Fase |
|---|---|---|---|
| 1 | Cidade bem maior | **9 áreas, cerca de 7 vezes a área de hoje.** A cidade de hoje fica inteira no meio, como o “Centro”, com tudo o que o Rael já conhece. Em volta: um bairro de casas, o porto com as fábricas, o centro alto com prédios grandes, a feira, o sítio, a praia do lago e o aeroportinho. Tem trânsito leve de carrinhos | C |
| 2 | Dirigir livre, sem trilhos | **Direção livre com ajudas que somem com o nível.** ↑ anda, ↓ freia e dá ré, ← → viram. No nível curto, o volante se endireita sozinho, a curva no cruzamento sai redondinha e o carro para no sinal vermelho. Bater não machuca: o carro faz “boing” e desliza pela parede | A |
| 3 | Câmera de trás | **Câmera que segue atrás do carro**, com mola suave e sem tremer. Ela chega mais perto quando um prédio fica no meio. A tecla **V** troca para a vista do alto, que segue o carro como a de hoje. Nas ações (maca, mangueira, cimento), a câmera vai para o lado por um instante, para mostrar a ação | A |
| 4 | Carro de passeio normal | **7.º veículo, “Carro da família”**, com jeito de carro de verdade (5 portas, retrovisor, pisca que acende na curva, porta-malas que abre). O Rael escolhe a cor. Tem as missões do dia a dia: posto, mercado, escola, sorveteria e estacionar na vaga | D |
| 5 | Helicóptero | **8.º veículo, “Helicóptero de resgate”**, com altura automática: ele decola sozinho, passa por cima dos prédios sem bater e pousa sozinho no **H** quando o Rael aperta Espaço. O hospital já tem um H no telhado. Missões: resgate no telhado, balde de água no incêndio, entregas, ajudar a polícia e passar pelas argolas no céu | E |
| 6 | Mais missões no passeio | **Cidade aberta:** os chamados aparecem espalhados pela cidade, com um balão alto que se vê de longe, e ele escolhe aonde ir. Além disso: surpresas no caminho (patinhos atravessando, bola na rua, balão que escapou), 30 figurinhas douradas escondidas, troca de veículo na “casa” de cada um e o **Grande chamado**, que junta bombeiros, helicóptero e ambulância | B, D, E, F |

**Por que nesta ordem:** o maior risco da expansão não é a cidade nem o helicóptero. É **o Rael
(5 anos) conseguir dirigir livre**. Por isso a Fase A faz só a direção livre e a câmera de trás,
na cidade de hoje e sem missões, e já vai para a validação **R-1** com ele. Se ele não conseguir,
ainda dá para mudar o rumo (seção 8) antes de gastar etapas na cidade grande.

**O que se aproveita:** quase tudo. As 19 missões, os 6 veículos, o sorteio de lugares, as ações
de 3 toques, as falas e a fila delas, o álbum de conquistas, o Parque do Dino (fica igual), os
setores de desenho e a troca automática de qualidade. O grafo de ruas deixa de mandar no carro do
Rael, mas continua servindo para a seta que mostra o caminho, para o trânsito e para o sorteio dos
lugares. O mapa “grande” de 8 × 6 quadras já existe no código (`DEFINICAO_GRANDE`, aberto com
`?mapa=grande` em DEV) e prova que o `criarMapa` aguenta uma cidade maior. A J16 já tem voo
arcade e câmera de seguir (`Games/ilhas-dos-dragoes/voo.js` e `cena/camera.js`), que servem de
modelo para o helicóptero.

**Tamanho:** é a maior expansão até agora. São umas **38 etapas** em 7 fases (seção 5). No ritmo
da P18 (uma etapa por sessão, com revisão), a Fase A leva perto de 1 semana até a validação R-1.
O todo leva umas 6 a 8 semanas. Cada fase vai para a `main` depois da validação dela (D13), então o
Rael ganha as novidades aos poucos.

**Primeiro passo sugerido:** decidir a seção 7. Se quiser ver antes, faço um **protótipo de uma
tarde**, só com dirigir livre e a câmera de trás na cidade de hoje, para o Rael experimentar
(seção 7, D0).

---

## 1. O que existe hoje (medido em 2026-12-15)

### 1.1 Como o jogo funciona

- **Movimento por trilhos:** o carro anda no grafo de ruas (`mapa.js`: nós e arestas). Uma seta
  escolhe a saída no cruzamento, e o carro segue sozinho até a próxima decisão
  (`proximoNoDeDecisao`), a 4 a 5 m/s (`VELOCIDADE_POR_NIVEL`). O estado do carro é
  `{ no, trecho: { de, para, distancia, comprimento }, direcao, velocidade }` (`jogo.js`).
- **Câmera fixa** olhando do norte para o sul, FOV 30 (`cena/camera.js`). Por isso a seta ↑ leva
  o carro para o **sul** (`DIRECOES_DA_TELA`) e o leste fica à esquerda da tela.
- **Chegada nos alvos:** cada alvo tem uma `parada` no eixo da rua e uma `aresta`. Quando o carro
  passa pela distância de parada daquele trecho, ele **para sozinho**
  (`localizarProximoAlvoNoTrecho`). Uma parada no alvo errado só acontece se ele estiver indo para
  o lado contrário do caminho mais curto. Cada tipo de missão define `alvoAtual`, `paraEm`,
  `ehCerto` e `aoParar`, e pode ter `distanciaDeParada` e `alinhamentoParada` (`missoes/*.js`).
- **19 tipos de missão** registrados: casa, balão, levar, loja, passageiro, lama, lava-rápido,
  estrelas, chave, portão, ponte, parque, garagem, incêndio, bandido, obra, buraco, combustível
  e socorro.
- **6 veículos:** carrinho azul, bombeiros, polícia, betoneira, caminhão-tanque e ambulância
  (`veiculos.js`). Os de trabalho fazem plantão com chamados sorteados.
- **Modos:** passeio curto, médio, longo e livre; plantão por veículo; Parque do Dino.
- **Testes:** 25 arquivos `tests/passeio-na-cidade*.test.js`, com um teste de ouro.
- **Código:** cerca de 23.500 linhas no jogo. Os maiores arquivos são `cena/sincronizar.js` (3.677),
  `tela.js` (2.393), `jogo.js` (1.780; o `avancarPasseio` sozinho tem perto de 900 linhas) e
  `mapa.js` (1.494).

### 1.2 Desenho e desempenho (medido no Chrome sem janela, vista `geral`, qualidade alta)

| Mapa | Quadras | Área | Chamadas de desenho | Triângulos |
|---|---|---|---|---|
| Cidade de hoje (`DEFINICAO_DA_CIDADE`) | 12 | 88 × 88 m | 192 | 172.925 |
| Mapa grande que já existe (`DEFINICAO_GRANDE`) | 48 | 176 × 154 m | 279 | 327.449 |

Capturas: `docs/planos/p20-cidade-grande-capturas/cidade-geral.png` e `grande-geral.png`.

- A vista `geral` mostra o mapa todo, então é o pior caso. O orçamento da P17/P18 é de **150
  chamadas** e **150 mil triângulos** na vista de jogo, e a P18 terminou com 149.988 triângulos no
  pior caso, **sem margem**.
- `cena/cidade.js` já junta a geometria parada **por quadra** (`juntarSetor`). Isso ajuda: o three
  descarta setores fora da tela.
- O mapa grande, como está, é **monótono**: todas as quadras usam o mesmo preenchimento padrão. A
  cidade grande precisa de bairros com cara própria (seção 2.1).
- O hospital já tem um **heliponto “H” no telhado** (aparece na captura da cidade de hoje).

### 1.3 Regras que continuam valendo (P17 a P19)

- **Sem game over**, sem cronômetro e sem perder pontos. As conquistas premiam feitos e
  quantidades, nunca velocidade nem erro.
- **Toda instrução é falada**, porque o Rael não lê. O texto da tela fica em caixa alta.
- **As falas vão pela fila**, sem atropelar. Esse defeito se repetiu na P18 e na P19.
- O Rael joga **no computador** (16:9, teclado e mouse). Os botões na tela também funcionam com o
  mouse.
- Decisões do Diego que seguem valendo: o “S” pequeno da curva à direita fica; nada de silhueta do
  carro atrás do telhado (D10 da P18); o balão sempre aparece no passeio curto.

---

## 2. A expansão, pedido por pedido

### 2.1 Cidade bem maior

**A ideia:** a cidade de hoje vira o **Centro**, intacto, no meio de um mapa de 3 × 3 áreas. O
Rael começa num lugar que conhece e descobre o resto aos poucos.

```
                     NORTE (z negativo)
   x: -132          -44            44           132
   ┌──────────────┬──────────────┬──────────────┐  z -132
   │ 5. FEIRA     │ 4. CENTRO    │ 6. SÍTIO DO  │
   │ feira, estádio│ ALTO        │ VOVÔ         │
   │ sorveteria   │ prédios altos│ estrada de   │
   │ (drive-thru) │ H no topo,   │ terra, celeiro│
   │              │ quartel,     │ vacas, lago  │
   │              │ delegacia,   │ pequeno      │
   │              │ praça        │              │
   ├──────────────┼──────────────┼──────────────┤  z -44
   │ 2. VILA DAS  │ 1. CENTRO    │ 3. PORTO E   │
   │ FLORES       │ (o de hoje,  │ FÁBRICAS     │
   │ casas 6–10,  │ intacto):    │ depósito de  │
   │ escola,      │ casas 1–5,   │ combustível, │
   │ posto,       │ lojas,       │ usina de     │
   │ mercado      │ hospital     │ concreto     │
   ├══════════════╪══ RIO ═══════╪══════════════┤  z 12–17
   │ ponte fixa   │ ponte levadiça│ ponte fixa  │
   ├──────────────┼──────────────┼──────────────┤  z 17
   │ 7. AEROPOR-  │ 8. PARQUE DO │ 9. PRAIA DO  │
   │ TINHO e      │ DINO e       │ LAGO, farol, │
   │ HELIPORTO    │ garagem      │ píer, quiosque│
   └──────────────┴──────────────┴──────────────┘  z ~70
                     SUL (z positivo)
```

*(Norte em cima, como num mapa. Na câmera de hoje o sul fica em cima da tela.)*

- **Tamanho:** perto de 264 × 200 m, umas **7 vezes** a área de hoje. A 7 m/s, o carro cruza a
  cidade de ponta a ponta em cerca de 40 s. O helicóptero faz isso em uns 20 s.
- **Cada área tem cara própria:** cores de parede e telhado, tipo de construção e um marco que se vê
  de longe (a torre do relógio no Centro Alto, a caixa-d’água do Sítio, o farol da Praia, a roda da
  usina). Os marcos ajudam a criança a se achar.
- **Números:** as casas numeradas vão de 1–5 para **1–10**, com 6–10 na Vila das Flores. É um
  ganho de aprendizado para ele.
- **Casas dos veículos:** quartel dos bombeiros e delegacia (Centro Alto), hospital (Centro), usina
  de concreto e depósito de combustível (Porto), heliporto (Aeroportinho) e garagem (Parque). Elas
  servem para trocar de veículo na Fase F.
- **Trânsito leve:** de 6 a 10 carrinhos e um ônibus andando pelo grafo, como trilhos. Eles param
  quando o carro do Rael está na frente e **nunca batem nele**. Sem trânsito, uma cidade grande
  parece vazia.
- **O que fica igual no Centro:** casas 1–5, lojas, hospital, lava-rápido, semáforo, poças, ponte
  levadiça com alavanca, portão e chave, balões. As posições de hoje não mudam, para os testes de
  lugar e as missões continuarem valendo.
- **Desenho:** os setores por quadra continuam. Entram também:
  - névoa mais perto na câmera de trás (vê-se até uns 110 m);
  - versão simples da quadra (caixas sem janela, uma chamada) para o que fica longe, que é o que o
    helicóptero vê;
  - sombras só perto do veículo.

  O alvo continua sendo **150 chamadas e 150 mil triângulos** na vista de jogo, medidos no
  computador do Rael.

### 2.2 Dirigir livre

**Controles** (teclado e botões da tela, que já existem como W/A/S/D):

| Tecla | O que faz |
|---|---|
| ↑ ou W | acelera (segurar) |
| ↓ ou S | freia; parado, dá ré devagar |
| ← → ou A D | vira (só vira andando, como carro de verdade) |
| Espaço | ação (como hoje: água, maca, cimento) |
| B | buzina (como hoje) |
| V | troca a câmera (de trás ↔ do alto) |

**A física é arcade e simples:** um modelo de bicicleta (distância entre eixos e ângulo do volante).
A velocidade máxima é de 7 m/s no curto, 8 no médio e 9 no longo, e a ré vai a 2,5 m/s. Ele chega ao
máximo em cerca de 1,5 s e freia forte. Os números finais saem da validação R-1.

**As ajudas** (o nível decide quais ficam ligadas; D3):

1. **Volante que endireita.** Quando ele solta ← →, o carro se alinha com a rua mais próxima, se já
   estiver a menos de 25° dela, e puxa de leve para a faixa da direita.
2. **Curva redondinha.** Se ele segura ← ou → chegando num cruzamento, o carro faz a curva de 90°
   inteira no arco certo e solta o volante no fim. É o jeito de hoje, mas sem trilho entre os
   cruzamentos.
3. **Para no vermelho.** O carro para sozinho na linha de pare se o sinal estiver vermelho e ele
   estiver na faixa daquele sinal. A contagem “um, dois, três” de hoje continua.
4. **Paredes macias** (sempre ligada). Prédios, casas, árvores, postes, cercas, a mureta do rio e
   a borda da cidade são sólidos. Bater não machuca: o carro para, faz “boing” e desliza ao longo
   da parede. Na terceira batida seguida, a voz diz: “Opa! Vamos pela rua.”
5. **Freio de segurança** (sempre ligado). O carro nunca bate num bichinho nem num carro do
   trânsito: ele freia sozinho a 1,5 m.
6. **Desatolar** (sempre ligado). Se o carro ficar 3 s preso, aparece o botão “VOLTAR PARA A RUA”,
   que leva o carro ao ponto de rua mais perto, virado para o lado da rua.
7. **Acelerador automático** (D3b). Um toque em ↑ faz o carro andar e seguir andando, e um toque em
   ↓ faz parar. **Conferido no código:** nos jogos de corrida que ele já joga (Corrida do Rael,
   Grande Prêmio e Corrida 3D), só se usa ← →, e o carro acelera sozinho. Ou seja, ele nunca
   precisou segurar duas teclas ao mesmo tempo. Por isso o acelerador automático começa **ligado
   no curto**. A R-1 testa os dois jeitos.

**Calçada e grama:** o carro pode subir (D4). Na grama ele anda a 60% da velocidade, e a calçada dá
um “tum” no meio-fio. Os bichinhos da calçada (passageiro, paciente) dão um pulinho para o lado.

**Chegar no alvo, com anel e encaixe** (o que substitui a parada no trilho):
- Na frente de cada alvo da missão aparece um **anel no chão**, no mesmo lugar da `parada` de hoje.
  O anel do alvo certo brilha mais e tem a figura da missão.
- **Anel certo:** quando o carro entra no anel, o jogo assume o volante por cerca de 1 s e faz o
  **encaixe**. O carro desliza até a pose exata de parada (faixa, sentido e distância de parada de
  hoje: `distanciaDeParadaDoAlvo`, `alinhamentoParada`). Dali para a frente tudo é como hoje:
  `aoParar`, ação de 3 toques, falas. Assim **as animações das missões não mudam** (maca pela porta
  lateral, mangueira, bico 1 m antes do paciente).
- **Anel errado** (outra casa, outro balão): só conta se ele **parar** dentro dele. Passar por cima
  andando não conta. Assim um erro é sempre uma escolha dele, como a regra de hoje
  (“parada errada é sempre um erro de verdade”).
- O sentido do encaixe é o da faixa mais perto do rumo do carro. Para os alvos que hoje dependem
  do sentido (traseira da ambulância, por exemplo), o encaixe usa o sentido em que ele chegou.

**Achar o caminho numa cidade grande:**
- **Seta-guia** 3D em cima do veículo, apontando para o próximo trecho do caminho mais curto pelo
  grafo (não em linha reta através dos prédios). O caminho vem de `caminhoMaisCurto`, a partir do
  nó mais perto do carro.
- **Trilha de luzinhas** no chão, nos próximos 30 m do caminho. Ela aparece com a ajuda: depois de
  2 tentativas ou 24 s parado (`ajudaVisivel` e `TEMPO_INATIVIDADE_AJUDA`, que já existem).
- **Minimapa** redondo no canto, com o veículo no meio, o alvo piscando e os balões dos chamados
  (D9).
- **Pista na borda da tela** quando o alvo está fora da vista. Ela já existe no incêndio
  (`atualizarPistaDoFogo`) e vale para todas as missões.
- **Voz:** “Segue a seta!” em vez de “vira à esquerda”, porque esquerda e direita ainda são
  difíceis aos 5 anos.

### 2.3 Câmera de trás

- **Posição:** 7,5 m atrás e 3,2 m acima do carro, mirando 4 m à frente e 1 m acima. FOV 55 (hoje é
  30, porque a câmera está longe). Para os caminhões, a distância e a altura crescem com o tamanho
  do veículo.
- **Movimento:** mola suave na posição e no ângulo, que atrasa uns 0,3 s na curva. Sem tremor, sem
  balanço e sem inclinar o horizonte, para não enjoar. Em ré, a câmera **não** gira para a frente
  do carro.
- **Prédio no meio:** se uma construção fica entre a câmera e o carro, a câmera chega mais perto e
  sobe. A conta usa os retângulos das construções (`retanguloDaConstrucao` já existe), é pura e
  tem teste, sem raio do three.
- **Tecla V:** troca para a vista do alto, que segue o carro como hoje (alta, olhando sempre para o
  mesmo lado do mundo). Nessa vista, as setas continuam relativas ao carro.
- **Câmera da ação:** nas ações de 3 toques (maca, mangueira, cimento, combustível, prender o
  guaxinim, sacolas no porta-malas), a câmera vai para o lado do veículo onde a ação acontece,
  segura ali e volta depois. Cada tipo de missão ganha um `enquadramentoDaAcao`. Isso é preciso
  porque a câmera de trás esconderia a maca e o paciente, problema que já apareceu na P19 com a
  câmera de hoje.
- **Parque do Dino:** fica com as câmeras das estações, como hoje.

### 2.4 Carro de passeio normal: “Carro da família”

- **Visual:** proporção de carro de verdade, sem a cara de brinquedo do carrinho azul. É um hatch
  de 5 portas, com retrovisores, faróis, rodas com calota, **pisca** que acende sozinho na curva e
  porta-malas que abre. Fica em primitivas, no mesmo estilo da cidade, e a referência renderizada
  vem antes (lição do Mercadinho).
- **Cor à escolha:** vermelho, prata, preto, branco ou azul-marinho, num seletor no convite que
  aparece depois do cartão do carro. A cor fica salva.
- **Missões do dia a dia** (família nova `familia`; plantão “Dia da família”):

| Missão | Como é | O que reaproveita |
|---|---|---|
| Posto de gasolina | para na bomba; 3 toques: tampa, bico, “glub glub” até o ponteiro encher | ação de 3 passos (`acao.js`), bomba da missão `combustivel` |
| Supermercado | estaciona na **vaga número N**, o porta-malas abre, entram N sacolas (contar) | lojas, `loja.js` |
| Escola | busca 1 a 3 amiguinhos nas casas e leva à escola | `passageiro.js` |
| Sorveteria (drive-thru) | para no guichê e escolhe o sorvete pela cor que a voz pede | falas de cor dos balões |
| Estacionar | vaga com figura (círculo, triângulo, estrela) no estacionamento do mercado ou do estádio | anel e encaixe |
| Buscar a vovó | no aeroportinho; levar até a casa número N | `levar.js` |
| Lava-rápido | já existe | `lavaRapido.js` |

- **O carrinho azul continua** com o passeio de hoje (casas, balões, estrelas, chave, ponte).

### 2.5 Helicóptero de resgate

- **Visual:** helicóptero de resgate vermelho e branco, com hélice que gira, esqui, guincho com
  cesta e **sombra no chão**, que é o que ajuda a criança a saber a altura.
- **Controles para 5 anos:**
  - ↑ voa para a frente, ↓ freia e anda para trás devagar, ← → giram.
  - **Altura automática:** um toque em ↑ no chão decola. Ele voa a uns 18 m do chão e **sobe
    sozinho** para passar por cima dos prédios altos, sem bater nunca.
  - **Pousar:** perto de um **H**, o H brilha e a voz diz “Aperta Espaço para pousar!”. O
    helicóptero desce sozinho.
  - No nível longo, Q e E mudam a altura em 3 andares (baixo, médio e alto) (D7).
- **Helipontos:** heliporto (Aeroportinho), telhado do hospital (já tem o H), topo do maior prédio
  do Centro Alto, quartel dos bombeiros e o gramado do Parque do Dino (D8).
- **Câmera:** de trás e mais alta (14 m atrás, 6 m acima, olhando um pouco para baixo). A névoa
  fica mais longe (cerca de 180 m), e por isso as quadras longe usam a versão simples.
- **Física:** módulo puro novo, com o voo da J16 como modelo (passos de 0,05 s, entrada e contexto),
  mas mais simples: sem nado, sem idade e sem pouso por Shift. A altura do chão vem das construções
  (altura do prédio embaixo do helicóptero).
- **Missões** (plantão do helicóptero):

| Missão | Como é |
|---|---|
| Resgate no telhado | um gatinho no telhado de um prédio; parar em cima, 3 toques (cesta desce, gatinho sobe, cesta sobe) e levar ao H do hospital |
| Balde no incêndio | incêndio num prédio alto ou no Sítio; passar baixinho sobre o lago (ou a praia) e pegar água, depois soltar no fogo com Espaço. Reaproveita o fogo da missão `incendio` |
| Entrega pendurada | caixa no gancho, do Porto até o Sítio ou o Centro Alto |
| Ajudar a polícia | o guaxinim se esconde; o holofote do helicóptero acha ele e o carro da polícia chega. Reaproveita `bandido.js` |
| Argolas no céu | circuito de 5 a 8 argolas coloridas sobre os bairros, contando em voz alta, sem tempo |
| Foto da cidade | voar até um marco (farol, torre do relógio, estátua do dino) e “tirar foto”; a foto vai para o álbum |

### 2.6 Mais missões enquanto passeia

1. **Cidade aberta** (substitui o “Passeio livre”; D9). Sem lista fixa: de 4 a 6 **chamados**
   ficam espalhados pela cidade, cada um com um **balão alto com a figura**, que se vê de longe e no
   minimapa. Ele dirige até qualquer um, e a missão começa. Quando termina, nasce outro chamado
   longe dali. Só aparecem chamados do veículo que ele está usando. Os passeios com lista (curto,
   médio e longo) e os plantões continuam como hoje.
2. **Troca de veículo na “casa” de cada um** (D10). Entrando no portão do quartel, ele vira
   bombeiro; na delegacia, polícia; no hospital, ambulância; na usina, betoneira; no depósito,
   caminhão-tanque; no heliporto, helicóptero; na garagem, os carros. A troca tem uma animação curta
   (porta abre, o veículo novo sai) e a voz anuncia.
3. **Surpresas no caminho** (D11), curtas e opcionais. Aparecem no máximo uma a cada 2 min. Se ele
   ignorar, elas somem sem bronca.
   - **Patinhos atravessando:** a voz diz “Para! Os patinhos vão passar!”. Se ele parar, conta os
     patinhos junto: “Um, dois, três!”.
   - **Bola na rua:** buzinar e esperar a criança pegar.
   - **Balão que escapou:** seguir e pegar (com o helicóptero, lá no alto).
   - **Cachorrinho perdido:** a coleira mostra o número da casa; levar ele até lá.
   - **Caminhão de sorvete:** seguir até ele parar e ganhar um sorvete no álbum.
   - **Pneu murcho de um amigo:** parar do lado e encher, numa ação de 3 toques.
4. **30 figurinhas douradas escondidas**, 3 por área: em becos, atrás do celeiro, no píer. Algumas
   ficam em telhados, e só o helicóptero chega lá. Uma página nova do álbum mostra “Achei 12 de
   30”. É exploração sem leitura e sem pressa.
5. **Grande chamado** (Fase F): um incêndio grande no prédio do Centro Alto. Os bombeiros apagam de
   baixo, o helicóptero resgata o gatinho do telhado e a ambulância leva ao hospital. Ele troca de
   veículo nas casas de cada um, e a voz guia cada passo.
6. **Missões novas por área:** carregar a betoneira na usina antes da obra, o caminhão-tanque
   abastecer o navio no píer, levar o time ao estádio, levar ovos do Sítio até a feira (devagar nas
   lombadas; ovo nenhum quebra, a voz só diz “Devagarinho!”).
7. **Conquistas:** página nova “Cidade Grande” no álbum, com os mesmos princípios (feitos e somas,
   nunca tempo). Exemplos: “Visitou as 9 áreas”, “Pousou em 5 helipontos”, “10 figurinhas
   douradas”, “Dirigiu todos os 8 veículos”, “Esperou os patinhos 3 vezes”.

---

## 3. O que muda nas missões que já existem

| Missão | Na direção livre |
|---|---|
| casa, balão, loja, passageiro, levar, garagem, chave, lava-rápido | anel e encaixe; o resto igual |
| lama, estrelas | sem anel: pegar passando por cima (estrela) ou passar pela poça, por proximidade em vez de trecho |
| ponte, portão | a ponte levantada e o portão trancado viram paredes macias; a alavanca e a chave continuam |
| semáforo | ajuda 3 do nível; no longo, a voz elogia quando ele mesmo para |
| incêndio, obra, buraco, combustível | anel e encaixe na pose de hoje; câmera da ação de lado |
| socorro | anel e encaixe com o sentido de chegada, bico 1 m antes do paciente, maca pela porta lateral; câmera da ação |
| bandido | o guaxinim continua fugindo pelo grafo; prende quando o carro da polícia chega a menos de 4 m dele, e o encaixe para do lado |
| parque (Parque do Dino) | entra pelo portão com anel; dentro do parque, tudo igual |

**Como fazer sem reescrever as missões:** a regra “o que acontece quando o carro para no alvo” sai
de dentro do `avancarPasseio` para uma função só (`aoChegarNoAlvo`), usada pelos dois movimentos,
trilho e livre. Essa refatoração vem **antes** de qualquer mudança de comportamento, protegida por
um teste de ouro gravado no código de antes. Pela lição da P18, ele usa sementes espalhadas e
rodadas com erro.

---

## 4. Arquitetura (esboço; o plano de execução detalha)

**Módulos puros novos** (sem three e sem DOM, com testes):

| Arquivo | O que faz |
|---|---|
| `direcao.js` | estado `{ x, z, rumo, velocidade, volante }`, `passoDaDirecao(estado, entrada, dt, contexto)` com subpassos de 0,05 s, ajudas por nível e acelerador automático |
| `colisao.js` | formas sólidas tiradas do mapa (retângulos das construções, círculos de árvores e postes, segmentos de cerca, mureta e borda) numa grade por célula (como o `obstaculosPerto` da J16); empurra e desliza |
| `chegada.js` | anéis a partir dos alvos de hoje, detecção (dentro do anel e velocidade) e encaixe até a pose canônica, que converte a parada da aresta em `{ x, z, rumo }` |
| `navegacao.js` | nó mais perto, caminho pelo grafo, pontos da seta-guia e da trilha |
| `helicoptero.js` | voo arcade com altura automática, pouso e decolagem, cesta e balde |
| `transito.js` | carrinhos do trânsito andando no grafo, com freio diante do veículo do Rael |
| `cidade-aberta.js` | chamados espalhados, renascimento longe, surpresas e figurinhas douradas |
| `bairros.js` | dados congelados das 9 áreas (como `LOTES_DA_CIDADE`), com o Centro igual ao de hoje |

**Na cena:** `cena/camera.js` ganha a câmera de trás e a câmera da ação; quadras longe na versão
simples; peças novas (carro da família, helicóptero, helipontos, marcos, anéis, seta-guia).

**Estado:** `estado.carro` ganha `{ x, z, rumo, volante, encaixe }` ao lado do `no/trecho` de hoje.
O `estado.direcao` vale `'livre'` ou `'trilho'`.

**Modo trilho:** fica nas configurações do pai enquanto a direção livre não for validada (D1).
Depois da R-2, o Diego decide se ele fica ou sai.

**Peso:** o helicóptero e as áreas novas podem ir num pedaço de JS carregado à parte, como a
expansão da J16 (2A).

**Testes:** de unidade nos módulos puros, mais pilotos no Chrome sem janela que **seguram teclas de
verdade e não teleportam**, pela lição da J16 1D–1G. Também um teste que troca de veículo e de
cidade sem recarregar a página, porque o cache envenenado da P18 veio daí.

---

## 5. Fases e etapas (esboço)

| Fase | O que entra | Etapas (aprox.) | Validação |
|---|---|---|---|
| 0 | branch, linha de base (medidas, capturas, teste de ouro), refatoração `aoChegarNoAlvo` sem mudar nada | 2 | — |
| **A** | direção livre, colisão macia, câmera de trás e tecla V, na **cidade de hoje**, no Passeio livre, só com o carrinho | 5 | **R-1** |
| B | missões de hoje na direção livre: anel, encaixe, seta-guia, trilha, pista na borda, câmera da ação; os 6 veículos | 6 | R-2 |
| C | cidade grande: bairros, casas 6–10, marcos, pontes, trânsito, versão simples das quadras, desempenho | 7 | R-3 |
| D | carro da família, cor, missões do dia a dia | 5 | — |
| E | helicóptero, helipontos, missões do helicóptero | 6 | R-4 |
| F | cidade aberta, troca de veículo, surpresas, figurinhas douradas, Grande chamado, conquistas | 6 | R-5 |
| G | desempenho no computador do Rael, acessibilidade, offline, verificação final | 1 | — |

Toda etapa visual tem **portão de captura** com o Diego, e a referência renderizada vem antes, feita
por mim.

### 5.1 Lista provisória das etapas

Ela vale com as recomendações da seção 7. Se alguma decisão mudar, a lista muda junto: a D12 troca
a ordem de D e E, e a D9, a D10 e a D11 mexem na Fase F.

**Fase 0 — Preparação**
- **0A** Branch `p20-cidade-grande`, linha de base (medidas na máquina do Rael, capturas) e teste
  de ouro gravado no código de antes, com sementes espalhadas e rodadas com erro.
- **0B** Refatoração: tirar de dentro do `avancarPasseio` o que acontece na chegada ao alvo e pôr
  numa função só, `aoChegarNoAlvo`, sem mudar comportamento. O teste de ouro tem de passar igual.

> **Revisão da 0A e da 0B (2026-12-15).** Feitas pelo Gemini (`e94ae88`, `f039668`) antes do
> plano de execução; nenhuma das duas depende das decisões da seção 7. Aprovadas.
> - O ouro (34 rodadas, as 19 missões, rodadas com erro) foi gravado no código de antes e pega
>   defeito plantado (ajuda na 3.ª tentativa em vez da 2.ª: falha na rodada 13).
> - Diferencial código de antes × depois, passo a passo, estado inteiro e eventos: 400 rodadas
>   (4 níveis com o livre, 6 veículos, parque, setas a esmo, segurar, toques e cuidados errados,
>   sirene, `dt` irregular), 3,2 mi de passos, zero diferença.
> - Correção da revisão: o “missão cumprida” estava em duas cópias (`aoChegarNoAlvo` e o
>   `cumprirMissao` do `avancarPasseio`). Agora é uma regra só, `cumprirMissaoNoEstado`, e o
>   `avancarPasseio` fotografa e absorve o estado (`fotografarEstado`/`absorverEstado`). Mesmo
>   diferencial depois da correção, com as 19 missões cumpridas: zero diferença.
> - Contrato para a B1: `aoChegarNoAlvo` só aplica as regras da missão; o carro (parada, encaixe,
>   posição e velocidade) fica com quem chama.
> - Fica para depois: as medidas na máquina do Rael (seção 9, item 4) ainda não foram feitas.

**Fase A — Dirigir livre (cidade de hoje, só o carrinho, Passeio livre)**
- **A1** `direcao.js`: física pura (aceleração, freio, ré, volante) e acelerador automático, com
  testes.
- **A2** `colisao.js`: formas sólidas tiradas do mapa, grade, paredes macias com deslize, “boing”
  e botão “VOLTAR PARA A RUA”.
- **A3** Ligar a direção no jogo: `estado.direcao = 'livre'`, teclas e botões da tela, e o modo
  trilho nas configurações.
- **A4** Câmera de trás com mola, prédio no meio e tecla V para a vista do alto ⟶ portão de
  captura.
- **A5** Ajudas por nível (volante que endireita, curva redondinha, para no vermelho, freio de
  segurança) e verificação da fase.

> **Revisão da Fase A (2026-12-15).** Feita pelo Gemini (A1–A5, sem commit), antes do plano de
> execução e com a seção 7 em aberto: seguiu as recomendações (D3, D3b, D4, D5). Entra só no
> Passeio livre com o carrinho, por um botão novo “Passear livre” no convite; o adulto escolhe
> livre ou trilho e o acelerador nas configurações. Módulos puros `direcao.js` e `colisao.js`,
> câmera de trás em `cena/camera.js`, tecla V e botão 🎥.
> - Conferido: suíte inteira, typecheck e build; piloto no Chrome segurando teclas de verdade
>   (largada, curva redondinha, batida, preso, V, troca livre → trilho sem recarregar); formas de
>   colisão desenhadas sobre a cidade vista de cima (batem com prédios, lojas giradas, rio, ponte e
>   barreiras); estresse no modelo com 300 passeios e 360 mil passos de teclas a esmo (3 níveis de
>   ajuda × 3 aceleradores, `dt` irregular): nenhum carro dentro de parede (máximo 3 mm), no rio,
>   fora do mapa ou com NaN.
> - Corrigido na revisão (cada um com teste que falha no código de antes):
>   - A câmera de trás atravessava o **semáforo** na curva (a caixa das luzes enchia um terço da
>     tela) e podia parar dentro da copa de árvore grande ou de poste. Agora ela desvia deles como
>     desvia dos prédios (`obstaculosVerticaisParaCamera`); passando reto pela faixa, não se mexe.
>   - **“Voltar para a rua”** devolvia o carro virado para a barreira da rua interditada, e o
>     primeiro ↑ prendia de novo. Agora ele volta na outra mão, virado para o lado aberto.
>   - O botão “Voltar para a rua” aparecia **sem fala**. Agora a voz diz “Ficou preso? Aperta o
>     botão azul para voltar para a rua!” e o botão atende **Enter**, como o “Baixar a ponte”.
>   - Com a ponte erguida, **“Baixar a ponte”** só aparecia na cabeceira norte (a conta usava a
>     distância até a alavanca): do lado do parque o carro ficava sem o botão. Agora aparece nas
>     duas cabeceiras, como no trilho.
> - Fica para o Diego e para a R-1:
>   - **Desenho:** na câmera de trás chega a **175 chamadas** (orçamento 150; 27 são da sombra) e
>     150 mil triângulos; na vista do alto, 149. Encurtar o alcance da câmera não muda nada: o
>     excesso vem das quadras perto, que a vista deitada mostra mais. Medir com `?medir` no
>     computador do Rael antes de mexer; a C5 trata o desempenho.
>   - **Árvores da calçada** cobrem um pedaço do carro em alguns pontos, já na largada (captura
>     `p20-fase-a-capturas/01`). Desviar a câmera de cada árvore faria ela pulsar a cada uma;
>     esconder as de perto pede tirar as árvores dos setores juntados. Decidir no portão de captura.
>   - Na **vista do alto (V)**, com o carro na grama atrás de uma casa, o telhado esconde o carro.
>     No trilho isso não acontecia porque o carro nunca saía da rua (D10 da P18: sem silhueta).
>   - As decisões D0–D14 seguem em aberto (menos a D3b, abaixo); esta Fase A faz as vezes do
>     protótipo da D0.
> - **Ajustes do Diego depois de dirigir (2026-12-15):**
>   - **D3b decidida:** o carro só anda segurando ↑, em todos os níveis. Soltando, ele para em menos
>     de 1 s (uns 3 m a 7 m/s). O acelerador automático fica como opção nas configurações do adulto.
>   - **Colisão das árvores:** os arbustos (árvores pequenas) deixaram de ser sólidos e o carro passa
>     por eles; nas árvores grandes, só o tronco segura (raio de 0,42 para 0,25 m).
>   - DEV: `?alturaCamera=4` muda a altura da câmera de trás (padrão 3,2 m). Conferido: subir para 4
>     ou 5 m **não** tira a árvore da largada da frente do carro; a saída seria a árvore ficar
>     transparente (C5).
> - **Como testar na R-1:** Passeio na Cidade → botão **“Passear livre”** no convite (só aparece
>   com o carrinho). ↑ anda enquanto estiver seguro, ↓ freia e dá ré, ← → viram, **V** troca a
>   câmera. Em Configurações do adulto: “Direção do Passeio na Cidade” (livre ou trilho) e
>   “Acelerador na direção livre” (segurar ↑, que é o padrão, ou automático). Em DEV:
>   `?nivel=livre&direcao=livre&ajudas=medio&acelerador=auto&camera=alto&alturaCamera=4`.
- ✋ **Validação R-1 com o Rael**

**Fase B — As missões de hoje na direção livre**
- **B1** `chegada.js`: anéis e encaixe. Missões casa, balão, loja, levar, passageiro, garagem, chave
  e lava-rápido.
- **B2** `navegacao.js`: seta-guia, trilha de luzinhas, pista na borda da tela para todas as missões
  e a fala “Segue a seta!”.
- **B3** Missões por proximidade e brinquedos: lama, estrelas, ponte, portão, semáforo e entrada do
  Parque do Dino.
- **B4** Veículos de trabalho: incêndio, obra, buraco e combustível, com encaixe e câmera da ação ⟶
  portão de captura.
- **B5** Socorro (sentido de chegada, maca pela porta lateral) e bandido (prender a menos de 4 m).
- **B6** Verificação da fase com pilotos que seguram teclas de verdade e conferem as falas.

> **Revisão da Fase B (2026-12-15).** Feita pelo Gemini (B1–B6, sem commit, por cima da Fase A
> também sem commit), ainda sem plano de execução e com a R-1 por fazer. Módulos puros
> `chegada.js` (anéis, pose canônica, encaixe, guaxinim a ≤ 4 m) e `navegacao.js` (rota pelo
> grafo, seta-guia, trilha de 30 m); câmera da ação por missão (`enquadramentoDaAcao`); pista na
> borda para todas as missões; “Segue a seta!”. A direção livre agora vale para **todos os
> passeios e os 6 veículos** (configuração do adulto, padrão livre); o Parque do Dino segue no
> trilho.
> - Conferido:
>   - **Trilho intacto:** diferencial código do último commit × código novo, 400 rodadas
>     (4 níveis, 6 veículos, parque), 3,2 mi de passos, zero diferença (antes e depois das
>     correções). Suíte inteira, typecheck e build.
>   - **Modelo, só com teclas:** piloto que segue a rota da seta-guia pela faixa da direita,
>     tira o pé na curva e dá ré depois de bater (sem teleporte, ao contrário dos testes do
>     Gemini, que põem o carro a 4 m do anel): 216 passeios (3 níveis × 6 veículos, plantões
>     inteiros), **215 terminam**; o que sobra é o piloto rodando em volta do anel da chave, não
>     o jogo. Mediana por missão de 10 s a 30 s.
>   - **Chrome com teclas de verdade** e voz falsa que marca fala cortada: passeio inteiro com os
>     6 veículos no curto, a ambulância no longo e o carrinho no médio e no longo. Todos terminam.
>     As falas saem na ordem, sem atraso visível; só a fala do veículo no convite é cortada
>     quando se clica no passeio logo em seguida (igual ao trilho).
> - Corrigido na revisão (cada um com teste que falha no código de antes):
>   - **Ambulância presa para sempre junto do paciente.** Chegando rente à calçada do lado
>     dele, o freio de segurança a segurava a 3 m do paciente, fora do anel. Com ↑ apertado não
>     contava como “preso” (sem “Voltar para a rua”) nem como inatividade (sem fala): o Rael
>     ficaria ali sem nada acontecer. O piloto caiu nisso em 9 de 108 passeios. Agora a área em
>     que o freio segura o carro diante do alvo da missão (paciente ou carro sem combustível)
>     vale como chegada (`obstaculosVivosDaMissao` e `zonaViva` em `chegada.js`, uma lista só
>     para o freio e para a chegada).
>   - **Cavalete da rua sem saída tampando o carro:** virando encostado nele, a câmera de trás
>     ia para o outro lado e a placa (2,4 m) enchia a tela. Agora a câmera desvia dele como
>     desvia das casas.
>   - **Seta verde do alvo na frente da ação:** na câmera da ação (mais baixa e de lado) a seta
>     do marcador do trilho ficava na frente do caminhão e da mangueira (capturas `02` e `03`).
>     Na direção livre ela some durante a ação, como já sumia no socorro (`10-revisao-...`).
>   - **Seta-guia ilegível vista de trás:** deitada (inclinação 0,22), parecia uma placa laranja
>     (capturas `01` e `08`). Com 0,55 ela se lê como seta apontando para a frente e para o lado
>     (`09-revisao-...`).
>   - Texto das configurações: falava só do “Passeio livre”; agora diz que vale para todos os
>     passeios e veículos.
> - Fica para o Diego (portão de captura e R-1/R-2):
>   - A seta-guia **apontando para trás** (meia-volta) ainda é ambígua de trás. Opções: seta mais
>     em pé, ou desenhada no chão à frente do carro.
>   - O anel certo é verde e os errados azul-claro, sem a figura da missão que a seção 2.2 pede.
>   - Na direção livre todas as falas entram na fila (nada é cortado). Com o piloto rápido, a
>     fala da missão chegou a sair 3 s depois de ela já estar cumprida; com o Rael dirigindo
>     devagar deve sumir, mas vale ouvir na R-1.
>   - Na câmera da ação do caminhão-tanque, o carro sem combustível fica grande na frente da tela
>     (captura `05`).
>   - Os pendentes da Fase A continuam (175 chamadas na câmera de trás, árvore da calçada na
>     largada, telhado na vista do alto) e a R-1 ainda não foi feita: a Fase B foi construída em
>     cima de uma direção que o Rael ainda não testou.
- ✋ **Validação R-2 com o Rael** (e decisão do Diego: o modo trilho fica ou sai)

**Fase C — Cidade grande**
- **C1** `bairros.js` e mapa 3 × 3: ruas, rio de ponta a ponta e 2 pontes fixas novas, com o Centro
  sem mudar nenhuma coordenada.
- **C2** Vila das Flores e casas 6–10 (a missão casa passa a ir até 10) ⟶ portão de captura.
- **C3** Porto e Fábricas e Centro Alto: marcos, quartel, delegacia, usina e depósito ⟶ portão de
  captura.
- **C4** Feira, Sítio do Vovô, Praia do Lago e Aeroportinho ⟶ portão de captura.
- **C5** Desempenho: versão simples das quadras longe, névoa, sombras só perto e áreas novas num
  pedaço de JS separado.
- **C6** `transito.js`: de 6 a 10 carrinhos e um ônibus no grafo, que freiam diante do Rael.
- **C7** Minimapa, sorteio de lugares na cidade toda e verificação da fase.

> **Execução da Fase C (2026-12-15).** Feita por mim (Claude), etapa por etapa, um commit por
> etapa na branch `p20-cidade-grande`, sem push: C1 `4746efc`, C2 `adc635d`, C3 `575e365`,
> C4 `f05342b`, C5 `2188940`, C6 `55a1b02`, C7 (último commit da fase). Antes, a Fase A + B
> entrou em `68090ed`. Decisões da seção 7 usadas: **D2** (9 áreas), **D14** (trânsito leve) e
> **D9** (minimapa), como recomendado.
>
> **Como ficou a cidade** (`bairros.js`, `bairros-conteudo.js`, `cena/pecas-bairros.js`):
> - 264 × 202 m (x −132..132, z −132..70), cerca de 7 × a de hoje. Ruas novas em x = ±48 e ±90 e
>   em z = −48 e −90, todas por fora dos lotes de hoje: **o Centro não mudou nenhuma coordenada**
>   (as chaves das quadras dele andaram 2 + 2 na grade; teste compara tudo).
> - Rio de ponta a ponta, 2 pontes fixas em x = ±90 e uma rua ao sul (z = 30) para o
>   Aeroportinho e a Praia. O Parque do Dino ficou cercado: só se entra pela levadiça e pelo portão.
> - Bairros e marcos: Vila das Flores (casas 6–10, posto, mercado, escola; **cata-vento**), Porto e
>   Fábricas (usina, depósito de combustível, fábrica, cais; **guindaste**, que troquei pela
>   chaminé porque é mais alto e se vê de longe), Centro Alto (quartel, delegacia, prédio do H;
>   **torre do relógio**), Feira (estádio, barracas, sorveteria drive-thru; **roda-gigante**), Sítio
>   do Vovô (estradas de terra sem calçada, celeiro, pasto com vacas, plantação, laguinho;
>   **caixa-d’água**), Aeroportinho (pista, terminal, hangar, aviõezinhos, heliponto no chão;
>   **torre de controle**) e Praia do Lago (areia, píer, quiosque, coqueiros; **farol**).
> - Casas dos veículos para a Fase F em `CASAS_DOS_VEICULOS` (quartel, delegacia, usina e
>   depósito, com a frente livre até a rua; testado).
> - A missão casa vai até 10 (as 6–10 ficam na Vila, na mesma rua z = 0 das 1–5, para o oeste).
>
> **Decisões que tomei e que o Diego deve conferir:**
> - **O modo trilho continua na cidade de hoje.** Só a direção livre usa a cidade grande. Assim o
>   teste dourado e o diferencial continuam valendo, e o trilho não ganhou bairros que ele não
>   alcança direito. Diferencial com o código de antes da Fase C: 200 passeios, 1,59 milhão de
>   passos, **nenhuma diferença**.
> - **Sem pedaço de JS separado** (item da C5): a cidade grande é o padrão da direção livre, então
>   o pedaço seria baixado quase sempre e só somaria uma ida ao servidor. O JS do Passeio ficou com
>   456 kB (148 kB com gzip).
> - **Sorteio na cidade toda:** na cidade grande, o filtro 2 vai de 20 a 160 m pela rua (reserva
>   10–260 m), com preferência de 40 a 120 m (`DISTANCIAS_DA_CIDADE_GRANDE`). Na cidade de hoje
>   ficou como era (18–70 m). O socorro passou a incluir as casas 6–10.
> - **Trânsito:** 8 carrinhos e 1 ônibus por passeio (sorteados a cada passeio). Andam só nas ruas
>   do norte com saída dos dois lados (as do sul do rio ficam vazias), fora da levadiça, do parque e
>   da rua do semáforo no sentido do sinal, que é a rua em que o Rael começa. Param quando o Rael
>   está no caminho deles (na frente, na faixa) e atrás do que a missão põe na rua; nunca encostam
>   nele. **Se esperam pelo Rael (ou pelo carro sem combustível, ou pelo paciente) mais de 3 s,
>   encolhem e somem em meio segundo e reaparecem a 70 m ou mais**, assim nenhum carrinho prende
>   o Rael. Dois passeios de teste travaram antes disso: num cruzamento, o carrinho esperava o
>   Rael e o freio de segurança do Rael esperava o carrinho (330 s); e um carrinho parado atrás do
>   carro sem combustível ficou em cima do anel, com o caminhão-tanque atrás dele.
>   Entre eles, quem espera outro mais de 5 s segue sem olhar por 2 s, e o ônibus e um carrinho na
>   mão contrária se cruzam sem frear. O freio de segurança e a colisão macia do carro do Rael
>   contam com eles. Teste: o Rael dá voltas de 288 m pelo Centro guiado pelo meio da rua, 8
>   sementes, 90 s cada, mais de mil quadros perto do trânsito, e nunca fica mais de 6 s parado.
> - **Minimapa** no canto de cima à esquerda (embaixo, no celular em pé), girando com o carro: a
>   frente fica sempre para cima, como na câmera de trás. Mostra os bairros, o rio, as ruas, os
>   marcos, o caminho em laranja e o alvo piscando (na borda, se estiver longe). Os balões dos
>   chamados entram com a Fase F (cidade aberta).
>
> **Desempenho (C5),** câmera de trás (fov 55, 110 m, névoa 55–105 m), Chrome sem janela, pior caso
> de 20 pontos da cidade: **185 chamadas e 242 mil triângulos antes, 148 e 143 mil depois.** O que
> fez a diferença: versão simples de cada quadra e área (caixas de cor, sem sombra, todas num
> `BatchedMesh` só) quando a quadra fica a mais de 42 m da câmera, com os marcos sempre completos;
> cavaletes e pintura das ruas em setores por região; pintura do chão fora do passe de sombra. A
> cidade de hoje não usa nada disso. O trânsito soma 7 chamadas (carrinhos em `InstancedMesh`).
> `?detalhe=cheio` desliga a versão simples e `?transito=0` desliga o trânsito (DEV).
>
> **Passeios de verdade no Chrome** (teclas de verdade, guiados pela seta, cidade grande com
> trânsito): ambulância médio (211 s), bombeiros curto (82 s), polícia médio (73 s), tanque curto
> (71 s) e tanque médio (111 s) até o fim; carro longo fez 10 das 11 missões em 134 s e parou no
> Lanche do Dino, que o robô não sabe jogar (é de clicar nas frutas).
>
> **Portões de captura** (para o Diego aprovar), em `docs/planos/p20-fase-c-capturas/`: `c2-*`
> (Vila), `c3-*` (Porto e Centro Alto), `c4-*` (Feira, Sítio, Aeroportinho, Praia), `c5-*` (câmera
> de trás com a versão simples longe), `c6-*` (trânsito) e `c7-*` (minimapa).
>
> **Pendentes:**
> - Medir no computador do Rael (Fase G); os números acima são do Chrome sem janela deste Mac.
> - A arte das peças novas é de primeira mão (caixas e cilindros no estilo da cidade); vale uma
>   rodada de ajuste depois das capturas aprovadas.
> - A R-1 continua não feita: a Fase C foi construída em cima de uma direção que o Rael ainda não
>   testou.
- ✋ **Validação R-3 com o Rael**

**Fase D — Carro da família**
- **D1** Modelo do carro (referência primeiro), seletor de cor e 7.º cartão no convite ⟶ portão de
  captura.
- **D2** Posto de gasolina e lava-rápido para o carro da família.
- **D3** Supermercado (vaga número N, sacolas no porta-malas) e estacionar na vaga com figura.
- **D4** Escola (buscar amiguinhos), buscar a vovó no aeroportinho e sorveteria drive-thru.
- **D5** Plantão “Dia da família” e verificação da fase.

> **Execução da Fase D (2026-12-15).** Feita por mim (Claude), uma etapa por commit na branch
> `p20-cidade-grande`, sem push: D1 `0ddba22`, D2 `95c593b`, D3 `fb8351b`, D4 `a23e08f` e D5
> (último commit da fase). Decisão da seção 7 usada: **D6** (7.º veículo com cor à escolha), como
> recomendado. O carro da família só existe na direção livre, que é a cidade grande.
>
> **Como ficou:**
> - **Carro** (`cena/familia-3d.js`): hatch de 5 portas em primitivas, com pisca na curva,
>   porta-malas e tampa do tanque que abrem. Cinco cores no convite (vermelho, prata, preto,
>   branco, azul-marinho), salvas; a miniatura do cartão muda com a cor. O convite tem 7 cartões
>   numa fileira a partir de 761 px de largura.
> - **Dia da família** (`missoes/familia.js`): curto 2, médio 3 e longo 4 missões, sorteadas entre
>   mercado, estacionar, escola, vovó, sorveteria e lava-rápido, e depois a garagem. **O posto é
>   sempre a primeira** (“O tanque está quase vazio!”). A missão casa fica de reserva, se faltar
>   lugar no mapa.
> - **Posto:** anel debaixo da cobertura, o carro para na bomba mais perto e 3 toques: tampa,
>   bico, “glub glub”, com a mangueira saindo da bomba e o ponteiro enchendo em cima do carro.
>   Câmera baixa atrás do carro, entre o carro e a ilha.
> - **Mercado:** as 8 vagas do mercado têm número pintado. A voz pede a vaga N (até 3 no curto e
>   até 5 no médio e no longo); o porta-malas abre e entram N sacolas, uma por toque, contadas em
>   voz alta (“Uma! Duas!”).
> - **Estacionar:** só no pátio novo do estádio, 5 vagas com figura (círculo, triângulo, quadrado,
>   estrela, coração). O mercado ficou com números para as duas missões não se confundirem.
> - **Escola:** 1, 2 ou 3 amiguinhos (curto, médio, longo), cada um esperando na calçada da sua
>   casa com mochila de cor. Cada embarque é um acerto parcial e a voz diz a próxima casa.
> - **Vovó:** espera na calçada do terminal do Aeroportinho, com a mala; depois vai para a casa
>   número N.
> - **Sorveteria:** drive-thru com janela. O carro trava, abre a janela de três casquinhas (teclas
>   1, 2 e 3 ou clique) e a voz pede a cor (rosa, marrom, verde, amarelo ou roxo). Repete aos 10 s
>   parado; aos 20 s, ou no 2.º erro, a certa pisca. Depois a casquinha aparece em cima do carro.
> - **Lava-rápido:** o de hoje, que já servia.
>
> **Decisões que tomei e que o Diego deve conferir:**
> - **Amiguinhos e vovó são bichinhos** (cachorro, gato, coelho e pato, como os da cidade), não
>   pessoas. A vovó é uma gata de óculos, xale lilás e coque. Sentam no carro em escala menor:
>   vovó na frente, amiguinhos atrás.
> - **Pontes fixas mais largas:** com a largura da rua só, o carro na faixa da direita raspava no
>   corrimão. O robô bateu 41 vezes em 30 dias, e o Rael bateria também. Cada ponte fixa ganhou
>   uma calçadinha de 0,6 m de cada lado (desenho e colisão). A levadiça do trilho não mudou.
> - **Marcas da família guardadas desde já:** tanques cheios, sacolas, figuras das vagas,
>   amiguinhos, vovó e sorvetes vão para as marcas do Passeio, para a página de conquistas da F6
>   já encontrar histórico. Nenhuma conquista nova foi criada.
> - **Carro com menos chamadas:** maçanetas com o acabamento da pintura, lanternas e calotas
>   foscas, e o pisca aceso só aparece quando pisca. São 14 malhas visíveis, igual ao carrinho
>   azul (eram 23).
>
> **Desempenho**, Chrome sem janela, jogo parado em cada missão com as peças dela na tela:
> posto (mangueira e ponteiro) 152 chamadas, escola 117, mercado (sacolas) 104, sorveteria 80,
> estacionar 57 e vovó 54. Na largada (garagem) são 157, contra 156 do carrinho azul no mesmo
> lugar. Esse ponto já passava de 150 antes da Fase D e fica para a G1. O JS do Passeio foi de
> 456 kB (148 kB com gzip) para 498 kB (161 kB).
>
> **Verificação:**
> - **Robô** (direção pura, sem tela): 30 dias da família, 30 até o fim, nenhum preso, nenhum
>   travado. Mediana por missão: posto 20 s, sorveteria 22 s, estacionar 22 s, mercado 23 s,
>   escola 47 s e vovó 48 s.
> - **Chrome**, com teclas de verdade e guiado pela seta, até o fim: dia médio (posto, mercado,
>   vovó, garagem) em 262 s e dia longo (posto, escola com 3 amiguinhos, sorveteria, estacionar,
>   garagem) em 533 s, sem erro no console. Toda fala passou pela fila, nenhuma cortada no meio
>   do passeio. No dia longo, o robô ficou preso duas vezes ao cortar a curva para dentro do
>   lava-rápido. Foi o jeito de dirigir dele, não um obstáculo.
>
> **Portões de captura** (para o Diego aprovar), em `docs/planos/p20-fase-d-capturas/`:
> - `d1-*`: convite com 7 cartões e cores, carro, porta-malas, os 7 veículos;
> - `d2-*`: posto e lava-rápido;
> - `d3-*`: vagas numeradas e com figura, sacolas;
> - `d4-*`: escola, vovó, sorveteria, passageiros, ponte com a calçadinha;
> - `d5-*`: dias inteiros no Chrome e o carro com menos malhas.
>
> A referência renderizada fica em `docs/planos/p20-fase-d-referencia/` (`?vista=`): miniatura,
> carro, carro-tras, vagas-mercado, vagas-estadio, passageiros, sentados, veiculos-jogo e ponte.
>
> **Pendentes:**
> - Medir no computador do Rael (G1).
> - A arte dos passageiros, da sorveteria e das sacolas é de primeira mão. Vale uma rodada de
>   ajuste depois das capturas aprovadas.
> - A R-1 continua não feita.

**Fase E — Helicóptero**
- **E1** `helicoptero.js`: voo puro com altura automática, decolagem e pouso no H, com testes.
- **E2** Modelo 3D, sombra no chão, câmera do helicóptero, helipontos e 8.º cartão ⟶ portão de
  captura.
- **E3** Resgate no telhado (cesta em 3 toques, levar ao H do hospital).
- **E4** Balde no incêndio (pegar água no lago) e entrega pendurada.
- **E5** Ajudar a polícia com o holofote, argolas no céu e foto da cidade.
- **E6** Plantão do helicóptero e verificação da fase.
- ✋ **Validação R-4 com o Rael**

> **Execução da Fase E (2026-12-15 e 16).** Feita por mim (Claude), uma etapa por commit na
> branch `p20-cidade-grande`, sem push: E1 `f035782`, E2 `68acbe3`, E3 `7de2b44`, E4 `02dc9a8`,
> E5 `86fd54f` e E6 (este bloco). Segui as recomendações D7 (altura automática; Q e E só no
> longo) e D8 (os 5 helipontos).
>
> **Como ficou:**
> - **Voo** (`helicoptero.js`, puro): ↑ no H decola (sobe reto 3 m antes de andar) e voa a 16 m.
>   Ele sobe sozinho por cima do que estiver embaixo e à frente. Se o caminho for mais alto, para
>   no ar subindo, e por isso nunca entra num prédio. Soltando ↑, para no ar em cerca de 1,3 s.
>   Espaço, a até 7 m de um H, leva ao meio do H e desce sozinho.
> - **Helipontos:** heliporto do Aeroportinho, telhado do hospital, topo do prédio mais alto, H
>   novo no telhado do quartel e H novo no gramado do Parque do Dino. O H de onde ele acabou de
>   decolar não se anuncia. A voz só anuncia o H que a missão pede (os outros mostram o botão,
>   em silêncio).
> - **Câmera:** 14 m atrás e 6 m acima. Perto de um H, ou em cima do lugar da missão, sobe e olha
>   para baixo. Durante a cesta e o gancho, fica de lado, com o helicóptero e o telhado juntos.
> - **Plantão:** 2, 3 ou 4 chamados (curto, médio, longo), sorteados sem repetir entre os 6, e no
>   fim a volta ao heliporto. O painel e a tela do fim mostram o heliporto.
> - **Resgate:** gatinho laranja num dos 11 prédios altos sem H do Centro Alto, sem repetir os
>   últimos. Perto, o helicóptero desce até 4,5 m do telhado. Parado em cima, 3 toques na cesta
>   (desce, o gatinho pula, sobe). Depois ele leva o gatinho ao H do hospital e pousa.
> - **Balde:** fogo num telhado alto, no celeiro ou no galpão do Sítio. Com o balde vazio, a seta
>   mostra a água livre mais perto (rio, lago da praia ou laguinho). Em cima da água ele desce
>   sozinho e o balde enche. Parado em cima do fogo, 3 toques apagam, com a água saindo do balde
>   até o fogo.
> - **Entrega:** caixa em cima dos contêineres do Porto, fora do guindaste. Vai para o Sítio
>   (celeiro ou casa do vovô) ou para o telhado de um prédio alto. São 3 toques no gancho, a
>   viagem com a caixa pendurada e 1 toque para soltar.
> - **Holofote:** o guaxinim pega um bolo e se esconde numa de 3 moitas, numa de 5 áreas de grama.
>   A luz que passa numa moita vazia avisa (uma vez por moita). Na certa o guaxinim aparece, e
>   com a luz em cima dele, parado, o carro da polícia chega em 5 s por um caminho livre.
> - **Argolas:** 5, 6 ou 8 argolas (curto, médio, longo) na praia, no parque ou no Aeroportinho,
>   contadas em voz alta (“Uma! Duas!…”). A próxima brilha, as seguintes ficam translúcidas e
>   as já passadas somem.
> - **Foto:** um dos 7 marcos, longe de onde ele está. A 8–40 m, parado e de frente para o marco,
>   o botão da foto aparece: clique, clarão e a foto nas marcas. De costas, a voz pede para virar.
>
> **Decisões que tomei e que o Diego deve conferir:**
> - **Voa a 16 m** (a proposta dizia uns 18 m). No longo, Q e E escolhem 10, 16 ou 24 m.
> - **Névoa igual à do carro** (55–110 m), não em 180 m: lá de cima a cidade já passa de 150
>   chamadas (ver Desempenho) e afastar a névoa pioraria.
> - **Foto dos 7 marcos dos bairros** (cata-vento, guindaste, torre do relógio, roda-gigante,
>   caixa-d’água, torre de controle e farol), no lugar da “estátua do dino”, que não é um marco.
>   O marco sorteado fica a mais de 45 m do helicóptero: a torre de controle, do lado do
>   heliporto, saía sem voar.
> - **Holofote com guaxinim e bolo**, como o bandido do carro da polícia, mas sem reaproveitar
>   `bandido.js`: a busca do alto é outra (luz nas moitas, não perseguição na rua).
> - **A voz só pede “volta com a luz”** depois que ele já começou a segurar e se afastou, ou
>   depois de 4 s sem conseguir segurar. Achando o guaxinim em velocidade, ele ainda freia por
>   cima da moita, e o aviso atropelava o “Achei o guaxinim!”.
> - **Marcas do helicóptero guardadas desde já:** resgates, incêndios do alto, entregas no ar,
>   holofotes, argolas e a lista das fotos (tipos de marco, sem repetir). São para as conquistas
>   da F6 e para a página das fotos no álbum. Nenhuma conquista nova foi criada.
> - **Guarda-sol fora da versão simples:** o `cor` dele (e o da barraca da feira) é o número da
>   listra, e a versão simples lia 0, 1 e 2 como cor: caixas pretas na praia, bem visíveis lá de
>   cima. A barraca agora usa a cor da listra; o guarda-sol, pequeno, some de longe como os
>   bancos e os barcos (defeito da C5).
>
> **Desempenho**, Chrome sem janela, medido a cada 0,5 s durante plantões inteiros: média de
> 106 a 121 chamadas; pico de 192 a 224 chamadas e de 170 a 213 mil triângulos; 23 a 32% das
> amostras acima de 150. Os picos são logo depois da decolagem, a 16 m, olhando para o Centro e
> a Vila. Na pose do pior pico (197 chamadas), a cidade soma 186: 96 do grupo das quadras e 85
> do grupo das peças vivas (números das casas, dino, luzes, o próprio helicóptero). Só as
> interdições custam 23 (cada região de 66 m custa 3 chamadas, e lá de cima entram várias de uma
> vez). Juntar as interdições em
> regiões maiores economiza chamadas no voo, mas desenha mais triângulos na vista do carro. Fica
> para a G1, medindo no computador do Rael. O JS do Passeio foi de 498 kB (161 kB com gzip) para
> 550 kB (178 kB).
>
> **Verificação:**
> - **Piloto de modelo** (`tests/passeio-na-cidade-heli-missoes.test.js`), só com as setas e o
>   Espaço, nunca dentro de uma construção: cada missão em todos os lugares dela (11 prédios, 5
>   áreas de moitas, 3 circuitos, 7 marcos, Sítio e telhado na entrega) e 18 plantões inteiros
>   desde o convite (curto, médio e longo, 6 sementes cada). Todos terminam no heliporto, com as
>   marcas batendo com os chamados, em 72 a 144 s.
> - **Chrome**, desde o convite, só com teclas de verdade (setas e Espaço), sem teleporte:
>   plantão longo (entrega, 8 argolas, balde, foto do farol, heliporto) em 134 s, médio (resgate,
>   entrega, balde, heliporto) em 113 s e 6 curtos, que juntos cobrem os 6 chamados. Sem erro no
>   console (só o aviso de sempre do service worker no `localhost`). As falas saíram na ordem.
>   A única cortada é a do cartão do helicóptero, porque o roteiro clica no nível 0,4 s depois.
>
> **Portões de captura** (para o Diego aprovar), em `docs/planos/p20-fase-e-capturas/`:
> - `e2-*`: convite com 8 cartões, decolagem, os 5 H, o helicóptero da referência;
> - `e3-*`: resgate do gatinho (de longe, cesta, pulo, hospital);
> - `e4-*`: balde (água, fogo, chuva) e entrega (gancho, viagem, soltar);
> - `e5-*`: holofote (moita vazia, guaxinim, polícia), argolas e foto;
> - `e6-*`: plantão longo inteiro no Chrome, holofote, resgate, painel e tela do fim, praia de
>   longe sem as caixas pretas.
>
> A referência renderizada fica em `docs/planos/p20-fase-e-referencia/` (`?vista=`): miniatura,
> heli, heli-lado, cesta, balde, holofote, helipontos, quartel e veiculos-jogo.
>
> **Pendentes:**
> - **Validação R-4 com o Rael:** decolar, pousar e parar em cima, sozinho.
> - Medir no computador do Rael (G1), com os picos de chamadas do voo.
> - A página do álbum com as fotos dos marcos (as marcas já guardam quais foram tiradas).
> - De longe, os coqueiros viram postes verdes (só o tronco). Vale um ajuste junto com a arte de
>   primeira mão da Fase D.
> - Numa captura de chegada ao prédio ao lado da torre do relógio apareceram blocos escuros na
>   base da torre (devem ser os canteiros na sombra). Não se repetiu em três tentativas.
> - A R-1 continua não feita.

**Fase F — Cidade aberta**
- **F1** `cidade-aberta.js`: chamados espalhados com balão alto, no lugar do Passeio livre.
- **F2** Troca de veículo na casa de cada um, com animação e fala.
- **F3** Surpresas no caminho (patinhos, bola, balão que escapou, cachorrinho, sorvete, pneu).
- **F4** 30 figurinhas douradas e a página nova do álbum.
- **F5** Grande chamado (bombeiros, helicóptero e ambulância em sequência).
- **F6** Conquistas da página “Cidade Grande” e verificação da fase.
- ✋ **Validação R-5 com o Rael**

**Fase G — Fechamento**
- **G1** Desempenho no computador do Rael, acessibilidade, funcionamento sem internet, verificação
  final e ida para a `main`.

Total: 38 etapas.

---

## 6. Outras ideias que avaliei (fora desta proposta)

- **Rotatória de verdade:** é linda, mas complica o grafo (trânsito e seta-guia). Proponho só uma
  praça com chafariz no Centro Alto, com cruzamento comum. Fica para depois.
- **Morro com estrada em curva:** o chão hoje é plano em todo lugar. Altura de terreno mexe com a
  colisão, a câmera e o helicóptero. Fica para depois.
- **Dia e noite:** os faróis do carro da família pediriam isso. É bonito, mas pesa (luzes) e muda
  todas as cores. Fica para depois.
- **Pedestres andando nas calçadas:** dariam vida, mas somam desenho e freio de segurança. Por
  enquanto ficam só os bichinhos das missões e os patinhos.
- **Jogo novo em `rael/cidade-grande/`**, deixando o Passeio de hoje intocado: é menos risco para o
  jogo atual, mas dobra a manutenção de `tela.js` e `sincronizar.js` (6 mil linhas). Não recomendo;
  o modo trilho nas configurações cobre o risco (D1).

---

## 7. Decisões para o Diego

Marque a coluna “Decidido”. A recomendação está em **negrito**.

| # | Pergunta | Recomendação | Alternativa | Decidido |
|---|---|---|---|---|
| D0 | Protótipo antes do plano? | **Sim:** uma tarde, só dirigir livre e câmera de trás na cidade de hoje, para o Rael experimentar antes de eu escrever o plano | ir direto ao plano e à referência | |
| D1 | Mesmo jogo ou jogo novo? | **Mesmo jogo** (Passeio na Cidade), com o modo trilho nas configurações até a validação R-2 | jogo novo ao lado (seção 6) | |
| D2 | Tamanho da cidade | **9 áreas, cerca de 7× a de hoje** (seção 2.1) | o mapa grande que já existe (48 quadras, 3,5×), com bairros | |
| D3 | Ajudas por nível | **Curto:** todas. **Médio:** sem a curva redondinha. **Longo:** só paredes macias, freio de segurança e desatolar | todas sempre ligadas | |
| D3b | Acelerador automático | **Ligado no curto e desligado no médio e no longo**, com troca nas configurações; ajustado na R-1 vendo o Rael jogar (os jogos de corrida dele aceleram sozinhos) | segurar ↑ em todos os níveis | **Segurar ↑ em todos os níveis** (Diego, 2026-12-15, depois de dirigir a Fase A): soltando, o carro para em menos de 1 s. O automático fica como opção nas configurações |
| D4 | Pode subir na calçada e na grama? | **Pode**, mais devagar na grama | calçada sólida (mais “trilho”) | |
| D5 | Câmera | **De trás como padrão, V troca para a do alto** | a do alto como padrão | |
| D6 | Carro de passeio | **7.º veículo, “Carro da família”, com cor à escolha.** Pergunte ao Rael qual carro ele imagina (o da família?) | trocar só o visual do carrinho azul | |
| D7 | Altura do helicóptero | **Automática**; Q e E só no longo | ele controla subir e descer sempre | |
| D8 | Helipontos | **Heliporto, hospital, prédio alto, quartel e Parque do Dino** | só heliporto e hospital | |
| D9 | Cidade aberta e minimapa | **A cidade aberta substitui o Passeio livre; minimapa ligado** | manter o Passeio livre vazio e a cidade aberta como modo novo | |
| D10 | Trocar de veículo dentro da cidade | **Sim, na casa de cada veículo** (Fase F) | só no convite, como hoje | |
| D11 | Surpresas no caminho | **Sim, no máximo uma a cada 2 min, sempre opcionais** | não ter | |
| D12 | Ordem das fases | **A → B → C → D → E → F → G** | helicóptero (E) antes do carro da família (D) | |
| D13 | Publicação | **Cada fase vai para a `main` depois da sua validação** | só no fim | |
| D14 | Trânsito | **Sim, leve (6 a 10 carros e um ônibus), nunca bate** | cidade sem trânsito | |

---

## 8. Riscos

| Risco | Como reduzir |
|---|---|
| **O Rael não consegue dirigir livre** (5 anos, duas teclas ao mesmo tempo) | Fase A curta e validada antes de tudo (R-1); ajudas fortes no curto; acelerador automático. Plano B: **trilho com câmera de trás**, em que ele escolhe a saída no cruzamento e o carro segue sozinho, e o resto da expansão vale igual |
| Ele se perde na cidade grande | seta-guia, trilha, minimapa, pista na borda, marcos de cada área e a voz “Segue a seta!” |
| Enjoo com a câmera de trás | mola suave, FOV 55, sem tremor, balanço nem inclinação; a tecla V volta para a do alto |
| As ações ficam escondidas pela câmera de trás | câmera da ação por missão, com portão de captura de cada uma |
| Desempenho no computador dele | setores por quadra, névoa, versão simples longe, sombras só perto; medir na máquina dele antes de fixar os limites |
| A refatoração quebra uma das 19 missões | teste de ouro gravado antes (sementes espalhadas, rodadas com erro); `aoChegarNoAlvo` sem mudar comportamento; modo trilho preservado |
| Falas atropeladas (repetiu na P18 e na P19) | tudo pela fila; piloto com `speechSynthesis` falso que marca “CORTADA” |
| O executor mede só o caso fácil (padrão do Gemini) | pilotos que seguram teclas de verdade, sem teleporte; critérios em números; blocos “Revisão” obrigatórios |
| Cache envenenado ao trocar de veículo ou de área sem recarregar | teste que troca tudo numa sessão só e confere candidatos e lugares |
| O executor redesenha a arte | referência renderizada primeiro (eu), portão de captura em toda etapa visual |

---

## 9. Fatos a conferir antes do plano de execução

1. **Qual computador o Rael usa** (processador e placa), para medir o desempenho lá. Ele joga com o
   teclado ou clicando nos botões da tela?
2. **Ele consegue segurar ↑ e apertar ← ao mesmo tempo?** Os jogos de corrida dele não mostram
   isso, porque lá o carro acelera sozinho e só se usa ← →. Dá para ver no protótipo (D0) ou na
   R-1. A resposta ajusta a D3b.
3. **O que ele imagina como “carro de passeio normal”** e **como é o helicóptero dele** (resgate,
   polícia, bombeiros?). Vale perguntar a ele: o visual sai dessas respostas.
4. Medir o **Passeio de hoje na máquina dele** com `?medir` (qps, chamadas, triângulos) para ter a
   linha de base.
5. Conferir se as posições do Centro de hoje cabem no mapa 3 × 3 sem mexer em nenhuma
   coordenada. As missões e os testes de lugar dependem delas. Pelo `DEFINICAO_GRANDE`, que já
   estende as ruas em volta do Centro, parece que sim, mas o plano tem de medir.

---

## 10. Próximo passo

1. O Diego marca a seção 7 (e responde a seção 9 quando puder).
2. Se D0 = sim, eu faço o protótipo de direção livre e câmera de trás para o Rael testar.
3. Eu escrevo `docs/planos/PLANO-P20-CIDADE-GRANDE.md` (etapas detalhadas, critérios em números,
   prompts) e a referência renderizada `docs/planos/p20-referencia/` com as capturas conferidas.
4. A execução começa pela Fase 0, numa branch nova `p20-cidade-grande` saindo da `main`.

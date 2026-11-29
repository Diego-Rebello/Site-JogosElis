# Plano de Implementação — Passeio na Cidade (P17)

> Um jogo novo para **Jogos do Rael**, o primeiro em **3D de verdade (three.js)**. O carrinho azul
> passeia por uma cidadezinha com calçadas, casas com telhado e número, prédios baixos, árvores,
> rio e parque. Uma voz dá missões simples (“Pega o balão vermelho!”, “Vai até a casa número
> três!”) e a cidade responde como brinquedo: a ponte abaixa com um quique, o portão gira, o
> semáforo acende uma luz colorida no asfalto, o dino pula fofinho de bloco em bloco.
> **Sem game over, sem relógio, sem perder nada.**
>
> Criado em 2026-11-28. Junta as duas ideias da conversa do Diego: (1) cidadezinha 3D com missões
> faladas, fala e álbum que já existem; (2) o que o three.js oferece de imediato: pulo fofinho,
> ponte que abaixa de verdade, portão que gira, semáforo que ilumina o chão e sombras suaves.
>
> **Documento de execução para o modelo executor (Claude, Gemini ou Codex).** Mesmo formato dos
> planos anteriores: decisões, arquitetura, arquivos permitidos, protocolo, etapas com critérios
> de aceite e prompt, validação com o Rael. Nenhuma caixa marcada aqui foi executada.
>
> **A direção de arte NÃO está só em texto.** Ela está numa cena 3D já pronta e conferida em
> [`passeio-na-cidade-referencia/`](passeio-na-cidade-referencia/), com oito capturas. O executor
> copia as peças de lá e compara cada etapa visual com as capturas (seção 0).

---

## Resumo para o Diego

**O que o Rael vai jogar.** Ele escolhe o passeio (curto, médio ou longo). A câmera mostra a
cidade de cima, em diagonal, como uma maquete; o carrinho azul fica no meio da tela. Ele dirige
com as setas do teclado ou clicando nas quatro setas grandes da tela: o carrinho anda pela rua até o próximo cruzamento e para sozinho.
A voz pede uma coisa de cada vez. Quando ele chega, algo acontece: o balão se amarra na antena
do carro e vai junto, a porta da casa abre, a ponte desce, o portão abre, o dino pula. No fim, o
carrinho entra na garagem, sai confete e ele ganha uma figurinha para o álbum.

| Pedido | Como aparece no jogo |
|---|---|
| “Cidade com cara de cidade” | Ruas com faixa amarela, faixa de pedestre e linha de pare; calçada com meio-fio; casas com telhado de duas águas, porta, janelas com moldura e chaminé; prédios de 2 a 4 andares com toldo listrado; árvores; postes; rio com muro de pedra; parque com cerca. Ver [captura geral](passeio-na-cidade-referencia/capturas/geral.png). |
| “Carrinho com cara de carro 3D” | Carroceria arredondada azul, cabine de vidro, teto, para-choques, faróis que brilham, lanternas, rodas com calota, antena com bolinha. Ver [captura do carro](passeio-na-cidade-referencia/capturas/perto.png). |
| Pulo fofinho | O carro e o dino agacham, sobem em arco, esticam no ar e pousam balançando (função `puloFofinho`, já pronta na referência). |
| Ponte que abaixa de verdade | Ponte levadiça articulada na margem; desce girando, quica e assenta. Toque na alavanca vermelha. Ver [captura da ponte](passeio-na-cidade-referencia/capturas/ponte.png). |
| Portão que gira | Duas folhas com dobradiça; o cadeado some quando a chave chega. |
| Semáforo que ilumina o chão | A lâmpada acesa brilha e projeta uma mancha da mesma cor no asfalto; uma luz fraca tinge o carro que chega. |
| Sombras suaves | Sol com sombra projetada de casas, árvores, carro e postes. |
| Missões simples | Balão de uma cor, casa com número (1 a 5), ponte, chave e portão, pular nos blocos 1-2-3 com o dino, garagem. |
| Sem game over | Não há trânsito, batida, gasolina, relógio, vidas nem pontos. O carro não sai da rua. Errar só gera uma frase gentil e, na segunda vez, uma trilha de setas verdes até o alvo. |
| Fala e álbum que já existem | `shared/fala.js` (voz do aparelho, sem gravar nada), `registrarRodada` e conquistas em `shared/conquistas-descobertas.js`. |

**Decisões adotadas:**

1. **Nome:** **Passeio na Cidade**, pasta `rael/passeio-na-cidade/`, id `passeio-na-cidade`
   (confirmado pelo Diego em 2026-11-28).
2. **O Rael vai jogar no computador** (confirmado em 2026-11-28): tela larga (16:9), teclado e
   mouse. Paisagem de computador é o alvo principal; tablet e celular continuam funcionando, mas
   ficam em segundo plano nos testes.
3. **three.js puro, instalado pelo npm** (`three@0.187.0`, versão fixa). Sem React Three Fiber,
   sem motor de física, sem modelo 3D baixado: só caixas, cilindros, cones e esferas.
4. **Câmera fixa em diagonal, olhando do norte para o sul.** Ela segue o carro mas nunca gira:
   “para cima na tela” é sempre o mesmo lado da cidade, como no Meu Primeiro Labirinto. Isso deixa
   as quatro setas sempre com o mesmo sentido para uma criança de 5 anos.
5. **Carro preso às ruas.** Ele anda de cruzamento em cruzamento; não tem como subir na calçada,
   bater ou se perder fora da rua.
6. **A cidade é sempre a mesma** (mapa fixo). Criança gosta de reconhecer “a casa 3”, “a ponte”;
   o que varia é a sequência de missões.
7. **Desenvolvimento em 3 fases, com o Rael no meio.** A Fase A entrega um passeio curto jogável
   (cidade, carrinho, balão, casa, garagem) e **para** para ver se ele gosta e se o aparelho
   aguenta, antes de investir nos “brinquedos” da Fase B.

**Peso.** O three.js, medido no build do projeto em 2026-11-28 (Vite 7.3.7, só as partes que a
referência usa), dá **583 KB, ou 146 KB compactado**, num arquivo só desta página. Como o
service worker guarda o site inteiro para uso sem internet, o download offline sobe de **5,0 MB
para cerca de 5,6 MB** (+12%). As outras páginas não carregam nada disso. O Diego aceitou esse
peso (D5).

**Principais cuidados.** (1) **Desempenho no computador do Rael:** a referência faz ~1.000
chamadas de desenho por quadro; o jogo precisa juntar a cidade parada em poucas malhas
(Etapa 2) e ter um modo econômico automático (Etapa 9). (2) **Direção de arte:** cada etapa
visual tem portão de aprovação por captura, lado a lado com a referência.

### Decisões do Diego

| # | Pergunta | Situação |
|---|---|---|
| D1 | Nome do jogo | **Decidido (2026-11-28):** “Passeio na Cidade” |
| D2 | Em qual aparelho o Rael joga? | **Decidido (2026-11-28):** **no computador.** Consequências na seção 2.9 |
| D3 | Quem pula nos blocos do parque: o **dino** (personagem novo) ou o **próprio carrinho**? | **Decidido (2026-11-28):** **o dino pula.** O carrinho estaciona ao lado do parque e o dino faz os pulos (Etapa 6) |
| D4 | Tamanho do passeio: três botões no convite (como na Corrida 3D) ou só a configuração do adulto (`nivelDaEtapa`)? | **Em aberto.** Provisório: três botões no convite, com o do nível do adulto em destaque (é fácil de tirar). Rever na validação nº 1 vendo se o Rael escolhe sozinho |
| D5 | Aceitar +146 KB compactado (+0,6 MB no download offline)? | **Decidido (2026-11-28):** aceitar |

---

## 0. Referência de arte (ler antes de qualquer etapa visual)

### 0.1 O que existe

| Arquivo | O que é |
|---|---|
| [`passeio-na-cidade-referencia/index.html`](passeio-na-cidade-referencia/index.html) | Página que abre a cena. Usa `importmap` para achar o three em `/node_modules`. |
| [`passeio-na-cidade-referencia/cena.js`](passeio-na-cidade-referencia/cena.js) | A cena inteira num arquivo: paleta `COR`, medidas, peças (`casa`, `predio`, `arvore`, `poste`, `carrinho`, `semaforo`, `ponte`, `alavanca`, `portao`, `cerca`, `chave`, `balao`, `marcador`, `blocoDePular`, `dino`), luz, sombra, câmera e as animações `puloFofinho` e `moleDeChegada`. |
| [`passeio-na-cidade-referencia/capturar.mjs`](passeio-na-cidade-referencia/capturar.mjs) | Tira captura de qualquer página 3D no Chrome sem janela e lista erros do console. Funciona com a referência e com o jogo. |
| [`passeio-na-cidade-referencia/capturas/`](passeio-na-cidade-referencia/capturas/) | As oito capturas conferidas (abaixo). |

**Como abrir (depois da Etapa 0, com o three instalado):**

```bash
npm run dev
# no navegador:
http://localhost:5173/docs/planos/passeio-na-cidade-referencia/
http://localhost:5173/docs/planos/passeio-na-cidade-referencia/?vista=geral
```

Parâmetros: `?vista=jogo|geral|perto|ponte|parque`, `?ponte=0..1`, `?portao=0..1`,
`?sinal=vermelho|amarelo|verde`, `?parado&tempo=segundos` (congela num instante; é o que as
capturas usam). Sem `?parado`, tudo anima: semáforo alterna, ponte e portão abrem e fecham, o
dino pula, o carro dá um pulinho a cada 4 s.

### 0.2 As oito capturas (o alvo)

| Captura | Tamanho | Parâmetros | O que conferir |
|---|---|---|---|
| [`jogo-computador-1366.png`](passeio-na-cidade-referencia/capturas/jogo-computador-1366.png) | **1366×768** | `?parado&ponte=1&portao=0&sinal=vermelho` | **Alvo principal** (notebook comum): carro no terço de baixo, cruzamento com semáforo, as cinco casas com placas, ponte no alto. |
| [`jogo-computador-1920.png`](passeio-na-cidade-referencia/capturas/jogo-computador-1920.png) | **1920×1080** | o mesmo | **Alvo principal** (monitor Full HD): mesmo enquadramento, mais nítido. |
| [`jogo-paisagem.png`](passeio-na-cidade-referencia/capturas/jogo-paisagem.png) | 1180×820 | o mesmo | Tablet em paisagem (secundário). |
| [`jogo-retrato.png`](passeio-na-cidade-referencia/capturas/jogo-retrato.png) | 400×760 | o mesmo | Celular em pé (secundário): rua inteira e as casas dos dois lados do cruzamento. |
| [`geral.png`](passeio-na-cidade-referencia/capturas/geral.png) | 1180×820 | `?parado&vista=geral&ponte=1&portao=1&sinal=verde` | A cidade toda: “1 2 3 \| rua \| 4 5”, rio, parque, blocos, dino. |
| [`perto.png`](passeio-na-cidade-referencia/capturas/perto.png) | 900×620 | `?parado&vista=perto&sinal=verde&tempo=4.08` | O carrinho de perto, agachado no começo do pulo. |
| [`ponte.png`](passeio-na-cidade-referencia/capturas/ponte.png) | 900×620 | `?parado&vista=ponte&ponte=0.3&portao=1&sinal=verde` | Ponte meio levantada, torres listradas, alavanca, portão aberto. |
| [`parque.png`](passeio-na-cidade-referencia/capturas/parque.png) | 900×620 | `?parado&vista=parque&portao=1&tempo=2.75` | Blocos 1–5 com número legível de cima, dino no ar entre blocos. |

### 0.3 O que copiar e o que não copiar

**Copiar (sem “melhorar”):** paleta `COR`; medidas de rua (`MEIA_RUA = 2.2`), calçada (1,4),
casas (3,6 a 4 de largura, parede 2,6, telhado 1,7 com beiral 0,3), prédios (andar 2,2, mureta
branca em volta de laje cinza); o código de cada peça; luz (`HemisphereLight` 1,6 +
`DirectionalLight` 2,6 vindo de noroeste, sombra 2048 com `radius = 3`); `NeutralToneMapping`;
`Fog` na cor do céu; câmera com FOV 30 e a regra de distância: a **maior** entre a que mostra a largura
pedida (27 m em paisagem, 17 m em retrato) e a que mostra 19 m de “altura” no foco (sem esta
segunda regra, a tela 16:9 do computador fica perto demais e corta a ponte e as placas); carro com `scale 1.2`; `puloFofinho` e `moleDeChegada`.

**Não copiar:** a estrutura de arquivo único, o preenchimento “sorteado” dentro da cena (o jogo lê
tudo de `mapa.js`), a animação em ciclo (no jogo, cada coisa anima quando acontece),
`window.__cena` fora do modo DEV.

**Problemas conhecidos da referência que o jogo deve corrigir:**

- Na paisagem, o balão amarelo fica atrás de uma árvore; no parque, uma árvore cobre o bloco 2.
  **Regra:** nada com mais de 1 m de altura a menos de 2,5 m de um alvo de missão.
- O dino visto de costas parece uma bola verde. **Regra:** parado, ele fica virado para a câmera
  (rosto visível); só vira para o próximo bloco durante o pulo.
- A seta verde de missão é pequena e solta no ar. **No jogo:** seta maior (cone 0,6 × 1,1), sempre
  sobre o alvo, com o anel pulsando no chão. Na dúvida, prevalece o que for mais legível na captura.

### 0.4 Medidas na tela (critério de aceite das etapas visuais)

Medidas em px de CSS nas capturas da referência, que valem como **mínimo** no jogo:

| Item | Computador 1366×768 | Computador 1920×1080 | Tablet 1180×820 | Retrato 400×760 |
|---|---|---|---|---|
| Largura do carrinho | ≥ 80 px (ref.: ~85) | ≥ 110 px (ref.: ~120) | ≥ 80 px | ≥ 48 px (ref.: ~55) |
| Placa flutuante de número (diâmetro) | ≥ 52 px (ref.: ~56) | ≥ 72 px (ref.: ~80) | ≥ 52 px | ≥ 32 px (ref.: ~36) |
| Casas numeradas visíveis na largada | as 5 | as 5 | pelo menos 4 | pelo menos 2 |
| Balão | ≥ 40 px de altura | ≥ 56 px | ≥ 40 px | ≥ 24 px |
| Botões de seta (DOM) | ≥ 72×72 px | ≥ 72×72 px | ≥ 72×72 px | ≥ 72×72 px |
| Alvo clicável em 3D (alavanca, bloco) | área ≥ 64 px, com esfera invisível maior que a peça | idem | idem | idem |

### 0.5 Portão de aprovação por captura

Nas Etapas 2, 3, 5, 6 e 9 o executor **para** e entrega ao Diego as capturas do jogo nos mesmos
tamanhos e parâmetros da tabela 0.2 (sempre as duas de computador; as de tablet e retrato só
nas Etapas 3 e 9), lado a lado com as da referência (nomes
`etapa-N-<nome>.png`, em `/tmp/passeio-capturas/`, fora do repositório). Só segue com o “ok” do
Diego. Se o executor não consegue ver imagens, ele diz isso e pede ao Diego que olhe.

---

## 1. Pesquisa: bases e bibliotecas

| Opção | O que oferece | Custo | Veredito |
|---|---|---|---|
| **three.js** (`three`, MIT) | WebGL, luzes, sombras, geometrias prontas, `RoundedBoxGeometry`, `mergeGeometries`, `Raycaster` | +146 KB compactado | **Escolhido** |
| React Three Fiber + drei | three.js em componentes React | +React na página, outra forma de pensar; os jogos do Rael são JS puro | Não usar |
| Motor de física (cannon-es, Rapier) | Colisão e gravidade reais | Peso, imprevisibilidade (carro capotando) | Não usar: o carro anda em trilho e os pulos são curvas prontas |
| Modelos glTF prontos (Kenney, Quaternius, Sketchfab) | Carros e casas detalhados | Download, licença, peso, estilo misturado | Não usar: primitivas dão o estilo de brinquedo e não têm licença de arte |
| Modelos de projeto do GitHub (templates Vite + three) | Estrutura inicial | Trazem ferramentas que o projeto já tem | Não usar |
| Exemplos oficiais (threejs.org/examples) | Trechos de sombra, raycast, merge | — | Consultar; anotar origem se copiar trecho |
| `rael/meu-primeiro-labirinto/` | Semáforo com contagem, ponte com alavanca, chave e portão, ajuda após tentativas, falas | Já existe | **Reaproveitar a ideia e as falas** (o Rael já conhece) |
| `rael/corrida-3d/` | Estrutura de tela: convite com 3 dificuldades, pausa, roteiro do adulto, opções DEV por URL, separação regras × desenho | Já existe | **Copiar a estrutura** |

**Licença do three.js:** MIT. Copiar `node_modules/three/LICENSE` para
`rael/passeio-na-cidade/LICENSE-three.txt` (mesmo padrão dos `LICENSE-*.txt` da Corrida 3D).

**CSP:** o three.js não usa `eval` nem carrega nada de fora; `CanvasTexture` não usa `img-src`.
A CSP proposta na S02 (`script-src 'self'`) serve. Conferir com `scripts/conferir-paginas.mjs`
na Etapa 9.

---

## 2. Mecânica fechada

### 2.1 Identidade

| Campo | Decisão |
|---|---|
| Nome visível | **Passeio na Cidade** |
| Pasta | `rael/passeio-na-cidade/` |
| ID da atividade | `passeio-na-cidade` |
| Rota Vite | `'rael-passeio-na-cidade': 'rael/passeio-na-cidade/index.html'` |
| Cartão | Depois da Corrida 3D em `rael/index.html`, figura `/figuras/carro.svg` |
| Tecnologia | HTML/CSS/JS, módulos ES, three.js 0.187.0 |
| Conclusão | Chegar à garagem depois da última missão |
| Recompensa | Figurinha comum a cada passeio concluído (com ou sem ajuda) + conquistas (2.8) |

### 2.2 A cidade (mapa fixo)

Mesmas medidas da referência. Unidade: 1 = 1 metro de brinquedo.

```
                 ALTO DA TELA = SUL (+z)      a câmera fica ao norte, olhando para o sul
   ┌───────────────────────────────────────────────────────────────┐
   │  PARQUE        blocos 1 2 3 4 5 + dino        [GARAGEM] (x=0)  │  z 17 … 44
   │  ─────cerca─────────────[PORTÃO]─────────────cerca─────        │  z ≈ 19,2
   │  ~~~~~~~~~~~~~~~~~~~ RIO ~~~~~[PONTE]~~~~~~~~~~~~~~~~~~~~~~~   │  z 12 … 17
   │   casa 1  casa 2  casa 3  │alavanca│ casa 4  casa 5  prédio    │  z 0 … 12 (portas para a câmera)
   │  ═════════════════════════╪[SINAL]═╪═══════════════════════    │  rua z = 0
   │   casas e prédios         │  x=0   │  casas e prédios          │  z -22 … 0
   │  ═════════════════════════╪════════╪═══════════════════════    │  rua z = -22
   │   casas e prédios         │        │  casas e prédios          │  z -44 … -22
   └───────────────────────────────────────────────────────────────┘
     ESQUERDA DA TELA = LESTE (+x)               DIREITA DA TELA = OESTE (−x)
     Ruas norte-sul em x = 22, 0, −22. Ruas leste-oeste em z = 0 e z = −22.
     Só a rua x = 0 atravessa o rio (pela ponte) e segue até a garagem.
```

- **Casas numeradas 1 a 5** ficam na fileira entre a rua z = 0 e o rio, com a porta virada para a
  câmera, e os números crescem da esquerda para a direita **na tela**. Cada uma tem placa na
  porta e **placa flutuante** (sprite, sempre de frente para a câmera).
- **Fileiras entre a câmera e o carro** (lado norte das ruas leste-oeste) só têm casas baixas,
  nunca prédios, para não tampar a rua.
- **Balões:** quatro pontos fixos de balão (vermelho, azul, amarelo, verde) nas calçadas,
  **entre** casas, nunca na frente de uma porta numerada. Em cada passeio só aparecem os balões
  da missão e, no Médio e no Difícil, 1 a 2 de outras cores como alternativa.
- **Chave** (só no Difícil): flutua girando sobre a calçada de uma rua da cidade.
- **Semáforo:** no cruzamento (x = 0, z = 0), canto noroeste, de frente para quem vem do norte.
- **Garagem:** fim da rua do parque, com a porta virada para a câmera.

### 2.3 Direções da tela e movimento

**Direções.** Como a câmera nunca gira, cada seta é sempre a mesma direção no mundo:

| Seta | Direção no mundo | Vetor `(dx, dz)` |
|---|---|---|
| ▲ cima | sul | `(0, +1)` |
| ▼ baixo | norte | `(0, −1)` |
| ◀ esquerda | leste | `(+1, 0)` |
| ▶ direita | oeste | `(−1, 0)` |

Isso fica numa constante `DIRECOES_DA_TELA` em `mapa.js`, com teste. **Não deduzir de cabeça:**
com a câmera olhando para o sul, o leste aparece à esquerda.

**Movimento (regras do `jogo.js`):**

1. As ruas formam um **grafo**: nós nos cruzamentos e pontas de rua; arestas nos trechos.
   O `mapa.js` também tem **nós de passagem** (largada, cabeceiras da ponte, entrada do parque):
   só duas saídas, em linha reta (`ehNoDePassagem`). O carro **não para** neles sozinho, a curva
   e o “vire no próximo” atravessam esses nós e as setas mostram as saídas do próximo cruzamento
   (`proximoNoDeDecisao`). As paradas da regra 5 entram como condição própria no `jogo.js`
   (“parar aqui se…”), **nunca** criando nó novo no meio da rua.
2. Parado num nó, um toque numa seta faz o carro seguir pela aresta naquela direção. Se não há
   rua daquele lado, a seta fica **apagada** (desabilitada) e, se tocada assim mesmo (teclado), o
   carro dá uma balançadinha no lugar e toca o som `clique`. Nunca é erro.
3. O carro anda numa velocidade calma (Fácil 4 m/s, Médio 4,5 m/s, Difícil 5 m/s), com 0,4 s
   para acelerar e frear. Ao chegar no próximo nó, **para sozinho**, exceto se a seta da mesma
   direção estiver segura (dedo em cima ou tecla apertada): aí continua reto.
4. No meio de um trecho, a seta oposta faz meia-volta. Setas laterais no meio do trecho ficam
   guardadas e valem no próximo cruzamento (“vire no próximo”). Se a seta oposta vem **durante
   uma curva** (esquina ou outra meia-volta), a meia-volta fica guardada e acontece quando a
   curva termina. A meia-volta sai do zero e anda a 40% da velocidade enquanto faz o U.
5. **Paradas automáticas no trecho:** o carro para sozinho no ponto de um alvo **do tipo da
   missão atual** (qualquer balão se a missão é balão; qualquer casa numerada se é casa), na
   linha de pare do semáforo quando não está verde, e na cabeceira da ponte quando ela está
   levantada. **Alvo errado só para o carro quando ele está indo para o lado contrário do
   caminho mais curto até o alvo certo:** quem dirige para o lado certo passa pelas outras casas
   e balões sem parar (as casas 1, 2 e 3 ficam em fila; sem isso, ir até a casa 1 contava duas
   “tentativas” e ligava a ajuda sem a criança errar nada).
6. O carro anda pela **faixa da direita**, a 1,1 m do eixo da rua. Lado direito =
   `frente × cima` = `(−dz, dx)` (teste). Nas esquinas, o desenho faz um arco de raio 1,5 m; as
   regras continuam no grafo.
7. Rotação do modelo do carro (a frente do modelo é −z): `rotation.y = atan2(−dx, −dz)` (teste).

### 2.4 Missões

| Missão | Fala inicial | Como cumpre | Figura no painel |
|---|---|---|---|
| **Balão** | “Pega o balão vermelho!” | Parar no balão da cor pedida. O balão voa até a antena e vai junto até o fim do passeio. | Balão em CSS na cor (círculo + fio) |
| **Casa** | “Vai até a casa número três!” | Parar na frente da casa. A porta abre, um “toc, toc”, a placa pula. | `casa.svg` + número grande |
| **Balão para a casa** (Difícil) | “Leve o balão azul para a casa número dois!” | Pegar o balão e depois ir à casa; o balão sai da antena e fica na porta. | Balão + número |
| **Ponte** | “A ponte está levantada! Toque na alavanca vermelha para baixar.” | Tocar na alavanca (3D) **ou** no botão grande “Baixar a ponte” que aparece quando o carro está perto. A ponte desce com quique. | `labirinto/ponte.svg` |
| **Chave e portão** (Difícil) | “O portão do parque está trancado. Vamos achar a chave!” | Passar pela chave (ela voa e gira em volta do carro); chegar ao portão: o cadeado pula, as folhas giram. | `chave.svg` |
| **Pulos do dino** | “Ajude o dino a pular! Toque no bloco número um.” | Tocar os blocos em ordem (1-2-3 no Fácil; 1 a 5 nos outros). Cada toque certo é um pulo fofinho e o número falado. Tocar 1, 2, 3, 4, 5 também como botões DOM grandes. | `dinossauro.svg` |
| **Garagem** (sempre a última) | “Agora leve o carrinho para a garagem!” | Chegar à garagem: a porta sobe, o carro entra, confete. | `casa.svg` |

**Semáforo não é missão, é parte do caminho.** Se o carro chega com o sinal vermelho ou
amarelo, ele para na linha de pare e a voz conta: “Sinal vermelho! Vamos esperar. Um… dois…
três… Verde! Pode ir!”. O vermelho nunca dura mais de 3 s depois que o carro para (o tempo
restante é limitado). A criança não precisa fazer nada; não existe “furar o sinal”.

### 2.5 Passeios por nível

| Nível (botão) | Missões, nesta ordem de blocos | Ponte | Portão | Números das casas |
|---|---|---|---|---|
| ⭐ **Passeio curto** | balão → casa → pulos (1-2-3) → garagem | já abaixada | aberto | 1 a 3 |
| ⭐⭐ **Passeio médio** | balão → casa → **ponte** → pulos (1 a 5) → garagem | levantada | aberto | 1 a 5 |
| ⭐⭐⭐ **Passeio longo** | [balão, casa, balão para a casa, chave] em ordem sorteada → **ponte** → **portão** → pulos (1 a 5) → garagem | levantada | trancado | 1 a 5 |

Regras do gerador `montarPasseio(nivel, sortear)` (puro, testado com 1.000 sementes por nível):

- Missões da cidade primeiro; depois ponte (se levantada), portão (se trancado), pulos, garagem.
  É o que a geografia exige: o parque fica do outro lado do rio.
- Nunca duas missões seguidas iguais; nunca a mesma cor ou o mesmo número duas vezes no passeio.
- Alternativas de distração: Fácil 0 (só o balão pedido aparece), Médio 1, Longo 2.
- Botão em destaque ao abrir o convite: `nivelDaEtapa()` → `facil` = curto, `normal` = médio,
  `esperto` = longo. A criança (ou o adulto) pode tocar em qualquer um.
- Duração-alvo (seção 5.0 do MELHORIAS): 2 a 5 minutos. Medir na validação; não virar limite.

### 2.6 Erro, ajuda e inatividade (seção 5.0)

- **Alvo errado** (balão de outra cor, casa de outro número, bloco fora de ordem): som `erro`
  baixinho, o alvo errado faz um “não” com a cabeça (balanço) e a voz diz qual era e repete o
  pedido: “Esse balão é azul. Procura o balão vermelho!”. Conta uma tentativa.
- **Depois de 2 tentativas na mesma missão:** demonstração. Aparece uma **trilha de setas verdes
  no asfalto** do carro até o alvo (caminho mais curto no grafo), a seta certa pisca, o alvo pulsa.
  Nos pulos, o bloco certo brilha. A missão segue normalmente; ajuda nunca tira nada.
- **Parado 12 s sem tocar em nada:** repete a fala da missão uma vez. Mais 12 s: mostra a trilha.
  Não conta tentativa. Pausado não conta.
- **Botão 🔊 Repetir** sempre visível. Repetir não conta tentativa.
- **Modo acompanhado:** quando não há voz, o roteiro aparece na tela para o adulto ler (mesmo
  padrão `roteiro`/`roteiro-fala` da Corrida 3D).

### 2.7 Fluxo de telas

1. **Convite:** figura do carro, título, frase “Vamos passear na cidade!”, três botões de passeio
   (⭐ curto, ⭐⭐ médio, ⭐⭐⭐ longo) e a faixa de conquistas da atividade (`conquistasDaAtividade`).
   O primeiro toque chama `preparar()` da fala.
2. **Sobrevoo:** 2,5 s da vista geral descendo até o carro, com “Bi-bi! Vamos passear!”. Um toque
   pula. Com “reduzir movimento”, corta direto.
3. **Passeio:** missões, uma de cada vez. Painel: 🔊 repetir, cartão da missão atual, contagem
   de missões como bolinhas (●●○○), ⏸ pausa. Embaixo: quatro setas e o botão **Buzina**
   (“bi-bi”, o carro dá um pulinho; só diversão, não interfere em nada).
4. **Garagem:** porta sobe, carro entra, `lancarConfete()`, som `vitoria`, fala de fim,
   `registrarRodada`.
5. **Fim:** figurinha, conquistas novas (`anunciarConquistas`), botões **🚗 Passear de novo**
   (mesmo nível, missões novas), **⭐ Trocar passeio**, **🏙️ Passear livre** (cidade sem missões,
   todos os brinquedos funcionando, sair quando quiser; não dá figurinha), **🏠 Início**.

### 2.8 Álbum e conquistas

- Nova entrada em `ATIVIDADES_DESCOBERTAS`:
  `{ id: 'passeio-na-cidade', nome: 'Passeio na Cidade', figura: 'carro', estreia: 'Primeiro passeio', fa: 'Motorista da cidade' }`.
  Isso cria sozinho “Primeiro passeio” (1 rodada) e “Motorista da cidade” (10 rodadas).
- **Atenção:** a conquista geral “Explorador de brincadeiras” usa
  `ATIVIDADES_DESCOBERTAS.length` como meta, então a meta sobe de 11 para 12. Quem já ganhou
  continua com ela (conquista nunca se perde). Registrar isso no texto do commit.
- Conquistas próprias, acumuladas, nunca por rapidez ou acerto de primeira. Elas medem marcas
  guardadas por `acumularFeitos` (novo `acumularPasseio`, no mesmo molde de `acumularLabirinto`):

| id | Nome | Meta | Mede | Figura |
|---|---|---|---|---|
| `cidade-baloes` | Pegador de balões | 10 | balões pegos, somados | `cidade/balao.svg` (novo, OpenMoji 1F388) |
| `cidade-carteiro` | Carteiro da cidade | 5 | números de casa **diferentes** já visitados | `casa.svg` |
| `cidade-ponte` | Abre-ponte | 1 | passeios em que baixou a ponte | `labirinto/ponte.svg` |
| `cidade-chave` | Chave do parque | 1 | passeios em que abriu o portão com a chave | `chave.svg` |
| `cidade-dino` | Amigo do dino | 5 | passeios com os pulos do dino completos | `dinossauro.svg` |

- `registrarRodada('passeio-na-cidade', { feitos: { baloes: n, casas: [3, 5], ponte: true, portao: false, pulos: true } })`,
  **só** ao chegar na garagem. O Passeio livre não registra nada.

### 2.9 Jogar no computador (D2)

O Rael joga no computador. Isso muda o seguinte em relação a um jogo de tablet:

| Assunto | Decisão |
|---|---|
| Tela | Paisagem larga (16:9) é o alvo. Capturas de aceite em **1366×768** e **1920×1080**. O canvas ocupa a janela inteira; painel e controles ficam **por cima** do canvas, nos cantos, sem roubar altura da cidade. |
| Tela cheia | Botão **⛶ Tela cheia** no painel (Fullscreen API em `document.documentElement`; o botão some se a API não existir). `Esc` sai, como sempre no navegador. O jogo continua certo dentro e fora da tela cheia. |
| Teclado | **Setas** e **W A S D** dirigem (segurar = seguir reto nos cruzamentos). **Espaço** ou **B** = buzina. **R** = repetir a fala. **P** = pausa. **1 a 5** = tocar no bloco com aquele número (pulos do dino). Nenhuma tecla é obrigatória: tudo também se faz com o mouse. |
| Mouse | As setas da tela respondem a clique e a botão segurado. Alavanca, blocos e balões são clicáveis. **Ao passar o mouse** sobre algo clicável, o cursor vira mãozinha e a peça ganha um brilho leve (`emissive`). A roda do mouse **não** faz zoom (a câmera é fixa de propósito). |
| Setas da tela | Canto inferior direito, em cruz, 80×80 px cada, com a letra da tecla pequena embaixo (para o adulto). Buzina no canto inferior esquerdo. |
| Desempenho | Meta: **60 qps** no computador do Rael. `devicePixelRatio` até 2, mas a área desenhada é limitada a 2560 px de largura (monitor grande com tela Retina pesa muito). A qualidade econômica automática continua valendo (computador com placa de vídeo integrada antiga). |
| Toque | Continua funcionando (tablet e celular), sem prioridade nos testes. |
| Foco | O canvas recebe o foco ao começar o passeio, para as setas do teclado não rolarem a página; `preventDefault` nas teclas do jogo só enquanto o passeio está ativo. |

---

## 3. Arquitetura

### 3.1 Arquivos

```
rael/passeio-na-cidade/
  index.html              convite, tela do passeio, tela de fim (mesmo esqueleto da Corrida 3D)
  passeio-na-cidade.css   layout das telas, painel, setas, botões; nada do 3D
  LICENSE-three.txt       cópia de node_modules/three/LICENSE
  mapa.js        PURO   criarMapa(definicao), MAPA, ruas, nós, arestas, quadras, lotes, alvos,
                         limitesDoMapa(), DIRECOES_DA_TELA, caminhoMaisCurto()
  missoes.js     PURO   catálogo de missões, montarPasseio(), falas de cada missão
  jogo.js        PURO   estado + avancarPasseio(estado, dt, entrada) → { estado, eventos }
  animacoes.js   PURO   puloFofinho, moleDeChegada, suavizar, arco de esquina, poseDoCarro()
  tela.js                cola tudo: DOM, entrada, fala, sons, laço, registrarRodada
  cena/
    materiais.js         COR, cache de materiais, CanvasTexture (número, listras, halo)
    pecas.js             as fábricas da referência, cada uma devolvendo um Group
    cidade.js            montarCidade(mapa) → { setores, dinamicos }; junta a parte parada por setor
    camera.js            posicionarCamera(), sobrevoo, regra de largura por proporção
    renderizador.js      criarRenderizador(canvas, { qualidade }); laço, resize, contexto perdido
    sincronizar.js       lê o estado do jogo.js e move/anima as peças a cada quadro
tests/passeio-na-cidade.test.js   mapa, missões, jogo e animações (ambiente node, sem WebGL)
public/figuras/cidade/balao.svg   OpenMoji 1F388 (+ linha no LICENCA.txt)
```

**Regra de ouro:** os arquivos PUROS não importam `three` nem tocam no DOM. Toda regra (onde o
carro está, qual missão, se a ponte está baixa) mora no `jogo.js`. A `cena/` só desenha o estado.
Assim os testes rodam no Node, como na Corrida 3D.

### 3.2 Estado do jogo (forma sugerida)

```js
{
  nivel: 'curto' | 'medio' | 'longo' | 'livre',
  missoes: [{ tipo: 'balao', cor: 'vermelho' }, { tipo: 'casa', numero: 3 }, …],
  indiceMissao: 0,
  tentativas: 0,              // da missão atual; zera ao trocar de missão
  ajudaVisivel: false,
  carro: { no: 'x0z0' | null, trecho: { de, para, distancia } | null, direcao: 'sul', velocidade: 0, pedido: null },
  semaforo: { cor: 'vermelho', tempo: 0 },
  ponte: { baixa: false, progresso: 0 },   // progresso só para a animação
  portao: { aberto: false, comChave: false },
  baloesNoCarro: ['vermelho'],
  blocos: { proximo: 1 },
  feitos: { baloes: 0, casas: [], ponte: false, portao: false, pulos: false },
  inativo: 0,
  concluido: false,
}
```

Eventos devolvidos por `avancarPasseio` (a tela reage a eles: fala, som, animação):
`partiu`, `chegouNoCruzamento`, `semRua`, `paradaNoAlvo`, `alvoCerto`, `alvoErrado`,
`mostrarAjuda`, `esperandoSinal`, `sinalVerde`, `ponteLevantada`, `ponteBaixou`, `pegouChave`,
`portaoAbriu`, `puloCerto`, `puloErrado`, `missaoCumprida`, `passeioConcluido`, `inatividade`.

Entradas: `{ seta: 'cima'|'baixo'|'esquerda'|'direita'|null, segurando: boolean, tocou: idDoAlvo|null }`.

### 3.3 Desenho e desempenho

- **Juntar a cidade parada.** Depois de montar ruas, calçadas, casas, prédios, árvores, postes
  e cercas num `Group`, chamar `updateMatrixWorld(true)`, percorrer as malhas, agrupar por
  `material` + `castShadow`, aplicar `matrixWorld` numa cópia da geometria, converter tudo para
  não indexado (`geometria.index ? geometria.toNonIndexed() : geometria`; `ExtrudeGeometry` não é
  indexada e o `mergeGeometries` exige igualdade) e juntar com `mergeGeometries` de
  `three/addons/utils/BufferGeometryUtils.js`. Sprites (placas) e tudo que anima ficam separados.
  **Juntar por setor, não numa malha única** (regra 2 da Etapa 2): cada quadra é um setor, e o
  rio, a ponte e o parque são setores próprios. Assim o three.js deixa de desenhar o setor fora
  da câmera (o descarte usa a esfera envolvente de cada malha), e o custo por quadro depende do
  que aparece na tela, não do tamanho da cidade. É o que permite crescer a cidade depois.
- **Orçamento por quadro** (medido com `renderer.info.render` no modo `?medir`): **≤ 150
  chamadas de desenho** e **≤ 150 mil triângulos**. A referência faz ~1.000 chamadas e ~80 mil
  triângulos: o merge resolve.
- **Qualidade:** `alta` = sombra 2048, `devicePixelRatio` até 2, luz pontual do semáforo;
  `economica` = sombra 1024, `devicePixelRatio` até 1,25, sem luz pontual (a mancha no chão
  continua). **Automático:** média dos primeiros 3 s de passeio acima de 24 ms por quadro → troca
  para econômica e não volta. DEV: `?qualidade=alta|economica`.
- **Câmera da sombra** acompanha o foco da câmera (como na referência), com caixa de ±30 m.
- **Parar de desenhar** com a pausa, na tela de fim e com `document.hidden`
  (`renderer.setAnimationLoop(null)`).
- **Sem WebGL** (`WebGLRenderingContext` ausente ou `getContext` falhou): mensagem amigável
  “Este aparelho não consegue mostrar a cidade em 3D.” + botão Início. Nunca tela branca.
  **Contexto perdido** (`webglcontextlost`): pausa e tenta restaurar; se não voltar, a mesma
  mensagem.
- **Toque em 3D:** `Raycaster` só contra uma lista de alvos tocáveis, cada um com uma esfera
  invisível maior (raio ≥ 1,2 m) para o dedo de criança acertar.
- **Menos movimento** (`prefers-reduced-motion`): sem sobrevoo, pulos com 30% da altura, sem
  balanço de balões; ponte e portão ainda se movem (é informação), mas sem quique.

### 3.4 Opções de inspeção (só em DEV, como na Corrida 3D)

Lidas com `import.meta.env.DEV ? new URLSearchParams(location.search) : null`; ausentes do build:

| Parâmetro | Efeito |
|---|---|
| `?vista=jogo\|geral\|perto\|ponte\|parque` | Câmera das capturas da seção 0.2 |
| `?parado&tempo=s` | Congela num instante e marca `document.documentElement.dataset.pronto = '1'` depois do primeiro quadro (para o `capturar.mjs`) |
| `?nivel=curto\|medio\|longo\|livre` | Pula o convite |
| `?missao=balao\|casa\|ponte\|chave\|pulos\|garagem` | Começa direto naquela missão, com o carro perto (nos pulos, já estacionado no parque) |
| `?dino=n.f` | Dino no meio do pulo do bloco n para o n+1 (fração f); `?dino=3.5` = captura `parque` |
| `?ponte=0..1&portao=0..1&sinal=cor` | Igual à referência |
| `?qualidade=alta\|economica` | Força a qualidade |
| `?medir` | Mostra no canto: quadros por segundo, chamadas, triângulos |
| `?semwebgl` | Simula aparelho sem WebGL |
| `?mapa=grande` | Monta a cidade de teste `DEFINICAO_GRANDE` (8×6 quadras) para conferir que a cena só lê o mapa (Etapa 2) |

---

## 4. Protocolo do executor

1. **Branch:** `p17-passeio-na-cidade`, criada a partir de `main`. **Nunca** mesclar em `main`
   sem o Diego: o Netlify publica cada push em `main` na hora.
2. **Um commit por etapa**, mensagem em pt-BR começando com `Passeio na Cidade — Etapa N:`.
3. **Comandos** (os scripts do `package.json` já usam os binários locais; o `:` no nome da pasta
   quebra o `PATH`, então **não** chamar `vite`, `vitest` ou `tsc` soltos nem com `npx`):
   `npm test`, `npm run typecheck`, `npm run build`, `npm run dev`.
4. **Ao terminar cada etapa:** `npm test && npm run typecheck && npm run build` sem erro; console
   do navegador sem erro nem aviso novo; capturas quando a etapa pedir (0.5).
5. **Arquivos permitidos:** só os listados em cada etapa. Precisando mexer em outro, parar e
   perguntar.
6. **Copiar da referência, não reinventar.** Se uma peça precisar mudar (ex.: o carro), mudar
   primeiro na referência, tirar captura, aprovar, e só então levar ao jogo.
7. **Nunca** baixar modelo, textura, imagem, som ou fonte de fora. Única exceção prevista: o SVG
   do balão do OpenMoji na Etapa 8, com atribuição.
8. Não registrar dados pessoais novos; nada de rede além do próprio site.

---

## 5. Etapas

### Fase A — Protótipo que já encanta (Etapas 0 a 4) → validação com o Rael

#### Etapa 0 — Preparação

**Arquivos:** `package.json`, `package-lock.json`, `rael/passeio-na-cidade/LICENSE-three.txt`.

1. Criar a branch `p17-passeio-na-cidade`.
2. `npm install three@0.187.0 --save-exact` (entra em `dependencies`).
3. Copiar `node_modules/three/LICENSE` para `rael/passeio-na-cidade/LICENSE-three.txt`.
4. `npm run dev` e abrir a referência
   (`http://localhost:5173/docs/planos/passeio-na-cidade-referencia/`). Ela deve animar.
5. Rodar o `capturar.mjs` na referência com os parâmetros de `jogo-paisagem` e conferir que a
   imagem bate com `capturas/jogo-paisagem.png` (confere que a máquina do executor desenha igual).

**Aceite:**
- [x] `three` em `dependencies` com versão exata `0.187.0`.
- [x] Referência abre e anima no `npm run dev`, sem erro no console.
- [x] Captura da referência igual (ou visualmente idêntica) à `jogo-paisagem.png`.
- [x] `npm test`, `npm run typecheck`, `npm run build` passam.

> **Prompt:** “Execute a Etapa 0 de `docs/planos/PLANO-PASSEIO-NA-CIDADE.md`. Leia antes as seções
> 0 e 4. Não crie o jogo ainda. Ao fim, mostre a saída do `capturar.mjs` e dos três comandos.”

#### Etapa 1 — Página, renderizador e cartão

**Arquivos:** `rael/passeio-na-cidade/index.html`, `passeio-na-cidade.css`, `tela.js`,
`cena/renderizador.js`, `cena/materiais.js`, `vite.config.ts`, `rael/index.html`.

1. `index.html` a partir do da Corrida 3D: mesmas folhas de estilo compartilhadas, `pwa.js`,
   cabeçalho, as três telas (`tela-convite`, `tela-passeio`, `tela-fim`), painel com 🔊, cartão
   de missão, bolinhas de progresso, ⏸, roteiro do adulto, contêiner do `<canvas>`, setas
   ▲▼◀▶ e Buzina, pausa e retorno `aria-live`. Textos da seção 2.7.
2. Layout pensado para o computador (2.9): canvas ocupando a janela inteira; painel por cima,
   no alto; setas em cruz no canto inferior direito (80 px); Buzina no canto inferior esquerdo;
   botão ⛶ Tela cheia no painel. No retrato (celular), setas em cruz no centro de baixo. Botões
   ≥ 72 px, `touch-action: none` no canvas e nas setas.
3. `cena/renderizador.js`: cria o `WebGLRenderer` com as opções da referência, céu, névoa,
   hemisfério e sol; trata redimensionamento (`ResizeObserver` no contêiner), `devicePixelRatio`
   por qualidade, `setAnimationLoop`, `visibilitychange`, contexto perdido, falta de WebGL.
4. `cena/materiais.js`: `COR`, `material()`, `texturaDeNumero`, `texturaDeListras`,
   `texturaDeHalo`, copiados da referência; `texturaDeNumero` espera a fonte Fredoka One local.
5. Entrada no `vite.config.ts` e cartão em `rael/index.html` depois da Corrida 3D.
6. Convite → toque num passeio → tela do passeio com chão de grama e céu.

**Aceite:**
- [x] Página abre pelo cartão; convite com três botões; o botão em destaque segue `nivelDaEtapa`.
- [x] Tela do passeio mostra o céu e o chão, sem erro no console, em 1366×768, 1920×1080,
  1180×820 e 400×760.
- [ ] Tela cheia entra e sai sem distorcer a imagem.
- [ ] Girar o aparelho ou redimensionar não distorce a imagem.
- [x] `?semwebgl` mostra a mensagem amigável.
- [x] Pausa e troca de aba param o laço (conferir com `?medir`: quadros param de contar).
  Revisão (2026-11-28): o contexto WebGL perdido por mais de 3 s e depois restaurado deixava o
  jogo preso sem pausa; corrigido para voltar à pausa. Tela cheia e girar o aparelho ficam para
  conferir à mão (o Chrome sem janela não testa isso).

> **Prompt:** “Execute a Etapa 1 do plano. Copie a estrutura de tela de `rael/corrida-3d/` e o
> visual de luz/céu de `docs/planos/passeio-na-cidade-referencia/cena.js`. Sem cidade ainda.”

#### Etapa 2 — A cidade a partir do mapa ⟶ portão de captura

**Arquivos:** `mapa.js`, `cena/pecas.js`, `cena/cidade.js`, `cena/camera.js`,
`tests/passeio-na-cidade.test.js`, `tela.js`.

1. `mapa.js` (puro): constantes de rua e rio da referência; lista **explícita** de lotes e
   construções (tipo, posição, largura, número, toldo, cores fixas), árvores, postes, pontos de
   balão, chave, semáforo, alavanca, ponte, portão, blocos, garagem. Gerar essa lista uma vez a
   partir da referência (mesma semente 7) e congelar no arquivo; ajustar as regras de 0.3
   (distância de 2,5 m dos alvos). Grafo de ruas com nós e arestas; `DIRECOES_DA_TELA`;
   `caminhoMaisCurto(de, para)` (busca em largura).
2. `cena/pecas.js`: as fábricas da referência, idênticas, recebendo cores e medidas por
   parâmetro em vez de sortear.
3. `cena/cidade.js`: monta tudo do `mapa.js`, junta a parte parada (3.3), devolve as peças vivas
   (semáforo, ponte, alavanca, portão, balões, chave, blocos, dino, garagem, placas).
4. `cena/camera.js`: regra da referência (FOV 30, direção `(0, 27, −23)` normalizada,
   distância = a maior entre a de 27 m de largura (17 m em retrato) e a de 19 m de altura no
   foco), mais as vistas DEV. Teste puro da função de distância para 16:9, 4:3 e retrato.
5. Testes do mapa:
   - todo nó alcança todos os outros (grafo conexo);
   - todo alvo fica numa aresta que existe, do lado da calçada, e é alcançável do nó de largada;
   - nenhuma construção invade rua ou calçada (retângulos não se sobrepõem);
   - as casas 1 a 5 ficam na fileira de frente para a câmera, em ordem crescente na tela
     (x decrescente);
   - nada com mais de 1 m de altura a menos de 2,5 m de um alvo;
   - `DIRECOES_DA_TELA` bate com a tabela 2.3;
   - `caminhoMaisCurto` acha o caminho da largada até a garagem passando pela ponte;
   - **os mesmos testes acima, rodados também com `criarMapa(DEFINICAO_GRANDE)`** (regras 1 e 3
     abaixo): grafo conexo, nenhum lote em cima de rua ou calçada, lado da câmera só com casa
     baixa, `limitesDoMapa()` contém todas as ruas e lotes.

**Regras para a cidade poder crescer depois** (decididas pelo Diego em 2026-11-28). Valem já
nesta etapa: custam quase nada agora e evitam 2 a 3 dias de retrabalho se a cidade dobrar de
tamanho. A cidade de hoje continua exatamente a da referência.

1. **Nenhuma posição solta em `cena/`.** Toda posição no mundo vem do `mapa.js`: ruas, lotes,
   rio, ponte, parque, garagem, alvos, e também o tamanho do chão, da água e dos muros (a
   referência usa `LIMITE * 2 + 40`; no jogo isso sai de `limitesDoMapa()` mais uma margem).
   Medidas *de dentro* das peças (altura da parede, raio da roda, beiral) ficam em
   `cena/pecas.js`, como na referência. O `mapa.js` exporta `criarMapa(definicao)` e
   `MAPA = criarMapa(DEFINICAO_DA_CIDADE)`; a definição traz `ruasX`, `ruasZ`, `limite`, rio,
   ponte, parque, garagem e a lista de lotes. Exporta também `DEFINICAO_GRANDE` (8×6 quadras,
   mesmo rio, ponte e parque esticados), usada só por testes e por `?mapa=grande`.
2. **Juntar a parte parada por setor** (seção 3.3): uma malha por material **em cada quadra**;
   rio, ponte e parque são setores próprios. Nada de uma malha única para a cidade toda.
3. **Lotes calculados a partir das ruas.** As quadras e os lotes saem de uma função pura do
   mapa (a mesma conta de `montarQuarteiroes()` da referência: entre ruas vizinhas, descontando
   rua e calçada). O **conteúdo** de cada lote da cidade de hoje continua numa lista explícita
   e congelada (item 1 acima), para a arte aprovada não mudar. Lote **sem** entrada na lista
   recebe o preenchimento padrão, determinístico (semente fixa): casa baixa no lado da câmera
   (norte da rua), casa ou prédio no outro lado, árvores e postes nas mesmas regras de
   distância da referência. Hoje todo lote tem entrada; o padrão só aparece numa cidade maior.
4. **Vista geral e sobrevoo calculados a partir dos limites do mapa.** `cena/camera.js` recebe
   `limitesDoMapa()` e acha foco e distância para caber a cidade inteira; nada de
   `foco.set(0, 0, 4)` e `(0, 52, −40)` fixos. O sobrevoo da Etapa 4 usa a mesma função.
   Para a cidade de hoje, o resultado tem que ficar visualmente igual a `geral.png`.

**Aceite:**
- [x] `?parado&vista=geral` lado a lado com `geral.png`: mesma cidade, mesmos números, mesmas
  cores. Diferenças só nas correções de 0.3.
- [x] `?medir` em `vista=jogo`: ≤ 150 chamadas de desenho, ≤ 150 mil triângulos.
- [x] Todos os testes novos passam, inclusive os rodados com `DEFINICAO_GRANDE`.
- [x] **Regras de crescimento:** `grep` por números de posição em `cena/` (ex.: `22`, `44`,
  `RIO`, `LIMITE`) não acha nada além de medidas de peça; `?mapa=grande&vista=geral` monta a
  cidade de 8×6 quadras sem erro no console; em `?mapa=grande&medir`, na `vista=jogo`, as
  chamadas e os triângulos ficam **dentro do mesmo orçamento** (prova de que o descarte por
  setor funciona).
- [x] **Portão:** capturas `etapa-2-geral.png` e `etapa-2-jogo-computador-1366.png` aprovadas
  pelo Diego.

> **Prompt:** “Execute a Etapa 2. Antes, abra a referência e as capturas. O mapa deve ser dados
> explícitos em `mapa.js`; a cena só lê o mapa. Siga as quatro regras para a cidade poder
> crescer (posições só no mapa, malhas por setor, lotes calculados das ruas, vista geral pelos
> limites) e confira com `?mapa=grande`. Pare no portão de captura.”

#### Etapa 3 — Carrinho dirigível e câmera que segue ⟶ portão de captura

**Arquivos:** `jogo.js`, `animacoes.js`, `cena/sincronizar.js`, `tela.js`, `cena/pecas.js`
(só se precisar expor rodas e corpo), testes.

1. `animacoes.js`: `puloFofinho` e `moleDeChegada` da referência; `suavizar(atual, alvo, dt, k)`
   (`1 − exp(−k·dt)`); `poseDoCarro(estado, mapa)` → `{ x, z, rotacaoY }` com faixa da direita e
   arco de esquina.
2. `jogo.js`: estado do carro e regras 1 a 7 de 2.3 (sem missões ainda).
3. Entrada: teclado (setas e WASD, segurar = seguir reto), setas DOM com mouse e toque
   (pointerdown/pointerup, “segurando”), setas apagadas quando não há rua; teclas da tabela 2.9.
4. `sincronizar.js`: posição e rotação do carro, rodas girando pela distância andada, corpo
   inclinando de leve nas curvas (máx. 6°), câmera seguindo com `suavizar` (k = 4), sombra
   acompanhando.
5. Buzina: som novo `buzina` em `shared/sons.js` (duas notas `square` curtas, volume ≤ 0,1) e
   pulinho do carro (`puloFofinho` com 0,7 m).
6. Testes: direções, lado direito, rotação, parar no cruzamento, seguir reto segurando,
   meia-volta, seta sem rua não move, `poseDoCarro` contínua (sem salto) ao passar pela esquina.

**Aceite:**
- [x] Dá para ir a qualquer rua da cidade só com as setas; o carro nunca sai da rua.
- [x] Setas sem rua ficam apagadas; nenhuma ação gera mensagem de erro.
- [x] Câmera segue sem tremer e sem girar; o carro fica no terço de baixo da tela.
- [x] Medidas da tabela 0.4 cumpridas (carro e placas).
- [x] Dirigir só com o teclado e só com o mouse, do começo ao fim.
- [x] **Portão:** `etapa-3-jogo-computador-1366.png`, `etapa-3-jogo-computador-1920.png`,
  `etapa-3-jogo-paisagem.png`, `etapa-3-jogo-retrato.png` e `etapa-3-perto.png` aprovadas.

Revisão (2026-11-28, Etapas 2 e 3 feitas pelo Gemini num commit só):
- **Corrigido:** a largada, as cabeceiras da ponte e o parque eram nós comuns. O carro parava
  sozinho no meio da rua x = 0 (quatro toques do cruzamento até a garagem) e o “vire no próximo”
  pedido antes da largada se perdia com um clique de “sem rua”. Viraram nós de passagem (regra 1
  de 2.3).
- **Corrigido:** seta oposta durante uma curva (▼ e logo ▲, coisa de criança que muda de
  ideia) fazia o carro pular 2,2 m de faixa e virar de costas num quadro. Agora espera a curva
  (regra 4 de 2.3). Teste novo cobre o caso.
- **Corrigido:** em `mapa.js`, o trecho das casas, balões, chave e alavanca vinha escrito à
  mão (`'x0z0'`, `'x22z0'`); agora sai da posição (regra 1 de crescimento).
- **Fica para depois (visual):** a curva para a **direita** começa no centro do cruzamento, já
  depois da faixa de destino; o carro passa do ponto e volta, girando uns 30° além do necessário
  (um “S” de 1 s). Contínuo, sem salto. Resolver junto com a parada antes da faixa de pedestre,
  quando a regra 5 entrar (Etapa 4 ou 5).
- **Fica para a Etapa 4:** o marcador verde aparece sempre sobre o balão vermelho, mesmo sem
  missão; em 1366×768, na largada, o 🔊 cobre a placa da casa 1 e o cartão da missão cobre a
  ponte e a alavanca. Conferir o painel com as capturas quando o cartão tiver conteúdo.

> **Prompt:** “Execute a Etapa 3. As regras de movimento ficam no `jogo.js` puro, testadas; a cena
> só lê a pose. Confira as direções da tela pela tabela 2.3, não pela intuição.”

#### Etapa 4 — Missões do passeio curto, fala e fim

**Arquivos:** `missoes.js`, `jogo.js`, `tela.js`, `cena/sincronizar.js`, `cena/pecas.js`
(marcador e trilha), `shared/sons.js` (sons `pop` e `mola`), testes.

1. `missoes.js`: missões **balão**, **casa**, **garagem** (pulos e ponte vêm na Fase B);
   `montarPasseio('curto', sortear)` provisório: balão → casa → garagem, ponte já abaixada,
   portão aberto.
2. Paradas automáticas no alvo do tipo da missão (regra 5 de 2.3), eventos `alvoCerto` e
   `alvoErrado`.
3. Reações: balão voa em arco até a antena e fica preso por um fio balançando; porta da casa
   gira 80° e volta; placa flutuante dá um pulo; marcador (seta + anel) sobre o alvo da missão.
4. Ajuda após 2 tentativas e inatividade (2.6), com a trilha de setas verdes no asfalto
   (`InstancedMesh` de chevrons, acompanhando `caminhoMaisCurto`).
5. Falas do Apêndice A, via `falar`/`falarSequencia`; 🔊 repete; roteiro no modo acompanhado.
6. Garagem: porta sobe, carro entra, confete, `vitoria`, `registrarRodada('passeio-na-cidade')`
   **sem** feitos ainda; tela de fim com figurinha e “Passear de novo”.
7. Testes: completar o passeio curto com um “robô” que segue `caminhoMaisCurto` (≤ 2.000 passos
   de 1/30 s); alvo errado conta tentativa e liga ajuda na segunda; inatividade; nenhum estado
   em que nenhuma seta funcione (sem beco sem saída).

**Aceite:**
- [ ] Passeio curto do início ao fim, só ouvindo a voz, sem precisar ler. (O robô completa os
  passeios curtos e médios sem nenhuma parada errada, e o passeio foi dirigido no Chrome do
  começo à garagem; falta o Diego jogar com o som ligado.)
- [x] Errar nunca trava, nunca tira nada; a ajuda aparece na segunda tentativa.
- [x] Uma rodada registrada por passeio; figurinha aparece no álbum. (Conferido no Chrome:
  `rodadas: 1` e a figurinha guardada; a tela de fim mostra a figurinha.)
- [x] Sem nenhuma fala sobreposta (sempre uma por vez).

Revisão (2026-11-28, Etapa 4 feita pelo Gemini):
- **Corrigido:** a parada no alvo errado contava tentativa mesmo no caminho certo. As casas 1, 2
  e 3 ficam em fila na mesma rua: indo até a casa 1, o carro parava na 3 e na 2, a voz dizia
  “Essa é a casa número três. Procura a casa número um!” e a ajuda ligava sem a criança ter
  errado. O próprio teste do Gemini afirmava esse comportamento. Agora alvo errado só para o
  carro quando ele vai para o lado contrário do caminho mais curto (regra 5 de 2.3). O robô
  roda os passeios curtos e médios (com balão de distração) e não pode ter nenhum `alvoErrado`.
- **Corrigido:** na garagem, o balão preso na antena atravessava o telhado quando o carro
  entrava. Agora ele sai da antena e fica amarrado na frente da garagem, com o peso no chão. O
  carro entra pelo meio da porta da garagem (`portaX`), não pelo meio da casa.
- **Corrigido (pendência da revisão anterior):** o 🔊 cobria a placa da casa 1 na largada em
  1366×768. Foi para o grupo da direita, junto de ⛶ e ⏸, e o cartão da missão continua no
  meio. Fora da lista de arquivos da etapa: `index.html` (só mudou o lugar do botão).
- **Conferido, sem mudança:** falas iguais às do Apêndice A; marcador só sobre o alvo da missão
  (some no Passeio livre); trilha verde e seta piscando depois de dois erros; inatividade;
  “Passear de novo”.
- **Aviso para quem tirar capturas:** não troque `Math.random` por uma constante antes de a
  cidade ser montada. O three.js usa `Math.random` para os ids dos materiais; com todos iguais,
  a junção por material junta as placas das portas e todas mostram o mesmo número. Troque só
  durante o clique no botão do passeio.

> **Prompt:** “Execute a Etapa 4. Use as falas do Apêndice A sem trocar palavras. Depois prepare o
> roteiro de validação da seção 7 para o Diego.”

#### ✋ Validação com o Rael nº 1 (fim da Fase A)

Publicar **só em preview** (ver seção 7) e jogar com ele. Decisões que saem daqui: velocidade do
carro, se ele se vira com o teclado e o mouse ou prefere clicar na rua, se a câmera está perto o bastante,
se o computador aguenta (abrir com `?medir` no `npm run dev` e anotar os quadros por segundo;
no preview, só “travou/não travou”), o que ele mais quer ver na cidade, e a decisão D4. **Ajustar o plano antes da
Fase B.**

### Fase B — Os brinquedos da cidade (Etapas 5 a 7)

#### Etapa 5 — Semáforo, ponte, chave e portão ⟶ portão de captura

**Arquivos:** `jogo.js`, `missoes.js`, `cena/sincronizar.js`, `cena/pecas.js`, `tela.js`,
`shared/sons.js` (som `clanc`), testes.

1. **Semáforo:** ciclo no `jogo.js` (vermelho 3 s, verde 6 s, amarelo 1 s); carro para na linha
   de pare se não estiver verde; vermelho restante limitado a 3 s depois que o carro para;
   contagem falada sincronizada com a troca de luz. Desenho: lâmpada com `emissiveIntensity`,
   halo em sprite aditivo, mancha no asfalto, `PointLight` fraca só na qualidade alta.
2. **Ponte:** carro para na cabeceira quando ela está levantada; alavanca tocável (esfera
   invisível) e botão DOM “👇 Baixar a ponte” que aparece só com o carro parado ali; animação de
   1,2 s com `moleDeChegada`, braço da alavanca girando, som `clanc` ao assentar; então o carro
   pode passar.
3. **Chave e portão:** chave flutuando e girando; ao passar, voa até o carro e fica orbitando;
   no portão, cadeado dá um pulo e some, folhas giram 100° com `moleDeChegada`, `clanc`.
4. Missões **ponte**, **chave/portão** e **balão para a casa** em `missoes.js`.
5. Testes: carro nunca entra na ponte levantada; nunca passa no vermelho; espera máxima de 3 s;
   portão trancado bloqueia o parque até a chave; ordem das missões respeita a geografia.

**Aceite:**
- [ ] **Portão:** `etapa-5-ponte.png` (com `?vista=ponte&ponte=0.3&portao=1`) e
  `etapa-5-jogo-computador-1366.png` (sinal vermelho, mancha no chão) aprovadas. (Capturas
  tiradas em `/tmp/passeio-capturas/`; falta o “ok” do Diego.)
- [x] A alavanca funciona por clique, por toque e pelo botão “Baixar a ponte”; o cursor vira
  mãozinha sobre ela. (Clique e mãozinha conferidos no Chrome; o toque usa o mesmo
  `pointerdown`, sem teste em tablet. Botão também pela tecla Enter.)
- [x] A ponte desce com quique visível e para exatamente no nível da rua.
- [x] Nenhuma espera passa de 3 s; nada pode ser “furado”. (Teste com 40 fases do ciclo.)

Revisão (2026-11-28, Etapa 5 feita pelo Claude, a pedido do Diego, **antes** da validação
nº 1 com o Rael):
- **Decidido aqui (rever se quiser):**
  - No verde o carro **retoma sozinho** o trajeto que fazia (inclusive o “vire no próximo”).
    Ele só parou por causa do sinal; a criança não precisa apertar nada (“Verde! Pode ir!”).
  - O semáforo **começa verde**: o primeiro toque na largada já atravessa o cruzamento.
  - Contagem sincronizada sem passar de 3 s: a voz diz “Sinal vermelho! Vamos esperar.” a
    10 m da linha (o vermelho segura até o carro parar), e o “Um… dois… três…” vai de 1 em
    1 s depois da parada, com o verde no 3. Se o aviso veio em cima da hora (carro saindo da
    largada), a contagem encurta, mas o verde chega em 3 s do mesmo jeito.
  - O verde não fecha quando o carro já não consegue frear (perto da linha ele “segura”).
  - O carro para com o **para-choque** na linha de pare, não com o meio
    (`FRENTE_DO_CARRO`); antes disso a frente invadia a faixa de pedestre.
  - O quique da ponte é o `moleDeChegada` da referência, mas só 25% do que passa do nível da
    rua: com o quique inteiro a ponta da ponte afundava ~1,7 m no rio.
  - A alavanca só funciona **na missão da ponte** (e no Passeio livre, Etapa 7). Fora dela,
    tocar só balança o braço com um clique; senão a criança baixaria a ponte antes da hora e a
    missão ficaria sem sentido.
  - Passeio longo: a **chave fica por último** entre as missões da cidade (as outras três
    são sorteadas), porque a fala dela é “Achou a chave! Agora vamos até o portão.” e o
    caminho até o portão passa pela ponte. O Apêndice A não tem pedido para o portão: o 🔊
    dele usa a segunda frase da chave, “Agora vamos até o portão.”.
  - `montarPasseio` já monta médio (balão → casa → ponte → garagem) e longo (… → chave →
    ponte → portão → garagem). Os pulos entram na Etapa 6; a Etapa 7 confere os 1.000
    sorteios por nível com o robô (hoje: 1.000 sorteios da ordem e 60 robôs por nível).
- **Fora da lista de arquivos:** `index.html` e `passeio-na-cidade.css` (o botão “👇 Baixar a
  ponte”) e `shared/sons.d.ts` (tipo do som novo `clanc`).
- **Limite conhecido:** a fala do semáforo interrompe uma fala em andamento (`fala.js` sempre
  interrompe). Se o carro chega ao sinal no meio do pedido de uma missão, o pedido é
  cortado; o cartão, o 🔊 e o lembrete de 12 s continuam valendo.
- **Para o Diego olhar nas capturas:** vista da câmera do jogo, a ponte levantada parece
  quase deitada (ela sobe na direção da câmera); só a sombra na água denuncia. É igual na
  referência. Se o Rael não perceber que ela está levantada, a correção é de arte (por
  exemplo, giro maior ou cancela listrada na cabeceira), feita primeiro na referência.
- **Continua pendente (Etapa 3):** o “S” da curva para a direita no cruzamento.

#### Etapa 6 — Parque, dino e pulos ⟶ portão de captura

**Decisão D3: quem pula é o dino.** O carrinho estaciona na rua ao lado do parque, de frente para
os blocos, e fica parado durante os pulos (só balança de leve, “torcendo”, a cada pouso).

**Arquivos:** `jogo.js`, `missoes.js`, `cena/pecas.js`, `cena/sincronizar.js`, `tela.js`, testes.

1. Missão **pulos**: ao chegar ao parque, a câmera aproxima um pouco (vista `parque`, transição
   de 1 s), aparecem botões DOM grandes com os números dos blocos (além do clique 3D e das
   teclas 1 a 5).
2. Dino: parado, virado para a câmera, piscando (escala dos olhos) a cada 3 s; a cada toque certo,
   `puloFofinho` de 0,9 s até o próximo bloco, olhando para ele só durante o pulo; ao pousar, o
   número é falado e o bloco afunda 0,1 m e volta (mola).
3. Toque fora de ordem: o dino balança a cabeça; fala “Esse é o quatro. Agora é o três!”; segunda
   vez, o bloco certo brilha.
4. No último bloco: dino dá um pulo duplo, a câmera volta e a missão termina.
5. O carrinho não pula nos blocos (D3). O pulinho dele continua só na buzina (seção 2.7).
6. Testes: sequência 1..N, toque errado não avança, ajuda na segunda tentativa.

**Aceite:**
- [ ] **Portão:** `etapa-6-parque.png` aprovada; números dos blocos legíveis e na orientação certa.
  (Capturas em `/tmp/passeio-capturas/`: `etapa-6-parque.png` com
  `?parado&vista=parque&portao=1&ponte=1&missao=pulos&nivel=medio&dino=3.5`, lado a lado com
  `parque.png`, e `etapa-6-jogo-computador-1366/1920.png` e `etapa-6-jogo-retrato.png` com a
  câmera do jogo na vez do dino; falta o “ok” do Diego.)
- [ ] O pulo tem agachar, voo, esticar e pouso com balanço, visíveis a olho nu. (É o
  `puloFofinho` da referência, com 0,9 s; no Chrome sem janela os quadros são lentos demais
  para julgar: conferir jogando.)

Revisão (2026-11-28, Etapa 6 feita pelo Claude, ainda antes da validação nº 1):
- **Decidido aqui (rever se quiser):**
  - O dino começa **no chão**, ao lado do bloco 1 (`dinoInicial` mudou de cima do bloco 1 para
    x = 14,4, z = 21,8). Assim “Toque no bloco número um” já é um pulo de verdade.
  - O carro **estaciona no nó do parque** (mesmo segurando ▲) quando a missão é a dos pulos; as
    setas somem e os números 1 a N aparecem no lugar delas. Elas voltam quando a missão acaba.
    Tocar num bloco antes de chegar ao parque só faz o dino balançar a cabeça (sem tentativa).
  - **Câmera dos pulos** (`calcularPosePulos`, em `camera.js`): a mesma direção da câmera do
    jogo, só mais perto, enquadrando os blocos, o dino e, na tela larga, o carrinho. Não usei a
    vista `parque` da referência porque ela olha de outro ângulo (a câmera “giraria”) e, em
    16:9, cortava o dino no chão. A vista `parque` continua no DEV para comparar com a captura.
  - Toque durante um pulo (dino no ar) não vale nada, nem conta tentativa. Tocar no bloco em que
    o dino já está conta como fora de ordem.
  - A fala do pedido repetida no meio (🔊 e lembrete de 12 s) pede o bloco que falta:
    “Ajude o dino a pular! Toque no bloco número três.” O “Pulos — certo” usa o número por
    extenso com maiúscula (“Três!”).
  - Nos blocos a ajuda não fala “Siga as setinhas verdes!” (não há trilha): repete o pedido, o
    bloco certo brilha, a seta verde baixa sobre ele e o número dele pulsa na tela.
  - Ao estacionar no parque a ajuda da viagem (trilha) é zerada: a dos blocos começa do zero.
  - Na chegada, a voz repete o pedido dos pulos (ele já foi dito ao cumprir a missão anterior,
    com o carro ainda longe).
- **Fora da lista de arquivos:** `mapa.js` (`dinoInicial`), `cena/camera.js`
  (`calcularPosePulos`), `index.html` e `passeio-na-cidade.css` (botões dos números).
- **DEV novo:** `?missao=pulos` (carro já estacionado no parque) e `?dino=3.5` (dino no meio
  do pulo do bloco 3 para o 4, como a captura `parque.png`).
- **Visto nas capturas, sem mexer (é da referência):** no parque não há asfalto depois do
  portão; o carro anda na grama até a garagem.

#### Etapa 7 — Passeios por nível e ajuda completa

**Arquivos:** `missoes.js`, `jogo.js`, `tela.js`, testes.

1. `montarPasseio(nivel, sortear)` completo (2.5), com distrações por nível.
2. Velocidade por nível; Passeio livre (sem missões, todos os brinquedos funcionando: alavanca
   sempre tocável, portão aberto, dino pulando quando tocam nos blocos).
3. Testes com 1.000 sementes por nível: missões válidas, ordem geográfica, sem repetições,
   robô conclui sempre; Passeio livre nunca chama `registrarRodada`.

**Aceite:**
- [ ] Os três passeios jogados do início ao fim em paisagem e retrato. (O robô conclui os três
  níveis em 1.000 sementes cada, sem nenhuma parada errada; no Chrome conferi os pulos e o
  Passeio livre. Falta jogar com o som ligado.)
- [ ] Duração medida (anotar): curto, médio e longo dentro de 2 a 5 min jogando com calma.
  (Só dá para medir jogando; o Chrome sem janela é lento demais.)

Revisão (2026-11-28, Etapa 7 feita pelo Claude):
- `montarPasseio` completo: pulos (3 no curto, 5 nos outros) antes da garagem em todos os
  níveis; distrações 0/1/2 e velocidades 4/4,5/5 m/s já vinham das Etapas 4 e 5.
- **Passeio livre (decidido aqui, rever se quiser):**
  - Começa com a ponte **baixa** e o portão aberto. A alavanca funciona sempre: levanta a
    ponte (sem quique) e baixa de novo (com quique). Nunca levanta com o carro em cima da
    ponte. Com a ponte levantada, a voz lembra da alavanca (no máximo a cada 5 s).
  - A entrada do parque vira **parada** no livre: um toque em ▲ para o carro ao lado dos
    blocos (segurando, passa direto). Parado ali, a câmera vai para os blocos e o dino pula
    para **qualquer** bloco tocado (sem ordem, sem tentativa), falando o número. As setas
    continuam na tela; em telas com menos de 1.000 px de largura, os números sobem para cima
    delas.
  - Nada de missão, ajuda, inatividade, `passeioConcluido` ou `registrarRodada`, nem na
    garagem (teste).
- **Desempenho:** `caminhoMaisCurto` agora guarda as respostas por mapa (o mapa não muda). A
  trilha de ajuda e a parada no alvo perguntavam o mesmo caminho a cada quadro.
- **Teste dos 1.000 sorteios:** cada passeio diferente roda o robô uma vez (o resultado só
  depende das missões e dos balões sorteados), com passo de 0,1 s: curto e médio repetem
  muito, o longo tem mais de 500 passeios diferentes.
- **Fora da lista de arquivos:** `mapa.js` (memória do `caminhoMaisCurto`), `cena/sincronizar.js`
  (ponte subindo), `passeio-na-cidade.css`.

### Fase C — Álbum, acabamento e publicação (Etapas 8 e 9)

#### Etapa 8 — Conquistas e álbum

**Arquivos:** `shared/conquistas-descobertas.js`, `shared/descobertas.js` (só se precisar),
`public/figuras/cidade/balao.svg`, `public/figuras/LICENCA.txt`, `tela.js`,
`tests/conquistas-descobertas.test.js`, `tests/descobertas.test.js`.

1. Entrada em `ATIVIDADES_DESCOBERTAS` e as cinco conquistas de 2.8, com `acumularPasseio` no
   molde de `acumularLabirinto` (somas e conjuntos; nada que dependa de tempo ou acerto).
2. `registrarRodada` com `feitos`; `anunciarConquistas` na tela de fim; faixa de conquistas no
   convite.
3. SVG do balão: OpenMoji 1F388, mesma versão dos demais (ver `public/figuras/LICENCA.txt`),
   com a linha de atribuição.
4. Testes: marcas somam certo; “Carteiro” conta números diferentes; conquistas nunca regridem;
   “Explorador de brincadeiras” com meta 12.

**Aceite:**
- [x] Conquistas aparecem no álbum da casa do Rael e na tela de fim, com fala. (Conferido no
  Chrome: “Primeiro passeio” na tela de fim e a página “Cidade” no álbum, com o progresso em
  bolinhas. A fala usa o mesmo `anunciarConquistas` dos outros jogos; falta ouvir com som.)
- [x] Testes antigos de conquistas continuam passando (ajustar só a meta do “Explorador”).
  (Nenhum teste antigo precisou mudar: eles leem a meta de `ATIVIDADES_DESCOBERTAS.length`.)

Revisão (2026-11-28, Etapa 8 feita pelo Claude):
- **Decidido aqui (rever se quiser):** as cinco conquistas próprias ficam numa **página nova
  “Cidade”** do álbum, entre “Labirinto” e “Brincadeiras”, com o balão como figura (o
  labirinto tem página própria pelo mesmo motivo). “Primeiro passeio” e “Motorista da cidade”
  ficam em “Brincadeiras”, como as de todos os jogos.
- “Abre-ponte” e “Chave do parque” contam passeios **terminados na garagem** em que a ponte
  baixou ou o portão abriu (a rodada só é registrada na garagem). No passeio curto a ponte já
  começa baixa e não conta.
- “Explorador de brincadeiras” passou de 11 para 12 atividades. Quem já tinha a conquista
  continua com ela.
- Balão: OpenMoji 1F388, commit `aeb8bb3a` (o mesmo das figuras da corrida), sem alteração;
  atribuição em `public/figuras/LICENCA.txt`.
- **Fora da lista de arquivos:** nenhum. `rael/index.html` monta as páginas do álbum a partir
  de `PAGINAS`, então a página nova aparece sozinha.

#### Etapa 9 — Desempenho, acessibilidade e verificação final ⟶ portão de captura

**Arquivos:** os do jogo, `README.md` (seção dos Jogos do Rael), `MELHORIAS.md` (registro P17).

1. Qualidade automática (3.3) e `?medir`. Medir **no computador do Rael** (D2), em janela e em
   tela cheia: 60 s de passeio em cada qualidade; anotar quadros por segundo médios e piores.
2. Menos movimento, teclado completo, rótulos ARIA (canvas com `aria-label` que descreve a
   missão atual), foco visível, `aria-live` nos retornos.
3. `npm run build` e `node scripts/conferir-paginas.mjs dist clicar`: nenhuma violação de CSP,
   nenhum erro.
4. Offline: com o site instalado, modo avião, o jogo abre e roda.
5. Capturas finais das oito vistas da tabela 0.2; README e registro no MELHORIAS.
6. **Não mesclar.** Entregar ao Diego para a validação nº 2.

**Aceite:**
- [ ] No computador do Rael, em tela cheia: ≥ 55 qps na qualidade alta **ou** ≥ 30 qps na
  econômica, sem travadas perceptíveis ao virar esquina ou ao baixar a ponte. (Depende do
  Diego: roteiro abaixo.)
- [ ] Primeira imagem da cidade em ≤ 3 s depois do clique no passeio (computador do Rael).
  (O medidor agora mostra “1ª imagem”; aqui, no Chrome sem placa de vídeo, deu 3,3 s, o que
  não vale como medida.)
- [ ] Jogo inteiro só com teclado e só com mouse. (Teclado conferido no Chrome sem janela: Tab
  até “Passeio curto”, Enter, setas dirigem sem rolar a página, P pausa e continua, o foco fica
  preso na pausa, Tab percorre 🔊 ⛶ ⏸ buzina e setas com anel de foco. Mouse: todo comando tem
  botão na tela, mas falta o Diego jogar um passeio inteiro só com ele.)
- [x] `conferir-paginas` limpo; `npm test`, `typecheck` e `build` passam. (660 testes; 32
  páginas, 0 com erro; service worker com 341 itens.)
- [ ] **Portão:** oito capturas finais aprovadas pelo Diego. (Em `/tmp/passeio-capturas/`,
  `etapa-9-<nome>.png`, com os parâmetros da tabela 0.2; o parque com
  `?parado&vista=parque&portao=1&ponte=1&missao=pulos&nivel=medio&dino=3.5`.)

Revisão (2026-11-29, Etapa 9 feita pelo Claude):
- **Qualidade automática (3.3), que faltava:** `cena/desempenho.js` (puro, testado) decide uma vez
  por página. Mede o tempo real de cada quadro (o `dt` do laço vem limitado a 50 ms), ignora os
  15 primeiros quadros (compilação de shaders) e intervalos acima de 250 ms (pausa, aba
  escondida). Média acima de 24 ms nos primeiros 3 s → `definirQualidade('economica')` e
  `definirQualidadeDaCidade` (desliga a luz pontual do semáforo; a mancha no chão continua). A
  troca recompila os materiais uma vez, por isso é só de ida. `?qualidade=` em DEV desliga a troca.
  Conferido: no Chrome sem placa de vídeo (6 qps) o jogo caiu para a econômica sozinho.
- **Medidor `?medir`:** qps agora, média desde a largada, pior segundo, quadro mais lento,
  segundos de passeio, 1ª imagem, qualidade, chamadas e triângulos. Zera a cada passeio.
- **Acessibilidade:** canvas com `role="img"` e rótulo com a missão e a contagem (“Cidade em 3D:
  Balão azul, missão 1 de 4”). O bloco que pisca na ajuda (`.botao--bloco-ajuda`) para de pulsar
  com “reduzir movimento”, como as setas. O resto já existia: `aria-live` no retorno, foco no palco
  ao começar, pausa como diálogo com o fundo `inert`, menos movimento na cena.
- **Offline:** conferido com `npm run preview`: o service worker guardou 341 itens, o servidor
  foi desligado e a rede cortada; o convite abriu e o passeio desenhou a cidade, sem erro.
  No tablet ou computador de verdade, em modo avião, falta o Diego conferir.
- **Orçamento:** vista de jogo com 122 a 130 chamadas e até 100 mil triângulos nas quatro
  telas; a vista geral (só no sobrevoo) tem 155 chamadas, 5 acima do teto, por causa do setor
  das interdições.
- **Fora da lista de arquivos:** novo `cena/desempenho.js` e testes em
  `tests/passeio-na-cidade.test.js`.
- **Junto na branch, sem commit, e não é desta etapa:** as interdições nas ruas sem saída
  (`mapa.js`, `pecas.js`, `materiais.js`, `cidade.js`, `camera.js`), o texto todo em caixa alta
  (`passeio-na-cidade.css`) e os testes delas. Elas aparecem nas capturas da Etapa 9.

**Como medir no computador do Rael (para os dois primeiros itens):**
1. No Mac: `npm run dev -- --host` (o `?medir` só existe no modo de desenvolvimento). O Vite
   mostra um endereço `Network: http://<IP>:5173/`.
2. No computador do Rael, na mesma rede, abrir
   `http://<IP>:5173/rael/passeio-na-cidade/?medir&qualidade=alta`, clicar em ⭐⭐ Passeio médio,
   pôr em tela cheia (⛶) e dirigir 60 s virando esquinas e passando pela ponte. Anotar “média”,
   “pior segundo”, “quadro mais lento” e “1ª imagem”.
3. Repetir com `?medir&qualidade=economica`. Depois, `?medir` sozinho, para ver qual qualidade
   o jogo escolhe nesse computador (aparece no medidor depois de 3 s).

---

## 6. Critérios de aceite comuns (todas as etapas)

- [ ] Nenhuma tela de derrota, nenhum relógio visível, nenhum ponto perdido, nenhum “errado!” em
  vermelho. Retorno sempre gentil.
- [ ] Toda instrução é falada; nada depende de ler. Uma fala por vez; 🔊 sempre disponível.
- [ ] Botões ≥ 72 px; alvos 3D com área de toque ≥ 64 px.
- [ ] Funciona no computador com teclado e com mouse (principal), e também com toque em tablet e
  celular.
- [ ] Sem nada de fora: nem modelo, nem textura, nem fonte, nem som (exceção: balão OpenMoji).
- [ ] Sem erro nem aviso novo no console (avisos de depreciação do three contam como erro).
- [ ] Arquivos PUROS sem `three` e sem DOM; testes em `tests/passeio-na-cidade.test.js`.

---

## 7. Validação com o Rael (nº 1 no fim da Fase A, nº 2 no fim da Etapa 9)

**Como publicar para testar sem ir ao ar:** a branch **não** vai para `main`. Três opções:
(a) se o Rael joga neste Mac: `npm run build && npm run preview` e abrir
`http://localhost:4173/rael/passeio-na-cidade/`; (b) se é outro computador da casa:
`npm run preview -- --host` e abrir pelo IP do Mac, na mesma rede; (c) o Diego liga o
*Deploy Preview* de branch no Netlify (o link é público; o repositório já é público, então não
expõe nada novo). Na validação, abrir em tela cheia.

**Observar (sem ensinar antes; o adulto só lê o roteiro se a voz falhar):**

| Pergunta | Anotar |
|---|---|
| Entende o convite e escolhe um passeio sozinho? | sim / com ajuda |
| Usa o teclado, o mouse ou os dois? Consegue segurar a seta do teclado? | qual preferiu |
| Entende as setas? Confunde esquerda e direita da tela? | quantas vezes errou de seta |
| Reconhece as cores dos balões e os números 1 a 5? | quais confundiu |
| Percebe a trilha verde quando ela aparece? | sim / não |
| O que fez ele rir ou falar “olha!”? | livre |
| Quis repetir? Usou o Passeio livre? Quanto tempo ficou? | minutos |
| Ficou frustrado em algum momento? Onde? | livre |
| O computador travou ou a ventoinha disparou? | sim / não |
| Gostou do dino pulando? Pediu para o carrinho pular também? | sim / não (se pedir, anotar na seção 9) |
| (D4) Escolheu o passeio sozinho nos três botões? | sim / não |
| O que ele pediu para ter na cidade? | lista (vai para a seção 9) |

**Ajustes prováveis e onde mexer:** velocidade (constante por nível em `jogo.js`), distância da
câmera (larguras 27/17 em `camera.js`), tamanho das placas e balões (`pecas.js`), trocar setas
por “toque na rua” (seção 9).

---

## 8. Riscos e como reduzir

| Risco | Sinal | O que fazer |
|---|---|---|
| Computador fraco (placa integrada antiga): travadas | < 30 qps na econômica | Desligar sombra (troca por “sombra de contato” em halo sob cada peça, como a do carro); `devicePixelRatio` 1; menos árvores |
| Executor “melhora” a arte e perde o estilo | Captura diferente da referência | Portões de captura; regra “mudar primeiro na referência” |
| Executor inverte esquerda e direita | Seta ◀ leva para a direita da tela | Teste de `DIRECOES_DA_TELA` (Etapa 2) |
| Voz do aparelho ausente | `modoAcompanhado()` verdadeiro | Roteiro na tela para o adulto, como nos outros jogos |
| Criança não entende “seta” | Validação nº 1 | Opção “clique na rua”: clicar num ponto da rua e o carro vai sozinho até lá pelo `caminhoMaisCurto` (no computador, com mouse, isso é natural) |
| Setas do teclado rolam a página | Página pula ao dirigir | Foco no canvas e `preventDefault` só durante o passeio (2.9) |
| Aviso de depreciação do three | Console | Já corrigidos na referência (`Timer` no lugar de `Clock`, `PCFShadowMap` com `radius`) |
| Sobreposição de falas | Duas vozes | Sempre `falar` com `interromper: true` e fila só por `falarSequencia` |

---

## 9. Ideias para depois (fora deste plano)

- Pedidos do próprio Rael na validação (bombeiros, ônibus, posto de gasolina, aeroporto).
- **Noite na cidade:** céu escuro, postes e faróis acesos (o three faz isso quase de graça).
- **Chuva:** poças que refletem, limpador de para-brisa.
- **Carrinho pulando nos blocos** também, se o Rael pedir na validação (o `puloFofinho` já serve; a D3 escolheu o dino).
- **Trocar a cor do carro** como prêmio de conquista (sem loja, sem moeda).
- Missão de **formas** (“vai até a casa de telhado azul”) e de **contar** (“pegue três balões”).
- **Para a Elis:** jogo de planificação de sólidos em 3D (abrir e fechar cubo, pirâmide), usando
  o mesmo `renderizador.js`, `materiais.js` e `capturar.mjs`.

---

## Apêndice A — Falas (usar exatamente estas)

| Momento | Fala |
|---|---|
| Convite | “Vamos passear na cidade! Escolha o passeio.” |
| Largada | “Bi-bi! Vamos passear! Use as setas para dirigir.” |
| Balão — pedido | “Pega o balão {cor}!” |
| Balão — certo | “Pegou o balão {cor}! Ele vai passear com você.” |
| Balão — errado | “Esse balão é {outraCor}. Procura o balão {cor}!” |
| Casa — pedido | “Vai até a casa número {numero}!” |
| Casa — certo | “Chegou na casa número {numero}! Toc, toc!” |
| Casa — errado | “Essa é a casa número {outroNumero}. Procura a casa número {numero}!” |
| Balão para a casa — pedido | “Leve o balão {cor} para a casa número {numero}!” |
| Balão para a casa — pegou | “Pegou o balão {cor}! Agora a casa número {numero}.” |
| Balão para a casa — entregou | “Entregou o balão! Que presente bonito!” |
| Semáforo | “Sinal vermelho! Vamos esperar.” → “Um…” → “dois…” → “três…” → “Verde! Pode ir!” |
| Ponte — pedido | “A ponte está levantada! Toque na alavanca vermelha para baixar.” |
| Ponte — baixou | “A ponte baixou! Pode passar!” |
| Chave — pedido | “O portão do parque está trancado. Vamos achar a chave!” |
| Chave — pegou | “Achou a chave! Agora vamos até o portão.” |
| Portão — abriu | “Abriu o portão!” |
| Pulos — pedido | “Ajude o dino a pular! Toque no bloco número um.” |
| Pulos — certo | “{numero}!” (só o número, a cada pulo) |
| Pulos — errado | “Esse é o {outroNumero}. Agora é o {numero}!” |
| Pulos — fim | “Um, dois, três{, quatro, cinco}! O dino adorou!” |
| Garagem — pedido | “Agora leve o carrinho para a garagem!” |
| Garagem — chegou | “Chegou em casa! Que passeio legal!” |
| Ajuda (trilha) | “Siga as setinhas verdes!” |
| Seta sem rua (só na 1ª vez do passeio) | “Por aí não tem rua.” |

Cores: vermelho, azul, amarelo, verde. Números por extenso na fala (“três”), algarismo na tela.

## Apêndice B — Medidas e cores (resumo da referência)

| Coisa | Valor |
|---|---|
| Rua | 4,4 m de largura (`MEIA_RUA` 2,2), asfalto `#545b66`, faixa central amarela tracejada (1,2 m a cada 2,4 m) |
| Calçada | 1,4 m, meio-fio `#b9b2a5` com 0,16 de altura, piso `#e4ded3` |
| Casa | 3,6–4 m de frente, 4,2 de fundo, parede 2,6 m, telhado 1,7 m com beiral 0,3; porta 0,95 × 1,7 |
| Prédio | andar 2,2 m, 1 a 3 andares + térreo, janelas a cada ~1,6 m, laje `#b9c0c9` com mureta branca 0,4 m |
| Carro | 1,5 × 2,35 m (antes do `scale 1.2`), azul `#2f80ed`, rodas r 0,3 |
| Placa flutuante | sprite 1,5 m, 0,7 m acima da cumeeira |
| Balão | esfera r 0,55 (achatada 1,18 em y), centro a 2,3 m, fio até um peso branco |
| Semáforo | haste 3,4 m, caixa 0,6 × 1,55, lâmpadas r 0,17, mancha no chão 4,2 m |
| Ponte | vão de 5,6 m, giro de 0 a −1,25 rad (levantada), torres listradas amarelo/preto 2 m |
| Blocos do parque | 1,7 m de lado, alturas 0,7 / 0,95 / 1,2 / 0,95 / 0,7 |
| Luz | hemisfério `#dff1ff`/`#86b46a` 1,6; sol `#fff1dc` 2,6 vindo de (−14, 30, −18) relativo ao foco |
| Câmera | FOV 30; direção `(0, 27, −23)`; largura visível 27 m (paisagem) / 17 m (retrato); foco 6,5 m à frente do carro |
| Céu e névoa | `#bfe6ff`, névoa de 55 a 110 m |

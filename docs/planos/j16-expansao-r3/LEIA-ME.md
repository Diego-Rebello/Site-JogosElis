# R3 — Referência da Parte 3 (“Os filhotes voam”)

Alvo visual da Parte 3 da Ilha Misteriosa ([proposta](../PROPOSTA-J16-EXPANSAO-PARTE3.md), decisões F1–F14 de
2026-12-17). **Não é o jogo:** é uma página que monta as cenas com as peças do jogo e mostra as telas novas em
DOM/CSS. As etapas 3A–3G copiam daqui as regras, as peças e as medidas, e comparam o resultado com as capturas.

Feita e conferida pelo Claude em 2026-12-17. **Aprovada pelo Diego em 2026-12-17.** Depois do aceite, o Claude
corrigiu o lugar do círculo de pouso, a palmeira do cochilo e os carimbos de exemplo da página “Passeios”
(itens 1 e 2 abaixo; os carimbos agora são só de pedidos possíveis, seção 3.10 do plano).

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/j16-expansao-r3/?vista=licao-1
```

| Parâmetro | Valores |
|---|---|
| `vista` | `licao-1`, `licao-2`, `licao-3`, `cochilo`, `voo-v`, `chegada`, `festa`, `santuario` |
| `tela` | `licao`, `bando`, `festa-noite`, `cartao-final`, `passeios`, `pedido`, `foto` |
| `nivel` | `passeio`, `aventura`, `desafio` (padrão: `desafio`, o da Elis) |
| `licao` | `1`, `2`, `3` (só com `tela=licao`; sem ele, vem do nome da vista) |
| `parado` | congela no mesmo quadro, para captura |
| `cam`, `mira` | `x,y,z`: troca a câmera da vista (só para enquadrar; o console mostra as da vista) |

Capturas (1366×768, o PC da Elis), com o servidor rodando:

```bash
node docs/planos/j16-expansao-r3/capturar.mjs http://localhost:5173            # todas + medidas.json
node docs/planos/j16-expansao-r3/capturar.mjs http://localhost:5173 festa      # só uma
```

O Chrome sem janela usa SwiftShader: a imagem é igual em qualquer Mac, mas **partículas (`THREE.Points`) não
aparecem** e o tempo de quadro não vale nada. Por isso tudo o que a R3 mostra é malha. As chamadas de desenho
em `medidas.json` também **não medem o jogo**: a referência não usa as malhas juntas nem as estátuas de longe.
A medida que vale é a da 3A, no jogo, com `?medir`.

## Arquivos

| Arquivo | O que é | Destino no jogo |
|---|---|---|
| `ilha-parte3.js` | Regras puras: círculo de pouso, anéis das 3 lições, fila, V, lugar de cada filhote no Santuário, tempos da festa, cor do primeiro poder | `Games/ilhas-dos-dragoes/ilha-parte3.js` (3A), trocando só os imports |
| `pecas-parte3.js` | Peças novas: `circuloDePouso`, `primeiroPoder`, `estouroDeFogos`, `zzz` | `Games/ilhas-dos-dragoes/cena/pecas-parte3.js` (3B, 3D). **`poleiro()` não vai**: o jogo já tem os poleiros ([segredos.js:130](../../../Games/ilhas-dos-dragoes/cena/segredos.js#L130)); a R3 só os desenha porque não carrega os segredos |
| `parte3.css` | Só o que é novo | fim de `ilhas-dos-dragoes.css`, seção “ILHA MISTERIOSA — PARTE 3” |
| `telas.js` | Marcação alvo das telas (HUD estático e telas novas) | não vai; o jogo monta as telas em `index.html` e no HUD, com estas classes |
| `cena.js`, `index.html`, `capturar.mjs` | A página da referência e o capturador | não vão |

Os **nomes dos filhotes** nas telas são exemplos. Faísca e Neblina são os que a Elis já deu (ela escreveu
“faisca”); os outros 5 ela ainda vai dar. O jogo usa os nomes do jogo salvo, como digitados.

## As capturas (pasta `capturas/`)

### Cenas

| Captura | O que mostra | O que a etapa precisa acertar |
|---|---|---|
| `licao-1.jpg` | Lição 1 no Desafio: ela e 3 filhotes já pousados no círculo; 4 descem do anel sobre o mar, em fila | Círculo de areia clara na areia preta, borda de pedrinhas brancas, bandeirinha laranja do lado do mar; anel de vento a uns 38 m, 7 m acima do chão do círculo |
| `licao-1-passeio.jpg` | O mesmo no Passeio | Círculo de 8 m de raio (Desafio 3,5 m, Aventura 5 m) |
| `licao-2.jpg` | Lição 2: a escada de anéis em volta da cratera; ela vai para o anel alto (aceso), a fila vem atrás | Anéis alternando alto e baixo; o próximo é dourado, os outros brancos; a fila passa pelos mesmos anéis |
| `licao-3.jpg` | Lição 3, de cima: os anéis em volta da ilha; a fila no norte; o círculo no berçário | 6 anéis no Desafio e na Aventura, 4 no Passeio |
| `cochilo.jpg` | O filhote da lua dormindo na palmeira, com “z z”; ela chegando | Olhos fechados (o `scale.y = 0.12` do piscar), cabeça baixa, de frente para o mar |
| `voo-v.jpg` | O grande voo: ela na ponta e os 7 filhotes em V, sobre a Ilha do Ninho | `FORMACAO_V`: 3,4 m entre as fileiras, 3,2 m para o lado, cada fileira 0,5 m mais alta |
| `chegada.jpg` | Chegada ao Santuário, de tarde: 4 filhotes ao lado do pai ou da mãe, 3 ainda descendo | Cada filhote a 21 m do centro, 7° depois do poleiro do adulto (`lugarNoSantuario`) |
| `festa.jpg` | Festa de noite: a vez da brasa; o filhote sopra a faisquinha e os fogos abrem na cor dele | Fogos de malha (sem partícula) na cor do primeiro poder; o adulto comemora no poleiro |
| `santuario.jpg` | Depois do fim (F6): o filhote da brasa mora ao lado do pai; ela chega para o pedido do dia | De dia o dragão-lua adulto não está; o filhote dele cochila ao lado do poleiro |

### Telas

| Captura | O que mostra |
|---|---|
| `tela-licao-1.jpg` | Painel “Escola de voo” no lugar do termômetro, com os 7 filhotes e o estado de cada um; pista da lição 1 no Desafio; tecla **F foto** nas teclas |
| `tela-licao-3.jpg` | Lição 3: o filhote da lua “cochilando…” em amarelo; a pista diz o rumo do anel aceso (aqui, noroeste) e a bússola mostra para onde ela olha |
| `tela-bando.jpg` | Painel “O bando” (7 de 7 juntos) e a fala do filhote quando ela aperta R |
| `tela-festa-noite.jpg` | Chegou de dia: o dragão-brasa pede para esperar a noite, com “Dormir até a noite” e “Agora não” |
| `tela-cartao-final.jpg` | Cartão final na moldura do Festival: os 7 filhotes com nome e dia em que chocaram, 3 números, “Tirar foto F” e “Continuar explorando” |
| `tela-passeios.jpg` | Página “Passeios” do caderno: uma linha por filhote, com os carimbos dos passeios feitos; à direita, o último passeio e o pedido de hoje |
| `tela-pedido.jpg` | O pedido do dia no Desafio: só o quadrado (“Ele mora no quadrado G3.”) |
| `tela-pedido-passeio.jpg` | O mesmo no Passeio: “A seta mostra o caminho!” |
| `tela-foto.jpg` | O clarão da foto e o aviso “Foto salva! Está na pasta Downloads.” |

## Medidas (1366×768)

Medidas na página com `capturar.mjs` (`capturas/medidas.json`). As caixas do HUD que já existem (cartão do
dragão, bússola, botões, pista, teclas) ficam como no jogo de hoje.

| Elemento | Posição e tamanho | Regra |
|---|---|---|
| Painel “Escola de voo” | x 1174, y 116, 176 × 396 (lição 1) | A caixa do termômetro: `top 116`, `right 16`, largura 176. Termina em y ≤ 520, longe das teclas (y 670) |
| Linha de filhote no painel | bolinha 32 px; nome 16 px negrito; estado 14 px | Nome longo corta com “…”, numa linha só |
| Painel “O bando” | x 1174, y 116, 176 × 150 | 7 bolinhas de 30 px em 2 linhas; “7 de 7 juntos” em verde |
| Fala do filhote / balão do pedido | x 16, y 605, 560 × 147 | O `.hud-coruja-conversa` do jogo; a pista da Coruja some enquanto o balão está aberto |
| Bolinha do pedido | 64 px | A figura da espécie no círculo da cor do primeiro poder |
| Cartão final | 760 px de largura no máximo, altura ≤ 94% da tela | 7 colunas de filhote (bolinha de 56 px, nome 16 px, dia 13 px) e 3 números lado a lado |
| Página “Passeios” | linha de 54 px; carimbo de 54 px | 4 lugares por filhote; o carimbo feito é vermelho tracejado e torto (−8°); o vazio é bege tracejado |
| Aviso da foto | centrado, y 116, 409 × 54 | Some sozinho depois de 2 s; o clarão (branco, 35%) dura 0,15 s |
| Cor de cada filhote | brasa `#ff7a2a`, nuvem `#9fd6ff`, folha `#6fcf5a`, água `#39a7ff`, cristal `#d59cff`, gelo `#d8f6ff`, lua `#fff0a8` | A mesma cor no primeiro poder, nos fogos, na bolinha e no carimbo |

Nenhuma caixa nova corta texto. (Os botões redondos aparecem como “cortando” em `medidas.json` por causa da
tecla pendurada embaixo, M, C e P; é assim no jogo de hoje.)

## O que a R3 mostrou (vale para o plano)

1. **A palmeira do cochilo estava no mar.** Em `pontoNoLado(sombra + 32, 0.93)` o chão fica 5,5 m abaixo da
   água. Corrigido: o cochilo agora usa uma das 8 palmeiras fixas da praia (`plantasDaIlha(3)`, a de
   (−260,5; 549,9)), que o jogo já desenha. Não há palmeira nova, e o topo dela sai do mesmo giro do
   espalhamento (`índice × 1,7`). Regra para a 3B: todo ponto fixo da Parte 3 tem teste de que o chão ali
   fica acima de 0,8 m.
2. **O círculo do Passeio (8 m) engolia palmeiras.** O ponto fixo antigo ficava a 4,4 m de uma palmeira.
   Corrigido: `escolherCirculoDePouso(mudas, nivel)` procura na praia inteira, do mais perto do ponto
   preferido para o mais longe, o primeiro lugar de areia sem planta fixa nem muda até o raio máximo do
   nível + 1 m, longe das fumarolas e do berçário. O jogo escolhe uma vez e guarda. Medido com sorteios de
   coqueiros como a Elis pode plantar (1 no Passeio e na Aventura, 3 no Desafio): 1.500 de 1.500 com lugar
   livre, a até 20 m do preferido. Os anéis da lição 1 e o começo da volta da lição 3 seguem o círculo.
3. **O rumo da pista da lição 3 tem de ser calculado.** Um texto fixo (“sudoeste”) estava errado para a
   posição dela. A pista usa `rumoEntre` (pistas.js), como as outras pistas do jogo.
4. **O filhote dormindo fecha os olhos.** O jogo já tem o piscar (`olho.scale.y = 0.12`,
   [dragao.js:788](../../../Games/ilhas-dos-dragoes/cena/dragao.js#L788)); o cochilo usa o mesmo, parado.
5. **Fogos de malha.** As partículas não aparecem na captura. A festa da referência usa esferas
   (`estouroDeFogos`); o jogo pode usar as partículas do Festival, mas a captura da 3D tem de mostrar os fogos.

## Fora da R3

- Som (nada a ver na captura).
- Animação: as capturas são um quadro parado. O movimento da fila, do V e da festa fica nos critérios do plano.
- O desempenho: a 3A mede no jogo, antes de construir (teto de 260 em voo e 330 no Santuário, F13).

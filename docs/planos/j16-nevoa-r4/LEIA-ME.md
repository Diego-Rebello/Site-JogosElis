# R4 — Referência da Fase 1 do “Além da névoa” (“A travessia”)

Alvo visual das Etapas N1A a N1D ([proposta](../PROPOSTA-J16-ALEM-DA-NEVOA.md), decisões Z1–Z16 de 2026-12-19;
[plano das Fases 0 e 1](../PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md)). **Não é o jogo:** é uma página que monta as
cenas com as peças do jogo e mostra as telas novas em DOM/CSS. As etapas copiam daqui as regras, as peças e as
medidas, e comparam o resultado com as capturas.

Feita e conferida pelo Claude em 2026-12-19. **Aprovada pelo Diego em 2026-12-19.**

## Como abrir

```bash
npm run dev
# http://localhost:5173/docs/planos/j16-nevoa-r4/?vista=parede
```

| Parâmetro | Valores |
|---|---|
| `vista` | `parede-longe`, `parede`, `entrando`, `branco`, `coruja`, `chegada`, `volta`, `acampamento`, `acampamento-noite`, `mesa` |
| `tela` | `abertura`, `folha-rasgada`, `pista`, `cortina`, `chegada`, `acampamento`, `mesa`, `mesa-dica`, `mesa-conta`, `mesa-pronta`, `mapa`, `caderno`, `pausa` |
| `folha` | `1` ou `2` (só com `tela=mapa`) |
| `nivel` | `passeio`, `aventura`, `desafio` (padrão: `desafio`, o da Elis) |

Capturas (1366×768, o PC da Elis), com o servidor rodando:

```bash
node docs/planos/j16-nevoa-r4/capturar.mjs http://localhost:5173            # todas + medidas.json
node docs/planos/j16-nevoa-r4/capturar.mjs http://localhost:5173 parede     # só uma
```

O Chrome sem janela usa SwiftShader: a imagem é igual em qualquer Mac, mas **partículas (`THREE.Points`) não
aparecem** e o tempo de quadro não vale nada. Por isso tudo o que a R4 mostra é malha. As chamadas em
`medidas.json` são **da referência**, que não monta tudo o que o jogo monta. A medida que vale é a do jogo, com
`?medir` no `npm run dev`.

## Arquivos

| Arquivo | O que é | Destino no jogo |
|---|---|---|
| `folhas.js` | As duas folhas: centro, letras, quadrado de um ponto, centro de um quadrado, distância em quadrados | `Games/ilhas-dos-dragoes/folhas.js` (N0B), sem mudar nada; fica no principal |
| `ilha-das-pegadas.js` | Centro, raio, praia oeste e acampamento (valem); miolo da ilha (**rascunho até a R5**) | `Games/ilhas-dos-dragoes/ilha-das-pegadas.js` (N0D), trocando só o import |
| `travessia.js` | A passagem, os tempos, as peças do acampamento, a Mesa do Mapa (pedidos, dicas e conta) | `Games/ilhas-dos-dragoes/travessia.js` (N1B) |
| `pecas-alem.js` | `paredeDeNevoa`, `vultosDaNevoa`, `barraca`, `fogueira`, `mesaDoMapa`, `bandeiraDoAcampamento` e as cores da névoa | `Games/ilhas-dos-dragoes/cena/pecas-alem.js` (N1B, N1C) |
| `alem.css` | Só o que é novo | fim de `ilhas-dos-dragoes.css`, seção “ALÉM DA NÉVOA — FASE 1” |
| `figuras/*.svg` | `nevoa`, `barraca` e `pegada`, desenhos nossos | `public/figuras/dragoes/` (N1A a N1D) |
| `telas.js` | Marcação alvo das telas. `desenharFolha2` (o mapa em papel) é para copiar | só `desenharFolha2` vai, para o pedaço `alem` (N1D) |
| `cena.js`, `index.html`, `capturar.mjs` | A página da referência e o capturador | não vão |

## As capturas (pasta `capturas/`)

### Cenas

| Captura | O que mostra | O que a etapa precisa acertar |
|---|---|---|
| `parede-longe.jpg` | A parede vista de longe, com uma ilha de casa por perto | Ela é parte do horizonte: branca, baixa e comprida. Não parece bloco nem muro |
| `parede.jpg` | De perto, voando em G5 | Tufos macios, sem contorno. A base some no mar. O meio é mais claro que as pontas |
| `entrando.jpg` | O começo da travessia | Os tufos ficam transparentes perto da câmera: nenhum cobre o dragão |
| `branco.jpg` | O meio, com vultos de nuvem | A mesma cor da cortina (`#eef4f6`): não se vê quando a cena vira cortina |
| `chegada.jpg` | Do outro lado: mar mais escuro, névoa perto e a ilha surgindo | A barraca aparece no primeiro olhar; a ilha some para dentro da névoa |
| `volta.jpg` | A parede vista da folha 2, para voltar | A mesma parede, do outro lado |
| `acampamento.jpg` | Barraca, fogueira, Mesa do Mapa, bandeira e o dragão-folha esperando | Tudo no terraço plano, a 3 m da água. A boca da barraca olha para o mar |
| `acampamento-noite.jpg` | O mesmo, de noite | A fogueira ilumina a barraca e a Mesa sem estourar o branco |
| `mesa.jpg` | A Mesa de perto | O papel em branco na mesa, com peso de pedra |

### Telas

| Captura | O que mostra |
|---|---|
| `tela-abertura.jpg` | A Coruja, no poleiro da casa dela, chama: “Elis, venha ver uma coisa.” |
| `tela-folha-rasgada.jpg` | O cartão “A metade rasgada”: o mapa de hoje, a borda rasgada e o lugar da metade que falta |
| `tela-pista.jpg` · `tela-pista-passeio.jpg` | A pista da passagem no Desafio (só o quadrado) e no Passeio (seta) |
| `tela-cortina.jpg` | A cortina de névoa, com a fala da travessia |
| `tela-chegada.jpg` | O HUD na folha 2: contador “2 de 3” com a figura da névoa e a pista da praia |
| `tela-acampamento.jpg` | O dragão-folha convida para a Mesa: “Vamos!” / “Agora não” |
| `tela-mesa-passeio.jpg` | A Mesa no Passeio: o quadrado certo pisca |
| `tela-mesa-aventura.jpg` | Na Aventura: “O meio dela fica no quadrado K5. Onde ele está no mapa?” |
| `tela-mesa-desafio.jpg` | No Desafio: “O meio dela fica 2 quadrados a leste da passagem.” |
| `tela-mesa-dica.jpg` | Ela clicou no K4: a Coruja diz o que ela clicou e o que olhar em seguida |
| `tela-mesa-conta.jpg` | A conta do Desafio, com 3 respostas |
| `tela-mesa-pronta.jpg` | A ilha desenhada no papel: “O mapa começou!” |
| `tela-mapa-folha-1.jpg` · `tela-mapa-folha-2.jpg` | As duas páginas do mapa, com as abas A–H e I–P |
| `tela-caderno.jpg` | A aba “Além da Névoa”, com as 3 entradas da Fase 1 |
| `tela-pausa.jpg` | A linha “Além da névoa” na pausa, com “Voltar para o Ninho” |

O nome do dragão e os contadores do HUD são exemplos. O jogo usa os do jogo salvo.

## Medidas (1366×768)

Medidas na página com `capturar.mjs` (`capturas/medidas.json`). As caixas do HUD e do mapa que já existem ficam
como no jogo de hoje.

| Elemento | Posição e tamanho | Regra |
|---|---|---|
| Mapa na Mesa e nas 2 páginas | x 123, y 60, 648 × 648; quadrado de 80 × 80 | O mesmo quadro do mapa de hoje |
| Abas das folhas | y 60, 44 px de altura; 173 e 187 de largura | Acima do título, na coluna da direita |
| Legenda da Mesa | x 795, y 113, 448 × 156 | Uma linha por lugar: figura, nome e quadrado; a da vez em amarelo |
| Pedido da Mesa | x 795, y 283, 448 de largura | Texto de 20 px |
| Respostas da conta | 3 botões de 56 px de altura, em 412 de largura | Lado a lado |
| Dica | 448 × 71 | Com a Coruja; nunca vermelha |
| Escala | 448 × 24 | A régua tem **o tamanho de 1 quadrado** na tela |
| Folha rasgada | x 303, y 150, 760 × 380 | Duas metades do mesmo tamanho |
| Balão do acampamento | x 16, y 578, 560 × 174 | O `.hud-coruja-conversa` do jogo |
| Contador na folha 2 | x 170, y 165, 80 × 25 | No lugar do contador da ilha |
| Abas do caderno | 540 × 94 (8 abas em 2 linhas) | Nenhuma aba corta o nome |
| “Voltar para o Ninho” | 195 × 44, na linha de y 435 | Só na folha 2 |
| Cortina | tela inteira; fala de 30 px | Cor `#eef4f6`, a mesma da névoa da cena |

Nenhuma caixa nova corta texto. O mapa, os botões redondos e a cortina aparecem como “cortando” em
`medidas.json`: são as letras penduradas fora do quadro, as teclas M, C e P, e os vultos que passam da beira.

## O que a R4 mostrou (vale para o plano)

1. **As duas folhas usam uma coordenada só.** A folha 2 é x de 800 a 2.400, e o x diz em que folha ela está. Eu
   testei a alternativa, cada folha começando do zero: os lugares, as estrelas e os obstáculos da folha 1 viravam
   fantasmas na folha 2. Com 40.000 pontos sorteados, o quadrado da folha 1 saiu sempre igual ao do jogo de hoje.
2. **A passagem mudou de lugar em relação à proposta.** A travessia começa a 700 m do centro de cada folha, porque
   o vento sopra a partir de 720 m. Ela aparece 15 m para dentro, em x = 915. Da chegada até a praia são **143 m**,
   e não 170. Do Santuário até a passagem são 753 m, e não 810: uns 25 s.
3. **A parede acrescenta 2 chamadas à folha 1.** A Z12 pedia “nenhuma a mais”. Vale só depois de aberta e só
   olhando para lá. É a decisão V4 do plano.
4. **Tufo com contorno parece algodão.** O que deu névoa foi tufo que some na beirada e perto da câmera (de 46 a
   10 m).
5. **Quatro coisas têm a mesma cor:** a névoa da cena, o horizonte do céu, a parte baixa do céu e a cortina. Se uma
   sair diferente, aparece uma linha no horizonte.
6. **Nuvens, mar e fundo do mar são centrados em (0, 0)** no jogo de hoje. Na folha 2, precisam do centro da folha.
   Sem isso, não há nuvem no céu, e o plano do fundo acaba em x = 2.500.
7. **A Ilha Misteriosa continua ligada na folha 2.** Sem ela em `definirIlhasExtras`, a página A–H do mapa a perde.
   Na folha 1, as ilhas novas **não** entram na lista: apareceriam nas listas e nos mirantes.
8. **Uma ilha ocupa vários quadrados.** Por isso a Mesa pergunta pelo **meio** dela.
9. **Com 1 quadrado não há conta:** a escala já é a resposta. Na Fase 1, só a Ilha das Pegadas tem a pergunta dos
   metros.
10. **A cabeça da Coruja fica dentro das folhas da árvore no jogo de hoje.** Ninguém via porque a câmera nunca chega
    ali. A R4 sobe as 3 copas 3 m e estica o tronco. É a decisão V11.
11. **A parede não pesa.** Medi na placa do Mac, com e sem ela, e a diferença ficou dentro do ruído da medida.

## Fora da R4

- Som.
- Animação: as capturas são um quadro parado. O movimento da parede está em `paredeDeNevoa().userData.atualizar(t)`.
- O miolo da Ilha das Pegadas (paredões, vulcão, vale): é rascunho, e a R5 desenha o definitivo. **A praia oeste
  (x < 1130) não muda mais.**
- O desempenho no jogo: é medido na N0D e na N1B a N1D.

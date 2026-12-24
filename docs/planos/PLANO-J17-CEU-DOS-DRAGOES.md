# Plano J17 — **Céu dos Dragões** (jogo novo da Elis)

> Escrito em 2026-12-23, a pedido do Diego, depois do sucesso da caixa de areia da escavadeira (P22).
> **Situação:** plano e prova técnica das nuvens prontos. As quatro perguntas foram respondidas em 2026-12-23. A **Fase 1 (retrato)** foi aprovada pelo Diego em 2026-12-23. A **Fase 2 (protótipo jogável)** está pronta para ele jogar, na branch `j17-ceu-dos-dragoes`.
> Para abrir: `npm run dev` nessa branch e depois `http://localhost:5173/Games/ceu-dos-dragoes/`.
> O nome é provisório.

## A ideia

Ela voa num dragão, no fim da tarde, entre torres de nuvem altas como montanhas, com o mar e as ilhas lá embaixo.

Na escavadeira, o chão é o brinquedo. Aqui, **o céu é o brinquedo**: a nuvem é de verdade, tem volume, e ela mexe nela. O
dragão atravessa e deixa um túnel. O fogo abre um buraco, e o sol entra por ele. Nuvem juntada escurece e chove na ilha.

**Não é o Ilhas dos Dragões de novo.** Lá há história, caderno, amigos e pistas, num mundo de desenho animado que já vem pronto.
Aqui não há tarefa: há um céu bonito como cena de filme, que muda conforme ela brinca.

## O que ela faz com o céu

| O que ela faz | O que acontece | Quando entra |
|---|---|---|
| Atravessa uma nuvem | abre um túnel que fecha devagar; a névoa gira na ponta das asas | protótipo |
| Sopra fogo | a nuvem acende por dentro, abre um buraco e um raio de sol desce até o mar | protótipo |
| Voa rente ao mar | as asas levantam água | protótipo |
| Dá uma pirueta | um anel de névoa se abre em volta dela | protótipo |
| Junta nuvem | deixa um rastro branco que fica: dá para desenhar, escrever o nome, fazer um castelo | depois |
| Junta muita nuvem | ela escurece, chove, a ilha seca fica verde e aparece o arco-íris | depois |
| Sopra dentro da nuvem escura | relâmpago por dentro da nuvem, sem susto | depois |
| Chama os dragões do horizonte | o bando vem e voa junto, em V | depois |

Tudo o que puxa a brincadeira está à vista desde o começo: um cânion de nuvens à frente, uma ilha seca, uma nuvem escura num
canto e dragões ao longe. Não há jeito de errar: o dragão desvia da pedra e do mar sozinho.

**Como ela voa.** O jogo segue o último que ela mexeu, sem menu:

| | Mouse | Teclas do Ilhas dos Dragões |
|---|---|---|
| Virar, subir e descer | o dragão vai para onde o mouse aponta | A e D viram, Espaço sobe, Shift desce |
| Acelerar e frear | W e S | W e S |
| Soprar fogo | botão esquerdo | E |
| Juntar nuvem | botão direito | Q |
| Pirueta | R | R |

**Surpresas escondidas** (Fase 4, sem lista nem aviso): um ninho dentro de uma nuvem grande, que só se acha furando; uma ilha
que floresce com a chuva; uma baleia que salta onde o sol bate no mar; dragões que passam a voar com ela.

## O visual, que é o que mais importa

O alvo é a imagem que o Diego mandou: dragão grande em primeiro plano, contraluz dourado, nuvem com relevo de couve-flor, mar
escuro e pedra verde lá embaixo.

**Como é julgado, nesta ordem:**

1. **Impressiona parado?** Qualquer captura, em qualquer direção, deve parecer cena de filme: nítida, cheia de luz e com
   profundidade. Nada chapado, borrado ou lavado.
2. **Impressiona mexendo?** O corpo do dragão acompanha a curva, a asa pesa no ar, a nuvem passa perto e dá velocidade.
3. **A nuvem obedece?** Ela fura, junta e vê o resultado na hora.
4. **A Elis joga sem explicação?** Ela voa e fura a primeira nuvem no primeiro minuto.
5. **Roda liso?** Perto de 60 quadros por segundo no Mac do Diego. Em computador mais fraco, a nitidez baixa sozinha.

**A tela fica limpa.** Da imagem, ficam de fora a missão, as barras e a mira. Sobram os botões de casa, foto e som. Cada comando
é ensinado por um desenho pequeno, só na primeira vez.

## O que a prova técnica mostrou

Uma cena de teste, feita em 2026-12-23, para saber se a ideia cabe no navegador. Não é o jogo.

| O cânion de nuvens | Um túnel furado, visto de dentro |
|---|---|
| ![Torres de nuvem, mar e ilhas](j17-ceu-dos-dragoes/prova/1-canion.jpg) | ![Buraco aberto no meio da nuvem](j17-ceu-dos-dragoes/prova/2-tunel-furado.jpg) |

- **Dá para fazer.** Num M1, em 1440 × 810, o quadro levou de 5 a 10 ms, e 60 quadros por segundo pedem até 16. A medida variou
  bastante, foi feita com a imagem parada e sem o dragão à vista.
- **Mexer na nuvem é barato.** Furar um túnel de 900 m leva menos de 2 ms. Refazer a luz do céu inteiro leva uns 70 ms, então
  no jogo ela é refeita aos pedaços.
- **Ainda falta para a imagem do Diego:** relevo mais nítido na nuvem, contraste entre sol e sombra, menos névoa bege nas ilhas,
  mar mais escuro e, principalmente, o dragão.

## Fase 1: o retrato

O dragão passeia sozinho pelo cânion e a câmera troca de ângulo. Arrastar gira em volta dele; a roda aproxima.

- **Dragão:** esculpido por um programa (`forja/`), que funde músculos como argila e gera a malha pronta (`cena/dragao.bin`,
  3,7 MB comprimido). O jogo só carrega o resultado. Tem 68 ossos, escamas, placas na barriga e asas que deixam a luz passar.
- **Mundo:** nuvem com volume, na mesma grade que depois vai ser furada; mar, ilhas com mata e outros dragões ao longe.
- **Medido em 2026-12-23 (M1, janela de 1440 × 810 em tela retina, Chrome sem janela):** 16,7 ms por quadro na mediana, 17,5 ms
  em 95% deles. A cena abre em 1,3 s, fora o tempo de baixar o arquivo. O jogo baixa e sobe a nitidez sozinho.
- **Mexer no dragão:** mudar `forja/anatomia.mjs`, rodar `node forjar.mjs 0.046` dentro de `forja/` (uns 8 s) e olhar em
  `forja/estudio.html`. As fotos saem com `node forja/fotografar.mjs <pasta> 'index.html?foto&parada'`.

## Fase 2: o protótipo

Na capa, o dragão passeia sozinho. Em “Voar”, quem manda é ela, com os comandos da tabela lá de cima (juntar nuvem entrou na Fase 4).

- **Nuvem:** atravessar abre um túnel; o fogo abre um buraco maior, com a borda em brasa. O que foi furado fecha em uns dois
  minutos e meio (`FECHA`, em `nuvem.js`). A luz é refeita em fatias, algumas por quadro, então o sol entra logo pelo buraco.
- **Mundo sem beira:** nuvens e ilhas se repetem a cada 2.880 m. Ela pode voar para qualquer lado, sem parede.
- **Não há como bater:** o dragão enxerga a pedra 300 m à frente e sobe sozinho. Sobre o mar, desce até uns 6 m.
- **Fogo:** vai para onde o mouse aponta, até uns 30 graus para o lado. A câmera sai de trás para mostrar o jato.
- **Parada:** depois de uns 25 s sem mexer, ele passeia sozinho e a câmera volta ao modo de cinema.
- **Dicas:** uma por vez, só até ela fazer. Ficam guardadas em `jogos-elis:ceu-dicas`.
- **Conferir sem jogar:** `?foto` monta a cena parada e `__ceu.passar(segundos, { virar, subir, acelerar, fogo, pirueta })` joga.

### Ajustes depois que o Diego jogou (2026-12-23)

- **Mar piscando perto da ilha:** a areia rasa e o mar disputavam a mesma profundidade. O fundo abaixo de 12 cm não é mais desenhado, e o mar fica sempre um pouco atrás.
- **Ilha:** pedra em camadas com fraturas, musgo e pé molhado; capim em riscos; árvores com tronco e folhas recortadas; moitas; sombra comprida e escuro no pé das árvores (calculados ao abrir); espuma na beira.
- **Buraco do fogo:** menor (raio 92), mais fundo e mais no centro da tela; a borda fica em brasa e esfria do amarelo ao vermelho.
- **Asa:** cada dedo dobra no próprio eixo, a ponta não pende mais na descida e passa mais luz na sombra.
- **Crítica (duas rodadas):** ilha 6,5 e depois 6; furo 5,5 e depois 8; asa 7,5 nas duas. Pedra, espuma e luz da asa mudaram de novo depois da última nota.

## Os dois riscos

1. **O dragão.** É o que mais aparece e o mais difícil. O do Ilhas dos Dragões é de desenho animado e não serve. Por isso ele é
   feito antes do resto do jogo e tem aprovação própria (Fase 1).
2. **Computador fraco.** Nuvem com volume pesa na placa de vídeo mais do que qualquer outra coisa do site. Num computador sem
   placa boa, ela vai ficar mais macia, e o jogo talvez rode perto de 30 quadros por segundo. É estimativa: não foi medido.

## Fase 4, primeira ideia: juntar nuvem e chuva (2026-12-23)

- **Juntar nuvem:** botão direito ou Q. O dragão sopra branco, voa mais devagar e a nuvem cresce à frente dele. Ela fica no céu e o fogo fura.
- **Chuva:** cerca de 3,4 s juntando no mesmo lugar. A nuvem incha, escurece e chove por 46 s. De costas para o sol, aparece o arco-íris.
- **Ilha que floresce:** onde chove, o capim fica verde, as árvores crescem e abrem flores. Duas ilhas começam secas. Nada avisa.
- **Ilhas:** eram nove placas quadradas, com terra cortada na beira e placas que se cruzavam. Agora é um terreno só, contínuo.
- **Fogo:** alcança 110 m (antes, uns 500 m) e o buraco ficou menor (66 m de raio; antes, 92 m).
- **Nitidez automática:** cai enquanto ela junta nuvem e volta em cerca de 20 s.
- **Crítica independente (uma rodada):** de 5,5 a 8,5. O que ela apontou foi corrigido depois, sem nova nota.
- **Fraco:** nuvem muito grossa não é atravessada pelo fogo, a borda da nuvem fica quadriculada enquanto cresce, e a pedra de perto.

## Fase 4, o resto das ideias (2026-12-23)

- **Água na lente (pedido do Diego):** chuva, mar e névoa molham a lente. A gota gruda, junta com as vizinhas, engorda e escorre com o vento, deixando um rastro de contas. Quanto mais rápido, mais depressa limpa. A queda da baleia joga uma onda.
- **Ninhos:** três nuvens têm um brilho dourado por dentro. De perto a nuvem se abre, o ovo choca e o filhote passa a voar com ela.
- **Bando:** três filhotes e dois adultos soltos no céu. O adulto se junta quando ela voa perto dele por 1 s. Todos sopram fogo com ela e repetem a pirueta, um depois do outro.
- **Baleia:** sopra ao longe para chamar. Voando baixo sobre o mar por uns 3 s, ela salta ao lado.
- **Relâmpago:** cai sozinho na nuvem que chove, ou na hora, se ela soprar fogo nessa nuvem. Nunca pisca duas vezes em menos de 1,8 s.
- **Foto:** botão da câmera ou F. O jogo para por um instante, desenha mais nítido e mostra a foto, com “Guardar foto”.
- **Céu guardado:** nuvens juntadas, terra florida, ninhos abertos e amigos ficam neste computador (IndexedDB, sozinho, a cada 12 s se algo mudou). Na capa há “Começar um céu novo”, com dois cliques. A nuvem que choveu se desmancha, para o céu não entupir.
- **Quadriculado na nuvem que cresce:** corrigido.

## Fases

| Fase | O que entra | Termina quando |
|---|---|---|
| **1 · Retrato** | o dragão batendo asa no cânion de nuvens, com a luz final; ainda não se joga | o Diego olha e diz se impressiona |
| **2 · Protótipo** | voar, furar, soprar fogo, pirueta, rente ao mar, som | o Diego joga |
| **3 · Ajuste** | o que o Diego e a Elis disserem | o Diego aprova |
| **4 · Mais brincadeira** | juntar nuvem, chuva e ilha verde, relâmpago, bando, surpresas, céu guardado, foto | uma ideia por vez, na ordem que ele escolher |
| **5 · No ar** | cartão na página da Elis, entrada no Vite, sem internet, README e suíte inteira | só com o ok do Diego |

Nas Fases 1 e 2: versão bruta primeiro, inteira. Depois, olhar as capturas, dar zoom e consertar sempre o que estiver pior. Um
agente que não viu o trabalho compara com a imagem de referência, em até duas rodadas.

## Já resolvido, a menos que o Diego mude

- **Hora do dia:** fim de tarde. Outras horas, só depois.
- **Dragão:** imponente e de cara boa, sem dente à mostra. Ela escolhe a cor em poucas combinações já bonitas.
- **Cavaleira:** uma menina de cabelo ao vento, vista de costas, pequena na tela.
- **Texto e voz:** nenhuma voz e quase nenhum texto. Sem estrela e sem tempo.
- **Tablet:** depois. O protótipo é para computador.
- **Dependências:** nenhuma nova. É o three.js 0.187 que o site já usa.

## Por dentro

| Arquivo em `Games/ceu-dos-dragoes/` | O que faz |
|---|---|
| `nuvem.js` | grade de 160 × 44 × 160 com a densidade: furar, juntar, fechar devagar, chover. Só cálculo, com teste |
| `voo.js` | do comando ao voo: curva, mergulho, planar, desviar do chão. Só cálculo, com teste |
| `brincar.js` | o que o dragão faz com o céu: túnel, fogo, água e anel da pirueta |
| `gotas.js`, `raio.js`, `surpresas.js`, `amigos.js`, `chuva.js` | água na lente, relâmpago, ninhos e baleia, bando, chuva. Só cálculo, com teste |
| `foto.js` | a foto do voo |
| `guardar.js` | grava o céu em IndexedDB: o `localStorage` é pequeno e já guarda o jogo salvo do Ilhas dos Dragões |
| `cena/` | nuvens, céu, mar, ilhas, dragão, fogo e lente |
| `som.js`, `tela.js` | vento e asas feitos na hora; laço, comandos e câmera |

**Regras com teste:** furar só tira nuvem, juntar só põe; o dragão nunca entra na pedra nem fica preso na borda do mundo; um
guardado estragado abre o céu novo.

**Para rever a prova:** `node docs/planos/j17-ceu-dos-dragoes/prova/rodar.mjs 'vista=voo' 'vista=tunel&furo'` grava as imagens
na pasta da prova.

## Decidido pelo Diego em 2026-12-23

- **Dragão:** feito em código. Se o retrato da Fase 1 não convencer, a saída é comprar um modelo pronto.
- **Objetivo:** surpresas escondidas, sem lista, contador nem aviso.
- **Controle:** mouse e teclas, os dois. O jogo segue o que ela usar.
- **Prioridade:** visual máximo no Mac. No computador da Elis, a nitidez baixa sozinha.
- **Critério principal:** impressionar visualmente.

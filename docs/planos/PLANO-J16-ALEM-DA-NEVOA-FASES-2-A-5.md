# Plano J16 — “Além da névoa”, Fases 2 a 5: **as 3 ilhas e o Dragão-Névoa**

> Plano de execução escrito pelo Claude em 2026-12-19, a pedido do Diego, a partir da
> [proposta](PROPOSTA-J16-ALEM-DA-NEVOA.md) (decisões Z1–Z16) e do
> [plano das Fases 0 e 1](PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md) (V1–V14), que vem antes e continua valendo.
>
> **O que este plano fecha:** as regras, o jogo salvo, as etapas, os testes, as falas e as entradas do caderno.
> **O que ele deixa para as referências R5 a R8:** a arte, a posição exata das peças e as medidas das telas em px. Cada
> referência é feita e conferida pelo Claude antes da fase dela (W17).
>
> **Branch:** a mesma, `j16-alem-da-nevoa`. Um commit por etapa. **Nunca mesclar nem enviar sem o Diego.**

---

## 1. Resumo para o Diego

### O que a Elis ganha

| Fase | Etapas | O que entra | Vai para a `main` |
|---|---|---|---|
| **2 · Ilha das Pegadas** | R5 + N2A–N2F | a régua de pegadas, 4 bichos vivos, o filhote perdido e o 1.º farol | sim, **junto com a Fase 1** |
| **3 · Jardim Gigante** | R6 + N3A–N3E | a dança das abelhas, o pólen, a flor da noite e o 2.º farol | sim |
| **4 · Buraco Azul** | R7 + N4A–N4E | o mergulho de 60 m, a caverna, os bichos que brilham, a baleia e o 3.º farol | sim |
| **5 · O Dragão-Névoa** | R8 + N5A–N5D | os três rumos, a amizade, o nome dele, a névoa aberta e o cartão final | sim, e fim |

São 20 etapas e 4 referências. Cada fase fecha a própria história: se parar na 2 ou na 3, o jogo continua inteiro.

### O que eu achei testando o código

| Achado | O que o plano faz |
|---|---|
| **A parede do buraco joga o dragão para cima.** De frente para ela, a 60 m de fundo, ele sobe a 43 m/s e sai do buraco em 9 s, sem ela apertar nada | regra nova no mergulho: a parede segura (W7). É a primeira coisa da N4A |
| **Os três rumos lidos ao contrário também se cruzam**, a 10 m um do outro, em cima da Ilha das Pegadas | dica própria: “essa ilha você já conhece” (W13). A proposta dizia que só a resposta certa cruzava |
| **O Sol anda até 11° em 20 s**, perto do meio-dia. Enquanto ela voa até a flor, a dança já não aponta para lá | a tela da dança para o relógio, e as flores ficam a 40° ou mais uma da outra (W10) |
| **Uma pegada de 4 m não é de um dragão de 40 m.** A perna teria 16 m | ele tem **82 m** (W5): o adulto de hoje, 11 vezes maior, dá a pegada, a perna e o rabo certos |
| **O profundímetro de hoje mede o fundo do mar**, e não onde ela está | na Fase 4, ele mede a profundidade dela |
| **O jogo salvo descarta entradas do caderno que não conhece** | a N0C já guarda os ids de toda a expansão (W1) |

### Decisões novas (**aprovadas pelo Diego em 2026-12-19**)

O Diego escolheu a recomendação em todas, menos na **W11**: ele quis que a Elis junte os presentes nas ilhas.

As marcadas com ✳ mudam algum detalhe da proposta aprovada.

| # | Decisão | Por quê |
|---|---|---|
| W1 | **O jogo salvo das 5 fases entra inteiro na N0C**, mesmo sem uso: os campos das ilhas e os 32 ids do caderno. | Uma migração só, feita e testada uma vez. Cada fase seguinte não mexe no salvo. |
| W2 | **O Jardim e o Buraco Azul podem ficar começados ao mesmo tempo.** A pista segue a última ilha em que ela pousou. | A Z6 deixou a ordem livre. Guardar as duas é mais simples que perguntar se quer trocar. |
| W3 | **O amigo da vez vai para a ilha** depois da conversa no acampamento e espera ali, num lugar fixo. | Ele ajuda de perto, e não é preciso fazê-lo voar atrás dela. |
| W4 | **O filhote fujão só aparece do lado de lá.** Se ela voltar para casa, ele está no Santuário, como sempre. | Só uma folha existe por vez. Assim, o passeio e o pedido do dia continuam iguais. |
| W5 ✳ | **O Dragão-Névoa tem 82 m**, e não uns 40. | Bate com a pegada de 4 m e com o rabo de 40 m das pistas. O tamanho não pesa no computador. |
| W6 ✳ | **Com o farol aceso, a névoa corre o dia inteiro**, e não só na última hora da tarde. | Esperar a hora certa em 3 ilhas cansa e não ensina nada. |
| W7 | **No Buraco Azul, a parede segura o dragão** em vez de empurrar para cima. | Sem isso, não dá para explorar o fundo. Nas outras águas, nada muda. |
| W8 ✳ | **A caverna fica a 26 m**, e não a 40. | No Passeio, ela desce só até 30 m: com a caverna a 40, perderia essa parte. |
| W9 | **No Passeio, uma correnteza morna segura a 30 m**, com uma fala. | É um limite sem parede invisível nem susto. |
| W10 | **O relógio para enquanto ela lê a dança**, e as flores possíveis ficam a 40° ou mais uma da outra. | O Sol anda; a resposta não pode mudar no caminho. |
| W11 | **Ela junta os 3 presentes nas ilhas**, um em cada, depois de acender o farol de lá (3.5). | Escolha do Diego: mais exploração. Como o presente já aparece na fase de cada ilha, só volta lá quem passou sem pegar. |
| W12 ✳ | **Quando ele se assusta, ele não muda de lugar:** a névoa fecha e ele vira “morro” de novo, até ela parar. | Um dragão de 82 m numa ilha de 130 m de raio não tem para onde ir. E ela não perde o caminho andado. |
| W13 | **A ilha só abre com os 3 rumos certos.** Os outros cruzamentos ganham uma dica. | Ver o achado acima. |
| W14 ✳ | **Depois do fim, a passagem continua com cortina, mas clara e com arco-íris.** A parede vira duas nuvens baixas. | Trocar de folha recarrega a página e leva 2,7 s com o processador freado em 4 vezes: alguma coisa tem de cobrir. |
| W15 | **São 15 pedidos novos (25 viram 40)**, e o filhote do passeio atravessa junto só quando o pedido é de lá. | Sem isso, os pedidos novos seriam impossíveis: pela V7, atravessar termina o passeio. |
| W16 | **Ilha escondida pela névoa não é desenhada.** | Na R4, uma ilha sozinha já deu 277 mil triângulos, e o teto é 280 mil. |
| W17 | **Cada fase começa pela referência dela (R5 a R8) e para no seu ok.** O que a referência mudar volta para este plano, antes do código. | É a lição do Mercadinho: texto não segura a arte. |
| W18 | **Uma lista diz quais ilhas já estão prontas.** Nas outras, “ainda tem névoa demais ali”. | Dá para publicar uma fase por vez sem pista que leve a lugar nenhum. |

---

## 2. As referências R5 a R8

Cada uma é uma pasta como a da R4 (`j16-nevoa-r5/` a `j16-nevoa-r8/`), com módulos puros, peças, CSS, `capturar.mjs`,
capturas e `LEIA-ME.md`. As telas usam o quadro, as abas e os botões medidos na R4.

**Toda referência precisa mostrar:**
- cada cena **com a câmera do jogo**, além da câmera de enfeite (lição da 3B);
- as telas em 1366 × 768, sem texto cortado, letras de 18 px ou mais e alvos de 44 px ou mais;
- chamadas e triângulos de cada vista;
- o módulo da ilha testado no Node: praia inteira, lugares no seco e fora de pedra.

| Ref. | Cenas | Telas |
|---|---|---|
| **R5** Pegadas | ilha de longe; vale; as 3 trilhas no chão; os 4 bichos, sozinhos e na câmera do jogo; manada no raso e chamando; fujão na moita; farol apagado, aceso e de noite; a pegada de 4 m com ela ao lado | régua nos 3 níveis, com dica e com o dono; página “Régua de pegadas”; fujão; farol |
| **R6** Jardim | fechado e aberto; as 4 cores de flor, em botão e abertas; voando entre os caules; colmeia; pólen nas asas; flor da noite com mariposas; frutos; borboletas com o farol; o desenho do rabo, visto de cima | a dança nos 3 níveis; a fração; página “A dança das abelhas” |
| **R7** Buraco Azul | o anel visto de cima; a borda, por cima e por baixo; 5, 15, 26, 40 e 58 m, com e sem lanterna; parede de frente; caverna; caminho de luzes; filhote no anel; abertura do recife; salto ao pôr do sol | profundímetro de 60 m; a anotação da cor; a pergunta da estalactite |
| **R8** Dragão-Névoa | o “morro” de longe e de perto; olho abrindo; cabeça erguida; **ele ao lado dela, na câmera do jogo**; conversando; névoa se abrindo; chegada dos 14; passagem limpa; ele nadando no mar | os três rumos nos 3 níveis, com as 3 dicas; o nome; o cartão “O mapa inteiro”; página “Os três rumos” |

**O que cada referência não pode mudar** (o resto é livre):

| Ref. | Fixo |
|---|---|
| R5 | centro (1235, 20), raio 185, farol no centro e a praia oeste (x < 1130) da R4 |
| R6 | centro (1695, −395), raio 175, farol no centro |
| R7 | centro do anel (1700, 430), raio 165, farol **fora** do buraco (ver abaixo) |
| R8 | centro (2110, 20), raio 130 |

**Cuidado com o farol do Buraco Azul.** A proposta pôs todo farol no centro da ilha, e ali o centro é o buraco. O
**buraco** é que sai do centro: fica em (1730, 478), com 45 m de raio, e o farol continua em (1700, 430), na areia, para
os três rumos darem exatos. A R7 confere a folga: a borda do buraco fica a uns 12 m do farol e a uns 64 m da beira do
anel. Se a R7 achar lugar melhor para o buraco, ele pode mudar; **o farol, não**.

---

## 3. Regras e arquitetura

### 3.1 Onde mora o código

Tudo no pedaço `alem.js`. O principal não cresce, fora os textos das entradas.

| Arquivo | Novo/mexe | O quê | Fase |
|---|---|---|---|
| `alem-ilhas.js` | novo | o que as 3 ilhas têm em comum: etapas, farol, fujão, posto do amigo, `ILHAS_PRONTAS` | 2 |
| `ilha-das-pegadas.js` | troca | o miolo definitivo, da R5 | 2 |
| `jardim-gigante.js`, `buraco-azul.js`, `ilha-da-nevoa.js` | novos | relevo, cor e lugares, da R6, R7 e R8 | 3, 4, 5 |
| `alem-fase2.js` a `alem-fase5.js` | novos | a lógica de cada fase, pura: pistas, ações, passo | 2–5 |
| `alem-telas-2.js` a `alem-telas-5.js` | novos | as telas de cada fase | 2–5 |
| `cena/pecas-pegadas.js`, `-jardim.js`, `-azul.js`, `-nevoa.js` | novos | cópias das peças das referências | 2–5 |
| `cena/alem.js` | mexe | monta as peças da ilha e as tira de vista (3.4) | 2–5 |
| `bando.js` | não mexe | a fila que já existe serve para o pescoçudinho e para a baleia (3.6) | 2, 4 |
| `voo.js` | mexe | a parede e o limite do fundo, pelo contexto (3.7) | 4 |
| `mundo.js` | mexe | ilha que cava (3.7) | 4 |
| `cena/terreno.js`, `agua.js`, `ceu.js`, `camera.js` | mexe | o fundo com furo, a cor do fundo e o escuro (3.7) | 4 |
| `parte3.js`, `companhia.js` | mexe | os pedidos novos e o filhote que atravessa (3.8) | 5 |
| `dados.js`, `caderno-tela.js` | mexe | 29 entradas (Apêndice B) e 3 páginas especiais | 2–5 |

O `alem.js` carrega as 5 fases juntas: ela só o baixa com a névoa aberta, e o JS não tem teto.

### 3.2 O jogo salvo (W1)

Entra **na N0C**, junto com o que o plano das Fases 0 e 1 já pede. Depois disso, nenhuma etapa mexe no formato.

```js
// acrescentado a criarEstadoAlem(), em alem-base.js
{
  ilhas: {},        // { pegadas: { etapa, feitos, dados }, jardim: {…}, azul: {…} }; a ilha só aparece quando começa
  daVez: null,      // 'pegadas' | 'jardim' | 'azul': a ilha que a pista segue (W2)
  rumos: {},        // { pegadas: 90, … }: o que ela marcou na Mesa (Fase 5)
  presentes: {},    // { ramo: 'guardado' | 'entregue', flor: …, concha: … } (W11)
  nome: null,       // o nome que ela deu a ele
}
```

- **Regras do normalizador**, todas no principal e sem conhecer as fases: `etapa` é texto curto (até 32 letras);
  `feitos`, até 32 textos curtos sem repetir; `dados` passa pelo `limparDadosAmigo`; `rumos`, múltiplos de 45 entre 0 e
  315; `presentes`, até 8 ids curtos, cada um com `'guardado'` ou `'entregue'`; `nome` passa pelo `normalizarNome` do jogo, e vazio vira `null`.
- **Etapa que a versão não conhece fica guardada.** Quem lê é o pedaço, e ele trata o desconhecido como a primeira etapa
  da ilha, **sem salvar por cima**.
- **Caderno:** `IDS_DO_ALEM`, em `alem-base.js`, tem os 32 ids (Apêndice B). O `normalizarSalvo` guarda a entrada se o id
  está em `ENTRADA_POR_ID` **ou** em `IDS_DO_ALEM`. Um id sem texto ainda não aparece no caderno nem entra em conta
  nenhuma.
- **Tamanho:** o campo `alem` inteiro, no fim de tudo, tem de caber em 4 kB.

### 3.3 O caminho e as etapas

`alem.etapa` é o andamento geral. Cada ilha tem a sua em `alem.ilhas[id].etapa`.

| `alem.etapa` | O que acontece | Próxima |
|---|---|---|
| `pegadas` (onde a Fase 1 termina) | a Ilha das Pegadas inteira | `duas-ilhas`, com o 1.º farol |
| `duas-ilhas` | Jardim e Buraco Azul, em qualquer ordem | `tres-rumos`, com os 3 faróis |
| `tres-rumos` | a Mesa, com as 3 linhas | `morro` |
| `morro` | a amizade com ele | `nome` |
| `nome` | o painel do nome | `festa` |
| `festa` | a cena final e o cartão | `fim` |
| `fim` | o depois | — |

| Ilha | Etapas, em ordem |
|---|---|
| `pegadas` | `amigo` → `trilhas` → `filhote` → `fujao` → `farol` → `pegadona` → `fim` |
| `jardim` | `mapa` → `amigo` → `danca` → `polen` → `noite` → `frutos` → `fujao` → `farol` → `rabo` → `fim` |
| `azul` | `mapa` → `amigo` → `cores` → `caverna` → `luzes` → `baleia` → `fujao` → `farol` → `canto` → `fim` |

- **`mapa`:** na Mesa, ela põe a ilha no papel antes de ir. São dois lugares novos em `LUGARES_DA_MESA`, com a conta já
  conferida:

| Lugar | Quadrado | A partir de | No Desafio |
|---|---|---|---|
| Jardim Gigante | M3 | Ilha das Pegadas (K5) | 2 ao norte e 2 a leste: 4 × 200 = **800 m** |
| Buraco Azul | M7 | acampamento (J5) | 2 ao sul e 3 a leste: 5 × 200 = **1.000 m** |

- **`amigo`:** E no amigo, no acampamento. Ele diz o que quer ver, e na próxima vez já está no **posto** dele na ilha.
  Em `duas-ilhas`, os dois amigos esperam no acampamento; cada um só fala da ilha dele.
- **`daVez`** muda quando ela fala com o amigo ou quando pousa na ilha.
- **`ILHAS_PRONTAS`** (W18), em `alem-ilhas.js`: `['pegadas']` na Fase 2, e cada fase soma a sua. Ilha fora da lista não
  entra na Mesa, não tem amigo esperando e aparece como “???, ainda tem névoa demais”. Se só faltarem ilhas que não
  estão prontas, a pista diz isso, e não aponta para lugar nenhum.

### 3.4 A cena com 4 ilhas (W16)

- **O terreno das 4 ilhas é montado de uma vez**, com os 3 níveis de detalhe de hoje. Ilha que não está em
  `ILHAS_PRONTAS` não é montada.
- **Corte da névoa:** a cada meio segundo, some de vista o que é de uma ilha cuja borda está além do fim da névoa, com
  60 m de folga. Vale para o terreno (um setor por ilha), as plantas e as peças. O teste é: nada some nem aparece a menos
  de 98% da névoa.
- **A névoa da folha 2** depende de onde ela está e dos faróis: fim em 430 m no mar e em volta de ilha com farol apagado;
  em **650 m** em volta de ilha com farol aceso; em 1.100 m depois do `fim`. A troca leva 4 s e nunca dá salto.
- **Uma luz só para o Buraco Azul** (a lanterna), criada junto com a cena e apagada. Acender uma luz nova no meio do jogo
  faz o navegador refazer os materiais e trava a tela.

### 3.5 O farol, igual nas 3 ilhas

1. Apagado desde o começo. E antes da hora: “O farol está frio. Ainda falta alguma coisa nesta ilha.”
2. Na etapa `farol`, a até 12 m, o E usa o Sopro de brasa, **seja qual for o poder escolhido**, como nos alvos de hoje.
3. Ao acender: o fogo, um feixe de luz que gira (malha, sem luz de verdade), a névoa da ilha se abrindo em 4 s, o id em
   `alem.farois` e a entrada do caderno. Salva na hora.
4. **A névoa corre para o rumo da ilha dele** (W6): fiapos que saem do alto do farol e seguem reto até sumir. O rumo é
   **calculado** do farol até (2110, 20), nunca escrito à mão: 90°, 135° e 45°. Só é explicado na Fase 5. Antes, é uma
   fala: “Olhe! A névoa está correndo para algum lugar…”
5. Um teste cobra os 3 rumos com erro menor que 0,5°. **Quem mexer numa ilha mexe nas outras.**

**Os 3 presentes (W11).** Com o farol aceso, aparece um brilho na ilha:

| Ilha | Presente | Onde (a referência fixa o ponto) |
|---|---|---|
| Pegadas | `ramo`: um ramo do vale | perto da pegada de 4 m |
| Jardim | `flor`: uma flor que caiu inteira | na ponta do rabo desenhado nas flores |
| Buraco Azul | `concha`: uma concha que brilha | na entrada da caverna, a 26 m, para caber no Passeio |

- E a até 6 m guarda o presente, com uma fala, e salva. **Ela não sabe ainda para quem é.**
- É **opcional na fase da ilha**: não segura o fim dela nem a próxima. O brilho fica lá até ela pegar.
- **Na Fase 5, os 3 são precisos.** Se faltar algum, a pista diz em que ilha está, e o E em cima dele funciona igual.
- Cada presente aparece no caderno, na página da ilha, como um desenho pequeno, fora da conta.

### 3.6 Quem segue em fila

O pescoçudinho e o filhote de baleia usam o `passoDoBando` com **uma ordem de um só** e um `chao` próprio. O mesmo
módulo, sem mudar:

| | Pescoçudinho | Filhote de baleia |
|---|---|---|
| Líder | ela, a pé ou voando baixo (até 12 m) | o último som do Canto |
| Onde anda | chão e água de até 1,2 m de fundo | água com 3 m ou mais de fundo |
| Velocidade | 5 m/s | 5 m/s |
| Se ela vai longe | a mais de 40 m, ele senta e chama, uma vez a cada 20 s | boia e espera |
| Se a página recarrega | volta no último ponto salvo (a cada 5 s) | idem |

**Nenhum dos dois se teletransporta, se perde nem se machuca.** Se ficarem presos por 10 s, voltam ao último ponto de
passagem, com um pulinho e fora da vista dela, quando der.

### 3.7 O mar que desce (Fase 4)

Testado no código de hoje: uma ilha extra com −60 m devolve **−13,1 m**, porque o mundo usa sempre o maior valor.

| Parte | Hoje | O que muda |
|---|---|---|
| **Relevo** | o maior valor entre o mar e as ilhas | a ilha ganha um `escavar(x, z, h)` opcional, aplicado **depois** do maior valor. Sem ele, a conta é a de hoje |
| **Plano do fundo** | 5 km inteiros, em −12,5 m | na folha 2 com o Buraco Azul, o plano tem um furo redondo do raio da ilha: ali o terreno cobre tudo |
| **Cor do mar** | o fundo é cortado em −14 m e a cor satura em 7,5 m | o corte passa a −62 m só na folha 2, com uma 3.ª cor, quase preta, de 14 a 60 m. É isso que faz o círculo escuro |
| **Mergulho contra a parede** | `y = chão + 1,5`: sobe a 43 m/s | no contexto `parede: true`, se o passo para o lado sobe mais de 1,2 m do chão, ele **não anda** para lá e escorrega ao longo da parede. O `y` nunca muda por causa do lado |
| **Limite do fundo** | nenhum | `fundoMaximo` no contexto: 30 m no Passeio (W9), e nada nos outros |
| **Câmera** | fica 13 m atrás e sobe com o chão embaixo dela | dentro do buraco, abaixo de 8 m, ela é presa a 1,5 m da parede, para dentro, e chega mais perto em vez de subir |
| **Escuro** | uma cor só; névoa de 5 a 60 m | a cor e o fim da névoa descem com a profundidade: 60 m de vista na superfície, 45 m aos 26 m, 30 m no fundo |
| **Vento e chuva** | — | não chove dentro d’água; o teto de voo não muda |

- **Tempo medido:** descer 60 m leva **13 s**; a curva mais fechada do mergulho tem 7 m de largura, e o buraco, 90. Ela
  manobra com folga.
- **A parede e o limite só valem na folha 2, a até 60 m do centro do buraco.** Em todo outro lugar, o `passoDoVoo`
  recebe o contexto de hoje, e os voos gravados da N0A passam sem regravar.
- **As cores que somem** são de mentira, feitas no material: cada peça do buraco perde vermelho, depois laranja, amarelo
  e verde, conforme a profundidade. A menos de 12 m da lanterna, a cor volta.
- **Nunca fica tudo preto.** No fundo, sem lanterna, ela ainda vê o próprio dragão, a parede mais perto e as luzes.

### 3.8 Passeios do lado de lá (Fase 5)

- `PEDIDOS_DO_ALEM`: 15 ids (Apêndice B, marcados com ◆). Só entram na roda **depois do `fim`**. A lista dos 25 de hoje
  não muda: mesmos ids, mesma ordem.
- **O pedido do dia** passa a sortear entre as duas listas: dia par, a de hoje; dia ímpar, a nova. Se ela já fez o pedido
  de hoje antes da atualização, ele continua feito.
- **O filhote atravessa** só com `parte3.passeio.entrada` em `PEDIDOS_DO_ALEM`. Na folha 2, quem o desenha e o faz voar ao
  lado é o mesmo código da Parte 3, ligado em `cena/alem.js`. Voltando, ele atravessa de novo.
- Nos outros passeios, vale a V7: atravessar termina o passeio.

### 3.9 Orçamento (Z12)

| Onde | Teto (Bonito, `?medir` no `npm run dev`) |
|---|---|
| Voando no vale, entre as flores, no anel e em volta da ilha dele | ≤ 260 chamadas e ≤ 280 mil triângulos |
| No fundo do buraco | ≤ 260 chamadas |
| Manada chamando, jardim aberto, salto da baleia, cena final | ≤ 330 chamadas |
| Folha 1 | os números da N0A, com no máximo 2 chamadas a mais (V4); **depois do fim, igual** |
| Recarregar a folha 2, com as 4 ilhas | ≤ 5 s com a CPU 4 vezes mais lenta (`medir-recarga.mjs`) |

**Ordem de corte:** (1) flores e samambaias em instâncias, com metade da contagem longe; (2) bichos em estátua a mais de
40 m; (3) metade das borboletas e dos vaga-lumes do mar; (4) névoa 60 m mais perto.

Na cena final, os 14 chegam **planando em estátua** (1 chamada cada). Só quem está falando é inteiro.

---

## 4. Protocolo do executor

Vale a seção 4 do [plano das Fases 0 e 1](PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md), com estes acréscimos:

1. **Nenhuma etapa começa sem a referência da fase aprovada.** A referência pode mudar posições, textos curtos e px
   deste plano; a lista dessas mudanças vai na nota da primeira etapa.
2. **Comparar com a N0A** em toda etapa que mexe em `voo.js`, `mundo.js`, `agua.js`, `terreno.js` ou `camera.js`:
   `medir-folha-1.mjs` e o teste de ouro.
3. **Fixtures** em `tests/apoio/ilhas-alem.js`: uma por etapa de cada ilha, nos 3 níveis.
4. **`?passo=` de teste** (só no `npm run dev`): `n2.trilhas`, `n3.danca`, `n4.luzes`, `n5.morro`… O nome é a fase e a
   etapa. Com `&prof=40`, ela começa àquela profundidade.
5. **Todo robô usa o `passo()` de verdade** e roda nos 3 níveis. Robô que voa por teleporte não conta.
6. **Toda dica segue a regra da Mesa:** nunca diz “errado”, nunca fica vazia e nunca repete a mesma frase duas vezes
   seguidas.
7. **No fim de cada fase:** robô da fase inteira, salvando e carregando em cada etapa; piloto com teclas na versão pronta,
   com `_headers`; `npm run conferir`; `MELHORIAS.md`; e parar no ok do Diego para a `main`.

---

## 5. Etapas

### Fase 2 — Ilha das Pegadas

> **Concluída na branch `j16-alem-da-nevoa` em 2026-12-20** (commits `R5` + `N2A`–`N2F`). Na `main` desde 2026-12-21, com as Fases 1 a 4.
> - Praia oeste (`x < 1130`): `maxDif = 0` vs R4; farol em `(1235, 20)` → rumo `90,00°`; rio fundo (`-2,20 m`) e raso (`-0,65 m`).
> - `?medir` em Bonito: `n2.trilhas 146·223445`, `n2.filhote 126·220336`, `n2.pegadona 165·228752`, `n2.pegadona (noite) 166·228752`, `n2.fim 176·231514` (Normal `176·231514`) — todos abaixo do teto `260·280000`.
> - `bando.js` intacto; caderno `alem` com 12 entradas (`ENTRADAS_ORIGINAIS` = 96; total = 137).
> - Verificação final: 1.539 testes passando (150 arquivos, 1 skipped), `typecheck` e `build` limpos (`ilhas-dos-dragoes` 486 KB, `expansao` 228 KB, `alem` 82 KB), `npm run conferir` 33 páginas / 0 erros, `medir-recarga.mjs` Mac 839–937 ms / CPU 4× 2743–2949 ms (teto ≤ 5 s), `piloto-fase2.mjs` 100% verde (6 cenas + teclas em `n2.trilhas` e `n2.farol`).

**Revisão do Claude (2026-12-20).** A R5 e as 6 etapas foram feitas pelo Gemini. Os 1.539 testes passavam, mas **a
Fase 2 não dava para jogar até o fim**. O motivo é o mesmo da Fase 1: os robôs chamavam as funções puras, com o filhote
posto à mão ao lado da manada, e o piloto abria cada passo já pronto. Agora `j16-nevoa-r5/piloto-fase2.mjs` joga a ilha
inteira com as teclas, nos 3 níveis, e `tests/ilhas-dos-dragoes-nevoa-revisao-f2.test.js` faz o mesmo pela cena.

Corrigido:

| # | O defeito | O que mudou |
|---|---|---|
| 1 | **O filhote perdido nunca saía do lugar.** A cena o recriava a cada quadro, e a história parava ali | Ele é criado uma vez. Anda pelo rastro dela, desvia de árvore e paredão, volta andando quando se prende (antes, pulava de um lugar para outro) e corre para o meio da manada |
| 2 | **Na pegada de 4 m, a tela ficava lisa:** a câmera entrava na torre do farol | A câmera dá a volta na torre |
| 3 | **De noite, com o farol aceso, a névoa fechava** em 381 m em vez de abrir para 600 m | A hora só é descontada uma vez |
| 4 | **A história travava** ao trocar para o Passeio com a fina e a redonda medidas, ou ao medir tudo antes da conversa: a função que destrava existia e ninguém chamava | Roda a cada quadro |
| 5 | As falas da ilha saíam com **“undefined:”** e a figura da Coruja; a pista dizia “a NE daqui” | Nome e figura de quem fala; o rumo vem por extenso |
| 6 | **A régua tinha 328 px**, com letras de uns 8 px, o ✕ fora da tela e pegadas que pareciam borrões. A redonda e a gigante pediam o “dedo do meio”, que elas não têm | O desenho tem 758 px e as pegadas foram refeitas. A resposta certa não fica sempre no mesmo botão. No Passeio, aparece “4 × 15 = 60” |
| 7 | O feixe do farol estourava em branco de dia; a pegada “de 4 m” media 5,6 m e apontava para o norte; o ramo não girava | Refeitos na R5 e no jogo |
| 8 | Bichos atravessavam paredão, árvore e uns aos outros; o caçador roubava a régua antes de ela ter uma; o pterossauro passava por dentro do vulcão | Todo passo confere chão, encosta, obstáculo e bicho. O caçador corre os 20 m, larga a régua no chão e olha para ela |
| 9 | O dragão-folha **sumia** do acampamento na frente dela; o filhote brasa sumia no fim da ilha; a manada não levantava os pescoços | Ele voa até o vale em 7 s; o brasa fica; a manada levanta os pescoços e canta |
| 10 | O corte das plantas pela névoa era desfeito no mesmo quadro, e sair de um mergulho deixava tudo branco | O bloco copiado 5 vezes no `tela.js` virou uma função, com a névoa guardada à parte |

**Diferente do plano:** o filhote corre sozinho a 26 m do meio da manada, e não a 20 m. Os adultos ocupam 15 m e ele anda
uns 4 m atrás dela: com 20 m, ela tinha de entrar no meio das pernas deles.

**Para o Diego:** no Bonito, o ponto mais pesado da ilha chega a 279 mil triângulos, bem perto do teto de 280 mil. Cabe,
mas a Fase 3 não pode acrescentar nada que apareça daqui.

Conferido: 1.561 testes passando, `typecheck` e `build` limpos, `npm run conferir` com 33 páginas e 0 erros, piloto da
Fase 2 nos 3 níveis e piloto da Fase 1 sem falha. O piloto de teclas usa os `?passo=`, que só existem no servidor de
desenvolvimento. As capturas `j16-nevoa-r5/capturas/jogo-f2-*.jpg` são dele.

#### R5 — Referência
**Entra:** as cenas e telas da seção 2. **Aceite:** ok do Diego.

#### N2A — A ilha, o amigo e o farol apagado

**Entra:** `ilha-das-pegadas.js` definitivo, com o rio e os lugares; `alem-ilhas.js`; o farol apagado; o posto do
dragão-folha; a etapa `amigo`; o corte da névoa (3.4), já pronto para 4 ilhas.

**Testes:**
- as alturas da praia oeste (x < 1130) iguais às da R4;
- praia em volta inteira, menos nos 2 paredões; o rio tem um raso de até 1 m no caminho da manada;
- cada lugar de missão: no seco, inclinação menor que 0,35 e a 4 m ou mais de pedra e árvore;
- robô vai do acampamento ao farol voando e a pé;
- o corte da névoa: 2.000 posições, e nada some a menos de 98% da névoa;
- sem `ILHAS_PRONTAS` com o Jardim, nada dele é montado.

**Aceite:** ≤ 260 chamadas e ≤ 280 mil triângulos voando em volta.

#### N2B — A régua de pegadas

**Entra:** 3 trilhas no chão, o Faro as iluminando, a tela da régua e a página especial do caderno.

| Trilha | Pegada | Perna (× 4) | Formato | Dono |
|---|---|---|---|---|
| fina | 15 cm | 60 cm | 3 dedos finos, com ponta de garra | caçador pequeno |
| gordinha | 30 cm | 1,20 m | 3 dedos largos e redondos, sem garra | três-dedos |
| redonda | 75 cm | 3 m | redonda e enorme | pescoçudo |

1. E na trilha, com ela no chão, abre a tela: a pegada desenhada com a régua em centímetros.
2. **Ler a régua, fazer a conta, dizer o dono**, uma coisa por vez:

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Trilhas | fina e redonda | as 3 | as 3 |
| Régua | já diz o número | ela escolhe entre 3 | ela digita |
| Conta | já pronta | 3 respostas: a certa, o dobro da pegada e a pegada mais 4 | ela digita o resultado em centímetros |
| Dono | 2 opções | 3 opções | 3 opções |

3. Certo: as pegadas acendem até o fim da trilha, e o dono está lá.
4. As trilhas podem ser feitas em qualquer ordem. O que já foi feito fica em `feitos`.

**Testes:**
- as 3 contas dão número inteiro; as 3 respostas são diferentes, e uma só está certa;
- digitar com espaço, “cm” ou zero na frente vale; letra não trava;
- 10 erros seguidos em cada passo: dicas, sem contar erro e sem repetir a frase anterior;
- fechar no meio e recarregar volta ao mesmo passo;
- só com o teclado, nos 3 níveis.

**Aceite:** robô resolve as 3 trilhas no Desafio; telas iguais às da R5, com 2 px de folga.

#### N2C — Os bichos do vale

**Entra:** 5 pescoçudos (a manada), 2 três-dedos, 1 caçador pequeno e 1 pterossauro, com as entradas.

- **Jeitos:** a manada pasta e levanta a cabeça quando ela chega; o três-dedos corre em volta; o caçador pequeno vem
  cheirar, **rouba a régua**, corre 20 m, larga e olha para ela; o pterossauro plana em volta do vulcão e vem para o lado
  dela quando ela passa voando.
- A régua roubada é só graça: ela volta sozinha para a mão dela em 5 s.
- **Ninguém caça ninguém.** Nenhum bicho persegue outro nem ela.

**Testes:**
- 2.000 passos: ninguém atravessa chão, rio fundo, paredão nem outro bicho;
- voando em cima, pousando no meio da manada ou usando os poderes, nenhum some nem foge para longe;
- a mais de 40 m, viram estátua; a troca não muda posição nem tamanho.

**Aceite:** vale com a manada em até 330 chamadas no Bonito.

#### N2D — O filhote perdido

**Entra:** a etapa `filhote`, com o pescoçudinho do lado errado do rio e a manada chamando.

1. Ele chama de longe. E a até 8 m: “Você está perdido? Vem comigo!”
2. Segue em fila (3.6). O rio só dá para atravessar no raso, a uns 60 m dali.
3. A até 20 m da manada, ele corre na frente. **Momento grande:** a manada levanta o pescoço, todos juntos, e chama.

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Ajuda | seta até o raso, e depois até a manada | marcador na manada, e o rumo | só o quadrado e o rumo |

**Testes:** robô leva o filhote nos 3 níveis; voar 200 m para longe e voltar; tentar o rio fundo (ele para na beira e
fala); recarregar em 5 pontos do caminho, e ele está a até 5 m de onde estava.

**Aceite:** piloto com teclas, do encontro ao chamado.

#### N2E — O fujão e o 1.º farol

**Entra:** o filhote brasa na moita, o farol (3.5), a névoa abrindo e a pegada de 4 m.

1. A moita perto do farol se mexe. E: o filhote sai. “Eu vim escondido!” Ele fica ao lado do farol.
2. “O farol está frio. Sopra com a gente?” O farol acende.
3. A névoa se abre e mostra **a pegada de 4 m**. E nela abre a régua: 4 × 4 = **16 m** de perna. Não há dono na lista: a
   única resposta é “Nenhum desses!”.
4. Ela conta ao dragão-folha, e a ilha termina. `alem.etapa` vira `duas-ilhas`.
5. **O ramo** brilha perto da pegada (3.5).

**Testes:**
- o ramo: só aparece com o farol aceso; pegar uma vez, recarregar e atravessar não o duplica nem o perde; a ilha termina
  com ou sem ele;
- o farol acende uma vez, com qualquer poder escolhido; recarregar no meio do feixe deixa aceso;
- atravessando de volta nessa etapa, o filhote brasa está no Santuário e, voltando, na moita (W4);
- com ele no pedido do dia ou em passeio, nada quebra;
- o rumo da névoa dá 90°, com erro menor que 0,5°.

**Aceite:** piloto do acampamento ao farol; capturas do farol de dia e de noite.

#### N2F — Fechamento da Fase 2

**Entra:** as 9 entradas da ilha (o caderno chega a 12), a pista de quem terminou, o fechamento da seção 4 e as medidas.

**Testes:** robô da folha rasgada (N1A) até `duas-ilhas`, nos 3 níveis; com 12 entradas, a conta de 96 e a da Ilha
Misteriosa não mudam; terminada a Fase 2, nenhuma pista manda para o Jardim nem para o Buraco Azul.

**Aceite:** ok do Diego. **As Fases 1 e 2 vão para a `main`.**

### Fase 3 — Jardim Gigante

**Revisão do Claude (2026-12-21).** A R6 e as 5 etapas foram feitas pelo Gemini. Os testes passavam, mas chamavam as
funções puras. Jogando com as teclas (`j16-nevoa-r6/piloto-fase3.mjs`, nos 3 níveis) apareceram estes defeitos, agora
corrigidos e cobertos por `tests/ilhas-dos-dragoes-nevoa-revisao-f3.test.js`:

| # | O defeito | O que mudou |
|---|---|---|
| 1 | **As flores abriam sem pétalas:** só aparecia o miolo | As pétalas aparecem, nas 4 cores |
| 2 | **A história travava** no Desafio se ela fechasse com Esc a última pergunta de fração | Falar com o dragão-nuvem refaz a pergunta |
| 3 | A seta levava a um botão sem ela ter pólen, e nada explicava. As flores da dança não davam pólen | A seta leva primeiro a uma flor aberta; qualquer flor aberta dá pólen; um aviso diz o que falta |
| 4 | Os 12 botões da missão eram iguais aos 46 de enfeite | Os da missão são maiores e têm a cor da flor; os outros são verdinhos |
| 5 | Flores e botões respondiam com ela voando a qualquer altura | A altura conta |
| 6 | A abelha não dançava: “Ver de novo” e “devagar” não faziam nada | Ela percorre a dança; “devagar” é metade da velocidade |
| 7 | O painel mostrava fração errada (5/8 como 1/2) e entregava a resposta da pergunta | `3/12` durante a pergunta, `= 1/4` só depois |
| 8 | Uma flor boa já achada contava como engano | Não conta, e a ordem das 3 é livre |
| 9 | O Sol sumia da bússola quando estava fora da faixa | Fica na beirada, do lado certo |
| 10 | Dormir no Ninho perdia o que acontecia de noite na ilha, e o jardim se abria na frente dela | Os dois caminhos de dormir valem; às 6 h o jardim só abre se ela não estiver olhando |
| 11 | O acampamento chegava a 344 chamadas e 323 mil triângulos (teto: 330 e 280 mil) | Dragões de longe viram estátua, e a parede de névoa sai do desenho quando está atrás da câmera. As sombras dos dragões ficam, com 80% das plantas rasteiras (o fechamento tinha deixado 40%, sem sombras) |
| 12 | Borboletas e mariposas eram retângulos | Têm asas, corpo e beirada escura |

**Para o Diego:** o ponto mais pesado (acampamento, com o 1.º farol aceso) fica em uns 279 mil triângulos no Bonito, perto
do teto de 280 mil. A Fase 4 precisa medir ali antes de acrescentar o Buraco Azul.

Conferido: 1.612 testes passando, `typecheck` e `build` limpos, piloto nos 3 níveis sem falha,
`npm run conferir` com 33 páginas e 0 erros. Às vezes ele acusa “Transition was skipped” na página inicial (cliques rápidos
nos filtros): acontece também no commit da Fase 2.

#### R6 — Referência
**Entra:** as cenas e telas da seção 2. **Aceite:** ok do Diego.

#### N3A — A ilha fechada

**Entra:** relevo, o jardim em botão, a colmeia, o farol, o posto do dragão-nuvem, o Jardim na Mesa e as etapas `mapa` e
`amigo`. `ILHAS_PRONTAS` ganha `jardim`.

- As flores têm de 4 a 8 m, em instâncias: uma malha por parte (caule, folha, botão, pétalas) e por cor.
- O caule segura o dragão (`obstaculos.js`); a flor, não.
- **Entre dois caules cabem 10 m ou mais:** o dragão adulto tem 8 m de ponta a ponta das asas.

**Testes:** voo de 3.000 passos entre os caules sem prender; toda flor de missão alcançável voando e a pé; a Mesa aceita
só M3, com a conta de 800 m; ela pode sair para o Buraco Azul e voltar sem perder nada (quando ele estiver pronto).

**Aceite:** ≤ 260 chamadas dentro do jardim.

#### N3B — A dança

**Entra:** a abelha dançando na colmeia, a tela da dança, 3 flores com néctar e as entradas.

- **A conta:** ângulo na tela = rumo da flor − rumo do Sol. Para cima é “na direção do Sol”. Na tela, **1 segundo de
  requebrado = 40 m**; o “De verdade” diz que, na natureza, é bem mais longe.
- As 3 flores ficam a 40, 80 e 120 m da colmeia. Há **6 iguais às boas** em volta, a 40° ou mais de cada uma, vistas da
  colmeia.

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Ler a dança | uma seta no mundo mostra o rumo | a tela mostra a dança e uma rosa dos ventos com o Sol desenhado | só a dança; ela olha onde está o Sol no céu |
| Depois do 1.º engano | — | a dança repete mais devagar | o Sol aparece na bússola do HUD |

- **O relógio para** com a tela aberta (W10). Ela pode rever quantas vezes quiser.
- Flor sem néctar: “Esta não tem cheirinho de néctar. Vamos ver a dança de novo?”
- **Das 18 h às 6 h as abelhas dormem.** A pista oferece dormir no acampamento.

**Testes:**
- em todas as horas do dia, de 10 em 10 minutos: somando o rumo do Sol de **quando a tela abriu**, a dança dá a flor
  certa, com erro de até 10°; e a flor boa é sempre a mais perto desse rumo;
- o Sol andando durante o voo até a flor (20 s) não faz outra flor ficar mais perto do rumo lido;
- ao meio-dia, quando o Sol está no norte, a dança funciona igual;
- abrir às 17h59 e fechar às 18h não trava.

**Aceite:** robô acha as 3 flores no Desafio, lendo só o ângulo e o tempo da dança.

#### N3C — O pólen

**Entra:** o pólen nas asas, os botões, a Rajada em dupla, a fração no HUD e a pergunta da fração.

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Botões e cores | 4, de 2 cores | 8, de 3 cores | 12, de 4 cores |
| Fração | desenhada (uma flor de pétalas) | 1/4, 1/2, 3/4 no HUD | escrita; e ela responde “3 de 12 é que parte do jardim?” (1/4) e “6 de 12?” (1/2) |

- Encostar numa flor aberta põe o pólen da cor dela, e tira o anterior. Encostar num botão **da mesma cor** o abre.
- Cor diferente: o botão balança, o pólen **não gasta** e a fala diz as duas cores.
- **Rajada em dupla:** com o dragão-nuvem no posto dele, a Rajada dela a até 30 m espalha o pólen nos botões da cor num
  raio de 25 m. No Desafio, 4 botões só abrem assim: estão altos e no meio de espinhos.

**Testes:** cor trocada 20 vezes; nenhum botão impossível, nos 3 níveis; a fração na tela é sempre a verdadeira; sem a
Rajada, os 8 botões comuns abrem; abertas continuam abertas ao recarregar, dormir e atravessar.

**Aceite:** robô abre o jardim nos 3 níveis.

#### N3D — A flor da noite e os frutos

**Entra:** a flor branca, as mariposas, a Luz da lua, a noite no acampamento e o jardim aberto de manhã.

1. A flor branca só abre das 19 h às 5 h. A pista oferece esperar ou dormir até a noite (a tela de dormir já faz isso).
2. Ela fica a até 15 m da flor por 4 s, com a **Luz da lua**, que é automática: as mariposas vêm e pousam.
3. Ela dorme. Na manhã seguinte, **o jardim inteiro está aberto** e há frutos. A troca usa a cortina de dormir.

**Testes:** de dia, a flor está fechada e a fala explica; amanhecer no meio da visita não perde o que foi feito; os
frutos aparecem uma vez, dormindo no acampamento **ou** no Ninho; acordada a noite toda, o jardim abre às 6 h, quando
ela não estiver olhando.

**Aceite:** jardim aberto em até 330 chamadas.

#### N3E — O 2.º farol e o fechamento

**Entra:** o filhote folha, o farol, as borboletas, o rabo desenhado nas flores, a flor caída (3.5), as 8 entradas (20 no
caderno) e o fechamento da seção 4.

- **O rabo:** flores amassadas numa curva de 40 m, com orvalho. Só se entende de cima: a pista manda subir.
- Se os 3 faróis estiverem acesos, `alem.etapa` vira `tres-rumos` (com a Fase 5 pronta).

**Testes:** a flor caída, com os mesmos testes do ramo (N2E); o rumo da névoa dá 135°; robô da fase inteira nos 3 níveis; a mesma fase com o Buraco Azul feito antes (na
Fase 4, este teste passa a valer).

**Aceite:** ok do Diego. **A Fase 3 vai para a `main`.**

**Fechamento (2026-12-21, branch `j16-alem-da-nevoa`):**
- Etapas `R6` + `N3A`–`N3E` implementadas e testadas; **na `main` desde 2026-12-21**, com as Fases 1 a 4.
- Referência R6 (`docs/planos/j16-nevoa-r6/capturar.mjs`): **15/15 OK, `ruins: 0`, 0 erros**.
- Piloto de ponta a ponta com teclas reais (`docs/planos/j16-nevoa-r6/piloto-fase3.mjs`):
  - `aventura`: **18/18 ok** · pico `240 chamadas / 261.653 triângulos` · 0 erros
  - `passeio`: **18/18 ok** · pico `261 chamadas / 268.063 triângulos` · 0 erros
  - `desafio`: **21/21 ok** · pico `263 chamadas / 269.091 triângulos` · 0 erros
- Não regressão Fase 2 (`docs/planos/j16-nevoa-r5/piloto-fase2.mjs aventura`): **24/24 ok** · pico `248 chamadas / 268.447 triângulos` · 0 erros.
- Caderno: 8 entradas da Fase 3 adicionadas (aba `alem` = 20, total = 145; `ENTRADAS_ORIGINAIS` permanece **96**).
- Verificação final: **1.612 testes passando** (157 arquivos, 1 skipped; `ilhas-dos-dragoes-relva.test.js` 7/7 isolado após oscilação de CPU em paralelo), `typecheck` limpo, `build` limpo (`ilhas-dos-dragoes` 506,00 kB, `expansao` 233,25 kB, `alem` 147,20 kB, SW 442 endereços), `npm run conferir` **33 páginas / 0 erros**, recarga CPU 4× `3.061–3.443 ms` (painel `2.213–2.390 ms`, teto `<= 5.000 ms`).
- Otimizações de orçamento aplicadas em `N3E`: `InstancedMesh` em borboletas e rabo, espinhos fundidos em `pecas-jardim.js`, corte de `parede` e detalhes distantes + estátuas de LOD e sombras desligadas em dragões secundários em `cena/alem.js`, plantas rasteiras a 40% e sombras até 60 m na folha 2 em `cena/espalhar.js`.

### Fase 4 — Buraco Azul

**Revisão do Claude (2026-12-21).** A R7 e as 5 etapas foram feitas pelo Gemini. O piloto dele abria cada `?passo=` e
media o desenho, sem jogar; os testes chamavam as funções puras. Jogando a ilha inteira com as teclas
(`j16-nevoa-r7/piloto-fase4.mjs`, reescrito, nos 3 níveis) apareceram estes defeitos, agora corrigidos e cobertos por
`tests/ilhas-dos-dragoes-nevoa-revisao-f4.test.js`:

- **O E não fazia nada na fase inteira.** `executarAcaoE` tinha uma lista de ações escrita à mão, sem as da Fase 4: em
  vez de conversar, ela soltava fogo. Agora vale o prefixo `alem-`.
- **O poço não se via.** Não havia parede desenhada, o relevo (grade de 4 m) saía em dentes e tapava a boca da caverna, e
  as luzinhas se apagavam na névoa da água. Agora o poço é uma malha só (`criarParedeDoPoco`: chão, parede em camadas com
  a boca aberta e borda), o relevo deixa um vão ali (`vao`), e as luzes não têm névoa e têm um clarão no grupo da vez.
- **Física e câmera:** a parede dava pulos para o lado e para cima; a câmera entrava no dragão na saída da caverna; o
  limite do Passeio repetia a fala a cada quadro.
- **Recarregar no fundo ou na caverna** acordava na superfície.
- **A baleia ficava presa:** ela só saía em x ≤ 1550, e a seta mandava cantar em x = 1566. O filhote nadava de lado, quase
  invisível, e o Canto valia de qualquer distância. Agora ele dá voltas, ouve até 60 m, contorna o raso, vem até o som
  (3 a 5 cantos) e, na abertura, sai sozinho até a mãe. O começo dele passou para (1672, 350), para dar esse caminho.
  **O `bando.js` não é mais usado aqui:** a posição que ele calculava era jogada fora no quadro seguinte.
- **O salto** não tinha câmera, o Espaço o pulava sem querer, e debaixo d’água não se via nada. Agora é uma cena
  (`azul-salto`, 6 s): a câmera olha para o Sol baixo (oeste às 17h30, leste às 6h), com respingos e “Pular cena”.
- **A mãe e o Canto grave não tinham som**, e a onda do leste ficava a 580 m. Agora são `cantoBaleia` e `cantoGrave`, um
  depois do outro, com um tremor leve (desligado no movimento reduzido), e só então o dragão-d’água comenta.
- **Cores:** na Aventura o E anota direto; no Passeio não há E; só vale quando a cor quase sumiu na placa, e não muito
  abaixo (“Suba devagar…”).
- **Falas** do dragão-d’água e do fujão apareciam como se fossem da Coruja. **Mapa:** faltavam o nome e a linha do Buraco
  Azul, e as barrinhas das 3 ilhas ficavam sempre em 8%. **Farol:** o feixe estava ao contrário (largo na lâmpada).
  **Pista:** dizia “mais duas ilhas” quando só faltava uma. O escuro do fundo não mexe mais no mar da folha 1.

#### R7 — Referência
**Entra:** as cenas e telas da seção 2. **Além das capturas, a R7 prova a 3.7** numa página que se pode nadar: parede,
câmera, escuro e borda. **Aceite:** ok do Diego.

#### N4A — O mar que desce

**Entra:** a seção 3.7 inteira, menos as cores e a lanterna; a ilha; o farol; o Buraco Azul na Mesa.
**É a etapa de maior risco da expansão.** Não juntar com mais nada.

**Testes:**
- o ouro da N0A passa sem regravar, e as 6 medidas da folha 1 são iguais;
- o chão chega a −60 m só dentro do círculo; fora de 60 m do centro do buraco, nenhuma altura da folha 2 muda;
- **nenhum pulo:** 20 descidas com teclas sorteadas, e o `y` nunca muda mais de 0,12 m por quadro; de frente para a
  parede por 20 s, ele continua na mesma profundidade;
- ele nunca atravessa a parede, nem encosta o nariz a menos de 0,5 m;
- a câmera, em 2.000 posições: sempre dentro do buraco, com água entre ela e a parede;
- subir com Espaço funciona de qualquer ponto, sem prender em nada;
- no Passeio, 30 m é o fundo: a descida freia nos últimos 3 m, com a fala.

**Capturas:** a borda por cima, por baixo e de lado, de dia e de noite, nos 3 modos de qualidade.

**Aceite:** **nenhuma fresta** nas capturas da borda. **Plano B**, se não der: um buraco de 14 m, com o escuro feito por
cor; a N4C muda para caber nele, e o Diego decide antes.

#### N4B — As cores e a lanterna

**Entra:** o profundímetro de 60 m (que mede onde **ela** está), as cores que somem, a lanterna e a etapa `cores`.

- **A lanterna** é a Luz da lua: acende sozinha abaixo de 8 m. Na etapa `luzes`, o E apaga e acende.
- O dragão-d’água leva uma placa com 5 corais: vermelho, laranja, amarelo, verde e azul. Ela desce com a placa.

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| O que ela faz | desce até 15 m e vê o vermelho sumir | aperta E quando o vermelho fica cinza | anota a profundidade de **3 cores**: vermelho, amarelo e verde |

- **As profundidades são do jogo**, e não da natureza: as fontes dizem a **ordem**, e os metros mudam com a água. O
  texto diz “neste mar”.

**Testes:** a ordem é vermelho, laranja, amarelo, verde, azul; a anotação guarda a profundidade em metros inteiros; com a
lanterna, a cor volta em todas as profundidades; no Leve, sem efeito de névoa, ainda dá para ver as cores sumindo.

**Aceite:** a 58 m, com e sem lanterna, ela se vê, vê a parede e lê o HUD (captura).

#### N4C — A caverna e os bichos que brilham

**Entra:** a caverna lateral, montada na parede como o tubo de lava da Parte 2; as estalactites; a pergunta; o caminho de
luzes.

1. **Caverna, a 26 m:** a boca tem 14 m de largura e 10 de altura; lá dentro cabe dar a volta. E nas estalactites:
   “Estalactite só cresce pingando, no ar. Então, antes, aqui era…” **um lugar seco** / um rio / o fundo do mar. O errado
   ganha dica.
2. **Luzes:** lanterna apagada, bichinhos acendem em fila. Ela segue 6 grupos de luz até o fundo. No Passeio, o caminho
   vai de 15 a 28 m e termina na caverna.
3. Um grupo só acende quando ela chega ao anterior. Se ela se perder, o último pisca mais forte.

**Testes:** robô entra e sai da caverna 10 vezes, de frente e de lado; solto lá dentro com teclas sorteadas por 60 s, sai
quando aperta para sair; o caminho termina nos 3 níveis; recarregar no fundo volta ao fundo, com o dragão virado para o
meio.

**Aceite:** ≤ 260 chamadas no fundo; ninguém fica preso.

#### N4D — A baleia

**Entra:** o filhote dentro do anel, a mãe do lado de fora, o Canto, a abertura do recife e o salto.

1. O filhote (4,5 m) nada em círculos na água rasa do anel. E com o Canto, a até 60 m: ele vem até o som.
2. **A mãe responde com um chamado**, de fora. Cada resposta mostra uma onda vinda do lado dela, a oeste.
3. A abertura fica a **oeste** do anel: 24 m de largura e 8 m de fundo. São uns 4 a 6 cantos até lá.
4. **Momento grande:** fora do anel, os dois saltam juntos, contra o pôr do sol. A cena adianta o relógio até as 17h30 se
   for de dia, e espera a manhã seguinte se for de noite.

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Ajuda | seta até a abertura | marcador na abertura | só o som da mãe e o rumo |

**Testes:** robô guia o filhote nos 3 níveis; a baleia nunca encalha (fundo menor que 3 m) nem atravessa o recife em
5.000 passos com cantos sorteados; recarregar em 5 pontos; o salto toca uma vez e pode ser pulado.

**Aceite:** salto em até 330 chamadas.

#### N4E — O 3.º farol e o fechamento

**Entra:** o filhote d’água, o farol, o canto grave, a concha (3.5), as 8 entradas (28 no caderno) e o fechamento da seção 4.

- **O canto grave:** com o farol aceso, o Canto dela tem **duas** respostas. Uma vem do oeste, da baleia. A outra vem do
  leste, muito mais grave, e o mar treme um pouco. “Isso não é baleia…”

**Testes:** a concha, com os mesmos testes do ramo (N2E), e alcançável no Passeio; o rumo da névoa dá 45°; o Jardim e o Buraco Azul nas duas ordens, e misturados (metade de um, metade do
outro), nos 3 níveis; com os 3 faróis e sem a Fase 5, a pista diz que a névoa do leste ainda é grossa demais.

**Aceite:** ok do Diego. **A Fase 4 vai para a `main`.**

**Fechamento (2026-12-21, branch `j16-alem-da-nevoa`):**
- Etapas `R7` + `N4A`–`N4E` implementadas e testadas; **na `main` desde 2026-12-21**, com as Fases 1 a 4.
- Referência R7 (`docs/planos/j16-nevoa-r7/capturar.mjs`): **20/20 OK, 0 erros**, `rumo = 45,00°`, folga farol–poço `11,60 m`, abertura oeste `-8,60 m`.
- Piloto da Fase 4, depois da revisão, com teclas do começo ao fim (`docs/planos/j16-nevoa-r7/piloto-fase4.mjs`):
  - `passeio`: **27/27 ok** · pico `295 chamadas / 264.039 triângulos` · 0 erros
  - `aventura`: **26/26 ok** · pico `295 chamadas / 264.039 triângulos` · 0 erros
  - `desafio`: **25/25 ok** · pico `281 chamadas / 263.111 triângulos` · 0 erros
- Antes de publicar, jogadas de novo com teclas (`aventura`): Fase 1 sem falhas e Fase 2 (`piloto-fase2.mjs`, que agora diz onde é o
  pico e sobe quando encosta em duas árvores coladas). Os atalhos `n2.*` punham as 5 ilhas no mapa, o que não acontece
  jogando, e o pico no acampamento passava do teto; agora só têm as da Fase 2.
- Salvo do jogo que estava no ar (versão 2), gravado com o código antigo e aberto no build novo: só ganha o campo `alem`.
- Caderno: 8 entradas da Fase 4 adicionadas (aba `alem` = **28**, total = **153**; `ENTRADAS_ORIGINAIS` permanece **96**).
- `bando.js` (sem uso na Fase 4 desde a revisão) e `tests/fixtures/` intactos; `docs/planos/j16-dragoes-referencia/mundo.js` sincronizado byte a byte com `Games/ilhas-dos-dragoes/mundo.js`.
- Verificação da revisão: **1669 testes passando**, `typecheck` limpo, `build` limpo (`ilhas-dos-dragoes` **516,02 kB**, `expansao` **233,25 kB**, `alem` **197,10 kB**, SW **450 endereços**), `npm run conferir` **33 páginas, 0 com erro**; piloto da Fase 3 sem regressão (`aventura, 18/18`).

### Fase 5 — O Dragão-Névoa

**Revisão do Claude (2026-12-21).** A R8 e as 4 etapas foram feitas pelo Gemini. Os 1.840 testes passavam, mas o
piloto dele abria cada `?passo=` e marcava “OK” sem jogar (`checar(true, …)`). **A fase não dava para terminar de
nenhum jeito:** na Mesa, só com o teclado, não se escolhia rumo; e, com o mouse, confirmar o nome dava erro
(`normalizarNome` não existia no `tela.js`). Jogando com teclas (`j16-nevoa-r8/piloto-fase5.mjs`, reescrito: Mesa,
3 presentes nas 3 ilhas, voo com susto, as 3 marcas a pé, conversa, nome, cena, cartão, recarregar no meio e depois do
fim, e a parte `depois` da N5D), nos 3 níveis, apareceram estes defeitos, agora corrigidos e cobertos por
`tests/ilhas-dos-dragoes-nevoa-n5-revisao.test.js`:

- **Mesa dos três rumos.** O Enter e o Espaço sempre marcavam um quadrado do mapa, e nunca o botão de rumo com foco; a
  cada escolha a tela era refeita e o foco se perdia. Agora o Enter aperta o botão com foco, as setas levam o foco para o
  mapa, e o foco volta ao mesmo botão. A tela **dava a resposta** (“Clique no quadrado O5” e um botão “Marcar O5 no
  mapa”), e a dica do quadrado errado também (“…se cruzam no quadrado O5”): agora ela mesma acha o cruzamento, e o
  quadrado errado diz “Siga as três linhas…”. Essa dica nem aparecia, porque o painel não a recebia. Os 3 faróis agora
  aparecem no mapa (um ponto da cor de cada um), com “Daqui, a névoa corria para…” na Aventura. No Desafio, os 24 botões
  passavam da tela e escondiam a dica: botões em 4 colunas com sigla (“45° NE”), a faixa de siglas saiu (a rosa dos
  ventos do mapa fica) e a dica vem logo abaixo do título.
- **Pista dos presentes:** “na ilha Ilha das Pegadas, a L daqui” → “na Ilha das Pegadas, a leste daqui”.
- **Susto:** a névoa andava 55 m/s e, em 3 s, ia de 650 para uns 485 m: ele nunca sumia. Agora fecha em menos de 1 s e
  abre logo depois (`nevoaRapida`, no `tela.js`). Virar parada não conta mais como andar com a cabeça erguida.
- **Conversa:** o foco ia para o botão antes de a janela aparecer, e o Enter não fazia nada. “Você não correu.” (o 3.º
  presente) saía como fala solta, atrás da janela, e aparecia **depois** do nome: agora é a 1.ª frase da conversa.
- **Nome:** `normalizarNome` não estava importado (erro ao confirmar); o campo aceitava 18 letras e a regra do jogo é 12.
- **Cena final:** a cabeça subia 18 m e o corpo 2,5 m, e o pescoço (que é da cabeça) descolava: a cabeça ficava solta
  no ar. Agora sobe com o corpo e gira para cima. Havia **dois** botões “Pular” um sobre o outro (o do Gemini e o “Pular
  cena” que toda cena já tem): ficou o de sempre. A fala do dragão-folha (“Que tamanho de amigo…”) saía no fim, por baixo
  do cartão: agora sai aos 28 s, quando os 14 pousam (`MOMENTO_DA_CHEGADA`). O horizonte não abria durante a cena (a
  névoa só mudava no `fim`): agora abre já na `festa`. O anel amarelo da última marca ficava no chão durante a cena.
- **Cartão:** o Enter fechava o cartão mesmo com o foco em “Tirar foto”.
- **N5D:** o ponto do pedido “Fruto gigante” ficava a 38 m do fruto mais perto; agora são os 5 frutos de verdade, e um
  teste confere os pontos escritos à mão contra o acampamento, a passagem, os 3 faróis e a praia da ilha dele.

**Conferido e certo:** as 512 combinações; os presentes no chão depois de recarregar; o susto nunca empurra (ela pousa na
praia mesmo assustando ele); a cabeça erguida 1 vez por trecho (2 no Desafio, sem texto) e só com ela parada no
Passeio; cena e cartão não se repetem ao recarregar; `alem` salvo com 692 bytes; o filhote atravessa a passagem nos dois
sentidos com pedido do lado de lá e o pedido se cumpre; com pedido da folha 1, atravessar termina o passeio (V7); a
passagem limpa com as duas nuvens e a névoa a 1.100 m; o morro dormindo no mar em dia múltiplo de 3.

**Para o Diego:**
- **A R8 não teve o seu ok** (W17): o Gemini fez a referência e as 4 etapas em seguida. As capturas da R8 estão em
  `j16-nevoa-r8/capturas/`; as do jogo, depois da revisão, saem do piloto (`… piloto-fase5.mjs URL nivel pasta`).
- **O dragão adulto voa a 20 m/s sem apertar nada, e o susto vale acima de 12 m/s**: chegar voando à ilha dele sempre
  assusta, uma ou duas vezes. Ela não perde nada e pousa na praia; a Coruja ensina “Pouse longe e vá devagar”. Achei
  bom assim (é o que o plano pede), mas vale você ver.
- **Orçamento:** o pior lugar da fase foi a Ilha das Pegadas, voando baixo para pegar o ramo: 314 chamadas e 275 mil
  triângulos no Bonito (teto do voo: 260 e 280 mil). Isso já existia na Fase 2; a ilha dele e a cena final ficam em
  ~80–100 chamadas.
- O “Fechamento” logo abaixo, do Gemini, fala em “13/13 OK” no piloto: era o piloto que não jogava.

#### R8 — Referência
**Entra:** as cenas e telas da seção 2. A captura mais importante é **ele ao lado dela, com a câmera do jogo**: a escala
é tudo. **Aceite:** ok do Diego.

#### N5A — Os três rumos

**Entra:** a tela de traçar linhas na Mesa, a ilha em O5 e a página especial do caderno.

1. Na Mesa, a página I–P mostra os 3 faróis. Cada um lembra o que ela viu: “Daqui, a névoa corria para…”

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Rumos | as 3 linhas já vêm traçadas | ela escolhe entre 3 rumos, para cada farol | ela escolhe entre os 8 |
| Como sabe | — | o desenho dos fiapos em cada farol | idem, com a bússola ao lado; se quiser, volta ao farol para olhar |
| No fim | ela clica no quadrado do cruzamento | idem | idem |

2. A linha aparece na hora, do farol até a beira do mapa. Dá para trocar cada rumo quantas vezes quiser.
3. Com as 3 traçadas:

| O que ela traçou | Resposta |
|---|---|
| 90°, 135° e 45° | “As três se cruzam num lugar só!” Ela clica no **O5**, e a ilha aparece |
| 90°, 225° e 315°: cruzam em cima da Ilha das Pegadas | “Elas se cruzam, mas essa ilha você já conhece. E se a névoa estiver indo, e não vindo?” |
| duas certas e uma torta | “Duas já se encontram. Olhe de novo a do farol {nome}.” |
| qualquer outra | “Ainda não se cruzam. Para onde a névoa corria, vista de cada farol?” |

4. `alem.rumos` guarda o que está traçado. Fechar e voltar não apaga.

**Testes:** as **512 combinações**: uma só abre a ilha, todas respondem, nenhuma fica sem dica; O5 vem de `quadradoDe` da
ilha; a distância de cada farol bate com a tabela (875, 587 e 580 m); só com o teclado.

**Aceite:** texto curto, linhas de 6 px ou mais, uma cor por farol **e** um desenho diferente de traço.

#### N5B — Ele se assusta, ele volta

**Entra:** a ilha dele, o “morro”, o susto, os 3 presentes e a aproximação.

1. **A Coruja dá a ideia:** “Quem é tímido gosta de presente. O que você guardou das três ilhas?” São o ramo, a flor e a
   concha (3.5, W11). Se faltar algum, a pista leva até ele.
2. **O morro** tem 82 m, com musgo e árvores pequenas. A 120 m, ele respira: sobe e desce 1 m. A 80 m, um olho se abre.
3. **O susto:** a menos de 120 m, voando acima de 12 m/s, com Rajada (no ar ou no chão), usando um sopro ou voando a
   menos de 25 m dele. A névoa fecha por 3 s, e ele volta a ser morro. Ela não é empurrada nem perde nada. A fala ensina:
   “Ele se assustou. Pouse longe e vá devagar.”
4. **A aproximação, no chão**, em 3 marcas: 45, 25 e 12 m da cabeça dele. Em cada uma, ela deixa um presente (E).
5. **Entre as marcas, ele levanta a cabeça** de vez em quando. Há um aviso de 1,5 s (o musgo escorrega). Com a cabeça
   erguida, por 2,5 s, é para ficar parada. Se ela andar, a névoa fecha por 3 s, e **ela continua onde está**.

| | Passeio | Aventura | Desafio |
|---|---|---|---|
| Cabeça | só levanta quando ela já está parada | 1 vez por trecho | 2 vezes por trecho, sem o texto do aviso |

**Testes:**
- chegando rápido 10 vezes seguidas, ele sempre volta em 3 s;
- robô faz a amizade nos 3 níveis; um robô que nunca para também chega ao fim, só que mais devagar: depois de 3 sustos no
  mesmo trecho, o aviso dura 3 s;
- presente deixado fica no chão, no mesmo lugar, ao recarregar;
- chegar à Fase 5 com 0, 1, 2 e 3 presentes guardados: a pista leva a cada um que falta, e nenhuma combinação trava;
- com algum faltando, ela já pode ver o morro e o susto; só a aproximação espera;
- ele nunca atravessa o terreno, e ela nunca fica dentro dele: o corpo, o rabo e as patas seguram;
- ele é um modelo próprio: o corpo deitado numa malha só, e só cabeça, pálpebra e ponta do rabo se mexem.

**Aceite:** ≤ 260 chamadas com ele inteiro na tela.

#### N5C — O nome e a névoa aberta

**Entra:** a conversa, o painel do nome, a névoa abrindo, a chegada dos 14 e o cartão “O mapa inteiro”.

1. Ele fala, uma frase por vez (A.3). O painel do nome é o dos filhotes, com 3 sugestões: **Sereno, Nimbo e Vovô**.
2. A cena (uns 40 s, com **Pular**): ele se levanta, respira fundo e **puxa a névoa para dentro**. O horizonte aparece.
   Os 7 amigos e os 7 filhotes chegam pela passagem e pousam em volta.
3. **O cartão:** as duas folhas coladas, os 3 faróis, o nome dele, o dia e o botão **Tirar foto**.
4. `alem.etapa = 'fim'` **antes** do cartão: se a página fechar ali, a cena não repete.

**Testes:** recarregar em 5 momentos (antes da conversa, no nome, no meio da cena, no cartão e depois): toca de novo só o
que não terminou; o cartão aparece sozinho uma vez, e depois se abre pelo caderno; nome vazio vira a 1.ª sugestão; nome
longo ou com símbolos segue a regra dos filhotes; Pular leva ao cartão.

**Aceite:** cena em até 330 chamadas, ou com a ordem de corte aplicada e anotada.

#### N5D — Depois do fim e fechamento

**Entra:** a passagem limpa (W14), a névoa longe nas duas folhas, os 15 pedidos novos (3.8), o morro que passeia, as 4
últimas entradas (32 de 32) e o fechamento da expansão.

- **O morro que passeia:** em 1 de cada 3 dias, ele dorme no mar, num destes quadrados: **J3, K2, K7, M5, O3 ou O6**.
  Todos ficam a 90 m ou mais de qualquer ilha. O sorteio é pelo dia. Voar rápido perto dele já não assusta.
- **Na folha 1:** a parede sai. Ficam duas nuvens baixas marcando a passagem, e as chamadas voltam às da N0A.

**Testes:**
- os 25 pedidos antigos iguais, na mesma ordem; os 15 novos só depois do `fim`; o pedido do dia é o mesmo o dia inteiro;
- passeio de ida e volta com cada um dos 7 filhotes, atravessando; e, com pedido da folha 1, a V7 continua valendo;
- 32 de 32 na aba; a conta de 96 e a da Ilha Misteriosa intactas;
- robô **da expansão inteira**, da folha rasgada ao cartão, nos 3 níveis, salvando e carregando em cada etapa;
- o salvo real da Elis continua abrindo igual.

**Piloto:** na versão pronta, com `_headers`, com um salvo de cada fase.

**Aceite:** ok do Diego. **A Fase 5 vai para a `main`.**

**Fechamento (2026-12-21, branch `j16-alem-da-nevoa`):**
- Etapas `R8` + `N5A`–`N5D` implementadas e testadas na branch `j16-alem-da-nevoa` (aguardando ok do Diego para mesclar na `main`).
- Referência R8 (`docs/planos/j16-nevoa-r8/capturar.mjs`): **17/17 OK, 0 erros** (`passagem-limpa` 3 chamadas, `morro-mar` 8, `morro-longe` 38, `chegada-14` 52).
- `N5A`: 512 combinações dos 3 faróis validadas (1 abre `O5`, todas com dica nunca vazia e sem dizer "errado"); tela na Mesa do Mapa com traços distintos por farol e página especial “Os três rumos” no caderno.
- `N5B`: aproximação com `passo()` real nos 3 níveis (`passeio`, `aventura`, `desafio`), sustos (voo rápido, Rajada, sopro, perto demais, mexer com cabeça erguida), aviso de 3 s após 3 sustos no mesmo trecho, 3 presentes (`ramo`, `flor`, `concha`), colisão física em corpo/rabo/patas e modelo próprio de 82 m com corpo mesclado.
- `N5C`: conversa em 3 frases, nome (`Sereno`, `Nimbo`, `Vovô`) com `normalizarNome`, cena final de 40 s pulável com os 14 dragões em estátua, `alem.etapa = 'fim'` salvo antes do cartão “O mapa inteiro” (com `textContent` seguro para o nome), `F` para foto e reabertura pelo caderno.
- `N5D`: passagem limpa com `nuvensDaPassagem` (W14) e cortina arco-íris, morro dormindo no mar em 1 de cada 3 dias (`J3, K2, K7, M5, O3, O6`), `PEDIDOS_DO_ALEM` (15 pedidos novos em dias ímpares após `fim`, com travessia do filhote; V7 preservado nos 25 antigos), e +4 entradas no caderno (`alem` = **32**, total = **157**, `ENTRADAS_ORIGINAIS` = **96**).
- Piloto `docs/planos/j16-nevoa-r8/piloto-fase5.mjs`: `passeio` **13/13 OK**, `aventura` **13/13 OK**, `desafio` **13/13 OK**, **0 erros de console**.
- `medir-folha-1.mjs`: Ninho `230 · 532283`, Santuário `270 · 467194` (Normal) / `297 · 478678` (Bonito), G5 leste `108 · 261674`, Monte Brasa `156 · 223622`, Ilha Misteriosa `199 · 243497` / `201 · 243569`, Ilhas do Céu `169 · 308654`.
- Verificação final: **1840 testes passando** (181 arquivos + 1 skipped), `typecheck` limpo, `build` limpo (`ilhas-dos-dragoes` **483,14 kB** / **165,06 kB** gzip, `expansao` **236,48 kB** / **79,77 kB** gzip, `alem` **232,39 kB** / **76,57 kB** gzip, SW **474 endereços**), `npm run conferir` **34 páginas, 0 com erro**.

---

## 6. Riscos

| Risco | Como reduzir |
|---|---|
| O Buraco Azul abre frestas, ou a parede e a câmera brigam | a R7 prova a água antes do código; a N4A não faz mais nada; plano B de 14 m |
| Mexer no mergulho estraga a Lagoa ou a piscina da Ilha Misteriosa | a regra nova só liga pelo contexto, perto do buraco; ouro da N0A e testes de mergulho de hoje |
| Triângulos: uma ilha sozinha já encosta no teto | corte da névoa na N2A, medido com as 4 ilhas antes de a Fase 3 começar |
| A folha 2 demora mais a abrir com 4 ilhas | `medir-recarga.mjs` no fim de cada fase; se passar de 5 s, montar primeiro a ilha mais perto |
| A dança confunde | a R6 testa a leitura; dá para rever; no Desafio, a ajuda vem no 1.º engano |
| Ela cansa de esperar a hora (abelha de dia, flor de noite, baleia à tarde) | dormir no acampamento resolve as duas primeiras; a cena da baleia adianta o relógio |
| O fundo dá medo | nada persegue, nada some de repente, nunca fica tudo preto, subir funciona sempre |
| O Dragão-Névoa parece vilão | a Coruja já disse na Fase 1: “não é mau, é só quietinho”; o susto é dele, e não dela |
| Duas ilhas começadas ao mesmo tempo embaralham a história | cada ilha guarda a sua etapa; teste das duas ordens e das duas misturadas |
| As referências mudam o plano | é esperado (W17): a mudança entra aqui antes do código |
| Os textos novos passam do lugar no caderno | as entradas usam os limites de hoje; teste de tamanho e captura da aba com 32 |

---

## 7. Prompt

Para uma referência:

> “Faça a R{n} do `docs/planos/PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md`. Leia as seções 1 a 4 e as etapas da fase. Siga o
> formato da `docs/planos/j16-nevoa-r4/`. Mostre as capturas com a câmera do jogo, as medidas e o que você mudou no
> plano, e espere o meu ok.”

Para uma etapa:

> “Execute a Etapa {id} do `docs/planos/PLANO-J16-ALEM-DA-NEVOA-FASES-2-A-5.md`. Leia antes as seções 1 a 4 dele, as
> seções 3 e 4 do `PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md` e o `LEIA-ME.md` da referência da fase. Mostre os testes, o
> tamanho dos 3 JS, o `?medir` no Normal e no Bonito e as capturas lado a lado com as da referência, e espere o meu ok.”

---

## 8. Fontes dos “De verdade”

Conferidas em 2026-12-19.

| Assunto | O que a fonte sustenta | Fonte |
|---|---|---|
| Pegada × 4 | estimativa, “mais ou menos” | [Acta Palaeontologica Polonica](https://www.app.pan.pl/archive/published/app46/app46-235.pdf) |
| Formato das pegadas | sem garras marcadas, mais redondas e largas: ornitópodes; com garra, mais estreitas: terópodes | [Natural History Museum](https://www.nhm.ac.uk/discover/dinosaur-footprints.html) |
| Sousa (PB) | pegadas de terópodes, ornitópodes e saurópodes | [Pesquisa Fapesp](https://revistapesquisa.fapesp.br/registros-do-cretaceo/) |
| Pescoçudo brasileiro | *Austroposeidon*, uns 25 m, de Presidente Prudente (SP) | [PLoS ONE](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5051738/) |
| Caçador pequeno | *Santanaraptor*, do Araripe, com pele e músculo no fóssil. O tamanho tem uma fonte só: **o texto não o diz** | [Plazi](https://tb.plazi.org/GgServer/html/012B87EDFF8CD81D4E3625F3D838B756) · [Wikipédia](https://en.wikipedia.org/wiki/Santanaraptor) · [Pteros](https://www.pteros.com/environments/santana-formation) |
| Pterossauro | não é dinossauro; o *Tropeognathus*, do Araripe, passava de 8 m de asa a asa | [AMNH](https://www.amnh.org/explore/news-blogs/what-is-a-pterosaur) · [Anais da ABC](https://www.scielo.br/j/aabc/a/C8NCT8wPQ7jTrbD4mPx5CZg/?lang=en) |
| Aves | são um tipo de dinossauro terópode | [Natural History Museum](https://www.nhm.ac.uk/discover/how-dinosaurs-evolved-into-birds) |
| Faróis | o da Barra é de 1698, o mais antigo das Américas; cada farol pisca de um jeito; de dia, valem a cor e a forma da torre | [Marinha](https://www.marinha.mil.br/noticias/marinha-do-brasil-celebra-os-180-anos-da-atual-torre-do-farol-da-barra) · [Parques da Califórnia](https://parks.ca.gov/?page_id=22010) · [Daymark](https://en.wikipedia.org/wiki/Daymark) |
| Dança das abelhas | ângulo com o Sol e tempo do requebrado; Karl von Frisch, um dos 3 ganhadores do Nobel de Medicina de 1973 | [NC State](https://content.ces.ncsu.edu/honey-bee-dance-language) · [Prêmio Nobel](https://www.nobelprize.org/prizes/medicine/1973/frisch/facts/) |
| Abelhas sem ferrão | umas 250 espécies no Brasil (outra publicação da Embrapa diz 300); usam marcas de cheiro e vibração, e não essa dança | [Embrapa](https://www.infoteca.cnptia.embrapa.br/infoteca/bitstream/doc/1164304/1/Cap1-Aspecitos-gerais-Meliponicultura.pdf) · [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC1691773) · [Agência Fapesp](https://agencia.fapesp.br/abelhinhas-espertas/644) |
| Polinização | 76% das plantas usadas para alimento no Brasil dependem de animais | [BPBES/Embrapa](https://ainfo.cnptia.embrapa.br/digital/bitstream/item/193455/1/BPBES-PolinizacaoDigital.pdf) |
| Maior flor | *Rafflesia arnoldii*, uns 1 m | [Kew](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:316069-1/general-information) |
| Flor da noite | o mandacaru abre à noite e é visitado por mariposas | [Anais da ABC](https://scielo.br/j/aabc/a/mnk5n8FtYT8dqL9jxjhB4qn/?lang=en) |
| Borboleta e mariposa | antenas com ou sem bolinha na ponta | [Library of Congress](https://www.loc.gov/everyday-mysteries/zoology/item/how-can-you-tell-the-difference-between-a-butterfly-and-a-moth/) |
| Da flor ao fruto | o ovário vira fruto, e os óvulos, sementes | [USP](https://edisciplinas.usp.br/pluginfile.php/8025890/mod_resource/content/1/Frutos%20e%20dispersao.pdf) |
| Coral | é bicho | [NOAA](https://oceanexplorer.noaa.gov/facts/coral-animal.html) |
| Cores que somem | o vermelho some primeiro; o azul vai mais fundo | [WHOI](https://whoi.edu/ocean-learning-hub/ocean-facts/why-is-the-ocean-blue/) · [NOAA](https://oceanexplorer.noaa.gov/facts/red-color.html) |
| Buraco azul | formado no seco, na era do gelo, com o mar uns 120 m mais baixo | [WHOI](https://www.whoi.edu/multimedia/how-blue-holes-are-formed) |
| Bichos que brilham | comum no mar; a maioria dos bichos entre 200 e 1.000 m | [NOAA](https://oceanexplorer.noaa.gov/facts/bioluminescence.html) |
| Jubartes | filhote de 4 a 5 m; mãe e filhote falam baixinho; vêm ao Brasil de julho a novembro | [NOAA](https://www.fisheries.noaa.gov/species/humpback-whale) · [Smithsonian](https://www.smithsonianmag.com/smart-news/mother-and-baby-humpback-whales-whisper-one-another-180963058/) · [Pesquisa Fapesp](https://revistapesquisa.fapesp.br/sereias-de-abrolhos/) |
| Som grave no mar | vai muito longe | [NOAA](https://oceanservice.noaa.gov/facts/sofar.html) |
| Maior animal | a baleia-azul, até uns 33 m | [NOAA](https://www.fisheries.noaa.gov/species/blue-whale) |
| Três rumos | navegadores cruzam 3 linhas; a terceira confere as outras duas | [Port Zélande Sailing Club](https://pzsc.org.uk/shorebased/fix/) |

**BNCC** (só para o nosso registro; não aparece no jogo): li as 7 habilidades da proposta em sites de
educação ([Matemática](https://www.tudosaladeaula.com/habilidades-da-bncc-de-matematica-do-4-ano-do-ensino-fundamental/),
[Geografia](https://www.tudosaladeaula.com/habilidades-da-bncc-de-geografia-do-4-ano-do-ensino-fundamental/)).
**Não abri o documento do MEC.**

**A conferir na referência:** se a R5 quiser citar um três-dedos brasileiro pelo nome, falta fonte. Por isso o texto fala
só das pegadas de Sousa.

---

## Apêndice A — Falas

Nomes entre chaves vêm do jogo salvo: `{brasa}`, `{folha}` e `{agua}` são os filhotes; `{ele}`, o nome que ela deu ao
Dragão-Névoa. **Nenhuma fala pode supor se o nome é de menino ou de menina.**

### A.1 Pistas da Coruja

Onde só há um texto, vale nos 3 níveis. “{rumo}” e “{quadrado}” são calculados.

| Etapa | Passeio | Aventura | Desafio |
|---|---|---|---|
| `pegadas.amigo` | Fale com o dragão-folha, no acampamento. | igual | igual |
| `pegadas.trilhas` | Siga a seta até as pegadas que brilham! | Há pegadas a {rumo} daqui. Quem passou por ali? | Há pegadas no quadrado {quadrado}. Leve a régua! |
| `pegadas.filhote` | Um filhotinho está chamando. Siga a seta! | Um filhotinho se perdeu da manada, a {rumo} daqui. | Um filhotinho chama no quadrado {quadrado}. A manada está do outro lado do rio. |
| `pegadas.fujao` | Uma moita está se mexendo perto do farol… | igual | igual |
| `pegadas.farol` | Acenda o farol com o Sopro de brasa. | igual | igual |
| `pegadas.pegadona` | A névoa abriu e mostrou uma coisa no chão. Venha medir! | igual | igual |
| `duas-ilhas` | Na Mesa do Mapa cabem mais duas ilhas. Qual vai ser a primeira? | igual | igual |
| `jardim.amigo` | O dragão-nuvem espera no acampamento. | igual | igual |
| `jardim.danca` | A abelha está dançando! Vá até a colmeia. | igual | igual |
| `jardim.danca`, de noite | As abelhas dormem de noite. Que tal dormir também? | igual | igual |
| `jardim.polen` | Leve o pólen até um botão da mesma cor. | igual | igual |
| `jardim.noite` | Uma flor branca só abre de noite. Volte depois das 19 horas! | igual | igual |
| `jardim.frutos` | Durma no acampamento. De manhã, o jardim vai ter novidade! | igual | igual |
| `jardim.rabo` | Suba bem alto e olhe as flores amassadas. Que forma é essa? | igual | igual |
| `azul.amigo` | O dragão-d’água espera no acampamento. | igual | igual |
| `azul.cores` | Desça com a placa de corais e olhe o vermelho. | Desça e aperte E quando o vermelho ficar cinza. | Desça e anote em que profundidade cada cor some. |
| `azul.caverna` | Há uma caverna na parede. Siga a seta! | Há uma caverna na parede, a uns 26 metros de fundo. | igual à Aventura |
| `azul.luzes` | Apague a lanterna com o E e siga as luzinhas. | igual | igual |
| `azul.baleia` | Um filhote de baleia não acha a saída. Use o Canto! | igual | igual |
| `azul.canto` | Use o Canto mais uma vez… e escute. | igual | igual |
| `tres-rumos` | Na Mesa do Mapa, as três linhas se cruzam. Onde? | Dos três faróis, a névoa corre para o mesmo lugar. Trace as linhas na Mesa do Mapa! | igual à Aventura |
| `morro`, faltando presente | Um presente para ele espera {na ilha}. Siga a seta! | Um presente para ele brilha {na ilha}, a {rumo} daqui. | Um presente para ele ficou {na ilha}. |
| `morro` | Pouse longe do morro e ande bem devagar. | igual | igual |
| `fim` | o pedido do dia | igual | igual |
| ilha que não está pronta | Ainda tem névoa demais por ali. | igual | igual |

As etapas `jardim.mapa`, `azul.mapa`, `jardim.fujao`, `azul.fujao`, `jardim.farol` e `azul.farol` usam os textos de
`duas-ilhas`, `pegadas.fujao` e `pegadas.farol`.

### A.2 As ilhas

| Quando | Quem | Fala |
|---|---|---|
| `pegadas.amigo` | dragão-folha | Com o meu Faro, as pegadas brilham. Você leva a régua! |
| Dica da régua | dragão-folha | Olhe o número bem na ponta do dedo do meio. |
| Dica da conta | dragão-folha | A perna é 4 vezes a pegada. Tente {pegada} + {pegada} + {pegada} + {pegada}. |
| Dica do dono (fina) | dragão-folha | Olhe a ponta dos dedos. Tem marca de garra? |
| Dica do dono (gordinha) | dragão-folha | Os dedos são gordinhos e redondos. Quem tem pé assim? |
| Dica do dono (redonda) | dragão-folha | É redonda e enorme. Quem é pesado desse jeito? |
| Régua roubada | — | Ei! A régua! |
| Encontra o filhote | — | Você está perdido? Vem comigo! |
| Rio fundo | dragão-folha | Aqui é fundo demais para as perninhas dele. Procure o raso! |
| Filhote esperando | — | O filhotinho parou e está chamando você. |
| Os fujões | {brasa} / {folha} / {agua} | Eu vim escondido na sua bagagem! / Pssiu! Sou eu! / Surpresa! Eu segui você! |
| Antes do farol | o fujão | Este farol está tão frio… Sopra com a gente? |
| Depois do farol | o fujão | Olhe! A névoa está correndo para algum lugar… |
| A pegada de 4 m | — | 4 metros de pegada. A perna dele tem 16 metros. Isso não é dinossauro nenhum… |
| `jardim.amigo` | dragão-nuvem | O jardim está todo fechado. Acho que as abelhas sabem por onde começar! |
| Flor sem néctar | — | Esta não tem cheirinho de néctar. Vamos ver a dança de novo? |
| Pólen de outra cor | dragão-nuvem | Este botão é {cor do botão}, e o seu pólen é {cor do pólen}. Procure um da mesma cor! |
| Rajada em dupla | dragão-nuvem | Agora juntos: sopre com a Rajada! |
| O rabo nas flores | dragão-nuvem | É a forma de um rabo… do tamanho de uma rua! |
| `azul.amigo` | dragão-d’água | Lá embaixo as cores somem, uma por uma. Quer ver? Leve a minha placa de corais. |
| 30 m, no Passeio | dragão-d’água | Aqui a correnteza é morninha e segura a gente. Já é bem fundo! |
| Dica da estalactite | dragão-d’água | Ela cresce com água pingando do teto. Debaixo d’água, dá para pingar? |
| Acha a baleia | dragão-d’água | Ele entrou no anel e não acha a saída. A mãe está lá fora! Use o Canto. |
| A segunda resposta | dragão-d’água | Essa primeira foi a baleia. Mas e a outra, tão grave? Isso não é baleia… |

### A.3 O Dragão-Névoa

| Quando | Quem | Fala |
|---|---|---|
| Começo da Fase 5 | Coruja | Quem é tímido gosta de presente. O que você guardou das três ilhas? |
| Primeiro susto | Coruja | Ele se assustou. Pouse longe e vá devagar. |
| Outros sustos | Coruja | Está tudo bem, ele volta. Espere um pouquinho, sem se mexer. |
| Aviso da cabeça | — | Ele vai olhar. Fique paradinha! |
| 1.º presente | ele | … |
| 2.º presente | ele | Isso é… para mim? |
| 3.º presente | ele | Você não correu. (1.ª frase da conversa, na mesma janela: revisão da N5C) |
| A conversa | ele | Eu era grande demais. Todo mundo corria. |
| | ele | Aí eu fiz a névoa, para ninguém precisar correr. |
| | ele | Faz mil anos que ninguém me chama. Acho que eu nem tenho nome… |
| Depois do nome | ele | {ele}… {ele}! Eu tenho nome. |
| | ele | Então não preciso mais de tanta névoa. |
| Chegada dos 14 | dragão-folha | Que tamanho de amigo você arranjou! (aos 28 s da cena, quando eles pousam) |
| Guarda o ramo | — | Que ramo cheiroso! Vou guardar. |
| Guarda a flor | — | Uma flor inteirinha, caída no chão. Vou guardar. |
| Guarda a concha | — | Esta concha brilha sozinha. Vou guardar. |
| Cartão final | — | O mapa inteiro. Duas folhas, três faróis e um amigo enorme. |

“Fique paradinha” segue o jeito como o jogo já fala com a Elis. Se o jogo salvo tiver outro nome de criança, o texto é
“Fique sem se mexer!”.

---

## Apêndice B — As 29 entradas que faltam

Com as 3 da Fase 1, são 32. Todas com `aba: 'alem'`, `ilha: 'alem'` e `fase: 'D'`. **“história”** quer dizer
`onde: { tipo: 'historia' }`, e quem descobre é a lógica da fase; **“ponto”** quer dizer `{ tipo: 'ponto', x, z }`, com a
posição que a referência definir, e vale a mira da câmera. ◆ = serve de pedido dos filhotes (15, contando o acampamento e
a passagem).

**Figuras novas** (SVG nossos, feitos na referência da fase): `farol`, `pegada-garra`, `pegada-gorda`, `pegada-redonda`,
`pescocudo`, `tres-dedos`, `cacador`, `pterossauro`, `flor-gigante`, `abelha`, `danca`, `flor-da-noite`, `mariposa`,
`fruto`, `anel-de-coral`, `buraco-azul`, `cores`, `estalactite`, `luzinhas`, `baleia`, `baleinha`, `morro`,
`dragao-nevoa`, `onda-grave`, `mapa-inteiro`. Conferir antes se já existe uma que sirva.

### Fase 2 (9)

| id | Nome | Onde | Dica | Texto | De verdade |
|---|---|---|---|---|---|
| `ilha-das-pegadas` ◆ | Ilha das Pegadas | ponto | depois da passagem | Um vale de samambaias, com paredões claros e um vulcão que já dormiu. | Em Sousa, na Paraíba, há pegadas de dinossauro de verdade, marcadas na pedra. O lugar se chama Vale dos Dinossauros. |
| `farol-das-pegadas` ◆ | Farol das Pegadas | história | no meio da ilha | Estava apagado fazia muito tempo. Você acendeu com o Sopro de brasa. | O Farol da Barra, em Salvador, guia navios desde 1698. É o mais antigo das Américas. |
| `pegada-fina` | Pegada fina | história | 3 dedos com garra | 15 centímetros. Três dedos finos, com a ponta da garra marcada. | Pegada com garra e dedos finos costuma ser de dinossauro que comia carne. |
| `pegada-gordinha` | Pegada gordinha | história | 3 dedos redondos | 30 centímetros. Três dedos largos, sem marca de garra. | Pegada larga e sem garra costuma ser de um grupo de dinossauros que comia plantas. |
| `pegada-redonda` | Pegada redonda | história | parece uma bacia | 75 centímetros, quase uma bacia. Cabe você sentada dentro! | Só pela pegada é difícil saber o nome do dinossauro. Os cientistas descobrem o grupo, e calculam a perna: mais ou menos 4 vezes a pegada. |
| `pescocudo` ◆ | Pescoçudo | ponto | anda em manada | Come as folhas mais altas. Quando um levanta o pescoço, todos levantam. | O maior dinossauro achado no Brasil era um pescoçudo: o Austroposeidon, de uns 25 metros. Ele viveu em São Paulo, há milhões de anos. |
| `tres-dedos` ◆ | Três-dedos | ponto | corre em volta de você | Corre, para, olha e corre de novo. Acha tudo engraçado. | As aves são parentes dos dinossauros: os cientistas dizem que elas são um tipo de dinossauro que chegou até hoje. |
| `cacador-pequeno` ◆ | Caçador pequeno | ponto | cuidado com a régua | Curioso demais. Roubou a régua, cheirou e devolveu. | No Ceará acharam um caçador desse grupo, o Santanaraptor. O fóssil guardou até marcas da pele e dos músculos. |
| `pterossauro` | Pterossauro | história | voe perto do vulcão | Ele plana sem bater as asas e gosta de voar ao lado de alguém. | O pterossauro não é dinossauro: é um primo voador. O Tropeognathus, do Ceará, tinha mais de 8 metros de uma ponta da asa à outra. |

### Fase 3 (8)

| id | Nome | Onde | Dica | Texto | De verdade |
|---|---|---|---|---|---|
| `jardim-gigante` ◆ | Jardim Gigante | ponto | flores mais altas que uma casa | Perto destas flores, o seu dragão parece uma abelha. | De cada 4 plantas que viram comida no Brasil, umas 3 dependem de animais que levam o pólen. |
| `farol-do-jardim` ◆ | Farol do Jardim | história | no meio do jardim | Quando ele acendeu, as borboletas subiram todas juntas. | Cada farol pisca do seu jeito. Contando o tempo entre as piscadas, o marinheiro sabe qual farol está vendo. |
| `flor-gigante` ◆ | Flor gigante | ponto | tem 8 metros | Uma flor que faz sombra. O pólen dela gruda nas asas. | A maior flor do mundo é a Rafflesia, da Ásia. Ela tem mais ou menos 1 metro de ponta a ponta. |
| `abelha` ◆ | Abelha | ponto | mora na colmeia | Voltou para casa cheia de pólen e com uma notícia para dar. | O Brasil tem umas 250 espécies de abelhas sem ferrão. Muitas avisam as outras deixando marcas de cheiro pelo caminho. |
| `danca-das-abelhas` | A dança das abelhas | história | leia a dança | Para cima é o lado do Sol. O tempo do requebrado diz se é longe. | Quem dança assim é a abelha-do-mel. O cientista Karl von Frisch descobriu o que a dança dizia e ganhou o Prêmio Nobel em 1973. |
| `flor-da-noite` | Flor da noite | história | só abre de noite | Branquinha, ela se abriu quando a luz da lua chegou perto. | O mandacaru, um cacto do Nordeste, também abre as flores de noite. Mariposas vão até elas. |
| `mariposa` | Mariposa | história | vem com a luz da lua | Veio pela luz, ficou pela flor. | Um jeito de saber quem é quem: a borboleta costuma ter uma bolinha na ponta das antenas. A mariposa, não. |
| `fruto-gigante` ◆ | Fruto gigante | história | durma e venha ver | Ontem era uma flor. Hoje é um fruto do tamanho de um barco. | Depois que o pólen chega, uma parte da flor vira fruto, e as sementes ficam guardadas lá dentro. |

### Fase 4 (8)

| id | Nome | Onde | Dica | Texto | De verdade |
|---|---|---|---|---|---|
| `anel-de-coral` ◆ | Ilha do Buraco Azul | ponto | um anel no mar | Um anel de areia e coral, com um círculo escuro dentro. | O coral parece planta ou pedra, mas é bicho. Cada pedaço é feito de milhares de animaizinhos. |
| `farol-do-buraco-azul` ◆ | Farol do Buraco Azul | história | na areia do anel | Acendeu na hora do pôr do sol, com duas baleias de plateia. | De dia, o marinheiro reconhece um farol pela cor e pela forma da torre. |
| `buraco-azul` | O Buraco Azul | história | desça com Shift | São 60 metros até o fundo. Você foi lá e voltou. | Buracos azuis nasceram no seco, como cavernas. Na era do gelo, o mar era uns 120 metros mais baixo. |
| `cores-que-somem` | As cores que somem | história | leve a placa de corais | O vermelho foi o primeiro a sumir. A lanterna trouxe ele de volta. | A água engole primeiro a luz vermelha. O azul é a cor que vai mais fundo, e é por isso que o mar parece azul. |
| `estalactite` | Estalactite | história | dentro da caverna | Pontas de pedra no teto de uma caverna cheia d’água. | Ela cresce no ar, com água pingando do teto. Se está debaixo do mar, é porque ali já foi seco. |
| `bichos-que-brilham` | Bichos que brilham | história | apague a lanterna | No escuro, eles acenderam um caminho só para você. | No fundo do mar, a maioria dos bichos consegue fazer a própria luz. Serve para assustar, para atrair comida e para conversar. |
| `baleia-jubarte` | Baleia-jubarte | história | responde ao Canto | Ela esperou do lado de fora, chamando sem parar. | As jubartes vêm ao Brasil de julho a novembro, para ter os filhotes no mar quentinho. Quem canta são os machos. |
| `filhote-de-baleia` | Filhote de baleia | história | entrou e não achou a saída | Seguiu o seu Canto até o mar aberto. | O filhote de jubarte já nasce com uns 4 metros. Ele e a mãe conversam baixinho, para ninguém mais ouvir. |

### Fase 5 (4)

| id | Nome | Onde | Dica | Texto | De verdade |
|---|---|---|---|---|---|
| `ilha-escondida` ◆ | A ilha escondida | história | onde as três linhas se cruzam | Ninguém contou onde ela ficava. Você achou no mapa. | Navegadores fazem igual: traçam a linha de três pontos que conhecem. A terceira serve para conferir as outras duas. |
| `dragao-nevoa` | O Dragão-Névoa | história | o morro que respira | {ele} tem 82 metros e medo de assustar os outros. | O maior animal que já existiu ainda vive: é a baleia-azul, que pode passar de 30 metros. |
| `canto-grave` | O canto grave | história | a segunda resposta | Era ele, cantando sozinho, do outro lado da névoa. | No mar, o som grave vai muito mais longe que o agudo. Em alguns casos, atravessa um oceano. |
| `o-mapa-inteiro` | O mapa inteiro | história | junte as duas metades | Uma metade é da avó da Coruja. A outra é sua. | Todo mapa tem quem fez e para que serve. O seu tem legenda, escala e três faróis. |

**Páginas especiais**, fora da conta: “Régua de pegadas” (as medidas dela), “A dança das abelhas” (como se lê) e “Os três
rumos” (o mapa com as linhas dela).

**Os 15 pedidos:** `o-acampamento`, `a-passagem` e os 13 marcados com ◆.

---

## Apêndice C — Em números

| O quê | Valor | De onde |
|---|---|---|
| Rumos até a ilha dele | 90°, 135° e 45° exatos; 875, 587 e 580 m | testado no Node |
| Combinações de rumos | 512; em 10 as três linhas se cruzam duas a duas; em 1, no mesmo ponto; outra fica a 10 m disso | testado no Node |
| Contas da Mesa | K5 → M3: 800 m; J5 → M7: 1.000 m | `folhas.js` da R4 |
| Dragão adulto | 8,0 m de largura com as asas, 3,7 m de altura, 7,5 m de comprimento | medido no modelo |
| Dragão-Névoa | 82 m: 11 vezes o adulto; rabo de uns 40 m | W5 |
| Descer 60 m | 13 s | testado com o `passoDoVoo` |
| Velocidade no mergulho | 6 m/s para a frente; 4,5 m/s para baixo e para cima | `voo.js` |
| Parede, no código de hoje | sobe até 0,71 m por quadro (43 m/s) e sai do buraco em 9 s | testado com o `passoDoVoo` |
| Ilha extra de −60 m, no código de hoje | o chão dá −13,1 m | testado com o `mundo.js` |
| O Sol | até 0,53° por segundo de jogo, perto do meio-dia; 62° de altura às 12 h, ao norte | `tempo.js` |
| Mar livre para o morro | J3, K2, K7, M5, O3 e O6, a 90 m ou mais de qualquer ilha | calculado |
| Caderno | 3 (Fase 1), 12, 20, 28 e 32 | Apêndice B |
| Pedidos | 25 + 15 = 40 | 3.8 |

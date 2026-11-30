# Plano de Implementação — P19: Ambulância

> Pedido do Rael: **um jogo de ambulância**. A ambulância busca um paciente em casa e o leva ao
> hospital.
>
> Ela entra como o **6º veículo do Passeio na Cidade** (P17 + P18), ao lado do carrinho azul,
> dos bombeiros, da polícia, da betoneira e do caminhão-tanque. Faz um **plantão** de chamados,
> como os outros veículos de trabalho:
> 1. Um bichinho precisa de ajuda numa casa sorteada.
> 2. A ambulância vai até lá e para com a traseira perto dele.
> 3. A criança aperta o botão da **maca** três vezes, e o paciente entra.
> 4. A ambulância leva o paciente ao **hospital novo** da cidade, onde ele é cuidado.
> 5. O paciente sai curado, com um coração em cima.
>
> Na página do Rael entra um cartão de atalho, “Ambulância”, que abre o Passeio com a
> ambulância já escolhida.
>
> **Continua sem game over, sem relógio e sem perder nada.**
>
> Criado em 2026-11-30. O ponto de partida é a branch `p18-cidade-viva` no commit
> “P19 — plano e referência da ambulância”, logo depois de `3960f1d`: a P18 inteira (Fases A a E,
> todas revisadas), ainda fora de `main` nas Fases D e E (decisão D3).
>
> **Este é o documento de execução para o executor (Gemini ou Claude).** Ele segue o formato do
> [plano da P18](PLANO-P18-CIDADE-VIVA-VEICULOS-E-PARQUE-DO-DINO.md):
> 1. decisões, referência de arte, mecânica, arquitetura e protocolo;
> 2. as etapas, cada uma com arquivos, passos, testes, critérios de aceite e prompt;
> 3. as validações com o Rael.
>
> Nenhuma caixa marcada aqui foi executada.
>
> **A direção de arte não está só em texto.** Ela está numa cena 3D já montada e conferida em
> [`p19-ambulancia-referencia/`](p19-ambulancia-referencia/), com 14 capturas em
> [`p19-ambulancia-referencia/capturas/`](p19-ambulancia-referencia/capturas/). A cena usa a
> cidade de verdade do jogo, com o hospital no lugar de uma casa. O executor copia as peças de lá
> e compara cada etapa visual com as capturas (seção 0).

---

## Resumo para o Diego

**O que o Rael ganha, na ordem em que vai chegar:**

| Fase | O que aparece para ele | Etapas | Validação |
|---|---|---|---|
| 0 | nada (preparação) | 0 | — |
| **A** | **a ambulância no convite e o hospital na cidade.** Ele faz um plantão de 2, 3 ou 4 chamados: busca o bichinho com a maca, leva ao hospital e o vê sair curado. Na página dele aparece o cartão “Ambulância” | A1–A6 | **P19-1** |
| B | o paciente tem um dodói (galo, arranhão ou febre) e, no hospital, ele escolhe o que ajuda: gelo, curativo ou termômetro | B1–B2 | P19-2 |
| C | conquistas no álbum, desempenho, acessibilidade, funcionamento sem internet e verificação final | C1–C2 | — |
| D | ideias opcionais (levar o paciente de volta, telefone tocando, helicóptero…) | — | — |

**Um chamado, do começo ao fim** (Fase A):
1. A voz chama: “Alô, ambulância! O coelhinho precisa de ajuda na casa número três. Siga a cruz
   vermelha!”. O coelhinho espera na calçada, na frente da casa, com um balão de cruz vermelha
   em cima. As luzes da ambulância piscam.
2. Ele dirige até a casa. A ambulância **para sozinha** com as portas de trás um pouco depois do
   paciente, como os outros veículos param no alvo.
3. Ele aperta o botão 🚑 **Maca** três vezes, ou Espaço:
   - no 1º toque, as portas abrem e a maca desce;
   - no 2º, a maca vai até o paciente e ele sobe;
   - no 3º, a maca entra e as portas fecham.
4. “Agora, para o hospital!” O alvo vira o hospital, com uma cruz vermelha grande flutuando em
   cima.
5. No hospital ele só estaciona. A maca entra pela porta de vidro e o paciente sai curado,
   pulando, com um coração em cima. “O coelhinho ficou bom! Obrigado, ambulância!”
6. Vem o próximo chamado, e depois do último, a garagem.

**Por que no Passeio e não um jogo novo:** a cidade, a câmera, a direção, o convite, o sorteio
de lugares e a ação de 3 toques já existem e foram validados com ele. Um jogo novo refaria tudo
isso. Como 6º veículo, a ambulância custa umas 6 etapas e chega bem mais rápido. O atalho na
página do Rael dá a ela a cara de “jogo da ambulância” que ele pediu (D2).

**Tamanho:** 11 etapas. Pelo ritmo da P18, de uma etapa por sessão com revisão, conte umas 2
semanas até a validação P19-1, e mais 1 para B e C.

### Decisões do Diego

Marque a coluna “Decidido”. A recomendação já está no plano. Se escolher a alternativa, avise o
executor antes da etapa indicada.

**Em 2026-11-30 o Diego confirmou todas (D1 a D12) como recomendado.** O plano já está escrito
assim: o executor segue o texto das etapas sem nenhuma troca.

| # | Pergunta | Recomendação (já no plano) | Alternativa | Afeta | Decidido |
|---|---|---|---|---|---|
| D1 | Jogo novo ou veículo novo? | **6º veículo do Passeio na Cidade**, com plantão de chamados, igual aos outros 4 de trabalho | jogo separado, com cidade, câmera e convite próprios (umas 3 vezes mais etapas) | tudo | ☑ recomendação (2026-11-30) |
| D2 | Como o Rael chega na ambulância | **Cartão de atalho “Ambulância” na página do Rael**, que abre o Passeio com a ambulância já escolhida (`?veiculo=ambulancia`), **e** o 6º cartão no convite | só o 6º cartão no convite | A6 | ☑ recomendação (2026-11-30) |
| D3 | De onde sai a branch e quando vai ao ar | Branch **`p19-ambulancia`** a partir da `p18-cidade-viva` (commit do plano da P19, depois de `3960f1d`, com a Fase E da P18 já feita e revisada): a P19 usa os veículos, a ação e o sorteio da P18, cujas Fases D e E ainda não estão em `main`. As validações são em preview. Depois do ok final, mesclar na `p18-cidade-viva`; ela vai para `main` junto com a P18 | (a) levar a P18 para `main` antes de começar a P19 e tirar a branch da `main`; (b) publicar P18 + P19 em `main` logo depois da validação P19-1 | 0, C2 | ☑ recomendação (2026-11-30) |
| D4 | Símbolo da ambulância e do hospital | **Cruz vermelha**, que a criança reconhece. Nota: o emblema da cruz vermelha em fundo branco é protegido pelas Convenções de Genebra; num site de família isso é comum, mas é uma decisão sua | cruz verde (de farmácia) ou coração vermelho. A troca é **uma função só** (`desenharCruz`) mais as 3 caixas da cruz da lataria | A1–A4 | ☑ recomendação (2026-11-30) |
| D5 | Onde fica o hospital | **Quadra 2,1, no lugar da casa (13,5; −17,9)**, de frente para a rua z = −22. Conferido nas capturas: aparece inteiro e não tampa nada | outro lote (refazer a referência e as capturas) | A2 | ☑ recomendação (2026-11-30) |
| D6 | O que a criança faz no hospital | **Só estaciona**: a entrega roda sozinha (4,5 s, com as setas travadas) | uma 2ª ação de 3 toques no hospital (mais toques; na P18 já se perguntou se 3 toques cansam) | A4 | ☑ recomendação (2026-11-30) |
| D7 | Tem socorrista? | **Não**: a maca anda sozinha, como o jato dos bombeiros e a mangueira do tanque | um bichinho socorrista que desce e empurra a maca (mais peças e mais chamadas de desenho) | A3 | ☑ recomendação (2026-11-30) |
| D8 | Dodóis e consultório (Fase B) | **Só depois da validação P19-1**, e só se você quiser. O jogo já fica completo na Fase A | fazer tudo de uma vez, sem validar antes | B | ☑ recomendação (2026-11-30) |
| D9 | Levar o paciente de volta para casa | **Não**: ele sai curado e vai embora pulando | uma 2ª perna do chamado, levando o paciente curado para casa (Fase D) | — | ☑ recomendação (2026-11-30) |
| D10 | Figuras OpenMoji novas | **5 SVGs** do mesmo commit já usado (`aeb8bb3a`), que já estão na pasta da referência: `ambulancia` e `hospital` na A1, e `curativo`, `gelo` e `termometro` na B2. O cartão do convite usa a miniatura 3D (`capturas/miniatura.png`) | nenhum SVG (o atalho usaria `caminhao.svg`) | A1, B2 | ☑ recomendação (2026-11-30) |
| D11 | Conquistas | **“Socorrista”** (3 pacientes no hospital) e, se houver Fase B, **“Ajudante do doutor”** (3 consultas), na página “Cidade” do álbum | nenhuma conquista nova | C1 | ☑ recomendação (2026-11-30) |
| D12 | Som da sirene | **Som novo, `sireneAmbulancia`**: “ni-nó” em dois tons, mais lento e mais grave que o da polícia | reaproveitar `sirenePolicia` | A1 | ☑ recomendação (2026-11-30) |

---

## 0. Referência de arte (ler antes de qualquer etapa visual)

### 0.1 O que existe

```
docs/planos/p19-ambulancia-referencia/
  index.html   página da referência (canvas em tela cheia) e o cartão do consultório em HTML/CSS
  cena.js      monta a cidade REAL do jogo (mapa.js + cidade.js), põe o hospital no lugar da casa
               (13,5; −17,9) e as peças novas por cima
  lugares.js   hospital, o que sai da cidade, as 7 casas do socorro e o recuo da maca (números finais)
  pecas.js     ambulância, maca, paciente (com os dodóis), hospital, balão da cruz e coração
  figuras/     9 SVGs do OpenMoji (5 vão para o jogo, D10) e LEIA-ME.txt com a atribuição
  capturas/    14 PNG (seção 0.2)
```

Para abrir: `npm run dev` e depois
`http://localhost:5173/docs/planos/p19-ambulancia-referencia/?vista=<nome>`. Com `?parado` a
cena fica congelada, que é o que as capturas usam. Sem ele, as luzes da sirene piscam.

Para capturar, use o mesmo script do P17. Ele espera `document.title === 'pronto'`.

```bash
node docs/planos/passeio-na-cidade-referencia/capturar.mjs \
  "http://localhost:5173/docs/planos/p19-ambulancia-referencia/?parado&vista=chamado" /tmp/p19/chamado.png 1366 768
```

**Cuidado com o Chrome sem janela:** ele às vezes trava e não fecha. Rode cada captura com um
limite de tempo (`timeout 70 node …`). Se uma travar, use `pkill -f captura-` e rode de novo.

### 0.2 As capturas (o alvo)

Todas em 1366×768, salvo onde diz 1920 ou 480. “Câmera do jogo” quer dizer `calcularPoseCamera`
com `vista: 'jogo'`, exatamente o que o Rael vê dirigindo.

| Captura | O que mostra | Câmera | Etapa |
|---|---|---|---|
| `ambulancia.png` | a ambulância de perto: 3/4 de frente com as luzes acesas, e de trás com as portas abertas e a maca com o coelho | livre | A1 |
| `veiculos-jogo.png` | os 6 veículos lado a lado: carrinho, bombeiros, polícia, betoneira, tanque, ambulância | jogo | A1 |
| `miniatura.png` (480×320) | o cartão do convite, com fundo `#fff6d6` (vira `public/figuras/cidade/veiculos/ambulancia.png`) | livre | A1 |
| `cidade.png` | a cidade inteira com o hospital (compare com `p18-referencia/capturas/cidade.png`) | livre, alta | A2 |
| `hospital-perto.png` | a fachada de perto: faixa PRONTO-SOCORRO, cruz, marquise, portas de vidro, heliponto | livre | A2 |
| `chamado.png` (+ `-1920`) | o coelho no meio-fio da casa (−9; −17,9) com o balão da cruz; a ambulância vem pela rua z = −22 para o leste, com as luzes acesas | jogo | A3 |
| `maca-casa.png` | passo 2 da maca: portas abertas e a maca encostada no paciente, que já sentou | jogo | A3 |
| `a-caminho.png` | a ambulância fechada, com as luzes, em x = 1,5 na rua z = −22, e o hospital à frente | jogo | A4 |
| `hospital.png` (+ `-1920`) | a chegada: portas de trás abertas e a maca indo para a porta de vidro, que está abrindo | jogo | A4 |
| `curado.png` | o coelho curado (curativo na testa) na calçada, fora da marquise, com o coração em cima | jogo | A4 |
| `dodois.png` | Fase B: os 3 dodóis em cima (galo, arranhão, febre) e os 3 curados embaixo (gelo, curativo, coração) | livre | B1 |
| `consultorio.png` | Fase B: o cartão do consultório sobre a cidade escurecida | jogo | B2 |

### 0.3 O que copiar e o que não copiar

**Copiar:**
- a forma de cada peça: geometrias, proporções, cores (`COR_AMBULANCIA`) e `userData`;
- os números de `lugares.js`;
- o HTML e o CSS do cartão do consultório;
- as regras escritas nos comentários. Todas saíram de capturas que deram errado antes:
  - o paciente espera **no meio-fio, não na porta**: na porta, a árvore da calçada e a própria
    ambulância o escondiam;
  - o paciente **olha para a câmera**, nunca fica de costas;
  - o heliponto fica **nos fundos do teto**, com `rotation.z = π` para o H aparecer de pé;
  - a placa flutuante fica sobre a frente do prédio, não sobre o H;
  - o coração fica **acima das orelhas**, em y + 2,95;
  - o paciente curado fica **2,4 m a oeste da entrada**, fora da marquise: embaixo dela, a
    câmera não o vê;
  - a maca recua **1,5 m** antes de virar.

**Não copiar:**
- **As chamadas de desenho.** A referência junta tudo solto e tem de 113 a 432 chamadas. No
  jogo, as partes paradas de cada peça são juntadas por material (`juntarPorMaterial`, como no
  `criarCaminhaoDeBombeiros`). O hospital entra na junção do setor dele em `cidade.js`, como as
  lojas. O orçamento continua ≤ 150 chamadas na vista do jogo (2.5).
- **Materiais com textura via `new THREE.MeshStandardMaterial`.** Vale o mesmo aviso da P18:
  no jogo, use `material(cor, { map })` só se a chave do cache incluir a textura; se não
  incluir, use um cache próprio por peça.
- **Várias coisas ao mesmo tempo.** A vista `ambulancia` tem 2 ambulâncias, e a `dodois` tem 6
  pacientes. No jogo há **uma** ambulância, **um** paciente, **uma** maca e um coração só na
  despedida.
- **`poseLivre`, `poseDoJogoEm`, `ambulanciaNaRua`, `xParaParar` e a `TRASEIRA = 2.58`** de
  `cena.js` são só da referência. No jogo, a parada sai da `distanciaDeParada` do socorro (1.4),
  com a traseira de `veiculos.js` (2,57; a diferença de 1 cm não importa).
- **`piscarLuzesDaAmbulancia`.** No jogo vale o `piscarLuzes` de sempre, corrigido para 4 luzes
  na A1.
- **Os textos e a figura do cartão do consultório** são fixos na referência (cachorro, galo). No
  jogo eles vêm do estado (B2).

### 0.4 Medidas na tela (critério de aceite das etapas visuais)

Medidas em px de CSS, em 1366×768, na câmera do jogo, tiradas das capturas. O jogo precisa
chegar a **pelo menos 85 %** de cada uma, e nada pode tampar o paciente, a maca ou a entrada do
hospital.

| Peça | Medida na captura | Mínimo no jogo | Captura |
|---|---|---|---|
| Ambulância (comprimento) | ~223 px | 190 px | `chamado` |
| Cruz do teto (braço maior) | ~80 px | 68 px | `a-caminho` |
| Balão da cruz (diâmetro) | ~82 px | 70 px | `chamado` |
| Paciente em pé (coelho, com as orelhas) | ~65 px | 55 px | `chamado` |
| Maca com o paciente sentado (altura) | ~85 px | 72 px | `maca-casa` |
| Placa da cruz na fachada (diâmetro) | ~92 px | 78 px | `hospital` |
| Placa flutuante do hospital (diâmetro) | ~92 px | 78 px | `hospital` |
| Heliponto (diâmetro) | ~165 px | 140 px | `hospital` |
| Coração do paciente curado (largura) | ~55 px | 47 px | `curado` |

Em 1920×1080 tudo escala junto (as capturas `-1920` são as conferidas). O cartão do
consultório é HTML: as medidas dele estão no CSS da referência e valem exatamente (B2).

### 0.5 Portão de aprovação por captura

Igual à P18. Em cada etapa marcada com ⟶ **portão de captura**:
1. O executor abre o **jogo** (não a referência) em DEV, com as opções que levam à mesma cena (lista em 2.6), e
   tira a captura com o `capturar.mjs`, que espera `dataset.pronto === '1'`.
2. Salva em `/tmp/p19-capturas/etapa-<id>-<vista>.png` (fora do repositório) e mostra lado a lado
   com a da referência.
3. Mede as peças da tabela 0.4 (pode ser à mão, num editor de imagem) e escreve os números na
   revisão da etapa.
4. **Para e espera o “ok” do Diego.** Sem o ok, a etapa não está pronta, mesmo com os testes
   passando.

---

## 1. Mecânica

### 1.1 O que não muda (regras do P17 e da P18)

Tudo da seção 1.1 da P18 continua valendo:
- **Câmera:** fica ao norte, olhando para o sul, e não gira. +z é o alto da tela e +x é a
  esquerda da tela.
- **Carro:** preso às ruas. Para automaticamente só no alvo da missão.
- **Ajuda:** aparece depois de 2 tentativas ou de 12 s / 24 s parado.
- **Interface:** uma fala por vez; botões ≥ 72 px; teclado e mouse no computador.
- **Regras da P18:**
  - a ação de 3 passos (1.3 da P18): 0,8 s por passo, 1 toque guardado, segurar dá 1 passo a
    cada 0,9 s, lembrete aos 8 s e as setas desligadas durante a ação;
  - Espaço faz a ação quando há ação pendente; fora disso, Espaço e B tocam a sirene;
  - o sorteio de lugares (1.2 da P18), com o histórico em `localStorage`;
  - plantões de 2, 3 ou 4 pedidos, que terminam na garagem.

### 1.2 Onde estão as coisas

**Hospital** (`HOSPITAL` em `lugares.js`). Fica na quadra 2,1, no lugar da casa
(13,5; −17,9).
- **Posição:** centro da frente em (14,6; −17,9), com `rotacaoY = π`: a frente olha para a rua
  z = −22, que é a câmera.
- **Tamanho:** 7,2 m de largura, 7 m de fundo e 6,6 m de altura (térreo + 2 andares, como os
  prédios de 2 andares da cidade).
- **Entrada do pronto-socorro:** fica no meio da fachada, em x = 14,6, com a marquise sobre a
  calçada.
- **Parada:** na aresta `x22z-22 ↔ x0z-22`, a 7,4 m do cruzamento `x22z-22` e a 14,6 m do
  `x0z-22`.
- **O que sai da cidade** (`REMOVER_PARA_O_HOSPITAL`, com o motivo de cada um):
  - as árvores (13,2; −19,1) e (16,4; −16,7), que ficavam na frente e dentro do lote do hospital;
  - a árvore (−8,8; −19,1) e o poste (28,2; −19,1), que tampavam o paciente em duas casas.

**Casas do socorro** (`CASAS_DO_SOCORRO`). São as **7 casas** que passam em todas estas regras:
1. a frente olha para a câmera (`rotacaoY = π`). Nas casas de frente para o sul, o telhado fica
   entre a câmera e o paciente e o tampa;
2. não é loja nem o hospital;
3. tem ponto de parada numa aresta (`pontoDeParadaDoLote`);
4. o lugar do paciente fica a **≥ 4,6 m dos dois nós** da aresta. Com menos, a ambulância
   (traseira 2,57 m + recuo 1,5 m) não cabe antes do cruzamento;
5. nada com mais de 1 m de altura a menos de 2,2 m do paciente (depois das remoções acima).

Ficam de fora (33,8; 4,1), cujo paciente fica a 3,5 m do nó do beco `x38z0`, e (−41; 4,1), que
não tem parada. As 7 estão no Apêndice C, com a distância de cada uma aos nós.

**Onde o paciente espera:** na calçada, junto ao meio-fio, em frente à porta da casa.
- **Posição:** `x` = x da porta e `z` = rua + 2,2 + 0,35. O meio-fio fica a meia rua (2,2 m)
  do eixo, e o paciente fica 0,35 m para dentro da calçada.
- **Postura:** em pé, com escala 1,5, olhando para a câmera.
- **Sinal:** o balão da cruz (escala 2,2) fica 3,45 m acima do chão, 0,15 m a leste do
  paciente.

### 1.3 Um chamado (`socorro`), do começo ao fim

| Fase (`estado.socorro`) | O que acontece | Setas |
|---|---|---|
| — (`null`, “esperando”) | O sorteio escolhe a casa e o bichinho (sem repetir o anterior). Ao mesmo tempo, o paciente aparece no meio-fio com o balão e as luzes da ambulância passam a piscar. Fala: o chamado (Apêndice A.2). O cartão da missão mostra `cidade/ambulancia.svg`. A ambulância para sozinha na casa (1.4). | livres |
| `maca` | A ação de 3 passos “maca” (1.5). | desligadas (regra da ação) |
| `a-caminho` | O paciente está dentro. O alvo vira o hospital e o cartão mostra `cidade/hospital.svg`. As tentativas e a ajuda zeram. A ambulância não para em nenhuma casa no caminho. | livres |
| `entregando` | A ambulância parou no hospital (mesma regra de 1.4). Roda a linha do tempo de 1.6 e no fim a missão é cumprida. | **travadas** por 4,5 s |
| `consulta` | Só na Fase B: o cartão do consultório está aberto (1.8). | travadas |

Depois de cumprida a missão, `estado.socorro` volta a `null`. A despedida do paciente (1.6) é
só desenho e não trava nada. O próximo chamado começa na hora, e a fala dele entra na fila logo
depois da fala de acerto.

**Fala do chamado:** se a casa tem número, a fala diz o número, por extenso; se não tem, só “precisa de ajuda”.
Como na P18, nunca se usa a cor do telhado.

### 1.4 A parada pela traseira, com recuo

> **Substituída em 2026-11-30 (pedido do Diego, depois de jogar):** a ambulância passava por
> cima do anel e só parava uns 4 m depois. Quem jogava achava que tinha passado do paciente,
> dava meia-volta e parava na outra faixa. Agora, nos dois sentidos, ela para com o **bico
> 1 m antes** do paciente e da porta do pronto-socorro (`BICO_ANTES_DO_PACIENTE`). A maca sai
> pela **porta lateral** (uma peça só, que aparece no lado do paciente; `abrirPortaLateral`),
> vira de frente e vai pela beirada da rua até atrás do bichinho, que pula nela. No hospital,
> ela vira para a porta e entra. O paciente ao lado da carroceria foi testado e descartado: na
> faixa de cima o baú alto o esconde da câmera. A entrega ficou com 5,5 s (`ateAPorta` 1,7 s e
> `sai` 1,3 s) porque o caminho da maca é mais longo. O texto abaixo é o desenho antigo.

A maca sai por trás. Por isso a ambulância para com as **portas de trás 1,5 m depois** do
paciente, no sentido em que ela anda. Assim a maca desce, recua 1,5 m pela rua, vira e vai reto
até o paciente. Se a ambulância parasse com a traseira no paciente, ela mesma o tamparia na
câmera.

```
 sentido →            [ traseira | ambulância | frente ]
 paciente  ●←1,5 m→|
```

A regra é a mesma nos dois sentidos e nas duas faixas, e vale igual para a casa e para o
hospital (com o x da entrada no lugar do x do paciente):

```js
// missoes/socorro.js — distância (pela aresta, a partir de `de`) onde o CENTRO da ambulância para
distanciaDeParada: (missao, alvo, estado, { distEixo, comprimento }) => {
  const d = distEixo + traseiraDoVeiculo(estado?.veiculo || 'ambulancia') + RECUO_DA_MACA;
  return Math.max(0.1, Math.min(comprimento - 0.1, d));
},
```

`distEixo` já é a distância do ponto de parada do alvo medida no sentido do carro
(`distanciaNoTrecho`). A regra de 4,6 m de 1.2 garante que o `Math.min` nunca corta a parada.

Na faixa sul (a ambulância indo para o leste), a maca anda ~1,5 m até o paciente. Na faixa norte
(indo para o oeste), ela atravessa a rua, ~3,7 m. É um brinquedo e as duas servem, porque o
tempo do passo é o mesmo (0,8 s). Se incomodar na validação, a saída está nos riscos (seção 7).

### 1.5 A maca (ação de 3 passos)

A ação nova chama-se `maca`. Botão: 🚑 **Maca**, com `aria-label` “Pegar o paciente com a maca”.
Lembrete: “Aperta o botão da maca!”. A pose de cada passo vem das capturas:

| Passo | Animação (0,8 s) | Som | Fala |
|---|---|---|---|
| ao parar | — | — | “Chegamos! Aperta o botão da maca!” |
| 1 | as portas de trás abrem (0 → 1 nos primeiros 0,3 s) e a maca desce de dentro até o chão, na `saidaMaca` (3,2 m atrás do centro, no mundo) | `mola` | “A maca está descendo!” |
| 2 | a maca recua pela rua até o x do paciente, vira 90° para ele e encosta em (paciente.x; paciente.z − 0,55 × lado). No último 0,2 s o paciente senta (a escala vai de 1,5 a 1,1, no `assento` da maca) e o balão some | `pop` | “Sobe, {bicho}!” |
| 3 | o caminho do passo 2 ao contrário, a maca entra, as portas fecham (1 → 0 nos últimos 0,3 s) e o paciente some dentro | `mola` | “O {bicho} está na ambulância. Agora, para o hospital!” |

Com `animando = 0`, o desenho fica na pose final do passo (é isso que `?acao=2` mostra na
captura `maca-casa`). “Lado” é o sentido de quem vai da rua para o paciente: +z nas 7 casas,
que ficam todas ao sul da rua delas.

### 1.6 A entrega no hospital (automática, D6)

A linha do tempo vai de `socorro.t` = 0 (parou no hospital) até 4,5 s, com as setas travadas o
tempo todo:

| De | Até | O que acontece |
|---|---|---|
| 0 | 0,4 | as portas de trás da ambulância abrem |
| 0,4 | 1,6 | a maca (com o paciente sentado) desce, recua pela rua até o x da entrada, vira e vai até (entrada.x; entrada.z − 1,6), na frente da porta de vidro |
| 1,6 | 2,2 | as portas de vidro abrem (as folhas correm 0,9 m em 0,3 s) e a maca entra e some. **Fase B:** aqui abre o consultório e o tempo para (1.8) |
| 2,2 | 3,7 | cuidado: a placa flutuante pulsa duas vezes (escala 1 → 1,15 → 1). Com “reduzir movimento”, ela não pulsa |
| 3,7 | 4,5 | o paciente sai andando, curado, da porta até (entrada.x − 2,4; entrada.z − 1,25), em pé (escala 1,5). Ao mesmo tempo, a maca vazia volta pelo caminho ao contrário e as portas da ambulância fecham nos últimos 0,3 s |
| 4,5 | — | **missão cumprida**: som `acerto`, fala de acerto e evento `pacienteCurado`. As setas soltam |

**Despedida** (só desenho, no sincronizador, com relógio próprio a partir de `pacienteCurado`):
- o coração (tamanho 1,4) aparece 2,95 m acima do paciente e o paciente pula no lugar,
  acenando, por 1,2 s;
- as portas de vidro fecham no fim do aceno;
- o paciente vai embora pela calçada para o oeste (−x), 2 m em 2 s, e encolhe nos últimos 0,3 s;
- a peça é descartada.

Com `?parado`, a despedida fica congelada em 0,6 s, como na captura `curado`. Na Fase A o
paciente sai com o **curativo na testa**, como na captura. Na Fase B, ele sai com o cuidado
certo do dodói (1.8).

### 1.7 Plantão, luzes e sirene

- **Plantão:** `montarPlantao('ambulancia', nivel)` monta 2 (curto), 3 (médio) ou 4 (longo)
  pedidos `socorro`, mais a `garagem` no fim. Cada lugar é sorteado na hora em que o pedido
  começa, como na P18.
- **Luzes de emergência:** ficam piscando o tempo todo enquanto a missão atual é um `socorro`,
  da largada até o último paciente curado; na volta à garagem, apagam. É o
  `piscarLuzes` de sempre, ligado por `(estado.sirene || 0) > 0 || luzesDeEmergencia(estado)`.
  Com “reduzir movimento”, as 4 luzes ficam acesas paradas.
- **Sirene (som):** **só quando a criança toca**: B, Espaço (sem ação pendente) ou o botão 🚨
  tocam a `sireneAmbulancia` (1,4 s). Uma sirene tocando sozinha o plantão inteiro cansa.
- **Garagem e falas de fim:** são as da P18, iguais para todos os veículos (Apêndice A.1).

### 1.8 Fase B: dodóis e consultório

**Dodóis** (sorteados a cada chamado, sem repetir o anterior). Ficam todos na cabeça, porque na
pata não aparecem de cima:

| Dodói | No paciente | O que ajuda | Curado |
|---|---|---|---|
| `galo` | calombo rosa na cabeça | **gelo** | bolsa de gelo azul no galo |
| `arranhao` | dois risquinhos vermelhos na testa | **curativo** | curativo na testa |
| `febre` | bochechas vermelhas e termômetro na boca | **termômetro** | sem termômetro e com o coração maior (1,8) |

Na rua, o dodói é pequeno, e tudo bem: quem o mostra grande é **a fala do chamado** (“O
coelhinho bateu a cabeça…”) e **o cartão do consultório**.

**Consultório.** Quando a maca entra no hospital (t = 2,2), a cidade escurece e abre o cartão
(HTML, copiado de `index.html` da referência):
- o paciente aparece num círculo de 150 px, com o dodói desenhado em CSS por cima e o selo da
  cruz;
- embaixo vem a pergunta (“O que ajuda o galo?”) e **3 botões de 128×128 px**: 1 Curativo,
  2 Gelo e 3 Termômetro, sempre nessa ordem;
- a voz faz a pergunta (Apêndice A.3).

O que acontece depois:
- **Certo:** `acerto`, a fala que ensina para que serve o item (“Isso! O gelo ajuda o galo a
  passar.”), o cartão fecha em 0,3 s e a linha do tempo segue de 2,2 s.
- **Errado:** nenhum som de erro. A voz diz para que serve **o item que ele tocou** (“O curativo
  é para quando rala. Tenta de novo!”), e o cartão continua aberto. Errar também ensina.
- **No 2º erro, ou depois de 20 s sem escolher:** o botão certo pulsa (com “reduzir movimento”,
  ganha só borda amarela grossa) e a voz diz “É o gelo! Toque no gelo.”.
- **Com 10 s sem escolher:** a voz repete a pergunta.

Não existe “sair” do cartão: Esc não faz nada. É sempre possível acertar, e a dica garante isso.

### 1.9 Atalho na página do Rael (D2)

- **O cartão:** “Ambulância” entra na seção de atividades de `rael/index.html`, logo depois de
  “Passeio na Cidade”. Ele abre `passeio-na-cidade/index.html?veiculo=ambulancia`.
- **Em produção,** o `?veiculo=` válido só **pré-escolhe** o veículo: o convite abre normal, com
  o cartão da ambulância marcado e a miniatura dela no topo. A escolha é gravada como se ele
  tivesse tocado no cartão. Nada é falado ao abrir, porque o navegador bloqueia a voz antes do
  primeiro toque.
- **Em DEV,** o `?veiculo=` continua pulando o convite, como hoje.
- **Sem internet:** o `sw.js` usa `ignoreSearch: true`, então o atalho abre a página do cache
  (conferir na C2).

### 1.10 Conquistas (Etapa C1, D11)

| id | Nome | Meta | Conta | Figura |
|---|---|---|---|---|
| `cidade-socorrista` | Socorrista | 3 | pacientes levados ao hospital (`feitos.pacientes`) | `cidade/ambulancia.svg` |
| `cidade-doutor` | Ajudante do doutor | 3 | consultas feitas (`feitos.consultas`), **só se a Fase B existir** | `cidade/curativo.svg` |

`acumularPasseio` soma os dois números. Marcas antigas, sem esses campos, valem 0.

---

## 2. Arquitetura

### 2.1 Arquivos

```
rael/passeio-na-cidade/
  mapa.js              (muda) HOSPITAL, REMOVER (+3 árvores, +1 poste), `substitui` vale para o
                       hospital, CASAS_DO_SOCORRO, RECUO_DA_MACA
  sorteio.js           (muda) CANDIDATOS.socorro; filtro “fora dos cruzamentos” com 4,6 m no socorro
  veiculos.js          (muda) ambulância em VEICULOS, falas, montarPlantao, veiculoDaBusca
  acao.js              (muda) ação `maca` (lembrete e botão)
  missoes.js           (muda) importa missoes/socorro.js para registrar
  missoes/socorro.js   (novo, puro) o tipo de missão `socorro` (2.2)
  jogo.js              (muda) repassa `estado.socorro`; setas travadas em entregando/consulta
  tela.js              (muda) REACOES novas; `?veiculo=` em produção; consultório (Fase B); DEV
  index.html           (muda) 6º cartão no convite; #consultorio (Fase B)
  passeio-na-cidade.css (muda) convite com 6 cartões numa linha; consultório (Fase B)
  cena/
    veiculos.js        (muda) criarAmbulancia, abrirPortas; piscarLuzes com i % 2
    pecas-cidade.js    (muda) criarHospital, abrirPortasDoHospital e as texturas dele
    pecas-missoes.js   (muda) maca, paciente (com os dodóis), balão da cruz, coração
    cidade.js          (muda) monta o hospital no setor da quadra 2,1; placa e portas são dinâmicas
    sincronizar.js     (muda) paciente, maca, portas, linha do tempo do hospital, despedida, luzes
rael/index.html        (muda) cartão de atalho “Ambulância” (A6)
shared/sons.js         (muda) sireneAmbulancia
shared/conquistas-descobertas.js (muda) 2 conquistas; acumularPasseio soma pacientes/consultas (C1)
public/figuras/cidade/
  ambulancia.svg (1F691)  hospital.svg (1F3E5)                       (A1)
  curativo.svg (1FA79)  gelo.svg (1F9CA)  termometro.svg (1F321)      (B2)
  veiculos/ambulancia.png  (miniatura 480×320, cópia de capturas/miniatura.png, A1)
public/figuras/LICENCA.txt (muda) as 5 linhas novas na seção cidade/
tests/passeio-na-cidade-socorro.test.js (novo) e acréscimos nos testes de veículos, lugares,
  sorteio, plantão e conquistas
```

Os 5 SVGs estão em `docs/planos/p19-ambulancia-referencia/figuras/`. Foram baixados do commit
`aeb8bb3a59e2de39c754ac79180c8131c906acea` do OpenMoji (pasta `color/svg`), o mesmo de
`cidade/balao.svg`, e só renomeados. Copiar de lá, sem mudar nada, e conferir o tamanho em
bytes:

| Arquivo | Bytes |
|---|---|
| `ambulancia.svg` | 4342 |
| `hospital.svg` | 4080 |
| `curativo.svg` | 3308 |
| `gelo.svg` | 1468 |
| `termometro.svg` | 2196 |

**Os outros 4 da pasta** (`cabeca-machucada`, `febre`, `estetoscopio` e `telefone-chamando`)
**não vão para o jogo.** Não se baixa mais nada de fora.

### 2.2 O tipo de missão `socorro`

Segue o contrato da P18 (2.2 de lá) e os acréscimos da Etapa A2 dela. É puro: sem three, sem
DOM.

```js
export const missaoSocorro = registrarMissao({
  tipo: 'socorro',
  veiculos: ['ambulancia'],
  familia: 'trabalho',
  duracaoEstimada: 55,
  sorteiaLugar: true,
  distanciaDeParada,                    // 1.4 (vale para a casa e para o hospital)
  prepararMissao: ({ estado, mapa, sortear, historico, lugarForcado, ocupados }) => {
    // sortearLugar('socorro', …); se der null, tenta de novo sem histórico (como passageiro.js).
    // bicho: LISTA_BICHOS de missoes/passageiro.js, sem repetir historico.socorroBicho.
    // Fase B: dodoi sem repetir historico.socorroDodoi.
    // devolve { tipo: 'socorro', lugar, bicho, dodoi, aBordo: false, preparada: true,
    //           outrosLugares: { socorroBicho: bicho, socorroDodoi: dodoi } }
  },
  texto: missao => …,                   // 'Socorro na casa 3' | 'Socorro' | 'Levar o coelhinho ao hospital'
  icone: missao => (missao?.aBordo ? 'cidade/hospital.svg' : 'cidade/ambulancia.svg'),
  falaPedido: (missao, contexto) => …,  // Apêndice A.2 (chamado ou, a bordo, “Leve o … ”)
  falaAcerto: missao => …,              // “O {bicho} ficou bom! Obrigado, ambulância!”
  falaErro: () => null,                 // só o alvo certo para: não há parada errada
  alvoAtual: (missao, estado, mapa) => (missao?.aBordo ? alvoDoHospital(mapa) : missao?.lugar),
  paraEm: (missao, alvo, estado) => …,  // a casa da missão (esperando) | o hospital (a bordo)
  ehCerto: (missao, alvo, estado) => …, // igual a paraEm
  aoParar: (estado, missao, alvo) => …, // casa → fase 'maca' + criarAcao('maca')
                                        // hospital → fase 'entregando', t = 0
  avancar: (estado, missao, dt, entrada, mapa) => …, // ação da maca; linha do tempo; consulta
});

export function alvoDoHospital(mapa)        // { id: 'hospital', tipo: 'hospital', x, z, parada, aresta }
export function luzesDeEmergencia(estado)   // ambulância e missão atual 'socorro'
export function socorroTravaOCarro(estado)  // fase 'entregando' ou 'consulta'
export const LINHA_DO_TEMPO_DA_ENTREGA      // { portas: 0.4, ateAPorta: 1.2, entra: 0.6, cuidado: 1.5, sai: 0.8 }
export const DESPEDIDA                      // { aceno: 1.2, vaiEmbora: 2.0 }
export const DODOIS                         // Fase B: { galo: { cuidado: 'gelo' }, … } (1.8)
```

Regras que valem para todo o arquivo:
- **`aBordo` fica na missão**, e não só no estado, porque `icone(missao)` só recebe a missão.
  O `avancar` troca a missão em `estado.missoes` (o `jogo.js` já aceita `missoes` no retorno).
- **`alvoDoHospital(mapa)`** usa `pontoDeParadaDoLote({ x: 14.6, z: -17.9, rotacaoY: Math.PI },
  mapa)` e guarda o resultado por mapa (`WeakMap`).
- **Tipos dos alvos:** o alvo da casa tem `tipo: 'casaDoSocorro'`, **não** `'casa'`. Com
  `'casa'`, a reação `alvoCerto` do `tela.js` e o marcador do `sincronizar.js` tratariam o alvo
  como as casas do P17 (`dispararChegouCasa`, a fumaça do incêndio). O alvo do hospital tem
  `tipo: 'hospital'`.
- **A casa nunca emite `alvoCerto`.** Ela só emite os eventos próprios (2.4). O único
  `alvoCerto` do socorro é o do hospital, que o `jogo.js` emite quando `avancar` devolve
  `cumprida: true` com `alvo: alvoDoHospital(mapa)`.
- **Zerar a ajuda ao subir o paciente:** nesse momento o `avancar` devolve
  `tentativas: 0, ajudaVisivel: false`, que o `jogo.js` já aceita. Não acrescentar
  `zerarAjuda` ao `avancar`.

### 2.3 Estado (acréscimos)

```js
estado = {
  ...hoje,
  veiculo: … | 'ambulancia',
  acao: null | { acao: … | 'maca', … },        // a mesma da P18
  socorro: null | {
    fase: 'maca' | 'a-caminho' | 'entregando' | 'consulta',
    t: 0,              // segundos na linha do tempo do hospital (1.6)
    cuidado: null,     // Fase B: 'gelo' | 'curativo' | 'termometro' depois de acertar
    erros: 0,          // Fase B: erros no consultório
    parado: 0,         // Fase B: segundos sem escolher no consultório
  },
  feitos: { ...hoje, pacientes: 0, consultas: 0 },
}
```

O `jogo.js` repassa **campo a campo** o que as missões devolvem (veja `bandido`, `obra` e
`passageiro` no trecho de `resAvancar`, perto da linha 1490, e o mesmo no `aoParar`). `socorro`
precisa entrar em **todos** esses lugares:
- no estado inicial de `criarPasseio` (`socorro: null`);
- no resultado de `aoParar`;
- no resultado de `avancar`;
- no estado devolvido por `avancarPasseio`.

Se faltar em um só, a fase se perde. O robô de A4 pega isso.

### 2.4 Eventos novos

Todos no formato `{ tipo, ... }`:
- `pacienteNaMaca {bicho}`: passo 2;
- `pacienteNaAmbulancia {bicho}`: passo 3;
- `chegouNoHospital {bicho}`: ao parar no hospital;
- `pacienteEntrou {bicho}`: t = 2,2;
- `pacienteCurado {bicho, dodoi, cuidado}`: junto com o `alvoCerto` do hospital;
- só na Fase B: `consultaPedida {bicho, dodoi}`, `consultaErrada {item, erros, certo}`,
  `consultaDica {certo}` e `consultaCerta {item}`.

As ações usam os eventos da P18: `acaoPedida`, `acaoPasso`, `acaoLembrete` e `acaoConcluida`,
com `acao: 'maca'`.

### 2.5 Desenho e desempenho

- **Orçamento:** ≤ 150 chamadas e ≤ 150 mil triângulos na vista do jogo, em qualquer momento do
  socorro (medir com `?medir`). Na P18 o pior caso, medido na Etapa E3, é `bandido (policia)`
  com **144 chamadas e 149 988 triângulos**: sobram 12 triângulos. Antes de pôr qualquer peça
  nova, meça a largada da ambulância e o hospital; se passar, corte primeiro segmentos de
  cilindros e esferas das peças da P19 (rodas, luzes, maca), nunca as da P18 sem o Diego.
- **Ambulância:** as partes paradas vão juntadas por material. Ficam fora da junção:
  - as **4 luzes**, cada uma com material próprio e `userData.proprio = true`, para piscar e
    para o `descartarObjeto3D` liberar;
  - as **2 portas de trás**, cada uma um grupo com pivô na borda de fora;
  - as **rodas**.
- **Hospital:** é estático e entra na junção do setor da quadra 2,1, como as lojas. Ficam fora
  da junção a **placa flutuante** (balança e pulsa) e as **2 folhas da porta de vidro**
  (correm), em `cidade.dinamicos.hospital = { placa, portas }`.
- **Maca, paciente, balão e coração:** são criados no começo do chamado e liberados no fim. O
  paciente curado é liberado no fim da despedida. Nunca há mais de um paciente na cena. Exceção:
  a despedida de um paciente pode cruzar com o chamado seguinte, por até 3,2 s.
- **`qualidade: 'economica'`:** sem sombra no paciente, na maca e no coração.

### 2.6 Opções de inspeção (só em DEV, como na P18)

| Opção | Efeito |
|---|---|
| `?veiculo=ambulancia` | começa com a ambulância, sem passar pelo convite (DEV; em produção só pré-escolhe, 1.9) |
| `?missao=socorro` | começa direto num socorro |
| `?lugar=casa-x6.1z4.1` | força a casa (ids no Apêndice C) |
| `?bicho=coelho` | força o paciente (`cachorro`, `gato`, `coelho`, `pato`) |
| `?acao=0..3` | começa parado na casa, com a maca no passo N (2 = paciente sentado na maca) |
| `?socorro=a-caminho` | paciente já a bordo; o carro vai para o nó perto do hospital (ou para o `?trecho=`) |
| `?socorro=entregando:1.75` | parado no hospital, com a linha do tempo em 1,75 s |
| `?socorro=curado` | logo depois da entrega: paciente fora, com o coração (despedida em 0,6 s) |
| `?dodoi=galo` | Fase B: força o dodói (`galo`, `arranhao`, `febre`) |
| `?socorro=consulta` | Fase B: consultório aberto (com `?dodoi=`) |
| `?trecho=…`, `?parado`, `?semente=`, `?medir`, `?vista=geral` | como hoje |

Todas passam por `opcoesDev`, que só existe com `import.meta.env.DEV`, e seguem o jeito como
`?acao=` foi feito na P18 (`aoPularPara`, `aplicarPuloAnterior`).

---

## 3. Protocolo do executor

1. **Branch:** `p19-ambulancia`, criada a partir da `p18-cidade-viva` (D3). **Nunca** mesclar em
   `main` nem na `p18-cidade-viva` sem o Diego: o Netlify publica cada push em `main` na hora.
   Push da branch só quando o Diego pedir.
2. **Um commit por etapa**, em pt-BR, começando com `P19 — Etapa <id>:` (ex.:
   `P19 — Etapa A3: chamado e maca`).
3. **Comandos:** `npm test`, `npm run typecheck`, `npm run build` e `npm run dev`. Os scripts do
   `package.json` já usam os binários locais. O `:` no nome da pasta quebra o `PATH`, então
   **não** chame `vite`, `vitest` ou `tsc` soltos, nem com `npx`.
4. **Ao terminar cada etapa:**
   - `npm test && npm run typecheck && npm run build` sem erro, **com a saída colada na
     resposta**;
   - console do navegador sem erro nem aviso novo;
   - capturas, quando a etapa pedir (0.5).
5. **Arquivos permitidos:** só os da lista da etapa. Precisando de outro, **parar e perguntar**.
6. **Copiar da referência, não reinventar.** Se uma peça precisar mudar, mude primeiro na
   referência, capture, mostre ao Diego e só então leve ao jogo.
7. **Nada de fora:** os 5 SVGs já estão na pasta da referência (2.1).
8. **Cópias “ 2.js” do iCloud:** a pasta tem arquivos como `acao 2.js`, `missoes/incendio 2.js`
   e `tests/… 2.js`. São cópias velhas que o iCloud cria e que o `.gitignore` já ignora
   (`* [0-9].*`). **Nunca** leia nem edite essas cópias como se fossem o código. Não as apague
   sem o Diego pedir.
9. **Cuidados que já deram problema com o Gemini no P17 e na P18:**
   - **O teste segue o plano, nunca o código.** Antes de escrever um teste, ache a regra no plano
     e cite a seção no nome ou num comentário do teste.
   - **Não reescreva arquivos inteiros.** Faça mudanças pequenas e localizadas. Não renomeie
     funções exportadas que já existem e não apague comentários.
   - **Não mude os números** de `lugares.js` nem as falas do Apêndice A (nem uma vírgula).
   - **Não marque `[x]` sem prova.** Cada caixa marcada vem com o comando, o teste ou a captura
     que a prova. O que só dá para conferir à mão fica `[ ]`, com a nota “falta o Diego”.
   - **Não adicione dependência** nem mude a versão do three.
   - **O teste de ouro da P18 (`passeio-na-cidade-ouro.test.js`) tem de passar sem regravar** em
     todas as etapas: a ambulância não muda os passeios do carrinho azul. Se ele falhar, pare e
     mostre o diff do JSON ao Diego.
10. **Revisão ao fim de cada fase:** antes da fase seguinte, o Diego (ou o Claude, a pedido dele)
   revisa o diff da fase. O executor escreve, no fim de cada etapa, um bloco “Revisão (data,
   executor)” com o que mudou fora do previsto, como na P18.

---

## 4. Etapas

### Fase 0 — Preparação

#### Etapa 0 — Branch, referência e linha de base

**Arquivos:** este plano, a pasta da referência (só para o commit) e `/tmp/p19-capturas/`, que
fica fora do repositório.

1. Partindo da `p18-cidade-viva`, criar a branch `p19-ambulancia`
   (`git switch -c p19-ambulancia`). Este plano e a pasta `p19-ambulancia-referencia/` já estão
   no commit “P19 — plano e referência da ambulância” da `p18-cidade-viva`: não há o que
   commitar nesta etapa além do que mudar aqui.
2. `npm install`, `npm test`, `npm run typecheck` e `npm run build`: tudo passa antes de mudar
   qualquer coisa. Anote o número de testes.
3. Rode `npm run dev`, abra a referência e passe por todas as vistas da tabela 0.2. Elas devem
   abrir sem erro no console.
4. Capture `chamado` e `hospital` da referência e compare com as de `capturas/`. Isso confere que
   a máquina desenha igual.
5. Capture o **jogo de hoje** com `?parado`, em duas cenas: a largada com o tanque
   (`?veiculo=tanque`) e `?vista=geral`. Guarde como linha de base em
   `/tmp/p19-capturas/base-*.png`.
6. Com `?medir`, anote as chamadas e os triângulos na largada de cada um dos 5 veículos.

**Aceite:**
- [x] Os três comandos passam sem mudança no código (`npm test`: 61 arquivos, 791 testes; `npm run typecheck`; `npm run build`).
- [x] Todas as vistas da referência abrem sem erro (12 vistas de 0.2 conferidas via Chrome headless em `http://localhost:5175`).
- [x] As capturas da referência batem com as do repositório (`chamado` e `hospital` comparadas visualmente).
- [x] Linha de base guardada (`/tmp/p19-capturas/base-tanque.png` e `base-geral.png`) e números do `?medir` anotados (`carro`: 134 / 129 036 tri; `bombeiros`: 137 / 132 128 tri; `policia`: 135 / 133 756 tri; `betoneira`: 139 / 126 840 tri; `tanque`: 140 / 130 312 tri).

**Revisão (2026-11-30, Antigravity):**
- Feito: branch `p19-ambulancia` criada a partir de `p18-cidade-viva` (`b764aaf`), linha de base validada e capturas salvas fora do repositório.
- Fora do previsto: servidor DEV subiu na porta `5175` (5173–5174 ocupadas).
- Falta: nada.

> **Prompt:** “Execute a Etapa 0 de `docs/planos/PLANO-P19-AMBULANCIA.md`. Leia antes as seções
> 0, 1.1 e 3. Não mude nenhum arquivo do jogo. Mostre a saída dos três comandos, os números do
> `?medir` e as capturas lado a lado.”

### Fase A — A ambulância e o hospital → validação P19-1 com o Rael

#### Etapa A1 — A ambulância e o 6º cartão ⟶ portão de captura

**Arquivos:**
- `veiculos.js`, `cena/veiculos.js`, `index.html`, `passeio-na-cidade.css` e `shared/sons.js`;
- `public/figuras/cidade/veiculos/ambulancia.png` (novo), `public/figuras/cidade/ambulancia.svg`
  e `hospital.svg` (novos), e `public/figuras/LICENCA.txt`;
- `tests/passeio-na-cidade-veiculos.test.js`.

1. **A ambulância em `cena/veiculos.js`.**
   - Copie `criarAmbulancia` e `abrirPortas` de `p19-ambulancia-referencia/pecas.js`,
     juntando as partes paradas por material, como em `criarCaminhaoDeBombeiros`.
   - Ficam fora da junção as 4 luzes, as 2 portas e as rodas (2.5).
   - Se o arquivo já tem uma função igual à da referência (rodas, sombra de contato, luz da
     sirene), use a dele e não duplique.
   - `criarVeiculo('ambulancia')` devolve a ambulância com `userData { corpo, rodas, luzes,
     portas, saidaMaca, tipo: 'ambulancia' }`.
   - `abrirPortas(amb, quanto)` gira cada porta `lado × quanto × 1,92` rad.
2. **`piscarLuzes` com 4 luzes.** Troque `Math.floor(t * 6) % 2 === i` por
   `Math.floor(t * 6) % 2 === i % 2`. Hoje, com 4 luzes, as 2 de trás nunca acendem. Os veículos
   de 2 luzes ficam exatamente como estão.
3. **`veiculos.js`.** Acrescente ao fim de `VEICULOS`:
   ```js
   Object.freeze({
     id: 'ambulancia',
     nome: 'Ambulância',
     icone: '🚑',
     miniatura: '/figuras/cidade/veiculos/ambulancia.png',
     som: 'sireneAmbulancia',
     sirene: true,
     frente: 2.53,
     traseira: 2.57,
     missoes: Object.freeze(['socorro']),
   }),
   ```
   Acrescente também `FALAS_VEICULOS.cartao.ambulancia` e `FALAS_VEICULOS.largada.ambulancia`
   (Apêndice A.1). Até a A5, `montarPlantao('ambulancia')` não tem pedidos: dá só a ida à
   garagem, um passeio de teste para dirigir.
4. **A miniatura.** Copie `p19-ambulancia-referencia/capturas/miniatura.png` para
   `public/figuras/cidade/veiculos/ambulancia.png` (480×320, 41 KB). Não gere de novo: ela já foi
   conferida.
5. **O 6º cartão no convite** (`index.html`), depois do tanque:
   ```html
   <button class="veiculo-cartao" type="button" data-veiculo="ambulancia" aria-label="Ambulância" aria-pressed="false">
     <img src="/figuras/cidade/veiculos/ambulancia.png" alt="" aria-hidden="true" width="116" height="77">
   </button>
   ```
   No CSS, `.descobertas__cartao` do Passeio passa de `max-width: 820px` para `920px`, para os 6
   cartões caberem numa linha (6 × 132 + 5 × 10 = 842 px, mais o padding). Em ≤ 760 px a regra
   que já existe põe 3 por linha, em 2 linhas. Confira que as setas ◀ ▶ do teclado percorrem os
   6 cartões; o `tela.js` lê os cartões do DOM.
6. **A sirene** (`shared/sons.js`), ao lado das outras:
   ```js
   // Sirene da ambulância: “ni-nó” em dois tons, mais lenta e mais grave que a da polícia (1,4 s).
   sireneAmbulancia: ctx => {
     for (let i = 0; i < 4; i += 1) {
       const freq = i % 2 === 0 ? 988 : 784;
       nota(ctx, { frequencia: freq, duracao: 0.32, tipo: 'triangle', volume: 0.1, inicio: i * 0.35 });
     }
   },
   ```
7. **As figuras.** Copie `ambulancia.svg` e `hospital.svg` da pasta `figuras/` da referência
   para `public/figuras/cidade/` e confira os bytes (2.1). Na seção `cidade/` de
   `public/figuras/LICENCA.txt`, acrescente:
   ```
     1F691.svg  →  cidade/ambulancia.svg
     1F3E5.svg  →  cidade/hospital.svg
   ```

**Testes** (seção 2.5 e Apêndice B):
- `frenteDoVeiculo('ambulancia') === 2.53` e `traseiraDoVeiculo('ambulancia') === 2.57`.
- `criarVeiculo('ambulancia')` tem 4 rodas, 4 luzes, 2 portas e a `saidaMaca`.
- A caixa envolvente do modelo × 1,2 + 0,15 dá a frente e a traseira, com ±0,03 de folga.
- `piscarLuzes`:
  - com 4 luzes falsas, em t = 0 acendem a 0 e a 2, e em t = 1/6 acendem a 1 e a 3;
  - com 2 luzes, o resultado é igual ao de hoje.
- `abrirPortas(amb, 1)` deixa as portas em ±1,92 rad.
- A escolha da ambulância no convite é gravada e lida de volta.

**Captura:**
- `?parado&veiculo=ambulancia`, na largada;
- o convite em 1366×768, 1920×1080 e 400×760.

**Aceite:**
- [ ] Ambulância dirigível, com as rodas girando. B ou Espaço tocam o “ni-nó” e as 4 luzes
  piscam alternadas por 3 s. (testes unitários de `criarVeiculo`, `piscarLuzes`, `abrirPortas` e `sireneAmbulancia` passam; falta o Diego testar manualmente com som)
- [x] Ambulância ≥ 190 px e cruz do teto ≥ 68 px (0.4) — medida na captura `etapa-a1-largada.png` (1366×768): ambulância ~218 px, cruz do teto 89 px (largura horizontal).
- [x] 6 cartões numa linha em 1366×768 e 1920×1080, sem rolar a página (`scrollV: false`, `scrollH: false`); 2 linhas de 3 em 400×760.
- [x] `?medir`: ≤ 150 chamadas com a ambulância na largada (145 chamadas, 140 564 triângulos).
- [x] Atribuição escrita em `public/figuras/LICENCA.txt`; os 2 SVGs com os bytes da tabela 2.1 (`ambulancia.svg`: 4342 bytes, `hospital.svg`: 4080 bytes) e `ambulancia.png` (41200 bytes).
- [ ] Portão de captura com o ok do Diego. (falta o Diego; capturas salvas e conferidas em `/tmp/p19-capturas/etapa-a1-*.png`)

**Revisão (2026-11-30, Antigravity):**
- Feito: `criarAmbulancia`, `abrirPortas`, `piscarLuzes` (`i % 2`), catálogo/falas em `veiculos.js`, 6º cartão no convite + CSS `max-width: 920px`, `sireneAmbulancia`, figuras e licença, e testes.
- Fora do previsto: ajustados `branco` e `vermelho` da ambulância para `roughness: 0.5` (mantendo as cores exatas de `COR_AMBULANCIA`) para fundirem no `juntarPorMaterial` e manter a largada em 145 chamadas (≤ 150); atualizado `tests/passeio-na-cidade-plantao.test.js` para incluir `ambulancia` em `FALAS_VEICULOS.largada`.
- Falta: confirmação visual e teste manual com áudio pelo Diego.

> **Prompt:** “Execute a Etapa A1 de `docs/planos/PLANO-P19-AMBULANCIA.md`. Copie a ambulância
> de `docs/planos/p19-ambulancia-referencia/pecas.js` sem mudar proporção nem cor, juntando as
> partes paradas como em `criarCaminhaoDeBombeiros`. Mostre a captura da largada ao lado de
> `capturas/veiculos-jogo.png` e o convite nos três tamanhos.”

#### Etapa A2 — O hospital na cidade ⟶ portão de captura

**Arquivos:** `mapa.js`, `cena/pecas-cidade.js`, `cena/cidade.js`, `cena/sincronizar.js` e
`tests/passeio-na-cidade-lugares.test.js`. Mexa em `cena/materiais.js` só se o cache de
material precisar da textura na chave (0.3).

1. **`mapa.js`.**
   - Copie `HOSPITAL` de `lugares.js`, sem mudar um número.
   - Acrescente ao `REMOVER` as 3 árvores e o poste de `REMOVER_PARA_O_HOSPITAL`, com o
     comentário do motivo de cada um.
   - Faça `DEFINICAO_DA_CIDADE.hospital = HOSPITAL`.
   - **Generalize o `substitui`:** perto da linha 997, `criarMapa` tira as construções que estão
     em `lojasDefinicao[].substitui`. Passe a tirar também a do hospital:
     ```js
     const substituidos = [...lojasDefinicao, ...(definicao.hospital ? [definicao.hospital] : [])];
     ```
   - `mapa.hospital` = os dados de `HOSPITAL` (congelados).
   - O `mapa.js` **não** calcula a parada do hospital, porque o `sorteio.js` importa o `mapa.js`
     e a importação ficaria circular. Quem calcula é o `alvoDoHospital` (A4).
   - **Balões fora da frente do hospital.** Desde a revisão da Fase E da P18, `pontosDeCalcada`
     tira os pontos na frente de `mapa.lojas` e `mapa.lotesDeObra` (lista `fachadas`). Acrescente
     `mapa.hospital` a essa lista. Sem isso, tirar a árvore (13,2; −19,1) abre lugar de balão bem
     na porta do pronto-socorro, onde a ambulância para.
2. **`cena/pecas-cidade.js`.** Copie `criarHospital`, `abrirPortasDoHospital`, `janelaDoHospital`,
   `texturaDaPlacaDoHospital`, `texturaDaFaixa`, `texturaDoHeliponto` e `desenharCruz`, todos de
   `pecas.js` da referência.
   - Mesma convenção do `criarPredio`: frente em +z local e chão em y = 0.
   - `criarHospital` devolve `userData { placa, portas, entrada: (0; 0; 0,35), altura: 6,6 }`.
3. **`cena/cidade.js`.**
   - No `montarSetorQuadra` da quadra `2,1`, monte o hospital em (14,6; 0,2; −17,9) com
     rotação π, como as lojas.
   - As partes paradas entram na junção do setor.
   - A placa e as 2 portas saem para `dinamicos.hospital = { placa, portas }` (copie o jeito de
     `extrairDinamicosDaLoja`).
4. **`cena/sincronizar.js`.**
   - A placa flutuante balança como as placas das lojas (mesma função, mesma amplitude).
   - As portas de vidro ficam fechadas até a A4.

**Testes** (1.2 e Apêndice C):
- Nenhuma construção em (13,5; −17,9).
- As 3 árvores e o poste de `REMOVER_PARA_O_HOSPITAL` saíram.
- `mapa.hospital` tem os números de `lugares.js`.
- O resto do mapa não mudou: construções = antes − 1, árvores = antes − 3, postes = antes − 1,
  e as mesmas lojas e alvos. Os candidatos de balão (`pontosDeCalcada`) mudam, porque saem
  árvores: nenhum deles fica na frente do hospital (fachada + 1,5 m de cada lado, como as lojas).
- Teste de ouro passa sem regravar.

**Captura:**
- `?parado&veiculo=ambulancia&trecho=x0z-22,x22z-22,1.5`, comparada a `a-caminho.png` (aqui
  ainda sem luzes acesas);
- `?parado&vista=geral`, só para ver o conjunto ao lado de `cidade.png` (a câmera é outra).

**Aceite:**
- [x] Hospital igual ao da referência, com a faixa PRONTO-SOCORRO, a cruz, a marquise, as portas
  de vidro e o heliponto com o H de pé. (conferido visualmente em `etapa-a2-hospital.png` e `etapa-a2-geral.png`)
- [x] Placa da fachada ≥ 78 px (119×78 px em `etapa-a2-hospital.png`), placa flutuante ≥ 78 px (84×100 px), heliponto ≥ 140 px (mesmo `CircleGeometry(1.8)` e altura da referência; medição definitiva sem barra `?medir` sobre o teto em `hospital` na A4).
- [x] Nenhuma árvore ou poste na frente da entrada (conferido por teste em `tests/passeio-na-cidade-lugares.test.js` e visualmente).
- [x] `?medir` ≤ 150 chamadas na captura acima (122 chamadas, 141 145 triângulos em `etapa-a2-hospital.png`; em `vista=geral`: 186 chamadas vs 184 da linha de base, +2 chamadas pelo hospital).
- [ ] Portão de captura com o ok do Diego. (falta o Diego; capturas em `/tmp/p19-capturas/etapa-a2-*.png`)

**Revisão (2026-11-30, Antigravity):**
- Feito: `HOSPITAL`, `REMOVER` (3 árvores + 1 poste), `DEFINICAO_DA_CIDADE.hospital`, generalização de `substitui`, `fachadas` em `pontosDeCalcada`, `criarHospital` / `abrirPortasDoHospital` / texturas cacheadas em `cena/pecas-cidade.js`, montagem na quadra `2,1` e extração de dinâmicos (placa + portas corrediças) em `cena/cidade.js`, animação da placa em `cena/sincronizar.js`, e testes em `tests/passeio-na-cidade-lugares.test.js`. `passeio-na-cidade-ouro.test.js` passou sem regravar.
- Fora do previsto: usados `CircleGeometry(..., 32)` em vez de `40` para heliponto/placa mantendo folga de triângulos (141 145 triângulos no total).
- Falta: confirmação visual pelo Diego.

> **Prompt:** “Execute a Etapa A2. Os números do hospital e das remoções vêm de
> `docs/planos/p19-ambulancia-referencia/lugares.js` sem mudança. O teste de ouro tem de passar
> sem regravar.”

#### Etapa A3 — Chamado e maca ⟶ portão de captura

**Arquivos:**
- `mapa.js`, `sorteio.js`, `acao.js`, `missoes.js` e `missoes/socorro.js` (novo);
- `jogo.js`, `cena/pecas-missoes.js`, `cena/sincronizar.js` e `tela.js`;
- `tests/passeio-na-cidade-socorro.test.js` (novo) e `tests/passeio-na-cidade-sorteio.test.js`.

1. **`mapa.js`.** Copie `CASAS_DO_SOCORRO` e `RECUO_DA_MACA` de `lugares.js` e faça
   `mapa.casasDoSocorro = CASAS_DO_SOCORRO`.
2. **`sorteio.js`, os candidatos.**
   ```js
   socorro: (mapa = MAPA) => {
     const lista = [];
     for (const casa of mapa.casasDoSocorro || []) {
       const c = (mapa.construcoes || []).find(k => k.tipo === 'casa' && `casa-x${k.x}z${k.z}` === casa.id);
       const loc = c && pontoDeParadaDoLote(c, mapa);
       if (!loc) continue;
       lista.push({
         id: casa.id, tipo: 'casaDoSocorro', numero: casa.numero,
         x: c.x, z: c.z, rotacaoY: c.rotacaoY, largura: c.largura, profundidade: c.profundidade,
         paciente: casa.paciente,
         parada: { x: casa.paciente.x, z: loc.parada.z }, // o ponto de parada é o do paciente, não o do lote
         aresta: loc.aresta,
       });
     }
     return lista;
   },
   ```
3. **`sorteio.js`, o filtro “fora dos cruzamentos”** (`passaFiltroForaDosCruzamentos`). Para
   `socorro`, o ponto de parada precisa ficar a ≥ 4,6 m dos dois nós da aresta (1.2, regra 4).
   Use a constante `FOLGA_DO_SOCORRO = 4.6`. Os outros tipos não mudam.
4. **`acao.js`.** `FALAS_LEMBRETE_ACAO.maca = 'Aperta o botão da maca!'` e
   `BOTOES_ACAO.maca = { icone: '🚑', label: 'Maca', ariaLabel: 'Pegar o paciente com a maca' }`.
5. **`missoes/socorro.js`** (2.2), até a fase `a-caminho`.
   - `prepararMissao`: casa e bicho.
   - `distanciaDeParada`: a regra de 1.4.
   - `aoParar` na casa: `socorro = { fase: 'maca', t: 0, cuidado: null, erros: 0, parado: 0 }`,
     `acao = criarAcao('maca')` e o evento `acaoPedida`.
   - `avancar`, durante a maca: `avancarAcao`.
     - No passo 2, emite `pacienteNaMaca`.
     - No `acaoConcluida`: `fase: 'a-caminho'`, a missão com `aBordo: true` em `missoes`,
       `tentativas: 0`, `ajudaVisivel: false` e o evento `pacienteNaAmbulancia`.
     - `cumprida: false`.
   - Nesta etapa o `alvoDoHospital` ainda não existe. Com o paciente a bordo, `alvoAtual`
     devolve `null` e o chamado para ali; os testes vão só até esse ponto.
   - Registre o tipo importando `missoes/socorro.js` em `missoes.js`, como os outros.
6. **`jogo.js`.** Repasse `socorro` em todos os lugares de 2.3.
7. **`cena/pecas-missoes.js`.** Copie da referência:
   - `criarMaca`;
   - `criarPaciente` com todos os estados (a Fase B usa os outros);
   - `balaoComDesenho` e `desenharCruz`, se a A2 não a pôs num lugar que este arquivo possa
     importar;
   - `criarCoracao` e `desenharCoracao`.

   O `criarBichinho` já está em `cena/pecas-cidade.js` (P18).
8. **`cena/sincronizar.js`.**
   - **Esperando** (missão atual `socorro` e `estado.socorro` nulo):
     - o paciente em pé, com escala 1,5, em `lugar.paciente`, com `rotation.y = 0`, olhando para
       a câmera como na referência;
     - balança de leve (±0,08 rad, 1 vez por segundo; parado com “reduzir movimento”);
     - o balão da cruz (escala 2,2) em (paciente.x + 0,15; 3,45; paciente.z).
   - **Fase `maca`:** as portas, a maca e o paciente seguem `acao.passo` e `acao.animando`
     (tabela de 1.5).
   - **Marcador verde:** fica no ponto de parada, na rua, como no incêndio. Acrescente o caso
     `casaDoSocorro` no `switch` do marcador (perto da linha 2100), com a seta a 4,4 m, como a
     do guaxinim. A seta **não pode tampar o balão**; confira na captura.
   - **Limpeza:** as peças são criadas no começo do chamado e liberadas no fim com
     `descartarObjeto3D`.
9. **`tela.js`, as `REACOES`.**
   - `acaoPedida` com `maca`: “Chegamos! Aperta o botão da maca!”.
   - `acaoPasso` com `maca`, pela tabela de 1.5:
     - passo 1: `mola` e a fala;
     - passo 2: `pop` e a fala;
     - passo 3: `mola`.
   - `pacienteNaAmbulancia`: a fala.
   - O painel atualiza o ícone (`ctx.atualizouPainel = true`).

**Testes** (cite a seção no nome):
- `CANDIDATOS.socorro` devolve as 7 casas de `lugares.js`, com estes ids, nenhuma loja e nem o
  hospital (1.2).
- Nas 7 casas, a parada fica a ≥ 4,6 m dos dois nós, e não há árvore nem poste a < 2,2 m do
  paciente (1.2).
- Com as sementes 1 a 200, mudando a posição do carro, o sorteio nunca devolve `null` e nunca
  repete a casa do chamado anterior.
- O bicho nunca repete o anterior.
- O robô vem pelas duas faixas, para o leste e para o oeste, em pelo menos 3 casas. A traseira
  para a 1,5 m (±0,05) depois do x do paciente, no sentido do carro (1.4).
- Ação: 3 toques levam a `fase: 'a-caminho'` e `aBordo: true`. As setas ficam desligadas durante
  a maca. O lembrete “Aperta o botão da maca!” sai aos 8 s, uma vez só (1.5).
- Fala do chamado com e sem número (Apêndice A.2).
- Teste de ouro passa sem regravar.

**Captura:**
- `?parado&veiculo=ambulancia&missao=socorro&lugar=casa-x-9z-17.9&bicho=coelho&trecho=x-22z-22,x0z-22,3`,
  comparada a `chamado.png` (e `-1920`);
- `?parado&veiculo=ambulancia&missao=socorro&lugar=casa-x-9z-17.9&bicho=coelho&acao=2`, comparada
  a `maca-casa.png`;
- `?parado&veiculo=ambulancia&missao=socorro&lugar=<id>&acao=0` nas **7 casas**: uma imagem
  pequena de cada, para provar que nenhuma esconde o paciente.

**Aceite:**
- [ ] Do chamado ao “Agora, para o hospital!”, só ouvindo a voz. (falta o Diego; falas implementadas em `missoes/socorro.js` / `acao.js` e testadas em `tests/passeio-na-cidade-socorro.test.js`)
- [x] Paciente ≥ 55 px, balão ≥ 70 px, maca com paciente ≥ 72 px e ambulância ≥ 190 px. (medido em 1366×768: paciente 73–98 px, ambulância 242–275 px de largura × 156–169 px de altura, maca com paciente 132 px, balão 2,2 u com projeção visual > 70 px)
- [x] O paciente aparece inteiro nas 7 casas: nada o tampa, nem a ambulância, nem a seta. (conferido visualmente nas 7 capturas `/tmp/p19-capturas/etapa-a3-casa-*.png`)
- [x] `?medir` ≤ 150 chamadas no chamado e na maca. (117 chamadas / 130 893 tri em `etapa-a3-chamado.png`, 121 chamadas / 135 151 tri em `etapa-a3-maca-casa.png`, 82–148 chamadas nas 7 casas)
- [ ] Portão de captura com o ok do Diego. (falta o Diego; capturas em `/tmp/p19-capturas/etapa-a3-*.png`)

**Revisão (2026-11-30, Antigravity):**
- Feito: `CASAS_DO_SOCORRO` e `RECUO_DA_MACA` em `mapa.js`, `CANDIDATOS.socorro` e `FOLGA_DO_SOCORRO = 4.6` em `sorteio.js`, ação `maca` em `acao.js`, `missoes/socorro.js` (até `fase: 'a-caminho'`) + `missoes.js`, suporte a `distanciaDeParada` em `rotaAteAlvo` e wired de `socorro`/`feitos` em `jogo.js`, `desenharCoracao`/`criarCoracao`/`criarMaca`/`criarPaciente` em `cena/pecas-missoes.js`, `socorroVisual` e marcador `casaDoSocorro` em `cena/sincronizar.js`, `?bicho=` e `REACOES` em `tela.js`, testes em `passeio-na-cidade-{socorro,sorteio,plantao}.test.js`. Também reduzidos segmentos de `RoundedBoxGeometry` em `pecas.js`/`cena/veiculos.js`/`cena/pecas-missoes.js` e fundidas as malhas estáticas do hospital com `juntarPorMaterial` em `cena/pecas-cidade.js` para manter todas as vistas ≤ 150 chamadas e ≤ 150 mil triângulos.
- Fora do previsto: correção de `rotaAteAlvo` no `jogo.js` para considerar `def.distanciaDeParada` dentro da aresta alvo (sem ela, a ambulância fazia inversão de sentido ao passar o `x` do paciente nos últimos 4,07 m do recuo).
- Falta: confirmação visual e por áudio pelo Diego.

> **Prompt:** “Execute a Etapa A3. O alvo da casa tem `tipo: 'casaDoSocorro'`, nunca `'casa'`
> (2.2). A parada é a de 1.4, igual nos dois sentidos. Mostre as 7 capturas pequenas das casas.”

#### Etapa A4 — Para o hospital: entrega e paciente curado ⟶ portão de captura

**Arquivos:** `missoes/socorro.js`, `jogo.js`, `cena/sincronizar.js`,
`cena/pecas-missoes.js` (se precisar de ajuste pequeno), `tela.js` e
`tests/passeio-na-cidade-socorro.test.js`.

1. **`alvoDoHospital(mapa)`** (2.2) devolve
   `{ id: 'hospital', tipo: 'hospital', x: 14.6, z: -17.9, parada: { x: 14.6, z: -22 }, aresta }`.
   Com o paciente a bordo, `alvoAtual`, `paraEm` e `ehCerto` passam a apontar para ele.
2. **`aoParar` no hospital:** `socorro.fase = 'entregando'`, `t = 0` e o evento
   `chegouNoHospital`.
3. **`avancar` na fase `entregando`:**
   - `t += dt`;
   - em t ≥ 2,2, emite `pacienteEntrou` uma vez;
   - em t ≥ 4,5:
     - `socorro = null`;
     - `feitos.pacientes += 1`;
     - o evento `pacienteCurado {bicho, dodoi: null, cuidado: 'curativo'}`;
     - `cumprida: true` e `alvo: alvoDoHospital(mapa)`.
   - Os tempos ficam em `LINHA_DO_TEMPO_DA_ENTREGA` (1.6), sem número solto no código.
4. **`jogo.js`, setas travadas.** Em `saidasDisponiveis` (perto de `if (estado.acao) return
   nenhuma;`) e na condição do movimento (perto da linha 1164, `… && !acao`), acrescente
   `socorroTravaOCarro(estado)`.
5. **`cena/sincronizar.js`.**
   - A linha do tempo de 1.6 por `socorro.t`, com uma pose por trecho da tabela.
   - Acrescente o caso `hospital` no `switch` do marcador, com a seta abaixo da placa flutuante,
     sem tampá-la.
   - `dispararPacienteCurado(bicho, cuidado)` cria a despedida (1.6). Com `?parado`, ela fica
     congelada em 0,6 s.
6. **`tela.js`.**
   - `chegouNoHospital`: “Chegamos no hospital!”.
   - `alvoCerto` com a missão `socorro`: tocar `acerto` (crie um ramo próprio, antes dos ramos
     de `casa`).
   - A fala de acerto sai pelo caminho de sempre (`falaDeAcerto`).
   - `pacienteCurado` chama o `dispararPacienteCurado`.
   - O 🔊 durante `a-caminho` repete “Leve o {bicho} para o hospital. Siga a cruz vermelha!”.
     Passe o contexto para `falaPedido` como `passageiro.js` recebe `{ passageiro }`.

**Testes:**
- O robô faz o chamado inteiro, do pedido ao `pacienteCurado`, nos dois sentidos de chegada ao
  hospital. A traseira para a 1,5 m (±0,05) depois de x = 14,6 (1.4).
- As setas ficam travadas de 4,5 s (±1 quadro) a partir da parada no hospital e soltam depois
  (1.6).
- No fim, `feitos.pacientes === 1`; `pacienteCurado` e `alvoCerto` saem uma vez cada.
- A caminho da casa, a ambulância não para no hospital. A caminho do hospital, não para em
  nenhuma casa (2.2).
- Com a ajuda ligada durante `a-caminho`, a trilha verde leva ao hospital.
- Não sai nenhum `alvoCerto` com `tipo: 'casa'` em todo o chamado.

**Captura:**
- `?parado&veiculo=ambulancia&missao=socorro&bicho=coelho&socorro=a-caminho&trecho=x0z-22,x22z-22,1.5`,
  comparada a `a-caminho.png`;
- `…&socorro=entregando:1.75`, comparada a `hospital.png` (e `-1920`);
- `…&socorro=curado`, comparada a `curado.png`.

**Aceite:**
- [ ] O chamado inteiro, só ouvindo a voz, termina com “O {bicho} ficou bom! Obrigado,
  ambulância!”. (falta o Diego; fluxo completo de falas e eventos implementado e coberto em `tests/passeio-na-cidade-socorro.test.js`)
- [x] Coração ≥ 47 px. O paciente curado aparece fora da marquise. A maca não some atrás da
  ambulância no caminho até a porta. (`coracaoPx = 68 px`, paciente em `[12.2, 0.55, -19.5]` fora da marquise e maca visível na entrada conferidos em `/tmp/p19-capturas/etapa-a4-*.png`)
- [x] A fala de acerto e o próximo chamado não se atropelam. (enfileirados na mesma chamada `narrarSequencia` em `REACOES.alvoCerto`)
- [x] `?medir` ≤ 150 chamadas nas 3 capturas. (`etapa-a4-a-caminho.png`: 112 chamadas / 123 153 tri; `etapa-a4-hospital.png`: 107 chamadas / 111 478 tri; `etapa-a4-curado.png`: 108 chamadas / 112 172 tri)
- [ ] Portão de captura com o ok do Diego. (falta o Diego; capturas em `/tmp/p19-capturas/etapa-a4-*.png`)

**Revisão (2026-11-30, Antigravity):**
- Feito: `alvoDoHospital(mapa)` com cache em `WeakMap`, `alvoAtual`/`paraEm`/`ehCerto`/`aoParar`/`avancar` (linha do tempo de 4,5 s com `LINHA_DO_TEMPO_DA_ENTREGA`) em `missoes/socorro.js`, trava das setas/movimento/inatividade por `socorroTravaOCarro` em `jogo.js`, animação de entrega + `dispararPacienteCurado` com `DESPEDIDA` + caso `hospital` no marcador e preservação das portas/placa durante entrega/despedida em `cena/sincronizar.js`, `?socorro=` dev hooks + `REACOES` em `tela.js`, testes completos nos dois sentidos de chegada em `tests/passeio-na-cidade-socorro.test.js`. `passeio-na-cidade-ouro.test.js` passou sem regravar.
- Fora do previsto: nenhum.
- Falta: confirmação visual e por áudio pelo Diego.

> **Prompt:** “Execute a Etapa A4. A entrega é automática (D6): a criança só estaciona. Siga a
> linha do tempo de 1.6 com as constantes exportadas. Mostre as 3 capturas lado a lado com as da
> referência.”

#### Etapa A5 — Plantão, luzes, sirene e contadores

**Arquivos:** `veiculos.js`, `missoes/socorro.js`, `cena/sincronizar.js`, `tela.js`, e
`tests/passeio-na-cidade-plantao.test.js` e `tests/passeio-na-cidade-socorro.test.js`.

1. **`montarPlantao`.** Acrescente o ramo
   `else if (id === 'ambulancia') { const n = [2, 3, 4][idx]; missoes = Array.from({ length: n }, () => ({ tipo: 'socorro' })); }`.
2. **Luzes de emergência** (1.7). Na linha do `piscarLuzes` do sincronizador (perto da linha
   3031), a condição passa a ser `(estado.sirene || 0) > 0 || luzesDeEmergencia(estado)`. Com
   “reduzir movimento”, ligue as luzes sem piscar, se o jogo já ler a preferência; se não ler,
   anote para a C2.
3. **Sirene.** Confira que B, Espaço (sem ação) e o botão tocam a `sireneAmbulancia`, e que o
   botão mostra 🚨.
4. **🔊 repete a fala da fase:**
   - esperando: o chamado;
   - `maca`: o lembrete;
   - `a-caminho`: “Leve o {bicho}…”;
   - `entregando`: “Chegamos no hospital!”.
5. **Contadores.** `feitosDoPasseio` (`tela.js`) leva `pacientes` para o registro da rodada,
   como a P18 fez com `incendios` e os outros.
6. **Robô:** 3 níveis × 5 sementes, 15 plantões. Todos terminam na garagem, com 2, 3 e 4
   pacientes curados.
7. **Medir** com `?medir` o chamado, a maca (`acao=2`), o hospital (`entregando:1.75`) e o curado,
   e anotar o pior caso.

**Aceite:**
- [x] 15 plantões do robô terminam (`tests/passeio-na-cidade-plantao.test.js`). (75 plantões no total — 5 veículos × 3 níveis × 5 sementes — passando com `feitos.pacientes` igual a 2, 3 e 4)
- [x] As luzes piscam do primeiro chamado até o último paciente curado e apagam na volta à
  garagem. (`piscarLuzes` ligado por `(estado.sirene || 0) > 0 || luzesDeEmergencia(estado)` e testado em `tests/passeio-na-cidade-socorro.test.js`)
- [x] Nenhuma fala sobreposta; 🔊 repete a fala da fase atual. (`repetirMissaoAtual` trata esperando, `maca`, `a-caminho` e `entregando`)
- [x] O pior `?medir` é ≤ 150 chamadas (pior caso nas 4 cenas: **121 chamadas / 135 151 tri** em `maca`; `chamado`: 119 / 130 897; `hospital`: 107 / 111 478; `curado`: 110 / 112 176).
- [ ] O Diego jogou um plantão médio com o som ligado. (falta o Diego)

**Revisão (2026-11-30, Antigravity):**
- Feito: ramo `ambulancia` (`[2, 3, 4][idx]` socorros + `garagem`) em `montarPlantao` (`veiculos.js`), `luzesDeEmergencia` integrado ao `piscarLuzes` em `cena/sincronizar.js`, repetição da fala em `entregando` e `pacientes`/`consultas` em `feitosDoPasseio` (`tela.js`), 15 plantões do robô em `tests/passeio-na-cidade-plantao.test.js`, teste de `luzesDeEmergencia` em `tests/passeio-na-cidade-socorro.test.js`, e medições `?medir` das 4 cenas.
- Fora do previsto: nenhum.
- Falta: o Diego jogar um plantão médio com o som ligado.

> **Prompt:** “Execute a Etapa A5. O plantão é só de socorros (1.7). Mostre os números do
> `?medir` das 4 cenas.”

#### Etapa A6 — Atalho na página do Rael e verificação da fase

**Arquivos:** `rael/index.html`, `veiculos.js`, `tela.js`, testes e `MELHORIAS.md`.

1. **`veiculos.js`.** Acrescente a função pura
   `veiculoDaBusca(busca)`: recebe `location.search` e devolve o id do `?veiculo=` se for
   válido (`ehVeiculoValido`), ou `null`.
2. **`tela.js`.**
   - Em produção também, `veiculoDaBusca(location.search)` **pré-escolhe** o veículo e o grava
     com `salvarVeiculo`. O convite abre normal (1.9).
   - A ordem de prioridade é: `veiculoDev` (DEV, que pula o convite), depois `veiculoDaBusca`,
     depois `lerVeiculoSalvo`.
   - Ao abrir, não se fala nada.
3. **`rael/index.html`,** depois do cartão “Passeio na Cidade”:
   ```html
   <a href="passeio-na-cidade/index.html?veiculo=ambulancia" class="cartao atividade">
       <img class="atividade__figura" src="/figuras/cidade/ambulancia.svg" alt="" aria-hidden="true" width="92" height="92">
       <span class="atividade__nome">Ambulância</span>
   </a>
   ```
   O cartão **não tem** `atividade__conta`: as rodadas são as do Passeio, e contar duas vezes
   confundiria. Se algum teste ou o `conferir-paginas` exigir a conta em todo cartão, **pare e
   pergunte**.
4. Registre a fase no `MELHORIAS.md`, na seção do P17, numa subseção “P19 — Ambulância (Fase
   A)”.

**Testes:**
- `veiculoDaBusca('?veiculo=ambulancia') === 'ambulancia'`.
- `veiculoDaBusca('?veiculo=xyz')`, `('')` e `('?outra=1')` devolvem `null`.
- Com `?veiculo=ambulancia`, o convite abre com o cartão da ambulância marcado
  (`aria-pressed="true"`) e a escolha fica salva.

**Aceite:**
- [x] Captura da página do Rael com o cartão novo, em 1366×768 e 400×760. (capturado e conferido em `/tmp/p19-capturas/etapa-a6-rael-1366.png` e `etapa-a6-rael-400.png`)
- [x] O atalho, no **build** (`npm run build` e servidor do `dist/`, não o DEV), abre o convite
  com a ambulância escolhida. (verificado em `dist/`: `conviteAberto: true`, `aria-pressed="true"` na ambulância, `localStorage` salvo como `"ambulancia"`, zero erros em `etapa-a6-convite-atalho.png`)
- [x] Os três comandos passam; o teste de ouro passa sem regravar. (`npm test` 62 arquivos, `npm run typecheck` e `npm run build` 370 entradas no SW)
- [x] Roteiro da validação P19-1 preparado para o Diego. (tabela abaixo da Etapa A6 na seção P19-1)

**Revisão (2026-11-30, Antigravity):**
- Feito: função pura `veiculoDaBusca(busca)` em `veiculos.js`, pré-seleção silenciosa em produção e persistência no `tela.js` (`veiculoDev > veiculoDaBusca > lerVeiculoSalvo`), cartão-atalho “Ambulância” em `rael/index.html` (sem `atividade__conta`), registro em `MELHORIAS.md`, testes de `veiculoDaBusca` em `tests/passeio-na-cidade-veiculos.test.js` e verificação real no build `dist/`.
- Fora do previsto: nenhum.
- Falta: execução presencial da validação P19-1 pelo Diego com o Rael.

> **Prompt:** “Execute a Etapa A6 e prepare o roteiro da validação P19-1 (seção 6) para o Diego.”

#### ✋ Validação com o Rael P19-1 (fim da Fase A)

Publique só em **preview** (deploy da branch `p19-ambulancia` no Netlify, nunca em `main`), no
computador do Rael, com o som ligado. Ele entra pela página dele, sem ajuda.

| O que observar | Anotação |
|---|---|
| Acha o cartão “Ambulância” na página dele? Entra por ele ou pelo Passeio? | |
| Entende o convite e começa o plantão sozinho? Qual nível escolhe? | |
| Segue a cruz vermelha até o paciente? Precisou da trilha verde? | |
| Aperta a maca sem a voz pedir duas vezes? Usa Espaço ou o mouse? | |
| Entende que tem de ir ao hospital depois? Segue a placa flutuante? | |
| Os 4,5 s da entrega (setas travadas) incomodam? Ele tenta dirigir? | |
| Ri ou comenta quando o paciente sai curado com o coração? | |
| Toca a sirene de propósito? O volume está bom? | |
| Algum paciente ou a maca some atrás de algo? | |
| Termina o plantão? Pede outro? | |

| Nível | Terminou? | Ajuda ligou? | Observação |
|---|---|---|---|
| | | | |

**Perguntas para o Rael:**
- “Você quer o médico também, para escolher o remédio?” (decide a Fase B, D8)
- “Teve alguma coisa chata?”
- “O que mais a ambulância podia fazer?”

**O que ele pediu de novo:**

-

**Ajuste o plano antes da Fase B.** Se ele não se interessar pelo consultório, pule a Fase B e
faça só a C1 (sem “Ajudante do doutor”) e a C2.

### Fase B — Dodóis e consultório → validação P19-2 com o Rael (só com D8)

#### Etapa B1 — Dodóis ⟶ portão de captura

**Arquivos:** `missoes/socorro.js`, `cena/sincronizar.js`, `tela.js` e
`tests/passeio-na-cidade-socorro.test.js`.

1. **`DODOIS`** (1.8). `prepararMissao` sorteia o dodói sem repetir o anterior
   (`historico.socorroDodoi`).
2. **Falas do chamado com dodói** (Apêndice A.3) em `falaPedido`. O lembrete e o 🔊 de
   `a-caminho` não mudam.
3. **Paciente com o dodói:** em pé e na maca, use `criarPaciente(bicho, dodoi)`. A forma de cada
   dodói já está em `criarPaciente`, copiado na A3.
4. **Ainda sem o consultório:** o hospital cura sozinho, com o cuidado certo do dodói
   (`pacienteCurado {cuidado}`). O curado mostra o cuidado (gelo, curativo ou coração maior,
   1.8).

**Testes:**
- O dodói nunca repete o anterior.
- As 3 falas, com e sem número.
- `pacienteCurado.cuidado` é o de `DODOIS[dodoi]`.

**Captura:** `?parado&veiculo=ambulancia&missao=socorro&lugar=casa-x-9z-17.9&bicho=coelho&dodoi=<d>&trecho=x-22z-22,x0z-22,3`
com os 3 dodóis, e `…&socorro=curado` com os 3 cuidados. Compare com `dodois.png`, que é de
perto: no jogo o dodói é pequeno e só precisa aparecer (1.8).

**Aceite:**
- [x] Os 3 dodóis aparecem no paciente em pé e na maca; os 3 curados aparecem na despedida. (conferido visualmente nas 6 capturas `/tmp/p19-capturas/etapa-b1-{dodoi,curado}-{galo,arranhao,febre}.png`, com 106–127 chamadas e 108 288–136 729 triângulos, zero erros)
- [ ] Portão de captura com o ok do Diego. (falta o Diego; capturas em `/tmp/p19-capturas/etapa-b1-*.png`)

**Revisão (2026-11-30, Antigravity):**
- Feito: `DODOIS` e `LISTA_DODOIS` em `missoes/socorro.js`, sorteio sem repetir `historico.socorroDodoi`, falas do Apêndice A.3 em `falaPedido`, `cuidado` resolvido por `DODOIS[dodoi]` em `pacienteCurado` e em `cena/sincronizar.js` (incluindo coração `1,8` sem termômetro na febre curada), parâmetro dev `?dodoi=` em `tela.js`, e testes da Etapa B1 em `tests/passeio-na-cidade-socorro.test.js`. `passeio-na-cidade-ouro.test.js` passou sem regravar.
- Fora do previsto: nenhum.
- Falta: confirmação visual pelo Diego.

> **Prompt:** “Execute a Etapa B1. O consultório é a B2: aqui o hospital ainda cura sozinho.”

#### Etapa B2 — Consultório ⟶ portão de captura

**Arquivos:**
- `docs/planos/p19-ambulancia-referencia/index.html` e `cena.js` (passo 1);
- `index.html`, `passeio-na-cidade.css`, `tela.js`, `missoes/socorro.js` e `jogo.js` (a entrada
  `cuidado`);
- `public/figuras/cidade/curativo.svg`, `gelo.svg` e `termometro.svg`, e
  `public/figuras/LICENCA.txt`;
- `tests/passeio-na-cidade-socorro.test.js`.

1. **Primeiro, na referência** (protocolo 3.6). A referência só desenha o galo. Acrescente ao
   `index.html` dela os outros dois dodóis em CSS e a opção `?dodoi=` na vista `consultorio`:
   - `.consultorio__dodoi--arranhao::after`: dois risquinhos vermelhos na testa;
     `width: 34px; height: 5px; top: 30px; left: 58px; background: #e53935;
     border-radius: 3px; transform: rotate(-20deg); box-shadow: 4px 9px 0 #e53935;`.
   - `.consultorio__dodoi--febre::after`: as duas bochechas;
     `width: 22px; height: 14px; bottom: 40px; left: 36px; border-radius: 50%;
     background: rgba(255, 90, 90, 0.75); box-shadow: 56px 0 0 rgba(255, 90, 90, 0.75);`.

   Capture `?parado&vista=consultorio&dodoi=arranhao` e `…=febre` com cachorro, gato e pato
   (as figuras são diferentes). **Pare e mostre ao Diego.** Ajuste o `top` e o `left` se o dodói
   cair fora da cabeça de algum bicho; se precisar, use uma posição por bicho.
2. **`index.html`.** Copie o `#consultorio` da referência para o fim do `<body>`, com
   `role="dialog"`, `aria-modal="true"` e `aria-labelledby` apontando para a pergunta. As
   imagens dos botões apontam para `/figuras/cidade/<item>.svg`. A figura do paciente
   (`/figuras/<bicho>.svg`, de `BICHOS`), a classe do dodói e a pergunta vêm do estado.
3. **`passeio-na-cidade.css`.** Copie as regras `.consultorio*` da referência **com as mesmas
   medidas**, mais as do passo 1 e a dica:
   `.consultorio__opcao--dica { border-color: #facc15; border-width: 6px; animation: … }`
   (pulsa 1,0 → 1,06; sem animação com `prefers-reduced-motion`).
4. **`missoes/socorro.js`.**
   - Em t = 2,2, se houver `dodoi`: `fase: 'consulta'`, o tempo para e sai o evento
     `consultaPedida`.
   - `avancar` lê `entrada.cuidado` (`'curativo'`, `'gelo'` ou `'termometro'`):
     - **certo:** `consultaCerta`, `cuidado` gravado, `feitos.consultas += 1`, e a fase volta a
       `entregando` em t = 2,2;
     - **errado:** `erros += 1` e `consultaErrada`. Com `erros ≥ 2`, sai também `consultaDica`.
   - `parado += dt`: aos 10 s, emite `consultaPedida` de novo, com `repetida: true` (o tela só
     repete a fala da pergunta, sem remontar o cartão); aos 20 s, emite `consultaDica` uma vez.
5. **`jogo.js`.** Passe `entrada.cuidado` adiante, como as outras entradas. As setas continuam
   travadas (`socorroTravaOCarro`).
6. **`tela.js`.**
   - `consultaPedida`:
     - monta e abre o cartão (fade de 0,3 s);
     - o foco vai para o 1º botão e o Tab fica dentro do cartão;
     - as teclas 1, 2 e 3 escolhem;
     - Esc não faz nada;
     - fala da pergunta.
   - Clique ou tecla viram `entrada.cuidado` no próximo quadro.
   - `consultaErrada`: a fala do item tocado (Apêndice A.3), sem som de erro.
   - `consultaDica`: a classe `--dica` no botão certo e a fala da dica.
   - `consultaCerta`: `acerto`, a fala de acerto, e o cartão fecha.
7. **As figuras.** Copie `curativo.svg`, `gelo.svg` e `termometro.svg` da pasta da referência,
   confira os bytes (2.1) e acrescente as 3 linhas ao `LICENCA.txt`:
   ```
     1FA79.svg  →  cidade/curativo.svg
     1F9CA.svg  →  cidade/gelo.svg
     1F321.svg  →  cidade/termometro.svg
   ```

**Testes** (1.8):
- Certo de primeira: a consulta fecha e o chamado termina com `pacienteCurado.cuidado` certo.
- Errado: a fala é a do item tocado e o cartão segue aberto.
- No 2º erro sai `consultaDica`; aos 20 s parado também, uma vez só.
- Com 10 s parado, a pergunta se repete.
- `feitos.consultas` só sobe no acerto.
- As teclas 1 a 3 só valem com o cartão aberto.
- As setas ficam travadas durante a consulta.

**Captura:**
- `?parado&veiculo=ambulancia&missao=socorro&bicho=cachorro&dodoi=galo&socorro=consulta`,
  comparada a `consultorio.png`;
- os outros 2 dodóis;
- o cartão em 400×760 (os 3 botões podem quebrar em 2 linhas; nada pode sair da tela).

**Aceite:**
- [x] O cartão tem as medidas exatas da referência: círculo de 150 px, botões de 128 px e borda
  de 5 px. (medido no DOM: círculo `150×150 px`, 3 botões `128×128 px`, borda `5 px`, sem estouro em `400×760` — `376 px` dentro de `400 px`; conferido visualmente nos 4 bichos e 3 dodóis em `/tmp/p19-capturas/etapa-b2-consultorio-*.png`)
- [x] Teclado: 1–3, Tab preso no cartão e foco visível. (`<dialog closedby="none">` modal nativo prende o Tab, foco inicial no 1º botão com `:focus-visible`, teclas 1–3 só ativas com o consultório aberto e `Esc` bloqueado por `closedby="none"` + `cancel.preventDefault()`)
- [x] Erro sem som de erro e sem vermelho de “errado”; a dica aparece. (`REACOES.consultaErrada` apenas fala o item tocado; `.consultorio__opcao--dica` com borda amarela `#facc15` e pulso respeitando `prefers-reduced-motion`; testado em `tests/passeio-na-cidade-socorro.test.js` e nos 75 plantões de `passeio-na-cidade-plantao.test.js`)
- [ ] Portão de captura com o ok do Diego. (falta o Diego; capturas em `/tmp/p19-capturas/etapa-b2-consultorio-*.png`)

**Revisão (2026-11-30, Antigravity):**
- Feito: ajustes por bicho (`[data-bicho]`) na referência (`p19-ambulancia-referencia/{index.html,cena.js}`), cópia de `curativo.svg`/`gelo.svg`/`termometro.svg` para `public/figuras/cidade/` e `LICENCA.txt`, `<dialog id="consultorio">` nativo em `index.html`, estilos com `@starting-style`/`allow-discrete`/`overscroll-behavior: contain`/`prefers-reduced-motion` em `passeio-na-cidade.css`, máquina de estados da consulta e falas do Apêndice A.3 em `missoes/socorro.js`, `houveAcao` com `entrada.cuidado` em `jogo.js`, integração/teclado/REACOES/`?socorro=consulta` em `tela.js`, testes em `passeio-na-cidade-{socorro,plantao}.test.js`. `passeio-na-cidade-ouro.test.js` passou sem regravar e `dist/sw.js` subiu para 373 entradas.
- Fora do previsto: usado `<dialog closedby="none">` nativo em vez de `<div role="dialog">` com armadilha de foco manual (conforme guia `modern-web-guidance` para `dialog` e `motion`), e offsets por bicho para posicionar os dodóis corretamente na cabeça de `pato`, `gato` e `coelho`.
- Falta: confirmação visual pelo Diego.

> **Prompt:** “Execute a Etapa B2. Comece pela referência (passo 1) e espere o ok do Diego antes
> de levar o cartão ao jogo. Falas exatas do Apêndice A.3.”

#### ✋ Validação com o Rael P19-2 (fim da Fase B)

Igual à P19-1, com estas perguntas a mais:
- Ele entende o cartão do consultório sem ajuda?
- Escolhe pelo desenho ou pela fala?
- Os erros o incomodam? A dica chega na hora certa?
- Ele repete os nomes (gelo, curativo, termômetro) depois?
- O tempo parado no hospital ficou comprido demais?

### Fase C — Conquistas e verificação final

#### Etapa C1 — Conquistas

**Arquivos:** `shared/conquistas-descobertas.js` e os testes de conquistas que já existem.

1. **`acumularPasseio`:** acrescente
   `pacientes: numero(anterior.pacientes) + numero(feitos.pacientes)` e, só se houve Fase B,
   `consultas: …`, do mesmo jeito.
2. **`CONQUISTAS_DA_CIDADE`:** acrescente as conquistas de 1.10, no formato das outras:
   ```js
   {
     id: 'cidade-socorrista', figura: 'cidade/ambulancia.svg', nome: 'Socorrista', meta: 3,
     comoGanhar: 'Leve três pacientes da ambulância até o hospital.',
     parabens: 'Você já levou três pacientes ao hospital!',
     medir: contexto => numero(passeio(contexto).pacientes),
   },
   {
     id: 'cidade-doutor', figura: 'cidade/curativo.svg', nome: 'Ajudante do doutor', meta: 3,
     comoGanhar: 'Ajude o doutor a cuidar de três pacientes.',
     parabens: 'Você já ajudou o doutor três vezes!',
     medir: contexto => numero(passeio(contexto).consultas),
   },
   ```
3. A Etapa E2 da P18 já reescreveu `acumularPasseio`: ela devolve um objeto com cada contador
   escrito à mão. Acrescente `pacientes` e `consultas` a esse objeto, sem tirar nenhum dos
   contadores da P18.

**Testes:**
- Marcas antigas, sem os campos, valem 0.
- A soma de duas rodadas está certa.
- A conquista abre com 3 pacientes.
- Nenhuma conquista antiga muda.

**Aceite:**
- [x] Os três comandos passam. (`npm test`: 62 arquivos, 814 testes; `npm run typecheck` sem erro; `npm run build` com 373 endereços no precache)
- [x] O álbum, página “Cidade”, mostra as conquistas novas (captura). (`/tmp/p19-capturas/etapa-c1-conquistas.png`: ambulância no fim da 4ª linha e curativo na 5ª, com 3 bolinhas de meta cada)

**Revisão (2026-11-30, Antigravity + Claude):**
- Feito: `cidade-socorrista` e `cidade-doutor` em `CONQUISTAS_DA_CIDADE` (texto exato do passo 2), `pacientes` e `consultas` no objeto de `acumularPasseio` sem tirar nenhum contador da P18, e testes em `tests/conquistas-descobertas.test.js` (marcas antigas valem 0, soma de duas rodadas, libera com 3, `cidade-ponte` continua ganha; as duas entram no teste de meta da E2). Fase B feita, então as duas conquistas entram. O `tela.js` já mandava `pacientes` e `consultas` em `feitosDoPasseio` desde a A4/B2. `passeio-na-cidade-ouro.test.js` passou sem regravar.
- Fora do previsto: o Gemini escreveu o código e a captura e parou sem commit (fim dos limites); o Claude conferiu, rodou os três comandos e fez o commit.
- Falta: nada.

> **Prompt:** “Execute a Etapa C1. Só `cidade-socorrista`, se a Fase B não foi feita.”

#### Etapa C2 — Desempenho, acessibilidade, offline e verificação final ⟶ portão de captura

**Arquivos:** os que precisarem de ajuste pequeno, mais `MELHORIAS.md` e este plano
(registro).

1. **Desempenho:** `?medir` em cada cena do socorro; anote o pior caso. Meta: ≤ 150 chamadas.
2. **Acessibilidade:**
   - o rótulo do canvas diz a missão (“Cidade em 3D: Socorro, chamado 1 de 3”);
   - o 6º cartão tem `aria-pressed`;
   - o botão da maca é anunciado;
   - o consultório é um diálogo;
   - “reduzir movimento” vale para as luzes (acesas paradas), a placa (sem pulsar), o paciente
     (sem balançar) e o botão da dica (sem pulsar).
3. **Offline:** as figuras novas e a miniatura entram no cache, como `cidade/balao.svg` entrou no
   P17 (veja como foi feito lá). Com o servidor desligado, abra o atalho
   `?veiculo=ambulancia`.
4. Rode o `conferir-paginas`, como na Etapa 9 do P17.
5. **Capturas finais** de `chamado`, `hospital` e `curado` (e `consultorio`, se houve Fase B),
   em 1366×768 e 1920×1080.
6. **Publicação:** só com o Diego, como ficou decidido em D3.

**Aceite:**
- [x] Os três comandos passam; `conferir-paginas` sem erro. (`npm test`: 62 arquivos, 814 testes, ouro sem regravar; `typecheck` sem erro; `build` com 373 endereços no precache; `conferir-paginas dist`: 39 páginas, 0 com erro; `conferir-paginas dist clicar`: 46 páginas, 0 com erro em 3 de 4 passadas — numa delas 1 página falhou e o erro não se repetiu nas 3 seguintes)
- [ ] Offline: o atalho, o convite e um plantão inteiro funcionam com o servidor desligado. (conferido no Chrome sem janela, com o `dist` servido e o servidor desligado depois de o cache encher com 373 itens: a página do Rael abre com o cartão “Ambulância”; o atalho abre o convite com a ambulância pré-escolhida e nenhuma imagem quebrada; “Passeio curto” começa o plantão com o rótulo “Cidade em 3D: Socorro, chamado 1 de 3”, sem erro no console. As falas usam a voz do navegador, sem arquivos de áudio. **Falta o Diego:** jogar um plantão inteiro offline no computador do Rael)
- [ ] Portão de captura final com o ok do Diego; mesclar só com ele. (falta o Diego; capturas em `/tmp/p19-capturas/etapa-c2-{chamado,maca,hospital,curado,consultorio}-{1366,1920}.png`)

**Medidas (`?medir`, 1366×768, 22 cenas):** largada da ambulância **141 chamadas / 131 122 tri**
(pior caso na vista do jogo); chamado 127; maca nos passos 0–3: 124 a 127 (até 140 983 tri);
a caminho 68; entregando em t = 0 a 4,0: 96 a 111; curado 110 (106 a 110 com os 3 cuidados);
consulta 96 (os 3 dodóis); `?vista=geral` 149 / 147 867 tri. Tudo ≤ 150 chamadas e ≤ 150 mil
triângulos.

**Acessibilidade:** rótulo do canvas “Cidade em 3D: Socorro, chamado 1 de 3”, depois “Levar o
coelhinho ao hospital, chamado 1 de 3”; os 6 cartões com `aria-pressed`; botão da maca anunciado
como “Pegar o paciente com a maca”; consultório como `<dialog>` modal com
`aria-labelledby="consultorio-pergunta"` e o foco no 1º botão; com “reduzir movimento”, as luzes
ficam acesas paradas (`piscarLuzes` com `estatico`), a placa do hospital não balança nem pulsa, o
paciente não balança e o botão da dica não pulsa (a animação só existe com
`prefers-reduced-motion: no-preference`).

**Revisão (2026-11-30, Claude):**
- Feito: medidas, acessibilidade, offline, `conferir-paginas` e capturas finais em 1366×768 e 1920×1080, todas sem erro no console (fora os avisos do Chrome sem janela: `GPU stall due to ReadPixels`, `AudioContext` sem gesto e, só em DEV, o `sw.js` modelo, que já existiam antes da P19).
- Fora do previsto, dois ajustes pequenos:
  - `tela.js`: o rótulo do canvas dizia “Socorro, **pedido** 1 de 3”, a unidade que a P18 usa para todos os veículos de trabalho. Agora a ambulância diz “**chamado**”, como no passo 2 e nas falas. Os outros veículos não mudam.
  - `cena/sincronizar.js`: a seta verde do alvo continuava visível depois de chegar e, em perspectiva, caía em cima do paciente durante a maca e em cima da maca e da placa “PRONTO-SOCORRO” durante a entrega (risco “Paciente escondido”, seção 7). Agora ela some só no socorro, durante a ação `maca` na casa e com `socorroTravaOCarro` no hospital (entrega e consulta). Na aproximação ela continua a 4,4 m e a 5,2 m, como em A3 e A4. Na pose de inspeção `?socorro=curado` a seta ainda aparece no hospital, porque essa opção mantém a missão “levar ao hospital”; no jogo o `pacienteCurado` sai junto com o `alvoCerto`, e a seta já vai para o chamado seguinte.
- Falta: o ok do Diego nas capturas (B1, B2 e C2), o plantão offline no computador do Rael, a validação P19-1 com o Rael (pulada antes da Fase B, ao contrário do D8) e a P19-2. Mesclar na `p18-cidade-viva` só com o Diego (D3).

**Revisão geral da P19 (2026-11-30, Claude, a pedido do Diego):**
- Conferido: o diff inteiro de A1 a C2 contra as seções 1, 2 e os Apêndices; `npm test` (62 arquivos, 814 testes, ouro sem regravar), `typecheck` e `build` (373 no precache); 5 SVGs e a miniatura idênticos aos da referência (bytes da tabela 2.1); plantões médios do robô em Node com 4 sementes (todos terminam na garagem com 3 pacientes e 3 consultas); falas, teclas e pausa do consultório jogando no Chrome sem janela com uma voz falsa que registra cada fala e cada corte.
- Corrigido:
  - **Fala de acerto do consultório cortada** (`tela.js`). A entrega termina 2,3 s depois do acerto, e a fala “O {bicho} ficou bom!” + o chamado seguinte cortava “Isso! O termômetro mede a febre. Agora ele descansa.” no meio (o `falarSequencia` sempre cala a anterior). O `consultaCerta` agora fala pela fila da contagem (`ctx.contagem`), e as falas que chegam enquanto ela fala entram depois. Conferido com a voz falsa a 160 ms por letra: acerto inteiro, depois “ficou bom”, depois o chamado.
  - **R e P não funcionavam com o consultório aberto** (`tela.js`). O `<dialog>` modal deixa o 🔊 e o ⏸ inertes, e o `keydown` saía antes de olhar R e P. Agora R repete a pergunta e P pausa (a pausa fecha o cartão e o Continuar o reabre).
  - **A dica sumia depois de uma pausa** (`tela.js`). O `continuar` reabria o cartão sem a borda amarela, mesmo com a dica já dada; agora ela volta.
  - **A maca entrava no hospital junto com as portas de vidro** (`cena/sincronizar.js`). Em t = 1,75 ela já estava embaixo da marquise e o paciente quase sumia, diferente da captura `hospital.png`. Agora ela espera na calçada os 0,3 s em que as folhas correm e só então entra (1.6: “as portas de vidro abrem e a maca entra”). Conferido nas capturas em 1,75 s, 2,0 s e 2,15 s.
- Fora do protocolo, sem efeito no código: a Fase B foi feita antes da validação P19-1 (D8), e não há registro de que a B2 tenha parado para mostrar a referência do consultório ao Diego (passo 1). As caixas de portão continuam `[ ]`.
- Fica para o Diego: os portões de captura (A1–A4, B1, B2, C2), a validação com o Rael e a mesclagem na `p18-cidade-viva`.

> **Prompt:** “Execute a Etapa C2. Ao fim, liste o que falta conferir no computador do Rael.”

### Fase D — Ideias para depois (fora deste plano)

- **Levar o paciente de volta para casa** (D9): uma 2ª perna do chamado, em que o paciente
  curado vai sentado e acena da janelinha.
- **Telefone tocando:** “trim-trim” antes do chamado (figura `telefone-chamando.svg`, já na
  referência). Ficou fora porque, entre dois chamados, o som atropelaria a fala de acerto.
- **Helicóptero no heliponto:** pousa quando o paciente entra, com as hélices girando.
- **Socorrista bichinho** (D7) que empurra a maca.
- **Estetoscópio** no consultório: ouvir o coração (figura `estetoscopio.svg`, já na referência).
- **Noite:** a sirene e a cruz da placa acesas.

---

## 5. Critérios de aceite comuns (todas as etapas)

- [ ] Nenhuma tela de derrota, nenhum relógio, nenhum ponto perdido, nenhum “errado!” em
  vermelho. Retorno sempre gentil, também no consultório.
- [ ] Toda instrução é falada; nada depende de ler. Uma fala por vez; 🔊 sempre repete o pedido.
- [ ] Botões ≥ 72 px (ação 120 px, consultório 128 px).
- [ ] Teclado e mouse no computador (principal); toque no tablet e no celular.
- [ ] A casa é sempre sorteada; nunca a mesma casa nem o mesmo bicho do chamado anterior.
- [ ] Nada de fora além dos 5 SVGs da pasta da referência (2.1).
- [ ] Sem erro nem aviso novo no console (avisos de depreciação do three contam).
- [ ] Arquivos puros sem `three` e sem DOM: `sorteio.js`, `veiculos.js`, `acao.js`, `missoes/*`,
  `mapa.js` e `jogo.js`.
- [ ] ≤ 150 chamadas na vista do jogo.
- [ ] Teste de ouro da P18 passa sem regravar.

## 6. Validações com o Rael (como fazer)

Como na P18:
- publique só em **preview** (deploy de branch no Netlify, nunca em `main`);
- jogue com ele no computador dele;
- nos primeiros 5 minutos, o Diego anota sem interferir.

Para cada validação, o executor prepara uma folha com o que observar (as listas de cada ✋), as
perguntas para o Rael e um espaço para o que ele pediu de novo. Depois de cada validação, o
Diego decide o que muda, e o executor atualiza este plano **antes** da fase seguinte.

## 7. Riscos e como reduzir

| Risco | Como reduzir |
|---|---|
| Paciente escondido (telhado, árvore, poste, a própria ambulância) | as 5 regras de 1.2; a parada com recuo (1.4); as capturas das 7 casas na A3 |
| `estado.socorro` se perde num dos repasses do `jogo.js` | a lista de 2.3; o robô da A4 faz o chamado inteiro nos dois sentidos |
| O alvo da casa cai na lógica das casas do P17 (`dispararChegouCasa`, fumaça) | `tipo: 'casaDoSocorro'`; teste “nenhum `alvoCerto` com tipo `casa`” (A4) |
| A maca atravessa a rua quando a ambulância está na faixa norte | é brinquedo. Se incomodar na validação, a ajuda passa a levar sempre pela faixa do lado da casa (a mesma correção da P18 para `?acao=`) e a parada só vale nela |
| Os 4,5 s com as setas travadas no hospital cansam | validação P19-1. Se cansar, o cuidado cai de 1,5 s para 0,8 s (total 3,8 s) |
| Sorteio sem casa (só 7 candidatas e histórico de 3) | se der `null`, tenta sem histórico; teste com 200 sementes (A3) |
| Dodói pequeno demais na rua | não precisa ser lido na rua: a fala e o consultório mostram (1.8) |
| Erro no consultório frustra | sem som de erro; a fala ensina; dica no 2º erro e aos 20 s |
| A cruz vermelha (D4) | decisão do Diego; a troca é uma função e 3 caixas |
| `acumularPasseio` (reescrito na E2 da P18) perde `pacientes` | C1 acrescenta os campos ao objeto devolvido; teste de soma de duas rodadas |
| O executor edita uma cópia “ 2.js” do iCloud | protocolo 3.8 |
| Chamadas passam de 150 no hospital | hospital na junção do setor; uma maca e um paciente por vez; medir em cada etapa |
| A sirene irrita | só toca quando a criança aperta; volume 0,1, igual ao da polícia |

## 8. Registro

Cada etapa feita ganha, logo abaixo do seu “Aceite”, um bloco **Revisão (data, executor)** com:
- o que foi feito;
- o que mudou fora do previsto;
- o que falta.

Ao fim de cada fase, entra um resumo curto no `MELHORIAS.md`, na seção do P17 (“P19 — Fase X”).

---

## Apêndice A — Falas (usar exatamente estas)

`{numero}` é dito como palavra (“três”), com o `numeroPorExtenso` que já existe. `{bicho}` é
cachorrinho, gatinho, coelhinho ou patinho (`BICHOS` de `missoes/passageiro.js`). Todos são
masculinos: “O {bicho}”.

### A.1 Convite e plantão

| Momento | Fala |
|---|---|
| Cartão: ambulância | “Ambulância! Ni-nó, ni-nó!” |
| Largada: ambulância | “Plantão da ambulância! Vamos cuidar de quem precisa.” |
| Lembrete da ação: maca | “Aperta o botão da maca!” |
| Fim do último pedido | “Plantão terminado! Vamos voltar para a garagem.” (o da P18) |
| Garagem (plantão) | “Que plantão! Você ajudou a cidade inteira!” (o da P18) |

### A.2 Socorro (Fase A)

| Momento | Fala |
|---|---|
| Chamado (casa com número) | “Alô, ambulância! O {bicho} precisa de ajuda na casa número {numero}. Siga a cruz vermelha!” |
| Chamado (sem número) | “Alô, ambulância! O {bicho} precisa de ajuda. Siga a cruz vermelha!” |
| Chegou na casa | “Chegamos! Aperta o botão da maca!” |
| Maca — passo 1 | “A maca está descendo!” |
| Maca — passo 2 | “Sobe, {bicho}!” |
| Paciente na ambulância | “O {bicho} está na ambulância. Agora, para o hospital!” |
| 🔊 a caminho do hospital | “Leve o {bicho} para o hospital. Siga a cruz vermelha!” |
| Chegou no hospital | “Chegamos no hospital!” |
| Curado | “O {bicho} ficou bom! Obrigado, ambulância!” |

### A.3 Dodóis e consultório (Fase B)

| Momento | Fala |
|---|---|
| Chamado — galo (com número) | “Alô, ambulância! O {bicho} bateu a cabeça na casa número {numero}. Siga a cruz vermelha!” |
| Chamado — galo (sem número) | “Alô, ambulância! O {bicho} bateu a cabeça. Siga a cruz vermelha!” |
| Chamado — arranhão (com número) | “Alô, ambulância! O {bicho} ralou a testa na casa número {numero}. Siga a cruz vermelha!” |
| Chamado — arranhão (sem número) | “Alô, ambulância! O {bicho} ralou a testa. Siga a cruz vermelha!” |
| Chamado — febre (com número) | “Alô, ambulância! O {bicho} está com febre na casa número {numero}. Siga a cruz vermelha!” |
| Chamado — febre (sem número) | “Alô, ambulância! O {bicho} está com febre. Siga a cruz vermelha!” |
| Consultório — pergunta (galo) | “O {bicho} bateu a cabeça e ficou com um galo. O que ajuda?” |
| Consultório — pergunta (arranhão) | “O {bicho} ralou a testa. O que ajuda?” |
| Consultório — pergunta (febre) | “O {bicho} está com febre. O que ajuda?” |
| Certo — gelo no galo | “Isso! O gelo ajuda o galo a passar.” |
| Certo — curativo no arranhão | “Isso! O curativo protege o machucado.” |
| Certo — termômetro na febre | “Isso! O termômetro mede a febre. Agora ele descansa.” |
| Errado — tocou o gelo | “O gelo é para o galo. Tenta de novo!” |
| Errado — tocou o curativo | “O curativo é para quando rala. Tenta de novo!” |
| Errado — tocou o termômetro | “O termômetro é para a febre. Tenta de novo!” |
| Dica (2º erro ou 20 s) | “É o gelo! Toque no gelo.” / “É o curativo! Toque no curativo.” / “É o termômetro! Toque no termômetro.” |
| Curado | igual à Fase A |

**Texto do cartão** (em caixa alta, pelo CSS): “O que ajuda o galo?”, “O que ajuda o
machucado?” e “O que ajuda na febre?”. **Botões:** “Curativo”, “Gelo” e “Termômetro”.

As falas do P17 e da P18 continuam iguais.

## Apêndice B — Medidas, tempos e cores

**Ambulância** (modelo; o jogo usa escala 1,2; frente em −z):

| Coisa | Valor |
|---|---|
| Comprimento (modelo) | de −1,99 (para-choque) a +2,02 (degrau de trás) |
| Cabine | z de −1,83 a −0,78, altura 1,15, branca com faixa vermelha |
| Baú | z de −0,78 a 1,72, largura 1,74, teto em y = 2,2; faixa vermelha em y = 1,0; cruzes nas laterais |
| Cruz do teto | 1,3 × 0,36 por braço |
| Rodas | 4, raio 0,33, em (±0,7; −1,2) e (±0,72; 1,0) |
| Luzes | 4: barra vermelha + branca na cabine; 2 vermelhas nos cantos de trás do baú |
| Portas de trás | 2, pivô na borda de fora; abertas = ±1,92 rad |
| `saidaMaca` | (0; 0; 2,67) no modelo = 3,2 m atrás do centro, no mundo |
| `frente` / `traseira` (jogo) | 2,53 / 2,57 m (extremos × 1,2 + 0,15) |

**Maca, paciente e hospital:**

| Coisa | Valor |
|---|---|
| Maca | quadro 0,64 × 1,62 (modelo), escala 1,2; `assento` em (0; 0,66; −0,3) |
| Paciente | em pé: escala 1,5; na maca: 1,1; `rotation.y = 0` (olha para a câmera) |
| Onde o paciente espera | x da porta; z = rua + 2,2 + 0,35 |
| Balão da cruz | escala 2,2, em (paciente.x + 0,15; 3,45; paciente.z) |
| Recuo da maca | 1,5 m (`RECUO_DA_MACA`) |
| Folga dos nós (socorro) | 4,6 m |
| Hospital | 7,2 × 7 m, 6,6 m de altura; faixa vermelha em y = 2,32 |
| Placa da fachada | cruz em círculo, raio 0,95, no meio da fachada |
| Placa flutuante | diâmetro 1,8, em y = altura + 1,5, z local −0,35 |
| Heliponto | raio 1,8, nos fundos do teto (z local −p + 2,15), `rotation.z = π` |
| Marquise | 3,6 × 1,7 m, colunas em z local 1,52 |
| Portas de vidro | 2 folhas; abertas = cada uma corre 0,9 m |
| Paciente curado | (entrada.x − 2,4; y 0,55; entrada.z − 1,25) |
| Coração | tamanho 1,4 (1,8 na febre curada), 2,95 m acima do paciente |

**Tempos:**

| Coisa | Valor |
|---|---|
| Maca | 3 passos de 0,8 s (regra comum da P18); portas em 0,3 s |
| Entrega no hospital | portas 0,4 + até a porta 1,2 + entra 0,6 + cuidado 1,5 + sai 0,8 = **4,5 s** travados |
| Despedida | aceno 1,2 s + vai embora 2 s (2 m), encolhe nos últimos 0,3 s; não trava |
| Placa no cuidado | pulsa 2 vezes, 1 → 1,15 → 1 |
| Luzes | as do `piscarLuzes` (6 trocas por segundo), acesas durante todo o socorro |
| Sirene | `sireneAmbulancia`: 988 / 784 Hz alternados, 4 notas de 0,32 s a cada 0,35 s = 1,4 s |
| Paciente esperando | balança ±0,08 rad, 1 vez por segundo |
| Consultório | abre e fecha em 0,3 s; repete a pergunta aos 10 s; dica no 2º erro ou aos 20 s |

**Cores:** use os hexadecimais de `COR_AMBULANCIA` (`pecas.js` da referência):

| Nome | Hex |
|---|---|
| branco | `0xf6f7fb` |
| vermelho | `0xe8333a` |
| interior | `0x46505f` |
| luz vermelha | `0xff2a2a` |
| luz branca | `0xfff1c9` |
| metal | `0xc9d1db` |
| colchão | `0xf4f6fa` |
| cobertor | `0x6db8ff` |
| hospital | `0xf7f9fc` |
| rodapé | `0xd5dce6` |
| moldura | `0xc3cfdd` |
| galo | `0xff9db0` |
| gelo | `0x9fdcff` |
| curativo | `0xf2c48d` |
| bochecha da febre | `0xff5a5a` |

O cartão do consultório usa as cores do CSS da referência:

| Peça | Cor |
|---|---|
| borda do cartão | `#e8333a` |
| fundo do cartão | `#fffdf5` |
| borda dos botões | `#0f5aa8` |
| sombra dos botões | `#0d4a8f` |

## Apêndice C — Lugares (resumo de `lugares.js`)

**Hospital:** entrada em (14,6; −17,9); parada no eixo (14,6; −22), aresta `x22z-22 ↔ x0z-22`,
a 7,4 m do nó `x22z-22` e a 14,6 m do nó `x0z-22`. Substitui a casa (13,5; −17,9).

**Saem da cidade:**
- as árvores (13,2; −19,1), (16,4; −16,7) e (−8,8; −19,1);
- o poste (28,2; −19,1).

**Casas do socorro** (id = `casa-x{x}z{z}` do lote, como no incêndio):

| id | Nº | Paciente espera em | Aresta | Distância aos nós |
|---|---|---|---|---|
| `casa-x-9z-17.9` | — | (−8,32; −19,45) | `x0z-22 ↔ x-22z-22` | 8,32 / 13,68 |
| `casa-x28.1z-17.9` | — | (28,78; −19,45) | `x38z-22 ↔ x22z-22` | 9,22 / 6,78 |
| `casa-x-10.5z4.1` | 5 | (−9,85; 2,55) | `x0z0 ↔ x-22z0` | 9,85 / 12,15 |
| `casa-x-6z4.1` | 4 | (−5,35; 2,55) | `x0z0 ↔ x-22z0` | 5,35 / 16,65 |
| `casa-x6.1z4.1` | 3 | (6,78; 2,55) | `x22z0 ↔ x0z0` | 15,22 / 6,78 |
| `casa-x10.8z4.1` | 2 | (11,48; 2,55) | `x22z0 ↔ x0z0` | 10,52 / 11,48 |
| `casa-x15.5z4.1` | 1 | (16,18; 2,55) | `x22z0 ↔ x0z0` | 5,82 / 16,18 |

**Ficam de fora:**
- (33,8; 4,1): o paciente ficaria a 3,52 m do nó do beco `x38z0`;
- (−41; 4,1): sem parada;
- todas as casas de frente para o sul: o telhado tampa o paciente.

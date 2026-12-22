// casas-brinquedos.js — as telas dos brinquedos das casas: o painel à direita, com a cena à vista.
//
// Cada brinquedo é `{ raiz, atualizar(dt), quadro(), tecla(e) }`. A conta e as regras moram no arquivo da casa
// (`casa-brasa.js`…); aqui só se desenha e se avisa. Tudo funciona só com o teclado e só com o mouse.

import {
  FALAS_BRASA, PLACAS, TEMPERATURA, apostar, derreter, dicaDoBrasa, geloQueResta, guardarBrinquedoBrasa,
  lerBrinquedoBrasa, placasDoNivel, porNaOrdem, recomecarOrdem, responderVezes,
} from './casa-brasa.js';
import {
  ALTO, CORES_DE_BLOCO, FALAS_GELO, LUGARES_DE_BLOCO, PILHAS, RESPOSTAS_DA_AVENTURA, andarNaObra, blocosDaPilha, camadaCheia,
  criarConstrucao, cursorDaObra, dicaDoGelo, escolherCor, girarObra, guardarBrinquedoGelo, guardarObra, lerBrinquedoGelo,
  listaDeBlocos, porNaObra, quantosBlocos, responderConta, tirarDaObra, totalDaPilha,
} from './casa-gelo.js';
import {
  COLUNAS_CANTEIROS, FALAS_FOLHA, ORDEM_LIMPA, RAMPAS, TEMPO_DA_CHUVA, TOTAL_CANTEIROS, avancarChuva, canteiroPlantado,
  canteirosPiscando, clarezaDaAgua, contarPlantados, dicaDaFolha, etapaAtualFolha, fazerChover, guardarBrinquedoFolha,
  lerBrinquedoFolha, plantarCanteiro, porPoteNaOrdem, recomecarOrdemFolha, responderContaFolha, tomDaAgua,
} from './casa-folha.js';
import {
  FALAS_AGUA, LATAO_POR_ID, LATOES, OPCOES_PARTE, TOTAL_OBJETOS_PRAIA, contagemDoGrafico, dicaDaAgua, escolherLatao,
  guardarBrinquedoAgua, lerBrinquedoAgua, perguntaAtualAgua, proximoObjeto, responderGraficoAgua,
} from './casa-agua.js';
import {
  FALAS_CRISTAL, PERISCOPIO_ANGULO_MAX, RUMOS_CRISTAL, RUMO_CRISTAL_POR_ID, definirRumoCristal, dicaDoCristal,
  escolherCristal, gerarTabuleiroLivre, girarCristal, guardarBrinquedoCristal, lerBrinquedoCristal, tabuleiroDoNivel, tracarRaio,
} from './casa-cristal.js';
import {
  FALAS_LUA, FOTO_POR_NIVEL, OPCOES_PARTE_DIA, PALITOS_DO_SUL, TEMPO_EXPOSICAO_FOTO, avancarFotoEstrelas,
  confirmarSul, continuarAposComparar, dicaDaLua, escondeBussolaNoBrinquedoLua, guardarBrinquedoLua,
  lerBrinquedoLua, montarCristalNaLuneta, moverMiraSul, porPalito, responderHorasFoto, responderParteDia, rotuloDoPalito,
} from './casa-lua.js';
import { criarElemento as el } from './elementos.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;
const NA_PLACA = Object.freeze({ cobre: 'no cobre', obsidiana: 'na obsidiana', pomes: 'na pedra-pomes' });

const dica = texto => (texto ? el('p', { class: 'mesa__dica', role: 'status' }, el('img', { src: FIG('coruja'), alt: '' }), el('span', { texto })) : null);
const paragrafo = (texto, classe = null) => el('p', { class: classe, texto });
const tecla = texto => el('kbd', { texto });
const numeroDaTecla = e => /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? null;

/** O campo de número com “Conferir”. Enter também confere. */
function digitar(rotulo, aoConferir) {
  const campo = el('input', { id: 'casa-resposta', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 3 });
  campo.addEventListener('input', () => { campo.value = campo.value.replace(/\D/g, ''); });
  const form = el('form', { class: 'casa-conta' }, el('label', { for: 'casa-resposta', texto: rotulo }), campo, el('button', { type: 'submit', class: 'botao-primario', texto: 'Conferir' }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (campo.value) aoConferir(campo.value);
    else campo.focus();
  });
  return form;
}

/** O painel com título, corpo e “Sair”. `mostrar(filhos)` troca o corpo e devolve o foco para onde ele estava. */
function criarPainelDaCasa(titulo, figura, aoSair) {
  const nome = el('span', { texto: titulo });
  const corpo = el('div', { class: 'casa-painel__corpo' });
  const raiz = el('section', { class: 'casa-painel painel', role: 'dialog', 'aria-label': titulo },
    el('h2', {}, el('img', { src: FIG(figura), alt: '' }), nome),
    corpo,
    el('button', { type: 'button', class: 'aviso-botao casa-painel__sair', fazer: aoSair }, 'Sair ', tecla('Esc')));
  const focaveis = () => [...corpo.querySelectorAll('button, input')];
  return {
    raiz,
    corpo,
    mostrar(novoTitulo, filhos, { manterFoco = false } = {}) {
      const antes = manterFoco ? focaveis().indexOf(document.activeElement) : -1;
      nome.textContent = novoTitulo;
      raiz.setAttribute('aria-label', novoTitulo);
      corpo.replaceChildren(...filhos.filter(Boolean));
      const lista = focaveis();
      (lista[antes] ?? lista[0] ?? raiz.querySelector('.casa-painel__sair'))?.focus();
    },
  };
}

// ------------------------------------------------------------------------------------------------- brasa

/** Uma linha de placa. `t`: o relógio, para a barra; sem ele, a placa está inteira e mostra a temperatura. */
function linhaDaPlaca(p, i, { t = null, fazer = null, fim = null, posta = false } = {}) {
  const partes = [];
  if (fazer) partes.push(tecla(String(i + 1)));
  partes.push(el('span', { class: `placa-amostra placa-amostra--${p.id}`, 'aria-hidden': 'true' }));
  const barra = t === null ? null : el('i');
  partes.push(el('span', { class: 'placa-nome' }, el('b', { texto: p.nome }), barra ? el('span', { class: 'placa-barra', role: 'img' }, barra) : el('small', { texto: p.de })));
  const direita = fim ?? el('span', { class: 'placa-grau', texto: `${TEMPERATURA} °C` });
  partes.push(direita);
  const linha = el(fazer ? 'button' : 'div', { ...(fazer ? { type: 'button', fazer } : {}), class: `placa-linha${posta ? ' placa-linha--posta' : ''}` }, ...partes);
  const atualizar = (tempo) => {
    if (!barra) return;
    const resta = geloQueResta(p.id, tempo);
    barra.style.width = `${Math.round(resta * 100)}%`;
    const leitura = resta > 0.66 ? 'resta quase todo o gelo' : (resta > 0.33 ? 'resta mais ou menos a metade do gelo' : (resta > 0 ? 'resta pouco gelo' : 'o gelo derreteu'));
    if (barra.parentElement.getAttribute('aria-label') !== leitura) barra.parentElement.setAttribute('aria-label', leitura);
    const texto = resta > 0 ? 'derretendo' : `${p.segundos} s`;
    if (direita.textContent !== texto) direita.textContent = texto;
  };
  if (t !== null) atualizar(t);
  return { li: el('li', {}, linha), linha, atualizar };
}

export function criarBrinquedoBrasa({ nivel, dados, aoGuardar, aoConcluir, aoSair, tocar }) {
  const painel = criarPainelDaCasa('O gelo que derrete', 'placas', aoSair);
  let b = lerBrinquedoBrasa(dados, nivel);
  let linhas = [];
  let relogio = null;
  /** O que as teclas 1, 2 e 3 fazem agora. */
  let teclas = [];

  function mudar(novo, { som = null, manterFoco = false } = {}) {
    const guardar = novo !== b;
    b = novo;
    if (guardar) aoGuardar(guardarBrinquedoBrasa(b));
    if (som) tocar(som);
    desenhar({ manterFoco });
  }
  const lista = itens => el('ol', { class: 'placas' }, ...itens.map(i => i.li));

  function desenhar(opcoes = {}) {
    teclas = [];
    relogio = null;
    linhas = [];
    if (b.fase === 'aposta') {
      const placas = placasDoNivel(nivel);
      teclas = placas.map(p => () => mudar(apostar(b, p.id, nivel), { som: 'clique' }));
      painel.mostrar('O gelo que derrete', [
        paragrafo(FALAS_BRASA.aposta),
        lista(placas.map((p, i) => linhaDaPlaca(p, i, { fazer: teclas[i] }))),
        paragrafo('Aposta não tem certo nem errado. É só para ver depois!', 'casa-nota'),
      ]);
      return;
    }
    if (b.fase === 'derrete') {
      relogio = el('b', { texto: `${Math.floor(b.t)} s` });
      linhas = placasDoNivel(nivel).map((p, i) => linhaDaPlaca(p, i, { t: b.t }));
      painel.mostrar('O gelo que derrete', [
        el('div', { class: 'casa-relogio' }, relogio, el('span', { texto: 'relógio acelerado' })),
        lista(linhas),
        paragrafo(`Você apostou ${NA_PLACA[b.aposta]}. ${b.aposta === 'cobre' ? FALAS_BRASA.aposta_certa : FALAS_BRASA.aposta_outra}`, 'casa-nota'),
      ]);
      return;
    }
    if (b.fase === 'pergunta' && nivel === 'desafio') {
      painel.mostrar('Quantas vezes?', [
        lista(PLACAS.map((p, i) => linhaDaPlaca(p, i, { t: b.t }))),
        paragrafo('O tempo do gelo na pedra-pomes foi quantas vezes o tempo no cobre?'),
        digitar('Vezes:', texto => mudar(responderVezes(b, texto))),
        dica(dicaDoBrasa(b, nivel)),
      ]);
      return;
    }
    if (b.fase === 'pergunta') {
      const misturadas = [PLACAS[2], PLACAS[0], PLACAS[1]];
      teclas = misturadas.map(p => () => mudar(porNaOrdem(b, p.id), { manterFoco: true }));
      painel.mostrar('Quem derreteu primeiro?', [
        paragrafo('Clique nas placas, da mais rápida para a mais lenta.'),
        lista(misturadas.map((p, i) => {
          const lugar = PLACAS.indexOf(p);
          const posta = lugar < b.postas;
          return linhaDaPlaca({ ...p, de: `derreteu em ${p.segundos} s` }, i, { fazer: teclas[i], posta, fim: el('span', { class: 'placa-lugar', texto: posta ? `${lugar + 1}.º` : '' }) });
        })),
        dica(dicaDoBrasa(b, nivel)),
        el('button', { type: 'button', class: 'aviso-botao', texto: 'Começar de novo', fazer: () => mudar(recomecarOrdem(b)) }),
      ], opcoes);
      return;
    }
    painel.mostrar('Achamos a parede!', [
      lista(placasDoNivel(nivel).map((p, i) => linhaDaPlaca(p, i, { t: b.t }))),
      paragrafo(FALAS_BRASA.surpresa),
      el('button', { type: 'button', class: 'botao-primario', texto: 'Fazer a parede', fazer: aoConcluir }),
    ]);
  }
  desenhar();

  return {
    raiz: painel.raiz,
    atualizar(dt) {
      if (b.fase !== 'derrete') return;
      const antes = b;
      const novo = derreter(b, dt, nivel);
      for (const p of placasDoNivel(nivel)) if (geloQueResta(p.id, antes.t) > 0 && geloQueResta(p.id, novo.t) <= 0) tocar('respingo');
      if (novo.fase !== 'derrete') { mudar(novo, { som: 'acerto' }); return; }
      b = novo;
      relogio.textContent = `${Math.floor(b.t)} s`;
      linhas.forEach(l => l.atualizar(b.t));
    },
    /** O que a cena mostra: quanto resta de cada cubo. */
    quadro: () => ({ especie: 'brasa', resta: Object.fromEntries(PLACAS.map(p => [p.id, geloQueResta(p.id, b.t)])) }),
    /** Fechar no meio guarda o relógio onde ele parou. */
    aoFechar() { if (b.fase === 'derrete') aoGuardar(guardarBrinquedoBrasa(b)); },
    tecla(e) {
      const n = numeroDaTecla(e);
      if (n && teclas[n - 1]) { e.preventDefault(); teclas[n - 1](); }
    },
  };
}

// ------------------------------------------------------------------------------------------------- gelo

/** O giro da câmera em volta da laje, de 90 em 90°, sem dar a volta por trás. */
function criarGiro(semMovimento) {
  let agora = 0;
  let alvo = 0;
  return {
    girar() { alvo += Math.PI / 2; if (semMovimento()) agora = alvo; },
    atualizar(dt) { agora += (alvo - agora) * (1 - Math.exp(-9 * dt)); },
    angulo: () => agora,
  };
}

/** A planta de uma camada, vista de cima. O quadradinho que falta fica tracejado. */
function plantaDaCamada(nivel, y) {
  const p = PILHAS[nivel];
  const casas = [];
  for (let z = 0; z < p.z; z += 1) {
    for (let x = 0; x < p.x; x += 1) casas.push(el('i', { class: y === p.y - 1 && z === p.z - 1 && x >= p.x - p.falta ? 'falta' : null }));
  }
  return el('span', { class: 'camada__planta', style: `grid-template-columns:repeat(${p.x},1fr)`, 'aria-hidden': 'true' }, ...casas);
}

export function criarBrinquedoGelo({ nivel, dados, aoGuardar, aoConcluir, aoSair, tocar, semMovimento }) {
  const painel = criarPainelDaCasa('A pilha de blocos', 'blocos', aoSair);
  const giro = criarGiro(semMovimento);
  const total = totalDaPilha(nivel);
  const camada = camadaCheia(nivel);
  const pilha = blocosDaPilha(nivel).map(b => ({ ...b, cor: 2 }));
  let b = lerBrinquedoGelo(dados, nivel);
  const girar = () => { giro.girar(); tocar('clique'); };

  function responder(texto) {
    const novo = responderConta(b, texto, nivel);
    if (novo === b) return;
    const certo = novo.pronto || novo.passo !== b.passo;
    b = novo;
    if (certo) tocar('acerto');
    if (b.pronto) { aoConcluir(); return; }
    aoGuardar(guardarBrinquedoGelo(b));
    desenhar({ manterFoco: !certo });
  }
  function desenhar(opcoes = {}) {
    const dica1 = dica(dicaDoGelo(b, nivel));
    const botaoDeGirar = el('button', { type: 'button', class: 'aviso-botao casa-painel__girar', fazer: girar }, 'Girar a pilha', tecla('Q'));
    let meio;
    if (nivel === 'passeio') {
      meio = [
        paragrafo(FALAS_GELO.conta),
        el('ul', { class: 'camadas' }, ...[1, 0].map(y => el('li', {}, plantaDaCamada(nivel, y), el('b', { texto: String(camada) }), el('small', { texto: `camada ${y ? 'de cima' : 'de baixo'}` })))),
        el('p', { class: 'casa-soma' }, `${camada} + ${camada} = `, el('b', { texto: `${total} blocos` })),
        el('button', { type: 'button', class: 'botao-primario', texto: `Levar os ${total} blocos`, fazer: () => responder(String(total)) }),
      ];
    } else if (nivel === 'aventura') {
      meio = [
        paragrafo(FALAS_GELO.conta),
        paragrafo('Cada camada é igual. Quantas camadas você vê?', 'casa-nota'),
        el('div', { class: 'mesa__respostas' }, ...RESPOSTAS_DA_AVENTURA.map(r => el('button', { type: 'button', class: 'mesa__resposta', texto: String(r), fazer: () => responder(String(r)) }))),
      ];
    } else {
      meio = [
        paragrafo(b.passo === 1 ? FALAS_GELO.conta_camada : FALAS_GELO.conta_pilha),
        b.passo === 2 ? el('p', { class: 'casa-soma' }, '1 camada cheia = ', el('b', { texto: `${camada} blocos` })) : null,
        digitar(b.passo === 1 ? 'Na camada:' : 'Na pilha:', responder),
      ];
    }
    painel.mostrar('A pilha de blocos', [...meio, dica1, botaoDeGirar], opcoes);
  }
  desenhar();

  return {
    raiz: painel.raiz,
    atualizar: dt => giro.atualizar(dt),
    quadro: () => ({ especie: 'gelo', blocos: pilha, angulo: giro.angulo() }),
    tecla(e) {
      if (e.code === 'KeyQ') { e.preventDefault(); girar(); }
      const botoes = [...painel.corpo.querySelectorAll('.mesa__resposta')];
      const passo = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.code];
      if (botoes.length && passo) {
        e.preventDefault();
        const i = botoes.indexOf(document.activeElement);
        botoes[(i + passo + botoes.length) % botoes.length].focus();
      }
    },
  };
}

/** A construção livre: 8 × 8, até 4 de altura, em 3 cores. Nenhuma obra é certa ou errada. */
export function criarConstrucaoLivre({ obra, aoGuardar, aoSair, tocar, semMovimento }) {
  const giro = criarGiro(semMovimento);
  let c = criarConstrucao(obra ?? '');
  let blocos = listaDeBlocos(c.obra);
  const conta = el('b');
  const aviso = el('span', { texto: `até ${ALTO} de altura` });

  function mudar(novo) {
    if (novo.obra !== c.obra) {
      const mais = quantosBlocos(novo.obra) > quantosBlocos(c.obra);
      blocos = listaDeBlocos(novo.obra);
      tocar(mais ? 'pop' : 'clique');
      aoGuardar(blocos.length ? guardarObra(novo.obra) : null);
    }
    c = novo;
    desenhar();
  }
  const cores = CORES_DE_BLOCO.map((cor, i) => cor && el('button', { type: 'button', class: `cor-bloco cor-bloco--${cor.desenho}`, fazer: () => mudar(escolherCor(c, i)) }, el('i'), el('b', { texto: cor.nome }), tecla(String(i))));
  const acoes = {
    ArrowUp: () => mudar(andarNaObra(c, 0, 1)),
    ArrowDown: () => mudar(andarNaObra(c, 0, -1)),
    ArrowLeft: () => mudar(andarNaObra(c, -1, 0)),
    ArrowRight: () => mudar(andarNaObra(c, 1, 0)),
    KeyE: () => mudar(porNaObra(c)),
    Backspace: () => mudar(tirarDaObra(c)),
    KeyQ: () => { giro.girar(); mudar(girarObra(c)); },
  };
  acoes.Delete = acoes.Backspace;
  const botao = (code, texto, nome) => el('button', { type: 'button', class: 'construir__tecla', 'aria-label': nome, fazer: acoes[code] }, tecla(texto));
  const botaoDePor = botao('KeyE', 'E', 'Pôr um bloco');
  const barra = el('section', { class: 'construir painel', role: 'toolbar', 'aria-label': 'Construir com gelo' },
    el('div', { class: 'construir__cores' }, ...cores),
    el('div', { class: 'construir__teclas' },
      botao('ArrowUp', '↑', 'Para trás'), botao('ArrowDown', '↓', 'Para a frente'), botao('ArrowLeft', '←', 'Para a esquerda'), botao('ArrowRight', '→', 'Para a direita'), el('span', { texto: 'andar' }),
      botaoDePor, el('span', { texto: 'pôr' }),
      botao('Backspace', 'Apagar', 'Tirar um bloco'), el('span', { texto: 'tirar' }),
      botao('KeyQ', 'Q', 'Girar'), el('span', { texto: 'girar' })),
    el('button', { type: 'button', class: 'botao-primario', fazer: aoSair }, 'Pronto', tecla('Esc')));
  const raiz = el('div', { class: 'construcao', role: 'dialog', 'aria-label': 'Construir com gelo' }, barra,
    el('aside', { class: 'construir-conta painel', role: 'status' }, conta, ` de ${LUGARES_DE_BLOCO} blocos`, aviso));

  function desenhar() {
    conta.textContent = String(blocos.length);
    cores.forEach((b, i) => {
      if (!b) return;
      b.classList.toggle('cor-bloco--ativa', c.cor === i);
      b.setAttribute('aria-pressed', String(c.cor === i));
    });
  }
  desenhar();

  return {
    raiz,
    foco: botaoDePor, // assim o Enter também põe um bloco
    atualizar: dt => giro.atualizar(dt),
    quadro: () => ({ especie: 'gelo', blocos, cursor: cursorDaObra(c), angulo: giro.angulo() }),
    tecla(e) {
      const n = numeroDaTecla(e);
      const acao = acoes[e.code] ?? (n && CORES_DE_BLOCO[n] ? () => mudar(escolherCor(c, Number(n))) : null);
      if (acao) { e.preventDefault(); acao(); }
    },
  };
}

// ------------------------------------------------------------------------------------------------- folha

/** Amostra visual de um pote (cor + camada de terra assentada no fundo, nunca só cor). */
function amostraDePote(id, vazio = false) {
  const mapa = {
    plantas: { agua: '#5cc4e8', sedimento: 14 },
    folhas: { agua: '#a6895b', sedimento: 34 },
    pelada: { agua: '#7d4e28', sedimento: 56 },
  };
  const info = mapa[id] ?? mapa.folhas;
  return el('span', { class: `pote-amostra pote-amostra--${id}`, 'aria-hidden': 'true' },
    vazio ? null : el('i', { class: 'pote-amostra__agua', style: `background:${info.agua}` }),
    vazio ? null : el('i', { class: 'pote-amostra__terra', style: `height:${info.sedimento}%` }));
}

function indicadorAguaJardim(plantados) {
  const clareza = clarezaDaAgua(plantados);
  const tom = tomDaAgua(plantados);
  const barra = el('i', { style: `width:${Math.round(clareza * 100)}%;background:${tom.cor}` });
  return el('div', { class: 'folha-agua', role: 'status', 'aria-live': 'polite' },
    el('div', { class: 'folha-agua__topo' },
      el('b', { texto: `${plantados} de ${TOTAL_CANTEIROS} canteiros` }),
      el('span', { texto: `água ${tom.nome}` })),
    el('span', { class: 'placa-barra', role: 'img', 'aria-label': `Água ${tom.nome}, ${plantados} canteiros plantados` }, barra));
}

export function criarBrinquedoFolha({ nivel, dados, aoGuardar, aoConcluir, aoSair, tocar }) {
  const painel = criarPainelDaCasa('A água que sai limpa', 'rampa', aoSair);
  let b = lerBrinquedoFolha(dados, nivel);
  let teclas = [];
  let barraChuva = null;
  let focoGrade = 0;

  function mudar(novo, { som = null, manterFoco = false } = {}) {
    const guardar = novo !== b;
    b = novo;
    if (guardar) aoGuardar(guardarBrinquedoFolha(b));
    if (som) tocar(som);
    desenhar({ manterFoco });
  }

  function plantarProximoLivre() {
    for (let i = 0; i < TOTAL_CANTEIROS; i += 1) {
      if (!canteiroPlantado(b.mascara, i)) {
        focoGrade = i;
        mudar(plantarCanteiro(b, i, nivel), { som: 'pop' });
        return;
      }
    }
  }

  function desenhar(opcoes = {}) {
    teclas = [];
    barraChuva = null;
    if (b.fase === 'chuva') {
      const comecar = () => mudar(fazerChover(b), { som: 'respingo' });
      teclas = [comecar];
      painel.mostrar('A água que sai limpa', [
        paragrafo(FALAS_FOLHA.chuva),
        // Antes da chuva, os potes estão vazios: com a água já desenhada, a ordem vinha pronta.
        el('ul', { class: 'placas' }, ...RAMPAS.map(r => el('li', {}, el('div', { class: 'placa-linha' },
          amostraDePote(r.id, true),
          el('span', { class: 'placa-nome' }, el('b', { texto: r.nome }), el('small', { texto: r.de })))))),
        el('button', { type: 'button', class: 'botao-primario', texto: 'Fazer chover!', fazer: comecar }),
      ]);
      return;
    }
    if (b.fase === 'chovendo') {
      barraChuva = el('i', { style: `width:${Math.round((b.t / TEMPO_DA_CHUVA) * 100)}%` });
      painel.mostrar('Chovendo nas rampas', [
        paragrafo(FALAS_FOLHA.chovendo),
        el('div', { class: 'placa-barra', role: 'progressbar', 'aria-label': 'Enchendo os potes' }, barraChuva),
        paragrafo('Observe a terra descendo para o fundo dos potes.', 'casa-nota'),
      ]);
      return;
    }
    if (b.fase === 'ordem') {
      const misturadas = [RAMPAS[1], RAMPAS[2], RAMPAS[0]];
      teclas = misturadas.map(r => () => {
        const novo = porPoteNaOrdem(b, r.id, nivel);
        mudar(novo, { som: novo.postas > b.postas || novo.fase !== 'ordem' ? 'acerto' : 'clique', manterFoco: true });
      });
      painel.mostrar('Do mais limpo ao mais sujo', [
        paragrafo(FALAS_FOLHA.ordem),
        el('ol', { class: 'placas' }, ...misturadas.map((r, i) => {
          const lugar = ORDEM_LIMPA.indexOf(r.id);
          const posta = lugar < b.postas;
          return el('li', {}, el('button', { type: 'button', class: `placa-linha${posta ? ' placa-linha--posta' : ''}`, fazer: teclas[i] },
            tecla(String(i + 1)),
            amostraDePote(r.id),
            el('span', { class: 'placa-nome' }, el('b', { texto: r.nome }), el('small', { texto: r.de })),
            el('span', { class: 'placa-lugar', texto: posta ? `${lugar + 1}.º` : '' })));
        })),
        dica(dicaDaFolha(b, nivel)),
        el('button', { type: 'button', class: 'aviso-botao', texto: 'Começar de novo', fazer: () => mudar(recomecarOrdemFolha(b)) }),
      ], opcoes);
      return;
    }
    const etapa = etapaAtualFolha(b, nivel);
    const plantados = contarPlantados(b.mascara);
    if (b.fase === 'conta') {
      const responder = (texto) => {
        const novo = responderContaFolha(b, texto, nivel);
        mudar(novo, { som: novo.fase !== 'conta' || novo.passo !== b.passo ? 'acerto' : 'clique', manterFoco: novo.fase === 'conta' });
      };
      const pergunta = paragrafo(`O jardim tem 20 canteiros. Quantos são ${etapa.parte}?`);
      const entrada = nivel === 'aventura'
        ? el('div', { class: 'mesa__respostas' }, ...etapa.opcoes.map(o => el('button', { type: 'button', class: 'mesa__resposta', texto: String(o), fazer: () => responder(String(o)) })))
        : digitar('Canteiros:', responder);
      painel.mostrar('Contar o jardim', [
        indicadorAguaJardim(plantados),
        pergunta,
        entrada,
        dica(dicaDaFolha(b, nivel)),
      ], opcoes);
      return;
    }
    if (b.fase === 'plantar') {
      const piscar = new Set(canteirosPiscando(b, nivel));
      const botoes = Array.from({ length: TOTAL_CANTEIROS }, (_, i) => {
        const tem = canteiroPlantado(b.mascara, i);
        const btn = el('button', {
          type: 'button',
          class: `canteiro-btn${tem ? ' canteiro-btn--cheio' : ''}${piscar.has(i) ? ' canteiro-btn--pisca' : ''}`,
          'aria-label': `Canteiro ${i + 1}${tem ? ', plantado' : ', vazio'}`,
          'aria-pressed': String(tem),
          fazer: () => {
            focoGrade = i;
            if (!tem) mudar(plantarCanteiro(b, i, nivel), { som: 'pop', manterFoco: true });
          },
        }, el('span', { texto: tem ? '✿' : String(i + 1) }));
        btn.dataset.idx = String(i);
        return btn;
      });
      const atalho = () => plantarProximoLivre();
      teclas = [atalho];
      painel.mostrar('Plantar no jardim', [
        indicadorAguaJardim(plantados),
        paragrafo(`Plante até completar ${etapa.meta} canteiros (${etapa.parte} de 20).`),
        el('div', { class: 'canteiros-grade', role: 'group', 'aria-label': '20 canteiros do jardim' }, ...botoes),
        el('button', { type: 'button', class: 'aviso-botao', fazer: atalho }, 'Plantar uma muda ', tecla('E')),
      ]);
      const alvo = painel.corpo.querySelector(`[data-idx="${focoGrade}"]`);
      alvo?.focus();
      return;
    }
    painel.mostrar('Jardim pronto!', [
      indicadorAguaJardim(plantados),
      paragrafo('A água do pote ficou bem mais clara! Agora falta as mudas virarem plantas.'),
      el('button', { type: 'button', class: 'botao-primario', texto: 'Pronto para fazer crescer!', fazer: aoConcluir }),
    ]);
  }
  desenhar();

  return {
    raiz: painel.raiz,
    atualizar(dt) {
      if (b.fase !== 'chovendo') return;
      const novo = avancarChuva(b, dt);
      if (novo.fase !== 'chovendo') { mudar(novo, { som: 'acerto' }); return; }
      b = novo;
      if (barraChuva) barraChuva.style.width = `${Math.round((b.t / TEMPO_DA_CHUVA) * 100)}%`;
    },
    quadro: () => ({
      especie: 'folha',
      parte: ['conta', 'plantar', 'fim'].includes(b.fase) ? 'jardim' : 'rampas',
      chuva: b.fase === 'chovendo',
      nivelAgua: b.fase === 'chuva' ? 0 : b.t / TEMPO_DA_CHUVA,
      assentado: !['chuva', 'chovendo'].includes(b.fase),
      mascara: b.mascara,
      piscar: canteirosPiscando(b, nivel),
    }),
    aoFechar() { if (b.fase === 'chovendo') aoGuardar(guardarBrinquedoFolha(b)); },
    tecla(e) {
      if (b.fase === 'plantar') {
        const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUNAS_CANTEIROS, ArrowDown: COLUNAS_CANTEIROS }[e.code];
        if (delta) {
          e.preventDefault();
          const cur = Number(document.activeElement?.dataset?.idx ?? focoGrade);
          focoGrade = Math.max(0, Math.min(TOTAL_CANTEIROS - 1, cur + delta));
          painel.corpo.querySelector(`[data-idx="${focoGrade}"]`)?.focus();
          return;
        }
        if (e.code === 'KeyE') { e.preventDefault(); plantarProximoLivre(); return; }
      }
      if (b.fase === 'conta' && nivel === 'aventura') {
        const botoes = [...painel.corpo.querySelectorAll('.mesa__resposta')];
        const passo = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.code];
        if (botoes.length && passo) {
          e.preventDefault();
          const i = botoes.indexOf(document.activeElement);
          botoes[(i + passo + botoes.length) % botoes.length].focus();
          return;
        }
      }
      const n = numeroDaTecla(e);
      if (n && teclas[n - 1]) { e.preventDefault(); teclas[n - 1](); }
    },
  };
}

// ------------------------------------------------------------------------------------------------- agua

const SIMBOLO_LATAO = Object.freeze({ garrafa: '●', lata: '▲', caixa: '■', pote: '◆' });

/** Gráfico de colunas sempre calculado da contagem real, com alternativa semântica acessível. */
function graficoDosLatoes(mascara) {
  const cont = contagemDoGrafico(mascara);
  const resumo = LATOES.map(l => `${l.nome}: ${cont[l.id]}`).join(', ');
  const colunas = LATOES.map((l) => {
    const qtd = cont[l.id];
    const pct = Math.round((qtd / 10) * 100);
    return el('div', { class: 'grafico-col' },
      el('b', { texto: String(qtd) }),
      el('span', { class: 'grafico-col__barra', 'aria-hidden': 'true' },
        el('i', { style: `height:${pct}%;background:${l.cor}` })),
      el('span', { class: 'grafico-col__sinal', style: `background:${l.cor}`, 'aria-hidden': 'true', texto: SIMBOLO_LATAO[l.simbolo] }),
      el('small', { texto: l.nome }));
  });
  return el('div', { class: 'agua-grafico', role: 'region', 'aria-label': `Gráfico da coleta (${cont.total} de ${TOTAL_OBJETOS_PRAIA}): ${resumo}` },
    el('div', { class: 'agua-grafico__topo' },
      el('b', { texto: `Total: ${cont.total} de ${TOTAL_OBJETOS_PRAIA}` })),
    el('div', { class: 'agua-grafico__colunas' }, ...colunas));
}

export function criarBrinquedoAgua({ nivel, dados, aoGuardar, aoConcluir, aoSair, tocar }) {
  const painel = criarPainelDaCasa('O que o mar trouxe', 'latoes', aoSair);
  let b = lerBrinquedoAgua(dados, nivel);
  let teclas = [];

  function mudar(novo, { som = null, manterFoco = false } = {}) {
    const guardar = novo !== b;
    b = novo;
    if (guardar) aoGuardar(guardarBrinquedoAgua(b));
    if (som) tocar(som);
    desenhar({ manterFoco });
  }

  function desenhar(opcoes = {}) {
    teclas = [];
    const cont = contagemDoGrafico(b.mascara);
    const graf = graficoDosLatoes(b.mascara);

    if (b.fase === 'separar') {
      const obj = proximoObjeto(b.mascara);
      teclas = LATOES.map(l => () => {
        const novo = escolherLatao(b, l.id);
        mudar(novo, { som: novo.mascara !== b.mascara ? 'acerto' : 'clique', manterFoco: true });
      });
      const onde = obj.onde === 'agua' ? 'Estava na água rasa e já veio para cá.' : 'Estava na areia.';
      painel.mostrar('O que o mar trouxe', [
        graf,
        el('div', { class: 'agua-objeto', role: 'status', 'aria-live': 'polite' },
          el('b', { texto: `${cont.total + 1} de ${TOTAL_OBJETOS_PRAIA}: ${obj.nome}` }),
          el('span', { texto: onde })),
        el('div', { class: 'agua-latoes' }, ...LATOES.map((l, i) =>
          el('button', {
            type: 'button',
            class: 'latao-btn',
            style: `--cor-latao:${l.cor}`,
            fazer: teclas[i],
          },
            el('span', { class: 'latao-btn__simbolo', 'aria-hidden': 'true', texto: SIMBOLO_LATAO[l.simbolo] }),
            el('b', { texto: l.nome }),
            tecla(l.tecla)))),
        dica(dicaDaAgua(b, nivel)),
      ], opcoes);
      return;
    }

    if (b.fase === 'grafico') {
      const q = perguntaAtualAgua(b, nivel);
      const responder = (valor) => {
        const novo = responderGraficoAgua(b, valor, nivel);
        mudar(novo, { som: novo.fase !== 'grafico' || novo.passo !== b.passo ? 'acerto' : 'clique', manterFoco: novo.fase === 'grafico' });
      };
      let entrada;
      if (q.tipo === 'numero') {
        entrada = digitar('A mais:', responder);
      } else if (q.tipo === 'parte') {
        teclas = OPCOES_PARTE.map(op => () => responder(op.id));
        entrada = el('div', { class: 'mesa__respostas' }, ...OPCOES_PARTE.map((op, i) =>
          el('button', { type: 'button', class: 'mesa__resposta', texto: op.texto, fazer: teclas[i] })));
      } else if (q.tipo === 'material') {
        teclas = q.opcoes.map(id => () => responder(id));
        entrada = el('div', { class: 'mesa__respostas' }, ...q.opcoes.map((id, i) => {
          const l = LATAO_POR_ID[id];
          return el('button', { type: 'button', class: 'mesa__resposta', texto: `${SIMBOLO_LATAO[l.simbolo]} ${l.nome}`, fazer: teclas[i] });
        }));
      } else {
        teclas = q.opcoes.map(n => () => responder(n));
        entrada = el('div', { class: 'mesa__respostas' }, ...q.opcoes.map((n, i) =>
          el('button', { type: 'button', class: 'mesa__resposta', texto: String(n), fazer: teclas[i] })));
      }
      painel.mostrar('Lendo o gráfico', [
        graf,
        paragrafo(q.texto),
        entrada,
        dica(dicaDaAgua(b, nivel)),
      ], opcoes);
      return;
    }

    painel.mostrar('Praia limpa!', [
      graf,
      paragrafo(FALAS_AGUA.reaproveitar),
      el('button', { type: 'button', class: 'botao-primario', texto: 'Fazer a casa!', fazer: aoConcluir }),
    ]);
  }
  desenhar();

  return {
    raiz: painel.raiz,
    atualizar() {},
    quadro: () => ({
      especie: 'agua',
      mascara: b.mascara,
      atual: b.fase === 'separar' ? (proximoObjeto(b.mascara)?.id ?? null) : null,
    }),
    tecla(e) {
      const botoes = [...painel.corpo.querySelectorAll('.mesa__resposta, .latao-btn')];
      const passo = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.code];
      if (botoes.length && passo) {
        e.preventDefault();
        const i = botoes.indexOf(document.activeElement);
        botoes[(i + passo + botoes.length) % botoes.length].focus();
        return;
      }
      const n = numeroDaTecla(e);
      if (n && teclas[n - 1]) { e.preventDefault(); teclas[n - 1](); }
    },
  };
}

// ------------------------------------------------------------------------------------------------- cristal

function criarSvgTabuleiroCristal(tab, rumos, traco, escolhido = null) {
  const ns = 'http://www.w3.org/2000/svg';
  const tam = tab.tamanho;
  const passo = 46;
  const margem = 28;
  const lado = tam * passo + margem * 2;
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${lado} ${lado}`);
  svg.setAttribute('class', 'cristal-svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', traco.iluminou ? 'A luz chegou na porta da gruta!' : 'Tabuleiro de cristais com o raio dourado');

  const mk = (tag, attrs) => {
    const node = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  };
  const cx = col => margem + (col + 0.5) * passo;
  const cy = lin => margem + (lin + 0.5) * passo;

  for (let l = 0; l < tam; l += 1) {
    for (let c = 0; c < tam; c += 1) {
      svg.append(mk('rect', {
        x: margem + c * passo, y: margem + l * passo, width: passo, height: passo,
        fill: (l + c) % 2 ? '#2b2438' : '#352c44', stroke: '#54466b', 'stroke-width': 1,
      }));
    }
  }
  const ent = mk('text', { x: 8, y: cy(tab.entradaLin) + 6, fill: '#ffe066', 'font-size': 18, 'font-weight': 'bold' });
  ent.textContent = '→';
  svg.append(ent);
  for (const [[c0, l0], [c1, l1]] of traco.segmentos) {
    svg.append(mk('line', {
      x1: cx(c0), y1: cy(l0), x2: cx(c1), y2: cy(l1),
      stroke: traco.iluminou ? '#fff394' : '#ffbf3b', 'stroke-width': 5, 'stroke-linecap': 'round',
    }));
  }
  for (const [c, l] of tab.pedras) {
    svg.append(mk('rect', {
      x: cx(c) - 13, y: cy(l) - 13, width: 26, height: 26, rx: 5,
      fill: '#756f7d', stroke: '#221d2b', 'stroke-width': 2,
    }));
  }
  const norte = mk('text', { x: lado / 2, y: 22, 'text-anchor': 'middle', fill: '#ff9d9d', 'font-size': 24, 'font-weight': 'bold' });
  norte.textContent = 'N';
  svg.append(norte);
  svg.append(mk('path', {
    d: `M${cx(tab.porta[0]) - 14} ${cy(tab.porta[1]) + 17}v-18a14 14 0 0 1 28 0v18z`,
    fill: traco.iluminou ? '#fff0a8' : '#4a3d5c', stroke: traco.iluminou ? '#ffbf3b' : '#e8dff5', 'stroke-width': 3,
  }));
  tab.cristais.forEach(([c, l], i) => {
    const r = RUMO_CRISTAL_POR_ID[rumos[i]] ?? RUMO_CRISTAL_POR_ID.L;
    const brilho = traco.atingidos.includes(i);
    // O número no meio e o bico do lado para onde a luz sai: cada um grande o bastante para ler.
    const giro = (Math.atan2(r.dx, -r.dy) * 180) / Math.PI;
    svg.append(mk('path', { d: 'M0 -28L9 -14H-9Z', transform: `translate(${cx(c)} ${cy(l)}) rotate(${giro})`, fill: '#fff' }));
    svg.append(mk('circle', {
      cx: cx(c), cy: cy(l), r: 17,
      fill: brilho ? '#7d3fc0' : '#4d3a63', stroke: i === escolhido ? '#ffd23f' : '#fff', 'stroke-width': i === escolhido ? 4 : 2,
    }));
    const t = mk('text', { x: cx(c), y: cy(l) + 8.5, 'text-anchor': 'middle', fill: '#fff', 'font-size': 24, 'font-weight': 'bold' });
    t.textContent = `${i + 1}`;
    svg.append(t);
  });
  return svg;
}

export function criarBrinquedoCristal({ nivel, dados, livre = false, aoGuardar, aoConcluir, aoSair, tocar }) {
  const painel = criarPainelDaCasa(livre ? 'Novo caminho da luz' : 'O caminho da luz', 'cristal', aoSair);
  painel.raiz.classList.add('casa-painel--alto');
  // Cada visita começa num caminho diferente.
  let sementeLivre = livre ? Math.floor(Math.random() * 100000) : 0;
  let tab = livre ? gerarTabuleiroLivre(sementeLivre) : tabuleiroDoNivel(nivel);
  let b = livre
    ? { f: 'alinhar', r: tab.cristais.map(() => 'L'), c: 0, e: 0, ultimoMotivo: '' }
    : lerBrinquedoCristal(dados, nivel);

  function mudar(novo, { som = null, chaveFoco = null } = {}) {
    const guardar = novo !== b;
    b = novo;
    if (!livre && guardar) aoGuardar(guardarBrinquedoCristal(b));
    if (som) tocar(som);
    desenhar({ chaveFoco });
  }

  function desenhar({ chaveFoco = null } = {}) {
    const traco = tracarRaio(tab, b.r);
    const ativo = b.c;
    const svg = criarSvgTabuleiroCristal(tab, b.r, traco, b.f === 'pronto' ? null : ativo);

    if (b.f === 'pronto') {
      const acoes = livre
        ? el('div', { class: 'cristal-acoes' },
          el('button', {
            type: 'button', class: 'botao-primario', texto: 'Novo caminho',
            fazer: () => {
              sementeLivre += 1;
              tab = gerarTabuleiroLivre(sementeLivre, tab);
              mudar({ f: 'alinhar', r: tab.cristais.map(() => 'L'), c: 0, e: 0, ultimoMotivo: '' }, { som: 'clique' });
            },
          }))
        : el('button', { type: 'button', class: 'botao-primario', texto: 'Levar a luz para a gruta!', fazer: aoConcluir });
      painel.mostrar('A luz chegou!', [
        svg,
        paragrafo(livre ? 'Caminho novo resolvido! Quer tentar outro?' : 'Todos os cristais levaram a luz do Sol até a porta da gruta!'),
        acoes,
      ]);
      return;
    }

    const botoesCristais = el('div', { class: 'cristal-lista' }, ...tab.cristais.map((_, i) =>
      el('button', {
        type: 'button',
        class: `aviso-botao${i === ativo ? ' cristal-btn--ativo' : ''}`,
        'aria-pressed': i === ativo ? 'true' : 'false',
        'data-foco': `c-${i}`,
        'aria-label': `Cristal ${i + 1}, virado para o ${RUMO_CRISTAL_POR_ID[b.r[i]]?.nome ?? 'Leste'}`,
        texto: `${i + 1} ${RUMO_CRISTAL_POR_ID[b.r[i]]?.seta ?? '→'}`,
        fazer: () => mudar(escolherCristal(b, i, tab), { som: 'clique', chaveFoco: `c-${i}` }),
      })));

    const botoesRumos = el('div', { class: 'cristal-rumos' }, ...RUMOS_CRISTAL.map(r =>
      el('button', {
        type: 'button',
        class: `cristal-rumo${b.r[ativo] === r.id ? ' cristal-rumo--ativo' : ''}`,
        'aria-pressed': b.r[ativo] === r.id ? 'true' : 'false',
        'aria-label': `Cristal ${ativo + 1}: ${r.nome}`,
        'data-foco': `r-${r.id}`,
        fazer: () => {
          const novo = definirRumoCristal(b, ativo, r.id, tab);
          mudar(novo, { som: novo.f === 'pronto' ? 'acerto' : 'clique', chaveFoco: `r-${r.id}` });
        },
      }, el('span', { texto: r.seta }), el('b', { texto: r.id }))));

    // A dica já conta o que aconteceu com o raio: as duas juntas não cabiam na tela.
    const ajuda = dicaDoCristal(b, traco, nivel);
    const textoStatus = traco.iluminou
      ? 'A luz chegou na porta! Falta passar por todos os cristais.'
      : (traco.motivo === 'pedra' ? 'O raio bateu numa pedra.' : (traco.motivo === 'volta' ? 'O raio ficou dando voltas.' : 'O raio saiu do quadro.'));

    painel.mostrar(livre ? 'Novo caminho da luz' : 'O caminho da luz', [
      svg,
      ajuda ? null : paragrafo(textoStatus, 'casa-nota'),
      botoesCristais,
      botoesRumos,
      el('p', { class: 'casa-nota' }, tecla('1'), `–${tab.cristais.length} escolhe · `, tecla('←'), ' ', tecla('→'), ' gira'),
      dica(ajuda),
    ]);

    if (chaveFoco) {
      painel.corpo.querySelector(`[data-foco="${chaveFoco}"]`)?.focus();
    }
  }
  desenhar();
  let ultimoQuadro = null;

  return {
    raiz: painel.raiz,
    atualizar() {},
    quadro() {
      if (ultimoQuadro?.b !== b || ultimoQuadro.tabuleiro !== tab) {
        const { segmentos, atingidos } = tracarRaio(tab, b.r);
        ultimoQuadro = { especie: 'cristal', b, tabuleiro: tab, rumos: b.r, segmentos, atingidos, iluminou: b.f === 'pronto' };
      }
      return ultimoQuadro;
    },
    tecla(e) {
      if (b.f === 'pronto') return;
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
        const novo = girarCristal(b, e.code === 'ArrowRight' ? 1 : -1, tab);
        mudar(novo, { som: novo.f === 'pronto' ? 'acerto' : 'clique', chaveFoco: `c-${novo.c}` });
        return;
      }
      const n = numeroDaTecla(e);
      if (n && Number(n) >= 1 && Number(n) <= tab.cristais.length) {
        e.preventDefault();
        const i = Number(n) - 1;
        mudar(escolherCristal(b, i, tab), { som: 'clique', chaveFoco: `c-${i}` });
      }
    },
  };
}

export function criarPainelPeriscopio({ aoSair, tocar }) {
  const painel = criarPainelDaCasa('Periscópio da gruta', 'periscopio', aoSair);
  painel.raiz.classList.add('casa-painel--periscopio');
  let angulo = 0;
  // Ângulo 0 olha para o sul; positivo, para o leste (a esquerda de quem olha para o sul).
  const rumo = () => RUMOS_CRISTAL[((Math.round(4 - angulo / (Math.PI / 4)) % 8) + 8) % 8].nome.toLowerCase();
  const onde = el('p', { class: 'periscopio-rumo', role: 'status', texto: 'Você está olhando para o sul.' });
  const mover = (delta) => {
    angulo = Math.max(-PERISCOPIO_ANGULO_MAX, Math.min(PERISCOPIO_ANGULO_MAX, angulo + delta));
    onde.textContent = `Você está olhando para o ${rumo()}.`;
    tocar('clique');
  };
  painel.mostrar('Periscópio da gruta', [
    paragrafo(FALAS_CRISTAL.periscopio),
    el('div', { class: 'periscopio-acoes' },
      el('button', { type: 'button', class: 'aviso-botao', texto: '← Esquerda', fazer: () => mover(0.25) }),
      el('button', { type: 'button', class: 'aviso-botao', texto: 'Direita →', fazer: () => mover(-0.25) })),
    onde,
    paragrafo('Use as setas ou os botões para espiar por cima do paredão.', 'casa-nota'),
  ]);
  return {
    raiz: painel.raiz,
    atualizar() {},
    quadro: () => ({ especie: 'periscopio', angulo }),
    tecla(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); mover(0.25); }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); mover(-0.25); }
    },
  };
}

// ------------------------------------------------------------------------------------------------- lua

/** “3 palitos”, “4 palitos e meio”. */
const contaDosPalitos = p => `${Math.floor(p)} ${Math.floor(p) === 1 ? 'palito' : 'palitos'}${p % 1 ? ' e meio' : ''}`;
/** Os 4 palitos e meio, em pé, para contar também no painel; os do céu ficam na cena. */
function desenhoDosPalitos(postos) {
  return [1, 2, 3, 4, PALITOS_DO_SUL].map(n => el('i', { class: `lua-palito${n % 1 ? ' lua-palito--meio' : ''}${postos >= n ? ' lua-palito--posto' : ''}` }));
}

export function criarBrinquedoLua({ nivel, dados, aoGuardar, aoConcluir, aoSair, tocar }) {
  const painel = criarPainelDaCasa('O observatório', 'luneta', aoSair);
  const cfgFoto = FOTO_POR_NIVEL[nivel] ?? FOTO_POR_NIVEL.aventura;
  let b = lerBrinquedoLua(dados, nivel);
  let barraFoto = null;
  let relogioFoto = null;
  let teclas = [];

  function mudar(novo, { som = null, manterFoco = false } = {}) {
    const guardar = novo !== b;
    b = novo;
    if (guardar) aoGuardar(guardarBrinquedoLua(b));
    if (som) tocar(som);
    desenhar({ manterFoco });
  }

  function desenhar(opcoes = {}) {
    teclas = [];
    barraFoto = null;
    relogioFoto = null;

    if (b.f === 'montar') {
      painel.mostrar('Montar a luneta', [
        paragrafo(FALAS_LUA.montar),
        el('button', { type: 'button', class: 'botao-primario', texto: 'Encaixar o cristal polido', fazer: () => mudar(montarCristalNaLuneta(b), { som: 'acerto' }) }),
      ]);
      return;
    }

    if (b.f === 'sul') {
      const botoes = [];
      if (nivel !== 'passeio') {
        botoes.push(el('button', {
          type: 'button', class: 'aviso-botao', texto: rotuloDoPalito(b),
          fazer: () => mudar(porPalito(b), { som: 'clique', manterFoco: true }),
        }));
      }
      if (nivel === 'desafio') {
        botoes.push(el('div', { class: 'lua-mira-acoes' },
          el('button', { type: 'button', class: 'aviso-botao', 'aria-label': 'Mover a marca para a esquerda', texto: '← Marca', fazer: () => mudar(moverMiraSul(b, -4), { som: 'clique', manterFoco: true }) }),
          el('button', { type: 'button', class: 'aviso-botao', 'aria-label': 'Mover a marca para a direita', texto: 'Marca →', fazer: () => mudar(moverMiraSul(b, 4), { som: 'clique', manterFoco: true }) })));
      }
      painel.mostrar('Achar o sul sem bússola', [
        el('p', { class: 'lua-palitos', role: 'img', 'aria-label': `Palitos postos no céu: ${contaDosPalitos(b.p)}` }, ...desenhoDosPalitos(b.p)),
        paragrafo(FALAS_LUA.sul, 'casa-nota'),
        ...botoes,
        el('button', {
          type: 'button', class: 'botao-primario', texto: 'Marcar o sul!',
          fazer: () => {
            const novo = confirmarSul(b, nivel);
            mudar(novo, { som: novo.f === 'comparar' ? 'acerto' : 'clique', manterFoco: novo.f === 'sul' });
          },
        }),
        dica(dicaDaLua(b, nivel)),
      ], opcoes);
      return;
    }

    if (b.f === 'comparar') {
      painel.mostrar('A bússola voltou!', [
        paragrafo(FALAS_LUA.comparar),
        el('button', { type: 'button', class: 'botao-primario', texto: 'Fazer a foto das estrelas', fazer: () => mudar(continuarAposComparar(b), { som: 'clique' }) }),
      ]);
      return;
    }

    if (b.f === 'foto') {
      barraFoto = el('i', { style: `width:${Math.round((b.t / TEMPO_EXPOSICAO_FOTO) * 100)}%` });
      relogioFoto = el('b', { texto: `${Math.ceil(TEMPO_EXPOSICAO_FOTO - b.t)} s` });
      painel.mostrar('A foto das estrelas', [
        paragrafo(`Luneta aberta ${cfgFoto.rotulo}. Olhe para o céu!`),
        el('div', { class: 'casa-relogio' }, relogioFoto, el('span', { texto: 'tempo da foto' })),
        el('span', { class: 'placa-barra', role: 'img', 'aria-label': 'Foto das estrelas em andamento' }, barraFoto),
      ]);
      return;
    }

    if (b.f === 'pergunta') {
      const explica = paragrafo('Quem gira somos nós! A Terra dá uma volta inteira em 24 horas.', 'casa-nota');
      if (nivel === 'passeio') {
        painel.mostrar('Quanto do dia?', [
          explica,
          paragrafo(`A foto durou ${cfgFoto.rotulo}: ${cfgFoto.duracao} horas — exatamente a metade de um dia de 24 horas!`),
          el('button', { type: 'button', class: 'botao-primario', texto: 'Entendi!', fazer: () => mudar(responderParteDia(b, cfgFoto.parte, nivel), { som: 'acerto' }) }),
        ]);
        return;
      }
      if (b.s === 'horas') {
        painel.mostrar('Quantas horas durou?', [
          explica,
          paragrafo(`A foto foi ${cfgFoto.rotulo}. Quantas horas ela ficou aberta?`),
          digitar('Horas:', texto => mudar(responderHorasFoto(b, texto, nivel), { som: 'clique' })),
          dica(dicaDaLua(b, nivel)),
        ]);
        return;
      }
      teclas = OPCOES_PARTE_DIA.map(op => () => {
        const novo = responderParteDia(b, op.id, nivel);
        mudar(novo, { som: novo.f === 'pronto' ? 'acerto' : 'clique', manterFoco: novo.f === 'pergunta' });
      });
      painel.mostrar('Que parte do dia?', [
        explica,
        paragrafo(`Uma foto de ${cfgFoto.duracao} horas é que parte do dia de 24 horas?`),
        el('div', { class: 'mesa__respostas' }, ...OPCOES_PARTE_DIA.map((op, i) =>
          el('button', { type: 'button', class: 'mesa__resposta', texto: op.texto, fazer: teclas[i] }))),
        dica(dicaDaLua(b, nivel)),
      ], opcoes);
      return;
    }

    painel.mostrar('Foto pronta!', [
      paragrafo('Os arcos ficaram lindos no céu! Agora falta apagar o lampião da obra, para o céu ficar bem escuro.'),
      el('button', { type: 'button', class: 'botao-primario', texto: 'Voltar para o terraço', fazer: aoConcluir }),
    ]);
  }
  desenhar();

  return {
    raiz: painel.raiz,
    escondeBussola: () => escondeBussolaNoBrinquedoLua(b),
    atualizar(dt) {
      if (b.f !== 'foto') return;
      const antes = b.f;
      b = avancarFotoEstrelas(b, dt);
      if (barraFoto) barraFoto.style.width = `${Math.round((b.t / TEMPO_EXPOSICAO_FOTO) * 100)}%`;
      if (relogioFoto) relogioFoto.textContent = `${Math.max(0, Math.ceil(TEMPO_EXPOSICAO_FOTO - b.t))} s`;
      if (b.f !== antes) {
        aoGuardar(guardarBrinquedoLua(b));
        tocar('acerto');
        desenhar();
      }
    },
    quadro: () => ({
      especie: 'lua',
      mostrarArcos: b.f === 'foto' || b.f === 'pergunta' || b.f === 'pronto',
      duracaoHoras: cfgFoto.duracao,
      progressoFoto: b.f === 'foto' ? b.t / TEMPO_EXPOSICAO_FOTO : 1,
      paraOSul: b.f === 'comparar',
      guia: ['sul', 'comparar'].includes(b.f) ? {
        palitos: b.f === 'comparar' ? PALITOS_DO_SUL : b.p,
        marcas: nivel === 'passeio' && b.f === 'sul',
        // No Desafio, quem desce os olhos até o horizonte é ela.
        descida: b.f === 'comparar' || nivel !== 'desafio',
        marca: b.f === 'comparar' ? 180 : (nivel === 'desafio' ? b.m : null),
      } : null,
    }),
    tecla(e) {
      if (b.f === 'sul' && nivel === 'desafio') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); mudar(moverMiraSul(b, -4), { som: 'clique', manterFoco: true }); }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); mudar(moverMiraSul(b, 4), { som: 'clique', manterFoco: true }); }
      }
      const n = numeroDaTecla(e);
      if (n && teclas[n - 1]) { e.preventDefault(); teclas[n - 1](); }
    },
  };
}

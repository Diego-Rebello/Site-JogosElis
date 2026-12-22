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

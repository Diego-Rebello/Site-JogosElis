// parte2-telas.js — telas novas da Parte 2 em DOM (fica no pedaço expansao.js).

import { ENTRADA_POR_ID } from './dados.js';
import {
  CADEIA, CADEIA_DESAFIO, CAPINZAL, CASA_DOS_BICHOS, FAIXA_DOS_CORAIS, LUGARES_DO_FRIO,
  TEMPERATURA_DA_CASINHA,
} from './ilha-parte2.js';
import { quadradoDe } from './mundo.js';
import {
  CASA_BEIJA_FLOR, FALAS_PARTE_2, diaDaProximaLuaCheia, leituraProfundimetro, leituraTermometroFrio,
  opcoesLuaCheia,
} from './parte2.js';
import { faseDaLua } from './tempo.js';
import { tocar } from '../../shared/sons.js';

const FUNDO_ESCALA_PROF = 10;

let elProf = null;
let elProfFaixa = null;
let elProfPonteiro = null;
let elProfLeitura = null;
let elProfOnde = null;
let elProfAlvo = null;

// ---- Perguntas da Parte 2 (Cap. 5 Sol, Cap. 6 Frio, Cap. 7 Lua) ----
const PERGUNTA_SOL_OPCOES = [
  ['sol', 'sol', 'Do Sol'],
  ['chuva', 'gota', 'Da chuva'],
  ['terra', 'ilha', 'Da terra'],
];
const PERGUNTA_FRIO_OPCOES = [
  ['praia', 'ilha', 'Na praia'],
  ['norte', 'sol', 'Encosta do sol'],
  ['tubo', 'cristal', 'Tubo de lava'],
  ['sul', 'floco', 'Encosta da sombra'],
];

const SVG_NS = 'http://www.w3.org/2000/svg';

let elPergunta = null;
let elPerguntaImg = null;
let elPerguntaSpeaker = null;
let elPerguntaCorpoTexto = null;
let elPerguntaSmall = null;
let elPerguntaRow = null;
let botoesPergunta = [];
let focoPerguntaIdx = 0;
let cbAcaoParte2 = null;
let perguntaAberta = false;
let assinaturaPergunta = '';
let dormirLuaDispensado = false;

let elFaixaLua = null;
let elFaixaLuaTitulo = null;
let elFaixaLuaDias = null;
let assinaturaFaixaLua = '';

function sincronizarFocoPergunta() {
  botoesPergunta.forEach((b, i) => {
    b.classList.toggle('aviso-botao--foco', i === focoPerguntaIdx);
  });
}

function garantirPerguntaParte2(hudRaiz) {
  if (elPergunta && elPergunta.parentElement === hudRaiz) return elPergunta;
  elPergunta = document.createElement('div');
  elPergunta.id = 'hud-pergunta-parte2';
  elPergunta.className = 'hud-coruja-conversa painel conversa-amigo pergunta';
  elPergunta.dataset.ref = 'balao';
  elPergunta.setAttribute('role', 'dialog');
  elPergunta.hidden = true;

  elPerguntaImg = document.createElement('img');
  elPerguntaImg.alt = '';

  const corpo = document.createElement('div');
  corpo.className = 'hud-coruja-conversa__corpo';

  const p = document.createElement('p');
  elPerguntaSpeaker = document.createElement('b');
  elPerguntaCorpoTexto = document.createTextNode('');
  elPerguntaSmall = document.createElement('small');
  p.append(elPerguntaSpeaker, elPerguntaCorpoTexto, ' ', elPerguntaSmall);

  elPerguntaRow = document.createElement('div');
  elPerguntaRow.className = 'pergunta__botoes';

  corpo.append(p, elPerguntaRow);
  elPergunta.append(elPerguntaImg, corpo);
  hudRaiz.append(elPergunta);
  return elPergunta;
}

export function perguntaParte2Aberta() {
  return perguntaAberta;
}

export function tratarTeclaParte2(e) {
  if (!perguntaAberta || botoesPergunta.length === 0) return false;
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    const delta = e.code === 'ArrowRight' ? 1 : -1;
    focoPerguntaIdx = (focoPerguntaIdx + delta + botoesPergunta.length) % botoesPergunta.length;
    sincronizarFocoPergunta();
    botoesPergunta[focoPerguntaIdx]?.focus();
    tocar('clique');
    return true;
  }
  if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    const btn = botoesPergunta[focoPerguntaIdx] ?? botoesPergunta[0];
    if (btn) btn.click();
    return true;
  }
  return false;
}

function criarSvgFaseLua(f) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('width', '40');
  svg.setAttribute('height', '40');
  svg.setAttribute('aria-hidden', 'true');
  const disco = document.createElementNS(SVG_NS, 'circle');
  disco.setAttribute('cx', '32');
  disco.setAttribute('cy', '32');
  disco.setAttribute('r', '26');
  disco.setAttribute('fill', '#21294b');
  disco.setAttribute('stroke', '#8da0d8');
  disco.setAttribute('stroke-width', '2.5');
  svg.append(disco);
  if (f === 1 || f === 3) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', f === 1 ? 'M 32 7 A 25 25 0 0 0 32 57 Z' : 'M 32 7 A 25 25 0 0 1 32 57 Z');
    path.setAttribute('fill', '#fff0b3');
    svg.append(path);
  } else if (f === 2) {
    const circ = document.createElementNS(SVG_NS, 'circle');
    circ.setAttribute('cx', '32');
    circ.setAttribute('cy', '32');
    circ.setAttribute('r', '25');
    circ.setAttribute('fill', '#fff0b3');
    svg.append(circ);
  }
  return svg;
}

function garantirFaixaLua(hudRaiz) {
  if (elFaixaLua && elFaixaLua.parentElement === hudRaiz) return elFaixaLua;
  elFaixaLua = document.createElement('section');
  elFaixaLua.id = 'hud-faixa-lua';
  elFaixaLua.className = 'faixa-lua painel';
  elFaixaLua.dataset.ref = 'faixa-lua';
  elFaixaLua.setAttribute('aria-label', 'As próximas noites');
  elFaixaLua.hidden = true;

  elFaixaLuaTitulo = document.createElement('h3');
  elFaixaLuaTitulo.className = 'faixa-lua__titulo';
  elFaixaLuaDias = document.createElement('ol');
  elFaixaLuaDias.className = 'faixa-lua__dias';

  elFaixaLua.append(elFaixaLuaTitulo, elFaixaLuaDias);
  hudRaiz.append(elFaixaLua);
  return elFaixaLua;
}

function atualizarFaixaLuaHud(hudRaiz, { ativa, hoje, cheia, nivel }) {
  if (!ativa && !elFaixaLua) return;
  const faixa = garantirFaixaLua(hudRaiz);
  faixa.hidden = !ativa;
  if (!ativa) {
    assinaturaFaixaLua = '';
    return;
  }
  const ass = `${hoje}|${cheia}|${nivel}`;
  if (ass === assinaturaFaixaLua) return;
  assinaturaFaixaLua = ass;

  elFaixaLuaTitulo.textContent = `Calendário da Lua · hoje é o dia ${hoje}`;
  const passeio = nivel === 'passeio';
  const desafio = nivel === 'desafio';
  const itens = Array.from({ length: 8 }, (_, i) => {
    const d = hoje + i;
    const li = document.createElement('li');
    li.className = 'faixa-lua__dia';
    if (d === hoje) li.classList.add('faixa-lua__dia--hoje');
    if (passeio && d === cheia) li.classList.add('faixa-lua__dia--cheia');
    const num = document.createElement('span');
    num.className = 'faixa-lua__num';
    num.textContent = d === hoje ? 'hoje' : `dia ${d}`;
    li.append(num);
    if (!desafio) {
      li.append(criarSvgFaseLua(faseDaLua(d)));
    } else {
      const vazio = document.createElement('span');
      vazio.className = 'faixa-lua__vazio';
      vazio.textContent = '?';
      li.append(vazio);
    }
    return li;
  });
  elFaixaLuaDias.replaceChildren(...itens);
}

function configurarBalaoPergunta(hudRaiz, { tipo, figura, falante, ariaLabel, texto, subtexto = '', opcoes, forcada = false }) {
  const box = garantirPerguntaParte2(hudRaiz);
  box.hidden = false;
  box.setAttribute('aria-label', ariaLabel);

  const ass = `${tipo}|${falante}|${opcoes.map(o => o[0]).join(',')}`;
  if (ass !== assinaturaPergunta) {
    assinaturaPergunta = ass;
    elPerguntaImg.src = `/figuras/dragoes/${figura}.svg`;
    elPerguntaSpeaker.textContent = `${falante}: `;
    botoesPergunta = opcoes.map(([valor, fig, rotulo], idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'aviso-botao pergunta__botao';
      btn.dataset.valor = valor;
      if (fig) {
        const ic = document.createElement('img');
        ic.src = `/figuras/dragoes/${fig}.svg`;
        ic.alt = '';
        btn.append(ic);
      }
      btn.append(document.createTextNode(rotulo));
      btn.addEventListener('click', () => {
        focoPerguntaIdx = idx;
        sincronizarFocoPergunta();
        if (tipo === 'dormir-lua' && valor === 'agora-nao') {
          dormirLuaDispensado = true;
          return;
        }
        cbAcaoParte2?.(tipo, valor);
      });
      return btn;
    });
    elPerguntaRow.replaceChildren(...botoesPergunta);
    focoPerguntaIdx = 0;
  }
  elPerguntaCorpoTexto.textContent = texto;
  if (elPerguntaSmall) {
    elPerguntaSmall.hidden = !subtexto;
    elPerguntaSmall.textContent = subtexto;
  }
  if (forcada) {
    botoesPergunta.forEach(b => b.classList.remove('aviso-botao--foco'));
  } else {
    sincronizarFocoPergunta();
  }
}

function atualizarPerguntaParte2(hudRaiz, estado, opts = {}) {
  cbAcaoParte2 = opts.aoAcaoParte2 ?? (opts.aoResponderPerguntaSol ? (_t, v) => opts.aoResponderPerguntaSol(v) : null);
  const p2 = estado?.ilhaNova?.parte2;
  const telaDev = opts.telaDev || '';
  const forcadaSol = Boolean(opts.perguntaSolForcada) || telaDev === 'pergunta-sol';
  const forcadaLua = telaDev === 'lua-cheia';
  const ativaSol = forcadaSol || (!telaDev && p2?.capitulo === 5 && p2?.etapa === 'pergunta');
  const ativaFrio = !ativaSol && !forcadaLua && !telaDev && p2?.capitulo === 6 && p2?.etapa === 'medir'
    && Boolean(p2?.dados?.perguntaFrio) && estado?.companhia === 'gelo';
  const ativaLua = forcadaLua || (!telaDev && p2?.capitulo === 7 && p2?.etapa === 'pergunta');
  if (p2?.capitulo !== 7 || p2?.etapa !== 'dormir') dormirLuaDispensado = false;
  const ativaDormirLua = !ativaLua && !telaDev && !dormirLuaDispensado && p2?.capitulo === 7 && p2?.etapa === 'dormir';

  const nivel = estado?.nivel ?? 'aventura';
  const hoje = forcadaLua
    ? (opts.valorDev ? Math.max(1, Math.floor(Number(opts.valorDev))) : 12)
    : Math.max(1, Math.floor(estado?.relogio?.dia ?? 1));
  const cheia = diaDaProximaLuaCheia(hoje);
  atualizarFaixaLuaHud(hudRaiz, { ativa: ativaLua, hoje, cheia, nivel });

  perguntaAberta = ativaSol || ativaFrio || ativaLua || ativaDormirLua;
  if (!perguntaAberta) {
    if (elPergunta) elPergunta.hidden = true;
    assinaturaPergunta = '';
    return;
  }

  if (ativaSol) {
    const erro = !forcadaSol && Boolean(p2?.dados?.erroPergunta);
    configurarBalaoPergunta(hudRaiz, {
      tipo: 'pergunta-sol',
      figura: 'coruja',
      falante: 'Coruja',
      ariaLabel: 'Pergunta da Coruja',
      texto: erro
        ? FALAS_PARTE_2.cap5PerguntaErrada
        : 'O capim não come nada… Então de onde ele tira energia para crescer?',
      opcoes: PERGUNTA_SOL_OPCOES,
      forcada: forcadaSol,
    });
  } else if (ativaFrio) {
    const erro = Boolean(p2?.dados?.erroFrio);
    configurarBalaoPergunta(hudRaiz, {
      tipo: 'pergunta-frio',
      figura: 'floco',
      falante: 'Dragão-gelo',
      ariaLabel: 'Pergunta do dragão-gelo',
      texto: erro ? FALAS_PARTE_2.cap6MaisFrioErrado : 'Qual foi o lugar mais frio?',
      opcoes: PERGUNTA_FRIO_OPCOES,
    });
  } else if (ativaLua) {
    const erro = !forcadaLua && Boolean(p2?.dados?.erroLua);
    const anotada = Math.max(1, cheia - 8);
    const dica = nivel === 'desafio'
      ? `No caderno: Lua cheia no dia ${anotada}. Cada fase dura 2 dias.`
      : 'Cada fase da Lua dura 2 dias.';
    const opcoes = opcoesLuaCheia(hoje).map(d => [String(d), null, `Dia ${d}`]);
    configurarBalaoPergunta(hudRaiz, {
      tipo: 'pergunta-lua',
      figura: 'lua',
      falante: 'Dragão-lua',
      ariaLabel: 'Pergunta do dragão-lua',
      texto: erro ? FALAS_PARTE_2.cap7PerguntaErrada : 'O meu ovo só choca em noite de Lua cheia. Em que dia vai ser?',
      subtexto: erro ? '' : dica,
      opcoes,
      forcada: forcadaLua,
    });
  } else if (ativaDormirLua) {
    configurarBalaoPergunta(hudRaiz, {
      tipo: 'dormir-lua',
      figura: 'lua',
      falante: 'Dragão-lua',
      ariaLabel: 'Dormir até a Lua cheia',
      texto: 'Pronto! Quer descansar até a noite da Lua cheia?',
      opcoes: [
        ['1', 'lua-cheia', 'Dormir até a noite da Lua cheia'],
        ['agora-nao', null, 'Agora não'],
      ],
    });
  }
}

function garantirProfundimetro(hudRaiz) {
  if (elProf && elProf.parentElement === hudRaiz) return elProf;
  elProf = document.createElement('aside');
  elProf.id = 'hud-profundimetro';
  elProf.className = 'termometro profundimetro painel';
  elProf.hidden = true;

  const titulo = document.createElement('div');
  titulo.className = 'termometro__titulo';
  titulo.textContent = 'Profundidade';

  const corpo = document.createElement('div');
  corpo.className = 'profundimetro__corpo';

  const agua = document.createElement('div');
  agua.className = 'profundimetro__agua';

  elProfFaixa = document.createElement('span');
  elProfFaixa.className = 'profundimetro__faixa';
  elProfFaixa.hidden = true;

  const sup = document.createElement('span');
  sup.className = 'profundimetro__superficie';

  elProfPonteiro = document.createElement('span');
  elProfPonteiro.className = 'profundimetro__ponteiro';

  agua.append(elProfFaixa, sup, elProfPonteiro);

  const escala = document.createElement('div');
  escala.className = 'profundimetro__escala';
  escala.setAttribute('aria-hidden', 'true');
  for (const m of [0, 2, 4, 6, 8, 10]) {
    const marca = document.createElement('span');
    marca.className = 'profundimetro__marca';
    marca.style.top = `${(m / FUNDO_ESCALA_PROF) * 100}%`;
    marca.textContent = String(m);
    escala.append(marca);
  }

  corpo.append(agua, escala);

  elProfLeitura = document.createElement('div');
  elProfLeitura.className = 'termometro__leitura';

  elProfOnde = document.createElement('div');
  elProfOnde.className = 'termometro__onde';

  const alvo = document.createElement('div');
  alvo.className = 'termometro__alvo';
  alvo.append('Os corais:', document.createElement('br'));
  elProfAlvo = document.createElement('b');
  alvo.append(elProfAlvo);

  elProf.append(titulo, corpo, elProfLeitura, elProfOnde, alvo);
  hudRaiz.append(elProf);
  return elProf;
}

// ---- Termômetro do frio + anotações (Cap. 6) ----
const ESCALA_FRIO = [-10, 40];
let elTermFrio = null;
let elTermFrioLiquido = null;
let elTermFrioBulbo = null;
let elTermFrioLeitura = null;
let elTermFrioOnde = null;
let elAnotFrio = null;
let elAnotFrioTabela = null;
let assinaturaAnotFrio = '';

function garantirTermometroFrio(hudRaiz) {
  if (elTermFrio && elTermFrio.parentElement === hudRaiz) return;
  elTermFrio = document.createElement('aside');
  elTermFrio.id = 'hud-termometro-frio';
  elTermFrio.className = 'termometro painel';
  elTermFrio.dataset.ref = 'termometro';
  elTermFrio.hidden = true;

  const titulo = document.createElement('div');
  titulo.className = 'termometro__titulo';
  titulo.textContent = 'Termômetro';

  const corpo = document.createElement('div');
  corpo.className = 'termometro__corpo';

  const tubo = document.createElement('div');
  tubo.className = 'termometro__tubo';
  elTermFrioLiquido = document.createElement('span');
  elTermFrioLiquido.className = 'termometro__liquido';
  tubo.append(elTermFrioLiquido);

  elTermFrioBulbo = document.createElement('span');
  elTermFrioBulbo.className = 'termometro__bulbo';

  const escala = document.createElement('div');
  escala.className = 'termometro__escala';
  escala.setAttribute('aria-hidden', 'true');
  const pct = t => ((t - ESCALA_FRIO[0]) / (ESCALA_FRIO[1] - ESCALA_FRIO[0])) * 100;
  for (const t of [-10, 0, 10, 20, 30, 40]) {
    const m = document.createElement('span');
    m.className = 'termometro__marca';
    m.style.bottom = `${pct(t)}%`;
    m.textContent = String(t);
    escala.append(m);
  }
  corpo.append(tubo, elTermFrioBulbo, escala);

  elTermFrioLeitura = document.createElement('div');
  elTermFrioLeitura.className = 'termometro__leitura';

  elTermFrioOnde = document.createElement('div');
  elTermFrioOnde.className = 'termometro__onde';

  const alvo = document.createElement('div');
  alvo.className = 'termometro__alvo';
  const bAlvo = document.createElement('b');
  bAlvo.textContent = 'uns 4 °C';
  alvo.append('O ovo do gelo:', document.createElement('br'), bAlvo);

  elTermFrio.append(titulo, corpo, elTermFrioLeitura, elTermFrioOnde, alvo);

  elAnotFrio = document.createElement('aside');
  elAnotFrio.id = 'hud-anotacoes-frio';
  elAnotFrio.className = 'anotacoes painel';
  elAnotFrio.dataset.ref = 'anotacoes';
  elAnotFrio.hidden = true;

  const titAnot = document.createElement('div');
  titAnot.className = 'anotacoes__titulo';
  titAnot.textContent = 'O que eu medi (°C)';

  elAnotFrioTabela = document.createElement('table');
  elAnotFrioTabela.className = 'anotacoes__tabela';
  elAnotFrio.append(titAnot, elAnotFrioTabela);

  hudRaiz.append(elTermFrio, elAnotFrio);
}

function atualizarTermometroFrioHud(hudRaiz, estado, opts = {}) {
  const forcado = opts.telaDev === 'termometro-frio' || Boolean(opts.termometroFrioForcado);
  const info = leituraTermometroFrio(estado);
  const ativo = forcado || info.ativo;

  if (!ativo && !elTermFrio) return;
  garantirTermometroFrio(hudRaiz);
  elTermFrio.hidden = !ativo;
  elAnotFrio.hidden = !ativo;
  if (!ativo) {
    assinaturaAnotFrio = '';
    return;
  }

  const nivel = estado?.nivel ?? 'aventura';
  const comCor = nivel === 'passeio';
  const temp = forcado
    ? (opts.valorDev ?? opts.temperaturaForcada ?? TEMPERATURA_DA_CASINHA)
    : info.temperatura;
  const temLeitura = temp !== null && temp !== undefined && Number.isFinite(temp);
  const pct = t => Math.max(0, Math.min(100, ((t - ESCALA_FRIO[0]) / (ESCALA_FRIO[1] - ESCALA_FRIO[0])) * 100));
  const cor = comCor && temLeitura ? (temp <= 6 ? '#4a90d9' : '#f08a24') : '#e8504a';

  elTermFrioLiquido.style.height = `${temLeitura ? pct(temp) : 4}%`;
  elTermFrioLiquido.style.background = cor;
  elTermFrioBulbo.style.background = cor;
  elTermFrioLeitura.textContent = temLeitura ? `${Math.round(temp)} °C` : '—';
  elTermFrioLeitura.style.color = comCor && temLeitura ? cor : '';
  elTermFrioOnde.textContent = forcado ? 'dentro da casinha' : info.onde;
  elTermFrio.setAttribute('aria-label', `Termômetro: ${temLeitura ? `${Math.round(temp)} graus` : info.onde}`);

  const p2 = estado?.ilhaNova?.parte2;
  const medidas = p2?.medidas ?? [];
  const ass = `${nivel}|${forcado ? 1 : 0}|${medidas.map(m => `${m.lugar}:${m.hora}:${m.c}`).join(',')}`;
  if (ass !== assinaturaAnotFrio) {
    assinaturaAnotFrio = ass;
    const comNoite = nivel !== 'passeio';
    const lugares = nivel === 'passeio'
      ? LUGARES_DO_FRIO.filter(l => l.id === 'praia' || l.id === 'sul')
      : LUGARES_DO_FRIO;
    const mapa = new Map(medidas.map(m => [`${m.lugar}:${m.hora}`, m.c]));

    const thead = document.createElement('thead');
    const trH = document.createElement('tr');
    const th0 = document.createElement('th');
    const thDia = document.createElement('th');
    thDia.textContent = 'dia';
    trH.append(th0, thDia);
    if (comNoite) {
      const thNoite = document.createElement('th');
      thNoite.textContent = 'noite';
      trH.append(thNoite);
    }
    thead.append(trH);

    const tbody = document.createElement('tbody');
    for (const l of lugares) {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.textContent = l.nome;
      const tdDia = document.createElement('td');
      const vDia = forcado ? l.dia : mapa.get(`${l.id}:dia`);
      tdDia.textContent = vDia !== undefined ? String(vDia) : '—';
      tr.append(th, tdDia);
      if (comNoite) {
        const tdNoite = document.createElement('td');
        const vNoite = forcado ? l.noite : mapa.get(`${l.id}:noite`);
        tdNoite.textContent = vNoite !== undefined ? String(vNoite) : '—';
        tr.append(tdNoite);
      }
      tbody.append(tr);
    }
    elAnotFrioTabela.replaceChildren(thead, tbody);
  }
}

/** Atualiza os widgets de HUD novos da Parte 2 (profundímetro, termômetro do frio e perguntas). */
export function atualizarHudParte2(hudRaiz, estado, opts = {}) {
  if (!hudRaiz) return;
  atualizarPerguntaParte2(hudRaiz, estado, opts);
  atualizarTermometroFrioHud(hudRaiz, estado, opts);

  const forcado = opts.telaDev === 'profundimetro' || Boolean(opts.profundimetroForcado);
  const info = leituraProfundimetro(estado);
  const ativo = forcado || info.ativo;

  if (!ativo && !elProf) return;
  const caixa = garantirProfundimetro(hudRaiz);
  caixa.hidden = !ativo;
  if (!ativo) return;

  const nivel = estado?.nivel ?? 'aventura';
  const faixa = FAIXA_DOS_CORAIS[nivel] ?? FAIXA_DOS_CORAIS.aventura;
  const profForc = opts.valorDev ?? opts.profundidadeForcada;
  const prof = profForc !== null && profForc !== undefined
    ? Math.max(0, Number(profForc))
    : info.profundidade;
  const pct = m => (Math.min(FUNDO_ESCALA_PROF, Math.max(0, m)) / FUNDO_ESCALA_PROF) * 100;
  const comCor = nivel === 'passeio';
  const certo = prof >= faixa[0] && prof <= faixa[1];
  const cor = comCor ? (certo ? '#3fae5a' : (prof < faixa[0] ? '#f0b429' : '#3a5fb0')) : '#1d6f93';

  elProfFaixa.hidden = !comCor;
  if (comCor) {
    elProfFaixa.style.top = `${pct(faixa[0])}%`;
    elProfFaixa.style.height = `${pct(faixa[1]) - pct(faixa[0])}%`;
  }
  elProfPonteiro.style.top = `${pct(prof)}%`;
  elProfPonteiro.style.background = cor;

  const leitura = prof.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  elProfLeitura.textContent = `${leitura} m`;
  elProfLeitura.style.color = comCor ? cor : '';
  elProfOnde.textContent = prof > 0 ? 'até o fundo, aqui' : 'mergulhe para medir';
  elProfAlvo.textContent = `${faixa[0]} a ${faixa[1]} m`;
  caixa.setAttribute('aria-label', `Profundímetro: ${leitura} metros`);
}

// ---- Caderno: “Quem come quem” (Cap. 5) ----
const ROTULO_CADEIA = {
  sol: 'Sol',
  capim: 'capim',
  gafanhoto: 'gafanhoto',
  calango: 'calango',
  gaviao: 'gavião',
  flor: 'flor',
  'beija-flor': 'beija-flor',
};

const FIG_CADEIA = {
  sol: 'sol',
  capim: 'erva',
  gafanhoto: 'gafanhoto',
  calango: 'calango',
  gaviao: 'gaviao',
  flor: 'flor',
};

// Os quadrados saem de `quadradoDe`, nunca escritos à mão (Apêndice C do plano).
const quadradoDoPonto = P => ['mapa', `Quadrado ${quadradoDe(P.x, P.z)}`];

const DETALHE_CADEIA = {
  sol: {
    titulo: 'Sol',
    texto: 'A estrela que ilumina e aquece todo o arquipélago.',
    deVerdade: 'a energia que move quase toda a vida na Terra começa na luz do Sol.',
    selos: [['sol', 'No céu']],
    fig: 'sol',
  },
  capim: {
    titulo: 'Capim',
    texto: 'Cresce no capinzal da Ilha Misteriosa e guarda a energia da luz do Sol.',
    deVerdade: 'as plantas usam a luz do Sol, água e ar para produzir o próprio alimento.',
    selos: [['ilha', 'Ilha Misteriosa'], quadradoDoPonto(CAPINZAL)],
    fig: 'erva',
  },
  gafanhoto: {
    titulo: 'Gafanhoto',
    texto: 'Come capim e folhas. Pula longe com as pernas de trás, que são compridas e fortes.',
    deVerdade: 'as plantas usam a luz do Sol para fazer o próprio alimento. Quem come planta ganha um pouco dessa energia, e quem come esse bicho também.',
    selos: [['ilha', 'Campo do Ninho'], quadradoDoPonto(CASA_DOS_BICHOS.gafanhoto)],
    fig: 'gafanhoto',
  },
  calango: {
    titulo: 'Calango',
    texto: 'Esquenta ao sol nas pedras e corre atrás de gafanhotos e outros insetos.',
    deVerdade: 'calangos se alimentam de insetos e ajudam a controlar a população deles.',
    selos: [['ilha', 'Cânion Cantante'], quadradoDoPonto(CASA_DOS_BICHOS.calango)],
    fig: 'calango',
  },
  gaviao: {
    titulo: 'Gavião',
    texto: 'Voa alto procurando lagartos e bichos pequenos lá embaixo.',
    deVerdade: 'aves de rapina ficam perto do topo da cadeia alimentar.',
    selos: [['ilha', 'Monte Brasa'], quadradoDoPonto(CASA_DOS_BICHOS.gaviao)],
    fig: 'gaviao',
  },
  flor: {
    titulo: 'Flores da ilha',
    texto: 'Abrem pétalas coloridas e fazem néctar docinho para chamar visitantes.',
    deVerdade: 'as flores oferecem néctar em troca do transporte de pólen pelos polinizadores.',
    selos: [['ilha', 'Ilha Misteriosa']],
    fig: 'flor',
  },
  'beija-flor': {
    titulo: 'Beija-flor',
    texto: 'Bate as asas muito depressa para beber o néctar das flores no ar.',
    deVerdade: 'o beija-flor precisa de muita energia e visita centenas de flores todo dia.',
    selos: [['ilha', 'Ilha do Ninho'], quadradoDoPonto(CASA_BEIJA_FLOR)],
    fig: 'brilho',
  },
};

const PERGUNTAS_PASSEIO = {
  capim: {
    pergunta: 'Quem come capim?',
    certa: 'gafanhoto',
    opcoes: [['gafanhoto', 'gafanhoto', 'gafanhoto'], ['tartaruga', 'tartaruga', 'tartaruga'], ['gaviao', 'gaviao', 'gavião']],
  },
  gafanhoto: {
    pergunta: 'Quem come gafanhoto?',
    certa: 'calango',
    opcoes: [['calango', 'calango', 'calango'], ['tartaruga', 'tartaruga', 'tartaruga'], ['gaviao', 'gaviao', 'gavião']],
  },
  calango: {
    pergunta: 'Quem come calango?',
    certa: 'gaviao',
    opcoes: [['gafanhoto', 'gafanhoto', 'gafanhoto'], ['calango', 'calango', 'calango'], ['gaviao', 'gaviao', 'gavião']],
  },
};

let selecionadoCadeia = 'gafanhoto';
let feedbackPasseio = '';

function srcDoElo(id, estado, retratos) {
  if (id === 'beija-flor') {
    const ent = ENTRADA_POR_ID['beija-flor'];
    if (ent && retratos) {
      const r = retratos.obter(ent, estado) ?? retratos.gerar(ent, estado);
      if (r) return r;
    }
    return '/figuras/dragoes/flor.svg';
  }
  return `/figuras/dragoes/${FIG_CADEIA[id] || 'brilho'}.svg`;
}

function criarFilaCadeiaEl(lista, descobertos, { pequena = false, estado, retratos, aoSelecionar } = {}) {
  const ol = document.createElement('ol');
  ol.className = `cadeia${pequena ? ' cadeia--pequena' : ''}`;
  lista.forEach((id, i) => {
    const tem = descobertos.includes(id);
    const li = document.createElement('li');
    li.className = `cadeia__elo${tem ? '' : ' cadeia__elo--vazio'}`;
    if (tem) {
      li.style.cursor = 'pointer';
      const img = document.createElement('img');
      img.src = srcDoElo(id, estado, retratos);
      img.alt = '';
      li.append(img);
      li.addEventListener('click', () => {
        tocar('clique');
        aoSelecionar?.(id);
      });
    } else {
      const qm = document.createElement('span');
      qm.className = 'cadeia__interrogacao';
      qm.textContent = '?';
      li.append(qm);
    }
    const nome = document.createElement('span');
    nome.className = 'cadeia__nome';
    nome.textContent = tem ? ROTULO_CADEIA[id] : (i === descobertos.length ? 'quem come?' : '');
    li.append(nome);
    ol.append(li);

    if (i < lista.length - 1) {
      const seta = document.createElement('span');
      seta.className = 'cadeia__seta';
      seta.setAttribute('aria-hidden', 'true');
      seta.textContent = '→';
      ol.append(seta);
    }
  });
  return ol;
}

/** Renderiza a página dupla do caderno “Quem come quem” (Cap. 5). */
export function renderizarQuemComeQuemCaderno({
  pagEsquerda,
  elDetalhe,
  estado,
  forcada = false,
  retratos = null,
  aoVoltar = null,
  reRenderizar = null,
} = {}) {
  if (!pagEsquerda || !elDetalhe) return;
  const nivel = estado?.nivel ?? 'aventura';
  const p2 = estado?.ilhaNova?.parte2;
  const cadeiaPronta = (p2?.feitos ?? []).includes(5) || (p2?.marcas ?? []).includes('cadeia');
  const dados = p2?.dados ?? {};
  const descobertos = forcada
    ? ['sol', 'capim', 'gafanhoto']
    : (cadeiaPronta ? [...CADEIA] : (dados.cadeia ?? ['sol', 'capim']));
  const descobertosDesafio = forcada
    ? ['sol', 'flor']
    : (cadeiaPronta ? [...CADEIA_DESAFIO] : (dados.cadeiaDesafio ?? ['sol', 'flor']));

  const titEsquerda = pagEsquerda.querySelector('h2');
  const abasEl = document.getElementById('caderno-abas');
  const cartoesEl = document.getElementById('caderno-cartoes');
  if (titEsquerda) titEsquerda.hidden = true;
  if (abasEl) abasEl.hidden = true;
  if (cartoesEl) cartoesEl.hidden = true;

  let container = pagEsquerda.querySelector('.cadeia-wrap');
  if (!container) {
    container = document.createElement('div');
    container.className = 'cadeia-wrap';
    pagEsquerda.append(container);
  }
  pagEsquerda.classList.add('pagina--cadeia');

  const itemAtivo = (descobertos.includes(selecionadoCadeia) || descobertosDesafio.includes(selecionadoCadeia))
    ? selecionadoCadeia
    : (descobertos.at(-1) || 'capim');

  const h2 = document.createElement('h2');
  h2.textContent = 'Quem come quem';

  const lead = document.createElement('p');
  lead.className = 'cadeia-lead';
  const bLead = document.createElement('b');
  bLead.textContent = '“serve de comida para”';
  lead.append('A seta quer dizer ', bLead, '. Cada um ganha a energia de quem ele come, e tudo começa no Sol.');

  const filhosEsq = [
    h2,
    lead,
    criarFilaCadeiaEl(CADEIA, descobertos, {
      estado,
      retratos,
      aoSelecionar: (id) => {
        selecionadoCadeia = id;
        reRenderizar?.();
      },
    }),
  ];

  if (nivel === 'desafio') {
    const sub = document.createElement('h3');
    sub.className = 'cadeia-sub';
    sub.textContent = 'Outra fila';
    filhosEsq.push(
      sub,
      criarFilaCadeiaEl(CADEIA_DESAFIO, descobertosDesafio, {
        pequena: true,
        estado,
        retratos,
        aoSelecionar: (id) => {
          selecionadoCadeia = id;
          reRenderizar?.();
        },
      }),
    );
  }

  const ultPrincipal = descobertos.at(-1);
  const perg = PERGUNTAS_PASSEIO[ultPrincipal];
  if (nivel === 'passeio' && perg) {
    const opcoesDiv = document.createElement('div');
    opcoesDiv.className = 'cadeia-opcoes';
    const pPerg = document.createElement('p');
    pPerg.textContent = feedbackPasseio || perg.pergunta;
    opcoesDiv.append(pPerg);
    for (const [idOp, figOp, rotOp] of perg.opcoes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cadeia-opcao';
      const img = document.createElement('img');
      img.src = `/figuras/dragoes/${figOp}.svg`;
      img.alt = '';
      const sp = document.createElement('span');
      sp.textContent = rotOp;
      btn.append(img, sp);
      btn.addEventListener('click', () => {
        if (idOp === perg.certa) {
          tocar('acerto');
          feedbackPasseio = `Isso! Quem come ${ROTULO_CADEIA[ultPrincipal]} é o ${rotOp}!`;
        } else {
          tocar('erro');
          feedbackPasseio = 'Hmm, tente outro bicho!';
        }
        reRenderizar?.();
      });
      opcoesDiv.append(btn);
    }
    filhosEsq.push(opcoesDiv);
  }

  if (!forcada && aoVoltar) {
    const voltar = document.createElement('button');
    voltar.type = 'button';
    voltar.className = 'aviso-botao';
    voltar.style.marginTop = '14px';
    voltar.textContent = '← Voltar às abas';
    voltar.addEventListener('click', () => {
      tocar('clique');
      aoVoltar();
    });
    filhosEsq.push(voltar);
  }

  container.replaceChildren(...filhosEsq);

  // Página da direita: detalhe do elo selecionado (ou gafanhoto na referência R2)
  const infoDet = DETALHE_CADEIA[forcada ? 'gafanhoto' : itemAtivo] ?? DETALHE_CADEIA.gafanhoto;
  const fotoWrap = document.createElement('div');
  fotoWrap.className = 'entrada__foto';
  const imgDet = document.createElement('img');
  imgDet.className = 'cadeia-foto';
  imgDet.src = forcada ? '/figuras/dragoes/gafanhoto.svg' : srcDoElo(itemAtivo, estado, retratos);
  imgDet.alt = '';
  fotoWrap.append(imgDet);

  const h3 = document.createElement('h3');
  h3.textContent = infoDet.titulo;

  const pTxt = document.createElement('p');
  pTxt.textContent = infoDet.texto;

  const pCur = document.createElement('p');
  pCur.className = 'curiosidade';
  const bCur = document.createElement('b');
  bCur.textContent = 'De verdade: ';
  pCur.append(bCur, document.createTextNode(infoDet.deVerdade));

  const selos = document.createElement('div');
  selos.className = 'onde-achei';
  for (const [figS, txtS] of infoDet.selos) {
    const sp = document.createElement('span');
    sp.className = 'selo';
    const ic = document.createElement('img');
    ic.src = `/figuras/dragoes/${figS}.svg`;
    ic.alt = '';
    sp.append(ic, document.createTextNode(` ${txtS}`));
    selos.append(sp);
  }

  elDetalhe.replaceChildren(fotoWrap, h3, pTxt, pCur, selos);
}

/** Restaura a página esquerda normal do caderno ao sair do modo “Quem come quem”. */
export function limparQuemComeQuemCaderno(pagEsquerda) {
  feedbackPasseio = '';
  if (!pagEsquerda) return;
  pagEsquerda.classList.remove('pagina--cadeia');
  pagEsquerda.querySelector('.cadeia-wrap')?.remove();
  const titEsquerda = pagEsquerda.querySelector('h2');
  const abasEl = document.getElementById('caderno-abas');
  const cartoesEl = document.getElementById('caderno-cartoes');
  if (titEsquerda) titEsquerda.hidden = false;
  if (abasEl) abasEl.hidden = false;
  if (cartoesEl) cartoesEl.hidden = false;
}

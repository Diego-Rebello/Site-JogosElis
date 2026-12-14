import { ILHAS } from './mundo.js';
import { ABAS_CADERNO, ENTRADAS, ENTRADA_POR_ID } from './dados.js';
import { contagens, mapaCaderno } from './caderno.js';
import { tocar } from '../../shared/sons.js';

const ICONE_ILHA = {
  ninho: 'ovo',
  floresta: 'cogumelo',
  vulcao: 'vulcao',
  gelo: 'montanha-neve',
  lagoa: 'ilha',
  canion: 'deserto',
  misteriosa: 'ilha',
  ceu: 'nuvem',
  arquipelago: 'bussola',
};

const NOMES_FASES_LUA = [
  'Lua nova',
  'Quarto crescente',
  'Lua cheia',
  'Quarto minguante',
];

function criarSvgFaseLua(fase) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('width', '56');
  svg.setAttribute('height', '56');
  svg.setAttribute('aria-hidden', 'true');

  const disco = document.createElementNS(ns, 'circle');
  disco.setAttribute('cx', '32');
  disco.setAttribute('cy', '32');
  disco.setAttribute('r', '26');
  disco.setAttribute('fill', '#21294b');
  disco.setAttribute('stroke', '#8da0d8');
  disco.setAttribute('stroke-width', '2.5');
  svg.append(disco);

  if (fase === 2) {
    const cheia = document.createElementNS(ns, 'circle');
    cheia.setAttribute('cx', '32');
    cheia.setAttribute('cy', '32');
    cheia.setAttribute('r', '25');
    cheia.setAttribute('fill', '#fff0b3');
    svg.append(cheia);
  } else if (fase === 1) {
    // Hemisfério sul: quarto crescente com a metade esquerda acesa (como um "C"), igual à do céu
    const cres = document.createElementNS(ns, 'path');
    cres.setAttribute('d', 'M 32 7 A 25 25 0 0 0 32 57 Z');
    cres.setAttribute('fill', '#fff0b3');
    svg.append(cres);
  } else if (fase === 3) {
    // Hemisfério sul: quarto minguante com a metade direita acesa
    const ming = document.createElementNS(ns, 'path');
    ming.setAttribute('d', 'M 32 7 A 25 25 0 0 1 32 57 Z');
    ming.setAttribute('fill', '#fff0b3');
    svg.append(ming);
  }
  return svg;
}

function criarCalendarioLuaEl(estado) {
  const anotadas = new Set(estado?.lua?.fasesAnotadas ?? []);
  const sec = document.createElement('section');
  sec.className = 'calendario-lua';
  sec.setAttribute('aria-label', 'Calendário da Lua');

  const tit = document.createElement('h3');
  tit.className = 'calendario-lua__titulo';
  tit.textContent = 'Calendário da Lua';
  sec.append(tit);

  const grade = document.createElement('div');
  grade.className = 'calendario-lua__grade';
  for (let f = 0; f < 4; f += 1) {
    const tem = anotadas.has(f);
    const nome = NOMES_FASES_LUA[f];
    const quadro = document.createElement('div');
    quadro.className = `calendario-lua__fase${tem ? ' calendario-lua__fase--anotada' : ''}`;
    quadro.setAttribute('role', 'img');
    quadro.setAttribute('aria-label', tem ? `${nome}: anotada` : `${nome}: ainda não anotada`);

    if (tem) {
      quadro.append(criarSvgFaseLua(f));
    } else {
      const qm = document.createElement('span');
      qm.className = 'calendario-lua__vazio';
      qm.setAttribute('aria-hidden', 'true');
      qm.textContent = '?';
      quadro.append(qm);
    }
    const rot = document.createElement('span');
    rot.className = 'calendario-lua__rotulo';
    rot.textContent = tem ? nome : 'Não anotada';
    quadro.append(rot);
    grade.append(quadro);
  }
  sec.append(grade);
  return sec;
}

const NOME_ILHA = Object.fromEntries([
  ...ILHAS.map(i => [i.id, i.nome]),
  ['misteriosa', 'Ilha Misteriosa'],
  ['ceu', 'Ilhas do Céu'],
  ['arquipelago', 'Céu do arquipélago'],
]);

/**
 * Controla a tela do Caderno da Exploradora: abas, grade de cartões, página de detalhe,
 * fotos em memória (`retratos.js`) e navegação completa pelo teclado.
 */
export function criarCadernoTela({ retratos, aoFechar } = {}) {
  const elTela = document.getElementById('tela-caderno');
  const elAbas = document.getElementById('caderno-abas');
  const elCartoes = document.getElementById('caderno-cartoes');
  const elDetalhe = document.getElementById('caderno-detalhe');
  const btnFechar = document.getElementById('btn-fechar-caderno');

  let abaAtual = 'dragoes';
  let selecionadaId = 'faisca';
  let aberto = false;
  let estadoAtual = null;

  btnFechar?.addEventListener('click', () => {
    tocar('clique');
    fechar();
  });

  function nomeDaEntrada(entrada, estado) {
    if (entrada.id === 'faisca') return estado?.dragao?.nome || 'Faísca';
    return entrada.nome;
  }

  function escolherInicialDaAba(abaId, descobertasMap) {
    const lista = ENTRADAS.filter(e => e.aba === abaId);
    const primeiraDescoberta = lista.find(e => descobertasMap[e.id]);
    return (primeiraDescoberta ?? lista[0])?.id ?? null;
  }

  function obterFotoUrl(entrada, estado) {
    if (!retratos || !entrada) return { url: `/figuras/dragoes/${entrada?.figura || 'brilho'}.svg`, ehSvg: true, estudio: false };
    const pronta = retratos.obter(entrada, estado) ?? retratos.gerar(entrada, estado);
    const estudio = ['dragao', 'planta', 'bicho'].includes(entrada.foto?.tipo);
    if (pronta) return { url: pronta, ehSvg: false, estudio };
    return { url: `/figuras/dragoes/${entrada.figura || 'brilho'}.svg`, ehSvg: true, estudio: false };
  }

  function renderizarDetalhe(estado, descobertasMap) {
    if (!elDetalhe) return;
    const entrada = ENTRADA_POR_ID[selecionadaId];
    if (!entrada) {
      elDetalhe.replaceChildren();
      return;
    }

    const registro = descobertasMap[entrada.id];
    const fotoWrap = document.createElement('div');
    fotoWrap.className = 'entrada__foto';
    const img = document.createElement('img');
    if (registro) {
      const foto = obterFotoUrl(entrada, estado);
      img.src = foto.url;
      img.alt = nomeDaEntrada(entrada, estado);
      if (foto.ehSvg) img.className = 'entrada__svg';
      else if (foto.estudio) img.className = 'entrada__estudio';
    } else {
      img.src = `/figuras/dragoes/${entrada.figura || 'brilho'}.svg`;
      img.alt = '';
      img.className = 'entrada__svg';
    }
    fotoWrap.append(img);

    const h3 = document.createElement('h3');
    h3.textContent = registro ? nomeDaEntrada(entrada, estado) : '???';

    const pTexto = document.createElement('p');
    pTexto.textContent = registro
      ? entrada.texto
      : `Dica da Coruja: ${entrada.dica}. Continue explorando para descobrir e anotar no caderno!`;

    const filhos = [fotoWrap, h3, pTexto];

    if (registro && entrada.deVerdade) {
      const pCur = document.createElement('p');
      pCur.className = 'curiosidade';
      const b = document.createElement('b');
      b.textContent = 'De verdade: ';
      pCur.append(b, document.createTextNode(entrada.deVerdade));
      filhos.push(pCur);
    }

    const selos = document.createElement('div');
    selos.className = 'onde-achei';

    const criarSelo = (figura, texto) => {
      const span = document.createElement('span');
      span.className = 'selo';
      const icone = document.createElement('img');
      icone.src = `/figuras/dragoes/${figura}.svg`;
      icone.alt = '';
      span.append(icone, document.createTextNode(` ${texto}`));
      return span;
    };

    const iconeIlha = ICONE_ILHA[entrada.ilha] ?? 'ilha';
    const nomeIlha = NOME_ILHA[entrada.ilha] ?? 'Arquipélago';
    selos.append(criarSelo(iconeIlha, nomeIlha));

    if (registro) {
      if (registro.quadrado) {
        selos.append(criarSelo('mapa', `Quadrado ${registro.quadrado}`));
      }
      const idAmigo = entrada.id.startsWith('dragao-') ? entrada.id.replace('dragao-', '') : null;
      const ehAmigo = idAmigo && estado?.amigos?.[idAmigo]?.etapa === 'amigo';
      const diaTexto = ehAmigo
        ? `Amigo desde o dia ${registro.dia || 1}`
        : `Descoberto no dia ${registro.dia || 1}`;
      selos.append(criarSelo('estrela', diaTexto));
    }

    filhos.push(selos);
    elDetalhe.replaceChildren(...filhos);
  }

  function renderizar(estado, { focarAtivo = false } = {}) {
    if (!elAbas || !elCartoes) return;
    estadoAtual = estado;
    const descobertasMap = mapaCaderno(estado);
    const totais = contagens(estado);

    if (!selecionadaId || ENTRADA_POR_ID[selecionadaId]?.aba !== abaAtual) {
      selecionadaId = escolherInicialDaAba(abaAtual, descobertasMap);
    }

    // Abas
    elAbas.replaceChildren(
      ...ABAS_CADERNO.map((aba) => {
        const c = totais.porAba[aba.id] ?? { tem: 0, total: aba.total };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.role = 'tab';
        btn.className = `aba${aba.id === abaAtual ? ' aba--ativa' : ''}`;
        btn.setAttribute('aria-selected', aba.id === abaAtual ? 'true' : 'false');
        btn.textContent = `${aba.titulo} ${c.tem}/${c.total}`;
        btn.addEventListener('click', () => {
          tocar('clique');
          abaAtual = aba.id;
          selecionadaId = escolherInicialDaAba(aba.id, descobertasMap);
          renderizar(estadoAtual);
        });
        return btn;
      }),
    );

    // Cartões da aba atual
    const entradasAba = ENTRADAS.filter(e => e.aba === abaAtual);
    let btnAtivoRef = null;
    elCartoes.replaceChildren(
      ...(abaAtual === 'ceu' ? [criarCalendarioLuaEl(estado)] : []),
      ...entradasAba.map((ent) => {
        const reg = descobertasMap[ent.id];
        const ativo = ent.id === selecionadaId;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.id = ent.id;
        btn.className = `cartao${reg ? '' : ' cartao--vazio'}${ativo ? ' cartao--ativo' : ''}`;
        if (reg) {
          const ret = document.createElement('div');
          ret.className = 'retrato';
          const img = document.createElement('img');
          const foto = obterFotoUrl(ent, estado);
          img.src = foto.url;
          img.alt = '';
          if (foto.ehSvg) img.className = 'retrato__svg';
          else if (foto.estudio) img.className = 'retrato__estudio';
          ret.append(img);
          const rotulo = document.createElement('span');
          rotulo.textContent = nomeDaEntrada(ent, estado);
          btn.append(ret, rotulo);
        } else {
          btn.append(document.createTextNode('?'));
          const small = document.createElement('small');
          small.textContent = ent.dica;
          btn.append(small);
        }
        btn.addEventListener('click', () => {
          tocar('clique');
          selecionadaId = ent.id;
          renderizar(estadoAtual);
        });
        if (ativo) btnAtivoRef = btn;
        return btn;
      }),
    );

    renderizarDetalhe(estado, descobertasMap);

    if (focarAtivo && btnAtivoRef) {
      btnAtivoRef.focus();
    }
  }

  function tratarTecla(e) {
    if (!aberto) return false;
    if (e.code === 'Escape' || e.code === 'KeyC') {
      e.preventDefault();
      tocar('clique');
      fechar();
      return true;
    }

    const focoCartao = document.activeElement?.closest?.('#caderno-cartoes .cartao');
    if (focoCartao && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
      e.preventDefault();
      const cartoes = Array.from(elCartoes.querySelectorAll('.cartao'));
      const idx = cartoes.indexOf(focoCartao);
      if (idx === -1) return true;
      const passo = e.code === 'ArrowRight' ? 1
        : (e.code === 'ArrowLeft' ? -1 : (e.code === 'ArrowDown' ? 4 : -4));
      const prox = cartoes[Math.max(0, Math.min(cartoes.length - 1, idx + passo))];
      if (prox && prox !== focoCartao) {
        selecionadaId = prox.dataset.id;
        renderizar(estadoAtual, { focarAtivo: true });
      }
      return true;
    }

    if (e.code === 'Tab' && elTela) {
      const focaveis = Array.from(elTela.querySelectorAll('button:not([disabled])'));
      if (focaveis.length > 0) {
        const i = focaveis.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          focaveis[focaveis.length - 1].focus();
        } else if (!e.shiftKey && (i === -1 || i >= focaveis.length - 1)) {
          e.preventDefault();
          focaveis[0].focus();
        }
      }
      return true;
    }

    return false;
  }

  function abrir(estado, { aba, id } = {}) {
    if (!elTela) return;
    aberto = true;
    estadoAtual = estado;
    const descobertasMap = mapaCaderno(estado);
    if (aba) abaAtual = aba;
    selecionadaId = id ?? escolherInicialDaAba(abaAtual, descobertasMap);
    elTela.hidden = false;
    renderizar(estado, { focarAtivo: true });
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    if (elTela) elTela.hidden = true;
    aoFechar?.();
  }

  return {
    abrir,
    fechar,
    tratarTecla,
    estaAberto: () => aberto,
    selecionar: (id) => {
      const ent = ENTRADA_POR_ID[id];
      if (!ent) return;
      abaAtual = ent.aba;
      selecionadaId = id;
      if (aberto && estadoAtual) renderizar(estadoAtual);
    },
  };
}

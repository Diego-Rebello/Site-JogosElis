import { ILHAS } from './mundo.js';
import { ABAS_CADERNO, ENTRADAS, ENTRADA_POR_ID } from './dados.js';
import { contagens, mapaCaderno } from './caderno.js';
import { formatarFala } from './falas.js';
import { ESPECIES } from './cena/dragao.js';
import { alem } from './alem-ponte.js';
import { casas } from './casas-ponte.js';
import { expansao } from './expansao-ponte.js';
import { tocar } from '../../shared/sons.js';

const ICONE_ILHA = {
  ninho: 'ovo',
  floresta: 'cogumelo',
  vulcao: 'vulcao',
  gelo: 'montanha-neve',
  lagoa: 'ilha',
  canion: 'deserto',
  misteriosa: 'ilha',
  alem: 'nevoa',
  'casas-vulcao': 'vulcao',
  'casas-gelo': 'montanha-neve',
  'casas-floresta': 'cogumelo',
  'casas-lagoa': 'ilha',
  'casas-ceu': 'nuvem',
  'casas-canion': 'deserto',
  'casas-ninho': 'lua',
  'casas-fim': 'estrela',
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

const NOME_CURTO_ESPECIE = {
  folha: 'Folha',
  brasa: 'Brasa',
  gelo: 'Gelo',
  agua: 'Água',
  cristal: 'Cristal',
  nuvem: 'Nuvem',
  lua: 'Lua',
};

const hexCor = n => `#${n.toString(16).padStart(6, '0')}`;

function criarSvgDoOvo(especie, tamanho = 40) {
  const e = ESPECIES[especie] ?? ESPECIES.brasa;
  const casca = hexCor(e.barriga);
  const pinta = hexCor(e.corpo);
  const contorno = hexCor(e.detalhe === 0xe9f8ff || e.detalhe === 0xdfe6ff ? e.corpo : e.detalhe);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'ovo-svg');
  svg.setAttribute('width', String(tamanho));
  svg.setAttribute('height', String(Math.round(tamanho * 1.2)));
  svg.setAttribute('viewBox', '0 0 40 48');
  svg.setAttribute('aria-hidden', 'true');

  const cascaEl = document.createElementNS(ns, 'path');
  cascaEl.setAttribute('d', 'M20 2 C31 2 38 20 38 30 C38 41 30 46 20 46 C10 46 2 41 2 30 C2 20 9 2 20 2 Z');
  cascaEl.setAttribute('fill', casca);
  cascaEl.setAttribute('stroke', contorno);
  cascaEl.setAttribute('stroke-width', '2.5');
  svg.append(cascaEl);

  for (const [cx, cy, rx, ry] of [[13, 22, 4, 3.2], [26, 15, 3, 2.4], [25, 33, 5, 3.8], [11, 36, 2.6, 2.1]]) {
    const el = document.createElementNS(ns, 'ellipse');
    el.setAttribute('cx', String(cx));
    el.setAttribute('cy', String(cy));
    el.setAttribute('rx', String(rx));
    el.setAttribute('ry', String(ry));
    el.setAttribute('fill', pinta);
    svg.append(el);
  }
  const brilho = document.createElementNS(ns, 'ellipse');
  brilho.setAttribute('cx', '14');
  brilho.setAttribute('cy', '11');
  brilho.setAttribute('rx', '3.2');
  brilho.setAttribute('ry', '5');
  brilho.setAttribute('fill', '#ffffff');
  brilho.setAttribute('opacity', '0.45');
  brilho.setAttribute('transform', 'rotate(-22 14 11)');
  svg.append(brilho);
  return svg;
}

export { criarSvgDoOvo };

const NOME_ILHA = Object.fromEntries([
  ...ILHAS.map(i => [i.id, i.nome]),
  ['misteriosa', 'Ilha Misteriosa'],
  ['alem', 'Além da Névoa'],
  ['casas-vulcao', 'Monte Brasa'],
  ['casas-gelo', 'Picos Gelados'],
  ['casas-floresta', 'Floresta dos Cogumelos'],
  ['casas-lagoa', 'Lagoa de Cristal'],
  ['casas-ceu', 'Ilhas do Céu'],
  ['casas-canion', 'Cânion Cantante'],
  ['casas-ninho', 'Ilha do Ninho'],
  ['casas-fim', 'Noite das sete luzes'],
  ['ceu', 'Ilhas do Céu'],
  ['arquipelago', 'Céu do arquipélago'],
]);

/**
 * Controla a tela do Caderno da Exploradora: abas, grade de cartões, página de detalhe,
 * fotos em memória (`retratos.js`) e navegação completa pelo teclado.
 */
export function criarCadernoTela({ retratos, aoFechar, aoAbrirMapaInteiro, aoAbrirSeteCasas } = {}) {
  const elTela = document.getElementById('tela-caderno');
  const elPagEsquerda = elTela?.querySelector?.('.pagina--esquerda');
  const elAbas = document.getElementById('caderno-abas');
  const elCartoes = document.getElementById('caderno-cartoes');
  const elDetalhe = document.getElementById('caderno-detalhe');
  const btnFechar = document.getElementById('btn-fechar-caderno');

  let abaAtual = 'dragoes';
  let selecionadaId = 'faisca';
  let aberto = false;
  let estadoAtual = null;
  let modoCadeia = false;
  let forcadaCadeia = false;
  let modoPasseios = false;
  let modoRegua = false;
  let modoDanca = false;
  let modoRumos = false;

  btnFechar?.addEventListener('click', () => {
    tocar('clique');
    fechar();
  });

  function nomeDaEntrada(entrada, estado) {
    if (entrada.id === 'faisca') return estado?.dragao?.nome || 'Faísca';
    if (entrada.id?.startsWith('filhote-')) {
      const esp = entrada.id.replace('filhote-', '');
      return estado?.ilhaNova?.filhotes?.[esp]?.nome || entrada.nome;
    }
    return entrada.nome;
  }

  function textoDaEntrada(entrada, estado) {
    if (entrada.id?.startsWith('filhote-')) {
      const esp = entrada.id.replace('filhote-', '');
      const f = estado?.ilhaNova?.filhotes?.[esp];
      const nome = f?.nome || entrada.nome;
      return formatarFala(entrada.texto, {
        filhote: nome,
        nome,
        dia: f?.dia || 1,
      });
    }
    if (entrada.texto?.includes('{ele}')) {
      return entrada.texto.replaceAll('{ele}', estado?.alem?.nome || 'Sereno');
    }
    return entrada.texto;
  }

  function criarSecaoOvos(estado) {
    const sec = document.createElement('section');
    sec.className = 'ovos';
    sec.setAttribute('aria-label', 'Os ovos');
    const tit = document.createElement('h3');
    tit.className = 'ovos__titulo';
    tit.textContent = 'Os ovos';
    sec.append(tit);

    const exp = expansao();
    if (estado?.ilhaNova?.parte3?.etapa === 'fim' && exp?.renderizarPasseiosCaderno) {
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'aviso-botao ovos__passeios';
      link.textContent = 'Passeios';
      link.addEventListener('click', () => {
        tocar('clique');
        modoPasseios = true;
        renderizar(estadoAtual, { focarAtivo: true });
      });
      tit.append(link);
    }
    const ordemOvos = exp?.ORDEM_DOS_OVOS ?? [];
    const ovosInfo = exp?.OVOS_INFO ?? {};
    const il = estado?.ilhaNova ?? {};
    const filhotes = il.filhotes ?? {};
    const temOvos = ordemOvos.length > 0 && (Boolean(il.bercario) || il.capitulo >= 2 || Object.keys(filhotes).length > 0);
    if (!temOvos) {
      const vazio = document.createElement('p');
      vazio.className = 'ovos__vazio';
      vazio.textContent = 'Os ovos ainda vão chegar.';
      sec.append(vazio);
      return sec;
    }

    const grade = document.createElement('div');
    grade.className = 'ovos__grade';
    const prontos = new Set(il.dados?.ovosProntos ?? []);
    for (const esp of ordemOvos) {
      const f = filhotes[esp];
      const pronto = prontos.has(esp);
      const estadoOvo = f ? 'chocou' : (pronto ? 'pronto' : 'esperando');
      const idOvo = `ovo:${esp}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.id = idOvo;
      btn.className = `cartao cartao-ovo cartao-ovo--${estadoOvo}${selecionadaId === idOvo ? ' cartao--ativo' : ''}`;
      if (f) {
        const imgF = document.createElement('img');
        imgF.className = 'cartao-ovo__filhote';
        imgF.src = '/figuras/dragoes/dragao.svg';
        imgF.alt = '';
        btn.append(imgF);
      } else {
        btn.append(criarSvgDoOvo(esp, 40));
      }
      const rot = document.createElement('span');
      rot.className = 'cartao-ovo__nome';
      rot.textContent = f?.nome || NOME_CURTO_ESPECIE[esp] || esp;
      const sinal = document.createElement('img');
      sinal.className = 'cartao-ovo__sinal';
      sinal.src = `/figuras/dragoes/${ovosInfo[esp]?.sinal ?? 'ovo'}.svg`;
      sinal.alt = '';
      btn.append(rot, sinal);
      btn.addEventListener('click', () => {
        tocar('clique');
        selecionadaId = idOvo;
        renderizar(estadoAtual);
      });
      grade.append(btn);
    }
    sec.append(grade);
    return sec;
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

  function renderizarDetalheOvo(esp, estado) {
    const info = expansao()?.OVOS_INFO?.[esp];
    if (!info) return;
    const f = estado?.ilhaNova?.filhotes?.[esp];
    const fotoWrap = document.createElement('div');
    fotoWrap.className = 'entrada__foto entrada__foto--ovo';
    fotoWrap.append(criarSvgDoOvo(esp, 120));

    const h3 = document.createElement('h3');
    h3.textContent = f?.nome ? `${f.nome} (${info.amigo})` : `Ovo do ${info.amigo}`;

    const pPrecisa = document.createElement('p');
    pPrecisa.className = 'ovo-precisa';
    const ic = document.createElement('img');
    ic.src = `/figuras/dragoes/${info.sinal}.svg`;
    ic.alt = '';
    const bPrecisa = document.createElement('b');
    bPrecisa.textContent = info.precisa;
    pPrecisa.append(ic, document.createTextNode(' Precisa de '), bPrecisa, document.createTextNode('.'));

    const pEstado = document.createElement('p');
    const casaNova = casas()?.ondeMora?.(estado, esp);
    pEstado.textContent = f?.nome
      ? `Chocou no dia ${f.dia || 1} e agora mora ${casaNova ? `na casa que vocês fizeram, ${casaNova}` : (estado.ilhaNova.parte3?.etapa === 'fim' ? 'no Santuário do Ninho' : 'na Ilha Misteriosa')}!`
      : 'Ainda está esperando. Ovo de dragão não esfria nem estraga: ele só espera a hora dele.';

    const pCur = document.createElement('p');
    pCur.className = 'curiosidade';
    const bCur = document.createElement('b');
    bCur.textContent = 'De verdade: ';
    pCur.append(bCur, document.createTextNode(info.deVerdade));

    const selos = document.createElement('div');
    selos.className = 'onde-achei';
    for (const [fig, txt] of [['ilha', 'Ilha Misteriosa'], ['mapa', 'Quadrado C7']]) {
      const span = document.createElement('span');
      span.className = 'selo';
      const img = document.createElement('img');
      img.src = `/figuras/dragoes/${fig}.svg`;
      img.alt = '';
      span.append(img, document.createTextNode(` ${txt}`));
      selos.append(span);
    }

    elDetalhe.replaceChildren(fotoWrap, h3, pPrecisa, pEstado, pCur, selos);
  }

  function renderizarDetalhe(estado, descobertasMap) {
    if (!elDetalhe) return;
    if (selecionadaId?.startsWith('ovo:')) {
      renderizarDetalheOvo(selecionadaId.slice(4), estado);
      return;
    }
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
      ? textoDaEntrada(entrada, estado)
      : `Dica da Coruja: ${entrada.dica}. Continue explorando para descobrir e anotar no caderno!`;

    const filhos = [fotoWrap, h3, pTexto];

    if (entrada.id === 'ciclo-da-agua') {
      const acesos = new Set(estado?.ilhaNova?.ciclo ?? []);
      const etapasCiclo = [
        ['evaporacao', '1. Evaporação'],
        ['nuvem', '2. Nuvem'],
        ['chuva', '3. Chuva'],
        ['rio', '4. Riacho'],
      ];
      const box = document.createElement('div');
      box.className = 'ciclo-agua';
      box.setAttribute('aria-label', 'Etapas do ciclo da água');
      etapasCiclo.forEach(([idPasso, rotulo], idx) => {
        const ativo = acesos.has(idPasso);
        const pill = document.createElement('span');
        pill.className = `ciclo-agua__passo${ativo ? ' ciclo-agua__passo--aceso' : ''}`;
        pill.textContent = rotulo;
        box.append(pill);
        if (idx < etapasCiclo.length - 1) {
          const seta = document.createElement('span');
          seta.className = `ciclo-agua__seta${ativo ? ' ciclo-agua__seta--acesa' : ''}`;
          seta.setAttribute('aria-hidden', 'true');
          seta.textContent = '→';
          box.append(seta);
        }
      });
      filhos.push(box);
    }

    if (entrada.id === 'quem-come-quem') {
      const btnCadeia = document.createElement('button');
      btnCadeia.type = 'button';
      btnCadeia.className = 'aviso-botao';
      btnCadeia.textContent = 'Abrir “Quem come quem”';
      btnCadeia.addEventListener('click', () => {
        tocar('clique');
        modoCadeia = true;
        forcadaCadeia = false;
        renderizar(estadoAtual);
      });
      filhos.push(btnCadeia);
    }

    if (registro && entrada.deVerdade) {
      const pCur = document.createElement('p');
      pCur.className = 'curiosidade';
      const b = document.createElement('b');
      b.textContent = 'De verdade: ';
      pCur.append(b, document.createTextNode(entrada.deVerdade));
      filhos.push(pCur);
    }

    if (registro && entrada.id === 'ilha-das-pegadas' && estado?.alem?.presentes?.ramo) {
      const seloRamo = document.createElement('span');
      seloRamo.className = 'presente-selo';
      const imgR = document.createElement('img');
      imgR.src = '/figuras/dragoes/ramo.svg';
      imgR.alt = '';
      seloRamo.append(imgR, document.createTextNode(estado.alem.presentes.ramo === 'entregue' ? 'Ramo do vale entregue' : 'Ramo do vale guardado'));
      filhos.push(seloRamo);
    }
    if (registro && entrada.id === 'jardim-gigante' && estado?.alem?.presentes?.flor) {
      const seloFlor = document.createElement('span');
      seloFlor.className = 'presente-selo';
      const imgF = document.createElement('img');
      imgF.src = '/figuras/dragoes/flor.svg';
      imgF.alt = '';
      seloFlor.append(imgF, document.createTextNode(estado.alem.presentes.flor === 'entregue' ? 'Flor caída entregue' : 'Flor caída guardada'));
      filhos.push(seloFlor);
    }
    if (registro && entrada.id === 'anel-de-coral' && estado?.alem?.presentes?.concha) {
      const seloConcha = document.createElement('span');
      seloConcha.className = 'presente-selo';
      const imgC = document.createElement('img');
      imgC.src = '/figuras/dragoes/concha.svg';
      imgC.alt = '';
      seloConcha.append(imgC, document.createTextNode(estado.alem.presentes.concha === 'entregue' ? 'Concha que brilha entregue' : 'Concha que brilha guardada'));
      filhos.push(seloConcha);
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
    if (modoCadeia && expansao()?.renderizarQuemComeQuemCaderno) {
      expansao().renderizarQuemComeQuemCaderno({
        pagEsquerda: elPagEsquerda,
        elDetalhe,
        estado,
        forcada: forcadaCadeia,
        retratos,
        aoVoltar: () => {
          modoCadeia = false;
          forcadaCadeia = false;
          expansao()?.limparQuemComeQuemCaderno?.(elPagEsquerda);
          renderizar(estadoAtual, { focarAtivo: true });
        },
        reRenderizar: () => renderizar(estadoAtual),
      });
      if (focarAtivo) btnFechar?.focus();
      return;
    }
    expansao()?.limparQuemComeQuemCaderno?.(elPagEsquerda);
    expansao()?.limparPasseiosCaderno?.(elPagEsquerda);
    alem()?.limparReguaCaderno?.(elPagEsquerda);
    alem()?.limparDancaCaderno?.(elPagEsquerda);
    alem()?.limparTresRumosCaderno?.(elPagEsquerda);
    if (modoRumos && alem()?.renderizarTresRumosCaderno) {
      elCartoes.replaceChildren();
      elDetalhe.replaceChildren();
      alem().renderizarTresRumosCaderno({
        container: elPagEsquerda,
        estado,
        desenharFolha2: alem().desenharFolha2,
        aoVoltar: () => {
          tocar('clique');
          modoRumos = false;
          renderizar(estadoAtual, { focarAtivo: true });
        },
      });
      if (focarAtivo) btnFechar?.focus();
      return;
    }
    if (modoRegua && alem()?.renderizarReguaCaderno) {
      alem().renderizarReguaCaderno({
        pagEsquerda: elPagEsquerda,
        elDetalhe,
        estado,
        aoVoltar: () => {
          tocar('clique');
          modoRegua = false;
          renderizar(estadoAtual, { focarAtivo: true });
        },
      });
      if (focarAtivo) btnFechar?.focus();
      return;
    }
    if (modoDanca && alem()?.renderizarDancaCaderno) {
      alem().renderizarDancaCaderno({
        pagEsquerda: elPagEsquerda,
        elDetalhe,
        estado,
        aoVoltar: () => {
          tocar('clique');
          modoDanca = false;
          renderizar(estadoAtual, { focarAtivo: true });
        },
      });
      if (focarAtivo) btnFechar?.focus();
      return;
    }
    if (modoPasseios && expansao()?.renderizarPasseiosCaderno) {
      expansao().renderizarPasseiosCaderno({
        pagEsquerda: elPagEsquerda,
        elDetalhe,
        estado,
        nomeDaIlha: id => NOME_ILHA[id] ?? '',
        aoVoltar: () => {
          tocar('clique');
          modoPasseios = false;
          renderizar(estadoAtual, { focarAtivo: true });
        },
      });
      if (focarAtivo) btnFechar?.focus();
      return;
    }
    const descobertasMap = mapaCaderno(estado);
    const totais = contagens(estado);
    const abasVisiveis = ABAS_CADERNO.filter(aba => (
      (aba.id !== 'misteriosa' || Boolean(estado?.ilhaNova?.aberta))
      && (aba.id !== 'alem' || Boolean(estado?.alem?.aberta && estado.alem.etapa !== 'chamado'))
      && (aba.id !== 'casas' || Boolean(estado?.casas?.aberta && estado.casas.etapa !== 'chamado'))
    ));
    if (!abasVisiveis.some(a => a.id === abaAtual)) {
      abaAtual = 'dragoes';
    }

    if (!selecionadaId || (!selecionadaId.startsWith('ovo:') && ENTRADA_POR_ID[selecionadaId]?.aba !== abaAtual)) {
      selecionadaId = escolherInicialDaAba(abaAtual, descobertasMap);
    }

    // Abas
    elAbas.replaceChildren(
      ...abasVisiveis.map((aba) => {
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
    const extrasAlem = [];
    // A régua só chega na mão dela na conversa com o dragão-folha
    if (abaAtual === 'alem' && alem()?.renderizarReguaCaderno && alem().estadoPegadas(estado).etapa !== 'amigo') {
      const btnRegua = document.createElement('button');
      btnRegua.type = 'button';
      btnRegua.className = 'aviso-botao';
      btnRegua.textContent = 'Régua de pegadas';
      btnRegua.addEventListener('click', () => {
        tocar('clique');
        modoRegua = true;
        renderizar(estadoAtual, { focarAtivo: true });
      });
      extrasAlem.push(btnRegua);
    }
    if (abaAtual === 'alem' && alem()?.renderizarDancaCaderno && estado?.alem?.mesa?.includes?.('jardim') && alem().estadoJardim(estado).etapa !== 'amigo') {
      const btnDanca = document.createElement('button');
      btnDanca.type = 'button';
      btnDanca.className = 'aviso-botao';
      btnDanca.textContent = 'A dança das abelhas';
      btnDanca.addEventListener('click', () => {
        tocar('clique');
        modoDanca = true;
        renderizar(estadoAtual, { focarAtivo: true });
      });
      extrasAlem.push(btnDanca);
    }
    if (abaAtual === 'alem' && alem()?.renderizarTresRumosCaderno && ['tres-rumos', 'morro', 'nome', 'festa', 'fim'].includes(estado?.alem?.etapa)) {
      const btnRumos = document.createElement('button');
      btnRumos.type = 'button';
      btnRumos.className = 'aviso-botao';
      btnRumos.textContent = 'Os três rumos';
      btnRumos.addEventListener('click', () => {
        tocar('clique');
        modoRumos = true;
        renderizar(estadoAtual, { focarAtivo: true });
      });
      extrasAlem.push(btnRumos);
    }
    if (abaAtual === 'alem' && estado?.alem?.etapa === 'fim' && aoAbrirMapaInteiro) {
      const btnMapaInteiro = document.createElement('button');
      btnMapaInteiro.type = 'button';
      btnMapaInteiro.className = 'aviso-botao';
      btnMapaInteiro.textContent = 'Ver cartão: O mapa inteiro';
      btnMapaInteiro.addEventListener('click', () => {
        tocar('clique');
        fechar();
        aoAbrirMapaInteiro();
      });
      extrasAlem.push(btnMapaInteiro);
    }
    if (abaAtual === 'casas' && estado?.casas?.etapa === 'fim' && aoAbrirSeteCasas) {
      const btnSeteCasas = document.createElement('button');
      btnSeteCasas.type = 'button';
      btnSeteCasas.className = 'aviso-botao';
      btnSeteCasas.textContent = 'Ver cartão: As sete casas';
      btnSeteCasas.addEventListener('click', () => {
        tocar('clique');
        fechar();
        aoAbrirSeteCasas();
      });
      extrasAlem.push(btnSeteCasas);
    }
    elCartoes.replaceChildren(
      ...(abaAtual === 'ceu' ? [criarCalendarioLuaEl(estado)] : []),
      ...(abaAtual === 'misteriosa' ? [criarSecaoOvos(estado)] : []),
      ...extrasAlem,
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
      // As casas que ainda não chegaram: contam no total, mas não têm página.
      ...Array.from({ length: abaAtual === 'casas' ? ABAS_CADERNO.find(a => a.id === 'casas').total - entradasAba.length : 0 }, () => {
        const vazio = document.createElement('div');
        vazio.className = 'cartao cartao--vazio';
        const small = document.createElement('small');
        small.textContent = 'ainda não';
        vazio.append(document.createTextNode('?'), small);
        return vazio;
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

  function abrir(estado, { aba, id, modoCadeia: cadeia = false, forcadaCadeia: forc = false, modoPasseios: passeios = false } = {}) {
    if (!elTela) return;
    aberto = true;
    estadoAtual = estado;
    modoCadeia = Boolean(cadeia);
    forcadaCadeia = Boolean(forc);
    modoPasseios = Boolean(passeios);
    const descobertasMap = mapaCaderno(estado);
    if (aba) abaAtual = aba;
    selecionadaId = id ?? escolherInicialDaAba(abaAtual, descobertasMap);
    elTela.hidden = false;
    renderizar(estado, { focarAtivo: true });
  }

  function fechar() {
    if (!aberto) return;
    aberto = false;
    modoCadeia = false;
    forcadaCadeia = false;
    modoPasseios = false;
    modoRegua = false;
    modoDanca = false;
    modoRumos = false;
    expansao()?.limparQuemComeQuemCaderno?.(elPagEsquerda);
    expansao()?.limparPasseiosCaderno?.(elPagEsquerda);
    alem()?.limparReguaCaderno?.(elPagEsquerda);
    alem()?.limparDancaCaderno?.(elPagEsquerda);
    alem()?.limparTresRumosCaderno?.(elPagEsquerda);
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

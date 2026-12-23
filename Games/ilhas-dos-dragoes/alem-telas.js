// alem-telas.js — telas novas da Fase 1 do “Além da névoa” (DOM/CSS, pedaço dinâmico).

import { tocar } from '../../shared/sons.js';
import { FOLHAS, centroDoQuadradoDasFolhas, origemDaFolha } from './folhas.js';
import { ILHA_DAS_PEGADAS, alturaDaIlhaDasPegadas, corDaIlhaDasPegadas } from './ilha-das-pegadas.js';
import { JARDIM_GIGANTE, alturaDoJardimGigante, corDoJardimGigante } from './jardim-gigante.js';
import {
  BURACO_AZUL, POCO_AZUL, alturaDoBuracoAzul, corDoBuracoAzul, escavarBuracoAzul,
} from './buraco-azul.js';
import {
  ILHA_DA_NEVOA, alturaDaIlhaDaNevoa, corDaIlhaDaNevoa,
} from './ilha-da-nevoa.js';
import {
  RUMOS_CERTOS, tentarQuadradoTresRumos,
} from './alem-fase5.js';
import { criarSvgTresRumos, renderizarPainelTresRumos } from './alem-telas-5.js';
import { ILHAS_PRONTAS } from './alem-ilhas.js';
import { ruido } from './mundo.js';
import {
  LUGARES_DA_MESA, lugaresDaMesaPara, pedidoDaMesa, quadradoDoLugar, respostasDaConta, textoDaConta,
} from './travessia.js';
import {
  proximoLugarDaMesa, tentarContaNaMesa, tentarQuadradoNaMesa, textoDaPistaAlem,
} from './alem-fase1.js';

const FIG = nome => `/figuras/dragoes/${nome}.svg`;
const COLUNAS_2 = [...FOLHAS[2].colunas];
const ROSA_SVG = `<svg class="mapa__rosa" viewBox="-50 -50 100 100" aria-label="Rosa dos ventos">
  <circle r="44" fill="#fffaf0" stroke="#8a5a2b" stroke-width="3"/>
  <polygon points="0,-40 7,-7 40,0 7,7 0,40 -7,7 -40,0 -7,-7" fill="#c9b48c" stroke="#8a5a2b" stroke-width="2"/>
  <polygon points="0,-40 7,-7 -7,-7" fill="#e8504a"/>
  <text y="-28" text-anchor="middle" font-family="Fredoka One" font-size="15" fill="#e8504a">N</text>
  <text y="38" text-anchor="middle" font-family="Fredoka One" font-size="13" fill="#23405a">S</text>
  <text x="31" y="5" text-anchor="middle" font-family="Fredoka One" font-size="13" fill="#23405a">L</text>
  <text x="-31" y="5" text-anchor="middle" font-family="Fredoka One" font-size="13" fill="#23405a">O</text></svg>`;

function posNoMapa(x, z, folha = 2) {
  const o = origemDaFolha(folha);
  return { left: `${((x - o.x) / 16).toFixed(2)}%`, top: `${((z - o.z) / 16).toFixed(2)}%` };
}

/**
 * A folha 2 começa como papel em branco. O que ela pôs na Mesa aparece desenhado: a ilha com o relevo e o mar em
 * volta dela, e a passagem como um risco de névoa na beira. O resto continua papel, e não névoa: papel quer dizer
 * “ninguém desenhou ainda”.
 */
export function desenharFolha2(canvas, feitos = []) {
  const N = canvas.width;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(N, N);
  const I = ILHA_DAS_PEGADAS;
  const o = origemDaFolha(2);
  const lista = Array.isArray(feitos) ? feitos : [];
  for (let py = 0; py < N; py += 1) {
    for (let px = 0; px < N; px += 1) {
      const x = o.x + (px + 0.5) * (1600 / N);
      const z = o.z + (py + 0.5) * (1600 / N);
      const grao = 1 + ruido(x / 9, z / 9, 5) * 0.012 + ruido(x / 130, z / 130, 3) * 0.02;
      let rgb = [252, 245, 226].map(c => c * grao);
      if (lista.includes('pegadas')) {
        const d = Math.hypot(x - I.x, z - I.z) + ruido(x / 40, z / 40, 9) * 14;
        const tinta = Math.max(0, Math.min(1, (I.raio * 1.42 - d) / 40));
        if (tinta > 0) {
          const y = alturaDaIlhaDasPegadas(x, z);
          let cor;
          if (y < 0) {
            const t = Math.min(1, -y / 8);
            cor = [96, 214, 224].map((c, i) => c + ([120, 176, 205][i] - c) * t);
          } else {
            const h = corDaIlhaDasPegadas(x, y, z, 0.3, ruido(x / 9, z / 9, 5));
            const luz = Math.max(0.74, Math.min(1.16, 1 + (alturaDaIlhaDasPegadas(x - 4, z - 4) - y) * 0.05));
            cor = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(c => c * luz);
          }
          rgb = rgb.map((c, i) => c + (cor[i] - c) * tinta);
        }
      }
      if (lista.includes('jardim')) {
        const J = JARDIM_GIGANTE;
        const d = Math.hypot(x - J.x, z - J.z) + ruido(x / 40, z / 40, 11) * 14;
        const tinta = Math.max(0, Math.min(1, (J.raio * 1.42 - d) / 40));
        if (tinta > 0) {
          const y = alturaDoJardimGigante(x, z);
          let cor;
          if (y < 0) {
            const t = Math.min(1, -y / 8);
            cor = [96, 214, 224].map((c, i) => c + ([120, 176, 205][i] - c) * t);
          } else {
            const h = corDoJardimGigante(x, y, z, 0.3, ruido(x / 9, z / 9, 7));
            const luz = Math.max(0.74, Math.min(1.16, 1 + (alturaDoJardimGigante(x - 4, z - 4) - y) * 0.05));
            cor = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map(c => c * luz);
          }
          rgb = rgb.map((c, i) => c + (cor[i] - c) * tinta);
        }
      }
      if (lista.includes('azul')) {
        const B = BURACO_AZUL;
        const d = Math.hypot(x - B.x, z - B.z) + ruido(x / 40, z / 40, 13) * 12;
        const tinta = Math.max(0, Math.min(1, (B.raio * 1.38 - d) / 36));
        if (tinta > 0) {
          const y = escavarBuracoAzul(x, z, alturaDoBuracoAzul(x, z));
          let cor;
          if (Math.hypot(x - POCO_AZUL.x, z - POCO_AZUL.z) <= POCO_AZUL.raio + 2) {
            cor = [10, 34, 68];
          } else if (y < 0) {
            const t = Math.min(1, -y / 8);
            cor = [96, 214, 224].map((c, i) => c + ([100, 165, 198][i] - c) * t);
          } else {
            const h = corDoBuracoAzul(x, y, z, 0.25, ruido(x / 9, z / 9, 9));
            cor = [(h >> 16) & 255, (h >> 8) & 255, h & 255];
          }
          rgb = rgb.map((c, i) => c + (cor[i] - c) * tinta);
        }
      }
      if (lista.includes('nevoa')) {
        const Nv = ILHA_DA_NEVOA;
        const d = Math.hypot(x - Nv.x, z - Nv.z) + ruido(x / 40, z / 40, 15) * 12;
        const tinta = Math.max(0, Math.min(1, (Nv.raio * 1.35 - d) / 34));
        if (tinta > 0) {
          const y = alturaDaIlhaDaNevoa(x, z);
          let cor;
          if (y < 0) {
            const t = Math.min(1, -y / 8);
            cor = [96, 214, 224].map((c, i) => c + ([100, 165, 198][i] - c) * t);
          } else {
            const h = corDaIlhaDaNevoa(x, y, z, 0.2, ruido(x / 9, z / 9, 11));
            cor = [(h >> 16) & 255, (h >> 8) & 255, h & 255];
          }
          rgb = rgb.map((c, i) => c + (cor[i] - c) * tinta);
        }
      }
      const k = (py * N + px) * 4;
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * O cartão “A metade rasgada” (Etapa N1A). Mesma marcação da referência R4 (`folhaRasgada`).
 * Mostra a folha 1 com a beirada leste rasgada ao lado da metade que falta.
 */
export function criarFolhaRasgadaTela({ desenharMapa, aoConcluir, aoFechar } = {}) {
  let raiz = null;
  let aberta = false;
  let canvas = null;
  let btnPronto = null;

  function garantirDom() {
    if (raiz) return;
    raiz = document.createElement('section');
    raiz.id = 'tela-folha-rasgada';
    raiz.className = 'sobreposicao';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-labelledby', 'titulo-rasgada');
    raiz.hidden = true;

    const cartao = document.createElement('div');
    cartao.className = 'cartao-modal rasgada';

    const h2 = document.createElement('h2');
    h2.id = 'titulo-rasgada';
    h2.textContent = 'A metade rasgada';

    const mapas = document.createElement('div');
    mapas.className = 'rasgada__mapas';

    const folha = document.createElement('div');
    folha.className = 'rasgada__folha';
    canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 320;
    canvas.setAttribute('aria-label', 'Metade esquerda do mapa, com a beirada rasgada');
    folha.append(canvas);

    const falta = document.createElement('div');
    falta.className = 'rasgada__falta';
    falta.setAttribute('aria-hidden', 'true');
    const interr = document.createElement('span');
    interr.textContent = '?';
    falta.append(interr);

    mapas.append(folha, falta);

    const p = document.createElement('p');
    const b = document.createElement('b');
    b.textContent = 'Coruja: ';
    p.append(
      b,
      document.createTextNode(
        'Minha avó desenhou o mapa inteiro. A outra metade sumiu na névoa. Ela dizia: “Quem faz a névoa não é mau. É só quietinho.”',
      ),
    );

    const acoes = document.createElement('div');
    acoes.className = 'acoes-modal';
    btnPronto = document.createElement('button');
    btnPronto.type = 'button';
    btnPronto.className = 'botao-primario';
    btnPronto.textContent = 'Vou procurar a outra metade!';
    btnPronto.addEventListener('click', () => {
      tocar('clique');
      fechar({ concluir: true });
    });
    acoes.append(btnPronto);

    cartao.append(h2, mapas, p, acoes);
    raiz.append(cartao);
    document.body.append(raiz);
  }

  function abrir() {
    garantirDom();
    if (canvas && desenharMapa) {
      desenharMapa(canvas);
    }
    aberta = true;
    raiz.hidden = false;
    btnPronto?.focus();
  }

  function fechar({ concluir = false } = {}) {
    if (!aberta) return;
    aberta = false;
    if (raiz) raiz.hidden = true;
    if (concluir) {
      aoConcluir?.();
    } else {
      aoFechar?.();
    }
  }

  function tratarTecla(e) {
    if (!aberta) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      tocar('clique');
      fechar({ concluir: false });
      return true;
    }
    if (e.code === 'Enter') {
      e.preventDefault();
      tocar('clique');
      fechar({ concluir: true });
      return true;
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      btnPronto?.focus();
      return true;
    }
    return false;
  }

  return {
    abrir,
    fechar: () => fechar({ concluir: false }),
    tratarTecla,
    estaAberta: () => aberta,
  };
}

/**
 * A Mesa do Mapa (Etapa N1D). Usa as mesmas classes da referência R4 (`mesa`).
 * Permite jogar tanto com mouse quanto 100% pelo teclado (setas nos 64 quadrados, Enter escolhe, Esc fecha).
 */
export function criarMesaDoMapaTela({ aoAtualizarEstado, aoFechar } = {}) {
  let raiz = null;
  let aberta = false;
  let estadoAtual = null;
  let canvas = null;
  let camadaMarcas = null;
  let elLegenda = null;
  let elPedidoWrap = null;
  let btnFechar = null;

  // O foco do teclado começa no canto (I1), e não no I5: lá ele já seria a resposta da passagem.
  let focoCol = 0; // 0..7 (I..P)
  let focoLin = 0; // 0..7 (1..8)
  let modo = 'pedido'; // 'pedido' | 'conta' | 'pronta'
  let lugarConta = null;
  let dica = '';
  let tentativa = 0;
  let ultimosFeitos = '';

  const quadradoFoco = () => `${COLUNAS_2[focoCol]}${focoLin + 1}`;

  function garantirDom() {
    if (raiz) return;
    raiz = document.createElement('section');
    raiz.id = 'tela-mesa';
    raiz.className = 'tela tela--mapa tela--mesa';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-label', 'Mesa do Mapa');
    raiz.hidden = true;

    const folha = document.createElement('div');
    folha.className = 'folha';

    btnFechar = document.createElement('button');
    btnFechar.type = 'button';
    btnFechar.className = 'fechar';
    btnFechar.setAttribute('aria-label', 'Fechar a Mesa do Mapa');
    btnFechar.textContent = '✕';
    btnFechar.addEventListener('click', () => {
      tocar('clique');
      fechar();
    });

    const mapa = document.createElement('div');
    mapa.className = 'mapa';
    canvas = document.createElement('canvas');
    canvas.className = 'mapa__canvas';
    canvas.width = 320;
    canvas.height = 320;

    const grade = document.createElement('div');
    grade.className = 'mapa__grade';
    grade.innerHTML = '<span></span>'.repeat(64);

    const letras = document.createElement('div');
    letras.className = 'mapa__letras';
    letras.innerHTML = COLUNAS_2.map(l => `<span>${l}</span>`).join('');

    const numeros = document.createElement('div');
    numeros.className = 'mapa__numeros';
    numeros.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `<span>${n}</span>`).join('');

    camadaMarcas = document.createElement('div');
    camadaMarcas.className = 'mapa__marcas';

    const rosaWrap = document.createElement('div');
    rosaWrap.innerHTML = ROSA_SVG;

    mapa.append(canvas, grade, letras, numeros, camadaMarcas, rosaWrap.firstChild);
    mapa.addEventListener('click', (e) => {
      if (!aberta || modo !== 'pedido' || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const fx = (e.clientX - rect.left) / rect.width;
      const fz = (e.clientY - rect.top) / rect.height;
      if (fx < 0 || fx > 1 || fz < 0 || fz > 1) return;
      focoCol = Math.min(7, Math.max(0, Math.floor(fx * 8)));
      focoLin = Math.min(7, Math.max(0, Math.floor(fz * 8)));
      escolherQuadrado(quadradoFoco());
    });

    const lado = document.createElement('div');
    lado.className = 'mapa__lado';

    const h2 = document.createElement('h2');
    h2.textContent = 'Mesa do Mapa';

    elLegenda = document.createElement('ul');
    elLegenda.className = 'mesa__legenda';

    elPedidoWrap = document.createElement('div');

    const escala = document.createElement('div');
    escala.className = 'mapa__escala';
    escala.innerHTML = '<i></i><span>1 quadrado = 200 metros</span>';

    lado.append(h2, elLegenda, elPedidoWrap, escala);
    folha.append(btnFechar, mapa, lado);
    raiz.append(folha);
    document.body.append(raiz);
  }

  function escolherQuadrado(q) {
    if (!estadoAtual || modo !== 'pedido') return;
    if (estadoAtual.alem?.etapa === 'tres-rumos') {
      const res = tentarQuadradoTresRumos(estadoAtual, q);
      if (!res.acertou) {
        dica = res.dica;
        renderizar();
        return;
      }
      tocar('acerto');
      dica = '';
      estadoAtual = res.estado;
      aoAtualizarEstado?.(estadoAtual, res.eventos);
      modo = 'pronta';
      renderizar();
      focarBotaoDoPedido();
      return;
    }
    tentativa += 1;
    const res = tentarQuadradoNaMesa(estadoAtual, q, { tentativa });
    if (!res.acertou) {
      dica = res.dica;
      renderizar();
      return;
    }
    dica = '';
    tentativa = 0;
    if (res.pedirConta && res.lugar) {
      tocar('acerto');
      modo = 'conta';
      lugarConta = res.lugar;
      renderizar();
      focarBotaoDoPedido();
      return;
    }
    tocar('acerto');
    estadoAtual = res.estado;
    aoAtualizarEstado?.(estadoAtual);
    modo = res.pronto ? 'pronta' : 'pedido';
    lugarConta = null;
    renderizar();
    if (modo === 'pronta') focarBotaoDoPedido();
  }

  /** Na conta e no mapa pronto, o foco vai para os botões: com ele no ✕, o Enter fecharia a Mesa. */
  function focarBotaoDoPedido(indice = 0) {
    const botoes = elPedidoWrap ? [...elPedidoWrap.querySelectorAll('button')] : [];
    botoes[Math.max(0, Math.min(botoes.length - 1, indice))]?.focus();
  }

  function escolherRespostaConta(valor) {
    if (!estadoAtual || modo !== 'conta' || !lugarConta) return;
    const res = tentarContaNaMesa(estadoAtual, lugarConta.id, valor);
    if (!res.acertou) {
      const indice = respostasDaConta(lugarConta.id).indexOf(valor);
      dica = res.dica;
      renderizar();
      focarBotaoDoPedido(indice);
      return;
    }
    tocar('acerto');
    dica = '';
    estadoAtual = res.estado;
    aoAtualizarEstado?.(estadoAtual);
    modo = res.pronto ? 'pronta' : 'pedido';
    lugarConta = null;
    renderizar();
    focarBotaoDoPedido();
  }

  function renderizar() {
    if (!aberta || !estadoAtual || !canvas || !camadaMarcas || !elLegenda || !elPedidoWrap) return;
    const mesaFeita = estadoAtual.alem?.mesa ?? [];
    const etapaAlem = estadoAtual.alem?.etapa ?? 'mesa';
    const disponiveis = lugaresDaMesaPara(etapaAlem, ILHAS_PRONTAS);
    const vez = proximoLugarDaMesa(mesaFeita, etapaAlem);
    const jaPos = modo === 'conta' && lugarConta
      ? [...new Set([...mesaFeita, lugarConta.id])]
      : (modo === 'pronta' ? disponiveis.map(l => l.id) : mesaFeita);
    const chaveCanvas = jaPos.join(',');
    if (chaveCanvas !== ultimosFeitos) {
      ultimosFeitos = chaveCanvas;
      desenharFolha2(canvas, jaPos);
    }

    const marcas = [];
    // No Passeio o quadrado pisca desde o começo; nos outros níveis, depois de 2 enganos.
    if (modo === 'pedido' && vez && ((estadoAtual.nivel ?? 'aventura') === 'passeio' || tentativa >= 2)) {
      const c = centroDoQuadradoDasFolhas(quadradoDoLugar(vez.id));
      if (c) {
        const p = document.createElement('div');
        p.className = 'mesa__quadrado mesa__quadrado--pisca';
        Object.assign(p.style, posNoMapa(c.x, c.z, 2));
        marcas.push(p);
      }
    }
    if (modo === 'pedido') {
      const cFoco = centroDoQuadradoDasFolhas(quadradoFoco());
      if (cFoco) {
        const f = document.createElement('div');
        f.className = 'mesa__quadrado mesa__quadrado--foco';
        Object.assign(f.style, posNoMapa(cFoco.x, cFoco.z, 2));
        marcas.push(f);
      }
    }
    for (const id of jaPos) {
      const l = LUGARES_DA_MESA.find(v => v.id === id);
      const c = centroDoQuadradoDasFolhas(quadradoDoLugar(id));
      if (!l || !c) continue;
      const m = document.createElement('div');
      m.className = 'mapa__marca mapa__marca--feita';
      Object.assign(m.style, posNoMapa(c.x, c.z, 2));
      const img = document.createElement('img');
      img.src = FIG(l.figura);
      img.alt = l.nome;
      m.append(img);
      marcas.push(m);
    }
    if (etapaAlem === 'tres-rumos' && modo === 'pedido') {
      const rumosVis = (estadoAtual.nivel ?? 'aventura') === 'passeio'
        ? { ...RUMOS_CERTOS, ...(estadoAtual.alem?.rumos ?? {}) }
        : (estadoAtual.alem?.rumos ?? {});
      marcas.push(criarSvgTresRumos(rumosVis));
      camadaMarcas.replaceChildren(...marcas);
      renderizarPainelTresRumos({
        container: elPedidoWrap,
        estado: estadoAtual,
        dicaQuadrado: dica,
        aoTrocarEstado: (prox) => {
          estadoAtual = prox;
          dica = '';
          aoAtualizarEstado?.(prox);
          renderizar();
        },
      });
      elLegenda.replaceChildren();
      return;
    }
    camadaMarcas.replaceChildren(...marcas);

    elLegenda.replaceChildren(...disponiveis.map((l) => {
      const pronto = jaPos.includes(l.id);
      const agora = !pronto && l.id === vez?.id;
      const li = document.createElement('li');
      li.className = `mesa__item${pronto ? ' mesa__item--pronto' : ''}${agora ? ' mesa__item--vez' : ''}`;
      const img = document.createElement('img');
      img.src = FIG(l.figura);
      img.alt = '';
      const b = document.createElement('b');
      b.textContent = l.nome;
      const span = document.createElement('span');
      span.textContent = pronto ? quadradoDoLugar(l.id) : (agora ? 'agora' : '');
      li.append(img, b, span);
      return li;
    }));

    const filhosPedido = [];
    if (modo === 'conta' && lugarConta) {
      const conta = textoDaConta(lugarConta.id);
      const box = document.createElement('div');
      box.className = 'mesa__pedido';
      const h3 = document.createElement('h3');
      h3.textContent = 'Que distância é essa?';
      const p = document.createElement('p');
      p.textContent = conta?.pergunta ?? '';
      const resp = document.createElement('div');
      resp.className = 'mesa__respostas';
      for (const r of respostasDaConta(lugarConta.id)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mesa__resposta';
        btn.textContent = `${r} m`;
        btn.addEventListener('click', () => {
          tocar('clique');
          escolherRespostaConta(r);
        });
        resp.append(btn);
      }
      box.append(h3, p, resp);
      filhosPedido.push(box);
    } else if (modo === 'pronta') {
      const box = document.createElement('div');
      box.className = 'mesa__pedido mesa__pedido--pronto';
      const h3 = document.createElement('h3');
      const primeira = etapaAlem === 'pegadas';
      h3.textContent = primeira ? 'O mapa começou!' : 'O mapa está pronto!';
      const p = document.createElement('p');
      p.textContent = primeira
        ? 'Antes era só papel. Agora tem uma ilha, e foi você quem desenhou.'
        : 'Tem ilha nova no mapa, e foi você quem desenhou.';
      const pAgora = document.createElement('p');
      pAgora.className = 'mesa__agora';
      const agora = document.createElement('b');
      agora.textContent = 'Agora: ';
      pAgora.append(agora, document.createTextNode(textoDaPistaAlem(estadoAtual, estadoAtual.nivel ?? 'aventura')?.texto ?? ''));
      const pConta = document.createElement('p');
      pConta.className = 'mesa__conta';
      const ultimoId = disponiveis[disponiveis.length - 1]?.id ?? 'pegadas';
      pConta.textContent = textoDaConta(ultimoId)?.resumo ?? '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'botao-primario';
      btn.textContent = 'Guardar o mapa';
      btn.addEventListener('click', () => {
        tocar('clique');
        fechar();
      });
      box.append(h3, p, pConta, pAgora, btn);
      filhosPedido.push(box);
    } else if (vez) {
      const box = document.createElement('div');
      box.className = 'mesa__pedido';
      const h3 = document.createElement('h3');
      const img = document.createElement('img');
      img.src = FIG(vez.figura);
      img.alt = '';
      h3.append(img, document.createTextNode(` ${vez.nome}`));
      const p = document.createElement('p');
      p.textContent = pedidoDaMesa(vez.id, estadoAtual.nivel ?? 'aventura');
      box.append(h3, p);
      filhosPedido.push(box);
    }

    if (dica) {
      const pDica = document.createElement('p');
      pDica.className = 'mesa__dica';
      const img = document.createElement('img');
      img.src = FIG('coruja');
      img.alt = '';
      const span = document.createElement('span');
      span.textContent = dica;
      pDica.append(img, span);
      filhosPedido.push(pDica);
    }

    elPedidoWrap.replaceChildren(...filhosPedido);
  }

  function abrir(estado, opcoesDev = null) {
    garantirDom();
    estadoAtual = estado;
    const vez = proximoLugarDaMesa(estado?.alem?.mesa, estado?.alem?.etapa);
    modo = opcoesDev?.modo ?? (vez ? 'pedido' : 'pronta');
    lugarConta = opcoesDev?.modo === 'conta' ? (vez ?? LUGARES_DA_MESA[2]) : null;
    dica = opcoesDev?.dica ?? '';
    tentativa = 0;
    focoCol = 0;
    focoLin = 0;
    ultimosFeitos = '';
    aberta = true;
    raiz.hidden = false;
    renderizar();
    if (modo === 'pronta' || modo === 'conta' || estado?.alem?.etapa === 'tres-rumos') {
      (elPedidoWrap?.querySelector('button') ?? btnFechar)?.focus();
    } else {
      btnFechar?.focus();
    }
  }

  function fechar() {
    if (!aberta) return;
    aberta = false;
    if (raiz) raiz.hidden = true;
    aoFechar?.();
  }

  function tratarTecla(e) {
    if (!aberta) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      tocar('clique');
      fechar();
      return true;
    }
    // Nos três rumos, Enter e Espaço apertam o botão de rumo que tem o foco; as setas continuam no mapa.
    const botaoDoLado = document.activeElement?.tagName === 'BUTTON' && elPedidoWrap?.contains(document.activeElement);
    if (modo === 'pedido' && botaoDoLado && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      document.activeElement.click();
      return true;
    }
    if (modo === 'pedido') {
      // Com as setas, o foco passa para o mapa: o Enter seguinte marca o quadrado, e não o botão.
      if (botaoDoLado && e.code.startsWith('Arrow')) document.activeElement.blur();
      if (e.code === 'ArrowRight') {
        e.preventDefault();
        focoCol = Math.min(7, focoCol + 1);
        renderizar();
        return true;
      }
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        focoCol = Math.max(0, focoCol - 1);
        renderizar();
        return true;
      }
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        focoLin = Math.min(7, focoLin + 1);
        renderizar();
        return true;
      }
      if (e.code === 'ArrowUp') {
        e.preventDefault();
        focoLin = Math.max(0, focoLin - 1);
        renderizar();
        return true;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        escolherQuadrado(quadradoFoco());
        return true;
      }
    }
    if (modo === 'conta' && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
      e.preventDefault();
      const botoes = [...(elPedidoWrap?.querySelectorAll('.mesa__resposta') ?? [])];
      const i = botoes.indexOf(document.activeElement);
      const passo = e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1;
      const j = i === -1 ? 0 : Math.max(0, Math.min(botoes.length - 1, i + passo));
      botoes[j]?.focus();
      return true;
    }
    if (e.code === 'Tab' && raiz) {
      const focaveis = Array.from(raiz.querySelectorAll('button:not([disabled])'));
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

  return {
    abrir,
    fechar,
    tratarTecla,
    estaAberta: () => aberta,
  };
}

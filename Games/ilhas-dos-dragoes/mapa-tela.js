import { TAMANHO_DA_FOLHA, folhaDe, origemDaFolha } from './folhas.js';
import {
  LUGARES, alturaDoTerreno, corDoChao, ilhasDaFolha, inclinacao, quadradoDe, ruido, rumoDe,
} from './mundo.js';
import { deBase64, nevoaSuave } from './mapa.js';
import { contagens, mapaCaderno } from './caderno.js';
import { RUMOS_EXTENSO } from './falas.js';
import { pistaAtual, textoDaPista } from './pistas.js';
import { tocar } from '../../shared/sons.js';

function hexParaRgb(h) {
  return [(h >> 16) & 255, (h >> 8) & 255, h & 255];
}

/**
 * Desenha o mapa do relevo de uma folha misturado com a névoa de papel, igual à interface.js da referência.
 */
export function desenharMapa(canvas, { explorado = () => 1, folha = 1 } = {}) {
  const origem = origemDaFolha(folha);
  const N = canvas.width;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(N, N);
  const raso = [96, 214, 224];
  const fundo = [38, 110, 170];
  const nevoa = [241, 236, 224];

  for (let py = 0; py < N; py += 1) {
    for (let px = 0; px < N; px += 1) {
      const x = origem.x + (px + 0.5) * (TAMANHO_DA_FOLHA / N);
      const z = origem.z + (py + 0.5) * (TAMANHO_DA_FOLHA / N);
      const y = alturaDoTerreno(x, z);
      let rgb;
      if (y < 0) {
        const t = Math.min(1, -y / 8);
        rgb = raso.map((c, i) => c + (fundo[i] - c) * t);
      } else {
        rgb = hexParaRgb(corDoChao(x, y, z, inclinacao(x, z, 4), ruido(x / 9, z / 9, 5)));
        const dh = alturaDoTerreno(x - 4, z - 4) - y;
        const luz = Math.max(0.72, Math.min(1.18, 1 + dh * 0.05));
        rgb = rgb.map(c => c * luz);
      }
      const visto = explorado(x, z);
      if (visto < 1) {
        const n = ruido(x / 140, z / 140, 3) * 0.06 + ruido(x / 55, z / 55, 8) * 0.03;
        const cor = nevoa.map(c => c * (0.95 + n));
        rgb = rgb.map((c, i) => c * visto + cor[i] * (1 - visto));
      }
      const k = (py * N + px) * 4;
      img.data[k] = rgb[0];
      img.data[k + 1] = rgb[1];
      img.data[k + 2] = rgb[2];
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

/** Converte `(x, z)` do mundo em `%` do mapa da folha (para posicionar marcas em HTML). */
export const noMapa = (x, z, folha = 1) => {
  const origem = origemDaFolha(folha);
  return {
    left: `${((x - origem.x) / TAMANHO_DA_FOLHA) * 100}%`,
    top: `${((z - origem.z) / TAMANHO_DA_FOLHA) * 100}%`,
  };
};

/** O contrário de `noMapa`: a fração clicada (0 a 1) vira um ponto do mundo. */
export function doMapa(fx, fz, folha = 1) {
  const origem = origemDaFolha(folha);
  // A beira leste da folha 1 é a divisa, que já pertence à folha 2.
  return { x: origem.x + Math.min(fx, 0.99999) * TAMANHO_DA_FOLHA, z: origem.z + fz * TAMANHO_DA_FOLHA };
}

const ICONE_LISTA_ILHAS = {
  ninho: 'ovo',
  floresta: 'cogumelo',
  lagoa: 'ilha',
  vulcao: 'vulcao',
  gelo: 'montanha-neve',
  canion: 'deserto',
  misteriosa: 'ilha',
};

/**
 * Controla a tela cheia do Mapa do Arquipélago (`M`):
 * - redesenha o canvas de relevo + névoa apenas quando a string base64 da névoa muda;
 * - permite clicar para pôr/tirar alfinete;
 * - mostra seta do dragão, lugares descobertos, mirantes ativos, marca da pista (menos Desafio) e lista das ilhas.
 */
export function criarMapaTela({ aoFechar, aoAlternarAlfinete } = {}) {
  const elTela = document.getElementById('tela-mapa');
  const canvas = document.getElementById('mapa-canvas');
  const camadaMarcas = document.getElementById('mapa-marcas');
  const elOnde = document.getElementById('mapa-onde');
  const elLista = document.getElementById('mapa-ilhas-lista');
  const btnFechar = document.getElementById('btn-fechar-mapa');
  const elMapaBox = canvas?.closest('.mapa');

  const PAGINA = 1; // a página I–P chega na Etapa N1D do “Além da névoa”
  let aberto = false;
  let ultimaNevoa = null;
  let estadoAtual = null;

  btnFechar?.addEventListener('click', () => {
    tocar('clique');
    fechar();
  });

  elMapaBox?.addEventListener('click', (e) => {
    if (!aberto || !canvas || !aoAlternarAlfinete) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const fx = (e.clientX - rect.left) / rect.width;
    const fz = (e.clientY - rect.top) / rect.height;
    if (fx < 0 || fx > 1 || fz < 0 || fz > 1) return;
    tocar('clique');
    estadoAtual = aoAlternarAlfinete(doMapa(fx, fz, PAGINA)) ?? estadoAtual;
    if (estadoAtual) renderizar(estadoAtual);
  });

  function iconeNoMapa({ x, z, figura, rotulo, classe = '' }) {
    const el = document.createElement('div');
    el.className = `mapa__marca ${classe}`.trim();
    Object.assign(el.style, noMapa(x, z));
    const img = document.createElement('img');
    img.src = `/figuras/dragoes/${figura}.svg`;
    img.alt = '';
    el.append(img);
    if (rotulo) {
      const span = document.createElement('span');
      span.textContent = rotulo;
      el.append(span);
    }
    return el;
  }

  function renderizar(estado) {
    if (!canvas || !camadaMarcas) return;
    estadoAtual = estado;
    const nevoaStr = estado.mapa || '';
    const bits = deBase64(nevoaStr);

    // Só redesenha o canvas de 320x320 quando a névoa mudou
    if (nevoaStr !== ultimaNevoa) {
      ultimaNevoa = nevoaStr;
      desenharMapa(canvas, {
        explorado: (x, z) => nevoaSuave(bits, x, z),
      });
    }

    const ilhas = ilhasDaFolha(PAGINA);
    const mirantesAtivos = new Set(estado.mirantes ?? []);
    const descobertas = mapaCaderno(estado);
    const ilhasConhecidas = new Set(
      ilhas
        .filter(i => mirantesAtivos.has(i.id) || (estado.ilhasConhecidas ?? []).includes(i.id) || i.id === 'ninho')
        .map(i => i.id),
    );
    const ID_ENTRADA_ILHA_MAPA = {
      ninho: 'ilha-do-ninho',
      floresta: 'floresta-dos-cogumelos',
      vulcao: 'monte-brasa',
      gelo: 'picos-gelados',
      lagoa: 'lagoa-de-cristal',
      canion: 'canion-cantante',
      misteriosa: 'ilha-misteriosa',
    };
    // Na demo, o mirante/ilha descoberta no caderno também aparece revelada
    for (const ilha of ilhas) {
      const idCadernoIlha = ID_ENTRADA_ILHA_MAPA[ilha.id];
      if (idCadernoIlha && descobertas[idCadernoIlha]) {
        ilhasConhecidas.add(ilha.id);
      }
    }

    const marcas = [];
    for (const l of LUGARES) {
      if (l.tipo === 'mirante' && (mirantesAtivos.has(l.ilha) || ilhasConhecidas.has(l.ilha))) {
        marcas.push(iconeNoMapa({ x: l.x, z: l.z, figura: 'bussola', classe: 'mapa__marca--mirante' }));
      }
      if (l.tipo === 'ninho' && descobertas['o-ninho']) {
        marcas.push(iconeNoMapa({ x: l.x, z: l.z, figura: 'ovo' }));
      }
      if (l.tipo === 'coruja' && descobertas['casa-da-coruja']) {
        marcas.push(iconeNoMapa({ x: l.x, z: l.z, figura: 'coruja' }));
      }
      if (l.tipo === 'relogio' && descobertas['relogio-de-sol']) {
        marcas.push(iconeNoMapa({ x: l.x, z: l.z, figura: 'bussola' }));
      }
    }

    for (const ilha of ilhas) {
      if (!ilhasConhecidas.has(ilha.id)) continue;
      const nomeEl = document.createElement('div');
      nomeEl.className = 'mapa__nome';
      Object.assign(nomeEl.style, noMapa(ilha.x, ilha.z + ilha.raio * 0.62));
      nomeEl.textContent = ilha.nome;
      marcas.push(nomeEl);
    }

    // Marca da pista atual (visível em Passeio e Aventura, oculta em Desafio)
    const idPista = estado.pistaAtual ?? pistaAtual(estado);
    const infoPista = textoDaPista(idPista, estado, estado.nivel);
    if (estado.nivel !== 'desafio' && infoPista.marco) {
      marcas.push(iconeNoMapa({
        x: infoPista.marco.x,
        z: infoPista.marco.z,
        figura: infoPista.marco.figura || 'dragao',
        classe: 'mapa__marca--pista',
        rotulo: infoPista.marco.rotulo,
      }));
    }

    // Alfinete escolhido pela exploradora
    if (estado.alfinete && folhaDe(estado.alfinete.x) === PAGINA) {
      marcas.push(iconeNoMapa({
        x: estado.alfinete.x,
        z: estado.alfinete.z,
        figura: 'estrela',
        classe: 'mapa__marca--alfinete',
      }));
    }

    // Seta da posição e direção do dragão (só na página em que ela está)
    if (folhaDe(estado.posicao.x) === PAGINA) {
      const voce = document.createElement('div');
      voce.className = 'mapa__voce';
      Object.assign(voce.style, noMapa(estado.posicao.x, estado.posicao.z));
      voce.style.transform = `translate(-50%, -50%) rotate(${estado.posicao.direcao}deg)`;
      marcas.push(voce);
    }

    camadaMarcas.replaceChildren(...marcas);

    if (elOnde) {
      const quad = quadradoDe(estado.posicao.x, estado.posicao.z);
      const rumo = RUMOS_EXTENSO[rumoDe(estado.posicao.direcao)] ?? 'norte';
      const acao = estado.posicao.modo === 'chao' ? 'no chão' : 'voando';
      elOnde.textContent = `Você está no quadrado ${quad}, ${acao} para o ${rumo}.`;
    }

    if (elLista) {
      const c = contagens(estado);
      const ilhasOrdenadas = [
        ...ilhas.filter(i => ilhasConhecidas.has(i.id)),
        ...ilhas.filter(i => !ilhasConhecidas.has(i.id)),
      ];
      const itensLista = ilhasOrdenadas.map((ilha) => {
        const li = document.createElement('li');
        const conhecida = ilhasConhecidas.has(ilha.id);
        if (!conhecida) li.className = 'nevoa';

        const img = document.createElement('img');
        img.src = `/figuras/dragoes/${ICONE_LISTA_ILHAS[ilha.id] || 'ilha'}.svg`;
        img.alt = '';

        const b = document.createElement('b');
        b.textContent = conhecida ? ilha.nome : '???';

        li.append(img, b);
        if (conhecida) {
          const stats = c.porIlha[ilha.id] ?? { tem: 0, total: 1 };
          const pct = stats.total > 0 ? Math.round((stats.tem / stats.total) * 100) : 0;
          const bar = document.createElement('span');
          bar.className = 'barrinha';
          const fill = document.createElement('i');
          fill.style.width = `${pct}%`;
          bar.append(fill);
          li.append(bar);
        } else {
          const span = document.createElement('span');
          span.textContent = ilha.id === 'misteriosa' ? 'no quadrado C7' : 'suba num mirante';
          li.append(span);
        }
        return li;
      });

      // Ilhas do céu no fim da lista
      const liCeu = document.createElement('li');
      const ceuConhecida = Boolean(descobertas['ilhas-do-ceu']);
      if (!ceuConhecida) liCeu.className = 'nevoa';
      const imgCeu = document.createElement('img');
      imgCeu.src = '/figuras/dragoes/nuvem.svg';
      imgCeu.alt = '';
      const bCeu = document.createElement('b');
      bCeu.textContent = ceuConhecida ? 'Ilhas do Céu' : '???';
      liCeu.append(imgCeu, bCeu);
      if (ceuConhecida) {
        const stats = c.porIlha.ceu ?? { tem: 0, total: 1 };
        const pct = stats.total > 0 ? Math.round((stats.tem / stats.total) * 100) : 0;
        const bar = document.createElement('span');
        bar.className = 'barrinha';
        const fill = document.createElement('i');
        fill.style.width = `${pct}%`;
        bar.append(fill);
        liCeu.append(bar);
      } else {
        const spanCeu = document.createElement('span');
        spanCeu.textContent = 'lá no alto…';
        liCeu.append(spanCeu);
      }
      itensLista.push(liCeu);

      elLista.replaceChildren(...itensLista);
    }
  }

  function tratarTecla(e) {
    if (!aberto) return false;
    if (e.code === 'Escape' || e.code === 'KeyM') {
      e.preventDefault();
      tocar('clique');
      fechar();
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

  function abrir(estado) {
    if (!elTela) return;
    aberto = true;
    elTela.hidden = false;
    renderizar(estado);
    btnFechar?.focus();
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
    renderizar,
  };
}

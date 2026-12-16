/**
 * helicoptero.js — voo arcade do Helicóptero de resgate (P20, Fase E): decolagem com ↑, altura
 * automática que sobe sozinha por cima dos prédios (nunca bate), pouso no H com Espaço e, no
 * nível longo, três alturas com Q e E (D7).
 *
 * O modelo é o voo da J16 (`Games/ilhas-dos-dragoes/voo.js`: subpassos de 0,05 s, entrada e
 * contexto), mais simples: sem nado, sem idade e sem pouso livre. A “altura do chão” vem das
 * construções do mapa (retângulos com altura, numa grade), das árvores grandes e dos marcos.
 *
 * Fases: `pousado` → (↑) `decolando` → `voando` → (Espaço perto de um H) `pousando` → `pousado`.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA, limitesDoMapa, retanguloDaConstrucao } from './mapa.js';

export const PASSO_VOO = 0.05;
/** Velocidade de cruzeiro (m/s) por nível; o carro anda a 7–9. */
export const VELOCIDADE_HELI_POR_NIVEL = Object.freeze({ curto: 9, medio: 10, longo: 11, livre: 10 });
export const VELOCIDADE_RE_HELI = 3;
export const ACELERACAO_HELI = 5;
export const FREIO_HELI = 10;
/** Soltando ↑, ele para no ar em pouco mais de 1 s (como o carro, só anda quem segura a seta). */
export const ATRITO_HELI = 7.5;
export const GIRO_HELI = 1.45; // rad/s
export const ACELERACAO_GIRO = 7; // rad/s²
export const SUBIDA_HELI = 7.5; // m/s
export const DESCIDA_HELI = 4.5; // m/s
/** Alturas do nível longo (Q e E); nos outros níveis é sempre a do meio. */
export const ALTURAS_DO_VOO = Object.freeze({ baixo: 10, medio: 16, alto: 24 });
export const BANDAS_DO_VOO = Object.freeze(['baixo', 'medio', 'alto']);
/** Folga por cima do que houver embaixo e à frente. */
export const FOLGA_DO_VOO = 4.5;
/** Raio do helicóptero (hélice) para a altura do chão. */
export const RAIO_HELI = 2.6;
/** Altura a partir da qual ele já pode andar para a frente depois de decolar. */
export const ALTURA_PARA_ANDAR = 3;
/** Distância (horizontal) do H em que o pouso fica disponível. */
export const RAIO_POUSO_DISPONIVEL = 7;
/**
 * Quanto o cabo do guincho precisa a mais que a altura do helicóptero para a cesta encostar no
 * que está embaixo (o guincho sai 1,94 m acima do ponto de apoio e a cesta mede 0,5 m; modelo
 * em escala 1,2). A cena usa o mesmo número.
 */
export const ALTURA_DO_GUINCHO = 1.44;
export const VELOCIDADE_APROXIMAR_POUSO = 4.5;
export const DESCIDA_POUSO = 3.2;
export const TEMPO_GIRAR_HELICE = 0.8;
/** Altura mínima por cima da água (lago, rio) num ponto baixo: o balde encosta na água. */
export const ALTURA_SOBRE_A_AGUA = 3;
const MARGEM_DA_BORDA = 6;
const CELULA = 8;

/** Altura de cada construção para o voo (o topo mais alto da peça, com chaminé e braço). */
function alturaDaConstrucaoParaVoo(c) {
  if (c.tipo === 'helipontoNoChao' || c.tipo === 'pista' || c.tipo === 'plantacao') return 0.3;
  const base = c.altura ?? (c.tipo === 'predio' ? 2.2 * ((c.andares || 2) + 1) + 0.4 : 4.3);
  return Math.max(base, c.alturaChamine || 0, c.alturaFim || 0) + (c.y && c.y > 0.3 ? c.y : 0.2);
}

const MUNDOS = new WeakMap();

function mundoDoVoo(mapa = MAPA) {
  const emCache = MUNDOS.get(mapa);
  if (emCache) return emCache;
  const formas = [];
  const add = (ret, altura) => {
    if (!ret) return;
    formas.push({
      x0: Math.min(ret.x0, ret.x1),
      x1: Math.max(ret.x0, ret.x1),
      z0: Math.min(ret.z0, ret.z1),
      z1: Math.max(ret.z0, ret.z1),
      altura,
    });
  };
  for (const c of mapa.construcoes || []) {
    const ret = retanguloDaConstrucao(c);
    const altura = alturaDaConstrucaoParaVoo(c);
    if (c.tipo === 'guindaste' && c.braco) {
      // O braço do guindaste fica no alto e passa da base: conta como uma laje larga lá em cima.
      add({ x0: c.x - c.braco, x1: c.x + c.braco, z0: c.z - c.braco, z1: c.z + c.braco }, altura);
    } else {
      add(ret, altura);
    }
  }
  for (const l of mapa.lojas || []) {
    const r = l.rotacaoY ?? Math.PI;
    if (Math.abs(Math.sin(r)) > Math.abs(Math.cos(r))) {
      const dirX = Math.sin(r) >= 0 ? 1 : -1;
      add({
        x0: dirX > 0 ? l.x - l.profundidade : l.x,
        x1: dirX > 0 ? l.x : l.x + l.profundidade,
        z0: l.z - l.largura / 2,
        z1: l.z + l.largura / 2,
      }, 4);
    } else {
      add(retanguloDaConstrucao(l), 4);
    }
  }
  if (mapa.hospital) add(retanguloDaConstrucao(mapa.hospital), 2.2 * ((mapa.hospital.andares || 2) + 1) + 0.8);
  if (mapa.garagem) add(retanguloDaConstrucao(mapa.garagem), 4.6);
  for (const a of [...(mapa.arvores || []), ...(mapa.parque?.arvores || [])]) {
    const r = a.pequena ? 0.9 : 1.6;
    add({ x0: a.x - r, x1: a.x + r, z0: a.z - r, z1: a.z + r }, a.pequena ? 2.4 : 5.6);
  }

  const grade = new Map();
  for (const f of formas) {
    for (let cx = Math.floor(f.x0 / CELULA); cx <= Math.floor(f.x1 / CELULA); cx += 1) {
      for (let cz = Math.floor(f.z0 / CELULA); cz <= Math.floor(f.z1 / CELULA); cz += 1) {
        const k = `${cx},${cz}`;
        let lista = grade.get(k);
        if (!lista) grade.set(k, (lista = []));
        lista.push(f);
      }
    }
  }
  const mundo = { formas, grade, limites: limitesDoMapa(mapa), aguas: aguasDoMapa(mapa) };
  MUNDOS.set(mapa, mundo);
  return mundo;
}

/** Retângulos de água onde o balde enche: o rio de ponta a ponta, os lagos e o laguinho do Sítio. */
export function aguasDoMapa(mapa = MAPA) {
  const lim = limitesDoMapa(mapa);
  const aguas = [];
  if (mapa.rio) {
    aguas.push({ id: 'rio', x0: lim.xMin, x1: lim.xMax, z0: mapa.rio.norte + 0.6, z1: mapa.rio.sul - 0.6 });
  }
  for (const l of mapa.lagos || []) aguas.push({ id: l.id, x0: l.x0, x1: Math.min(l.x1, lim.xMax), z0: l.z0, z1: Math.min(l.z1, lim.zMax) });
  for (const c of mapa.construcoes || []) {
    if (c.tipo !== 'laguinho') continue;
    const r = retanguloDaConstrucao(c);
    aguas.push({ id: 'laguinho', x0: r.x0 + 1.5, x1: r.x1 - 1.5, z0: r.z0 + 1.5, z1: r.z1 - 1.5 });
  }
  return aguas;
}

/** A água embaixo do ponto (x, z), ou `null`. */
export function aguaEmbaixo(x, z, mapa = MAPA) {
  return mundoDoVoo(mapa).aguas.find(a => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1) || null;
}

/** O mais alto que houver num círculo de raio `raio` em volta de (x, z) (0 no chão livre). */
export function alturaDoChaoEm(x, z, mapa = MAPA, raio = RAIO_HELI) {
  const { grade } = mundoDoVoo(mapa);
  let maior = 0;
  const vistos = new Set();
  for (let cx = Math.floor((x - raio) / CELULA); cx <= Math.floor((x + raio) / CELULA); cx += 1) {
    for (let cz = Math.floor((z - raio) / CELULA); cz <= Math.floor((z + raio) / CELULA); cz += 1) {
      for (const f of grade.get(`${cx},${cz}`) || []) {
        if (vistos.has(f) || f.altura <= maior) continue;
        vistos.add(f);
        const px = Math.max(f.x0, Math.min(x, f.x1));
        const pz = Math.max(f.z0, Math.min(z, f.z1));
        if ((px - x) ** 2 + (pz - z) ** 2 <= raio * raio) maior = f.altura;
      }
    }
  }
  return maior;
}

const HELIPONTOS = new WeakMap();

/**
 * Helipontos do mapa (D8): heliporto do Aeroportinho, telhado do hospital, topo do prédio mais
 * alto do Centro Alto, telhado do quartel e o gramado do Parque do Dino. `y` é a altura do H;
 * `rumo` é para onde o helicóptero fica virado depois de pousar.
 */
export function helipontosDoMapa(mapa = MAPA) {
  const emCache = HELIPONTOS.get(mapa);
  if (emCache) return emCache;
  const lista = [];
  for (const c of mapa.construcoes || []) {
    if (c.tipo === 'helipontoNoChao') {
      lista.push({ id: c.idHeliponto || 'heliporto', nome: c.nomeHeliponto || 'o heliporto', x: c.x, z: c.z, y: 0.32, rumo: 0, raio: c.raio ?? 4 });
    } else if (c.tipo === 'predioAlto' && c.heliponto) {
      lista.push({ id: 'predioAlto', nome: 'o prédio mais alto', x: c.x, z: c.z, y: 0.2 + 3 * ((c.andares ?? 6) + 1) + 0.27, rumo: 0, raio: Math.min(c.largura, c.profundidade) * 0.4 });
    } else if (c.tipo === 'quartel' && c.heliponto) {
      // H no telhado, do lado oposto da torre de secar mangueira.
      const lado = (c.largura ?? 15) / 2 - 4.2;
      lista.push({ id: 'quartel', nome: 'o quartel dos bombeiros', x: c.x - lado, z: c.z + 0.4, y: 0.2 + 6.4 + 0.14, rumo: 0, raio: 3 });
    }
  }
  const h = mapa.hospital;
  if (h) {
    // Mesmo desenho de cena/pecas-cidade.js (criarHospital): o H fica a 2,15 m do fundo da laje.
    const andares = h.andares ?? 2;
    const sinal = Math.abs(h.rotacaoY ?? Math.PI) > 1 ? 1 : -1;
    lista.push({
      id: 'hospital',
      nome: 'o hospital',
      x: h.x,
      z: h.z + sinal * ((h.profundidade ?? 7) - 2.15),
      y: 0.2 + 2.2 * (andares + 1) + 0.07,
      rumo: 0,
      raio: 1.8,
    });
  }
  const congelada = Object.freeze(lista.map(p => Object.freeze(p)));
  HELIPONTOS.set(mapa, congelada);
  return congelada;
}

export function obterHeliponto(id, mapa = MAPA) {
  return helipontosDoMapa(mapa).find(p => p.id === id) || null;
}

/** O H mais perto (na horizontal) a até `raio` metros, ou `null`. */
export function helipontoPerto(x, z, mapa = MAPA, raio = RAIO_POUSO_DISPONIVEL) {
  let melhor = null;
  let melhorD = raio;
  for (const p of helipontosDoMapa(mapa)) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d <= melhorD) {
      melhor = p;
      melhorD = d;
    }
  }
  return melhor;
}

/** Altura de cruzeiro (acima do chão plano) da banda. */
export function alturaDaBanda(banda = 'medio') {
  return ALTURAS_DO_VOO[banda] ?? ALTURAS_DO_VOO.medio;
}

function normalizarAngulo(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r <= -Math.PI) r += Math.PI * 2;
  return r === -0 ? 0 : r;
}

function aproximar(atual, alvo, passo) {
  if (atual < alvo) return Math.min(alvo, atual + passo);
  if (atual > alvo) return Math.max(alvo, atual - passo);
  return alvo;
}

/**
 * Altura que o voo quer agora: a da banda, ou mais alta se houver prédio embaixo ou à frente
 * (olha mais longe quanto mais rápido), ou a de um ponto baixo da missão (cesta, balde, gancho).
 */
export function alturaDesejada(estado, mapa = MAPA, { pontosBaixos = [] } = {}) {
  const banda = alturaDaBanda(estado.banda);
  const rumo = estado.rumo ?? 0;
  const fx = -Math.sin(rumo);
  const fz = -Math.cos(rumo);
  const v = estado.velocidade || 0;
  const alcance = 5 + Math.abs(v) * 2.4;
  const sentido = v < -0.1 ? -1 : 1;
  let chaoFrente = 0;
  for (let d = 2.5; d <= alcance + 1e-6; d += 2.5) {
    chaoFrente = Math.max(chaoFrente, alturaDoChaoEm(estado.x + fx * d * sentido, estado.z + fz * d * sentido, mapa, RAIO_HELI + 0.6));
  }
  const chao = Math.max(alturaDoChaoEm(estado.x, estado.z, mapa, RAIO_HELI + 0.6), chaoFrente);
  const seguro = chao + FOLGA_DO_VOO;
  for (const p of pontosBaixos) {
    // `agua: true` vale em cima de qualquer água (o balde enche); os outros são um círculo.
    const dentro = p.agua
      ? Boolean(aguaEmbaixo(estado.x, estado.z, mapa))
      : Math.hypot(estado.x - p.x, estado.z - p.z) <= p.raio;
    if (!dentro) continue;
    // O ponto baixo só vale se o que está ali embaixo deixar (nunca abaixo do chão + 1,6 m) e,
    // andando, se o que vem à frente deixar (sobe antes do prédio vizinho ou da árvore da margem).
    const chaoAqui = alturaDoChaoEm(estado.x, estado.z, mapa, 1.2);
    const frente = Math.abs(v) > 0.3 ? chaoFrente + FOLGA_DO_VOO : 0;
    return Math.max(p.altura, chaoAqui + 1.6, frente);
  }
  return Math.max(banda, seguro);
}

/** Estado inicial do helicóptero, pousado num H (o heliporto, se houver). */
export function criarEstadoHelicoptero(mapa = MAPA, { heliponto = 'heliporto', x, z, rumo } = {}) {
  const h = obterHeliponto(heliponto, mapa) || helipontosDoMapa(mapa)[0] || null;
  return {
    x: x ?? h?.x ?? mapa.carroInicial?.x ?? 0,
    z: z ?? h?.z ?? mapa.carroInicial?.z ?? 0,
    y: h?.y ?? 0.3,
    rumo: normalizarAngulo(rumo ?? h?.rumo ?? 0),
    velocidade: 0,
    vy: 0,
    taxaGiro: 0,
    volante: 0,
    fase: 'pousado',
    heliponto: h?.id ?? null,
    banda: 'medio',
    helice: 0,
    pouso: null,
    pousoPossivel: null,
    decolouDe: null,
    arfagem: 0,
    rolagem: 0,
    tempoNaBorda: 0,
    odometroRoda: 0,
    encaixe: null,
  };
}

/**
 * Avança o voo por `dt` (subpassos de 0,05 s). Entrada: `frente`, `tras`, `esquerda`, `direita`,
 * `pousar` (Espaço perto de um H), `subir`/`descer` (Q/E, só no longo). Contexto: `mapa`,
 * `nivel`, `pontosBaixos` ([{ x, z, raio, altura }] da missão) e `parado` (missão segurando o
 * helicóptero: ele paira e não obedece às setas). Devolve `{ estado, eventos }` sem mutar.
 */
export function passoDoHelicoptero(estadoBase, entrada = {}, dt = 0, contexto = {}) {
  const mapa = contexto.mapa || MAPA;
  const nivel = contexto.nivel || 'curto';
  const pontosBaixos = contexto.pontosBaixos || [];
  const parado = Boolean(contexto.parado);
  const vMax = VELOCIDADE_HELI_POR_NIVEL[nivel] ?? VELOCIDADE_HELI_POR_NIVEL.curto;
  const s = { ...estadoBase };
  const eventos = [];
  const mundo = mundoDoVoo(mapa);
  const lim = mundo.limites;

  const ent = parado ? {} : (entrada || {});
  // Q e E (três alturas) só no nível longo (D7).
  if (nivel === 'longo' && s.fase !== 'pousado' && (ent.subir || ent.descer)) {
    const i = BANDAS_DO_VOO.indexOf(s.banda || 'medio');
    const j = Math.max(0, Math.min(BANDAS_DO_VOO.length - 1, i + (ent.subir ? 1 : -1)));
    if (j !== i) {
      s.banda = BANDAS_DO_VOO[j];
      eventos.push({ tipo: 'alturaDoVoo', banda: s.banda });
    }
  }

  if (s.fase === 'voando' && ent.pousar) {
    const h = helipontoPerto(s.x, s.z, mapa);
    if (h) {
      s.fase = 'pousando';
      s.pouso = { id: h.id, x: h.x, z: h.z, y: h.y, rumo: h.rumo };
      s.velocidade = 0;
      eventos.push({ tipo: 'pousando', heliponto: h.id });
    } else {
      eventos.push({ tipo: 'semHelipontoPerto' });
    }
  }
  if (s.fase === 'pousado' && (ent.frente || ent.toqueFrente)) {
    s.fase = 'decolando';
    s.decolouDe = s.heliponto;
    s.heliponto = null;
    eventos.push({ tipo: 'decolou' });
  }

  const total = Math.max(0, Number(dt) || 0);
  let restante = total;
  let guarda = 0;
  while (restante > 1e-9 && guarda < 400) {
    guarda += 1;
    const h = Math.min(PASSO_VOO, restante);
    restante -= h;
    subpasso(s, ent, h);
  }

  function subpasso(e, en, h) {
    // Hélice.
    const girando = e.fase !== 'pousado';
    e.helice = aproximar(e.helice || 0, girando ? 1 : 0, h / (girando ? TEMPO_GIRAR_HELICE : 2.5));

    if (e.fase === 'pousado') {
      e.velocidade = 0;
      e.vy = 0;
      e.taxaGiro = 0;
      e.arfagem = aproximar(e.arfagem || 0, 0, h * 0.6);
      e.rolagem = aproximar(e.rolagem || 0, 0, h * 0.6);
      return;
    }

    if (e.fase === 'pousando') {
      const p = e.pouso;
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const d = Math.hypot(dx, dz);
      let passo = Math.min(d, VELOCIDADE_APROXIMAR_POUSO * h);
      const nx = d > 1e-6 ? e.x + (dx / d) * passo : e.x;
      const nz = d > 1e-6 ? e.z + (dz / d) * passo : e.z;
      const longe = d - passo > 0.6;
      // Até ficar em cima do H, segura a altura segura (2 m acima do H, ou acima do que houver
      // no caminho); em cima dele, desce. Se o caminho for mais alto, espera subindo.
      const chao = longe ? Math.max(alturaDoChaoEm(e.x, e.z, mapa, RAIO_HELI), alturaDoChaoEm(nx, nz, mapa, RAIO_HELI)) : 0;
      const segura = longe ? Math.max(p.y + 2, chao + 1.2) : p.y;
      if (longe && chao > e.y - 0.3) {
        passo = 0;
      } else {
        e.x = nx;
        e.z = nz;
      }
      const dRestante = Math.hypot(p.x - e.x, p.z - e.z);
      if (e.y < segura) e.y = Math.min(segura, e.y + SUBIDA_HELI * h);
      else e.y = Math.max(segura, e.y - DESCIDA_POUSO * h);
      e.velocidade = 0;
      e.taxaGiro = aproximar(e.taxaGiro || 0, 0, ACELERACAO_GIRO * h);
      e.arfagem = aproximar(e.arfagem || 0, 0, h * 0.5);
      e.rolagem = aproximar(e.rolagem || 0, 0, h * 0.5);
      e.odometroRoda = (e.odometroRoda || 0) + passo;
      if (dRestante <= 0.05 && Math.abs(e.y - p.y) <= 0.02) {
        e.x = p.x;
        e.z = p.z;
        e.y = p.y;
        e.fase = 'pousado';
        e.heliponto = p.id;
        e.pouso = null;
        e.vy = 0;
        eventos.push({ tipo: 'pousou', heliponto: p.id });
      }
      return;
    }

    // Decolando ou voando: giro.
    const lado = (en.esquerda ? 1 : 0) - (en.direita ? 1 : 0);
    const alvoGiro = lado * GIRO_HELI;
    e.taxaGiro = aproximar(e.taxaGiro || 0, alvoGiro, ACELERACAO_GIRO * h);
    e.rumo = normalizarAngulo((e.rumo ?? 0) + e.taxaGiro * h);

    // Velocidade (só anda depois de sair do chão).
    const podeAndar = e.fase === 'voando' || e.y >= (e.yDecolagem ?? 0) + ALTURA_PARA_ANDAR;
    let v = e.velocidade || 0;
    if (!podeAndar) {
      v = 0;
    } else if (en.frente) {
      v = v < 0 ? aproximar(v, 0, FREIO_HELI * h) : aproximar(v, vMax, ACELERACAO_HELI * h);
    } else if (en.tras) {
      v = v > 0 ? aproximar(v, 0, FREIO_HELI * h) : aproximar(v, -VELOCIDADE_RE_HELI, ACELERACAO_HELI * h);
    } else {
      v = aproximar(v, 0, ATRITO_HELI * h);
    }

    // Altura: sobe ou desce até a desejada.
    if (e.fase === 'decolando' && e.yDecolagem === undefined) e.yDecolagem = e.y;
    const desejada = alturaDesejada({ ...e, velocidade: v }, mapa, { pontosBaixos });
    const levantar = e.helice >= 0.7 || e.fase === 'voando';
    if (levantar) {
      if (e.y < desejada) e.y = Math.min(desejada, e.y + SUBIDA_HELI * h);
      else e.y = Math.max(desejada, e.y - DESCIDA_HELI * h);
    }
    if (e.fase === 'decolando' && e.y >= (e.yDecolagem ?? 0) + ALTURA_PARA_ANDAR) {
      e.fase = 'voando';
      delete e.yDecolagem;
    }

    // Movimento na horizontal: nunca entra num prédio (se o que está à frente for mais alto que
    // o helicóptero, ele espera no ar enquanto sobe) e não sai da cidade.
    const fx = -Math.sin(e.rumo);
    const fz = -Math.cos(e.rumo);
    let nx = e.x + fx * v * h;
    let nz = e.z + fz * v * h;
    if (Math.abs(v) > 1e-6 && alturaDoChaoEm(nx, nz, mapa, RAIO_HELI) > e.y - 0.5) {
      nx = e.x;
      nz = e.z;
      v = aproximar(v, 0, FREIO_HELI * h);
    }
    let naBorda = false;
    const xMin = lim.xMin + MARGEM_DA_BORDA;
    const xMax = lim.xMax - MARGEM_DA_BORDA;
    const zMin = lim.zMin + MARGEM_DA_BORDA;
    const zMax = lim.zMax - MARGEM_DA_BORDA;
    if (nx < xMin || nx > xMax) {
      nx = Math.max(xMin, Math.min(xMax, nx));
      naBorda = true;
    }
    if (nz < zMin || nz > zMax) {
      nz = Math.max(zMin, Math.min(zMax, nz));
      naBorda = true;
    }
    const andou = Math.hypot(nx - e.x, nz - e.z);
    e.odometroRoda = (e.odometroRoda || 0) + andou;
    e.x = nx;
    e.z = nz;
    e.velocidade = v;
    if (naBorda && Math.abs(v) > 0.5) {
      e.tempoNaBorda = (e.tempoNaBorda || 0) + h;
      if (e.tempoNaBorda - h <= 1e-9) eventos.push({ tipo: 'bordaDaCidade' });
    } else if (!naBorda) {
      e.tempoNaBorda = 0;
    }

    // Inclinação só para o desenho: bico para baixo andando, de lado na curva.
    e.arfagem = aproximar(e.arfagem || 0, -0.16 * (v / vMax), h * 0.8);
    e.rolagem = aproximar(e.rolagem || 0, 0.18 * (e.taxaGiro / GIRO_HELI) * Math.min(1, Math.abs(v) / 3 + 0.3), h * 0.9);
  }

  // Pouso disponível: o H mais perto, voando. O H de onde acabou de decolar não se anuncia
  // (o botão aparece, mas a fala só depois de sair do raio e voltar).
  const perto = s.fase === 'voando' ? helipontoPerto(s.x, s.z, mapa) : null;
  const antes = estadoBase.pousoPossivel || null;
  s.pousoPossivel = perto ? perto.id : null;
  if (s.decolouDe && s.fase === 'voando' && s.pousoPossivel !== s.decolouDe) s.decolouDe = null;
  if (s.pousoPossivel && s.pousoPossivel !== antes && s.pousoPossivel !== s.decolouDe) {
    eventos.push({ tipo: 'pousoDisponivel', heliponto: s.pousoPossivel });
  }
  return { estado: s, eventos };
}

/** O helicóptero está parado no ar sobre (x, z), a até `raio` metros e devagar? */
export function pairandoSobre(carro, ponto, raio = 3.5, { alturaMaxima = Infinity } = {}) {
  if (!carro || !ponto || carro.fase !== 'voando') return false;
  if (Math.abs(carro.velocidade || 0) > 1.6) return false;
  if ((carro.y ?? 0) > alturaMaxima) return false;
  return Math.hypot(carro.x - ponto.x, carro.z - ponto.z) <= raio;
}

/** O helicóptero pousou neste H? */
export function pousadoEm(carro, idHeliponto) {
  return Boolean(carro && carro.fase === 'pousado' && carro.heliponto === idHeliponto);
}

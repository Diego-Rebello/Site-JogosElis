/**
 * colisao.js — formas sólidas da cidade (construções, árvores, postes, cercas,
 * rio, ponte, portão, interdições e bordas) em grade espacial pura e empurrão
 * suave com deslize, além de retorno para a rua mais próxima.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import {
  FOLGA_DAS_PONTES_FIXAS,
  MAPA,
  limitesDoMapa,
  obterNo,
  retanguloDaConstrucao,
} from './mapa.js';

export const RAIO_CARRO = 1.0;
export const CELULA_GRADE = 8;

const MUNDOS_POR_MAPA = new WeakMap();

function chaveCelula(cx, cz) {
  return `${cx},${cz}`;
}

function adicionarNaGrade(grade, forma, x0, x1, z0, z1) {
  const cx0 = Math.floor(x0 / CELULA_GRADE);
  const cx1 = Math.floor(x1 / CELULA_GRADE);
  const cz0 = Math.floor(z0 / CELULA_GRADE);
  const cz1 = Math.floor(z1 / CELULA_GRADE);
  for (let cx = cx0; cx <= cx1; cx += 1) {
    for (let cz = cz0; cz <= cz1; cz += 1) {
      const k = chaveCelula(cx, cz);
      let lista = grade.get(k);
      if (!lista) {
        lista = [];
        grade.set(k, lista);
      }
      lista.push(forma);
    }
  }
}

function construirFormasEstaticas(mapa) {
  const formas = [];
  const limites = limitesDoMapa(mapa);
  const meiaRua = mapa.meiaRua ?? 2.2;

  const addRet = (ret, tipo) => {
    if (!ret) return;
    formas.push({
      kind: 'rect',
      tipo,
      x0: Math.min(ret.x0, ret.x1),
      x1: Math.max(ret.x0, ret.x1),
      z0: Math.min(ret.z0, ret.z1),
      z1: Math.max(ret.z0, ret.z1),
    });
  };

  for (const c of mapa.construcoes || []) {
    if (c.semColisao) continue; // canteiro, cobertura do posto, mastro: o carro passa
    addRet(retanguloDaConstrucao(c), c.tipo || 'construcao');
  }
  for (const l of mapa.lojas || []) {
    // Em cena/cidade.js: loja.rotation.y = item.rotacaoY - Math.PI, frente da loja local em z=0..profundidade.
    // Quando rotacaoY = Math.PI, rotation = 0 -> corpo vai de z hasta z + profundidade (mesmo de retanguloDaConstrucao).
    // Quando rotacaoY = ±Math.PI/2, a loja cresce para a quadra atrás da frente.
    const r = l.rotacaoY ?? Math.PI;
    if (Math.abs(Math.sin(r)) > Math.abs(Math.cos(r))) {
      const dirX = Math.sin(r) >= 0 ? 1 : -1;
      // Para ponto/loja com rotacaoY = Math.PI/2, o fundo vai para x - dirX * profundidade
      addRet({
        x0: dirX > 0 ? l.x - l.profundidade : l.x,
        x1: dirX > 0 ? l.x : l.x + l.profundidade,
        z0: l.z - l.largura / 2,
        z1: l.z + l.largura / 2,
      }, 'loja');
    } else {
      addRet(retanguloDaConstrucao(l), 'loja');
    }
  }
  if (mapa.hospital) {
    addRet(retanguloDaConstrucao(mapa.hospital), 'hospital');
  }
  if (mapa.garagem) {
    addRet(retanguloDaConstrucao(mapa.garagem), 'garagem');
  }

  if (mapa.lavaRapido) {
    const lava = mapa.lavaRapido;
    const meio = meiaRua + 0.75;
    for (const sinal of [-1, 1]) {
      const px = lava.x + sinal * meio;
      addRet({
        x0: px - 0.35,
        x1: px + 0.35,
        z0: lava.z - 0.8,
        z1: lava.z + 0.8,
      }, 'lavaRapido');
    }
  }

  const addCirc = (x, z, raio, tipo) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    formas.push({ kind: 'circle', tipo, x, z, raio });
  };

  // Só o tronco das árvores grandes é sólido (raio do pé do tronco, 0,22 m, com folga mínima): a
  // copa fica acima do carro. Os arbustos (árvores pequenas, sem tronco) não seguram o carro, que
  // passa por eles (pedido do Diego depois de dirigir, 2026-12-15).
  for (const a of mapa.arvores || []) {
    if (!a.pequena) addCirc(a.x, a.z, 0.25, 'arvore');
  }
  for (const p of mapa.postes || []) {
    addCirc(p.x, p.z, 0.22, 'poste');
  }
  if (mapa.semaforo) {
    addCirc(mapa.semaforo.x, mapa.semaforo.z, 0.28, 'semaforo');
  }
  if (mapa.alavanca) {
    addCirc(mapa.alavanca.x, mapa.alavanca.z, 0.35, 'alavanca');
  }
  for (const pt of mapa.pontos || []) {
    addCirc(pt.x, pt.z, 0.65, 'ponto');
  }
  for (const bl of mapa.blocos || []) {
    addCirc(bl.x, bl.z, 0.85, 'bloco');
  }

  const estacoes = mapa.parqueDoDino?.estacoes;
  if (estacoes) {
    if (estacoes.lanche?.arvore) addCirc(estacoes.lanche.arvore.x, estacoes.lanche.arvore.z, 0.7, 'parque');
    if (estacoes.lanche?.cesta) addCirc(estacoes.lanche.cesta.x, estacoes.lanche.cesta.z, 0.5, 'parque');
    for (const esc of estacoes.esconde?.esconderijos || []) {
      addCirc(esc.x, esc.z, 0.9, 'parque');
    }
    for (const n of estacoes.ninho?.ninhos || []) {
      addCirc(n.x, n.z, 0.55, 'parque');
    }
  }

  const addSeg = (ax, az, bx, bz, espessura, tipo) => {
    formas.push({ kind: 'seg', tipo, ax, az, bx, bz, espessura });
  };

  for (const c of mapa.cercas || []) {
    if (c.x !== undefined) addSeg(c.x, c.z0, c.x, c.z1, 0.18, 'cerca');
    else addSeg(c.x0, c.z, c.x1, c.z, 0.18, 'cerca');
  }

  if (mapa.rio && mapa.ponte) {
    // Margens do rio com um vão em cada ponte (a levadiça e as fixas da cidade grande).
    // As fixas têm uma calçadinha de cada lado (FOLGA_DAS_PONTES_FIXAS); a levadiça, não.
    const vaos = [
      { x: mapa.ponte.x, meia: meiaRua },
      ...(mapa.pontesFixas || []).map(p => ({ x: p.x, meia: meiaRua + FOLGA_DAS_PONTES_FIXAS })),
    ].sort((a, b) => a.x - b.x);
    for (const zMargem of [mapa.rio.norte, mapa.rio.sul]) {
      let inicio = limites.xMin;
      for (const { x: px, meia } of vaos) {
        addSeg(inicio, zMargem, px - meia, zMargem, 0.25, 'rio');
        inicio = px + meia;
      }
      addSeg(inicio, zMargem, limites.xMax, zMargem, 0.25, 'rio');
    }
    // Corrimãos laterais das pontes
    for (const { x: px, meia } of vaos) {
      addSeg(px - meia, mapa.rio.norte, px - meia, mapa.rio.sul, 0.15, 'ponte');
      addSeg(px + meia, mapa.rio.norte, px + meia, mapa.rio.sul, 0.15, 'ponte');
    }
  }

  // Lagos: água sólida, como o rio.
  for (const l of mapa.lagos || []) {
    addRet({ x0: l.x0, x1: Math.min(l.x1, limites.xMax + 1), z0: l.z0, z1: Math.min(l.z1, limites.zMax + 1) }, 'lago');
  }

  for (const item of mapa.interdicoes || []) {
    const giro = item.giroY || 0;
    const dx = Math.cos(giro) * meiaRua;
    const dz = -Math.sin(giro) * meiaRua;
    addSeg(item.x - dx, item.z - dz, item.x + dx, item.z + dz, 0.25, 'interdicao');
  }

  return formas;
}

/** Constrói (com cache por mapa) a grade espacial de formas sólidas da cidade. */
export function criarMundoDeColisao(mapa = MAPA) {
  if (mapa && typeof mapa === 'object') {
    const emCache = MUNDOS_POR_MAPA.get(mapa);
    if (emCache) return emCache;
  }

  const formas = construirFormasEstaticas(mapa);
  const grade = new Map();

  for (const f of formas) {
    if (f.kind === 'rect') {
      adicionarNaGrade(grade, f, f.x0, f.x1, f.z0, f.z1);
    } else if (f.kind === 'circle') {
      adicionarNaGrade(grade, f, f.x - f.raio, f.x + f.raio, f.z - f.raio, f.z + f.raio);
    } else if (f.kind === 'seg') {
      adicionarNaGrade(
        grade,
        f,
        Math.min(f.ax, f.bx) - f.espessura,
        Math.max(f.ax, f.bx) + f.espessura,
        Math.min(f.az, f.bz) - f.espessura,
        Math.max(f.az, f.bz) + f.espessura,
      );
    }
  }

  const limites = limitesDoMapa(mapa);
  const meiaRua = mapa.meiaRua ?? 2.2;
  const dinamicos = {
    barreirasPonte: (mapa.rio && mapa.ponte)
      ? [
          {
            kind: 'seg',
            tipo: 'ponte',
            ax: mapa.ponte.x - meiaRua,
            az: mapa.rio.norte,
            bx: mapa.ponte.x + meiaRua,
            bz: mapa.rio.norte,
            espessura: 0.25,
            fallbackNx: 0,
            fallbackNz: -1,
          },
          {
            kind: 'seg',
            tipo: 'ponte',
            ax: mapa.ponte.x - meiaRua,
            az: mapa.rio.sul,
            bx: mapa.ponte.x + meiaRua,
            bz: mapa.rio.sul,
            espessura: 0.25,
            fallbackNx: 0,
            fallbackNz: 1,
          },
        ]
      : [],
    barreiraPortao: mapa.portao
      ? {
          kind: 'seg',
          tipo: 'portao',
          ax: mapa.portao.x - meiaRua,
          az: mapa.portao.z,
          bx: mapa.portao.x + meiaRua,
          bz: mapa.portao.z,
          espessura: 0.22,
          fallbackNx: 0,
          fallbackNz: -1,
        }
      : null,
  };

  const mundo = Object.freeze({
    mapa,
    limites,
    formas,
    grade,
    dinamicos,
  });

  if (mapa && typeof mapa === 'object') {
    MUNDOS_POR_MAPA.set(mapa, mundo);
  }
  return mundo;
}

function consultarGrade(mundo, x, z, margem) {
  const cx0 = Math.floor((x - margem) / CELULA_GRADE);
  const cx1 = Math.floor((x + margem) / CELULA_GRADE);
  const cz0 = Math.floor((z - margem) / CELULA_GRADE);
  const cz1 = Math.floor((z + margem) / CELULA_GRADE);
  const vistos = new Set();
  const lista = [];
  for (let cx = cx0; cx <= cx1; cx += 1) {
    for (let cz = cz0; cz <= cz1; cz += 1) {
      const celula = mundo.grade.get(chaveCelula(cx, cz));
      if (!celula) continue;
      for (const f of celula) {
        if (!vistos.has(f)) {
          vistos.add(f);
          lista.push(f);
        }
      }
    }
  }
  return lista;
}

function empurrarCirculoContraRet(x, z, raio, ret) {
  const px = Math.max(ret.x0, Math.min(ret.x1, x));
  const pz = Math.max(ret.z0, Math.min(ret.z1, z));
  const dx = x - px;
  const dz = z - pz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= raio * raio) return null;

  if (d2 > 1e-10) {
    const d = Math.sqrt(d2);
    const pen = raio - d;
    const nx = dx / d;
    const nz = dz / d;
    return { x: x + nx * pen, z: z + nz * pen, nx, nz, pen };
  }

  // Centro dentro do retângulo: sai pela face mais próxima.
  const dEsq = x - ret.x0;
  const dDir = ret.x1 - x;
  const dCima = z - ret.z0;
  const dBaixo = ret.z1 - z;
  const minD = Math.min(dEsq, dDir, dCima, dBaixo);
  if (minD === dEsq) return { x: ret.x0 - raio, z, nx: -1, nz: 0, pen: dEsq + raio };
  if (minD === dDir) return { x: ret.x1 + raio, z, nx: 1, nz: 0, pen: dDir + raio };
  if (minD === dCima) return { x, z: ret.z0 - raio, nx: 0, nz: -1, pen: dCima + raio };
  return { x, z: ret.z1 + raio, nx: 0, nz: 1, pen: dBaixo + raio };
}

function empurrarCirculoContraCirculo(x, z, raio, cx, cz, rObs) {
  const soma = raio + rObs;
  const dx = x - cx;
  const dz = z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= soma * soma) return null;
  if (d2 > 1e-10) {
    const d = Math.sqrt(d2);
    const pen = soma - d;
    const nx = dx / d;
    const nz = dz / d;
    return { x: x + nx * pen, z: z + nz * pen, nx, nz, pen };
  }
  return { x: x + soma, z, nx: 1, nz: 0, pen: soma };
}

function empurrarCirculoContraSeg(x, z, raio, seg) {
  const abx = seg.bx - seg.ax;
  const abz = seg.bz - seg.az;
  const len2 = abx * abx + abz * abz;
  const t = len2 > 1e-10
    ? Math.max(0, Math.min(1, ((x - seg.ax) * abx + (z - seg.az) * abz) / len2))
    : 0;
  const px = seg.ax + abx * t;
  const pz = seg.az + abz * t;
  const dx = x - px;
  const dz = z - pz;
  if (dx * dx + dz * dz <= 1e-10) {
    const soma = raio + seg.espessura;
    const len = Math.sqrt(len2) || 1;
    const nx = seg.fallbackNx ?? (abz / len);
    const nz = seg.fallbackNz ?? (-abx / len);
    return { x: x + nx * soma, z: z + nz * soma, nx, nz, pen: soma };
  }
  return empurrarCirculoContraCirculo(x, z, raio, px, pz, seg.espessura);
}

/**
 * Resolve colisões do carro (círculo de raio `raio`) contra todas as formas sólidas
 * e bordas do mapa, devolvendo posição livre, normal resultante e tipo atingido.
 */
export function resolverColisao(
  mundoOuMapa = MAPA,
  x = 0,
  z = 0,
  raio = RAIO_CARRO,
  { ponteBaixa = true, portaoAberto = true, circulos = null } = {},
) {
  const mundo = mundoOuMapa?.grade ? mundoOuMapa : criarMundoDeColisao(mundoOuMapa);
  const candidatas = consultarGrade(mundo, x, z, raio + 1.5);
  // Peças que andam (os carros do trânsito, P20): círculos sólidos só deste passo.
  for (const c of circulos || []) {
    if (Math.abs(c.x - x) < raio + c.raio + 1 && Math.abs(c.z - z) < raio + c.raio + 1) {
      candidatas.push({ kind: 'circle', x: c.x, z: c.z, raio: c.raio, tipo: 'transito' });
    }
  }
  if (!ponteBaixa && mundo.dinamicos.barreirasPonte.length) {
    candidatas.push(...mundo.dinamicos.barreirasPonte);
  }
  if (!portaoAberto && mundo.dinamicos.barreiraPortao) {
    candidatas.push(mundo.dinamicos.barreiraPortao);
  }

  let px = x;
  let pz = z;
  let bateu = false;
  let sumNx = 0;
  let sumNz = 0;
  let maxPen = 0;
  let tipo = null;

  for (let iter = 0; iter < 4; iter += 1) {
    let moveu = false;
    for (const f of candidatas) {
      let res = null;
      if (f.kind === 'rect') res = empurrarCirculoContraRet(px, pz, raio, f);
      else if (f.kind === 'circle') res = empurrarCirculoContraCirculo(px, pz, raio, f.x, f.z, f.raio);
      else if (f.kind === 'seg') res = empurrarCirculoContraSeg(px, pz, raio, f);

      if (res && res.pen > 1e-6) {
        px = res.x;
        pz = res.z;
        bateu = true;
        moveu = true;
        sumNx += res.nx * res.pen;
        sumNz += res.nz * res.pen;
        if (res.pen >= maxPen) {
          maxPen = res.pen;
          tipo = f.tipo;
        }
      }
    }

    const lim = mundo.limites;
    if (px < lim.xMin + raio) {
      const pen = (lim.xMin + raio) - px;
      px = lim.xMin + raio;
      bateu = true;
      moveu = true;
      sumNx += pen;
      if (pen >= maxPen) { maxPen = pen; tipo = 'borda'; }
    } else if (px > lim.xMax - raio) {
      const pen = px - (lim.xMax - raio);
      px = lim.xMax - raio;
      bateu = true;
      moveu = true;
      sumNx -= pen;
      if (pen >= maxPen) { maxPen = pen; tipo = 'borda'; }
    }
    if (pz < lim.zMin + raio) {
      const pen = (lim.zMin + raio) - pz;
      pz = lim.zMin + raio;
      bateu = true;
      moveu = true;
      sumNz += pen;
      if (pen >= maxPen) { maxPen = pen; tipo = 'borda'; }
    } else if (pz > lim.zMax - raio) {
      const pen = pz - (lim.zMax - raio);
      pz = lim.zMax - raio;
      bateu = true;
      moveu = true;
      sumNz -= pen;
      if (pen >= maxPen) { maxPen = pen; tipo = 'borda'; }
    }

    if (!moveu) break;
  }

  const norma = Math.hypot(sumNx, sumNz);
  return {
    x: px,
    z: pz,
    bateu,
    normalX: norma > 1e-6 ? sumNx / norma : 0,
    normalZ: norma > 1e-6 ? sumNz / norma : 0,
    profundidade: maxPen,
    tipo,
  };
}

function normalizarAnguloLocal(a) {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x <= -Math.PI) x += Math.PI * 2;
  return x;
}

/**
 * Encontra o ponto de rua aberta mais próximo de `(x, z)`, na faixa da direita,
 * alinhado ao sentido da rua mais próximo de `rumoAtual`, garantido livre de colisão.
 */
export function pontoDeRuaMaisPerto(
  x,
  z,
  rumoAtual = Math.PI,
  mapa = MAPA,
  { ponteBaixa = true, portaoAberto = true } = {},
) {
  const mundo = criarMundoDeColisao(mapa);
  const faixa = mapa.faixaDireita ?? 1.1;
  const interdicaoPorNo = new Set((mapa.interdicoes || []).map(i => i.no));

  let melhor = null;
  let melhorDist2 = Infinity;

  for (const aresta of mapa.arestas || []) {
    if (aresta.ponte && !ponteBaixa) continue;
    if (aresta.portao && !portaoAberto) continue;
    const a = obterNo(aresta.de, mapa);
    const b = obterNo(aresta.para, mapa);
    if (!a || !b) continue;

    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const comp = Math.hypot(abx, abz);
    if (comp < 1e-4) continue;
    const ux = abx / comp;
    const uz = abz / comp;

    // Mantém uma folga das pontas sem saída com interdição ou da garagem.
    const inicio = interdicaoPorNo.has(aresta.de) ? Math.min(comp * 0.4, 2.5) : 0;
    const fim = (interdicaoPorNo.has(aresta.para) || aresta.para === 'garagem')
      ? Math.max(inicio, comp - Math.min(comp * 0.4, 2.5))
      : comp;

    const proj = Math.max(inicio, Math.min(fim, (x - a.x) * ux + (z - a.z) * uz));
    const ex = a.x + ux * proj;
    const ez = a.z + uz * proj;

    // Escolhe o sentido da rua (ida ou volta) mais alinhado com o rumo atual.
    const rumoIda = Math.atan2(-ux || 0, -uz || 0) || 0;
    const rumoVolta = normalizarAnguloLocal(rumoIda + Math.PI);
    const diffIda = Math.abs(normalizarAnguloLocal(rumoIda - rumoAtual));
    const diffVolta = Math.abs(normalizarAnguloLocal(rumoVolta - rumoAtual));
    const usarIda = diffIda <= diffVolta;
    const fx = usarIda ? ux : -ux;
    const fz = usarIda ? uz : -uz;
    const rumo = usarIda ? rumoIda : rumoVolta;

    // Faixa da direita: lado direito de (fx, fz) = (-fz, fx)
    const cx = ex - fz * faixa;
    const cz = ez + fx * faixa;
    const d2 = (cx - x) ** 2 + (cz - z) ** 2;
    if (d2 < melhorDist2) {
      melhorDist2 = d2;
      // A outra mão da mesma rua, para quando a frente estiver fechada (barreira, ponte erguida).
      const outra = { x: ex + fz * faixa, z: ez - fx * faixa, rumo: usarIda ? rumoVolta : rumoIda, fx: -fx, fz: -fz };
      melhor = { x: cx, z: cz, rumo, fx, fz, outra };
    }
  }

  if (!melhor) {
    return {
      x: mapa.carroInicial?.x ?? -1.1,
      z: mapa.carroInicial?.z ?? -7.5,
      rumo: mapa.carroInicial?.rotacaoY ?? Math.PI,
    };
  }

  // Se a frente estiver fechada logo adiante, devolve o carro na outra mão, virado para o lado
  // aberto: senão o primeiro ↑ depois do botão prende o carro de novo no mesmo lugar.
  const opcoes = { ponteBaixa, portaoAberto };
  const frenteFechada = c => [2, 4, 6].some(d => resolverColisao(
    mundo, c.x + c.fx * d, c.z + c.fz * d, RAIO_CARRO, opcoes,
  ).bateu);
  const escolhido = frenteFechada(melhor) && !frenteFechada(melhor.outra) ? melhor.outra : melhor;

  const livre = resolverColisao(mundo, escolhido.x, escolhido.z, RAIO_CARRO, opcoes);
  return {
    x: livre.x,
    z: livre.z,
    rumo: escolhido.rumo,
  };
}

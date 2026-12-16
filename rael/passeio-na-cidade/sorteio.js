/**
 * sorteio.js — sorteio puro, justo e testável de lugares para as missões.
 *
 * Módulo puro: não importa three, não toca no DOM e não acessa localStorage.
 */
import {
  MAPA, NO_LARGADA, caminhoMaisCurto, obterNo, pontosDeCalcada, pontosDeRua, saidasDoNo,
} from './mapa.js';
import { projetarNaArestaMaisPerto } from './navegacao.js';

/** Gerador pseudoaleatório determinístico mulberry32 (seção 1.2). */
export function geradorComSemente(semente) {
  let a = (Number(semente) || 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cria utilitários de sorteio a partir de uma função `sortear` no padrão `Math.random`. */
export function criarSorteio(sortear = Math.random) {
  const inteiro = n => {
    if (!(n > 0)) return 0;
    return Math.min(n - 1, Math.max(0, Math.floor(sortear() * n)));
  };

  const escolher = lista => {
    if (!Array.isArray(lista) || !lista.length) return null;
    return lista[inteiro(lista.length)];
  };

  const embaralhar = lista => {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = inteiro(i + 1);
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  };

  const escolherComPeso = (lista, peso) => {
    if (!Array.isArray(lista) || !lista.length) return null;
    const calcular = typeof peso === 'function' ? peso : () => 1;
    const pesos = lista.map((item, i) => Math.max(0, Number(calcular(item, i)) || 0));
    const total = pesos.reduce((soma, valor) => soma + valor, 0);
    if (total <= 0) return escolher(lista);
    let alvo = sortear() * total;
    for (let i = 0; i < lista.length; i += 1) {
      alvo -= pesos[i];
      if (alvo <= 0) return lista[i];
    }
    return lista[lista.length - 1];
  };

  return { inteiro, escolher, embaralhar, escolherComPeso };
}

function ehNoSemSaida(noId, mapa) {
  return Object.values(saidasDoNo(noId, mapa)).filter(Boolean).length === 1;
}

/**
 * Calcula o ponto de parada na rua para uma construção/lote (seção 1.2):
 * a frente olha para `+z` se `rotacaoY ≈ 0`, `-z` se `rotacaoY ≈ π`, `+x` se `π/2` ou `-x` se `-π/2`;
 * o ponto cai no eixo da rua mais próxima naquela direção, dentro de uma aresta com folga.
 */
export function pontoDeParadaDoLote(lote, mapa = MAPA, { folga = 3, folgaBeco = null } = {}) {
  if (!lote || !mapa?.arestas?.length) return null;
  const rot = lote.rotacaoY || 0;
  const sen = Math.sin(rot);
  const cos = Math.cos(rot);

  if (Math.abs(sen) > Math.abs(cos)) {
    if (!mapa.ruasX?.length) return null;
    const dirX = sen >= 0 ? 1 : -1;
    const ruas = mapa.ruasX.filter(rx => (dirX > 0 ? rx >= lote.x - 1e-6 : rx <= lote.x + 1e-6));
    if (!ruas.length) return null;
    const x = dirX > 0 ? Math.min(...ruas) : Math.max(...ruas);
    const parada = { x, z: lote.z };

    for (const aresta of mapa.arestas) {
      const a = obterNo(aresta.de, mapa);
      const b = obterNo(aresta.para, mapa);
      if (!a || !b) continue;
      if (Math.abs(a.x - x) > 1e-6 || Math.abs(b.x - x) > 1e-6) continue;
      const noMin = a.z <= b.z ? a : b;
      const noMax = a.z <= b.z ? b : a;
      const folgaMin = (folgaBeco !== null && ehNoSemSaida(noMin.id, mapa)) ? folgaBeco : folga;
      const folgaMax = (folgaBeco !== null && ehNoSemSaida(noMax.id, mapa)) ? folgaBeco : folga;
      if (lote.z >= noMin.z + folgaMin - 1e-6 && lote.z <= noMax.z - folgaMax + 1e-6) {
        return { parada, aresta: [aresta.de, aresta.para] };
      }
    }
    return null;
  }

  if (!mapa.ruasZ?.length) return null;
  const dirZ = cos >= 0 ? 1 : -1;
  const ruas = mapa.ruasZ.filter(rz => (dirZ > 0 ? rz >= lote.z - 1e-6 : rz <= lote.z + 1e-6));
  if (!ruas.length) return null;
  const z = dirZ > 0 ? Math.min(...ruas) : Math.max(...ruas);
  const parada = { x: lote.x, z };

  for (const aresta of mapa.arestas) {
    const a = obterNo(aresta.de, mapa);
    const b = obterNo(aresta.para, mapa);
    if (!a || !b) continue;
    if (Math.abs(a.z - z) > 1e-6 || Math.abs(b.z - z) > 1e-6) continue;
    const noMin = a.x <= b.x ? a : b;
    const noMax = a.x <= b.x ? b : a;
    const folgaMin = (folgaBeco !== null && ehNoSemSaida(noMin.id, mapa)) ? folgaBeco : folga;
    const folgaMax = (folgaBeco !== null && ehNoSemSaida(noMax.id, mapa)) ? folgaBeco : folga;
    if (lote.x >= noMin.x + folgaMin - 1e-6 && lote.x <= noMax.x - folgaMax + 1e-6) {
      return { parada, aresta: [aresta.de, aresta.para] };
    }
  }
  return null;
}

function arestaDoNo(noId, mapa) {
  const a = (mapa.arestas || []).find(ar => ar.de === noId || ar.para === noId);
  return a ? [a.de, a.para] : null;
}

export const CANDIDATOS = Object.freeze({
  incendio: (mapa = MAPA) => {
    const lojas = mapa.lojas || [];
    const lista = [];
    for (const c of mapa.construcoes || []) {
      if (c.tipo !== 'casa') continue;
      if (lojas.some(l => Math.abs(l.x - c.x) < 0.1 && Math.abs(l.z - c.z) < 0.1)) continue;
      const loc = pontoDeParadaDoLote(c, mapa);
      if (!loc) continue;
      lista.push({
        id: `casa-x${c.x}z${c.z}`,
        tipo: 'casa',
        numero: c.numero ?? null,
        x: c.x,
        z: c.z,
        rotacaoY: c.rotacaoY,
        largura: c.largura,
        profundidade: c.profundidade,
        ...loc,
      });
    }
    return lista;
  },

  bandido: (mapa = MAPA) => {
    const lista = [];
    for (const noId of mapa.esconderijosDoBandido || []) {
      const no = obterNo(noId, mapa);
      const aresta = arestaDoNo(noId, mapa);
      if (!no || !aresta) continue;
      lista.push({
        id: noId,
        tipo: 'esconderijo',
        no: noId,
        x: no.x,
        z: no.z,
        parada: { x: no.x, z: no.z },
        aresta,
      });
    }
    return lista;
  },

  obra: (mapa = MAPA) => {
    const lista = [];
    for (const lote of mapa.lotesDeObra || []) {
      let loc = pontoDeParadaDoLote(lote, mapa);
      let noSemSaida = null;
      if (!loc && mapa.ruasZ?.length) {
        const dirZ = Math.cos(lote.rotacaoY || 0) >= 0 ? 1 : -1;
        const z = dirZ > 0
          ? Math.min(...mapa.ruasZ.filter(rz => rz >= lote.z - 1e-6))
          : Math.max(...mapa.ruasZ.filter(rz => rz <= lote.z + 1e-6));
        const aresta = (mapa.arestas || []).find(ar => {
          const a = obterNo(ar.de, mapa);
          const b = obterNo(ar.para, mapa);
          if (!a || !b || Math.abs(a.z - z) > 1e-6 || Math.abs(b.z - z) > 1e-6) return false;
          return [a, b].some(n => Math.abs(n.x - lote.x) <= (lote.largura || 6) / 2);
        });
        if (aresta) {
          const a = obterNo(aresta.de, mapa);
          const b = obterNo(aresta.para, mapa);
          const extremo = Math.abs(a.x - lote.x) < Math.abs(b.x - lote.x) ? a : b;
          const outro = extremo === a ? b : a;
          const dir = Math.sign(outro.x - extremo.x) || 1;
          loc = {
            parada: { x: extremo.x + dir * 0.5, z },
            aresta: [aresta.de, aresta.para],
          };
          noSemSaida = extremo.id;
        }
      }
      if (!loc) continue;
      lista.push({ ...lote, tipo: 'obra', ...loc, ...(noSemSaida ? { noSemSaida } : {}) });
    }
    return lista;
  },

  buraco: (mapa = MAPA) => pontosDeRua(mapa, { eixo: true }).map(p => ({ ...p, tipo: 'buraco' })),

  combustivel: (mapa = MAPA) => pontosDeRua(mapa, { faixaVisivel: true }).map(p => ({ ...p, tipo: 'combustivel' })),

  loja: (mapa = MAPA) => (mapa.lojas || []).flatMap(l => {
    const loc = (l.parada && l.aresta)
      ? { parada: l.parada, aresta: l.aresta }
      : pontoDeParadaDoLote(l, mapa, { folgaBeco: 2 });
    return loc ? [{ ...l, tipo: 'loja', ...loc }] : [];
  }),

  entrega: (mapa = MAPA) => (mapa.alvos || []).filter(a => a.tipo === 'casa'),

  passageiro: (mapa = MAPA) => (mapa.pontos || []).flatMap(p => {
    const loc = (p.parada && p.aresta)
      ? { parada: p.parada, aresta: p.aresta }
      : pontoDeParadaDoLote(p, mapa);
    return loc ? [{ ...p, tipo: 'passageiro', ...loc }] : [];
  }),

  estrelas: (mapa = MAPA, { quantidade = 3 } = {}) => (mapa.estrelas || [])
    .filter(g => (g.pontos?.length || 0) >= quantidade)
    .map(g => ({ ...g, tipo: 'estrelas' })),

  lama: (mapa = MAPA) => (mapa.pocas || []).map(p => ({ ...p, tipo: 'lama' })),

  balao: (mapa = MAPA) => pontosDeCalcada(mapa),

  socorro: (mapa = MAPA) => {
    const lista = [];
    for (const casa of mapa.casasDoSocorro || []) {
      const c = (mapa.construcoes || []).find(k => k.tipo === 'casa' && `casa-x${k.x}z${k.z}` === casa.id);
      const loc = c && pontoDeParadaDoLote(c, mapa);
      if (!loc) continue;
      lista.push({
        id: casa.id,
        tipo: 'casaDoSocorro',
        numero: casa.numero,
        x: c.x,
        z: c.z,
        rotacaoY: c.rotacaoY,
        largura: c.largura,
        profundidade: c.profundidade,
        paciente: casa.paciente,
        parada: { x: casa.paciente.x, z: loc.parada.z }, // o ponto de parada é o do paciente, não o do lote
        aresta: loc.aresta,
      });
    }
    return lista;
  },
});

function comprimentoDoCaminho(caminho, mapa) {
  let total = 0;
  for (let i = 0; i < caminho.length - 1; i += 1) {
    const a = obterNo(caminho[i], mapa);
    const b = obterNo(caminho[i + 1], mapa);
    if (!a || !b) return Infinity;
    total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return total;
}

function arestaIrmas(a, b) {
  return Array.isArray(a) && Array.isArray(b)
    && ((a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]));
}

function pontosDeOrigem(origem, mapa) {
  if (!origem) return [{ no: NO_LARGADA, dist: 0, ponto: obterNo(NO_LARGADA, mapa) }];
  if (typeof origem === 'string') {
    const no = obterNo(origem, mapa);
    return no ? [{ no: origem, dist: 0, ponto: no }] : [];
  }
  if (origem.no) {
    const no = obterNo(origem.no, mapa);
    return no ? [{ no: origem.no, dist: 0, ponto: no }] : [];
  }
  if (origem.trecho) {
    const a = obterNo(origem.trecho.de, mapa);
    const b = obterNo(origem.trecho.para, mapa);
    if (!a || !b) return [];
    const comp = origem.trecho.comprimento || Math.hypot(b.x - a.x, b.z - a.z);
    const f = comp > 0 ? Math.max(0, Math.min(1, origem.trecho.distancia / comp)) : 0;
    return [
      {
        no: origem.trecho.de,
        dist: origem.trecho.distancia,
        ponto: { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f },
        aresta: [origem.trecho.de, origem.trecho.para],
      },
      {
        no: origem.trecho.para,
        dist: Math.max(0, comp - origem.trecho.distancia),
        ponto: { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f },
        aresta: [origem.trecho.de, origem.trecho.para],
      },
    ];
  }
  if (typeof origem.x === 'number' && typeof origem.z === 'number') {
    const proj = projetarNaArestaMaisPerto(origem.x, origem.z, mapa);
    if (!proj) return [{ no: NO_LARGADA, dist: 0, ponto: obterNo(NO_LARGADA, mapa) }];
    return [
      {
        no: proj.aresta[0],
        dist: proj.distDe + proj.distAteAresta,
        ponto: proj.ponto,
        aresta: proj.aresta,
      },
      {
        no: proj.aresta[1],
        dist: proj.distPara + proj.distAteAresta,
        ponto: proj.ponto,
        aresta: proj.aresta,
      },
    ];
  }
  return [];
}

/**
 * Distância pela rota (em metros) de `origem` até `alvo` no grafo.
 * Devolve `Infinity` se não houver rota aberta.
 */
export function distanciaPelaRota(
  origem,
  alvo,
  { mapa = MAPA, bloquearPonte = false, bloquearPortao = false } = {},
) {
  if (!alvo?.parada || !alvo?.aresta) return Infinity;
  const origens = pontosDeOrigem(origem, mapa);
  if (!origens.length) return Infinity;

  if (origens[0].aresta && arestaIrmas(origens[0].aresta, alvo.aresta)) {
    return Math.hypot(origens[0].ponto.x - alvo.parada.x, origens[0].ponto.z - alvo.parada.z);
  }

  const destinos = alvo.aresta[0] === alvo.aresta[1] ? [alvo.aresta[0]] : [alvo.aresta[0], alvo.aresta[1]];
  let melhor = Infinity;
  for (const orig of origens) {
    for (const destId of destinos) {
      const caminho = caminhoMaisCurto(orig.no, destId, { mapa, bloquearPonte, bloquearPortao });
      if (!caminho) continue;
      const noDest = obterNo(destId, mapa);
      const comp = orig.dist
        + comprimentoDoCaminho(caminho, mapa)
        + Math.hypot(noDest.x - alvo.parada.x, noDest.z - alvo.parada.z);
      if (comp < melhor) melhor = comp;
    }
  }
  return melhor;
}

function distanciaEntreLocais(a, b, mapa) {
  const pontoA = a?.parada || (Number.isFinite(a?.x) ? { x: a.x, z: a.z } : null);
  const pontoB = b?.parada || (Number.isFinite(b?.x) ? { x: b.x, z: b.z } : null);
  if (!pontoA || !pontoB) return Infinity;
  if (a?.aresta && b?.aresta) {
    if (arestaIrmas(a.aresta, b.aresta)) {
      return Math.hypot(pontoA.x - pontoB.x, pontoA.z - pontoB.z);
    }
    const origA = [
      { no: a.aresta[0], dist: Math.hypot(obterNo(a.aresta[0], mapa).x - pontoA.x, obterNo(a.aresta[0], mapa).z - pontoA.z) },
      { no: a.aresta[1], dist: Math.hypot(obterNo(a.aresta[1], mapa).x - pontoA.x, obterNo(a.aresta[1], mapa).z - pontoA.z) },
    ];
    let melhor = Infinity;
    for (const oa of origA) {
      for (const db of b.aresta) {
        const cam = caminhoMaisCurto(oa.no, db, { mapa });
        if (!cam) continue;
        const nb = obterNo(db, mapa);
        const total = oa.dist + comprimentoDoCaminho(cam, mapa) + Math.hypot(nb.x - pontoB.x, nb.z - pontoB.z);
        if (total < melhor) melhor = total;
      }
    }
    return melhor;
  }
  return Math.hypot(pontoA.x - pontoB.x, pontoA.z - pontoB.z);
}

function pontasDoNorte(mapa) {
  const lista = [];
  for (const no of Object.values(mapa.nos || {})) {
    const saidas = Object.values(saidasDoNo(no.id, mapa)).filter(Boolean);
    if (saidas.length !== 1) continue;
    const vizinho = obterNo(saidas[0].no, mapa);
    if (vizinho && vizinho.z > no.z) lista.push(no);
  }
  return lista;
}

const FOLGA_DO_SOCORRO = 4.6;

function passaFiltroForaDosCruzamentos(tipo, alvo, mapa) {
  if (tipo === 'buraco' || tipo === 'combustivel' || tipo === 'balao') {
    for (const no of Object.values(mapa.nos || {})) {
      if (Math.hypot(alvo.parada.x - no.x, alvo.parada.z - no.z) < 6 - 1e-6) {
        return false;
      }
    }
    return true;
  }
  if (tipo === 'socorro' && Array.isArray(alvo.aresta)) {
    for (const noId of alvo.aresta) {
      const no = obterNo(noId, mapa);
      if (no && Math.hypot(alvo.parada.x - no.x, alvo.parada.z - no.z) < FOLGA_DO_SOCORRO - 1e-6) {
        return false;
      }
    }
    return true;
  }
  if (['incendio', 'obra', 'loja', 'entrega', 'passageiro'].includes(tipo) && Array.isArray(alvo.aresta)) {
    for (const noId of alvo.aresta) {
      if (tipo === 'obra' && alvo.noSemSaida === noId) continue;
      const no = obterNo(noId, mapa);
      const folgaMin = (tipo === 'loja' && ehNoSemSaida(noId, mapa)) ? 2 : 3;
      if (no && Math.hypot(alvo.parada.x - no.x, alvo.parada.z - no.z) < folgaMin - 1e-6) {
        return false;
      }
    }
  }
  return true;
}

function passaFiltroAsfaltoVisivel(tipo, alvo, mapa, pontasNorte) {
  if (tipo !== 'buraco' && tipo !== 'combustivel') return true;
  if (alvo.orientacao === 'norte-sul' && alvo.direcao && alvo.direcao !== 'sul') return false;
  const faixa = (mapa.meiaRua ?? 2.2) + 0.5;
  for (const ponta of pontasNorte) {
    if (Math.abs(alvo.parada.x - ponta.x) <= faixa && alvo.parada.z - ponta.z < 12 - 1e-6) {
      return false;
    }
  }
  return true;
}

/** Distâncias pela rota (m) do filtro 2 na cidade de hoje. */
export const DISTANCIAS_DA_CIDADE = Object.freeze({
  min: 18, max: 70, minReserva: 10, maxReserva: 120, preferidoMin: 25, preferidoMax: 50,
});

/**
 * Na cidade grande (P20, C7): até uns 160 m pela rota (cerca de 25 s dirigindo), com
 * preferência pelo meio-termo, para as missões levarem o Rael aos outros bairros.
 */
export const DISTANCIAS_DA_CIDADE_GRANDE = Object.freeze({
  min: 20, max: 160, minReserva: 10, maxReserva: 260, preferidoMin: 40, preferidoMax: 120,
});

/**
 * Sorteia um lugar para a missão `tipo` aplicando os 6 filtros da seção 1.2.
 * Devolve `null` se nenhum candidato passar nos filtros.
 */
export function sortearLugar(tipo, contexto = {}) {
  const mapa = contexto.mapa || MAPA;
  const sortear = contexto.sortear || Math.random;
  const geradorLista = CANDIDATOS[tipo];
  if (!geradorLista) return null;

  const candidatos = geradorLista(mapa, contexto);
  if (!candidatos.length) return null;

  if (contexto.lugarForcado) {
    const achado = candidatos.find(c => c.id === contexto.lugarForcado);
    if (achado) return achado;
    const matchRua = /^rua-x(-?\d+(?:\.\d+)?)z(-?\d+(?:\.\d+)?)$/.exec(contexto.lugarForcado);
    if (matchRua && (tipo === 'buraco' || tipo === 'combustivel')) {
      const px = Number(matchRua[1]);
      const pz = Number(matchRua[2]);
      let melhor = null;
      let melhorDist = Infinity;
      for (const c of candidatos) {
        const d = Math.hypot(c.parada.x - px, c.parada.z - pz);
        if (d < melhorDist) {
          melhorDist = d;
          melhor = c;
        }
      }
      if (melhor && melhorDist <= 3) {
        const xAlinhado = tipo === 'combustivel' && melhor.orientacao === 'norte-sul' ? melhor.x : px;
        const zAlinhado = tipo === 'combustivel' && melhor.orientacao === 'leste-oeste' ? melhor.z : pz;
        return {
          ...melhor,
          id: contexto.lugarForcado,
          x: xAlinhado,
          z: zAlinhado,
          parada: { x: xAlinhado, z: zAlinhado },
        };
      }
    }
    return null;
  }

  const bloquearPonte = Boolean(
    contexto.bloquearPonte ?? (contexto.estado ? !contexto.estado.ponte?.baixa : false),
  );
  const bloquearPortao = Boolean(
    contexto.bloquearPortao ?? (contexto.estado ? !contexto.estado.portao?.aberto : false),
  );
  const origem = contexto.origem ?? contexto.estado?.carro ?? NO_LARGADA;
  const historicoTipo = (contexto.historico?.[tipo] || []).slice(-3);
  const ocupados = contexto.ocupados || [];
  const pontasNorte = (tipo === 'buraco' || tipo === 'combustivel') ? pontasDoNorte(mapa) : [];

  const comDistancia = [];
  for (const item of candidatos) {
    // Filtro 1: alcançável
    const dist = distanciaPelaRota(origem, item, { mapa, bloquearPonte, bloquearPortao });
    if (!Number.isFinite(dist)) continue;
    // Filtro 3: fora dos cruzamentos
    if (!passaFiltroForaDosCruzamentos(tipo, item, mapa)) continue;
    // Filtro 4: trecho livre (>= 8 m pela rua)
    if (ocupados.some(oc => distanciaEntreLocais(item, oc, mapa) < 8 - 1e-6)) continue;
    // Filtro 5: sem repetir os últimos 3
    if (historicoTipo.includes(item.id)) continue;
    // Filtro 6: alvo de asfalto bem à vista
    if (!passaFiltroAsfaltoVisivel(tipo, item, mapa, pontasNorte)) continue;

    comDistancia.push({ item, dist });
  }

  if (!comDistancia.length) return null;

  // Filtro 2: nem perto, nem longe demais. Na cidade de hoje, 18-70 m (fallback 10-120 m);
  // na cidade grande, a cidade toda (P20, C7).
  const faixa = mapa.areas?.length ? DISTANCIAS_DA_CIDADE_GRANDE : DISTANCIAS_DA_CIDADE;
  let escolhidos = comDistancia.filter(x => x.dist >= faixa.min - 1e-6 && x.dist <= faixa.max + 1e-6);
  if (!escolhidos.length) {
    escolhidos = comDistancia.filter(x => x.dist >= faixa.minReserva - 1e-6 && x.dist <= faixa.maxReserva + 1e-6);
  }
  if (!escolhidos.length) return null;

  const { escolherComPeso } = criarSorteio(sortear);
  const escolhido = escolherComPeso(
    escolhidos,
    x => (x.dist >= faixa.preferidoMin - 1e-6 && x.dist <= faixa.preferidoMax + 1e-6 ? 3 : 1),
  );
  return escolhido ? escolhido.item : null;
}

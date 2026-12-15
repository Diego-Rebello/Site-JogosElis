import { describe, expect, it } from 'vitest';
import {
  MAPA,
  NO_GARAGEM,
  NO_LARGADA,
  caminhoMaisCurto,
  obterNo,
  retanguloDaConstrucao,
} from '../rael/passeio-na-cidade/mapa.js';
import {
  AREAS,
  DEFINICAO_CIDADE_GRANDE,
  areaNoPonto,
  obterMapaGrande,
} from '../rael/passeio-na-cidade/bairros.js';
import { RAIO_CARRO, criarMundoDeColisao, resolverColisao } from '../rael/passeio-na-cidade/colisao.js';
import { criarEstadoDirecao, passoDaDirecao, superficieNoPonto } from '../rael/passeio-na-cidade/direcao.js';

const GRANDE = obterMapaGrande();
const semAresta = lista => lista.map(({ aresta: _a, quadra: _q, ...resto }) => resto);

function sobrepoe(a, b, folga = 0) {
  return a.x0 < b.x1 - folga && a.x1 > b.x0 + folga && a.z0 < b.z1 - folga && a.z1 > b.z0 + folga;
}

/** Faixas de asfalto (eixo ± meia rua) ao norte do rio e as ruas do sul. */
function faixasDeRua(mapa) {
  const m = mapa.meiaRua;
  const lim = mapa.limites;
  return [
    ...mapa.ruasX.map(x => ({ x0: x - m, x1: x + m, z0: lim.zMin, z1: mapa.rio.norte })),
    ...mapa.ruasZ.map(z => ({ x0: lim.xMin, x1: lim.xMax, z0: z - m, z1: z + m })),
    ...mapa.ruasSul.map(r => (r.x !== undefined
      ? { x0: r.x - m, x1: r.x + m, z0: r.z0, z1: r.z1 + 3.6 }
      : { x0: r.x0 - 3.6, x1: r.x1 + 3.6, z0: r.z - m, z1: r.z + m })),
  ];
}

function dirigir(mapa, inicio, entrada, segundos, contexto = {}) {
  let est = criarEstadoDirecao(mapa, inicio);
  let bateu = false;
  for (let i = 0; i < Math.round(segundos / 0.05); i += 1) {
    const res = passoDaDirecao(est, entrada, 0.05, { mapa, nivel: 'longo', ...contexto });
    est = res.estado;
    if (res.eventos.some(e => e.tipo === 'batida' || e === 'batida' || e?.tipo === 'boing')) bateu = true;
  }
  return { estado: est, bateu };
}

describe('Cidade Grande — mapa 3 × 3 (P20, Etapa C1)', () => {
  it('tem as 9 áreas sem buraco nem sobreposição, cobrindo o mapa inteiro', () => {
    expect(AREAS.map(a => a.id)).toEqual([
      'centro', 'vila', 'porto', 'centroAlto', 'feira', 'sitio', 'aeroporto', 'parque', 'praia',
    ]);
    const lim = GRANDE.limites;
    expect([lim.xMin, lim.xMax, lim.zMin, lim.zMax]).toEqual([-132, 132, -132, 70]);
    for (let x = lim.xMin + 1.5; x < lim.xMax; x += 7) {
      for (let z = lim.zMin + 1.5; z < lim.zMax; z += 7) {
        if (z > GRANDE.rio.norte && z < GRANDE.rio.sul) continue;
        const dentro = AREAS.filter(a => x >= a.ret.x0 && x <= a.ret.x1 && z >= a.ret.z0 && z <= a.ret.z1);
        expect(dentro.length, `(${x}, ${z})`).toBe(1);
      }
    }
    expect(areaNoPonto(0, -7.5)?.id).toBe('centro');
    expect(areaNoPonto(-100, -100)?.id).toBe('feira');
    expect(areaNoPonto(100, 50)?.id).toBe('praia');
  });

  it('mantém o Centro de hoje sem mudar nenhuma coordenada', () => {
    const doCentro = GRANDE.construcoes.filter(c => c.x > -44.5 && c.x < 44.5 && c.z > -44.5 && c.z < 12);
    expect(doCentro).toEqual(MAPA.construcoes);
    for (const campo of ['alvos', 'lojas', 'pontos', 'pocas', 'estrelas']) {
      expect(semAresta(GRANDE[campo]), campo).toEqual(semAresta(MAPA[campo]));
    }
    expect(GRANDE.hospital.x).toBe(MAPA.hospital.x);
    expect(GRANDE.lavaRapido).toEqual(MAPA.lavaRapido);
    for (const chave of ['carroInicial', 'semaforo', 'ponte', 'alavanca', 'portao', 'chave', 'garagem', 'rio']) {
      expect(GRANDE[chave], chave).toEqual(MAPA[chave]);
    }
    expect(GRANDE.parque).toEqual(MAPA.parque);
    // Os nós do Centro continuam com o mesmo nome e lugar (os de ponta viraram cruzamento).
    for (const id of ['x-22z-22', 'x0z0', 'x22z0', NO_LARGADA, 'ponteNorte', 'ponteSul', 'parque', NO_GARAGEM]) {
      expect(obterNo(id, GRANDE), id).toEqual(obterNo(id, MAPA));
    }
  });

  it('tem grafo conexo e ortogonal, com as duas pontes fixas e a levadiça', () => {
    const ids = Object.keys(GRANDE.nos);
    for (const aresta of GRANDE.arestas) {
      const a = obterNo(aresta.de, GRANDE);
      const b = obterNo(aresta.para, GRANDE);
      expect((a.x === b.x) !== (a.z === b.z), `${aresta.de}-${aresta.para}`).toBe(true);
    }
    for (const id of ids) expect(caminhoMaisCurto(NO_LARGADA, id, { mapa: GRANDE }), id).not.toBeNull();
    const pontesFixas = GRANDE.arestas.filter(a => a.ponteFixa).map(a => `${a.de}|${a.para}`);
    expect(pontesFixas).toEqual(['x-90z0|x-90z30', 'x90z0|x90z30']);
    // Aeroportinho e praia ficam do outro lado do rio, mas sem passar pela levadiça.
    expect(caminhoMaisCurto(NO_LARGADA, 'x-126z30', { mapa: GRANDE, bloquearPonte: true })).not.toBeNull();
    expect(caminhoMaisCurto(NO_LARGADA, 'x126z30', { mapa: GRANDE, bloquearPonte: true })).not.toBeNull();
    // O Parque do Dino continua com uma entrada só: ponte levadiça e portão.
    expect(caminhoMaisCurto(NO_LARGADA, NO_GARAGEM, { mapa: GRANDE, bloquearPonte: true })).toBeNull();
    expect(caminhoMaisCurto(NO_LARGADA, NO_GARAGEM, { mapa: GRANDE, bloquearPortao: true })).toBeNull();
  });

  it('põe cavalete em toda ponta sem saída e os esconderijos do bandido em pontas que existem', () => {
    const vizinhos = id => GRANDE.arestas.filter(a => a.de === id || a.para === id).length;
    const pontas = Object.keys(GRANDE.nos).filter(id => id !== NO_GARAGEM && vizinhos(id) === 1).sort();
    expect(GRANDE.interdicoes.map(i => i.no).sort()).toEqual(pontas);
    for (const id of GRANDE.esconderijosDoBandido) expect(pontas, id).toContain(id);
    // O cavalete fica no asfalto: depois do nó e antes da beira do mapa ou do rio.
    for (const i of GRANDE.interdicoes) {
      expect(superficieNoPonto(i.x, i.z, GRANDE), i.id).toBe('rua');
    }
  });

  it('não deixa construção nenhuma em cima de rua, rio ou lago, nem fora do mapa', () => {
    const ruas = faixasDeRua(GRANDE);
    const lim = GRANDE.limites;
    const rio = { x0: lim.xMin, x1: lim.xMax, z0: GRANDE.rio.norte, z1: GRANDE.rio.sul };
    for (const c of GRANDE.construcoes) {
      const r = retanguloDaConstrucao(c);
      const nome = `${c.tipo} (${c.x}, ${c.z})`;
      expect(r.x0, nome).toBeGreaterThanOrEqual(lim.xMin);
      expect(r.x1, nome).toBeLessThanOrEqual(lim.xMax);
      expect(r.z0, nome).toBeGreaterThanOrEqual(lim.zMin);
      expect(r.z1, nome).toBeLessThanOrEqual(lim.zMax);
      for (const rua of ruas) expect(sobrepoe(r, rua, 0.05), `${nome} na rua`).toBe(false);
      expect(sobrepoe(r, rio), `${nome} no rio`).toBe(false);
      for (const lago of GRANDE.lagos) expect(sobrepoe(r, lago), `${nome} no lago`).toBe(false);
    }
  });

  it('as pontes fixas são rua e deixam o carro atravessar; fora delas o rio segura', () => {
    const mundo = criarMundoDeColisao(GRANDE);
    for (const x of [-90, 90]) {
      expect(superficieNoPonto(x, 14.5, GRANDE)).toBe('rua');
      // Como na levadiça, o corrimão fica na beira do asfalto: no meio da ponte nada encosta.
      expect(resolverColisao(mundo, x, 14.5, RAIO_CARRO).bateu).toBe(false);
      expect(resolverColisao(mundo, x + 8, 12, RAIO_CARRO).bateu).toBe(true);
      // Dirige do cruzamento z = 0 até o cruzamento do sul (z = 30) pela faixa da direita.
      const { estado } = dirigir(GRANDE, { x: x - 1.1, z: 0, rumo: Math.PI }, { frente: true }, 5);
      expect(estado.z).toBeGreaterThan(30);
      expect(Math.abs(estado.x - (x - 1.1))).toBeLessThan(0.6);
    }
    expect(superficieNoPonto(-110, 30, GRANDE)).toBe('rua');
    expect(superficieNoPonto(110, 30, GRANDE)).toBe('rua');
    expect(superficieNoPonto(-110, 40, GRANDE)).toBe('grama');
  });

  it('cerca o Parque do Dino: do aeroportinho ou da praia não se entra nele', () => {
    const mundo = criarMundoDeColisao(GRANDE);
    for (const [x, z] of [[-44, 30], [44, 30], [0, 44]]) {
      expect(resolverColisao(mundo, x, z, RAIO_CARRO).bateu, `(${x}, ${z})`).toBe(true);
    }
    // Dirigindo do aeroportinho para o leste, o carro para na cerca.
    const { estado } = dirigir(GRANDE, { x: -54, z: 36, rumo: -Math.PI / 2 }, { frente: true }, 6);
    expect(estado.x).toBeLessThan(-44 - RAIO_CARRO + 0.05);
    // O lago é sólido.
    expect(resolverColisao(mundo, 100, 60, RAIO_CARRO).bateu).toBe(true);
  });

  it('as estradas do Sítio do Vovô são de terra e contam como rua', () => {
    expect(GRANDE.trechosDeTerra).toHaveLength(1);
    expect(superficieNoPonto(90, -110, GRANDE)).toBe('rua');
    expect(superficieNoPonto(110, -90, GRANDE)).toBe('rua');
  });

  it('a definição é congelada e o mapa é montado uma vez só', () => {
    expect(Object.isFrozen(DEFINICAO_CIDADE_GRANDE)).toBe(true);
    expect(obterMapaGrande()).toBe(GRANDE);
  });
});

import { describe, expect, it } from 'vitest';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import { MAPA, obterNo } from '../rael/passeio-na-cidade/mapa.js';
import {
  FOLGA_DO_RAEL,
  TIPOS_DO_TRANSITO,
  avancarTransito,
  criarTransito,
  obstaculosDoTransito,
  ruasDoTransito,
} from '../rael/passeio-na-cidade/transito.js';
import { criarEstadoDirecao, passoDaDirecao, superficieNoPonto } from '../rael/passeio-na-cidade/direcao.js';

// P20, Etapa C6: trânsito leve que nunca bate no Rael.
const GRANDE = obterMapaGrande();
const INICIO = GRANDE.carroInicial;

function simular(transito, segundos, contexto = () => ({}), aCada = () => {}) {
  const dt = 1 / 30;
  for (let i = 0; i < Math.round(segundos / dt); i += 1) {
    avancarTransito(transito, dt, contexto(i * dt));
    aCada(transito, i * dt);
  }
}

const menorDistanciaAoRael = (transito, rael) => Math.min(
  ...obstaculosDoTransito(transito).map(c => Math.hypot(c.x - rael.x, c.z - rael.z) - c.raio - rael.raio),
);

describe('Trânsito leve da cidade grande (P20, C6)', () => {
  it('só existe na cidade grande', () => {
    expect(criarTransito(MAPA)).toBeNull();
    const t = criarTransito(GRANDE, { semente: 3, longeDe: INICIO });
    const tipos = t.veiculos.map(v => v.tipo);
    expect(tipos.filter(x => x === 'onibus')).toHaveLength(1);
    const carrinhos = tipos.filter(x => x === 'carrinho').length;
    expect(carrinhos).toBeGreaterThanOrEqual(6);
    expect(carrinhos).toBeLessThanOrEqual(10);
  });

  it('anda só por ruas com saída, sem levadiça, parque nem a rua do semáforo no sentido do sinal', () => {
    const ruas = ruasDoTransito(GRANDE);
    const interditados = new Set(GRANDE.interdicoes.map(i => i.no));
    for (const [no, saidas] of ruas) {
      expect(interditados.has(no), no).toBe(false);
      expect(['ponteNorte', 'ponteSul', 'parque', 'garagem']).not.toContain(no);
      expect(saidas.length, no).toBeGreaterThan(0);
    }
    // Ninguém desce a rua x = 0 até o semáforo (é a rua em que o Rael começa).
    for (const [no, saidas] of ruas) {
      const a = obterNo(no, GRANDE);
      for (const para of saidas) {
        const b = obterNo(para, GRANDE);
        const desceAteOSinal = a.x === 0 && b.x === 0 && b.z > a.z && b.z <= 0 && a.z >= -22;
        expect(desceAteOSinal, `${no} → ${para}`).toBe(false);
      }
    }
  });

  it('começa longe do Rael e fica sempre na rua, na faixa', () => {
    const t = criarTransito(GRANDE, { semente: 5, longeDe: INICIO });
    for (const v of t.veiculos) expect(Math.hypot(v.x - INICIO.x, v.z - INICIO.z)).toBeGreaterThan(20);
    simular(t, 90, () => ({}), tr => {
      for (const v of tr.veiculos) expect(superficieNoPonto(v.x, v.z, GRANDE), `${v.id} (${v.x}, ${v.z})`).toBe('rua');
    });
  });

  it('não trava: em um minuto todos andam um bom pedaço', () => {
    const t = criarTransito(GRANDE, { semente: 9, longeDe: INICIO });
    const andou = new Map(t.veiculos.map(v => [v.id, 0]));
    const antes = new Map(t.veiculos.map(v => [v.id, { x: v.x, z: v.z }]));
    simular(t, 60, () => ({}), tr => {
      for (const v of tr.veiculos) {
        const a = antes.get(v.id);
        andou.set(v.id, andou.get(v.id) + Math.hypot(v.x - a.x, v.z - a.z));
        antes.set(v.id, { x: v.x, z: v.z });
      }
    });
    for (const [id, metros] of andou) expect(metros, id).toBeGreaterThan(80);
  });

  it('nunca encosta no Rael parado no meio da faixa, em qualquer rua (várias sementes)', () => {
    const lugares = [
      { x: -1.1, z: -30 }, { x: 22 - 1.1, z: -60 }, { x: -48, z: -22 + 1.1 }, { x: 90 + 1.1, z: -70 },
      { x: -70, z: 1.1 }, { x: 0, z: -90 - 1.1 }, { x: 48 + 1.1, z: -10 },
    ];
    for (let semente = 1; semente <= 4; semente += 1) {
      for (const lugar of lugares) {
        const rael = { ...lugar, raio: 1 };
        const t = criarTransito(GRANDE, { semente: semente * 13 + lugar.z, longeDe: rael });
        let menor = Infinity;
        simular(t, 45, () => ({ rael }), tr => { menor = Math.min(menor, menorDistanciaAoRael(tr, rael)); });
        expect(menor, `semente ${semente}, (${lugar.x}, ${lugar.z})`).toBeGreaterThanOrEqual(FOLGA_DO_RAEL - 0.05);
      }
    }
  });

  it('nunca encosta no Rael andando pela cidade (o carro dele com o freio de segurança)', () => {
    const t = criarTransito(GRANDE, { semente: 21, longeDe: INICIO });
    // Rael dá voltas na quadra do Centro em sentido horário pela faixa da direita (entrada fixa).
    let est = criarEstadoDirecao(GRANDE, { x: -1.1, z: -7.5, rumo: Math.PI });
    let menor = Infinity;
    const dt = 1 / 30;
    for (let i = 0; i < 30 * 60; i += 1) {
      const rael = { x: est.x, z: est.z, raio: 1 };
      avancarTransito(t, dt, { rael });
      const obst = obstaculosDoTransito(t);
      const res = passoDaDirecao(est, { frente: true, esquerda: (i % 300) > 240 }, dt, {
        mapa: GRANDE, nivel: 'curto', obstaculosVivos: obst, circulosDinamicos: obst,
      });
      est = res.estado;
      menor = Math.min(menor, menorDistanciaAoRael(t, { x: est.x, z: est.z, raio: 1 }));
    }
    expect(menor).toBeGreaterThan(-0.05);
  });

  it('para atrás do que a missão põe na rua e atrás de outro carro do trânsito', () => {
    const t = criarTransito(GRANDE, { semente: 2, longeDe: INICIO, quantidade: 6 });
    const v = t.veiculos.find(x => x.tipo === 'carrinho');
    const fx = -Math.sin(v.rumo);
    const fz = -Math.cos(v.rumo);
    const obstaculo = { x: v.x + fx * 5, z: v.z + fz * 5, raio: 0.85 };
    simular(t, 4, () => ({ obstaculos: [obstaculo] }));
    expect(Math.hypot(v.x - obstaculo.x, v.z - obstaculo.z)).toBeGreaterThan(TIPOS_DO_TRANSITO.carrinho.comprimento / 2);
    expect(v.velocidade).toBe(0);
  });

  it('o ônibus vira três círculos no freio de segurança; o carrinho, um', () => {
    const t = criarTransito(GRANDE, { semente: 4, longeDe: INICIO });
    expect(obstaculosDoTransito(t)).toHaveLength(t.veiculos.length + 2);
  });
});

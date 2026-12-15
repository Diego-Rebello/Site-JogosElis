import { describe, expect, it } from 'vitest';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import { MAPA, obterNo } from '../rael/passeio-na-cidade/mapa.js';
import {
  DURACAO_DO_SUMIR,
  ESPERA_MAXIMA_PELO_RAEL,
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
    simular(t, 2.5, () => ({ obstaculos: [obstaculo] }));
    expect(Math.hypot(v.x - obstaculo.x, v.z - obstaculo.z)).toBeGreaterThan(TIPOS_DO_TRANSITO.carrinho.comprimento / 2);
    expect(v.velocidade).toBe(0);
  });

  it('não fica para sempre atrás do carro sem combustível: depois de 3 s some e reaparece longe', () => {
    // Num passeio de teste, um carrinho parado atrás do carro da missão ficou bem no anel, e o
    // caminhão-tanque do Rael, atrás dele, não chegava nunca.
    const t = criarTransito(GRANDE, { semente: 2, longeDe: INICIO, quantidade: 6 });
    const v = t.veiculos.find(x => x.tipo === 'carrinho');
    const fx = -Math.sin(v.rumo);
    const fz = -Math.cos(v.rumo);
    const obstaculo = { x: v.x + fx * 5, z: v.z + fz * 5, raio: 0.85 };
    const rael = { x: v.x - fx * 12, z: v.z - fz * 12, raio: 1 };
    let sumiu = false;
    simular(t, ESPERA_MAXIMA_PELO_RAEL + DURACAO_DO_SUMIR + 1, () => ({ obstaculos: [obstaculo], rael }), () => {
      if (v.sumindo > 0) sumiu = true;
    });
    expect(sumiu).toBe(true);
    expect(Math.hypot(v.x - obstaculo.x, v.z - obstaculo.z)).toBeGreaterThan(40);
  });

  it('o ônibus vira três círculos no freio de segurança; o carrinho, um', () => {
    const t = criarTransito(GRANDE, { semente: 4, longeDe: INICIO });
    expect(obstaculosDoTransito(t)).toHaveLength(t.veiculos.length + 2);
  });

  it('não prende o Rael: o carrinho que espera por ele mais de 3 s some e reaparece longe', () => {
    const t = criarTransito(GRANDE, { semente: 2, longeDe: INICIO, quantidade: 6 });
    const v = t.veiculos.find(x => x.tipo === 'carrinho');
    const fx = -Math.sin(v.rumo);
    const fz = -Math.cos(v.rumo);
    // O Rael parado na faixa, de frente para o carrinho, a 6 m.
    const rael = { x: v.x + fx * 6, z: v.z + fz * 6, raio: 1 };
    const antes = { x: v.x, z: v.z };
    let sumiuEm = null;
    simular(t, ESPERA_MAXIMA_PELO_RAEL + DURACAO_DO_SUMIR + 1, () => ({ rael }), (tr, tempo) => {
      if (sumiuEm === null && v.sumindo > 0) sumiuEm = tempo;
    });
    expect(sumiuEm).not.toBeNull();
    expect(sumiuEm).toBeLessThan(ESPERA_MAXIMA_PELO_RAEL + 1.5);
    expect(Math.hypot(v.x - antes.x, v.z - antes.z)).toBeGreaterThan(40);
    expect(Math.hypot(v.x - rael.x, v.z - rael.z)).toBeGreaterThanOrEqual(70);
    expect(superficieNoPonto(v.x, v.z, GRANDE)).toBe('rua');
  });

  it('o ônibus e um carrinho na mão contrária se cruzam sem frear; na mesma faixa, o ônibus freia', () => {
    const t = criarTransito(GRANDE, { semente: 5, longeDe: INICIO });
    const onibus = t.veiculos.find(x => x.tipo === 'onibus');
    const carrinho = t.veiculos.find(x => x.tipo === 'carrinho');
    t.veiculos = [onibus, carrinho];
    const fx = -Math.sin(onibus.rumo);
    const fz = -Math.cos(onibus.rumo);
    const colocar = lateral => {
      onibus.velocidade = TIPOS_DO_TRANSITO.onibus.velocidade;
      onibus.esperaPorOutro = 0;
      // A faixa da mão contrária fica 2 × 1,1 m para a esquerda.
      Object.assign(carrinho, { x: onibus.x + fx * 7 + fz * lateral, z: onibus.z + fz * 7 - fx * lateral, rumo: onibus.rumo + Math.PI });
    };
    colocar(2.2);
    avancarTransito(t, 1 / 30, {});
    expect(onibus.velocidade).toBeCloseTo(TIPOS_DO_TRANSITO.onibus.velocidade, 5);
    colocar(0);
    avancarTransito(t, 1 / 30, {});
    expect(onibus.velocidade).toBeLessThan(TIPOS_DO_TRANSITO.onibus.velocidade);
  });

  it('o Rael dando voltas pelas ruas do Centro cruza o trânsito e nunca fica preso (várias sementes)', () => {
    // Volta de 288 m pelas ruas x = ±48, z = 0 e z = −48, guiando pelo meio da rua: cruza com
    // carrinhos e com o ônibus de frente, de lado e na mesma mão.
    const volta = [[-48, 0], [48, 0], [48, -48], [-48, -48]];
    const dt = 1 / 30;
    let encontros = 0;
    for (let semente = 1; semente <= 8; semente += 1) {
      const t = criarTransito(GRANDE, { semente: semente * 7, longeDe: INICIO, quantidade: 10 });
      let est = criarEstadoDirecao(GRANDE, { x: -48, z: 0, rumo: -Math.PI / 2 });
      let k = 1;
      let pontos = 0;
      let marco = { x: est.x, z: est.z, tempo: 0 };
      let maiorParada = 0;
      for (let i = 0; i < 30 * 90; i += 1) {
        avancarTransito(t, dt, { rael: { x: est.x, z: est.z, raio: 1 } });
        const obst = obstaculosDoTransito(t);
        if (obst.some(c => Math.hypot(c.x - est.x, c.z - est.z) < 8)) encontros += 1;
        const [wx, wz] = volta[k];
        if (Math.hypot(wx - est.x, wz - est.z) < 3) {
          k = (k + 1) % volta.length;
          pontos += 1;
        }
        let diff = Math.atan2(-(wx - est.x), -(wz - est.z)) - est.rumo;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        const teclas = { frente: Math.abs(diff) < 0.5 || est.velocidade < 2.5, esquerda: diff > 0.06, direita: diff < -0.06 };
        est = passoDaDirecao(est, teclas, dt, {
          mapa: GRANDE, nivel: 'curto', obstaculosVivos: obst, circulosDinamicos: obst,
        }).estado;
        // Preso = mais de 6 s sem sair de um raio de 3 m.
        const tempo = i * dt;
        if (Math.hypot(est.x - marco.x, est.z - marco.z) > 3) marco = { x: est.x, z: est.z, tempo };
        maiorParada = Math.max(maiorParada, tempo - marco.tempo);
      }
      expect(maiorParada, `semente ${semente}`).toBeLessThan(6);
      // Sem trânsito, em 90 s ele passa por 6 cantos; com trânsito, pelo menos 4.
      expect(pontos, `semente ${semente}`).toBeGreaterThanOrEqual(4);
    }
    expect(encontros).toBeGreaterThan(1000);
  });
});

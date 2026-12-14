import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { BICHOS_DADOS } from '../Games/ilhas-dos-dragoes/bichos.js';
import { estaProibidoNaRelva, gerarQuadra } from '../Games/ilhas-dos-dragoes/cena/relva.js';
import { espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';
import {
  ALCANCE_DA_ESTRELA, ESTRELAS_DO_MUNDO, estrelasProximasParaColetar,
} from '../Games/ilhas-dos-dragoes/estrelas.js';
import {
  CHEGADA, CRATERA, FUMAROLAS, ILHA_MISTERIOSA, LAGO_DA_CRATERA, PRAIA_DO_BERCARIO,
  RIACHO_DA_ILHA, alturaDaIlhaMisteriosa, ilhaMisteriosa, plantasDaIlha,
} from '../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import {
  criarEstadoIlhaNova, etapaDepoisDeDormir, faseDepoisDeDormir, faseDoPasso,
} from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import {
  CORRENTE_DE_AR, LUGARES, alturaDoTerreno, definirIlhasExtras, ilhasExtras,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import { circuloNaFaixa, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { carregar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import {
  DADOS_IDADE, alturaDoSuporte, criarEstadoDoVoo, passoDoVoo,
} from '../Games/ilhas-dos-dragoes/voo.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const C = ILHA_MISTERIOSA;

function distanciaAoSegmento(x, z, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const len2 = vx * vx + vz * vz;
  if (len2 <= 1e-8) return Math.hypot(x - ax, z - az);
  const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / len2));
  return Math.hypot(x - ax - vx * t, z - az - vz * t);
}

function distanciaAoRiacho(x, z) {
  let melhor = Infinity;
  const P = RIACHO_DA_ILHA.pontos;
  for (let i = 0; i < P.length - 1; i += 1) {
    melhor = Math.min(melhor, distanciaAoSegmento(x, z, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]));
  }
  return melhor;
}

afterEach(() => {
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 1A: a ilha no mundo, sem história', () => {
  it('fase 0 mantém o C7 a −14,4 m; fase 1 bate as alturas do Apêndice C e o riacho desce sem subir', () => {
    definirIlhasExtras([]);
    expect(alturaDoTerreno(C.x, C.z)).toBeCloseTo(-14.4, 1);

    definirIlhasExtras([ilhaMisteriosa(1)]);
    expect(alturaDoTerreno(PRAIA_DO_BERCARIO.x, PRAIA_DO_BERCARIO.z)).toBeCloseTo(2.7, 1);
    expect(alturaDoTerreno(CHEGADA.x, CHEGADA.z)).toBeCloseTo(1.2, 1);
    expect(alturaDoTerreno(FUMAROLAS[0].x, FUMAROLAS[0].z)).toBeCloseTo(9.1, 1);
    expect(alturaDoTerreno(FUMAROLAS[1].x, FUMAROLAS[1].z)).toBeCloseTo(6.6, 1);
    expect(alturaDoTerreno(FUMAROLAS[2].x, FUMAROLAS[2].z)).toBeCloseTo(9.0, 1);
    expect(alturaDoTerreno(CRATERA.x, CRATERA.z)).toBeCloseTo(CRATERA.fundo, 0);

    // Borda da cratera entre 41 e 52 m
    for (let ang = 0; ang < 360; ang += 5) {
      const rad = (ang * Math.PI) / 180;
      const h = alturaDoTerreno(C.x + Math.cos(rad) * CRATERA.raio, C.z + Math.sin(rad) * CRATERA.raio);
      expect(h, `borda a ${ang}°`).toBeGreaterThanOrEqual(41);
      expect(h, `borda a ${ang}°`).toBeLessThanOrEqual(52);
    }

    // Riacho desce monotonicamente sem subir
    const alturasRiacho = RIACHO_DA_ILHA.pontos.map(([x, z]) => alturaDoTerreno(x, z));
    for (let i = 1; i < alturasRiacho.length; i += 1) {
      expect(alturasRiacho[i]).toBeLessThan(alturasRiacho[i - 1]);
    }
    expect(alturasRiacho[0]).toBeCloseTo(34.1, 1);
    expect(alturasRiacho.at(-1)).toBeCloseTo(-5.6, 1);
    expect(LAGO_DA_CRATERA.nivel).toBeCloseTo(38.7, 1);
  });

  it('ida e volta fase 3 → fase 0 zera relevo, obstáculos e espalhamento sem cache velho', () => {
    definirIlhasExtras([ilhaMisteriosa(3)]);
    expect(alturaDoTerreno(C.x, C.z)).toBeGreaterThan(35);
    const esp3 = espalharMundo();
    expect(esp3.porIlha.misteriosa).toHaveLength(70);
    expect(obstaculosPerto(esp3.porIlha.misteriosa[0].x, esp3.porIlha.misteriosa[0].z).length).toBeGreaterThan(0);

    definirIlhasExtras([]);
    expect(alturaDoTerreno(C.x, C.z)).toBeCloseTo(-14.4, 1);
    const esp0 = espalharMundo();
    expect(esp0.porIlha.misteriosa).toBeUndefined();
    expect(obstaculosPerto(C.x, C.z)).toEqual([]);
  });

  it('respeita distâncias mínimas até estrelas (≥ 140 m), segredos, bichos e lugares (≥ 200 m)', () => {
    const distBorda = (x, z) => Math.hypot(x - C.x, z - C.z) - C.raio;
    for (const est of ESTRELAS_DO_MUNDO) {
      expect(distBorda(est.x, est.z), `estrela ${est.indice}`).toBeGreaterThanOrEqual(140);
    }
    for (const seg of SEGREDOS_DADOS) {
      expect(distBorda(seg.x, seg.z), `segredo ${seg.id}`).toBeGreaterThanOrEqual(200);
    }
    for (const bicho of BICHOS_DADOS) {
      expect(distBorda(bicho.x, bicho.z), `bicho ${bicho.id}`).toBeGreaterThanOrEqual(200);
    }
    for (const lugar of LUGARES) {
      expect(distBorda(lugar.x, lugar.z), `lugar ${lugar.id}`).toBeGreaterThanOrEqual(200);
    }
  });

  it('plantasDaIlha(3) é determinístico (70 plantas) e respeita água, fumarolas e riacho', () => {
    const p1 = plantasDaIlha(3);
    const p2 = plantasDaIlha(3);
    expect(p1).toEqual(p2);
    expect(p1).toHaveLength(70);
    expect(plantasDaIlha(1)).toEqual([]);
    expect(plantasDaIlha(2)).toEqual([]);

    for (const p of p1) {
      expect(alturaDaIlhaMisteriosa(p.x, p.z)).toBeGreaterThan(0);
      for (const f of FUMAROLAS) {
        expect(Math.hypot(p.x - f.x, p.z - f.z)).toBeGreaterThanOrEqual(8);
      }
      expect(Math.hypot(p.x - PRAIA_DO_BERCARIO.x, p.z - PRAIA_DO_BERCARIO.z)).toBeGreaterThanOrEqual(12);
      expect(distanciaAoRiacho(p.x, p.z)).toBeGreaterThanOrEqual(4);
    }

    definirIlhasExtras([ilhaMisteriosa(3)]);
    const { porIlha } = espalharMundo();
    expect(porIlha.misteriosa).toHaveLength(70);
    for (const item of porIlha.misteriosa) {
      expect(distanciaAoRiacho(item.x, item.z)).toBeGreaterThanOrEqual(4);
    }
  });

  it('relva não nasce no basalto (fase 1) e proíbe o riacho na fase ≥ 2', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    const qxBasalto = Math.floor((C.x + 50) / 8);
    const qzBasalto = Math.floor((C.z - 50) / 8);
    expect(gerarQuadra(qxBasalto, qzBasalto).tufosN).toBe(0);

    definirIlhasExtras([ilhaMisteriosa(2)]);
    const [rx, rz] = RIACHO_DA_ILHA.pontos[3];
    expect(estaProibidoNaRelva(rx, rz, Math.max(0, alturaDoTerreno(rx, rz)))).toBe(true);
  });

  it('validar cópia com aplicarIlhas: false (cancelar) não altera ilhasExtras()', () => {
    definirIlhasExtras([]);
    const completo = JSON.parse(readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json'), 'utf8'));
    completo.versao = 2;
    completo.ilhaNova = { ...criarEstadoIlhaNova(), aberta: true, dia: 20, fase: 1, capitulo: 1, etapa: 'medir' };

    const res = carregar(JSON.stringify(completo), { aplicarIlhas: false });
    expect(res.ok).toBe(true);
    expect(res.estado.ilhaNova.fase).toBe(1);
    expect(ilhasExtras()).toHaveLength(0);
    expect(alturaDoTerreno(C.x, C.z)).toBeCloseTo(-14.4, 1);
  });

  it('faseDoPasso e etapaDepoisDeDormir acompanham a tabela da seção 3.6', () => {
    expect(faseDoPasso(0, 'mar')).toBe(0);
    expect(faseDoPasso(0, 'dormir')).toBe(0);
    expect(faseDoPasso(0, 'ver')).toBe(1);
    expect(faseDoPasso(2, 'nuvens')).toBe(1);
    expect(faseDoPasso(2, 'ver')).toBe(2);
    expect(faseDoPasso(3, 'dormir-verde')).toBe(2);
    expect(faseDoPasso(3, 'ver')).toBe(3);

    const s0 = { aberta: true, fase: 0, capitulo: 0, etapa: 'dormir' };
    expect(faseDepoisDeDormir(s0)).toBe(1);
    expect(etapaDepoisDeDormir(s0)).toBe('ver');
  });

  it('as 100 estrelas continuam alcançáveis pelo piloto robô nas fases 1, 2 e 3', () => {
    const PODERES = ['rajada', 'mergulho', 'canto', 'chama', 'gelo', 'nuvem', 'luz'];
    const CENTRO = ALCANCE_DA_ESTRELA.adulto.centro;
    const DT = 1 / 30;
    const TETO_ADULTO = DADOS_IDADE.adulto.teto;
    const obstaculos = (x, z) => obstaculosPerto(x, z);
    const rumoGraus = (dx, dz) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    const deltaAngular = (de, para) => ((para - de + 540) % 360) - 180;
    const arLivre = (x, y, z) => {
      if (y > TETO_ADULTO - 2) return false;
      if (y < alturaDoSuporte(alturaDoTerreno, x, z, y) + 10) return false;
      return !obstaculosPerto(x, z).some((o) => {
        const c = circuloNaFaixa(o, y - 4, y + 4);
        return c && Math.hypot(x - c.x, z - c.z) < c.raio + 4;
      });
    };
    const partidas = (estrela) => {
      const lista = [];
      if (Math.hypot(estrela.x - CORRENTE_DE_AR.x, estrela.z - CORRENTE_DE_AR.z) < 18) {
        lista.push(criarEstadoDoVoo({ x: estrela.x + 3, y: Math.max(1, estrela.y - 25), z: estrela.z, modo: 'voo' }));
      }
      for (let k = 0; k < 8; k += 1) {
        const a = (k * Math.PI) / 4;
        const dist = estrela.submersa ? 20 : 40;
        const x = estrela.x + Math.sin(a) * dist;
        const z = estrela.z - Math.cos(a) * dist;
        const direcao = rumoGraus(estrela.x - x, estrela.z - z);
        if (estrela.submersa) {
          if (alturaDoTerreno(x, z) < -0.5) lista.push(criarEstadoDoVoo({ x, y: 0.2, z, modo: 'nadando', direcao }));
          continue;
        }
        for (const acima of [0, 20, 40]) {
          const y = Math.max(estrela.y + acima, alturaDoSuporte(alturaDoTerreno, x, z, estrela.y + acima) + 12);
          if (arLivre(x, y, z)) lista.push({ ...criarEstadoDoVoo({ x, y, z, modo: 'voo', direcao }), velocidade: 20 });
        }
      }
      return lista;
    };
    const comando = (s, alvo) => {
      const dx = alvo.x - s.x;
      const dz = alvo.z - s.z;
      const dh = Math.hypot(dx, dz);
      const dy = alvo.y - CENTRO - s.y;
      const d = deltaAngular(s.direcao, rumoGraus(dx, dz));
      const e = { giro: dh > 1.5 ? Math.max(-1, Math.min(1, d / 25)) : 0 };
      if (s.modo === 'nadando') {
        e.frente = dh > 2;
        if (dh < 6 && dy < -1) e.descer = true;
      } else if (s.modo === 'mergulho') {
        if (dh < 3) e.freio = true;
        if (dy > 0.5) e.subir = true;
        else if (dy < -0.5) e.descer = true;
      } else if (s.modo === 'chao') {
        e.subir = true;
      } else {
        if ((Math.abs(d) > 60 && dh < 25) || dh < 8) e.freio = true;
        if (dy > 1) e.subir = true;
        else if (dy < -1) e.descer = true;
      }
      return e;
    };
    const alcancavel = (estrela) => partidas(estrela).some((inicio) => {
      let s = inicio;
      for (let t = 0; t < 40; t += DT) {
        s = passoDoVoo(s, comando(s, estrela), DT, {
          alturaDoChao: alturaDoTerreno,
          idade: 'adulto',
          poderes: PODERES,
          zonaDoCeu: Boolean(s.naZonaDoCeu),
          obstaculos,
        }).estadoDoVoo;
        if (estrelasProximasParaColetar(s, [], PODERES, 'adulto').includes(estrela.indice)) return true;
      }
      return false;
    });

    for (const fase of [1, 2, 3]) {
      definirIlhasExtras([ilhaMisteriosa(fase)]);
      const presas = ESTRELAS_DO_MUNDO.filter(e => !alcancavel(e));
      expect(presas, `fase ${fase}`).toEqual([]);
    }
  });
});

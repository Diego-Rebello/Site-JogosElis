import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ILHA_MISTERIOSA, LAGO_DA_CRATERA, RIACHO_DA_ILHA, ilhaMisteriosa,
} from '../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import {
  FALAS_CAP2, NUVENS_CAP2, atualizarIlhaNova, confirmarNomeFilhote, criarEstadoIlhaNova,
  criarNuvensCap2, etapaDepoisDeDormir, faseDepoisDeDormir,
} from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function estadoCap2(extra = {}) {
  const completo = carregar(
    readFileSync(resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json'), 'utf8'),
  ).estado;
  return {
    ...completo,
    etapa: 'jogando',
    companhia: 'nuvem',
    ilhaNova: {
      ...criarEstadoIlhaNova(),
      aberta: true,
      dia: 22,
      fase: 1,
      capitulo: 2,
      etapa: 'chamar',
      bercario: { x: -252.3, z: 413.6 },
      filhotes: { brasa: { nome: 'Fagulha', dia: 21 } },
      ...(extra.ilhaNova ?? {}),
    },
    ...extra,
  };
}

afterEach(() => {
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 1E: nuvens, chuva, lago e riacho', () => {
  it('nuvens do Desafio começam a > 150 m da ilha, no mar, e respeitam quantidade por nível', () => {
    expect(criarNuvensCap2('passeio')).toHaveLength(2);
    expect(criarNuvensCap2('aventura')).toHaveLength(3);
    const desafio = criarNuvensCap2('desafio');
    expect(desafio).toHaveLength(4);
    for (const n of NUVENS_CAP2) {
      const dist = Math.hypot(n.x - ILHA_MISTERIOSA.x, n.z - ILHA_MISTERIOSA.z);
      expect(dist).toBeGreaterThan(150);
      expect(dist).toBeLessThanOrEqual(250);
      expect(n.y).toBeGreaterThanOrEqual(60);
      expect(n.y).toBeLessThanOrEqual(80);
    }
  });

  it('nuvem só anda com Rajada no rumo certo (±35°), para fora do rumo e sem ela, e respeita altura [chão, 120 m]', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    const n0 = NUVENS_CAP2[0];
    const rumoIlha = (Math.atan2(ILHA_MISTERIOSA.x - n0.x, -(ILHA_MISTERIOSA.z - n0.z)) * 180) / Math.PI;
    const est = estadoCap2({
      nivel: 'desafio',
      ilhaNova: {
        ...criarEstadoIlhaNova(),
        aberta: true,
        dia: 22,
        fase: 1,
        capitulo: 2,
        etapa: 'nuvens',
        ciclo: ['evaporacao'],
        dados: { nuvens: criarNuvensCap2('desafio'), falouPertoNuvem: true },
      },
      posicao: {
        x: n0.x - Math.sin((rumoIlha * Math.PI) / 180) * 12,
        y: n0.y,
        z: n0.z + Math.cos((rumoIlha * Math.PI) / 180) * 12,
        direcao: rumoIlha,
        modo: 'voo',
      },
    });

    // Sem Rajada: não anda
    const semRajada = atualizarIlhaNova(est, { rajada: false }, 1);
    expect(semRajada.estado.ilhaNova.dados.nuvens[0].x).toBe(n0.x);

    // Sem ela (companhia null): não anda
    const semCompanhia = atualizarIlhaNova({ ...est, companhia: null }, { rajada: true }, 1);
    expect(semCompanhia.estado.ilhaNova.dados.nuvens[0].x).toBe(n0.x);

    // Fora do rumo (> 35°): para e avisa
    const foraRumo = atualizarIlhaNova({
      ...est,
      posicao: { ...est.posicao, direcao: (rumoIlha + 75 + 360) % 360 },
    }, { rajada: true }, 1);
    expect(foraRumo.estado.ilhaNova.dados.nuvens[0].x).toBe(n0.x);
    expect(foraRumo.eventos.some(e => e.texto === FALAS_CAP2.foraRumo)).toBe(true);

    // No rumo certo com Rajada: anda 6 m/s para a ilha e nunca entra no chão nem passa de 120 m
    let cur = est;
    for (let i = 0; i < 35; i += 1) {
      const nv = cur.ilhaNova.dados.nuvens[0];
      const ang = (Math.atan2(ILHA_MISTERIOSA.x - nv.x, -(ILHA_MISTERIOSA.z - nv.z)) * 180) / Math.PI;
      cur = {
        ...cur,
        posicao: {
          ...cur.posicao,
          x: nv.x - Math.sin((ang * Math.PI) / 180) * 10,
          y: nv.y,
          z: nv.z + Math.cos((ang * Math.PI) / 180) * 10,
          direcao: ang,
        },
      };
      cur = atualizarIlhaNova(cur, { rajada: true }, 1).estado;
      const atualN = cur.ilhaNova.dados.nuvens[0];
      expect(atualN.y).toBeGreaterThan(20);
      expect(atualN.y).toBeLessThanOrEqual(120);
      if (atualN.parada) break;
    }
    expect(cur.ilhaNova.dados.nuvens[0].parada).toBe(true);
    expect(cur.ilhaNova.ciclo).toEqual(['evaporacao', 'nuvem']);
  });

  it('pista no Desafio esconde o marcador quando falta 1 nuvem e diz noroeste', () => {
    const nuvens = criarNuvensCap2('desafio').map((n, i) => ({ ...n, parada: i < 3 }));
    const est = estadoCap2({
      nivel: 'desafio',
      ilhaNova: {
        ...criarEstadoIlhaNova(),
        aberta: true,
        dia: 22,
        fase: 1,
        capitulo: 2,
        etapa: 'nuvens',
        dados: { nuvens },
      },
    });
    const pista = textoDaPista('ilha', est, 'desafio');
    expect(pista.texto).toContain('noroeste');
    expect(pista.marco).toBeNull();
    expect(pista.quadrado).toBeNull();
  });

  it('estado das nuvens e ordem das setas do ciclo vão e voltam no jogo salvo', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    const nuvens = criarNuvensCap2('desafio').map((n, i) => ({ ...n, parada: i === 0 }));
    const est = estadoCap2({
      ilhaNova: {
        ...criarEstadoIlhaNova(),
        aberta: true,
        dia: 22,
        fase: 1,
        capitulo: 2,
        etapa: 'nuvens',
        ciclo: ['evaporacao', 'nuvem'],
        dados: { nuvens },
      },
    });
    const txt = serializar(est);
    const re = carregar(txt).estado;
    expect(re.ilhaNova.dados.nuvens).toEqual(nuvens);
    expect(re.ilhaNova.ciclo).toEqual(['evaporacao', 'nuvem']);
  });

  it('chuva → nome → dormir → fase 2: lago dá pé e boca do riacho descobre riacho + ciclo-da-agua', () => {
    definirIlhasExtras([ilhaMisteriosa(1)]);
    let est = estadoCap2({
      nivel: 'desafio',
      ilhaNova: {
        ...criarEstadoIlhaNova(),
        aberta: true,
        dia: 22,
        fase: 1,
        capitulo: 2,
        etapa: 'chuva',
        ciclo: ['evaporacao', 'nuvem', 'chuva'],
        dados: {
          nuvens: criarNuvensCap2('desafio').map(n => ({ ...n, parada: true })),
          tempoChuva: 8.5,
          ovosProntos: ['nuvem'],
        },
      },
    });

    const choca = atualizarIlhaNova(est, {}, 1);
    expect(choca.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'choca' && e.especie === 'nuvem')).toBe(true);

    const nomeado = confirmarNomeFilhote(choca.estado, 'nuvem', 'Garoa');
    expect(nomeado.estado.ilhaNova.etapa).toBe('dormir');
    expect(nomeado.estado.ilhaNova.filhotes.nuvem.nome).toBe('Garoa');
    expect(faseDepoisDeDormir(nomeado.estado.ilhaNova)).toBe(2);
    expect(etapaDepoisDeDormir(nomeado.estado.ilhaNova)).toBe('ver');

    // Na fase 2, pisar no lago da cratera não entra em nado/mergulho (X17) e fala que dá pé
    definirIlhasExtras([ilhaMisteriosa(2)]);
    const fase2 = {
      ...nomeado.estado,
      posicao: {
        x: LAGO_DA_CRATERA.x,
        y: 38.0,
        z: LAGO_DA_CRATERA.z,
        direcao: 0,
        modo: 'chao',
      },
      ilhaNova: {
        ...nomeado.estado.ilhaNova,
        fase: 2,
        etapa: 'ver',
      },
    };
    const noLago = passo(fase2, { frente: false }, 0.2);
    expect(noLago.estado.posicao.modo).toBe('chao');
    expect(noLago.eventos.some(e => e.texto === FALAS_CAP2.lagoDaPe)).toBe(true);

    // Chegar perto da boca do riacho descobre riacho + ciclo-da-agua e avança ao Cap. 3
    const [bocaX, bocaZ] = RIACHO_DA_ILHA.pontos[RIACHO_DA_ILHA.pontos.length - 1];
    const naBoca = atualizarIlhaNova({
      ...noLago.estado,
      posicao: { ...noLago.estado.posicao, x: bocaX, y: 2, z: bocaZ, modo: 'voo' },
    }, {}, 0.1);
    expect(naBoca.estado.caderno.riacho).toBeTruthy();
    expect(naBoca.estado.caderno['ciclo-da-agua']).toBeTruthy();
    expect(naBoca.estado.ilhaNova.ciclo).toEqual(['evaporacao', 'nuvem', 'chuva', 'rio']);
    expect(naBoca.estado.ilhaNova.capitulo).toBe(3);
    expect(naBoca.estado.ilhaNova.etapa).toBe('chamar');
  });
});

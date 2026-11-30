import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DEFINICAO_DA_CIDADE,
  ESCONDERIJOS_DO_BANDIDO,
  LOTES_DE_OBRA,
  MAPA,
  NO_LARGADA,
  criarMapa,
  obterNo,
  pontosDeRua,
  saidasDoNo,
} from '../rael/passeio-na-cidade/mapa.js';
import {
  CANDIDATOS,
  criarSorteio,
  distanciaPelaRota,
  geradorComSemente,
  pontoDeParadaDoLote,
  sortearLugar,
} from '../rael/passeio-na-cidade/sorteio.js';

describe('Passeio na Cidade — sorteio de lugares (Etapa A5, seção 1.2)', () => {
  it('sorteio.js é puro (sem three, sem DOM, sem localStorage)', () => {
    const bruto = readFileSync('rael/passeio-na-cidade/sorteio.js', 'utf8');
    const semComentarios = bruto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(semComentarios).not.toMatch(/\bthree\b|localStorage|document\.|window\./);
  });

  it('mesma semente produz exatamente a mesma sequência e o mesmo lugar sorteado', () => {
    const a = geradorComSemente(42);
    const b = geradorComSemente(42);
    for (let i = 0; i < 20; i += 1) {
      expect(a()).toBe(b());
    }
    const r1 = sortearLugar('incendio', { sortear: geradorComSemente(77), origem: NO_LARGADA });
    const r2 = sortearLugar('incendio', { sortear: geradorComSemente(77), origem: NO_LARGADA });
    expect(r1).toEqual(r2);

    const s = criarSorteio(geradorComSemente(5));
    expect(s.embaralhar([1, 2, 3, 4])).toHaveLength(4);
  });

  it('pontoDeParadaDoLote confere exatamente os exemplos da seção 1.2', () => {
    const casa = MAPA.construcoes.find(c => c.x === -9 && c.z === -17.9);
    expect(pontoDeParadaDoLote(casa, MAPA)).toEqual({
      parada: { x: -9, z: -22 },
      aresta: expect.any(Array),
    });

    const obra3 = LOTES_DE_OBRA.find(l => l.id === 'obra-3');
    expect(pontoDeParadaDoLote(obra3, MAPA)).toEqual({
      parada: { x: 33.9, z: -22 },
      aresta: expect.any(Array),
    });
  });

  it('1.000 sorteios de incendio a partir da largada passam nos 6 filtros e atingem ≥ 15 casas', () => {
    const casasSorteadas = new Set();
    const historico = { incendio: [] };
    const gerador = geradorComSemente(123);

    for (let i = 0; i < 1000; i += 1) {
      const lugar = sortearLugar('incendio', {
        sortear: gerador,
        origem: NO_LARGADA,
        historico,
      });
      expect(lugar).not.toBeNull();
      expect(historico.incendio.slice(-3)).not.toContain(lugar.id);
      const dist = distanciaPelaRota(NO_LARGADA, lugar, { mapa: MAPA });
      expect(dist).toBeGreaterThanOrEqual(18 - 1e-6);
      expect(dist).toBeLessThanOrEqual(70 + 1e-6);
      for (const noId of lugar.aresta) {
        const no = obterNo(noId, MAPA);
        expect(Math.hypot(lugar.parada.x - no.x, lugar.parada.z - no.z)).toBeGreaterThanOrEqual(3 - 1e-6);
      }

      casasSorteadas.add(lugar.id);
      historico.incendio.push(lugar.id);
      if (historico.incendio.length > 3) historico.incendio.shift();
    }

    expect(casasSorteadas.size).toBeGreaterThanOrEqual(15);
  });

  it('Filtro 1 (alcançável): com a ponte levantada ou portão fechado, nada atrás da travessia é sorteado', () => {
    // Mapa de teste com uma casa depois da ponte (no parque)
    const mapaComCasaNoParque = {
      ...MAPA,
      ruasZ: [...MAPA.ruasZ, MAPA.parque.ruaZ],
      arestas: [
        ...MAPA.arestas,
        { de: 'parque', para: 'garagem' },
      ],
    };
    const esconderijos = CANDIDATOS.bandido(MAPA);
    expect(esconderijos.map(e => e.id)).toEqual([...ESCONDERIJOS_DO_BANDIDO]);

    // Garante que origem atrás da ponte levantada não alcança a cidade (devolve null)
    const bloqueadoPelaPonte = sortearLugar('incendio', {
      sortear: geradorComSemente(1),
      origem: 'ponteSul',
      bloquearPonte: true,
      mapa: mapaComCasaNoParque,
    });
    expect(bloqueadoPelaPonte).toBeNull();

    // E com a ponte abaixada, mas portão trancado, quem está atrás do portão não alcança a cidade
    const bloqueadoPeloPortao = sortearLugar('incendio', {
      sortear: geradorComSemente(1),
      origem: 'parque',
      bloquearPonte: false,
      bloquearPortao: true,
    });
    expect(bloqueadoPeloPortao).toBeNull();
  });

  it('Filtro 2 (distância): mantém 18–70 m por padrão e usa fallback 10–120 m quando nada cai em 18–70 m', () => {
    const foraDaFaixaNormal = {
      ...MAPA,
      construcoes: [
        // A ~14,5 m da largada (abaixo de 18 m, dentro de 10–120 m)
        { tipo: 'casa', x: 6.1, z: -4.1, rotacaoY: 0, largura: 4.8, profundidade: 4.2 },
      ],
    };
    const fallback = sortearLugar('incendio', {
      sortear: geradorComSemente(9),
      origem: NO_LARGADA,
      mapa: foraDaFaixaNormal,
    });
    expect(fallback).not.toBeNull();
    const dist = distanciaPelaRota(NO_LARGADA, fallback, { mapa: foraDaFaixaNormal });
    expect(dist).toBeGreaterThanOrEqual(10);
    expect(dist).toBeLessThan(18);
  });

  it('Filtro 3 (fora dos cruzamentos): buraco e combustivel nunca a menos de 6 m de um nó', () => {
    for (const tipo of ['buraco', 'combustivel']) {
      for (let semente = 1; semente <= 200; semente += 1) {
        const lugar = sortearLugar(tipo, {
          sortear: geradorComSemente(semente),
          origem: NO_LARGADA,
        });
        expect(lugar).not.toBeNull();
        for (const no of Object.values(MAPA.nos)) {
          const d = Math.hypot(lugar.parada.x - no.x, lugar.parada.z - no.z);
          expect(d, `${tipo} semente ${semente} perto de ${no.id}`).toBeGreaterThanOrEqual(6 - 1e-6);
        }
      }
    }
  });

  it('Filtro 4 (trecho livre): nenhum lugar sorteado fica a menos de 8 m pela rua de algo em ocupados', () => {
    const ocupados = [
      MAPA.alvos.find(a => a.id === 'casa-1'),
      MAPA.alvos.find(a => a.id === 'casa-3'),
    ];
    for (let semente = 1; semente <= 100; semente += 1) {
      const lugar = sortearLugar('buraco', {
        sortear: geradorComSemente(semente),
        origem: NO_LARGADA,
        ocupados,
      });
      expect(lugar).not.toBeNull();
      for (const oc of ocupados) {
        expect(Math.hypot(lugar.parada.x - oc.parada.x, lugar.parada.z - oc.parada.z)).toBeGreaterThanOrEqual(8 - 1e-6);
      }
    }
  });

  it('Filtro 5 (sem repetir): nunca devolve nenhum dos últimos 3 do histórico', () => {
    const primeiros = [];
    for (let i = 0; i < 3; i += 1) {
      const escolhido = sortearLugar('incendio', {
        sortear: geradorComSemente(10 + i),
        origem: NO_LARGADA,
        historico: { incendio: primeiros },
      });
      expect(escolhido).not.toBeNull();
      primeiros.push(escolhido.id);
    }
    expect(primeiros).toHaveLength(3);

    for (let semente = 1; semente <= 100; semente += 1) {
      const proximo = sortearLugar('incendio', {
        sortear: geradorComSemente(semente),
        origem: NO_LARGADA,
        historico: { incendio: primeiros },
      });
      expect(proximo).not.toBeNull();
      expect(primeiros).not.toContain(proximo.id);
    }
  });

  it('Filtro 6 (asfalto visível): buraco e combustivel nunca nos 12 m antes de uma ponta do norte', () => {
    const pontasNorte = Object.values(MAPA.nos).filter(no => {
      const saidas = Object.values(saidasDoNo(no.id, MAPA)).filter(Boolean);
      return saidas.length === 1 && obterNo(saidas[0].no, MAPA).z > no.z;
    });
    expect(pontasNorte.length).toBeGreaterThan(0);

    for (const tipo of ['buraco', 'combustivel']) {
      for (let semente = 1; semente <= 200; semente += 1) {
        const lugar = sortearLugar(tipo, {
          sortear: geradorComSemente(semente),
          origem: 'x0z-22',
        });
        expect(lugar).not.toBeNull();
        for (const ponta of pontasNorte) {
          if (Math.abs(lugar.parada.x - ponta.x) <= MAPA.meiaRua + 0.5) {
            expect(lugar.parada.z - ponta.z).toBeGreaterThanOrEqual(12 - 1e-6);
          }
        }
      }
    }
    expect(pontosDeRua(MAPA, { eixo: true }).length).toBeGreaterThan(20);
    expect(pontosDeRua(MAPA, { faixaVisivel: true }).length).toBeGreaterThan(20);
  });

  it('devolve null sem travar quando nada passa nos filtros', () => {
    const todos = CANDIDATOS.incendio(MAPA);
    const resultado = sortearLugar('incendio', {
      sortear: geradorComSemente(1),
      origem: NO_LARGADA,
      ocupados: todos,
    });
    expect(resultado).toBeNull();
    expect(sortearLugar('desconhecido')).toBeNull();
  });

  it('removeu as 3 árvores da frente dos lotes de obra em MAPA.arvores', () => {
    const removidas = [
      { x: -40, z: -19.1 },
      { x: -33, z: -19.1 },
      { x: 35.2, z: -19.1 },
    ];
    for (const pos of removidas) {
      expect(MAPA.arvores.some(a => Math.abs(a.x - pos.x) < 0.01 && Math.abs(a.z - pos.z) < 0.01)).toBe(false);
    }
    expect(criarMapa(DEFINICAO_DA_CIDADE).lotesDeObra).toEqual(LOTES_DE_OBRA);
  });

  it('Filtro 3 (socorro, seção 1.2): CANDIDATOS.socorro respeita folga de 4,6 m dos nós da aresta', () => {
    const candidatas = CANDIDATOS.socorro(MAPA);
    expect(candidatas).toHaveLength(7);
    for (const casa of candidatas) {
      for (const noId of casa.aresta) {
        const no = obterNo(noId, MAPA);
        expect(Math.hypot(casa.parada.x - no.x, casa.parada.z - no.z)).toBeGreaterThanOrEqual(4.6 - 1e-6);
      }
    }
    const pertoDemais = {
      ...MAPA,
      casasDoSocorro: [{ id: 'casa-x33.8z4.1', numero: null, paciente: { x: 34.48, z: 2.55 } }],
    };
    expect(sortearLugar('socorro', { mapa: pertoDemais, origem: NO_LARGADA, sortear: geradorComSemente(1) })).toBeNull();
  });
});

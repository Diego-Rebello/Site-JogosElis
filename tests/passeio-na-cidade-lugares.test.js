import { describe, expect, it } from 'vitest';
import {
  ESTRELAS,
  HOSPITAL,
  LAVA_RAPIDO,
  LOJAS,
  MAPA,
  NO_LARGADA,
  POCAS,
  PONTOS,
  caminhoMaisCurto,
  obterAresta,
  obterNo,
  pontosDeCalcada,
  retanguloDaConstrucao,
  saidasDoNo,
} from '../rael/passeio-na-cidade/mapa.js';
import { CANDIDATOS } from '../rael/passeio-na-cidade/sorteio.js';

function noSegmento(ponto, a, b) {
  const minX = Math.min(a.x, b.x) - 1e-6;
  const maxX = Math.max(a.x, b.x) + 1e-6;
  const minZ = Math.min(a.z, b.z) - 1e-6;
  const maxZ = Math.max(a.z, b.z) + 1e-6;
  if (ponto.x < minX || ponto.x > maxX || ponto.z < minZ || ponto.z > maxZ) return false;
  return a.x === b.x
    ? Math.abs(ponto.x - a.x) < 1e-6
    : Math.abs(ponto.z - a.z) < 1e-6;
}

describe('Passeio na Cidade — lugares da Cidade Viva (Etapa C1, seções 1.2 e 2.7)', () => {
  it('mantém as 4 lojas e os 2 pontos fora do asfalto e sem obstáculos a menos de 2,5 m das paradas', () => {
    expect(MAPA.lojas).toHaveLength(LOJAS.length);
    expect(MAPA.pontos).toHaveLength(PONTOS.length);

    const obstaculos = [...MAPA.arvores, ...MAPA.postes];

    for (const loja of MAPA.lojas) {
      const rect = retanguloDaConstrucao(loja);
      for (const rx of MAPA.ruasX) {
        const sobrepoeX = rect.x0 < rx + MAPA.meiaRua && rect.x1 > rx - MAPA.meiaRua;
        expect(sobrepoeX).toBe(false);
      }
      for (const rz of MAPA.ruasZ) {
        const sobrepoeZ = rect.z0 < rz + MAPA.meiaRua && rect.z1 > rz - MAPA.meiaRua;
        expect(sobrepoeZ).toBe(false);
      }
      for (const obs of obstaculos) {
        expect(Math.hypot(obs.x - loja.parada.x, obs.z - loja.parada.z)).toBeGreaterThanOrEqual(2.5);
        expect(Math.hypot(obs.x - loja.x, obs.z - loja.z)).toBeGreaterThanOrEqual(2.5);
      }
    }

    for (const ponto of MAPA.pontos) {
      const naRuaX = MAPA.ruasX.some(rx => Math.abs(ponto.x - rx) < MAPA.meiaRua);
      const naRuaZ = MAPA.ruasZ.some(rz => Math.abs(ponto.z - rz) < MAPA.meiaRua);
      expect(naRuaX || naRuaZ).toBe(false);

      for (const obs of obstaculos) {
        expect(Math.hypot(obs.x - ponto.parada.x, obs.z - ponto.parada.z)).toBeGreaterThanOrEqual(2.5);
        expect(Math.hypot(obs.x - ponto.x, obs.z - ponto.z)).toBeGreaterThanOrEqual(2.5);
      }
    }

    // Pórtico fica sobre a rua x = -22, com colunas nas calçadas (fora do asfalto)
    expect(MAPA.lavaRapido.x).toBe(LAVA_RAPIDO.x);
    expect(MAPA.lavaRapido.z).toBe(LAVA_RAPIDO.z);
    for (const obs of obstaculos) {
      expect(Math.hypot(obs.x - LAVA_RAPIDO.x, obs.z - LAVA_RAPIDO.z)).toBeGreaterThanOrEqual(2.5);
    }
  });

  it('garante que cada loja e cada ponto têm parada válida em aresta alcançável', () => {
    for (const item of [...MAPA.lojas, ...MAPA.pontos]) {
      expect(item.aresta).toHaveLength(2);
      const [de, para] = item.aresta;
      expect(obterAresta(de, para, MAPA)).not.toBeNull();
      expect(noSegmento(item.parada, obterNo(de, MAPA), obterNo(para, MAPA))).toBe(true);
      expect(caminhoMaisCurto(NO_LARGADA, de, { mapa: MAPA })).not.toBeNull();
    }

    expect(CANDIDATOS.loja(MAPA).map(l => l.id).sort()).toEqual(LOJAS.map(l => l.id).sort());
    const pontos = CANDIDATOS.passageiro(MAPA);
    expect(pontos.map(p => p.id).sort()).toEqual(PONTOS.map(p => p.id).sort());
    expect(pontos.find(p => p.id === 'ponto-b')?.parada).toEqual({ x: 22, z: -13.3 });
  });

  it('substitui exatamente os 2 prédios e 2 casas originais pelas lojas em MAPA.construcoes', () => {
    for (const loja of LOJAS) {
      const aindaExiste = MAPA.construcoes.some(
        c => c.tipo === loja.substitui.tipo
          && Math.hypot(c.x - loja.substitui.x, c.z - loja.substitui.z) < 0.3,
      );
      expect(aindaExiste).toBe(false);
    }
  });

  it('mantém as estrelas no eixo da rua e longe dos cruzamentos/nós', () => {
    expect(MAPA.estrelas).toHaveLength(ESTRELAS.length);
    for (const grupo of MAPA.estrelas) {
      expect(grupo.aresta).toHaveLength(2);
      const a = obterNo(grupo.aresta[0], MAPA);
      const b = obterNo(grupo.aresta[1], MAPA);
      expect(a).not.toBeNull();
      expect(b).not.toBeNull();
      for (const pt of grupo.pontos) {
        expect(noSegmento(pt, a, b)).toBe(true);
        const noEixo = MAPA.ruasX.includes(pt.x) || MAPA.ruasZ.includes(pt.z);
        expect(noEixo).toBe(true);
        for (const no of Object.values(MAPA.nos)) {
          const saidas = Object.values(saidasDoNo(no.id, MAPA)).filter(Boolean).length;
          const distMin = saidas > 1 ? 3 : 1;
          expect(Math.hypot(pt.x - no.x, pt.z - no.z)).toBeGreaterThanOrEqual(distMin);
        }
      }
    }
  });

  it('mantém as poças de lama sobre o eixo de arestas válidas', () => {
    expect(MAPA.pocas).toHaveLength(POCAS.length);
    for (const poca of MAPA.pocas) {
      expect(poca.aresta).toHaveLength(2);
      const a = obterNo(poca.aresta[0], MAPA);
      const b = obterNo(poca.aresta[1], MAPA);
      expect(noSegmento(poca.parada, a, b)).toBe(true);
    }
  });

  it('substitui a casa (13,5; -17,9) pelo hospital, remove obstáculos e afasta balões da fachada (P19 A2, 1.2)', () => {
    expect(MAPA.hospital).toEqual(HOSPITAL);
    const casaAntiga = MAPA.construcoes.some(
      c => c.tipo === 'casa' && Math.hypot(c.x - 13.5, c.z - (-17.9)) < 0.3,
    );
    expect(casaAntiga).toBe(false);

    const arvoresRemovidas = [
      { x: 13.2, z: -19.1 },
      { x: 16.4, z: -16.7 },
      { x: -8.8, z: -19.1 },
    ];
    for (const r of arvoresRemovidas) {
      expect(MAPA.arvores.some(a => Math.hypot(a.x - r.x, a.z - r.z) < 0.3)).toBe(false);
    }
    expect(MAPA.postes.some(p => Math.hypot(p.x - 28.2, p.z - (-19.1)) < 0.3)).toBe(false);

    for (const c of pontosDeCalcada(MAPA)) {
      const aoLado = Math.max(Math.abs(c.x - HOSPITAL.x) - HOSPITAL.largura / 2, 0);
      const naFrente = aoLado < 1.5 && Math.abs(c.z - HOSPITAL.z) < 3;
      expect(naFrente, `${c.id} na frente do hospital`).toBe(false);
    }
  });
});

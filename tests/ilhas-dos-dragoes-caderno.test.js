import { describe, expect, it } from 'vitest';
import {
  ABAS_CADERNO,
  ENTRADAS,
  ENTRADAS_FASE_A,
  ENTRADA_POR_ID,
} from '../Games/ilhas-dos-dragoes/dados.js';
import {
  contagens,
  descobrir,
  deveCrescer,
  faseAtiva,
  pontoMaisProximo,
  podeDescobrir,
  pontosDaEntrada,
} from '../Games/ilhas-dos-dragoes/caderno.js';
import { espalharMundo } from '../Games/ilhas-dos-dragoes/espalhamento.js';
import { criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';

function contarFrases(texto) {
  return texto
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(Boolean).length;
}

describe('Ilhas dos Dragões — Caderno da Exploradora e crescimento (Etapa A5)', () => {
  it('tem 181 entradas (96 originais em 8/20/18/16/10/24 + 29 na Ilha Misteriosa + 32 em Além da Névoa + 24 nas Sete Casas) com IDs únicos', () => {
    expect(ENTRADAS).toHaveLength(181);
    const esperados = {
      dragoes: 8,
      lugares: 20,
      bichos: 18,
      plantas: 16,
      ceu: 10,
      segredos: 24,
      misteriosa: 29,
      alem: 32,
      casas: 24,
    };
    for (const aba of ABAS_CADERNO) {
      const lista = ENTRADAS.filter(e => e.aba === aba.id);
      expect(lista).toHaveLength(esperados[aba.id]);
    }
    const ids = new Set(ENTRADAS.map(e => e.id));
    expect(ids.size).toBe(181);

    for (const e of ENTRADAS) {
      expect(e.nome.trim().length).toBeGreaterThan(0);
      expect(e.ilha.trim().length).toBeGreaterThan(0);
      expect(e.dica.trim().length).toBeGreaterThan(0);
      expect(e.figura.trim().length).toBeGreaterThan(0);
      expect(['A', 'B', 'C', 'D']).toContain(e.fase);
      expect(typeof e.deVerdade).toBe('string');
      expect(e.deVerdade.length).toBeLessThanOrEqual(220);
      const nFrases = contarFrases(e.texto);
      expect(nFrases).toBeGreaterThanOrEqual(['misteriosa', 'alem', 'casas'].includes(e.aba) ? 1 : 2);
      expect(nFrases).toBeLessThanOrEqual(3);
    }
  });

  it('ativa exatamente as 12 entradas previstas na Fase A e coloca os 3 ipês em terra', () => {
    expect(ENTRADAS_FASE_A.map(e => e.id)).toEqual([
      'faisca',
      'ilha-do-ninho',
      'o-ninho',
      'relogio-de-sol',
      'casa-da-coruja',
      'campo-de-pouso',
      'ipe-amarelo',
      'hibisco',
      'sol',
      'por-do-sol',
      'lua',
      'cruzeiro-do-sul',
    ]);
    const ipe = ENTRADA_POR_ID['ipe-amarelo'];
    for (const pt of ipe.onde.pontos) {
      expect(alturaDoTerreno(pt.x, pt.z)).toBeGreaterThan(0);
    }
  });

  it('podeDescobrir respeita raio, ângulo (30°/31°), tempo (0,79 s vs 0,8 s) e requisitos', () => {
    const casa = ENTRADA_POR_ID['casa-da-coruja'];
    const alvoCasa = pontoMaisProximo(casa, { x: 30, y: 10, z: 286 });

    // Fora do raio (50 m > 45 m)
    expect(podeDescobrir(casa, {
      posDragao: { x: alvoCasa.x, y: alvoCasa.y, z: alvoCasa.z + 50 },
      posCamera: { x: alvoCasa.x, y: alvoCasa.y, z: alvoCasa.z + 50 },
      dirCamera: { x: 0, y: 0, z: -1 },
    }, 0.8)).toBe(false);

    // Dentro do raio (15 m), mas fora da mira (31°)
    const rad31 = (31 * Math.PI) / 180;
    expect(podeDescobrir(casa, {
      posDragao: { x: alvoCasa.x, y: alvoCasa.y, z: alvoCasa.z + 15 },
      posCamera: { x: alvoCasa.x, y: alvoCasa.y, z: alvoCasa.z + 15 },
      dirCamera: { x: Math.sin(rad31), y: 0, z: -Math.cos(rad31) },
    }, 0.8)).toBe(false);

    // Dentro do raio (15 m) e dentro da mira (29°), mas 0,79 s não chega
    const rad29 = (29 * Math.PI) / 180;
    const ctxValido = {
      posDragao: { x: alvoCasa.x, y: alvoCasa.y, z: alvoCasa.z + 15 },
      posCamera: { x: alvoCasa.x, y: alvoCasa.y, z: alvoCasa.z + 15 },
      dirCamera: { x: Math.sin(rad29), y: 0, z: -Math.cos(rad29) },
    };
    expect(podeDescobrir(casa, ctxValido, 0.79)).toBe(false);
    expect(podeDescobrir(casa, ctxValido, 0.8)).toBe(true);

    // Requisito de hora: Lua só à noite e dentro de 25°
    const lua = ENTRADA_POR_ID.lua;
    const ctxLua = {
      dirCamera: { x: 0, y: 0.6, z: 0.8 },
      direcoesCeu: { lua: { x: 0, y: 0.6, z: 0.8 } },
      hora: 12,
    };
    expect(podeDescobrir(lua, ctxLua, 0.9)).toBe(false);
    expect(podeDescobrir(lua, { ...ctxLua, hora: 22 }, 0.9)).toBe(true);

    // Entradas de fases B/C/D ficam bloqueadas quando faseAtual = 'A'
    const circulo = ENTRADA_POR_ID['circulo-de-cogumelos'];
    expect(podeDescobrir(circulo, {
      posDragao: { x: -355, y: alturaDoTerreno(-355, 145) + 1, z: 145 },
      posCamera: { x: -355, y: alturaDoTerreno(-355, 145) + 1, z: 155 },
      dirCamera: { x: 0, y: 0, z: -1 },
      faseAtual: 'A',
    }, 1.0)).toBe(false);

    // Segredo exige poder e fase D ativa
    const gruta = ENTRADA_POR_ID['toca-sob-o-ninho'];
    const ctxGruta = {
      posDragao: { x: gruta.onde.x, y: alturaDoTerreno(gruta.onde.x, gruta.onde.z) + 1, z: gruta.onde.z },
      posCamera: { x: gruta.onde.x, y: alturaDoTerreno(gruta.onde.x, gruta.onde.z) + 1, z: gruta.onde.z + 10 },
      dirCamera: { x: 0, y: 0, z: -1 },
      poderes: [],
      faseAtual: 'D',
    };
    expect(podeDescobrir(gruta, ctxGruta, 1.0)).toBe(false);
    expect(podeDescobrir(gruta, { ...ctxGruta, poderes: ['brasa'] }, 1.0)).toBe(true);
  });

  it('deveCrescer muda filhote para jovem uma única vez ao atingir 8 descobertas', () => {
    let e = criarEstado({ etapa: 'jogando', idade: 'filhote' });
    const ids = [
      'ilha-do-ninho',
      'o-ninho',
      'casa-da-coruja',
      'campo-de-pouso',
      'ipe-amarelo',
      'hibisco',
    ];
    for (const id of ids) {
      e = descobrir(e, id, { dia: 1, quadrado: 'D6' }).estado;
    }
    // 7 descobertas (faisca + 6) ainda é filhote
    expect(contagens(e).total).toBe(7);
    expect(deveCrescer(e)).toBeNull();

    // 8.ª descoberta -> cresce para jovem
    e = descobrir(e, 'relogio-de-sol', { dia: 1, quadrado: 'E6' }).estado;
    expect(contagens(e).total).toBe(8);
    expect(deveCrescer(e)).toBe('jovem');

    // Depois de já ser jovem, não dispara de novo sem 4 amigos + 40 descobertas
    const jaJovem = { ...e, dragao: { ...e.dragao, idade: 'jovem' } };
    expect(deveCrescer(jaJovem)).toBeNull();
  });

  it('ativa todas as 62 entradas das Fases A+B e garante posições alcançáveis (Etapa B2)', () => {
    const ativasAB = ENTRADAS.filter(e => faseAtiva(e.fase, 'B'));
    expect(ativasAB).toHaveLength(62);

    const { porIlha } = espalharMundo();
    for (const [tipo, ilhaId] of [
      ['denteLeao', 'ninho'],
      ['samambaia', 'floresta'],
      ['liquen', 'vulcao'],
      ['musgo', 'vulcao'],
      ['araucaria', 'gelo'],
      ['edelvais', 'gelo'],
      ['mandacaru', 'canion'],
    ]) {
      const qtd = porIlha[ilhaId].filter(it => it.tipo === tipo).length;
      expect(qtd, `${tipo} em ${ilhaId}`).toBeGreaterThanOrEqual(8);
    }

    const aquaticas = new Set(['tartaruga-marinha', 'coral', 'recife']);
    for (const ent of ativasAB) {
      if (!ent.onde || ent.onde.tipo === 'ceu' || ent.onde.tipo === 'ilha') continue;
      const pts = pontosDaEntrada(ent);
      expect(pts.length, ent.id).toBeGreaterThan(0);
      const p = pts[0];
      if (ent.ilha === 'ceu' || (ent.onde.y ?? 0) > 20) {
        expect(p.y, ent.id).toBeGreaterThan(20);
      } else if (aquaticas.has(ent.id)) {
        expect(alturaDoTerreno(p.x, p.z), ent.id).toBeLessThan(0);
      } else {
        expect(alturaDoTerreno(p.x, p.z), ent.id).toBeGreaterThan(0);
      }
    }
  });
});

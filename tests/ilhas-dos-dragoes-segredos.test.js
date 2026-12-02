import { describe, expect, it } from 'vitest';
import {
  AMIGOS_IDS,
  CACHOEIRA_PICOS,
  POLEIROS_SANTUARIO,
  atualizarAmigos,
  estaNoSantuario,
  posicaoDoAmigo,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import { ENTRADAS, ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { FALAS_SANTUARIO } from '../Games/ilhas-dos-dragoes/falas.js';
import { criarEstado, executarAcaoE, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { alvosFaroProximos } from '../Games/ilhas-dos-dragoes/poderes.js';
import {
  SEGREDOS_DADOS,
  SEGREDO_POR_ID,
  ativarSegredo,
  posicaoDoSegredo,
  segredoBloqueadoPerto,
} from '../Games/ilhas-dos-dragoes/segredos.js';

function jovemComTodosPoderes({ x = -18, z = 262, y, hora = 12, amigos = {} } = {}) {
  const base = criarEstado({ etapa: 'jogando', idade: 'jovem', x, z, y, modo: 'chao' });
  return {
    ...base,
    poderes: ['faro', 'brasa', 'gelo', 'mergulho', 'canto', 'rajada', 'lua'],
    poderEscolhido: 'brasa',
    relogio: { dia: 3, hora },
    amigos,
  };
}

describe('Ilhas dos Dragões — 24 segredos e Santuário (Etapa D1, seções 1.11, 1.14, B.6)', () => {
  it('define exatamente 24 segredos (4 por ilha) com distribuição 7/5/2/3/5/2 de poderes', () => {
    expect(SEGREDOS_DADOS).toHaveLength(24);
    const porIlha = {};
    const porPoder = {};
    for (const s of SEGREDOS_DADOS) {
      porIlha[s.ilha] = (porIlha[s.ilha] ?? 0) + 1;
      porPoder[s.poder] = (porPoder[s.poder] ?? 0) + 1;
      expect(ENTRADA_POR_ID[s.id]?.aba).toBe('segredos');
      expect(ENTRADA_POR_ID[s.id]?.fase).toBe('D');
    }
    expect(porIlha).toEqual({
      ninho: 4,
      floresta: 4,
      vulcao: 4,
      gelo: 4,
      lagoa: 4,
      canion: 4,
    });
    expect(porPoder).toEqual({
      faro: 7,
      brasa: 5,
      gelo: 2,
      mergulho: 3,
      canto: 5,
      lua: 2,
    });
    expect(ENTRADAS.filter(e => e.aba === 'segredos')).toHaveLength(24);
  });

  it('garante posições alcançáveis e descoberta/ativação de todos os 24 segredos com os 7 poderes (B.6 / D1)', () => {
    for (const s of SEGREDOS_DADOS) {
      const pos = posicaoDoSegredo(s);
      const h = alturaDoTerreno(pos.x, pos.z);
      if (s.poder === 'mergulho') {
        expect(h, s.id).toBeLessThan(0);
        expect(pos.y, s.id).toBeGreaterThan(h);
        expect(pos.y, s.id).toBeLessThan(0);
      } else if (s.id === 'pedra-pomes') {
        expect(pos.y, s.id).toBeCloseTo(0.05, 2);
      } else if (s.id === 'aurora-austral') {
        expect(pos.y, s.id).toBeGreaterThan(100);
      } else {
        expect(h, s.id).toBeGreaterThan(0);
      }

      if (s.modo === 'ativo') {
        const e = jovemComTodosPoderes({ x: pos.x, y: pos.y, z: pos.z, hora: s.hora === 'noite' ? 21 : 12 });
        const r = executarAcaoE(e);
        expect(r.acao?.tipo, s.id).toBe('segredo');
        expect(r.acao?.segredoId, s.id).toBe(s.id);
        expect(r.estado.segredos).toContain(s.id);
        expect(r.estado.caderno[s.id]).toBeDefined();
      } else {
        const e = jovemComTodosPoderes({ x: pos.x, y: pos.y + 1, z: pos.z, hora: 22 });
        if (s.poder === 'mergulho') e.posicao = { ...e.posicao, y: pos.y, modo: 'mergulho' };
        const temposMira = new Map();
        const ctx = {
          posCamera: { x: pos.x, y: pos.y + 1, z: pos.z + 6 },
          dirCamera: { x: 0, y: 0, z: -1 },
          temposMira,
        };
        const r1 = passo(e, {}, 0.9, ctx);
        expect(r1.estado.caderno[s.id], s.id).toBeDefined();
        expect(r1.estado.segredos, s.id).toContain(s.id);
      }
    }
  });

  it('exibe cadeado sem o poder e Faro mostra pegadas mesmo sem o poder necessário (seção 1.11)', () => {
    const gruta = SEGREDO_POR_ID['toca-sob-o-ninho'];
    const pos = posicaoDoSegredo(gruta);
    const eSemBrasa = {
      ...criarEstado({ etapa: 'jogando', idade: 'jovem', x: pos.x, y: pos.y, z: pos.z, modo: 'chao' }),
      poderes: ['faro'],
    };

    const bloqueio = segredoBloqueadoPerto(eSemBrasa);
    expect(bloqueio).not.toBeNull();
    expect(bloqueio.segredo.id).toBe('toca-sob-o-ninho');
    expect(bloqueio.texto).toBe('Aqui tem algo… Um sopro de fogo ajudaria.');

    const alvos = alvosFaroProximos(eSemBrasa, { x: pos.x + 25, y: pos.y, z: pos.z });
    expect(alvos.some(a => a.id === 'toca-sob-o-ninho')).toBe(true);

    // Quando já tem o poder, o cadeado desaparece
    const eComBrasa = { ...eSemBrasa, poderes: ['faro', 'brasa'] };
    expect(segredoBloqueadoPerto(eComBrasa)).toBeNull();
  });

  it('mantém efeitos permanentes de ponte-de-lava-fria, farol-de-conchas e gruta-azul (D1)', () => {
    let e = jovemComTodosPoderes({ x: 10, z: -300, hora: 12 });
    e = ativarSegredo(e, 'ponte-de-lava-fria').estado;
    e = ativarSegredo(e, 'farol-de-conchas').estado;
    e = ativarSegredo(e, 'gruta-azul').estado;

    expect(e.segredos).toEqual(['ponte-de-lava-fria', 'farol-de-conchas', 'gruta-azul']);
    expect(e.cachoeiraCongelada).toBe(true);

    // Depois de abrir a Gruta Azul, afastar > 100 m da cachoeira não descongela mais
    e = atualizarAmigos({
      ...e,
      posicao: { ...e.posicao, x: CACHOEIRA_PICOS.x + 150, z: CACHOEIRA_PICOS.z },
    }, 0.2).estado;
    expect(e.cachoeiraCongelada).toBe(true);
  });

  it('Santuário: poleiros a ~25 m do Ninho sem obstáculos, 6 amigos de dia e lua à noite, falas e brincadeiras (seção 1.14)', () => {
    const amigosTodos = Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }]));
    const eDia = jovemComTodosPoderes({ hora: 11, amigos: amigosTodos });
    const eNoite = jovemComTodosPoderes({ hora: 22, amigos: amigosTodos });

    for (const id of AMIGOS_IDS) {
      const pol = POLEIROS_SANTUARIO[id];
      expect(pol, id).toBeDefined();
      const distNinho = Math.hypot(pol.x + 18, pol.z - 262);
      expect(distNinho, id).toBeGreaterThan(22);
      expect(distNinho, id).toBeLessThan(28);
      expect(alturaDoTerreno(pol.x, pol.z), id).toBeGreaterThan(5);
      const pertoObs = obstaculosPerto(pol.x, pol.z).filter(o => Math.hypot(o.x - pol.x, o.z - pol.z) < 2);
      expect(pertoObs, id).toHaveLength(0);

      if (id === 'lua') {
        expect(estaNoSantuario(eDia, id)).toBe(false);
        expect(estaNoSantuario(eNoite, id)).toBe(true);
      } else {
        expect(estaNoSantuario(eDia, id)).toBe(true);
        expect(estaNoSantuario(eNoite, id)).toBe(false);
      }

      const alvo = id === 'lua' ? eNoite : eDia;
      const posAmg = posicaoDoAmigo(alvo, id);
      const perto = {
        ...alvo,
        posicao: { ...alvo.posicao, x: posAmg.x, y: posAmg.y, z: posAmg.z },
      };
      const r1 = executarAcaoE(perto);
      expect(r1.acao?.tipo).toBe('santuario');
      const fala1 = r1.eventos.find(ev => ev.tipo === 'amigoFala')?.texto;
      expect(FALAS_SANTUARIO[id]).toContain(fala1);
      expect(r1.eventos.some(ev => ev.tipo === 'brincadeiraSantuario' && ev.amigo === id)).toBe(true);

      const r2 = executarAcaoE({ ...r1.estado, tempoDeJogo: 12.3 });
      const fala2 = r2.eventos.find(ev => ev.tipo === 'amigoFala')?.texto;
      expect(FALAS_SANTUARIO[id]).toContain(fala2);
      expect(fala2).not.toBe(fala1);
    }
  });
});

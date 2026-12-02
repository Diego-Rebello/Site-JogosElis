// Revisão da Fase D (2026-12-02): o que estava errado na D1 e na D2 e não pode voltar.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AMIGOS_IDS, CACHOEIRA_PICOS, POLEIROS_SANTUARIO, atualizarAmigos,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import { MODELOS_SEGREDOS, criarSegredo } from '../Games/ilhas-dos-dragoes/cena/pecas-segredos.js';
import { alturaDaMalha } from '../Games/ilhas-dos-dragoes/cena/rios.js';
import {
  DURACAO_FESTIVAL, criarEstado, executarAcaoE, momentoDoFestival, passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { LUGARES, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import {
  RAIO_ACAO_SEGREDO, SEGREDOS_DADOS, SEGREDO_POR_ID, posicaoDoSegredo, segredoBloqueadoPerto,
} from '../Games/ilhas-dos-dragoes/segredos.js';

const NINHO = LUGARES.find(l => l.id === 'ninho');
const TODOS = ['faro', 'brasa', 'gelo', 'mergulho', 'canto', 'rajada', 'lua'];
const AMIGOS = Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }]));

function em(id, { poderes = TODOS, hora = 12, idade = 'jovem', modo = 'chao', dy = 0, dx = 0 } = {}) {
  const pos = posicaoDoSegredo(SEGREDO_POR_ID[id]);
  const base = criarEstado({ etapa: 'jogando', idade, x: pos.x + dx, y: pos.y + dy, z: pos.z, modo });
  return {
    ...base, poderes, relogio: { dia: 3, hora }, posicao: { ...base.posicao, modo, y: pos.y + dy },
  };
}

/** Olha para o segredo durante 1 s, de onde está. */
function mirar(estado, id) {
  const pos = posicaoDoSegredo(SEGREDO_POR_ID[id]);
  return passo(estado, {}, 1, {
    posCamera: { x: pos.x, y: pos.y, z: pos.z + 6 }, dirCamera: { x: 0, y: 0, z: -1 }, temposMira: new Map(),
  }).estado;
}

describe('Revisão da Fase D — segredos', () => {
  it('a referência e o jogo usam a mesma peça de cada segredo', () => {
    const ler = p => readFileSync(new URL(p, import.meta.url), 'utf8');
    expect(ler('../docs/planos/j16-dragoes-referencia/pecas-segredos.js'))
      .toBe(ler('../Games/ilhas-dos-dragoes/cena/pecas-segredos.js'));
    for (const s of SEGREDOS_DADOS) {
      expect(() => criarSegredo(s.id, false), s.id).not.toThrow();
      expect(() => criarSegredo(s.id, true), s.id).not.toThrow();
    }
    expect(Object.keys(MODELOS_SEGREDOS).length).toBeGreaterThanOrEqual(20);
  });

  it('o que está no fundo da água só é achado mergulhando', () => {
    for (const s of SEGREDOS_DADOS.filter(q => q.poder === 'mergulho')) {
      expect(mirar(em(s.id, { modo: 'nado', dy: 2 }), s.id).caderno[s.id], s.id).toBeUndefined();
      expect(mirar(em(s.id, { modo: 'mergulho' }), s.id).caderno[s.id], s.id).toBeDefined();
    }
  });

  it('segredo de sopro ou de canto só abre com o E, nunca só de olhar', () => {
    for (const s of SEGREDOS_DADOS.filter(q => q.modo === 'ativo')) {
      expect(mirar(em(s.id, { hora: 22 }), s.id).caderno[s.id], s.id).toBeUndefined();
    }
  });

  it('o cadeado não aparece para o filhote, vale até 12 m e diz quando só falta anoitecer', () => {
    const id = 'toca-sob-o-ninho';
    expect(segredoBloqueadoPerto(em(id, { poderes: [], idade: 'filhote' }))).toBeNull();
    expect(segredoBloqueadoPerto(em(id, { poderes: [] }))).toMatchObject({ icone: '🔒', poder: 'brasa' });
    expect(segredoBloqueadoPerto(em(id, { poderes: [], dx: -(RAIO_ACAO_SEGREDO + 1) }))).toBeNull();
    for (const s of SEGREDOS_DADOS.filter(q => q.hora === 'noite' && q.id !== 'aurora-austral')) {
      expect(segredoBloqueadoPerto(em(s.id, { hora: 12 })), s.id)
        .toMatchObject({ icone: '🌙', texto: 'Aqui tem algo… Volte quando escurecer.' });
      expect(segredoBloqueadoPerto(em(s.id, { hora: 22 })), s.id).toBeNull();
    }
  });

  it('um sopro gelado só, no pé da cachoeira, faz a escada e abre a Gruta Azul para sempre', () => {
    const y = alturaDoTerreno(CACHOEIRA_PICOS.x, CACHOEIRA_PICOS.z);
    const e = { ...em('gruta-azul'), posicao: { x: CACHOEIRA_PICOS.x + 3, y, z: CACHOEIRA_PICOS.z, modo: 'chao', direcao: 0 } };
    const r = executarAcaoE(e);
    expect(r.acao).toMatchObject({ tipo: 'segredo', segredoId: 'gruta-azul' });
    expect(r.estado.cachoeiraCongelada).toBe(true);
    const longe = atualizarAmigos({ ...r.estado, posicao: { ...r.estado.posicao, x: 0 } }, 0.2).estado;
    expect(longe.cachoeiraCongelada).toBe(true);
  });

  it('o eco mora no fundo do cânion, com paredão dos dois lados', () => {
    const { x, z } = SEGREDO_POR_ID['eco-que-responde'];
    const chao = alturaDoTerreno(x, z);
    const altos = Array.from({ length: 12 }, (_, k) => {
      const a = (k / 12) * Math.PI * 2;
      return Math.max(...[10, 16, 22, 28].map(r => alturaDoTerreno(x + Math.cos(a) * r, z + Math.sin(a) * r))) - chao;
    });
    const paredes = altos.map((h, k) => Math.min(h, altos[(k + 6) % 12]));
    expect(Math.max(...paredes)).toBeGreaterThan(8);
  });

  it('nenhum objeto flutua: o chão desenhado bate com o chão da regra embaixo de cada um', () => {
    for (const s of SEGREDOS_DADOS) {
      if (s.y !== null) continue;
      expect(Math.abs(alturaDaMalha(alturaDoTerreno, s.x, s.z) - alturaDoTerreno(s.x, s.z)), s.id).toBeLessThan(1);
    }
  });

  it('pedra, cristal e tronco dos segredos seguram o dragão', () => {
    for (const id of ['toca-sob-o-ninho', 'gruta-de-obsidiana', 'pinturas-na-pedra', 'ossos-de-pedra', 'geodo',
      'cristal-de-gelo-gigante', 'boneco-de-neve-antigo', 'fumarola-que-assobia', 'cogumelo-cantor']) {
      const { x, z } = SEGREDO_POR_ID[id];
      expect(obstaculosPerto(x, z).some(o => Math.hypot(o.x - x, o.z - z) < 2.5), id).toBe(true);
    }
  });
});

describe('Revisão da Fase D — Santuário e Festival', () => {
  it('os 7 poleiros ficam a mais de 10 m um do outro', () => {
    for (const a of AMIGOS_IDS) {
      for (const b of AMIGOS_IDS) {
        if (a === b) continue;
        const [p, q] = [POLEIROS_SANTUARIO[a], POLEIROS_SANTUARIO[b]];
        expect(Math.hypot(p.x - q.x, p.z - q.z), `${a} e ${b}`).toBeGreaterThan(10);
      }
    }
  });

  it('o roteiro tem a abertura, a vez dos 7, o dragão crescendo e o final', () => {
    const vistos = [];
    for (let t = 0; t <= DURACAO_FESTIVAL; t += 0.5) {
      const { ato, amigo, u } = momentoDoFestival(t);
      expect(u).toBeGreaterThanOrEqual(0);
      expect(u).toBeLessThanOrEqual(1);
      const nome = amigo ?? ato;
      if (vistos.at(-1) !== nome) vistos.push(nome);
    }
    expect(vistos).toEqual(['abertura', ...AMIGOS_IDS, 'crescer', 'final']);
  });

  it('no Ninho, de noite e com os 7 amigos, o E começa a festa mesmo com um segredo por perto', () => {
    const toca = SEGREDO_POR_ID['toca-sob-o-ninho'];
    const d = Math.hypot(toca.x - NINHO.x, toca.z - NINHO.z);
    const x = NINHO.x + ((toca.x - NINHO.x) / d) * 7;
    const z = NINHO.z + ((toca.z - NINHO.z) / d) * 7;
    expect(Math.hypot(toca.x - x, toca.z - z)).toBeLessThan(RAIO_ACAO_SEGREDO);
    const e = {
      ...criarEstado({ etapa: 'jogando', idade: 'jovem', x, z, modo: 'chao' }),
      poderes: TODOS, amigos: AMIGOS, relogio: { dia: 5, hora: 21 },
    };
    expect(executarAcaoE(e).acao?.tipo).toBe('festival');
  });
});

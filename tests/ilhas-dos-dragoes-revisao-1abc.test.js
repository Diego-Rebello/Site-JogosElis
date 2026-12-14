// Revisão do Claude das Etapas 1A, 1B e 1C da expansão (2026-12-14): cada teste cobre um defeito achado jogando.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  PRIORIDADES, criarFila, pedirFala, passoDaFila,
} from '../Games/ilhas-dos-dragoes/falas-fila.js';
import { criarCompanhia, verificarComentarioCompanhia, COMENTARIOS_COMPANHIA } from '../Games/ilhas-dos-dragoes/companhia.js';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { acaoPerto, criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { retomarAoCarregar } from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { LUGARES as LUGARES_MUNDO } from '../Games/ilhas-dos-dragoes/mundo.js';

const raiz = new URL('../Games/ilhas-dos-dragoes/', import.meta.url);
const ler = nome => readFileSync(new URL(nome, raiz), 'utf8');

function comAmigos(estado, companhia) {
  return {
    ...estado,
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    companhia,
  };
}

describe('Revisão 1B — fila de falas', () => {
  it('a mesma fala de história não entra repetida (E na Coruja várias vezes)', () => {
    const fila = criarFila();
    expect(pedirFala(fila, { texto: 'Olá, exploradora!', prioridade: 'historia' })).toBe(true);
    expect(pedirFala(fila, { texto: 'Olá, exploradora!', prioridade: 'historia' })).toBe(false);
    expect(pedirFala(fila, { texto: 'Outra fala.', prioridade: 'historia' })).toBe(true);
    expect(pedirFala(fila, { texto: 'Outra fala.', prioridade: 'historia' })).toBe(false);
    expect(fila.fila).toHaveLength(1);
  });

  it('fala de história nunca é jogada fora, nem com a fila cheia só de história', () => {
    const fila = criarFila();
    for (let i = 0; i < 6; i += 1) {
      expect(pedirFala(fila, { texto: `História ${i}`, prioridade: 'historia' })).toBe(true);
    }
    const vistas = [];
    for (let t = 0; t < 200 && (fila.atual || fila.fila.length); t += 1) {
      const r = passoDaFila(fila, 1);
      if (r.entrou) vistas.push(r.entrou.texto);
    }
    expect(vistas).toEqual(['História 1', 'História 2', 'História 3', 'História 4', 'História 5']);
    // Aviso e companhia continuam respeitando o limite de 4
    const f2 = criarFila();
    for (let i = 0; i < 5; i += 1) pedirFala(f2, { texto: `H${i}`, prioridade: 'historia' });
    expect(pedirFala(f2, { texto: 'Aviso', prioridade: 'aviso', chave: 'a' })).toBe(false);
    expect(pedirFala(f2, { texto: 'Amigo', prioridade: 'companhia' })).toBe(false);
    expect(f2.fila.every(f => f.prioridade === PRIORIDADES.historia)).toBe(true);
  });
});

describe('Revisão 1B — o E com o amigo junto', () => {
  const ninho = LUGARES_MUNDO.find(l => l.id === 'ninho');

  it('longe do Santuário, o E continua sendo do poder (o amigo ao lado não rouba o E)', () => {
    const base = criarEstado({ etapa: 'jogando', idade: 'adulto', x: 200, z: -100, y: 30, modo: 'voo', poderes: ['brasa'] });
    const est = comAmigos(base, 'brasa');
    const ctx = { posCompanhia: { x: 204, y: 31, z: -96 } };
    expect(acaoPerto(est, ctx)).toBeNull();
  });

  it('no Ninho, o E é do “descansar”, mesmo com o amigo do lado', () => {
    const base = criarEstado({ etapa: 'jogando', idade: 'adulto', x: ninho.x + 2, z: ninho.z + 2, modo: 'chao' });
    const est = comAmigos(base, 'brasa');
    const ctx = { posCompanhia: { x: ninho.x + 5, y: base.posicao.y, z: ninho.z + 3 } };
    expect(acaoPerto(est, ctx)?.tipo).toBe('dormir');
  });

  it('no Santuário, sem outra ação, o E abre o balão do amigo que voa junto (para o “Até logo”)', () => {
    const base = criarEstado({ etapa: 'jogando', idade: 'adulto', x: -18, z: 250, modo: 'chao' });
    const est = comAmigos(base, 'brasa');
    const ctx = { posCompanhia: { x: -15, y: base.posicao.y, z: 250 } };
    const acao = acaoPerto(est, ctx);
    expect(acao?.tipo).toBe('santuario');
    expect(acao?.amigo).toBe('brasa');
  });
});

describe('Revisão 1B — comentário da decolagem', () => {
  it('decolar logo depois do “Voar comigo” ainda gera o comentário (não se perde nos 3 s iniciais)', () => {
    let comp = criarCompanhia('brasa', { x: -18, y: 30, z: 262, direcao: 0, modo: 'chao' });
    const noChao = criarEstado({ etapa: 'jogando', x: -18, y: 30, z: 262, modo: 'chao' });
    const noAr = { ...noChao, posicao: { ...noChao.posicao, y: 34, modo: 'voo' } };
    let r = verificarComentarioCompanhia(comp, noChao, 0.5);
    comp = r.companhia;
    const falas = [];
    for (let i = 0; i < 20; i += 1) {
      r = verificarComentarioCompanhia(comp, noAr, 0.25);
      comp = r.companhia;
      if (r.fala) falas.push(r.fala);
    }
    expect(falas).toEqual([COMENTARIOS_COMPANHIA.brasa.decolar]);
  });
});

describe('Revisão 1C — prólogo', () => {
  it('jogo fechado no meio da cena dos amigos volta já no capítulo 1 (a etapa `amigos` não trava)', () => {
    const est = {
      ...criarEstado({ etapa: 'jogando' }),
      ilhaNova: {
        aberta: true, dia: 21, fase: 1, capitulo: 0, etapa: 'amigos', dados: {}, bercario: null, filhotes: {}, terra: [], mudas: [], ciclo: [],
      },
    };
    const r = retomarAoCarregar(est);
    expect(r.ilhaNova.capitulo).toBe(1);
    expect(r.ilhaNova.etapa).toBe('chamar');
    const outro = { ...est, ilhaNova: { ...est.ilhaNova, etapa: 'pousar' } };
    expect(retomarAoCarregar(outro)).toBe(outro);
  });

  it('a pista do capítulo que chama o amigo no Santuário tem alvo com altura de verdade (fita do Passeio)', () => {
    for (const [cap, id] of [[1, 'brasa'], [2, 'nuvem'], [3, 'folha']]) {
      const est = {
        ...criarEstado({ etapa: 'jogando', nivel: 'passeio' }),
        ilhaNova: {
          aberta: true, dia: 21, fase: 1, capitulo: cap, etapa: 'chamar', dados: {}, bercario: null, filhotes: {}, terra: [], mudas: [], ciclo: [],
        },
      };
      const info = textoDaPista('ilha', est, 'passeio');
      expect(Number.isFinite(info.guia?.y), `cap ${cap} (${id})`).toBe(true);
    }
  });

  it('X14: com a ilha aberta, o contador do caderno vira o da ilha (o “de 96” some)', () => {
    const hud = ler('hud.js');
    const html = ler('index.html');
    expect(html).toContain('id="hud-descobertas-wrap"');
    expect(hud).toMatch(/elDescobertasWrap\.hidden = ilhaAberta/);
  });

  it('dormir que faz a história andar promete “até amanhã” e acorda de manhã', () => {
    const tela = ler('tela.js');
    expect(tela).toContain("'Dormir até amanhã'");
    expect(tela).toMatch(/historiaAnda[\s\S]{0,400}relogio: \{ dia: diaAcordar, hora: 6 \}/);
  });
});

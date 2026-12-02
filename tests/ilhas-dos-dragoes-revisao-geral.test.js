// Revisão geral da J16 (2026-12-02): defeitos achados lendo o jogo inteiro, que não podem voltar.
import { describe, expect, it } from 'vitest';
import {
  CRISTAIS_MUNDO, ESCONDERIJOS_FOLHA, acaoAmigo, atualizarAmigos, cristalNaDirecao, obterEstadoAmigo,
  pistaDaAtividade, posicaoDoAmigo, recomecarMusicaDosCristais,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import { criarSuavizador } from '../Games/ilhas-dos-dragoes/cena/suavizar.js';
import { acaoPerto, criarEstado, executarAcaoE } from '../Games/ilhas-dos-dragoes/jogo.js';
import {
  CHAVE_QUEBRADO, CHAVE_SALVO, apagarMundo, lerSalvo,
} from '../Games/ilhas-dos-dragoes/salvar.js';

function armazenamento(inicial) {
  const dados = new Map(inicial);
  return {
    getItem: k => dados.get(k) ?? null,
    setItem: (k, v) => dados.set(k, String(v)),
    removeItem: k => dados.delete(k),
  };
}

const rumoPara = (de, para) => (Math.atan2(para.x - de.x, -(para.z - de.z)) * 180) / Math.PI;

describe('Revisão geral — mundo que não abriu', () => {
  it('“Novo jogo” apaga o mundo de agora, mas não a cópia guardada para o adulto', () => {
    const arm = armazenamento([[CHAVE_SALVO, '{estragado']]);
    expect(lerSalvo(arm).quebrado).toBe(true);
    expect(apagarMundo(arm)).toBe(true);
    expect(arm.getItem(CHAVE_SALVO)).toBeNull();
    expect(arm.getItem(CHAVE_QUEBRADO)).toBe('{estragado');
    expect(apagarMundo(null)).toBe(false);
  });
});

describe('Revisão geral — música dos cristais', () => {
  const casa = posicaoDoAmigo(criarEstado(), 'cristal');
  const c0 = CRISTAIS_MUNDO[0];
  const naRoda = { x: c0.x + 2, y: c0.y, z: c0.z + 1 };
  const em = (e, pos, direcao = 0) => ({ ...e, posicao: { ...e.posicao, ...pos, direcao, modo: 'chao' } });
  const dados = e => obterEstadoAmigo(e, 'cristal').dados;

  function tocar(e) {
    const notas = [];
    for (let i = 0; i < 400 && dados(e).fase === 'tocando'; i += 1) {
      const r = atualizarAmigos(e, 0.05);
      e = r.estado;
      notas.push(...r.eventos.filter(ev => ev.tipo === 'cantoNota').map(ev => ev.nota));
    }
    return { e, notas };
  }

  /** No Desafio, já ouviu a música e cantou a 1.ª nota certa. */
  function noMeio() {
    let e = em(criarEstado({ etapa: 'jogando', idade: 'jovem', nivel: 'desafio' }), casa);
    e = tocar(executarAcaoE(e).estado).e;
    const nota = dados(e).sequencias[0][0];
    e = executarAcaoE(em(e, naRoda, rumoPara(naRoda, CRISTAIS_MUNDO[nota]))).estado;
    expect(dados(e)).toMatchObject({ fase: 'aguardando', entrada: [nota] });
    return e;
  }

  it('saiu da roda e voltou: a música espera por ela e toca inteira, do começo', () => {
    let e = noMeio();
    const seq = dados(e).sequencias[0];
    e = em(e, { x: c0.x + 60, z: c0.z });
    for (let i = 0; i < 100; i += 1) {
      const r = atualizarAmigos(e, 0.05);
      expect(r.eventos.some(ev => ev.tipo === 'cantoNota')).toBe(false);
      e = r.estado;
    }
    expect(dados(e)).toMatchObject({ fase: 'tocando', entrada: [] });
    const r = tocar(em(e, naRoda));
    expect(r.notas).toEqual(seq);
    expect(dados(r.e).fase).toBe('aguardando');
  });

  it('abrir o mundo salvo no meio recomeça a música, sem mudar de rodada nem mexer em quem já é amigo', () => {
    const e = noMeio();
    const r = tocar(recomecarMusicaDosCristais(e));
    expect(r.notas).toEqual(dados(e).sequencias[0]);
    expect(obterEstadoAmigo(r.e, 'cristal').passo).toBe(0);
    const amigo = { ...e, amigos: { cristal: { etapa: 'amigo', passo: 4, dados: {} } } };
    expect(recomecarMusicaDosCristais(amigo)).toBe(amigo);
  });

  it('virada para o dragão, o E toca a música de novo; virada para um cristal, o E canta', () => {
    const e = noMeio();
    const paraODragao = em(e, naRoda, rumoPara(naRoda, casa));
    expect(cristalNaDirecao(paraODragao.posicao, paraODragao.posicao.direcao)).toBe(-1);
    expect(acaoPerto(paraODragao)).toMatchObject({ tipo: 'amigo', amigo: 'cristal' });
    const r = executarAcaoE(paraODragao);
    expect(r.eventos).toMatchObject([{ tipo: 'amigoFala', amigo: 'cristal' }]);
    expect(tocar(r.estado).notas).toEqual(dados(e).sequencias[0]);

    for (const c of CRISTAIS_MUNDO) {
      expect(acaoPerto(em(e, naRoda, rumoPara(naRoda, c)))).toMatchObject({ tipo: 'atividade', cristalIdx: c.indice });
    }
  });

  it('enquanto a música toca, o E oferecido perto do dragão faz alguma coisa', () => {
    const e = executarAcaoE(em(criarEstado({ etapa: 'jogando', idade: 'jovem' }), casa)).estado;
    expect(dados(e).fase).toBe('tocando');
    const acao = acaoPerto(e);
    expect(acao).toMatchObject({ tipo: 'amigo', amigo: 'cristal' });
    expect(acaoAmigo(e, { acao }).eventos.length).toBeGreaterThan(0);
  });
});

describe('Revisão geral — textos e ritmo', () => {
  it('a dica do dragão-folha concorda com o marco (“da Árvore Oca”)', () => {
    const textos = [];
    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      ESCONDERIJOS_FOLHA.forEach((_, i) => {
        const e = criarEstado({ etapa: 'jogando', idade: 'jovem', nivel });
        const amigos = { folha: { etapa: 'atividade', passo: 1, dados: { esconderijoAtual: i } } };
        textos.push(pistaDaAtividade({ ...e, amigos }).texto);
      });
    }
    for (const t of textos) expect(t).toMatch(/ (do Círculo de Cogumelos|da Árvore Oca|do Mirante da Floresta)[!,]/);
    expect(textos.some(t => t.includes('da Árvore Oca'))).toBe(true);
  });

  it('a suavização dá o mesmo valor a 30, 60 e 120 quadros por segundo', () => {
    const depoisDeMeioSegundo = (fps) => {
      const suavizar = criarSuavizador(9);
      let v = suavizar(0, 0, 0);
      for (let i = 1; i <= fps / 2; i += 1) v = suavizar(i / fps, v, 1);
      return v;
    };
    const a60 = depoisDeMeioSegundo(60);
    expect(depoisDeMeioSegundo(30)).toBeCloseTo(a60, 6);
    expect(depoisDeMeioSegundo(120)).toBeCloseTo(a60, 6);
    // O mundo salvo com a cachoeira congelada já abre congelado
    expect(criarSuavizador(9)(12, 0, 1)).toBe(1);
  });
});

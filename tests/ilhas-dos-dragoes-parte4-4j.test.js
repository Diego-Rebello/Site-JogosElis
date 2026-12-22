// Parte 4, Etapa 4J: a noite das sete luzes, o voo em V e a constelação.
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest';
import { DONOS_DAS_CASAS } from '../Games/ilhas-dos-dragoes/casas-base.js';
import * as pedaco from '../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../Games/ilhas-dos-dragoes/casas-ponte.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import {
  CAMERA_SETE_LUZES, DIR_CONSTELACAO, FALAS_SETE_LUZES, ORDEM_CENA_LUZES, SUGESTOES_CONSTELACAO,
  TEMPO_CENA_SETE_LUZES, adicionarLinhaConstelacao, alternarLinhaConstelacao, criarVooSeteLuzes,
  linhaDeVisaoLivre, nomeFinalConstelacao, passoDoVooSeteLuzes, podeConfirmarConstelacao,
  posicaoLanterna, posicoesConstelacaoNoCeu, quadroDasSeteLuzes,
} from '../Games/ilhas-dos-dragoes/sete-luzes.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { direcaoDaLua } from '../Games/ilhas-dos-dragoes/tempo.js';
import { criarCasas, criarFixtureParte4 } from './apoio/ilhas-parte4.js';

const norm = v => { const m = Math.hypot(v.x, v.y, v.z); return { x: v.x / m, y: v.y / m, z: v.z / m }; };
const angulo = (a, b) => (Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z))) * 180) / Math.PI;

beforeEach(() => definirCasas(pedaco));
afterEach(() => definirCasas(null));

describe('4J — linha de visão e constelação no céu', () => {
  it('de (-45, 235, -60) as 7 lanternas aparecem sem nenhum obstáculo', () => {
    for (const id of DONOS_DAS_CASAS) {
      expect(linhaDeVisaoLivre(CAMERA_SETE_LUZES, posicaoLanterna(id)), id).toBe(true);
    }
    expect(ORDEM_CENA_LUZES).toHaveLength(7);
  });

  it('a constelação fica a pelo menos 15° do Cruzeiro, das Três Marias, de Vênus e do arco da Lua', () => {
    const cruz = norm({ x: -260, y: Math.sin(0.44) * 2200, z: Math.cos(0.44) * 2200 });
    const marias = norm({ x: Math.cos((14 * Math.PI) / 180), y: Math.sin((14 * Math.PI) / 180), z: 0 });
    const venus = norm({ x: -Math.cos((8 * Math.PI) / 180), y: Math.sin((8 * Math.PI) / 180), z: -140 / 2200 });
    expect(angulo(DIR_CONSTELACAO, cruz)).toBeGreaterThanOrEqual(15);
    expect(angulo(DIR_CONSTELACAO, marias)).toBeGreaterThanOrEqual(15);
    expect(angulo(DIR_CONSTELACAO, venus)).toBeGreaterThanOrEqual(15);
    for (let h = 0; h < 24; h += 0.25) {
      expect(angulo(DIR_CONSTELACAO, direcaoDaLua(h))).toBeGreaterThanOrEqual(15);
    }
    expect(posicoesConstelacaoNoCeu()).toHaveLength(7);
  });

  it('0 linhas não confirma, duplicada não conta, máximo 12 e nome vazio usa a 1.ª sugestão', () => {
    expect(podeConfirmarConstelacao([])).toBe(false);
    let linhas = [];
    linhas = adicionarLinhaConstelacao(linhas, 0, 1);
    linhas = adicionarLinhaConstelacao(linhas, 1, 0);
    linhas = adicionarLinhaConstelacao(linhas, 2, 2);
    expect(linhas).toEqual([[0, 1]]);
    expect(podeConfirmarConstelacao(linhas)).toBe(true);
    linhas = alternarLinhaConstelacao(linhas, 1, 0);
    expect(linhas).toEqual([]);
    const muitas = [];
    let res = muitas;
    for (let a = 0; a < 7; a += 1) {
      for (let b = a + 1; b < 7; b += 1) res = adicionarLinhaConstelacao(res, a, b);
    }
    expect(res).toHaveLength(12);
    expect(nomeFinalConstelacao('   ')).toBe(SUGESTOES_CONSTELACAO[0]);
  });
});

describe('4J — voo em V, cena final e gravação antes do cartão', () => {
  it('com ela parada ou longe, o V circula esperando; ao chegar em ceu-4, conclui', () => {
    let voo = criarVooSeteLuzes(DONOS_DAS_CASAS);
    const parada = { x: 0, y: 20, z: 250 };
    let circulou = false;
    for (let i = 0; i < 400; i += 1) {
      voo = passoDoVooSeteLuzes(voo, parada, 0.1);
      if (voo.fase === 'circulando') circulou = true;
    }
    expect(circulou).toBe(true);
    voo = passoDoVooSeteLuzes(voo, { x: -45, y: 165, z: -165 }, 0.1);
    expect(voo.fase).toBe('chegou');
  });

  it('cena final visita as 7 luzes e funciona em movimento reduzido', () => {
    const q0 = quadroDasSeteLuzes(0);
    const qFim = quadroDasSeteLuzes(TEMPO_CENA_SETE_LUZES - 0.1);
    expect(q0.cam).toEqual(CAMERA_SETE_LUZES);
    expect(qFim.acesas).toHaveLength(7);
    const qRed = quadroDasSeteLuzes(3.2, { movimentoReduzido: true });
    expect(qRed.mira).toEqual(posicaoLanterna(qRed.pisca));
  });

  it('grava etapa = fim antes de abrir o cartão e persiste após recarregar', () => {
    const base = criarFixtureParte4({
      relogio: { hora: 22 },
      casas: criarCasas('luzes', {
        luzes: [...DONOS_DAS_CASAS],
        casa: Object.fromEntries(DONOS_DAS_CASAS.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])),
      }),
    });
    const res = pedaco.concluirConstelacao(base, { nome: 'Asa Norte', linhas: [[0, 1], [1, 2]] });
    expect(res.estado.casas.etapa).toBe('fim');
    expect(res.estado.casas.constelacao).toEqual({ nome: 'Asa Norte', linhas: [[0, 1], [1, 2]] });
    const iSalvar = res.eventos.findIndex(e => e.tipo === 'salvar');
    const iCartao = res.eventos.findIndex(e => e.tipo === 'casasCartaoFinal');
    expect(iSalvar).toBeGreaterThanOrEqual(0);
    expect(iCartao).toBeGreaterThan(iSalvar);
    const volta = carregar(serializar(res.estado)).estado;
    expect(volta.casas.etapa).toBe('fim');
    expect(volta.casas.constelacao.nome).toBe('Asa Norte');
    const textos = JSON.stringify([FALAS_SETE_LUZES, ENTRADA_POR_ID['achar-o-sul'], ENTRADA_POR_ID['minha-constelacao'], ENTRADA_POR_ID['sete-luzes']]);
    expect(textos).not.toMatch(/%|por cento|volume|45°|errad[oa]/i);
  });
});

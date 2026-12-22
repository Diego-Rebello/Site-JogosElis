// Parte 4, Etapa 4J: a noite das sete luzes, o voo em V e a constelação.
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest';
import { DONOS_DAS_CASAS } from '../Games/ilhas-dos-dragoes/casas-base.js';
import * as pedaco from '../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../Games/ilhas-dos-dragoes/casas-ponte.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import {
  CAMERA_SETE_LUZES, DIR_CONSTELACAO, FALAS_SETE_LUZES, ORDEM_CENA_LUZES, ROTA_DO_V, SUGESTOES_CONSTELACAO,
  TEMPO_CENA_ESTRELAS, TEMPO_CENA_SETE_LUZES, TEMPO_POR_LUZ, adicionarLinhaConstelacao, alternarLinhaConstelacao, criarVooSeteLuzes,
  linhaDeVisaoLivre, nomeFinalConstelacao, passoDoVooSeteLuzes, podeConfirmarConstelacao,
  posicaoLanterna, posicoesConstelacaoNoCeu, quadroDasEstrelas, quadroDasSeteLuzes,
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
  const rodar = (voo, onde, segundos, passo = 0.05) => {
    const fases = [];
    for (let t = 0; t < segundos; t += passo) {
      voo = passoDoVooSeteLuzes(voo, typeof onde === 'function' ? onde(t, voo) : onde, passo);
      if (fases[fases.length - 1] !== voo.fase) fases.push(voo.fase);
    }
    return { voo, fases };
  };

  it('com ela parada, o V decola de onde cada um está e espera dando voltas, sem vaivém', () => {
    const casa = { x: 161, y: 11, z: -324 };
    const criado = criarVooSeteLuzes(DONOS_DAS_CASAS, { brasa: casa });
    expect(criado.jovens.brasa).toMatchObject(casa);
    const { voo, fases } = rodar(criado, { x: 0, y: 20, z: 250 }, 90);
    expect(fases.slice(0, 3)).toEqual(['reunindo', 'voando', 'esperando']);
    expect(fases.length).toBeLessThan(6);
    expect(Object.keys(voo.jovens)).toHaveLength(7);
  });

  it('seguindo o V, ela chega; ele nunca pula mais que 3 m num quadro nem atravessa uma ilha do céu', () => {
    const inicio = criarVooSeteLuzes(DONOS_DAS_CASAS);
    let antes = null;
    let maior = 0;
    const { voo } = rodar(inicio, (t, v) => {
      // No quadro em que ela chega, a cena corta para outra câmera.
      if (antes && v.fase !== 'chegou') maior = Math.max(maior, Math.hypot(v.x - antes.x, v.y - antes.y, v.z - antes.z));
      antes = v;
      return { x: v.x, y: v.y - 4, z: v.z + 12 };
    }, 60);
    expect(voo.fase).toBe('chegou');
    expect(maior).toBeLessThan(3);
    for (let i = 1; i < ROTA_DO_V.length; i += 1) expect(linhaDeVisaoLivre(ROTA_DO_V[i - 1], ROTA_DO_V[i]), `trecho ${i}`).toBe(true);
  });

  it('chegando ao alto por qualquer lado, a cena vem; de dia, o V some e cada um volta para casa', () => {
    const casa = Object.fromEntries(DONOS_DAS_CASAS.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }]));
    const noite = criarFixtureParte4({
      relogio: { hora: 21 }, casas: criarCasas('luzes', { luzes: [...DONOS_DAS_CASAS], casa }),
      posicao: { x: 0, y: 20, z: 250, modo: 'chao', direcao: 0 },
    });
    const voando = pedaco.atualizarCasas(noite, 0.05).estado;
    expect(Object.keys(voando.vooSeteLuzes.jovens)).toHaveLength(7);
    const dia = pedaco.atualizarCasas({ ...voando, relogio: { ...voando.relogio, hora: 8 } }, 0.05).estado;
    expect(dia.vooSeteLuzes).toBe(null);
    const noAlto = pedaco.atualizarCasas({ ...voando, posicao: { ...voando.posicao, x: -45, y: 165, z: -180 } }, 0.05);
    expect(noAlto.eventos).toContainEqual(expect.objectContaining({ tipo: 'cenaIlha', cena: 'sete-luzes' }));
    const pista = pedaco.textoDaPistaCasas(noite, 'aventura', { pos: noite.posicao, alvo: pedaco.alvoDasCasas(noite), rumoEntre: () => 'N' });
    expect(pista.texto).toMatch(/corrente de ar/);
  });

  it('a volta gira uma vez só, sempre para o mesmo lado, e para nas 7 casas o tempo de ler', () => {
    expect(quadroDasSeteLuzes(0)).toMatchObject({ cam: CAMERA_SETE_LUZES, pisca: null, acesas: [] });
    expect(quadroDasSeteLuzes(TEMPO_CENA_SETE_LUZES - 0.1).acesas).toHaveLength(7);
    const az = q => Math.atan2(q.mira.x - q.cam.x, -(q.mira.z - q.cam.z));
    let total = 0;
    let antes = az(quadroDasSeteLuzes(0));
    for (let t = 0.05; t < TEMPO_CENA_SETE_LUZES; t += 0.05) {
      const agora = az(quadroDasSeteLuzes(t));
      const d = ((agora - antes + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      expect(d).toBeGreaterThan(-1e-6);
      expect(d).toBeLessThan(0.15);
      total += d;
      antes = agora;
    }
    expect(total).toBeCloseTo(Math.PI * 2, 1);
    expect(TEMPO_POR_LUZ).toBeGreaterThanOrEqual(4);
    const vistos = new Set();
    for (let t = 0; t < TEMPO_CENA_SETE_LUZES; t += 0.5) {
      const q = quadroDasSeteLuzes(t, { movimentoReduzido: true });
      if (!q.pisca) continue;
      vistos.add(q.pisca);
      // A lanterna que pisca está no meio da tela.
      const olhar = norm({ x: q.mira.x - q.cam.x, y: q.mira.y - q.cam.y, z: q.mira.z - q.cam.z });
      const luz = posicaoLanterna(q.pisca);
      expect(angulo(olhar, norm({ x: luz.x - q.cam.x, y: luz.y - q.cam.y, z: luz.z - q.cam.z }))).toBeLessThan(1);
    }
    expect([...vistos]).toEqual([...ORDEM_CENA_LUZES]);
    expect(ORDEM_CENA_LUZES[6]).toBe('lua');
  });

  it('as luzes sobem até o lugar da constelação, e só então as linhas aparecem', () => {
    const fim = quadroDasEstrelas(TEMPO_CENA_ESTRELAS, 5);
    expect(quadroDasEstrelas(0, 5).pontos.every(p => p[1] < 0)).toBe(true);
    expect(quadroDasEstrelas(0, 5).linhas).toBe(0);
    expect(fim.linhas).toBe(5);
    fim.pontos.forEach((p, i) => p.forEach((v, k) => expect(v).toBeCloseTo(posicoesConstelacaoNoCeu()[i][k], 3)));
    expect(Object.keys(fim.jovens)).toHaveLength(7);
  });

  it('grava etapa = fim antes da cena das estrelas e persiste após recarregar', () => {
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
    const iCena = res.eventos.findIndex(e => e.tipo === 'cenaIlha' && e.cena === 'luzes-sobem');
    expect(iSalvar).toBeGreaterThanOrEqual(0);
    expect(iCena).toBeGreaterThan(iSalvar);
    // Os avisos do caderno vêm depois da cena.
    expect(res.eventos[iCena].depois.map(e => e.id)).toEqual(['achar-o-sul', 'minha-constelacao', 'sete-luzes']);
    const volta = carregar(serializar(res.estado)).estado;
    expect(volta.casas.etapa).toBe('fim');
    expect(volta.casas.constelacao.nome).toBe('Asa Norte');
    const textos = JSON.stringify([FALAS_SETE_LUZES, ENTRADA_POR_ID['achar-o-sul'], ENTRADA_POR_ID['minha-constelacao'], ENTRADA_POR_ID['sete-luzes']]);
    expect(textos).not.toMatch(/%|por cento|volume|45°|errad[oa]/i);
  });
});

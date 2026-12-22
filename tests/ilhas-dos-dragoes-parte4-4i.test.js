// Parte 4, Etapa 4I: a casa da lua (“O observatório”), o Cruzeiro do Sul e a bússola.
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest';
import {
  AZIMUTE_SUL_CRUZEIRO, DICAS_LUA, FALAS_LUA, FOTO_POR_NIVEL, PALITOS_DO_SUL, anguloDosArcos,
  avancarFotoEstrelas, confirmarSul, continuarAposComparar, dicaDaLua, escondeBussolaNoBrinquedoLua,
  guardarBrinquedoLua, lerBrinquedoLua, montarCristalNaLuneta, moverMiraSul, pontoDoPalito, porPalito,
  responderHorasFoto, responderParteDia, rotuloDoPalito,
} from '../Games/ilhas-dos-dragoes/casa-lua.js';
import * as pedaco from '../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../Games/ilhas-dos-dragoes/casas-ponte.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { CASAS, PECAS, pontoDaCasa } from '../Games/ilhas-dos-dragoes/casas-lugares.js';
import { criarCasas, criarFixtureCasa, criarFixtureParte4 } from './apoio/ilhas-parte4.js';

const SEIS = ['brasa', 'gelo', 'folha', 'agua', 'nuvem', 'cristal'];
const comSeis = (hora = 21) => criarFixtureParte4({
  relogio: { hora },
  casas: criarCasas('casas', {
    luzes: SEIS,
    casa: Object.fromEntries(SEIS.map(id => [id, { etapa: 'pronta', feitos: [], dados: {} }])),
  }),
});

beforeEach(() => definirCasas(pedaco));
afterEach(() => definirCasas(null));

describe('4I — Cruzeiro do Sul e arcos das estrelas', () => {
  it('prolongar 4,5 palitos cai a menos de 1° do sul exato (180°)', () => {
    const p = pontoDoPalito(PALITOS_DO_SUL);
    expect(p.z).toBeGreaterThan(0);
    expect(Math.abs(AZIMUTE_SUL_CRUZEIRO - 180)).toBeLessThan(1);
  });

  it('abertura dos arcos bate com as horas da foto (12 h = meia volta, 6 h = um quarto)', () => {
    expect(anguloDosArcos(FOTO_POR_NIVEL.passeio.duracao)).toBeCloseTo(Math.PI, 5);
    expect(anguloDosArcos(FOTO_POR_NIVEL.aventura.duracao)).toBeCloseTo(Math.PI, 5);
    expect(anguloDosArcos(FOTO_POR_NIVEL.desafio.duracao)).toBeCloseTo(Math.PI / 2, 5);
  });
});

describe('4I — abertura só após as 6 casas e regra noturna', () => {
  it('lua só abre com as outras 6 luzes acesas', () => {
    const cinco = comSeis(21);
    cinco.casas.luzes = SEIS.slice(0, 5);
    expect(pedaco.podeComecar(cinco, 'lua')).toBe(false);
    expect(pedaco.podeComecar(comSeis(21), 'lua')).toBe(true);
  });

  it('de dia, a pista fala em dormir e a conversa oferece “Dormir até a noite”', () => {
    const dia = comSeis(10);
    const pista = pedaco.textoDaPistaCasas(dia, 'desafio', { pos: dia.posicao, alvo: { x: -97, z: 217 }, rumoEntre: () => 'S' });
    expect(pista.texto).toMatch(/dormir/i);
    const conv = pedaco.conversaDaCasa(dia, 'lua');
    expect(conv.botoes[0]).toEqual({ id: 'dormir-noite', texto: 'Dormir até a noite' });
    const res = pedaco.responderConversaDaCasa(dia, 'lua', 'dormir-noite');
    expect(res.eventos).toContainEqual({ tipo: 'casaDormirNoite' });
  });

  it('de dia, o E ao lado da luneta não abre o brinquedo, e o pedido espera a noite', () => {
    const L = pontoDaCasa('lua', PECAS.lua.luneta.x, PECAS.lua.luneta.z);
    const naLuneta = (hora, mais = {}) => criarFixtureCasa('lua', 'brinquedo', {
      relogio: { hora }, luzes: SEIS, posicao: { x: L.x, y: CASAS.lua.piso, z: L.z, modo: 'chao', direcao: 180 }, ...mais,
    });
    expect(pedaco.acaoDasCasas(naLuneta(10)).tipo).toBe('casas-conversa');
    expect(pedaco.acaoDasCasas(naLuneta(21)).tipo).toBe('casas-brinquedo');
    const comConta = hora => pedaco.concluirBrinquedo(naLuneta(hora), 'lua').estado;
    expect(pedaco.pedidoEsperando(comConta(10))).toBe(null);
    expect(pedaco.pedidoEsperando(comConta(21)).rotulo).toBe('apagar o lampião');
  });

  it('a casa olha para o sul: a cúpula não tapa o céu do Cruzeiro', () => {
    const c = pontoDaCasa('lua', PECAS.lua.cupula.x, PECAS.lua.cupula.z);
    const l = pontoDaCasa('lua', PECAS.lua.luneta.x, PECAS.lua.luneta.z);
    expect(l.z - c.z).toBeGreaterThan(PECAS.lua.cupula.raio);
  });
});

describe('4I — fluxo do observatório e bússola nos 3 níveis', () => {
  it('bússola some em “sul” e sempre volta ao comparar ou recarregar', () => {
    let b = lerBrinquedoLua({}, 'desafio');
    expect(escondeBussolaNoBrinquedoLua(b)).toBe(false);
    b = montarCristalNaLuneta(b);
    expect(b.f).toBe('sul');
    expect(escondeBussolaNoBrinquedoLua(b)).toBe(true);
    for (let i = 0; i < 5; i += 1) b = porPalito(b);
    expect(b.p).toBe(4.5);
    // Fora da folga de 4° ainda não confirma
    expect(confirmarSul(b, 'desafio').f).toBe('sul');
    b = moverMiraSul(b, 12);
    b = confirmarSul(b, 'desafio');
    expect(b.f).toBe('comparar');
    expect(escondeBussolaNoBrinquedoLua(b)).toBe(false);

    b = continuarAposComparar(b);
    expect(b.f).toBe('foto');
    b = avancarFotoEstrelas(b, 12);
    expect(b.f).toBe('pergunta');
    expect(b.s).toBe('horas');
    expect(responderHorasFoto(b, '5', 'desafio').s).toBe('horas');
    b = responderHorasFoto(b, '6', 'desafio');
    expect(b.s).toBe('parte');
    b = responderParteDia(b, 'quarta', 'desafio');
    expect(b.f).toBe('pronto');
    expect(JSON.stringify(guardarBrinquedoLua(b)).length).toBeLessThanOrEqual(180);
  });

  it('regras do 4.º ano e dicas sem “errado”', () => {
    const b = { ...montarCristalNaLuneta(lerBrinquedoLua({}, 'aventura')), e: 1 };
    expect(dicaDaLua(b, 'aventura').length).toBeGreaterThan(0);
    // A 2.ª dica seguida nunca é igual à 1.ª, e a do palito não aparece quando o que falta é a marca.
    expect(dicaDaLua({ ...b, e: 2 }, 'aventura')).not.toBe(dicaDaLua(b, 'aventura'));
    expect(DICAS_LUA.marca).toContain(dicaDaLua({ ...b, p: PALITOS_DO_SUL }, 'desafio'));
    for (let p = 0, c = { ...b, p: 0 }; p < 6; p += 1, c = porPalito(c)) expect(rotuloDoPalito(c)).not.toMatch(/,/);
    expect(JSON.stringify([FALAS_LUA, DICAS_LUA])).not.toMatch(/\d,\d/);
    const textos = JSON.stringify([FALAS_LUA, DICAS_LUA, ENTRADA_POR_ID['casa-da-lua'], ENTRADA_POR_ID['lua-jovem'], ENTRADA_POR_ID['estrelas-que-giram']]);
    expect(textos).not.toMatch(/%|por cento|volume|45°|errad[oa]/i);
  });
});

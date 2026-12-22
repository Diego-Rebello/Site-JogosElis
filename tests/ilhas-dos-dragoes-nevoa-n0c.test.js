// “Além da névoa”, Etapa N0C: o jogo salvo, versão 3.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import {
  IDS_DO_ALEM, TAMANHO_MAXIMO_DOS_DADOS, criarEstadoAlem,
} from '../Games/ilhas-dos-dragoes/alem-base.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { definirExpansao, expansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import { criarEstado, criarEstadoDemo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  CHAVE_QUEBRADO, CHAVE_SALVO, TAMANHO_MAXIMO_SALVO, VERSAO_ATUAL, carregar, lerSalvo, serializar,
} from '../Games/ilhas-dos-dragoes/salvar.js';
import { alemCheio, criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';
import { criarFixtureParte3 } from './apoio/ilhas-parte3.js';

const lerFixture = nome => readFileSync(new URL(`./fixtures/${nome}`, import.meta.url), 'utf8');
const idaEVolta = estado => carregar(serializar(estado)).estado;
/** Grava o estado como objeto JSON e deixa um pedaço dele do jeito que um arquivo estranho teria. */
const comAlem = (estado, alem) => JSON.stringify({ ...JSON.parse(serializar(estado)), alem });

const MOMENTOS = {
  'o começo': () => criarEstado({ etapa: 'jogando' }),
  'o meio do jogo': () => criarEstadoDemo(),
  '100%, com a ilha ainda no mar': () => carregar(lerFixture('ilhas-salvo-completo-v1.json')).estado,
  '91 estrelas': () => carregar(lerFixture('ilhas-salvo-91-estrelas-v1.json')).estado,
  'a Parte 1 da Ilha Misteriosa': () => {
    const e = criarFixtureParte3({ etapa: 'esperar' });
    return { ...e, ilhaNova: { ...e.ilhaNova, capitulo: 2, etapa: 'ver', fase: 2, filhotes: {}, parte2: undefined, parte3: undefined } };
  },
  'a escola de voo': () => criarFixtureParte3({ etapa: 'escola', licao: 2, companhia: 'brasa' }),
  'a espera da festa': () => criarFixtureParte3({ etapa: 'esperar-noite' }),
  'depois da festa': () => criarFixtureAlem({ alem: null }),
};

describe('Ilhas dos Dragões — névoa, Etapa N0C (jogo salvo, versão 3)', () => {
  afterEach(() => definirIlhasExtras([]));

  it.each(Object.entries(MOMENTOS))('%s migra da versão 2 sem perder nada', (_, montar) => {
    const v3 = JSON.parse(serializar(montar()));
    const { alem, casas, ...semAlem } = v3;
    const res = carregar(JSON.stringify({ ...semAlem, versao: 2 }));
    expect(res.ok).toBe(true);
    expect(res.migrado).toBe(true);
    const migrado = JSON.parse(serializar(res.estado));
    expect(migrado).toEqual({ ...semAlem, versao: VERSAO_ATUAL, alem, casas });
    expect(migrado.alem.aberta).toBe(false);
    expect(serializar(carregar(JSON.stringify(migrado)).estado)).toBe(JSON.stringify(migrado));
  });

  it('diaAbre: quem já passou da festa ganha o dia seguinte; antes dela, nada', () => {
    expect(idaEVolta(criarFixtureAlem({ alem: null })).alem).toEqual({ ...criarEstadoAlem(), diaAbre: 51 });
    expect(idaEVolta(criarFixtureParte3({ etapa: 'esperar-noite' })).alem).toEqual(criarEstadoAlem());
    const gravado = criarFixtureAlem({ alem: { ...criarEstadoAlem(), diaAbre: 60 } });
    expect(idaEVolta(gravado).alem.diaAbre).toBe(60);
  });

  it('um jogo antigo recebe um salvo desta versão, avisa e guarda o texto intacto', () => {
    const texto = serializar(criarFixtureAlem());
    const antigo = carregar(texto, { versaoAtual: 2 });
    expect(antigo).toMatchObject({ ok: false, motivo: 'versao_futura', bruto: texto });
    const futuro = JSON.stringify({ ...JSON.parse(texto), versao: VERSAO_ATUAL + 1 });
    const caixa = new Map([[CHAVE_SALVO, futuro]]);
    const lido = lerSalvo({ getItem: k => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, v) });
    expect(lido).toMatchObject({ existe: false, quebrado: true });
    expect(caixa.get(CHAVE_QUEBRADO)).toBe(futuro);
    expect(caixa.get(CHAVE_SALVO)).toBe(futuro);
  });

  it('posição: com a névoa aberta ela fica do outro lado; fechada, ou fora da folha, acorda no Ninho', () => {
    const la = { x: 1094, y: 12, z: 20, direcao: 90, modo: 'voo' };
    const ninho = criarEstado({ etapa: 'jogando' }).posicao;
    const abrir = (posicao, alem) => idaEVolta(criarFixtureAlem({ posicao, alem })).posicao;
    expect(abrir(la, criarAlem('mesa'))).toMatchObject(la);
    expect(abrir(la, null)).toMatchObject({ x: ninho.x, z: ninho.z });
    expect(abrir({ ...la, x: 1600, z: 800 }, criarAlem('mesa'))).toMatchObject({ x: ninho.x, z: ninho.z });
    expect(abrir({ ...la, x: 799, z: 0 }, criarAlem('mesa'))).toMatchObject({ x: ninho.x, z: ninho.z });
    expect(abrir({ ...la, x: 700, z: 100 }, null)).toMatchObject({ x: 700, z: 100 });
  });

  it('“Abrir uma cópia” da folha 2, sem nenhum pedaço carregado, guarda a posição e o `alem`', () => {
    const texto = serializar(criarFixtureAlem({ posicao: { x: 1094, y: 3, z: 12, modo: 'chao' }, alem: alemCheio() }));
    const guardada = expansao();
    definirExpansao(null);
    try {
      definirIlhasExtras([]);
      const res = carregar(texto, { aplicarIlhas: false });
      expect(res.estado.posicao).toMatchObject({ x: 1094, y: 3, z: 12, modo: 'chao' });
      expect(serializar(res.estado)).toBe(texto);
    } finally {
      definirExpansao(guardada);
    }
  });

  it('alfinete: vai até a folha 2 só com a névoa aberta; e o caderno guarda quadrados de A1 a P8', () => {
    const abrir = alem => idaEVolta({ ...criarFixtureAlem({ alem }), alfinete: { x: 2000, z: -300 } }).alfinete;
    expect(abrir(criarAlem('mesa'))).toEqual({ x: 2000, z: -300 });
    expect(abrir(null).x).toBeLessThan(800);
    const texto = JSON.parse(serializar(criarFixtureAlem()));
    texto.caderno.faisca = { dia: 2, quadrado: 'J5' };
    texto.caderno['o-ninho'] = { dia: 2, quadrado: 'Q5' };
    const { caderno } = carregar(JSON.stringify(texto)).estado;
    expect(caderno.faisca.quadrado).toBe('J5');
    expect(caderno['o-ninho'].quadrado).toBe('D6');
  });

  it('W1: as 3 ilhas no meio, os rumos, os presentes, o nome e as 32 entradas vão e voltam iguais', () => {
    expect(IDS_DO_ALEM).toHaveLength(32);
    expect(new Set(IDS_DO_ALEM).size).toBe(32);
    const alem = alemCheio();
    const base = criarFixtureAlem({ alem });
    const cheio = { ...base, caderno: { ...base.caderno, ...Object.fromEntries(IDS_DO_ALEM.map(id => [id, { dia: 60, quadrado: 'K5' }])) } };
    const lido = idaEVolta(cheio);
    expect(lido.alem).toEqual(alem);
    for (const id of IDS_DO_ALEM) expect(lido.caderno[id]).toEqual({ dia: 60, quadrado: 'K5' });
    expect(JSON.stringify(lido.alem).length).toBeLessThan(4096);
    expect(serializar(lido).length).toBeLessThan(TAMANHO_MAXIMO_SALVO / 2);
  });

  it('os ids do “Além da névoa” não são de nenhuma entrada de outra aba', () => {
    for (const id of IDS_DO_ALEM) expect(ENTRADA_POR_ID[id]?.aba ?? 'alem').toBe('alem');
  });

  it('o que esta versão não conhece fica: lugar da Mesa, etapa, ilha e etapa de ilha', () => {
    const alem = criarAlem('etapa-do-futuro', {
      mesa: ['passagem', 'lugar-novo'],
      daVez: 'ilha-nova',
      ilhas: { 'ilha-nova': { etapa: 'outra-coisa', feitos: ['x'], dados: { n: 1 } } },
    });
    expect(idaEVolta(criarFixtureAlem({ alem })).alem).toEqual(alem);
  });

  it('um arquivo estranho não quebra nem cresce', () => {
    const base = criarFixtureAlem();
    const muito = Array.from({ length: 500 }, (_, i) => `lugar-${i}`);
    const { alem } = carregar(comAlem(base, {
      aberta: true, diaAbre: 'x', dia: -4, etapa: 'e'.repeat(80), mesa: muito, farois: [1, null, 'pegadas', 'pegadas'],
      companhiaDeCasa: 'constructor',
      dados: { grande: Array.from({ length: 60 }, () => 'a'.repeat(60)) },
      ilhas: { pegadas: { etapa: 7 }, jardim: { etapa: 'danca', feitos: muito, dados: [] }, constructor: { etapa: 'x' } },
      daVez: {}, rumos: { pegadas: 90, jardim: 100, azul: 360 }, presentes: { ramo: 'guardado', flor: true }, nome: '   ',
      outra: 1,
    })).estado;
    expect(alem.mesa).toHaveLength(16);
    expect(alem).toEqual({
      ...criarEstadoAlem(),
      aberta: true, diaAbre: 51, dia: 1, etapa: 'chamado', mesa: muito.slice(0, 16), farois: ['pegadas'],
      ilhas: { jardim: { etapa: 'danca', feitos: muito.slice(0, 32), dados: {} } },
      rumos: { pegadas: 90 }, presentes: { ramo: 'guardado' },
    });
    for (const lixo of [null, 5, 'x', [], { aberta: 'sim' }]) {
      expect(carregar(comAlem(base, lixo)).estado.alem).toEqual({ ...criarEstadoAlem(), diaAbre: 51 });
    }
    expect(TAMANHO_MAXIMO_DOS_DADOS * 5).toBeLessThan(TAMANHO_MAXIMO_SALVO / 4);
  });

  it('com a névoa fechada só o diaAbre sobra, e a companhia de casa tem de ser amiga', () => {
    const fechado = { ...alemCheio(), aberta: false, diaAbre: 70 };
    expect(idaEVolta(criarFixtureAlem({ alem: fechado })).alem).toEqual({ ...criarEstadoAlem(), diaAbre: 70 });
    const e = criarFixtureAlem({ alem: criarAlem('mesa', { companhiaDeCasa: 'brasa' }) });
    expect(idaEVolta(e).alem.companhiaDeCasa).toBe('brasa');
    const semAmizade = { ...e, amigos: { ...e.amigos, brasa: { etapa: 'atividade', passo: 1, dados: {} } } };
    expect(idaEVolta(semAmizade).alem.companhiaDeCasa).toBeNull();
  });

  it('nome do Dragão-Névoa: a mesma regra dos outros nomes, e vazio vira nada', () => {
    const com = nome => idaEVolta(criarFixtureAlem({ alem: criarAlem('fim', { nome }) })).alem.nome;
    expect(com('  Nimbo ')).toBe('Nimbo');
    expect(com('Um nome comprido demais')).toBe('Um nome comp');
    expect(com('')).toBeNull();
  });
});

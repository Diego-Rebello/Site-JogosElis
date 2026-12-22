// Parte 4, Etapa 4A: o jogo salvo versão 4, a abertura na manhã seguinte e o pedaço `casas`.
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import {
  IDS_DAS_CASAS, abrirCasasSeNaHora, criarEstadoCasas, diaAbreAposOMapa,
} from '../Games/ilhas-dos-dragoes/casas-base.js';
import * as pedacoCasas from '../Games/ilhas-dos-dragoes/casas.js';
import { carregarCasas, casas, definirCasas } from '../Games/ilhas-dos-dragoes/casas-ponte.js';
import { ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import * as pedacoExpansao from '../Games/ilhas-dos-dragoes/expansao.js';
import {
  criarEstado, criarEstadoDemo, dormirNoNinho, passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  CHAVE_QUEBRADO, CHAVE_SALVO, VERSAO_ATUAL, carregar, lerSalvo, serializar,
} from '../Games/ilhas-dos-dragoes/salvar.js';
import { ENTRADAS_DAS_CASAS } from '../docs/planos/j16-parte4-r9/entradas.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';
import { criarFixtureParte3 } from './apoio/ilhas-parte3.js';
import {
  DIA_DO_MAPA, casasCheias, criarCasas, criarFixtureParte4,
} from './apoio/ilhas-parte4.js';

const ler = arq => readFileSync(new URL(`../${arq}`, import.meta.url), 'utf8');
const JOGO = 'Games/ilhas-dos-dragoes/';
const idaEVolta = estado => carregar(serializar(estado)).estado;
const comCasas = (estado, valor) => JSON.stringify({ ...JSON.parse(serializar(estado)), casas: valor });

const MOMENTOS = {
  'o começo': () => criarEstado({ etapa: 'jogando' }),
  'o meio do jogo': () => criarEstadoDemo(),
  '100%, antes da Ilha Misteriosa': () => carregar(ler('tests/fixtures/ilhas-salvo-completo-v1.json')).estado,
  'a escola de voo': () => criarFixtureParte3({ etapa: 'escola', licao: 2 }),
  'depois da festa': () => criarFixtureAlem({ alem: null }),
  'o meio do Além da névoa': () => criarFixtureAlem({ alem: criarAlem('mesa') }),
  'depois do mapa inteiro': () => criarFixtureParte4({ casas: null }),
};

afterEach(() => {
  definirIlhasExtras([]);
  definirCasas(null);
});

describe('4A — o jogo salvo, versão 4', () => {
  it.each(Object.entries(MOMENTOS))('%s migra da versão 3 sem perder nada', (_, montar) => {
    const v4 = JSON.parse(serializar(montar()));
    const { casas: guardado, ...v3 } = v4;
    expect(v4.versao).toBe(4);
    const res = carregar(JSON.stringify({ ...v3, versao: 3 }));
    expect(res).toMatchObject({ ok: true, migrado: true });
    const migrado = JSON.parse(serializar(res.estado));
    expect(migrado).toEqual({ ...v3, versao: VERSAO_ATUAL, casas: guardado });
    expect(migrado.casas.aberta).toBe(false);
    expect(serializar(carregar(JSON.stringify(migrado)).estado)).toBe(JSON.stringify(migrado));
  });

  it('a versão 3 abre um salvo 4, avisa e não apaga nada', () => {
    const texto = serializar(criarFixtureParte4());
    expect(carregar(texto, { versaoAtual: 3 })).toMatchObject({ ok: false, motivo: 'versao_futura', bruto: texto });
    const futuro = JSON.stringify({ ...JSON.parse(texto), versao: VERSAO_ATUAL + 1 });
    const caixa = new Map([[CHAVE_SALVO, futuro]]);
    expect(lerSalvo({ getItem: k => caixa.get(k) ?? null, setItem: (k, v) => caixa.set(k, v) })).toMatchObject({ quebrado: true });
    expect([caixa.get(CHAVE_QUEBRADO), caixa.get(CHAVE_SALVO)]).toEqual([futuro, futuro]);
  });

  it('tudo cheio vai e volta igual e cabe em 3 kB', () => {
    const cheio = casasCheias();
    const lido = idaEVolta(criarFixtureParte4({ casas: cheio })).casas;
    expect(lido).toEqual(cheio);
    expect(JSON.stringify(lido).length).toBeLessThan(3072);
  });

  it('as 24 entradas ficam guardadas antes de ter texto, e são as da referência', () => {
    expect(IDS_DAS_CASAS).toEqual(ENTRADAS_DAS_CASAS);
    expect(new Set(IDS_DAS_CASAS).size).toBe(24);
    for (const id of IDS_DAS_CASAS) expect(ENTRADA_POR_ID[id]?.aba ?? 'casas').toBe('casas');
    const base = criarFixtureParte4();
    const caderno = Object.fromEntries(IDS_DAS_CASAS.map(id => [id, { dia: 80, quadrado: 'E3' }]));
    expect(idaEVolta({ ...base, caderno: { ...base.caderno, ...caderno } }).caderno).toMatchObject(caderno);
  });

  it('valores ruins em cada campo', () => {
    const base = criarFixtureParte4();
    const abrir = valor => carregar(comCasas(base, valor)).estado.casas;
    const ruim = JSON.parse(`{
      "aberta": true, "diaAbre": "x", "dia": -3, "etapa": "${'e'.repeat(60)}", "daVez": "constructor",
      "casa": { "__proto__": { "etapa": "luz" }, "brasa": { "etapa": "brinquedo", "feitos": ["a", "a", 3, "${'f'.repeat(20)}"], "dados": { "x": "${'z'.repeat(60)}", "y": "${'z'.repeat(60)}", "w": "${'z'.repeat(60)}" } },
        "gelo": 7, "outro": { "etapa": "luz" }, "lua": { "etapa": 9 } },
      "luzes": ["brasa", "brasa", "gelo", "outro", 3, "brasa"], "blocos": "AAAA", "constelacao": { "nome": "  ", "linhas": [[0, 1], [1, 0], [2, 2], [0, 9], [3], "x"] }
    }`);
    expect(abrir(ruim)).toEqual({
      aberta: true, diaAbre: DIA_DO_MAPA + 1, dia: 1, etapa: 'chamado', daVez: null,
      casa: { brasa: { etapa: 'brinquedo', feitos: ['a'], dados: {} } },
      luzes: ['brasa', 'gelo'], blocos: null, constelacao: { nome: 'Sete Luzes', linhas: [[0, 1]] },
    });
    expect({}.etapa).toBeUndefined();
    const pares = Array.from({ length: 40 }, (_, i) => [i % 7, (i + 1 + Math.floor(i / 7)) % 7]);
    expect(abrir({ aberta: true, constelacao: { nome: 'Ariranha', linhas: pares } }).constelacao.linhas).toHaveLength(12);
    expect(abrir({ aberta: true, constelacao: { nome: 'Vazia', linhas: [] } }).constelacao).toBeNull();
    for (const cortado of ['A'.repeat(88), `${'A'.repeat(85)}==`, `${'A'.repeat(84)}!!==`, 5]) {
      expect(abrir({ aberta: true, blocos: cortado }).blocos).toBeNull();
    }
    for (const lixo of [null, 5, 'x', [], { aberta: 'sim' }]) {
      expect(abrir(lixo)).toEqual({ ...criarEstadoCasas(), diaAbre: DIA_DO_MAPA + 1 });
    }
  });

  it('nem o pior arquivo passa de 3 kB', () => {
    const muito = Array.from({ length: 50 }, (_, i) => `feito-numero-${i}`);
    const enchido = casasCheias();
    for (const id of Object.keys(enchido.casa)) enchido.casa[id] = { etapa: 'e'.repeat(32), feitos: muito, dados: { a: 'z'.repeat(64), b: 'z'.repeat(64), c: 'z'.repeat(20) } };
    const lido = carregar(comCasas(criarFixtureParte4(), enchido)).estado.casas;
    expect(lido.casa.lua.dados.a).toHaveLength(64);
    expect(JSON.stringify(lido).length).toBeLessThan(3072);
  });

  it('a etapa que esta versão não conhece fica como veio', () => {
    const futuro = criarCasas('etapa-do-futuro', { casa: { nuvem: { etapa: 'passo-novo', feitos: [], dados: { n: 1 } } } });
    expect(idaEVolta(criarFixtureParte4({ casas: futuro })).casas).toEqual(futuro);
  });
});

describe('4A — a manhã seguinte ao cartão', () => {
  const abre = estado => abrirCasasSeNaHora(estado).abriu;
  const mundo = (dia, hora, resto = {}) => criarFixtureParte4({ casas: null, relogio: { dia, hora }, ...resto });

  it('sem o fim do Além da névoa, nada abre, por mais que o tempo passe', () => {
    for (const etapa of ['mesa', 'tres-rumos', 'morro', 'festa']) {
      expect(abre(mundo(500, 12, { alem: etapa }))).toBe(false);
      expect(idaEVolta(mundo(500, 12, { alem: etapa })).casas.diaAbre).toBeNull();
    }
    expect(abre({ ...criarFixtureAlem({ alem: null }), relogio: { dia: 500, hora: 12 } })).toBe(false);
  });

  it('quem já tinha acabado antes desta versão abre no dia seguinte ao do caderno, às 6 h', () => {
    expect(abre(mundo(DIA_DO_MAPA, 23.9))).toBe(false);
    expect(abre(mundo(DIA_DO_MAPA + 1, 5.99))).toBe(false);
    const { abriu, estado } = abrirCasasSeNaHora(mundo(DIA_DO_MAPA + 1, 6));
    expect(abriu).toBe(true);
    expect(estado.casas).toEqual(criarCasas('chamado'));
    expect(abre(estado)).toBe(false);
  });

  it('o cartão marca o dia pela hora: às 22 h é amanhã, às 3 h é daqui a pouco', () => {
    expect(diaAbreAposOMapa({ dia: 80, hora: 22 })).toBe(81);
    expect(diaAbreAposOMapa({ dia: 80, hora: 3 })).toBe(80);
    const antes = mundo(80, 3, { alem: 'festa' });
    const { estado } = pedacoAlem.concluirCenaNevoaFinal(antes);
    expect(estado.alem.etapa).toBe('fim');
    expect(idaEVolta(estado).casas).toEqual({ ...criarEstadoCasas(), diaAbre: 80 });
  });

  it('jogando, abre uma vez só, avisa e manda salvar', () => {
    let estado = mundo(DIA_DO_MAPA + 1, 5.99);
    const avisos = [];
    for (let i = 0; i < 40; i += 1) {
      const r = passo(estado, {}, 0.5);
      estado = r.estado;
      const i0 = r.eventos.findIndex(e => e.tipo === 'casasAbriu');
      if (i0 >= 0) avisos.push(r.eventos[i0 + 1]?.tipo);
    }
    expect(avisos).toEqual(['salvar']);
    expect(estado.casas.etapa).toBe('chamado');
  });

  it('dormindo, abre ao acordar de manhã, uma vez só', () => {
    const r = dormirNoNinho(mundo(DIA_DO_MAPA, 21));
    expect(r).toMatchObject({ abriuCasas: true, abriuAlem: false });
    expect(r.estado.casas).toMatchObject({ aberta: true, dia: DIA_DO_MAPA + 1, etapa: 'chamado' });
    expect(dormirNoNinho(r.estado).abriuCasas).toBe(false);
  });
});

describe('4A — o pedaço casas.js', () => {
  it('não repete nenhum nome dos outros dois pedaços, e a casa que falta não some calada', async () => {
    const outros = new Set([...Object.keys(pedacoExpansao), ...Object.keys(pedacoAlem)]);
    expect(Object.keys(pedacoCasas).filter(n => outros.has(n))).toEqual([]);
    const arquivos = [...ler(`${JOGO}casas.js`).matchAll(/from '\.\/(.+)'/g)].map(m => m[1]);
    const modulos = await Promise.all(arquivos.map(a => import(`../Games/ilhas-dos-dragoes/${a}`)));
    expect(modulos.flatMap(m => Object.keys(m)).sort()).toEqual(Object.keys(pedacoCasas).sort());
  });

  it('o principal só chega nele pela ponte', () => {
    for (const arq of ['tela.js', 'jogo.js', 'salvar.js', 'hud.js', 'pistas.js', 'caderno-tela.js', 'obstaculos.js', 'parte3.js', 'cena/ilha-parte3.js', 'cena/relva.js']) {
      expect(ler(JOGO + arq), arq).not.toMatch(/from '[^']*\/(casas|casas-lugares|casas-telas|casa-[a-z]+|desenhos|pecas-casas-a)\.js'/);
    }
  });

  it('quem ainda não abriu nunca pede o pedaço; a ponte carrega uma vez e guarda', async () => {
    const tela = ler(`${JOGO}tela.js`);
    expect(tela).toMatch(/precisaCasasInicial = Boolean\(salvoInicial\.existe && salvoInicial\.estado\?\.casas\?\.aberta\)/);
    // cada pedido em segundo plano fica atrás da mesma pergunta, ou do aviso de que abriu
    const pedidos = tela.split('\n').filter(l => /garantirCasasEmSegundoPlano\(\);/.test(l));
    expect(pedidos.length).toBeGreaterThan(0);
    for (const l of pedidos) if (l.includes('if (')) expect(l).toContain('casas?.aberta');
    definirCasas(null);
    expect(casas()).toBeNull();
    const a = await carregarCasas();
    expect(a.CASAS_PRONTAS).toEqual(['brasa', 'gelo', 'folha', 'agua', 'nuvem', 'cristal', 'lua']);
    expect(await carregarCasas()).toBe(a);
  });

  it('os lugares da Fase A (brasa, gelo e laje) continuam os da referência', async () => {
    const ref = await import('../docs/planos/j16-parte4-r9/casas-lugares.js');
    const jogo = await import('../Games/ilhas-dos-dragoes/casas-lugares.js');
    expect(jogo.CASAS.brasa).toEqual(ref.CASAS.brasa);
    expect(jogo.CASAS.gelo).toEqual(ref.CASAS.gelo);
    expect(jogo.LAJE).toEqual(ref.LAJE);
    expect(jogo.PECAS.brasa).toEqual(ref.PECAS.brasa);
    expect(jogo.PECAS.gelo).toEqual(ref.PECAS.gelo);
  });
});

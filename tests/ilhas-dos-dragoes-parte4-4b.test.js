// Parte 4, Etapa 4B: o chamado, os 5 passos, o pedido, crescer e o jovem morando na casa dele.
import { readFileSync } from 'node:fs';
import {
  afterEach, beforeEach, describe, expect, it,
} from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { DONOS_DAS_CASAS } from '../Games/ilhas-dos-dragoes/casas-base.js';
import * as pedaco from '../Games/ilhas-dos-dragoes/casas.js';
import { definirCasas } from '../Games/ilhas-dos-dragoes/casas-ponte.js';
import { ENTRADAS } from '../Games/ilhas-dos-dragoes/dados.js';
import * as pedacoExpansao from '../Games/ilhas-dos-dragoes/expansao.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import {
  estaDormindo, estaVisitando, filhotePertoParaFalar, iniciarPasseioParte3, listaDePedidos, lugarDoFilhote, pedidoDoFilhote,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { executarAcaoE, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { definirCasasObstaculos } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { DEGRAU_DO_PISO, definirPisosExtras, pisoExtraEm } from '../Games/ilhas-dos-dragoes/pisos.js';
import { ORDEM_PISTAS, pistaAtual, textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { alturaDoSuporte } from '../Games/ilhas-dos-dragoes/voo.js';
import { criarFixtureCasa, criarFixtureParte4, criarCasas } from './apoio/ilhas-parte4.js';

const {
  CASAS, CASAS_PRONTAS, HISTORIA_DAS_CASAS: H, LAJE, PECAS, pontoDaCasa,
} = pedaco;
const NIVEIS = ['passeio', 'aventura', 'desafio'];
const ler = arq => readFileSync(new URL(`../${arq}`, import.meta.url), 'utf8');
const sorteio = (semente) => { let s = semente; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; };
const naCasa = (id, lx = 0, lz = 6) => { const p = pontoDaCasa(id, lx, lz); return { ...p, y: pedaco.pisoEm(p.x, p.z), modo: 'chao' }; };
const recarregado = e => carregar(serializar(e)).estado;
const comLuzes = (luzes, resto = {}) => criarFixtureParte4({
  casas: criarCasas('casas', { luzes, casa: Object.fromEntries(luzes.map(l => [l, { etapa: 'pronta', feitos: [], dados: {} }])) }), ...resto,
});
/** Roda o jogo de verdade, com as teclas de `entrada`, e junta os eventos. */
function rodar(estado, segundos, entrada = {}, ate = () => false) {
  let e = estado;
  const eventos = [];
  for (let t = 0; t < segundos; t += 0.05) {
    const r = passo(e, entrada, 0.05, {});
    e = r.estado;
    eventos.push(...r.eventos);
    if (ate(e, eventos)) break;
  }
  return { estado: e, eventos };
}

beforeEach(() => {
  definirCasas(pedaco);
  definirAlem(pedacoAlem);
  definirExpansao(pedacoExpansao);
});
afterEach(() => {
  definirCasas(null);
  definirAlem(null);
  definirExpansao(null);
  definirPisosExtras([]);
  definirCasasObstaculos([]);
  definirIlhasExtras([]);
});

describe('4B — o chamado e a pista', () => {
  it('a pista casas vem depois de alem e antes de ilha, e leva à Casa da Coruja', () => {
    expect(ORDEM_PISTAS.indexOf('casas')).toBe(ORDEM_PISTAS.indexOf('alem') + 1);
    expect(ORDEM_PISTAS.indexOf('casas')).toBe(ORDEM_PISTAS.indexOf('ilha') - 1);
    for (const nivel of NIVEIS) {
      const e = criarFixtureParte4({ nivel });
      expect(pistaAtual(e)).toBe('casas');
      const p = textoDaPista('casas', e, nivel);
      expect(p.texto).toMatch(/minha/);
      expect(Boolean(p.guia)).toBe(nivel === 'passeio');
    }
  });

  it('sem o pedaço, ou com a Parte 4 fechada, a pista não existe e o mundo é o de antes', () => {
    expect(pistaAtual(criarFixtureParte4({ casas: null }))).not.toBe('casas');
    definirCasas(null);
    const e = criarFixtureParte4();
    expect(() => pistaAtual(e)).not.toThrow();
    expect(() => textoDaPista('casas', e, 'desafio')).not.toThrow();
  });

  it('depois dos desenhos, as bases aparecem e a pista fala do brasa', () => {
    const e = criarFixtureParte4();
    expect(pedaco.pisosDasCasas(e)).toEqual([]);
    expect(pedaco.obstaculosDasCasas(e)).toEqual([]);
    const r = pedaco.concluirDesenhos(e);
    expect(r.eventos.map(x => x.tipo)).toEqual(['casasNoMundo', 'salvar']);
    expect(r.estado.casas).toMatchObject({ etapa: 'casas', daVez: 'brasa' });
    expect(pedaco.pisosDasCasas(r.estado)).toHaveLength(11); // 7 bases, a laje e as 3 clareiras do jardim
    for (const nivel of NIVEIS) {
      expect(textoDaPista('casas', { ...r.estado, nivel }, nivel).texto).toContain(pedaco.nomeDoDono(e, 'brasa'));
    }
    expect(pedaco.concluirDesenhos(r.estado).eventos).toEqual([]);
  });

  it('só o brasa começa; o gelo, depois da luz dele; os outros ainda estão pensando', () => {
    const e = pedaco.concluirDesenhos(criarFixtureParte4()).estado;
    expect(DONOS_DAS_CASAS.filter(id => pedaco.podeComecar(e, id))).toEqual(['brasa']);
    const depois = comLuzes(['brasa']);
    expect(DONOS_DAS_CASAS.filter(id => pedaco.podeComecar(depois, id))).toEqual(['brasa', 'nuvem', 'folha', 'agua', 'cristal', 'gelo']);
    expect(pedaco.aindaPensando(depois, 'lua')).not.toBe('');
    expect(pedaco.aindaPensando(depois, 'brasa')).toBe('');
    expect(pedaco.conversaDaCasa(depois, 'lua')).toBeNull();
    expect(pedaco.casaDaPista(comLuzes(CASAS_PRONTAS))).toBeNull();
    expect(pistaAtual(comLuzes(CASAS_PRONTAS))).not.toBe('casas');
  });
});

describe('4B — onde cada um mora (tabela da 6.1)', () => {
  const horas = [0, 3, 6, 9, 12, 14.9, 15, 16, 17, 18, 19, 20, 22, 23.9];

  it('antes das luzes, os 7 ficam exatamente onde ficavam sem a Parte 4', () => {
    for (const hora of horas) {
      const e = { ...pedaco.concluirDesenhos(criarFixtureParte4({ relogio: { hora } })).estado, posicao: { x: 0, y: 6, z: 250, modo: 'chao', direcao: 0 } };
      const com = DONOS_DAS_CASAS.map(id => [lugarDoFilhote(e, id), estaDormindo(e, id), JSON.stringify(pedidoDoFilhote(e, id))]);
      definirCasas(null);
      const sem = DONOS_DAS_CASAS.map(id => [lugarDoFilhote(e, id), estaDormindo(e, id), JSON.stringify(pedidoDoFilhote(e, id))]);
      definirCasas(pedaco);
      expect(com).toEqual(sem);
    }
  });

  it('o jovem está na porta da casa, menos na hora da ilha e da visita; ninguém fica em dois lugares', () => {
    for (let dia = 71; dia < 90; dia += 1) {
      for (const hora of horas) {
        const e = comLuzes(CASAS_PRONTAS, { relogio: { dia, hora } });
        for (const id of CASAS_PRONTAS) {
          const l = lugarDoFilhote(e, id);
          const visita = pedaco.visitandoOsPais(e, id);
          const ilha = estaVisitando(id, hora);
          expect(visita && ilha).toBe(false);
          const longe = Math.hypot(l.x - CASAS[id].x, l.z - CASAS[id].z);
          if (visita || ilha) expect(longe).toBeGreaterThan(30);
          else {
            expect(longe).toBeLessThan(8);
            expect(l.y).toBeCloseTo(pedaco.pisoEm(l.x, l.z), 5);
          }
        }
      }
    }
  });

  it('com as 7 luzes, visitam 2 por dia, os mesmos no mesmo dia, e todos têm a vez', () => {
    const vistos = new Set();
    for (let dia = 71; dia < 131; dia += 1) {
      const e = comLuzes([...DONOS_DAS_CASAS], { relogio: { dia, hora: 18 } });
      const v = pedaco.visitasDoDia(e);
      expect(new Set(v).size).toBe(2);
      expect(pedaco.visitasDoDia({ ...e, relogio: { dia, hora: 7 } })).toEqual(v);
      v.forEach(x => vistos.add(x));
    }
    expect(vistos.size).toBe(7);
  });

  it('dá para falar com o jovem na casa dele, e não no Santuário', () => {
    const e = comLuzes(['brasa'], { relogio: { hora: 12 } });
    const l = lugarDoFilhote(e, 'brasa');
    const perto = { ...e, posicao: { ...e.posicao, x: l.x + 2, y: l.y, z: l.z, modo: 'chao' } };
    expect(filhotePertoParaFalar(perto)?.especie).toBe('brasa');
  });

  it('o passeio do jovem é pedido, começa e termina; o de quem é filhote também, nos dois lados da névoa', () => {
    for (const id of DONOS_DAS_CASAS) {
      for (const luzes of [[], CASAS_PRONTAS]) {
        const e = comLuzes(luzes, { relogio: { hora: 12 } });
        for (const entrada of [listaDePedidos()[0], 'ilha-das-pegadas']) {
          const r = iniciarPasseioParte3(e, { especie: id, entrada });
          expect(r.estado.ilhaNova.parte3.passeio).toMatchObject({ especie: id, entrada });
          expect(r.estado.passeioParte3?.amigoId ?? id).toBe(id);
          const volta = recarregado(r.estado);
          expect(volta.ilhaNova.parte3.passeio).toMatchObject({ especie: id, entrada });
          expect(volta.casas.luzes).toEqual(luzes);
        }
      }
    }
  });
});

describe('4B — os 5 passos, com o jogo de verdade', () => {
  it.each(['brasa', 'gelo', 'folha', 'agua'])('%s: convite → ida → problema → pedido → luz → jovem', (id) => {
    let e = criarFixtureParte4({ casas: criarCasas('casas', { daVez: id, ...(id !== 'brasa' ? { luzes: ['brasa'], casa: { brasa: { etapa: 'pronta', feitos: [], dados: {} } } } : {}) }), relogio: { hora: 12 } });
    definirPisosExtras(pedaco.pisosDasCasas(e));
    definirCasasObstaculos(pedaco.obstaculosDasCasas(e));
    const casa = lugarDoFilhote(e, id);
    e = { ...e, posicao: { ...e.posicao, x: casa.x + 1.5, y: casa.y, z: casa.z, modo: 'chao' } };
    expect(executarAcaoE(e, {}).acao).toMatchObject({ tipo: 'casas-conversa', especie: id });
    expect(pedaco.conversaDaCasa(e, id).botoes[0].id).toBe('ir');
    let r = pedaco.responderConversaDaCasa(e, id, 'ir', { origem: casa });
    expect(pedaco.quemVai(r.estado)).toBe(id);
    // recarregar no meio da ida: ele continua indo junto
    e = recarregado(r.estado);
    expect(pedaco.quemVai(e)).toBe(id);
    e = { ...e, posicao: { ...e.posicao, ...naCasa(id, 0, 9), modo: 'chao', velocidade: 0 } };
    r = rodar(e, 12, {}, x => pedaco.passoDaCasa(x, id) === 'problema');
    expect(pedaco.passoDaCasa(r.estado, id)).toBe('problema');
    expect(pedaco.quemVai(r.estado)).toBeNull();
    e = r.estado;
    expect(pedaco.naObra(e, id)).toBe(true);
    r = pedaco.responderConversaDaCasa(e, id, 'comecar');
    e = pedaco.concluirBrinquedo(r.estado, id).estado;
    expect(pedaco.paredePronta(e, id)).toBe(true);
    expect(e.caderno[H[id].entradaDoBrinquedo]).toBeTruthy();
    const alvo = pedaco.pedidoEsperando(e);
    const p = naCasa(id, H[id].pedido.pe[0], H[id].pedido.pe[1] + 4);
    e = { ...e, posicao: { ...e.posicao, ...p } };
    const acao = executarAcaoE(e, {}).acao;
    expect(acao).toMatchObject({ tipo: 'casas-pedir', especie: id });
    expect(alvo.especie).toBe(id);
    r = rodar(pedaco.comecarPedido(e, null).estado, 20, {}, x => pedaco.passoDaCasa(x, id) === 'luz' && !x.casaPedido);
    expect(pedaco.passoDaCasa(r.estado, id)).toBe('luz');
    expect(r.eventos.filter(x => x.tipo === 'casaSopro')).toHaveLength(3);
    e = r.estado;
    // acende: a cena começa, e recarregar no meio começa de novo
    e = recarregado(pedaco.acenderLuz(e, id).estado);
    expect(pedaco.jaCresceu(e, id)).toBe(false);
    r = rodar(e, 1, {}, x => Boolean(x.casaCena));
    expect(r.eventos).toContainEqual({ tipo: 'cenaIlha', cena: 'casa-cresce', especie: id });
    const outraVez = rodar(recarregado(r.estado), 1, {}, x => Boolean(x.casaCena));
    expect(outraVez.eventos).toContainEqual({ tipo: 'cenaIlha', cena: 'casa-cresce', especie: id });
    r = pedaco.concluirCrescer(outraVez.estado, id);
    expect(pedaco.jaCresceu(r.estado, id)).toBe(true);
    expect(pedaco.idadeDoDono(r.estado, id)).toBe(0.5);
    for (const x of H[id].entradas) expect(r.estado.caderno[x]).toBeTruthy();
    expect(rodar(r.estado, 1).eventos.some(x => x.tipo === 'cenaIlha')).toBe(false);
    expect(pedaco.concluirCrescer(r.estado, id).estado.casas.luzes.filter(l => l === id)).toHaveLength(1);
  });

  it('passar em outra ilha ou chamar outro amigo no meio da ida não perde nada', () => {
    const e = criarFixtureCasa('brasa', 'convite', { feitos: ['indo'] });
    const r = rodar({ ...e, companhia: 'agua' }, 0.2);
    expect(pedaco.quemVai(r.estado)).toBeNull();
    expect(pedaco.passoDaCasa(r.estado, 'brasa')).toBe('convite');
  });

  it('longe da casa ele volta para o Santuário, e a pista leva de volta', () => {
    const e = criarFixtureCasa('brasa', 'brinquedo', { posicao: { x: 0, y: 6, z: 250, modo: 'chao' } });
    expect(pedaco.naObra(e, 'brasa')).toBe(false);
    expect(textoDaPista('casas', e, 'aventura').texto).toMatch(/^Volte à casa/);
    expect(pedaco.conversaDaCasa(e, 'brasa').botoes[0].id).toBe('ir');
  });
});

describe('4B — o pedido (6.3)', () => {
  it('2.000 pedidos em pontos sorteados: sempre chega, sopra, volta e nunca entra no chão', () => {
    const dado = sorteio(20261221);
    const e = pedaco.concluirDesenhos(criarFixtureParte4()).estado;
    for (let i = 0; i < 2000; i += 1) {
      const id = CASAS_PRONTAS[i % 2];
      const ponto = (raio) => {
        const a = dado() * Math.PI * 2;
        const d = Math.sqrt(dado()) * raio;
        const p = pontoDaCasa(id, Math.sin(a) * d, Math.cos(a) * d);
        return { ...p, y: pedaco.pisoEm(p.x, p.z) };
      };
      const alvo = ponto(12);
      const casa = pedaco.lugarDoDono(comLuzes([id]), id) ?? ponto(3);
      let ped = pedaco.criarPedido({ especie: id, alvo: { ...alvo, y: alvo.y + 1.5 }, de: ponto(170), casa });
      const avisos = [];
      let t = 0;
      for (; ped && t < 30; t += 0.05) {
        const r = pedaco.passoDoPedido(ped, 0.05);
        if (r.aviso) avisos.push(r.aviso);
        ped = r.pedido;
        if (ped && !(ped.y >= pedaco.pisoEm(ped.x, ped.z) - 1e-6 && Number.isFinite(ped.giro))) throw new Error(`pedido ${i}: no chão em ${ped.x}, ${ped.y}, ${ped.z}`);
      }
      if (avisos.join() !== 'sopro,pronto,fim' || t > 2 * pedaco.TEMPO_MAXIMO_DA_IDA + pedaco.TEMPO_DO_SOPRO + 0.3) throw new Error(`pedido ${i}: ${avisos} em ${t} s`);
    }
    expect(e.casas.etapa).toBe('casas');
  });

  it('se ela vai embora no meio, o pedido espera por ela', () => {
    const e = criarFixtureCasa('brasa', 'brinquedo', { feitos: ['conta'], posicao: naCasa('brasa', 3, 4) });
    const r = pedaco.comecarPedido(e, null);
    const longe = rodar({ ...r.estado, posicao: { ...r.estado.posicao, x: 0, y: 40, z: 250 } }, 0.1).estado;
    expect(longe.casaPedido).toBeNull();
    expect(pedaco.passoDaCasa(longe, 'brasa')).toBe('brinquedo');
    expect(pedaco.pedidoEsperando({ ...longe, posicao: e.posicao })).not.toBeNull();
  });
});

describe('4B — o chão novo', () => {
  it('ela anda em cima do piso e da laje, e quem vem de baixo não é puxado para cima', () => {
    const e = pedaco.concluirDesenhos(criarFixtureParte4()).estado;
    definirPisosExtras(pedaco.pisosDasCasas(e));
    for (const id of CASAS_PRONTAS) {
      const { x, z, piso } = CASAS[id];
      expect(alturaDoSuporte(alturaDoTerreno, x, z, piso + 3)).toBeCloseTo(piso, 5);
      expect(pisoExtraEm(x, z, piso - DEGRAU_DO_PISO - 1)).toBe(-Infinity);
      expect(piso).toBeGreaterThan(alturaDoTerreno(x, z));
    }
    expect(alturaDoSuporte(alturaDoTerreno, LAJE.x, LAJE.z, LAJE.topo + 1)).toBeCloseTo(LAJE.topo, 5);
    definirPisosExtras([]);
    expect(alturaDoSuporte(alturaDoTerreno, CASAS.brasa.x, CASAS.brasa.z, 100)).toBeCloseTo(alturaDoTerreno(CASAS.brasa.x, CASAS.brasa.z), 5);
  });

  it.each(CASAS_PRONTAS)('na casa do %s, andar com teclas sorteadas nunca trava nem afunda', (id) => {
    const dado = sorteio(7);
    let e = pedaco.concluirDesenhos(criarFixtureParte4({ posicao: naCasa(id, 0, 6) })).estado;
    definirPisosExtras(pedaco.pisosDasCasas(e));
    definirCasasObstaculos(pedaco.obstaculosDasCasas(e));
    for (let i = 0; i < 60; i += 1) {
      const entrada = { frente: dado() < 0.8, tras: dado() < 0.1, esquerda: dado() < 0.3, direita: dado() < 0.3, subir: dado() < 0.12, descer: dado() < 0.3 };
      e = rodar(e, 0.5, entrada).estado;
      const { x, y, z, modo } = e.posicao;
      expect([x, y, z].every(Number.isFinite)).toBe(true);
      if (modo === 'chao') expect(y).toBeGreaterThan(alturaDoSuporte(alturaDoTerreno, x, z, y) - 0.6);
    }
  });
});

describe('4B — textos e cópias da R9', () => {
  const PROIBIDAS = /%|por cento|volume|45\s*°|\berrado\b/i;
  const textos = (v) => (typeof v === 'string' ? [v] : (v && typeof v === 'object' ? Object.values(v).flatMap(textos) : []));

  it('as falas, as pistas e o caderno não têm conteúdo do 5.º ano, nem “o” ou “a” antes do nome', () => {
    const lista = [
      ...textos(H), ...textos(pedaco.FALAS_DAS_CASAS), ...textos(pedaco.FALAS_BRASA), ...textos(pedaco.FALAS_GELO),
      ...textos(pedaco.DICAS_VEZES), ...textos(pedaco.DICAS_CONTA),
      ...ENTRADAS.filter(e => e.aba === 'casas').flatMap(e => [e.nome, e.texto, e.deVerdade, e.dica]),
    ];
    for (const t of lista) expect(t).not.toMatch(PROIBIDAS);
    const etapas = ['convite', 'problema', 'brinquedo', 'luz'];
    for (const nivel of NIVEIS) {
      for (const etapa of etapas) {
        for (const perto of [true, false]) {
          for (const feitos of [[], ['conta'], ['indo']]) {
            const e = criarFixtureCasa('brasa', etapa, { nivel, feitos, posicao: perto ? naCasa('brasa') : { x: 0, y: 6, z: 250, modo: 'chao' } });
            const nome = pedaco.nomeDoDono(e, 'brasa');
            const p = textoDaPista('casas', e, nivel).texto;
            expect(p.length).toBeGreaterThan(20);
            expect(p).not.toMatch(PROIBIDAS);
            expect(p).not.toMatch(/undefined|null|NaN/);
            expect(p.replace('peça a ', '')).not.toMatch(new RegExp(`\\b[oa] ${nome}`, 'i'));
          }
        }
      }
    }
  });

  it('os desenhos da Fase A são os aprovados na R9', () => {
    const corpo = t => t.slice(t.indexOf('\nconst '));
    const semImports = t => t.replace(/^import[\s\S]*?;\n/gm, '');
    const jogo = ler('Games/ilhas-dos-dragoes/desenhos.js');
    const ref = ler('docs/planos/j16-parte4-r9/desenhos.js');
    expect(corpo(semImports(jogo))).toBe(corpo(semImports(ref)));
  });
});

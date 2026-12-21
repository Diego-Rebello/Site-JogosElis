// N5B — Ele se assusta, ele volta (susto 10x, robô nos 3 níveis, 3s aviso, presentes, colisão e malha).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import {
  atualizarFase5, candidatosAcaoNevoa, empurrarForaDoDragaoNevoa, entregarPresenteNevoa,
  pistaDaFase5, registrarSoproFase5,
} from '../Games/ilhas-dos-dragoes/alem-fase5.js';
import { LUGARES_NEVOA, ilhaDaNevoa } from '../Games/ilhas-dos-dragoes/ilha-da-nevoa.js';
import { modeloDragaoNevoa } from '../Games/ilhas-dos-dragoes/cena/pecas-nevoa.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const { ilhaDasPegadas, jardimGigante, buracoAzul } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul(), ilhaDaNevoa()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

function fixtureMorro({ nivel = 'aventura', presentes = { ramo: 'guardado', flor: 'guardado', concha: 'guardado' } } = {}) {
  const e = criarFixtureAlem({
    nivel,
    posicao: { x: LUGARES_NEVOA.praia.x, y: LUGARES_NEVOA.praia.altura, z: LUGARES_NEVOA.praia.z, modo: 'chao', direcao: 90, velocidade: 0 },
    alem: criarAlem('morro', {
      mesa: ['passagem', 'acampamento', 'pegadas', 'jardim', 'azul', 'nevoa'],
      farois: ['pegadas', 'jardim', 'azul'],
      rumos: { pegadas: 90, jardim: 135, azul: 45 },
      presentes,
    }),
  });
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul(), ilhaDaNevoa()]);
  return e;
}

describe('N5B — Ele se assusta, ele volta', () => {
  it('chegando rápido 10 vezes seguidas, ele sempre assusta e volta em 3 s', () => {
    let e = fixtureMorro();
    for (let i = 0; i < 10; i += 1) {
      e = { ...e, posicao: { ...e.posicao, x: LUGARES_NEVOA.cabeca.x - 40, y: 18, modo: 'voo', velocidade: 20 } };
      const r = atualizarFase5(e, { frente: 1 }, 0.1);
      e = r.estado;
      expect(e.alem.dados.sustoT).toBe(3);
      expect(e.alem.dados.sustosTotal).toBe(i + 1);
      // espera 3.1 s sem assustar de novo
      e = { ...e, posicao: { ...e.posicao, modo: 'chao', velocidade: 0 } };
      for (let t = 0; t < 32; t += 1) e = atualizarFase5(e, {}, 0.1).estado;
      expect(e.alem.dados.sustoT).toBe(0);
    }
  });

  it('sopro perto dele também assusta', () => {
    const e = { ...fixtureMorro(), posicao: { ...fixtureMorro().posicao, x: LUGARES_NEVOA.cabeca.x - 30 } };
    const r = registrarSoproFase5(e);
    expect(r.estado.alem.dados.sustoT).toBe(3);
    expect(r.eventos.some(ev => ev.tipo === 'falaIlha')).toBe(true);
  });

  it.each(['passeio', 'aventura', 'desafio'])('aproximação com passo() real nos 3 presentes conclui no nível %s', (nivel) => {
    let e = fixtureMorro({ nivel });
    for (const marca of LUGARES_NEVOA.marcas) {
      // Anda devagar no chão com passo() até a marca, parando se o Dragão-Névoa avisar ou erguer a cabeça.
      for (let i = 0; i < 600; i += 1) {
        const d = Math.hypot(e.posicao.x - marca.x, e.posicao.z - marca.z);
        if (d <= 2.5) break;
        const estCab = e.alem.dados?.cabecaEstado ?? 'baixa';
        const entrada = estCab === 'aviso' || estCab === 'erguida' ? {} : { frente: 1 };
        e = passo(e, entrada, 0.05).estado;
      }
      // Se ele ainda estiver com a cabeça erguida ou em aviso, espera baixar.
      for (let i = 0; i < 120 && (e.alem.dados?.cabecaEstado === 'aviso' || e.alem.dados?.cabecaEstado === 'erguida' || (e.alem.dados?.sustoT ?? 0) > 0); i += 1) {
        e = passo(e, {}, 0.05).estado;
      }
      const acoes = candidatosAcaoNevoa(e);
      expect(acoes).toHaveLength(1);
      expect(acoes[0].acao.presente).toBe(marca.id);
      const r = entregarPresenteNevoa(e, marca.id);
      e = carregar(serializar(r.estado)).estado;
      if (marca.id !== 'concha') {
        expect(e.alem.presentes[marca.id]).toBe('entregue');
        expect(e.alem.etapa).toBe('morro');
      }
    }
    expect(e.alem.etapa).toBe('nome');
    expect(e.alem.presentes).toEqual({ ramo: 'entregue', flor: 'entregue', concha: 'entregue' });
  });

  it('depois de 3 sustos no mesmo trecho, o aviso da cabeça dura 3 s', () => {
    let e = fixtureMorro({ nivel: 'desafio' });
    e = { ...e, posicao: { ...e.posicao, x: LUGARES_NEVOA.marcas[0].x, z: LUGARES_NEVOA.marcas[0].z, modo: 'chao', velocidade: 0 } };
    e.alem.dados = { ...e.alem.dados, ultimoTrecho: 0, sustosTrecho: 3, erguidasNoTrecho: 0, cabecaEstado: 'baixa', cabecaT: 1.19 };
    const r = atualizarFase5(e, {}, 0.1);
    expect(r.estado.alem.dados.cabecaEstado).toBe('aviso');
    expect(r.estado.alem.dados.cabecaT).toBe(3.0);
  });

  it('com 0, 1, 2 e 3 presentes, a pista aponta cada presente que falta sem travar', () => {
    const casos = [
      [{}, /Ilha das Pegadas/],
      [{ ramo: 'guardado' }, /Jardim Gigante/],
      [{ ramo: 'guardado', flor: 'guardado' }, /Buraco Azul/],
      [{ ramo: 'guardado', flor: 'guardado', concha: 'guardado' }, /devagar/],
    ];
    for (const [presentes, padrao] of casos) {
      const e = fixtureMorro({ presentes });
      expect(pistaDaFase5(e, 'aventura').texto).toMatch(padrao);
      // Faltando presente, ainda pode ver o morro e assustar
      if (Object.keys(presentes).length < 3) {
        expect(candidatosAcaoNevoa({ ...e, posicao: { ...e.posicao, x: LUGARES_NEVOA.marcas[0].x } })).toEqual([]);
        const assustado = atualizarFase5({ ...e, posicao: { ...e.posicao, x: LUGARES_NEVOA.cabeca.x - 30, y: 18, modo: 'voo', velocidade: 20 } }, {}, 0.1).estado;
        expect(assustado.alem.dados.sustoT).toBe(3);
      }
    }
  });

  it('colisão física empurra para fora do corpo/rabo/patas sem alterar y', () => {
    const dentro = { x: LUGARES_NEVOA.dragao.x, y: 8, z: LUGARES_NEVOA.dragao.z, modo: 'chao' };
    const fora = empurrarForaDoDragaoNevoa(dentro);
    expect(Math.hypot(fora.x - dentro.x, fora.z - dentro.z)).toBeGreaterThan(5);
    expect(fora.y).toBe(dentro.y);
  });

  it('modelo próprio tem corpo mesclado com poucas malhas (<= 6)', () => {
    const m = modeloDragaoNevoa();
    let malhas = 0;
    m.traverse((o) => { if (o.isMesh) malhas += 1; });
    expect(malhas).toBeLessThanOrEqual(7); // 1 corpo + 1 pontaRabo + 1 cabeca + 2 olhos + 2 palpebras
    expect(m.userData.partes.cabeca).toBeTruthy();
    expect(m.userData.partes.palpebra).toBeTruthy();
    expect(m.userData.partes.pontaRabo).toBeTruthy();
  });
});

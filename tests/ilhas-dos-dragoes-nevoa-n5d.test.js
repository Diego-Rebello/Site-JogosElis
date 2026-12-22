// N5D — Depois do fim: 15 pedidos novos, travessia com filhote, morro no mar, caderno 32/32 e robô ponta a ponta.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import * as pedacoExpansao from '../Games/ilhas-dos-dragoes/expansao.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import {
  PEDIDOS_DO_ALEM, ehPedidoDoAlem, listaDePedidos, listaDePedidosDoAlem, pedidoDoDia,
} from '../Games/ilhas-dos-dragoes/parte3.js';
import {
  atualizarFase5, concluirCenaNevoaFinal, confirmarNomeDragaoNevoa, definirRumoNaMesa,
  entregarPresenteNevoa, posicaoDoDragaoNevoa, promoverParaTresRumosSePronto, tentarQuadradoTresRumos,
} from '../Games/ilhas-dos-dragoes/alem-fase5.js';
import { prepararSaidaDaTravessia } from '../Games/ilhas-dos-dragoes/alem-fase1.js';
import { ABAS_CADERNO, ENTRADAS, ENTRADAS_ORIGINAIS } from '../Games/ilhas-dos-dragoes/dados.js';
import { ILHAS_DO_ALEM } from '../Games/ilhas-dos-dragoes/ilha-das-pegadas.js';
import { LUGARES_NEVOA, QUADRADOS_MORRO_MAR, ilhaDaNevoa } from '../Games/ilhas-dos-dragoes/ilha-da-nevoa.js';
import { ORDEM_DOS_FILHOTES } from '../Games/ilhas-dos-dragoes/ilha-parte3.js';
import { centroDoQuadradoDasFolhas } from '../Games/ilhas-dos-dragoes/folhas.js';
import { normalizarNome } from '../Games/ilhas-dos-dragoes/jogo.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem, criarFixtureFase4 } from './apoio/ilhas-alem.js';

const { ilhaDasPegadas, jardimGigante, buracoAzul } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirExpansao(pedacoExpansao);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul(), ilhaDaNevoa()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
  definirExpansao(null);
});

function fixtureFim({ dia = 53, nivel = 'aventura' } = {}) {
  const alemEntradas = ENTRADAS.filter(e => e.aba === 'alem');
  const base = criarFixtureAlem({
    nivel,
    alem: criarAlem('fim', {
      mesa: ['passagem', 'acampamento', 'pegadas', 'jardim', 'azul', 'nevoa'],
      farois: ['pegadas', 'jardim', 'azul'],
      rumos: { pegadas: 90, jardim: 135, azul: 45 },
      presentes: { ramo: 'entregue', flor: 'entregue', concha: 'entregue' },
      nome: 'Sereno',
      dados: { cartaoVisto: true },
      ilhas: {
        pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
        jardim: { etapa: 'fim', feitos: ['flor-1', 'flor-2', 'flor-3', 'flor-da-noite', 'frutos', 'rabo'], dados: { jardimAberto: true } },
        azul: { etapa: 'fim', feitos: ['vermelho', 'amarelo', 'verde', 'estalactite', 'salto', 'canto'], dados: {} },
      },
    }),
  });
  return {
    ...base,
    relogio: { dia, hora: 9 },
    caderno: {
      ...base.caderno,
      ...Object.fromEntries(alemEntradas.map(e => [e.id, { dia: 51, quadrado: 'O5' }])),
    },
  };
}

describe('N5D — Depois do fim, 15 pedidos novos e fechamento', () => {
  it('caderno fecha 32/32 na aba alem, mantendo 96 originais e 29 da Ilha Misteriosa', () => {
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(ENTRADAS.filter(e => e.aba === 'misteriosa')).toHaveLength(29);
    expect(ABAS_CADERNO.find(a => a.id === 'alem')?.total).toBe(32);
    expect(ENTRADAS.filter(e => e.aba === 'alem')).toHaveLength(32);
    expect(ENTRADAS).toHaveLength(172);
  });

  it('25 pedidos antigos intactos; 15 novos só entram depois do alem.etapa === fim', () => {
    expect(listaDePedidos()).toHaveLength(25);
    expect(PEDIDOS_DO_ALEM).toHaveLength(15);
    expect(listaDePedidosDoAlem()).toHaveLength(15);
    expect(new Set(PEDIDOS_DO_ALEM).size).toBe(15);

    const antes = fixtureFim({ dia: 53 });
    antes.alem.etapa = 'morro';
    const pAntes = pedidoDoDia(antes, 53);
    expect(ehPedidoDoAlem(pAntes.entrada)).toBe(false);

    const depoisImpar = fixtureFim({ dia: 53 });
    const pImpar = pedidoDoDia(depoisImpar, 53);
    expect(ehPedidoDoAlem(pImpar.entrada)).toBe(true);
    expect(pedidoDoDia(depoisImpar, 53)).toEqual(pImpar); // mesmo pedido o dia inteiro

    const pPar = pedidoDoDia(depoisImpar, 54);
    expect(ehPedidoDoAlem(pPar.entrada)).toBe(false);
    expect(listaDePedidos()).toContain(pPar.entrada);
  });

  it('filhote atravessa ida e volta nos pedidos novos; nos antigos, V7 continua valendo', () => {
    for (const esp of ORDEM_DOS_FILHOTES) {
      let e = fixtureFim({ dia: 53 });
      e.ilhaNova = { ...e.ilhaNova, parte3: { ...e.ilhaNova.parte3, passeio: { especie: esp, entrada: 'ilha-escondida' } } };
      e.passeioParte3 = { amigoId: esp, x: 700, y: 27, z: 0 };
      const ida = prepararSaidaDaTravessia(e, 'ida');
      expect(ida.estado.ilhaNova.parte3.passeio).toEqual({ especie: esp, entrada: 'ilha-escondida' });
      expect(ida.estado.passeioParte3).toBeTruthy();

      const volta = prepararSaidaDaTravessia(ida.estado, 'volta');
      expect(volta.estado.ilhaNova.parte3.passeio).toEqual({ especie: esp, entrada: 'ilha-escondida' });
    }

    // Pedido da folha 1: V7 continua desfazendo o passeio ao atravessar
    let eAntigo = fixtureFim({ dia: 54 });
    const entradaFolha1 = listaDePedidos()[0];
    eAntigo.ilhaNova = { ...eAntigo.ilhaNova, parte3: { ...eAntigo.ilhaNova.parte3, passeio: { especie: 'brasa', entrada: entradaFolha1 } } };
    const idaAntiga = prepararSaidaDaTravessia(eAntigo, 'ida');
    expect(idaAntiga.estado.ilhaNova.parte3.passeio).toBeNull();
  });

  it('morro que passeia dorme no mar em 1 de cada 3 dias e não assusta depois do fim', () => {
    const eMar = fixtureFim({ dia: 54 });
    const posMar = posicaoDoDragaoNevoa(eMar);
    expect(posMar.noMar).toBe(true);
    expect(QUADRADOS_MORRO_MAR).toContain(posMar.quadrado);
    const c = centroDoQuadradoDasFolhas(posMar.quadrado);
    for (const ilha of Object.values(ILHAS_DO_ALEM)) {
      expect(Math.hypot(c.x - ilha.x, c.z - ilha.z) - ilha.raio).toBeGreaterThanOrEqual(90);
    }

    // No fim, voar rápido perto dele não dispara susto
    const eRapido = { ...fixtureFim({ dia: 53 }), posicao: { x: LUGARES_NEVOA.cabeca.x - 15, y: 12, z: 20, modo: 'voo', velocidade: 28 } };
    const r = atualizarFase5(eRapido, { frente: 1 }, 0.1);
    expect(r.estado.alem.dados?.sustoT ?? 0).toBe(0);
  });

  it.each(['passeio', 'aventura', 'desafio'])('robô ponta a ponta da Fase 5 salvando em cada etapa (%s)', (nivel) => {
    const rec = st => carregar(serializar(st)).estado;
    let e = criarFixtureFase4('fim', { nivel, farois: ['pegadas', 'jardim', 'azul'], jardimEtapa: 'fim', presentes: { ramo: 'guardado', flor: 'guardado', concha: 'guardado' } });
    e = rec(promoverParaTresRumosSePronto(e));
    expect(e.alem.etapa).toBe('tres-rumos');

    e = rec(definirRumoNaMesa(definirRumoNaMesa(definirRumoNaMesa(e, 'pegadas', 90), 'jardim', 135), 'azul', 45));
    e = rec(tentarQuadradoTresRumos(e, 'O5').estado);
    expect(e.alem.etapa).toBe('morro');
    expect(e.caderno['ilha-escondida']).toBeTruthy();

    for (const m of LUGARES_NEVOA.marcas) {
      e = { ...e, posicao: { ...e.posicao, x: m.x, y: 3.5, z: m.z, modo: 'chao' } };
      e = rec(entregarPresenteNevoa(e, m.id).estado);
    }
    expect(e.alem.etapa).toBe('nome');
    expect(e.caderno['canto-grave']).toBeTruthy();

    e = rec(confirmarNomeDragaoNevoa(e, 'Sereno', normalizarNome).estado);
    expect(e.alem.etapa).toBe('festa');
    expect(e.caderno['dragao-nevoa']).toBeTruthy();

    e = rec(concluirCenaNevoaFinal(e).estado);
    expect(e.alem.etapa).toBe('fim');
    expect(e.caderno['o-mapa-inteiro']).toBeTruthy();
  });
});

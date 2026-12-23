// Revisão da Fase 5 (Claude, 2026-12-21): o que o piloto com teclas achou e que dá para cobrar sem navegador.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import {
  FALAS_CONVERSA_NEVOA, FALA_DA_CHEGADA, LUGARES_NEVOA, MOMENTO_DA_CHEGADA, DURACAO_CENA_FINAL,
  concluirCenaNevoaFinal, definirRumoNaMesa, entregarPresenteNevoa, pistaDaFase5, tentarQuadradoTresRumos,
} from '../Games/ilhas-dos-dragoes/alem.js';
import { nevoaAlvoFolha2 } from '../Games/ilhas-dos-dragoes/alem-ilhas.js';
import { ilhaDaNevoa } from '../Games/ilhas-dos-dragoes/ilha-da-nevoa.js';
import { modeloDragaoNevoa } from '../Games/ilhas-dos-dragoes/cena/pecas-nevoa.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarFixtureFase4 } from './apoio/ilhas-alem.js';
import { PONTOS_PEDIDOS_ALEM } from '../Games/ilhas-dos-dragoes/parte3.js';
import { FAROIS_ALEM } from '../Games/ilhas-dos-dragoes/alem-ilhas.js';
import { ACAMPAMENTO } from '../Games/ilhas-dos-dragoes/ilha-das-pegadas.js';
import { FRUTOS_JARDIM } from '../Games/ilhas-dos-dragoes/jardim-gigante.js';
import { PASSAGEM } from '../Games/ilhas-dos-dragoes/travessia.js';

const { ilhaDasPegadas, jardimGigante, buracoAzul } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul(), ilhaDaNevoa()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

function noMorro(presentes = { ramo: 'guardado', flor: 'guardado', concha: 'guardado' }) {
  let e = criarFixtureFase4('fim', { farois: ['pegadas', 'jardim', 'azul'], jardimEtapa: 'fim' });
  e = { ...e, alem: { ...e.alem, etapa: 'tres-rumos' } };
  for (const [f, g] of [['pegadas', 90], ['jardim', 135], ['azul', 45]]) e = definirRumoNaMesa(e, f, g);
  e = tentarQuadradoTresRumos(e, 'O5').estado;
  return { ...e, alem: { ...e.alem, presentes } };
}

describe('Revisão da Fase 5', () => {
  it('quadrado errado na Mesa ganha dica, mas não diz qual é o certo', () => {
    let e = criarFixtureFase4('fim', { farois: ['pegadas', 'jardim', 'azul'], jardimEtapa: 'fim' });
    e = { ...e, alem: { ...e.alem, etapa: 'tres-rumos' } };
    for (const [f, g] of [['pegadas', 90], ['jardim', 135], ['azul', 45]]) e = definirRumoNaMesa(e, f, g);
    const res = tentarQuadradoTresRumos(e, 'N5');
    expect(res.acertou).toBe(false);
    expect(res.dica).toMatch(/N5/);
    expect(res.dica).not.toMatch(/O5/);
  });

  it('a pista do presente diz qual é, em que ilha está e o rumo por extenso', () => {
    const e = noMorro({});
    const p = pistaDaFase5({ ...e, posicao: { ...e.posicao, x: 1094, z: 20 } }, 'aventura', { rumoEntre: () => 'L' });
    expect(p.texto).toContain('pegue o ramo do vale, na Ilha das Pegadas');
    expect(p.onde).toMatch(/^Vá para o leste: \d+ metros, quadrado K5\.$/);
    const pf = pistaDaFase5({ ...e, alem: { ...e.alem, presentes: { ramo: 'guardado' } } }, 'desafio');
    expect(pf.texto).toContain('pegue a flor caída, no Jardim Gigante');
  });

  it('o 3.º presente não solta fala: “Você não correu.” abre a conversa, antes das outras três frases', () => {
    let e = noMorro();
    for (const id of ['ramo', 'flor']) e = entregarPresenteNevoa(e, id).estado;
    const res = entregarPresenteNevoa(e, 'concha');
    expect(res.estado.alem.etapa).toBe('nome');
    expect(res.eventos.some(ev => ev.tipo === 'falaIlha')).toBe(false);
    expect(res.eventos.some(ev => ev.tipo === 'iniciarConversaNevoa')).toBe(true);
    expect(FALAS_CONVERSA_NEVOA[0]).toBe('Você não correu.');
    expect(FALAS_CONVERSA_NEVOA).toHaveLength(4);
  });

  it('a fala da chegada dos 14 é da cena, e não do cartão', () => {
    const e = { ...noMorro(), alem: { ...noMorro().alem, etapa: 'festa', nome: 'Nimbo' } };
    const fim = concluirCenaNevoaFinal(e);
    expect(fim.eventos.some(ev => ev.tipo === 'falaIlha')).toBe(false);
    expect(FALA_DA_CHEGADA.texto).toBe('Que tamanho de amigo você arranjou!');
    // os 14 pousam entre 0,28 e 0,70 da cena (`quadroDaCena`)
    expect(MOMENTO_DA_CHEGADA).toBeCloseTo(DURACAO_CENA_FINAL * 0.7, 5);
  });

  it('no susto a névoa fecha; na cena final, o horizonte abre como depois do fim', () => {
    const e = noMorro();
    const susto = { ...e, alem: { ...e.alem, dados: { ...e.alem.dados, sustoT: 2 } } };
    expect(nevoaAlvoFolha2(susto, LUGARES_NEVOA.praia)[1]).toBeLessThan(60);
    const festa = { ...e, alem: { ...e.alem, etapa: 'festa' } };
    const fim = { ...e, alem: { ...e.alem, etapa: 'fim' } };
    expect(nevoaAlvoFolha2(festa, LUGARES_NEVOA.praia)).toEqual(nevoaAlvoFolha2(fim, LUGARES_NEVOA.praia));
  });

  it('levantando, a cabeça sobe junto com o corpo: o pescoço não descola', () => {
    const m = modeloDragaoNevoa();
    const { corpo, cabeca } = m.userData.partes;
    m.userData.atualizar(0, { respirar: false });
    const folga = cabeca.position.y - corpo.position.y;
    m.userData.atualizar(0, { respirar: false, cabecaErguida: 1, levantando: 1 });
    // só a cabeça erguida (7,8 m, a da R8) separa os dois
    expect(cabeca.position.y - corpo.position.y - folga).toBeLessThanOrEqual(7.8 + 1e-6);
  });

  it('os pontos dos pedidos “história” do lado de lá são os lugares de verdade', () => {
    const perto = (pt, x, z, folga = 1) => Math.hypot(pt.x - x, pt.z - z) <= folga;
    expect(perto(PONTOS_PEDIDOS_ALEM['o-acampamento'], ACAMPAMENTO.x, ACAMPAMENTO.z)).toBe(true);
    expect(perto(PONTOS_PEDIDOS_ALEM['a-passagem'], PASSAGEM.ida.sai.x, 0)).toBe(true);
    expect(perto(PONTOS_PEDIDOS_ALEM['farol-das-pegadas'], FAROIS_ALEM.pegadas.x, FAROIS_ALEM.pegadas.z)).toBe(true);
    expect(perto(PONTOS_PEDIDOS_ALEM['farol-do-jardim'], FAROIS_ALEM.jardim.x, FAROIS_ALEM.jardim.z)).toBe(true);
    expect(perto(PONTOS_PEDIDOS_ALEM['farol-do-buraco-azul'], FAROIS_ALEM.azul.x, FAROIS_ALEM.azul.z)).toBe(true);
    expect(perto(PONTOS_PEDIDOS_ALEM['ilha-escondida'], LUGARES_NEVOA.praia.x, LUGARES_NEVOA.praia.z)).toBe(true);
    expect(PONTOS_PEDIDOS_ALEM['fruto-gigante'].map(p => [p.x, p.z])).toEqual(FRUTOS_JARDIM.map(f => [f.x, f.z]));
  });
});

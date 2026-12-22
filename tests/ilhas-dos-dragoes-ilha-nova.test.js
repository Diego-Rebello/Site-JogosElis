import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { ABAS_CADERNO, ENTRADAS, ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { contagens, descobrir, podeDescobrir } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import {
  FUMAROLAS, ILHA_MISTERIOSA, PRAIA_DO_BERCARIO, ilhaMisteriosa,
} from '../Games/ilhas-dos-dragoes/ilha-misteriosa.js';
import {
  ENTRADAS_ORIGINAIS,
  ETAPAS_POR_CAPITULO,
  MIRANTES_IDS,
  PODERES_IDS,
  TOTAIS_JOGO_COMPLETO,
  abrirNoAmanhecer,
  atualizarPrologo,
  concluirCenaAmigos,
  criarEstadoIlhaNova,
  etapaDepoisDeDormir,
  faseDepoisDeDormir,
  jogoCompleto,
} from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { dormirNoNinho, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { pistaAtual, textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import {
  LUGARES, alturaDoTerreno, definirIlhasExtras, ilhasExtras,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import { PODERES_INFO } from '../Games/ilhas-dos-dragoes/poderes.js';
import {
  VERSAO_ATUAL, carregar, serializar,
} from '../Games/ilhas-dos-dragoes/salvar.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function lerFixture(nome) {
  return readFileSync(resolve(RAIZ, 'tests/fixtures', nome), 'utf8');
}

function semLinhaImport(texto) {
  return texto.replace(/^import \{[^}]+\} from '[^']+';\r?\n/m, '');
}

afterEach(() => {
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 0B: cópia, salvo v2, jogoCompleto e abertura', () => {
  it('ilha-misteriosa.js do jogo é cópia idêntica da referência (só muda a linha do import)', () => {
    const jogo = readFileSync(resolve(RAIZ, 'Games/ilhas-dos-dragoes/ilha-misteriosa.js'), 'utf8');
    const ref = readFileSync(resolve(RAIZ, 'docs/planos/j16-expansao-referencia/ilha-misteriosa.js'), 'utf8');
    expect(jogo).not.toBe(ref);
    expect(semLinhaImport(jogo)).toBe(semLinhaImport(ref));
  });

  it('migração v1 → v4 mantém todos os campos de hoje e inicia ilhaNova e companhia', () => {
    const bruto = lerFixture('ilhas-salvo-completo-v1.json');
    const v1 = JSON.parse(bruto);
    expect(v1.versao).toBe(1);

    const res = carregar(bruto);
    expect(res.ok).toBe(true);
    expect(res.migrado).toBe(true);
    expect(VERSAO_ATUAL).toBe(4);

    const v2 = JSON.parse(serializar(res.estado));
    expect(v2.versao).toBe(4);
    expect(v2.ilhaNova).toEqual(criarEstadoIlhaNova());
    expect(v2.companhia).toBeNull();

    const camposHoje = [
      'criadoEm', 'nivel', 'dragao', 'posicao', 'relogio', 'caderno',
      'estrelas', 'mapa', 'mirantes', 'alfinete', 'amigos', 'poderes',
      'poderEscolhido', 'lua', 'segredos', 'festival', 'relogioFeito',
      'progressoTutorial', 'tempoDeJogo', 'estrelasDoPassaporte', 'opcoes',
    ];
    for (const campo of camposHoje) {
      expect(v2[campo]).toEqual(v1[campo]);
    }
  });

  it('serializar(carregar(x).estado) é estável em v1 migrado e em v2 completo', () => {
    const migrado1 = carregar(lerFixture('ilhas-salvo-completo-v1.json')).estado;
    const texto1 = serializar(migrado1);
    const texto2 = serializar(carregar(texto1).estado);
    expect(texto2).toBe(texto1);

    const v2 = JSON.parse(texto1);
    v2.ilhaNova = {
      aberta: true,
      dia: 22,
      fase: 3,
      capitulo: 3,
      etapa: 'ver',
      dados: { montes: 3, caminhos: ['vento', 'agua', 'bicho'] },
      bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      filhotes: {
        brasa: { nome: 'Fagulha', dia: 22 },
        nuvem: { nome: 'Garoa', dia: 23 },
        folha: { nome: 'Broto', dia: 24 },
      },
      terra: [{ x: -290.7, z: 399.2 }, { x: -296.1, z: 377.0 }],
      mudas: [
        { tipo: 'coqueiro', x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
        { tipo: 'arvore', x: -290.7, z: 399.2 },
      ],
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
    };
    v2.companhia = 'brasa';

    const salvoV2A = serializar(carregar(JSON.stringify(v2)).estado);
    const salvoV2B = serializar(carregar(salvoV2A).estado);
    expect(salvoV2B).toBe(salvoV2A);
  });

  it('normaliza ilhaNova e companhia seguindo a seção 3.3', () => {
    const base = JSON.parse(lerFixture('ilhas-salvo-completo-v1.json'));
    base.versao = 2;
    base.amigos.gelo = { etapa: 'atividade', passo: 1, dados: {} };
    base.companhia = 'gelo';
    base.ilhaNova = {
      aberta: true,
      dia: -10,
      fase: 99,
      capitulo: 2,
      etapa: 'inexistente',
      dados: { ok: 1 },
      bercario: { x: PRAIA_DO_BERCARIO.x + 0.04, z: PRAIA_DO_BERCARIO.z - 0.04 },
      filhotes: {
        brasa: { nome: '   Nome Muito Comprido Demais   ', dia: 5 },
        alien: { nome: 'X', dia: 1 },
        nuvem: { nome: '   ', dia: 9 },
      },
      terra: [
        { x: -290.74, z: 399.24 },
        { x: 0, z: 0 }, // fora da ilha -> sai
        { x: -296.1, z: 377.0 },
        { x: -301.3, z: 391.1 },
        { x: -295.0, z: 385.0 }, // excede 3 -> sai
      ],
      mudas: [
        { tipo: 'coqueiro', x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z }, // válida (na praia)
        { tipo: 'pinheiro', x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z }, // tipo inválido
        { tipo: 'coqueiro', x: -330 + 200, z: 470 }, // fora da ilha
        { tipo: 'coqueiro', x: -330 + 130, z: 470 }, // na água
        ...Array.from({ length: 45 }, () => ({
          tipo: 'samambaia', x: -290.7, z: 399.2,
        })),
      ],
      ciclo: ['rio', 'evaporacao', 'falso', 'rio'],
    };

    const res = carregar(JSON.stringify(base));
    expect(res.ok).toBe(true);
    expect(res.estado.companhia).toBeNull();
    expect(res.estado.ilhaNova.dia).toBe(1);
    expect(res.estado.ilhaNova.fase).toBe(3);
    expect(res.estado.ilhaNova.capitulo).toBe(2);
    expect(res.estado.ilhaNova.etapa).toBe('chamar');
    expect(res.estado.ilhaNova.filhotes.alien).toBeUndefined();
    expect(res.estado.ilhaNova.filhotes.brasa.nome).toBe('Nome Muito C');
    expect(res.estado.ilhaNova.filhotes.nuvem.nome).toBe('Garoa');
    expect(res.estado.ilhaNova.terra).toHaveLength(3);
    expect(res.estado.ilhaNova.mudas).toHaveLength(40);
    expect(res.estado.ilhaNova.ciclo).toEqual(['evaporacao', 'rio']);

    // Com aberta: false, o resto volta aos valores de partida
    base.ilhaNova.aberta = false;
    base.companhia = 'brasa';
    const fechado = carregar(JSON.stringify(base));
    expect(fechado.estado.ilhaNova).toEqual(criarEstadoIlhaNova());
    expect(fechado.estado.companhia).toBe('brasa');
  });

  it('carregar() liga a ilha na fase >= 1 antes de normalizar a posição e desliga na fase 0', () => {
    const v2 = JSON.parse(lerFixture('ilhas-salvo-completo-v1.json'));
    v2.versao = 2;
    v2.ilhaNova = {
      ...criarEstadoIlhaNova(),
      aberta: true,
      dia: 20,
      fase: 1,
      capitulo: 1,
      etapa: 'medir',
    };
    v2.posicao = {
      x: PRAIA_DO_BERCARIO.x,
      y: 2.7,
      z: PRAIA_DO_BERCARIO.z,
      direcao: 0,
      modo: 'chao',
    };

    const comIlha = carregar(JSON.stringify(v2));
    expect(comIlha.ok).toBe(true);
    expect(ilhasExtras()).toHaveLength(1);
    const chaoPraia = alturaDoTerreno(PRAIA_DO_BERCARIO.x, PRAIA_DO_BERCARIO.z);
    expect(chaoPraia).toBeGreaterThan(2);
    expect(chaoPraia).toBeLessThan(4);
    expect(comIlha.estado.posicao.y).toBeCloseTo(chaoPraia, 2);

    // Mesmo arquivo sem ilha (fase 0): C7 fica a ~ -14,4 m
    v2.ilhaNova.fase = 0;
    v2.ilhaNova.capitulo = 0;
    v2.ilhaNova.etapa = 'mar';
    const semIlha = carregar(JSON.stringify(v2));
    expect(semIlha.ok).toBe(true);
    expect(ilhasExtras()).toHaveLength(0);
    expect(alturaDoTerreno(-330, 470)).toBeCloseTo(-14.4, 1);
  });

  it('jogoCompleto confere a fixture completa, a de 91 estrelas, os 9 casos e os totais dos dados', () => {
    const completo = carregar(lerFixture('ilhas-salvo-completo-v1.json')).estado;
    const noventaEUm = carregar(lerFixture('ilhas-salvo-91-estrelas-v1.json')).estado;

    expect(jogoCompleto(completo)).toBe(true);
    expect(jogoCompleto(noventaEUm)).toBe(false);

    // Totais batem com os dados (se alguém acrescentar uma estrela/entrada, este teste avisa)
    expect(TOTAIS_JOGO_COMPLETO).toEqual({
      estrelas: ESTRELAS_DO_MUNDO.length,
      entradas: ENTRADAS_ORIGINAIS.length,
      segredos: SEGREDOS_DADOS.length,
      amigos: AMIGOS_IDS.length,
      poderes: PODERES_INFO.length,
      mirantes: LUGARES.filter(l => l.tipo === 'mirante').length,
    });
    expect(TOTAIS_JOGO_COMPLETO).toEqual({
      estrelas: 100,
      entradas: ENTRADAS.filter(e => !['misteriosa', 'alem', 'casas'].includes(e.aba)).length,
      segredos: 24,
      amigos: 7,
      poderes: 7,
      mirantes: 6,
    });
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(MIRANTES_IDS).toHaveLength(6);
    expect(PODERES_IDS).toHaveLength(7);

    // Uma entrada da aba nova não muda a conta
    const comEntradaNova = {
      ...completo,
      caderno: { ...completo.caderno, 'erupcao-no-mar': { dia: 21, quadrado: 'C7' } },
    };
    expect(jogoCompleto(comEntradaNova)).toBe(true);

    const umCadernoMenos = { ...completo.caderno };
    delete umCadernoMenos.faisca;
    expect(jogoCompleto({
      ...completo,
      caderno: { ...umCadernoMenos, 'erupcao-no-mar': { dia: 21, quadrado: 'C7' } },
    })).toBe(false);

    // Cada uma das 9 condições faltando uma por vez dá false
    const casosFaltando = [
      { ...completo, estrelas: completo.estrelas.slice(0, -1) },
      { ...completo, caderno: umCadernoMenos },
      { ...completo, segredos: completo.segredos.slice(0, -1) },
      { ...completo, amigos: { ...completo.amigos, brasa: { etapa: 'atividade', passo: 2, dados: {} } } },
      { ...completo, poderes: completo.poderes.slice(0, -1) },
      { ...completo, mirantes: completo.mirantes.slice(0, -1) },
      { ...completo, relogioFeito: false },
      { ...completo, festival: false },
      { ...completo, dragao: { ...completo.dragao, idade: 'jovem' } },
    ];
    expect(casosFaltando).toHaveLength(9);
    for (const caso of casosFaltando) {
      expect(jogoCompleto(caso)).toBe(false);
    }
  });

  it('abrirNoAmanhecer abre às 6h quando completo e nunca fecha depois', () => {
    const completo = carregar(lerFixture('ilhas-salvo-completo-v1.json')).estado;
    const incompleto = carregar(lerFixture('ilhas-salvo-91-estrelas-v1.json')).estado;

    // Antes das 6h não abre
    expect(abrirNoAmanhecer(completo, 5, 5 + 59 / 60).ilhaNova.aberta).toBe(false);
    // Dormir de dia (10h -> 19h) não abre
    expect(abrirNoAmanhecer(completo, 10, 19).ilhaNova.aberta).toBe(false);
    // Passar da meia-noite (23.9h -> 0.1h) não abre
    expect(abrirNoAmanhecer(completo, 23.9, 0.1).ilhaNova.aberta).toBe(false);
    // Sem 100%, passar das 6h não abre
    expect(abrirNoAmanhecer(incompleto, 5 + 59 / 60, 6).ilhaNova.aberta).toBe(false);

    // Passar das 5h59 para as 6h com jogoCompleto abre
    const abriuRelogio = abrirNoAmanhecer(completo, 5 + 59 / 60, 6);
    expect(abriuRelogio.ilhaNova).toEqual({
      ...criarEstadoIlhaNova(),
      aberta: true,
      dia: completo.relogio.dia,
      fase: 0,
      capitulo: 0,
      etapa: 'mar',
    });

    // Dormir à noite (21h -> 6h) também abre
    const abriuSono = abrirNoAmanhecer({ ...completo, relogio: { dia: 21, hora: 6 } }, 21, 6);
    expect(abriuSono.ilhaNova.aberta).toBe(true);
    expect(abriuSono.ilhaNova.dia).toBe(21);

    // Depois de aberta, nunca fecha (mesmo tirando estrelas)
    const depoisIncompleto = { ...abriuRelogio, estrelas: abriuRelogio.estrelas.slice(0, 50) };
    expect(abrirNoAmanhecer(depoisIncompleto, 5.9, 6.1).ilhaNova.aberta).toBe(true);
  });

  it('faseDepoisDeDormir sobe apenas nas etapas certas', () => {
    expect(faseDepoisDeDormir(criarEstadoIlhaNova())).toBe(0);
    expect(faseDepoisDeDormir({ aberta: true, fase: 0, capitulo: 0, etapa: 'mar' })).toBe(0);
    expect(faseDepoisDeDormir({ aberta: true, fase: 0, capitulo: 0, etapa: 'dormir' })).toBe(1);
    expect(faseDepoisDeDormir({ aberta: true, fase: 1, capitulo: 1, etapa: 'medir' })).toBe(1);
    expect(faseDepoisDeDormir({ aberta: true, fase: 1, capitulo: 2, etapa: 'nuvens' })).toBe(1);
    expect(faseDepoisDeDormir({ aberta: true, fase: 1, capitulo: 2, etapa: 'dormir' })).toBe(2);
    expect(faseDepoisDeDormir({ aberta: true, fase: 2, capitulo: 3, etapa: 'dormir-terra' })).toBe(2);
    expect(faseDepoisDeDormir({ aberta: true, fase: 2, capitulo: 3, etapa: 'dormir-verde' })).toBe(3);
    expect(faseDepoisDeDormir({ aberta: true, fase: 3, capitulo: 4, etapa: 'esperar' })).toBe(3);
  });

  it('Etapa 1C — dormir às 5h (acorda 19h) não abre a ilha; dormir à noite (21h -> 6h) abre', () => {
    const completo5h = {
      ...carregar(lerFixture('ilhas-salvo-completo-v1.json')).estado,
      relogio: { dia: 20, hora: 5 },
    };
    const dormiuDia = dormirNoNinho(completo5h);
    expect(dormiuDia.estado.relogio.hora).toBe(19);
    expect(dormiuDia.estado.ilhaNova.aberta).toBe(false);

    const dormiuNoite = dormirNoNinho({ ...completo5h, relogio: { dia: 20, hora: 21 } });
    expect(dormiuNoite.estado.relogio.hora).toBe(6);
    expect(dormiuNoite.abriuIlha).toBe(true);
    expect(dormiuNoite.estado.ilhaNova.aberta).toBe(true);
    expect(dormiuNoite.estado.ilhaNova.capitulo).toBe(0);
    expect(dormiuNoite.estado.ilhaNova.etapa).toBe('mar');
  });

  it('Etapa 1C — todos os passos do prólogo (Cap. 0) andam em ordem até o Cap. 1', () => {
    const completo = carregar(lerFixture('ilhas-salvo-completo-v1.json')).estado;
    let est = {
      ...completo,
      etapa: 'jogando',
      ilhaNova: { ...criarEstadoIlhaNova(), aberta: true, dia: 21, fase: 0, capitulo: 0, etapa: 'mar' },
    };

    // Dormir antes de ver erupcao-no-mar NÃO sobe a fase
    expect(faseDepoisDeDormir(est.ilhaNova)).toBe(0);

    // Mirar erupcao-no-mar no C7 descobre e passa para 'dormir'
    const mirado = passo({
      ...est,
      posicao: { ...est.posicao, x: -330, y: 12, z: 425, modo: 'voo' },
    }, { frente: false }, 0.9, {
      posCamera: { x: -330, y: 12, z: 425 },
      dirCamera: { x: 0, y: -0.22, z: 1 },
      temposMira: new Map([['erupcao-no-mar', 0.9]]),
    });
    expect(mirado.estado.caderno['erupcao-no-mar']).toBeTruthy();
    expect(mirado.estado.ilhaNova.etapa).toBe('dormir');
    expect(mirado.eventos.some(e => e.tipo === 'falaIlha')).toBe(true);

    // Agora dormir sobe fase 0 -> 1 e etapa -> 'ver'
    expect(faseDepoisDeDormir(mirado.estado.ilhaNova)).toBe(1);
    expect(etapaDepoisDeDormir(mirado.estado.ilhaNova)).toBe('ver');

    // Na fase 1, chegar a <= 1.15 do raio dispara 'chegada' e muda etapa para 'pousar'
    definirIlhasExtras([ilhaMisteriosa(1)]);
    const noArPerto = {
      ...mirado.estado,
      posicao: { ...mirado.estado.posicao, x: -245, y: 20, z: 408, modo: 'voo' },
      ilhaNova: { ...mirado.estado.ilhaNova, fase: 1, etapa: 'ver' },
    };
    const chegada = atualizarPrologo(noArPerto);
    expect(chegada.estado.ilhaNova.etapa).toBe('pousar');
    expect(chegada.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'chegada')).toBe(true);

    // Fumarola perto descoberta na fase 1
    const yFum = Math.max(0, alturaDoTerreno(FUMAROLAS[1].x, FUMAROLAS[1].z));
    expect(podeDescobrir(ENTRADA_POR_ID.fumarola, {
      ilhaNova: chegada.estado.ilhaNova,
      posDragao: { x: FUMAROLAS[1].x, y: yFum + 2, z: FUMAROLAS[1].z - 12 },
      posCamera: { x: FUMAROLAS[1].x, y: yFum + 3, z: FUMAROLAS[1].z - 12 },
      dirCamera: { x: 0, y: 0, z: 1 },
    }, 0.8)).toBe(true);

    // Pouso na areia preta (< 4 m no chão) descobre areia-preta + ilha-misteriosa e dispara cena amigos
    const yPraia = Math.max(0, alturaDoTerreno(PRAIA_DO_BERCARIO.x, PRAIA_DO_BERCARIO.z));
    expect(yPraia).toBeLessThan(4);
    const pouso = atualizarPrologo({
      ...chegada.estado,
      posicao: { ...chegada.estado.posicao, x: PRAIA_DO_BERCARIO.x, y: yPraia, z: PRAIA_DO_BERCARIO.z, modo: 'chao' },
    });
    expect(pouso.estado.caderno['areia-preta']).toBeTruthy();
    expect(pouso.estado.caderno['ilha-misteriosa']).toBeTruthy();
    expect(pouso.estado.ilhaNova.etapa).toBe('amigos');
    expect(pouso.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'amigos')).toBe(true);

    // Concluir cena dos amigos leva para Cap. 1 'chamar'
    const cap1 = concluirCenaAmigos(pouso.estado);
    expect(cap1.ilhaNova.capitulo).toBe(1);
    expect(cap1.ilhaNova.etapa).toBe('chamar');
  });

  it('Etapa 1C — pista ilha em todas as etapas e níveis, e contagens 96 originais + 13 novas', () => {
    const base = carregar(lerFixture('ilhas-salvo-completo-v1.json')).estado;
    expect(contagens(base).total).toBe(96);
    expect(contagens(base).totalMaximo).toBe(96);
    expect(contagens(base).porAba.misteriosa).toEqual({ tem: 0, total: 29 });
    expect(ABAS_CADERNO.find(a => a.id === 'misteriosa')?.total).toBe(29);
    expect(ENTRADAS).toHaveLength(181);

    const comIlha = {
      ...base,
      etapa: 'jogando',
      companhia: 'brasa',
      ilhaNova: { ...criarEstadoIlhaNova(), aberta: true, dia: 21, fase: 1, capitulo: 1, etapa: 'medir' },
    };
    const comDescobertaNova = descobrir(comIlha, 'erupcao-no-mar', { dia: 21, quadrado: 'C7' }).estado;
    expect(contagens(comDescobertaNova).total).toBe(96);
    expect(contagens(comDescobertaNova).porAba.misteriosa).toEqual({ tem: 1, total: 29 });

    for (const [capStr, etapas] of Object.entries(ETAPAS_POR_CAPITULO)) {
      const cap = Number(capStr);
      const compMap = { 1: 'brasa', 2: 'nuvem', 3: 'folha' };
      for (const et of etapas) {
        const st = {
          ...comIlha,
          companhia: compMap[cap] ?? null,
          ilhaNova: { ...comIlha.ilhaNova, capitulo: cap, etapa: et, dados: { nuvens: [{ x: 0, z: 0, parada: false }, { x: 10, z: 10, parada: false }] } },
        };
        expect(pistaAtual(st)).toBe('ilha');
        const pPasseio = textoDaPista('ilha', st, 'passeio');
        const pAvent = textoDaPista('ilha', st, 'aventura');
        const pDesaf = textoDaPista('ilha', st, 'desafio');
        expect(pPasseio.texto.length).toBeGreaterThan(5);
        expect(pDesaf.guia).toBeNull();
        expect(pDesaf.quadrado).toBeNull();
        expect(pDesaf.marco).toBeNull();
        if (cap < 4) {
          expect(pPasseio.guia).not.toBeNull();
          expect(pAvent.quadrado).toBeTruthy();
        }
      }
    }

    // Se o amigo sair, a pista volta para 'chamar'
    const pausado = textoDaPista('ilha', {
      ...comIlha,
      companhia: null,
      ilhaNova: { ...comIlha.ilhaNova, capitulo: 1, etapa: 'medir' },
    }, 'desafio');
    expect(pausado.texto).toContain('dragão-brasa');
  });
});

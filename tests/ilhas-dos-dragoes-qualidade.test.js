import { describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { aplicarEnfeiteDragao, aplicarPose } from '../Games/ilhas-dos-dragoes/cena/dragao.js';
import { descartarDragao, montarDragao } from '../Games/ilhas-dos-dragoes/cena/dragao-pele.js';
import { ENTRADAS_ORIGINAIS } from '../Games/ilhas-dos-dragoes/dados.js';
import { PALETA_CORES, criarEstado } from '../Games/ilhas-dos-dragoes/jogo.js';
import { BYTES_NEVOA, paraBase64 } from '../Games/ilhas-dos-dragoes/mapa.js';
import {
  atualizarMedidorQualidadeAuto,
  criarMedidorQualidadeAuto,
} from '../Games/ilhas-dos-dragoes/qualidade.js';
import { VERSAO_ATUAL, carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';

function rodarJanela(medidorInicial, { dtPorQuadro, quadros, voando = true, ilhaId = 'ninho' }) {
  let m = medidorInicial;
  let rebaixou = false;
  for (let i = 0; i < quadros; i += 1) {
    const r = atualizarMedidorQualidadeAuto(m, { dt: dtPorQuadro, voando, ilhaId });
    m = r.medidor;
    if (r.rebaixar) rebaixou = true;
  }
  return { medidor: m, rebaixar: rebaixou };
}

describe('Ilhas dos Dragões — modo Automático de qualidade (PLANO-J16-VISUAL, Etapa C1)', () => {
  it('uma medida ruim seguida de uma boa não rebaixa (ignora tropeço de carregamento)', () => {
    let m = criarMedidorQualidadeAuto();
    // 1.ª janela ruim: ~30 ms por quadro durante > 5 s
    const r1 = rodarJanela(m, { dtPorQuadro: 0.03, quadros: 170, ilhaId: 'ninho' });
    expect(r1.rebaixar).toBe(false);
    expect(r1.medidor.rebaixado).toBe(false);
    expect(r1.medidor.ruinsSeguidas).toBe(1);
    expect(r1.medidor.medindo).toBe(true);

    // 2.ª janela boa: ~16 ms por quadro durante > 5 s
    const r2 = rodarJanela(r1.medidor, { dtPorQuadro: 0.016, quadros: 320, ilhaId: 'ninho' });
    expect(r2.rebaixar).toBe(false);
    expect(r2.medidor.rebaixado).toBe(false);
    expect(r2.medidor.ruinsSeguidas).toBe(0);
    expect(r2.medidor.medindo).toBe(false);
  });

  it('duas medidas ruins seguidas rebaixam para Leve e param de medir', () => {
    let m = criarMedidorQualidadeAuto();
    const r1 = rodarJanela(m, { dtPorQuadro: 0.03, quadros: 170, ilhaId: 'ninho' });
    expect(r1.rebaixar).toBe(false);

    const r2 = rodarJanela(r1.medidor, { dtPorQuadro: 0.03, quadros: 170, ilhaId: 'ninho' });
    expect(r2.rebaixar).toBe(true);
    expect(r2.medidor.rebaixado).toBe(true);
    expect(r2.medidor.medindo).toBe(false);

    // Depois de rebaixado, mesmo trocando de ilha não rebaixa novamente
    const r3 = rodarJanela(r2.medidor, { dtPorQuadro: 0.04, quadros: 200, ilhaId: 'floresta' });
    expect(r3.rebaixar).toBe(false);
  });

  it('mede novamente ao mudar para outra ilha após medida boa', () => {
    let m = criarMedidorQualidadeAuto();
    const rNinho = rodarJanela(m, { dtPorQuadro: 0.016, quadros: 320, ilhaId: 'ninho' });
    expect(rNinho.medidor.medindo).toBe(false);
    expect(rNinho.medidor.ilhaAtual).toBe('ninho');

    // Troca para a Floresta: inicia nova medição lá
    const rFloresta1 = rodarJanela(rNinho.medidor, { dtPorQuadro: 0.03, quadros: 170, ilhaId: 'floresta' });
    expect(rFloresta1.medidor.ilhaAtual).toBe('floresta');
    expect(rFloresta1.rebaixar).toBe(false);
    expect(rFloresta1.medidor.ruinsSeguidas).toBe(1);

    const rFloresta2 = rodarJanela(rFloresta1.medidor, { dtPorQuadro: 0.03, quadros: 170, ilhaId: 'floresta' });
    expect(rFloresta2.rebaixar).toBe(true);
    expect(rFloresta2.medidor.rebaixado).toBe(true);
  });

  it('não acumula tempo no chão nem com dt <= 0', () => {
    let m = criarMedidorQualidadeAuto();
    const rChao = rodarJanela(m, { dtPorQuadro: 0.05, quadros: 200, voando: false, ilhaId: 'ninho' });
    expect(rChao.medidor.segundos).toBe(0);
    expect(rChao.medidor.quadros).toBe(0);
    expect(rChao.rebaixar).toBe(false);

    const rPausado = rodarJanela(rChao.medidor, { dtPorQuadro: 0, quadros: 200, voando: true, ilhaId: 'ninho' });
    expect(rPausado.medidor.segundos).toBe(0);
    expect(rPausado.rebaixar).toBe(false);
  });
});

describe('Ilhas dos Dragões — compatibilidade do mundo salvo pré-Fase A (Etapa C1 passo 5)', () => {
  it('abre cópia do mundo avançado da Elis (adulto, 96/96 caderno, 91 estrelas, 7 amigos) e monta o dragão', () => {
    const faltam = new Set([13, 82, 83, 84, 85, 86, 96, 97, 99]);
    const base = criarEstado({ etapa: 'jogando', idade: 'adulto', nivel: 'desafio' });
    const salvoPreFaseA = {
      ...base,
      versao: VERSAO_ATUAL,
      dragao: {
        nome: 'LUZ DA NOITE',
        idade: 'adulto',
        cores: { corpo: PALETA_CORES[2], barriga: PALETA_CORES[8], asa: PALETA_CORES[3] },
        enfeites: ['lenco', 'chapeu', 'oculos', 'mochila', 'cachecol', 'coroa-flores', 'rastro-asas', 'pintas-brilho', 'asas-arco-iris'],
        enfeiteUsado: 'asas-arco-iris',
      },
      relogio: { dia: 21, hora: 10.5 },
      relogioFeito: true,
      festival: true,
      mirantes: ['ninho', 'floresta', 'vulcao', 'gelo', 'lagoa', 'canion'],
      caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D5' }])),
      descobertas: ENTRADAS_ORIGINAIS.map(e => e.id),
      segredos: SEGREDOS_DADOS.map(s => s.id),
      estrelas: Array.from({ length: 100 }, (_, i) => i).filter(i => !faltam.has(i)),
      amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: id === 'lua' ? { total: 3 } : {} }])),
      poderes: ['faro', 'brasa', 'gelo', 'mergulho', 'canto', 'rajada', 'lua'],
      mapa: paraBase64(new Uint8Array(BYTES_NEVOA).fill(255)),
      tempoDeJogo: 17640,
    };

    const json = serializar(salvoPreFaseA);
    const res = carregar(json);
    expect(res.ok).toBe(true);
    expect(res.estado.dragao.nome).toBe('LUZ DA NOITE');
    expect(res.estado.dragao.idade).toBe('adulto');
    expect(res.estado.dragao.enfeiteUsado).toBe('asas-arco-iris');
    expect(res.estado.estrelas).toHaveLength(91);
    expect(Object.keys(res.estado.caderno)).toHaveLength(96);
    expect(res.estado.segredos).toHaveLength(24);
    expect(res.estado.poderes).toHaveLength(7);

    const d = montarDragao({
      especie: 'elis',
      idade: 1,
      cores: res.estado.dragao.cores,
    });
    aplicarEnfeiteDragao(d, res.estado.dragao.enfeiteUsado);
    aplicarPose(d, 'voando', 0.97, { inclinacao: -0.12 });
    expect(d.partes.pele).toBeTruthy();
    descartarDragao(d);
  });
});

import { describe, expect, it } from 'vitest';
import { MAPA, NO_GARAGEM, NO_PARQUE, obterNo } from '../rael/passeio-na-cidade/mapa.js';
import {
  TEMPO_INATIVIDADE_AJUDA,
  TEMPO_INATIVIDADE_FALA,
  avancarPasseio,
  criarPasseio,
  linhaDoSemaforo,
  pularParaMissao,
} from '../rael/passeio-na-cidade/jogo.js';
import { aneisDaMissao, posicaoMundialDoBandido } from '../rael/passeio-na-cidade/chegada.js';
import { diferencaAngular } from '../rael/passeio-na-cidade/direcao.js';
import { DODOIS } from '../rael/passeio-na-cidade/missoes/socorro.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

function simularPassos(estadoInicial, passos, dt = 0.05, entradaFn = () => ({})) {
  let est = estadoInicial;
  const eventos = [];
  for (let i = 0; i < passos; i += 1) {
    const res = avancarPasseio(est, dt, entradaFn(i, est), MAPA);
    est = res.estado;
    eventos.push(...res.eventos);
  }
  return { estado: est, eventos };
}

/** Dirige o veículo no modo livre até um ponto `(tx, tz)` usando entrada real de teclas (`frente/esquerda/direita`). */
function dirigirAte(estadoInicial, tx, tz, { maxSegundos = 25, pararAoEncaixar = true } = {}) {
  let est = estadoInicial;
  const eventos = [];
  const passos = Math.round(maxSegundos / 0.05);
  for (let i = 0; i < passos; i += 1) {
    if (pararAoEncaixar && est.carro?.encaixe) {
      // Deixa o encaixe terminar sozinho sem dirigir em cima.
      const res = avancarPasseio(est, 0.05, {}, MAPA);
      est = res.estado;
      eventos.push(...res.eventos);
      if (!est.carro?.encaixe) break;
      continue;
    }
    const dx = tx - est.carro.x;
    const dz = tz - est.carro.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.7 && !pararAoEncaixar) break;

    const rumoDesejado = Math.atan2(-dx, -dz);
    const diff = diferencaAngular(est.carro.rumo, rumoDesejado);
    const entrada = {
      direcaoLivre: {
        frente: Math.abs(diff) < 1.3 || dist > 2.5,
        tras: false,
        esquerda: diff > 0.08,
        direita: diff < -0.08,
      },
    };
    const res = avancarPasseio(est, 0.05, entrada, MAPA);
    est = res.estado;
    eventos.push(...res.eventos);
    if (pararAoEncaixar && !est.carro?.encaixe && eventos.some(e => e.tipo === 'paradaNoAlvo' || e.tipo === 'chegouNoParque')) {
      break;
    }
  }
  return { estado: est, eventos };
}

describe('Passeio na Cidade — integração completa da Fase B na direção livre', () => {
  it('cumpre passeio completo com carrinho (casa, balão, loja, levar, passageiro, chave, ponte, portão, parque, garagem)', () => {
    let est = criarPasseio({
      nivel: 'longo',
      direcao: 'livre',
      missoes: [
        { tipo: 'balao', cor: 'vermelho' },
        { tipo: 'casa', numero: 1 },
        { tipo: 'loja' },
        { tipo: 'levar', origem: 'loja' },
        { tipo: 'passageiro' },
        { tipo: 'chave' },
        { tipo: 'ponte' },
        { tipo: 'portao' },
        { tipo: 'pulos', brincadeira: 'pulos', quantidade: 3 },
        { tipo: 'garagem' },
      ],
      sortear: geradorComSemente(77),
    });

    // 1. Balão vermelho: posiciona na mesma rua e dirige até o anel
    const alvoBalao = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: alvoBalao.x - 4, z: alvoBalao.z, rumo: -Math.PI / 2 } };
    const rBalao = dirigirAte(est, alvoBalao.x, alvoBalao.z);
    est = rBalao.estado;
    expect(est.indiceMissao).toBe(1);
    expect(est.baloesNoCarro).toContain('vermelho');

    // 2. Casa 1: erra na casa 2 parando dentro, depois acerta na casa 1
    const anelCasa2 = aneisDaMissao(est, MAPA).find(a => a.alvo.numero === 2);
    const rErro = simularPassos(
      { ...est, carro: { ...est.carro, x: anelCasa2.x, z: anelCasa2.z, velocidade: 0, rumo: Math.PI } },
      2,
    );
    expect(rErro.eventos.some(e => e.tipo === 'alvoErrado')).toBe(true);
    est = rErro.estado;
    expect(est.tentativas).toBe(1);

    const anelCasa1 = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: anelCasa1.x - 5, z: anelCasa1.z, rumo: -Math.PI / 2 } };
    const rCasa1 = dirigirAte(est, anelCasa1.x, anelCasa1.z);
    est = rCasa1.estado;
    expect(est.indiceMissao).toBe(2);
    expect(est.tentativas).toBe(0);

    // 3. Loja -> Levar
    const anelLoja = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: anelLoja.x - 4, z: anelLoja.z, rumo: -Math.PI / 2 } };
    est = dirigirAte(est, anelLoja.x, anelLoja.z).estado;
    expect(est.indiceMissao).toBe(3);
    expect(est.itens.length).toBeGreaterThan(0);

    const anelEntrega = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: anelEntrega.x - 4, z: anelEntrega.z, rumo: -Math.PI / 2 } };
    est = dirigirAte(est, anelEntrega.x, anelEntrega.z).estado;
    expect(est.indiceMissao).toBe(4);

    // 4. Passageiro (ponto -> loja destino)
    const anelPonto = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: anelPonto.x, z: anelPonto.z - 4, rumo: Math.PI } };
    est = dirigirAte(est, anelPonto.x, anelPonto.z).estado;
    expect(est.passageiro).toBeTruthy();
    const anelDest = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: anelDest.x - 4, z: anelDest.z, rumo: -Math.PI / 2 } };
    est = dirigirAte(est, anelDest.x, anelDest.z).estado;
    expect(est.indiceMissao).toBe(5);
    expect(est.passageiro).toBeNull();

    // 5. Chave
    const anelChave = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: anelChave.x - 4, z: anelChave.z, rumo: -Math.PI / 2 } };
    est = dirigirAte(est, anelChave.x, anelChave.z).estado;
    expect(est.portao.comChave).toBe(true);
    expect(est.indiceMissao).toBe(6);

    // 6. Ponte (vai até a cabeceira e toca na alavanca)
    est = { ...est, carro: { ...est.carro, x: -1.1, z: MAPA.rio.norte - 3.5, rumo: Math.PI } };
    const rPonte = simularPassos(est, 30, 0.05, i => (i === 0 ? { tocou: 'alavanca' } : {}));
    est = rPonte.estado;
    expect(est.ponte.baixa).toBe(true);
    expect(est.indiceMissao).toBe(7);

    // 7. Portão (atravessa a ponte com a chave, portão abre sozinho)
    const rPortao = simularPassos(est, 65, 0.05, () => ({ direcaoLivre: { frente: true } }));
    est = rPortao.estado;
    expect(est.portao.aberto).toBe(true);
    expect(est.indiceMissao).toBe(8);

    // 8. Parque do Dino (entra no anel do parque, faz os 3 pulos e libera a direção)
    const anelParque = aneisDaMissao(est, MAPA).find(a => a.certo);
    est = { ...est, carro: { ...est.carro, x: -1.1, z: anelParque.z - 3.5, rumo: Math.PI } };
    const rParque = dirigirAte(est, anelParque.x, anelParque.z);
    est = rParque.estado;
    expect(est.carro.no).toBe(NO_PARQUE);
    expect(est.brincadeira?.ativo).toBe(true);

    for (const bloco of [1, 2, 3]) {
      est = simularPassos(est, 60, 0.05, i => (i === 0 ? { tocou: `bloco-${bloco}` } : {})).estado;
    }
    expect(est.indiceMissao).toBe(9);
    expect(est.carro.no).toBeNull();

    // 9. Garagem -> passeio concluído!
    const noGaragem = obterNo(NO_GARAGEM, MAPA);
    const rGaragem = dirigirAte(est, noGaragem.x, noGaragem.z);
    est = rGaragem.estado;
    expect(est.concluido).toBe(true);
    expect(rGaragem.eventos.some(e => e.tipo === 'passeioConcluido')).toBe(true);
  });

  it('cumpre missões de proximidade (lama, lava-rápido, estrelas) na direção livre', () => {
    let est = criarPasseio({
      nivel: 'longo',
      direcao: 'livre',
      missoes: [{ tipo: 'lama' }, { tipo: 'lavaRapido' }, { tipo: 'estrelas' }, { tipo: 'garagem' }],
      sortear: geradorComSemente(5),
    });

    // Lama
    const poca = est.missoes[0].lugar;
    est = { ...est, carro: { ...est.carro, x: poca.x - 3, z: poca.z, rumo: -Math.PI / 2 } };
    est = simularPassos(est, 25, 0.05, () => ({ direcaoLivre: { frente: true } })).estado;
    expect(est.sujo).toBe(true);
    expect(est.indiceMissao).toBe(1);

    // Lava-rápido
    const lava = MAPA.lavaRapido;
    est = { ...est, carro: { ...est.carro, x: lava.x - 1.1, z: lava.z - 4, rumo: Math.PI } };
    est = simularPassos(est, 65, 0.05, () => ({ direcaoLivre: { frente: true } })).estado;
    expect(est.sujo).toBe(false);
    expect(est.indiceMissao).toBe(2);

    // Estrelas
    const pontosEstrelas = est.missoes[2].pontos;
    for (const pt of pontosEstrelas) {
      if (est.indiceMissao !== 2) break;
      est = { ...est, carro: { ...est.carro, x: pt.x - 1.0, z: pt.z, rumo: -Math.PI / 2 } };
      est = simularPassos(est, 12, 0.05, () => ({ direcaoLivre: { frente: true } })).estado;
    }
    expect(est.indiceMissao).toBe(3);
  });

  it('cumpre plantões de bombeiros (incêndio), betoneira (obra e buraco) e tanque (combustível) na direção livre', () => {
    const simularAcao3Toques = (estBase) => {
      let e = estBase;
      for (let toque = 0; toque < 3; toque += 1) {
        e = simularPassos(e, 25, 0.05, i => (i === 0 ? { acaoToque: true } : {})).estado;
      }
      return e;
    };

    // Bombeiros
    let bomb = pularParaMissao(
      criarPasseio({ nivel: 'curto', veiculo: 'bombeiros', direcao: 'livre', sortear: geradorComSemente(11) }),
      'incendio',
      MAPA,
    );
    const anelFogo = aneisDaMissao(bomb, MAPA).find(a => a.certo);
    bomb = { ...bomb, carro: { ...bomb.carro, x: anelFogo.x - 5.5, z: anelFogo.z, rumo: -Math.PI / 2 } };
    bomb = dirigirAte(bomb, anelFogo.x, anelFogo.z).estado;
    expect(bomb.acao?.acao).toBe('agua');
    bomb = simularAcao3Toques(bomb);
    expect(bomb.feitos.incendios).toBe(1);

    // Betoneira (obra e buraco)
    let bet = criarPasseio({ nivel: 'curto', veiculo: 'betoneira', direcao: 'livre', sortear: geradorComSemente(14) });
    const anelObra = aneisDaMissao(bet, MAPA).find(a => a.certo);
    bet = { ...bet, carro: { ...bet.carro, x: anelObra.x - 4.5, z: anelObra.z, rumo: -Math.PI / 2 } };
    bet = dirigirAte(bet, anelObra.x, anelObra.z).estado;
    expect(bet.acao?.acao).toBe('cimento');
    bet = simularAcao3Toques(bet);
    expect(bet.feitos.obras).toBe(1);

    const anelBuraco = aneisDaMissao(bet, MAPA).find(a => a.certo);
    bet = { ...bet, carro: { ...bet.carro, x: anelBuraco.x - 5.5, z: anelBuraco.z, rumo: -Math.PI / 2 } };
    bet = dirigirAte(bet, anelBuraco.x, anelBuraco.z).estado;
    expect(bet.acao?.acao).toBe('cimento');
    bet = simularAcao3Toques(bet);
    expect(bet.feitos.buracos).toBe(1);

    // Tanque
    let tan = criarPasseio({ nivel: 'curto', veiculo: 'tanque', direcao: 'livre', sortear: geradorComSemente(21) });
    const anelTan = aneisDaMissao(tan, MAPA).find(a => a.certo);
    tan = { ...tan, carro: { ...tan.carro, x: anelTan.x - 6.5, z: anelTan.z, rumo: -Math.PI / 2 } };
    tan = dirigirAte(tan, anelTan.x, anelTan.z).estado;
    expect(tan.acao?.acao).toBe('combustivel');
    tan = simularAcao3Toques(tan);
    expect(tan.feitos.abastecidos).toBe(1);
  });

  it('cumpre plantão da ambulância (socorro: maca, hospital, consultório) e da polícia (bandido <= 4 m + bolo)', () => {
    // Ambulância
    let amb = criarPasseio({ nivel: 'curto', veiculo: 'ambulancia', direcao: 'livre', sortear: geradorComSemente(33) });
    const anelPaciente = aneisDaMissao(amb, MAPA).find(a => a.certo);
    amb = { ...amb, carro: { ...amb.carro, x: anelPaciente.x - 5.5, z: anelPaciente.z, rumo: -Math.PI / 2 } };
    amb = dirigirAte(amb, anelPaciente.x, anelPaciente.z).estado;
    expect(amb.socorro?.fase).toBe('maca');
    for (let t = 0; t < 3; t += 1) {
      amb = simularPassos(amb, 30, 0.05, i => (i === 0 ? { acaoToque: true } : {})).estado;
    }
    expect(amb.missoes[amb.indiceMissao].aBordo).toBe(true);

    const anelHosp = aneisDaMissao(amb, MAPA).find(a => a.certo);
    amb = { ...amb, carro: { ...amb.carro, x: anelHosp.x - 5.5, z: anelHosp.z, rumo: -Math.PI / 2 } };
    amb = dirigirAte(amb, anelHosp.x, anelHosp.z).estado;
    expect(amb.socorro?.fase).toBe('entregando');
    amb = simularPassos(amb, 60, 0.05).estado;
    expect(amb.socorro?.fase).toBe('consulta');
    const cuidadoCerto = DODOIS[amb.missoes[amb.indiceMissao].dodoi].cuidado;
    amb = simularPassos(amb, 80, 0.05, i => (i === 0 ? { cuidado: cuidadoCerto } : {})).estado;
    expect(amb.feitos.pacientes).toBe(1);

    // Polícia
    let pol = pularParaMissao(
      criarPasseio({ nivel: 'curto', veiculo: 'policia', direcao: 'livre', sortear: geradorComSemente(8) }),
      'bandido',
      MAPA,
    );
    pol = {
      ...pol,
      bandido: { ...pol.bandido, s: Math.min(pol.bandido.rota.comprimentoTotal - 1, 15) },
    };
    const posB = posicaoMundialDoBandido(pol.bandido, MAPA);
    pol = {
      ...pol,
      carro: {
        ...pol.carro,
        x: posB.x - posB.fx * 3.5,
        z: posB.z - posB.fz * 3.5,
        rumo: Math.atan2(-posB.fx, -posB.fz),
      },
    };
    const rPega = simularPassos(pol, 20, 0.05);
    pol = rPega.estado;
    expect(rPega.eventos.some(e => e.tipo === 'bandidoPego')).toBe(true);
    expect(pol.bandidoNoBanco).toBe(true);
    expect(pol.missoes[pol.indiceMissao].tipo).toBe('levar');
    expect(pol.missoes[pol.indiceMissao].item).toBe('bolo');

    // Entrega o bolo de volta na casa roubada
    const anelCasaBolo = aneisDaMissao(pol, MAPA).find(a => a.certo);
    const noA = obterNo(anelCasaBolo.alvo.aresta[0], MAPA);
    const dxB = anelCasaBolo.x - noA.x;
    const dzB = anelCasaBolo.z - noA.z;
    const distAB = Math.hypot(dxB, dzB) || 1;
    const recuo = Math.min(4, distAB * 0.5);
    pol = {
      ...pol,
      carro: {
        ...pol.carro,
        x: anelCasaBolo.x - (dxB / distAB) * recuo,
        z: anelCasaBolo.z - (dzB / distAB) * recuo,
        rumo: Math.atan2(-dxB, -dzB),
      },
    };
    pol = dirigirAte(pol, anelCasaBolo.x, anelCasaBolo.z).estado;
    expect(pol.bandidoNoBanco).toBe(false);
    expect(pol.missoes[pol.indiceMissao].tipo).toBe('garagem');
  });

  it('elogia parada voluntária no vermelho no nível longo e ativa ajuda após 12 s / 24 s de inatividade', () => {
    const linha = linhaDoSemaforo(MAPA, 'carro');
    let estLongo = criarPasseio({ nivel: 'longo', direcao: 'livre' });
    estLongo = {
      ...estLongo,
      carro: { ...estLongo.carro, x: linha.ponto.x, z: linha.ponto.z - 3.5, rumo: Math.PI, velocidade: 0 },
      semaforo: { cor: 'vermelho', tempo: 0, avisado: false, tempoAviso: 0, espera: null },
    };
    const rSinal = simularPassos(estLongo, 2);
    expect(rSinal.eventos.some(e => e.tipo === 'elogioSemaforo')).toBe(true);
    expect(rSinal.estado.semaforo.espera).toBeTruthy();

    const estParado = criarPasseio({ nivel: 'curto', direcao: 'livre', sortear: geradorComSemente(1) });
    const rInat12 = simularPassos(estParado, Math.round(TEMPO_INATIVIDADE_FALA / 0.05));
    expect(rInat12.eventos.some(e => e.tipo === 'inatividade')).toBe(true);
    const rInat24 = simularPassos(
      rInat12.estado,
      Math.round((TEMPO_INATIVIDADE_AJUDA - TEMPO_INATIVIDADE_FALA) / 0.05),
    );
    expect(rInat24.estado.ajudaVisivel).toBe(true);
    expect(rInat24.eventos.some(e => e.tipo === 'mostrarAjuda' && e.motivo === 'inatividade')).toBe(true);
  });

  it('alterna todos os 6 veículos e níveis na direção livre sem contaminação de estado', () => {
    const veiculos = ['carro', 'bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia'];
    const esperados = {
      carro: new Set(['balao', 'casa', 'levar', 'loja', 'passageiro', 'estrelas', 'lama', 'lavaRapido']),
      bombeiros: new Set(['incendio']),
      policia: new Set(['bandido']),
      betoneira: new Set(['obra', 'buraco']),
      tanque: new Set(['combustivel']),
      ambulancia: new Set(['socorro']),
    };

    for (const veiculo of veiculos) {
      for (const nivel of ['curto', 'medio', 'longo']) {
        const est = criarPasseio({
          nivel,
          veiculo,
          direcao: 'livre',
          sortear: geradorComSemente(19),
        });
        expect(est.direcao).toBe('livre');
        expect(est.veiculo).toBe(veiculo);
        const primeira = est.missoes[0];
        expect(esperados[veiculo].has(primeira.tipo), `${veiculo}/${nivel} gerou ${primeira.tipo}`).toBe(true);

        const r = simularPassos(est, 10, 0.05, () => ({ direcaoLivre: { frente: true } }));
        expect(r.estado.carro.x).toBeTypeOf('number');
        expect(Number.isNaN(r.estado.carro.x)).toBe(false);
        expect(Number.isNaN(r.estado.carro.z)).toBe(false);
        const aneis = aneisDaMissao(r.estado, MAPA);
        const semAnel = new Set(['bandido', 'lama', 'lavaRapido', 'estrelas', 'ponte', 'portao']);
        if (!semAnel.has(primeira.tipo)) {
          expect(aneis.some(a => a.certo), `${veiculo}/${nivel}/${primeira.tipo} sem anel certo`).toBe(true);
        } else {
          expect(aneis).toHaveLength(0);
          if (veiculo === 'policia') {
            expect(posicaoMundialDoBandido(r.estado.bandido || primeira.bandidoInicial, MAPA)).toBeTruthy();
          }
        }
      }
    }
  });
});

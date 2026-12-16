import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { linhaDoSemaforo } from '../rael/passeio-na-cidade/jogo.js';
import {
  BATIDAS_PARA_AVISO,
  FATOR_GRAMA,
  TEMPO_PRESO_DESATOLAR,
  VELOCIDADE_LIVRE_POR_NIVEL,
  VELOCIDADE_RE,
  ajudasDoNivel,
  circulosDoVeiculo,
  criarEstadoDirecao,
  diferencaAngular,
  passoDaDirecao,
} from '../rael/passeio-na-cidade/direcao.js';
import { frenteDoVeiculo } from '../rael/passeio-na-cidade/veiculos.js';

function simular(estadoInicial, entradaFn, segundos, contexto = {}) {
  let est = estadoInicial;
  const eventos = [];
  const passos = Math.round(segundos / 0.05);
  for (let i = 0; i < passos; i += 1) {
    const entrada = typeof entradaFn === 'function' ? entradaFn(i, est) : entradaFn;
    const res = passoDaDirecao(est, entrada, 0.05, contexto);
    est = res.estado;
    eventos.push(...res.eventos);
  }
  return { estado: est, eventos };
}

describe('Passeio na Cidade — direção livre e ajudas (Etapas A1 e A5)', () => {
  it('acelera até o máximo do nível, freia forte e dá ré devagar; volante só vira andando', () => {
    const inicio = criarEstadoDirecao(MAPA, { x: 0, z: -22, rumo: -Math.PI / 2 });

    // Parado, segurar esquerda não gira o rumo
    const parado = passoDaDirecao(inicio, { esquerda: true }, 0.2, { nivel: 'longo', aceleradorAuto: 'manual' }).estado;
    expect(parado.rumo).toBeCloseTo(inicio.rumo, 5);

    // No longo (manual): segurar frente acelera até 9 m/s
    const aposAcel = simular(inicio, { frente: true }, 2.5, { nivel: 'longo' }).estado;
    expect(aposAcel.velocidade).toBeCloseTo(VELOCIDADE_LIVRE_POR_NIVEL.longo, 1);

    // Soltar e segurar tras freia forte e depois engata ré até -2.5 m/s
    const freando = simular(aposAcel, { tras: true }, 0.6, { nivel: 'longo' }).estado;
    expect(freando.velocidade).toBeLessThan(aposAcel.velocidade);

    const emRe = simular(inicio, { tras: true }, 2.0, { nivel: 'longo' }).estado;
    expect(emRe.velocidade).toBeCloseTo(-VELOCIDADE_RE, 1);
  });

  it('padrão em todos os níveis: só anda segurando ↑ e, soltando, para em menos de 1 s', () => {
    const inicio = criarEstadoDirecao(MAPA, { x: -1.1, z: -38, rumo: Math.PI });
    for (const nivel of ['curto', 'medio', 'longo', 'livre']) {
      expect(ajudasDoNivel(nivel).aceleradorAuto, nivel).toBe(false);
    }

    // Um toque em ↑ (sem segurar) quase não tira o carro do lugar.
    let res = passoDaDirecao(inicio, { toqueFrente: true, frente: true }, 0.05, { nivel: 'curto' });
    expect(res.estado.marchaAuto).toBe(false);
    res = simular(res.estado, {}, 1.0, { nivel: 'curto' });
    expect(res.estado.velocidade).toBe(0);
    expect(Math.abs(res.estado.z - inicio.z)).toBeLessThan(0.1);

    // Segurando, chega a 7 m/s; soltando, para em menos de 1 s e menos de 3,5 m.
    res = simular(inicio, { frente: true }, 2.0, { nivel: 'curto' });
    expect(res.estado.velocidade).toBeCloseTo(VELOCIDADE_LIVRE_POR_NIVEL.curto, 1);
    const zSoltou = res.estado.z;
    res = simular(res.estado, {}, 1.0, { nivel: 'curto' });
    expect(res.estado.velocidade).toBe(0);
    expect(res.estado.z - zSoltou).toBeLessThan(3.5);
  });

  it('acelerador automático (opção do adulto): 1 toque em ↑ anda sozinho; 1 toque em ↓ para; segurar ↓ parado dá ré', () => {
    const inicio = criarEstadoDirecao(MAPA, { x: -1.1, z: -38, rumo: Math.PI });
    const ctx = { nivel: 'curto', aceleradorAuto: 'auto' };
    expect(ajudasDoNivel('curto', { aceleradorAuto: 'auto' }).aceleradorAuto).toBe(true);

    // 1 toque em ↑ liga marchaAuto
    let res = passoDaDirecao(inicio, { toqueFrente: true, frente: true }, 0.05, ctx);
    expect(res.estado.marchaAuto).toBe(true);

    // Solta ↑ e continua andando até velocidade máxima do curto (7 m/s)
    res = simular(res.estado, {}, 2.0, ctx);
    expect(res.estado.velocidade).toBeCloseTo(VELOCIDADE_LIVRE_POR_NIVEL.curto, 1);

    // 1 toque em ↓ desliga marchaAuto e freia até parar
    res = passoDaDirecao(res.estado, { toqueTras: true, tras: true }, 0.05, ctx);
    expect(res.estado.marchaAuto).toBe(false);
    res = simular(res.estado, {}, 2.5, ctx);
    expect(res.estado.velocidade).toBeCloseTo(0, 2);

    // Parado, segurar ↓ dá ré
    res = simular(res.estado, { tras: true }, 1.5, ctx);
    expect(res.estado.velocidade).toBeLessThan(-1.5);
  });

  it('reduz velocidade máxima a 60% na grama e emite evento meioFio ao subir na calçada', () => {
    // Começa na grama aberta do parque ao sul (sem árvores no caminho)
    const naGrama = criarEstadoDirecao(MAPA, { x: -36, z: 38, rumo: -Math.PI / 2 });
    const apos = simular(naGrama, { frente: true }, 2.5, { nivel: 'curto' }).estado;
    expect(apos.superficie).toBe('grama');
    expect(apos.velocidade).toBeCloseTo(VELOCIDADE_LIVRE_POR_NIVEL.curto * FATOR_GRAMA, 1);

    // Sai da rua z = 0 para a calçada da quadra 2,2 (sem árvores na frente)
    const naRua = criarEstadoDirecao(MAPA, { x: 10, z: 1.1, rumo: Math.PI });
    const subiu = simular(naRua, { frente: true }, 1.2, { nivel: 'longo' });
    expect(subiu.eventos.some(e => e.tipo === 'meioFio')).toBe(true);
  });

  it('Ajuda 1: volante que endireita alinha rumo < 25° com a rua e puxa para a faixa da direita (curto/médio; desligada no longo)', () => {
    const torto = criarEstadoDirecao(MAPA, { x: -0.2, z: -38, rumo: Math.PI - 0.25 });

    const curto = simular(torto, { frente: true }, 2.2, { nivel: 'curto' }).estado;
    expect(Math.abs(diferencaAngular(curto.rumo, Math.PI))).toBeLessThan(0.05);
    expect(curto.x).toBeCloseTo(-1.1, 1);

    const longo = simular(torto, { frente: true }, 1.0, { nivel: 'longo' }).estado;
    expect(Math.abs(diferencaAngular(longo.rumo, Math.PI))).toBeGreaterThan(0.2);
  });

  it('Ajuda 2: curva redondinha completa arco de 90° no cruzamento no curto e não ativa no médio/longo', () => {
    const chegando = criarEstadoDirecao(MAPA, { x: -1.1, z: -26, rumo: Math.PI });
    // Segura esquerda chegando no cruzamento (0, -22) para virar ao leste (rumo = -π/2)
    const curto = simular(chegando, { frente: true, esquerda: true }, 2.4, { nivel: 'curto' }).estado;
    expect(Math.abs(diferencaAngular(curto.rumo, -Math.PI / 2))).toBeLessThan(0.15);

    // No médio, segurar esquerda apenas por 0.35 s perto do cruzamento não completa a curva sozinho
    const medio = simular(
      chegando,
      i => (i < 7 ? { frente: true, esquerda: true } : { frente: true }),
      2.0,
      { nivel: 'medio' },
    ).estado;
    expect(Math.abs(diferencaAngular(medio.rumo, -Math.PI / 2))).toBeGreaterThan(0.4);
  });

  it('Ajuda 3: para automaticamente no sinal vermelho no curto/médio e ignora no longo', () => {
    const linha = linhaDoSemaforo(MAPA, 'carro');
    const inicio = criarEstadoDirecao(MAPA, { x: -1.1, z: -12, rumo: Math.PI });
    const ctx = {
      nivel: 'curto',
      semaforo: { cor: 'vermelho', tempo: 0, espera: null },
      linhaSemaforo: linha,
    };

    const curto = simular(inicio, { frente: true }, 2.5, ctx);
    expect(curto.estado.paradoNoSinal).toBe(true);
    expect(curto.estado.velocidade).toBe(0);
    expect(curto.estado.z).toBeLessThanOrEqual(linha.ponto.z + 0.1);
    expect(curto.eventos.some(e => e.tipo === 'semaforoAproximando')).toBe(true);

    // No longo, passa direto mesmo vermelho
    const longo = simular(inicio, { frente: true }, 2.5, { ...ctx, nivel: 'longo' }).estado;
    expect(longo.paradoNoSinal).toBe(false);
    expect(longo.z).toBeGreaterThan(linha.ponto.z + 2);
  });

  it('Ajuda 5: freio de segurança para antes de bater em obstáculo vivo', () => {
    const inicio = criarEstadoDirecao(MAPA, { x: -1.1, z: -38, rumo: Math.PI });
    const dinoNaFrente = [{ x: -1.1, z: -28, raio: 0.7 }];
    const res = simular(inicio, { frente: true }, 3.0, {
      nivel: 'longo',
      obstaculosVivos: dinoNaFrente,
    });
    const dist = Math.hypot(res.estado.x - (-1.1), res.estado.z - (-28));
    expect(res.estado.velocidade).toBeCloseTo(0, 1);
    expect(dist).toBeGreaterThan(1.0 + 0.7); // nunca encosta no obstáculo
  });

  it('Ajuda 6 e paredes macias: 3 batidas emitem avisoBatidas e 3 s preso ativa voltar para rua', () => {
    // De frente para a parede da casa 5 em (-10.5, 4.1) vindo de z = 0
    const frenteCasa = criarEstadoDirecao(MAPA, { x: -10.5, z: 1.5, rumo: Math.PI });
    const eventosTotais = [];
    let est = frenteCasa;

    // Simula 3 batidas separadas pelo cooldown de 0.65 s
    for (let b = 0; b < BATIDAS_PARA_AVISO; b += 1) {
      const recuo = simular({ ...est, z: 1.0, velocidade: 5, cooldownBatida: 0 }, { frente: true }, 0.8, { nivel: 'longo' });
      est = recuo.estado;
      eventosTotais.push(...recuo.eventos);
    }
    expect(eventosTotais.filter(e => e.tipo === 'colisaoMacia').length).toBeGreaterThanOrEqual(3);
    expect(eventosTotais.some(e => e.tipo === 'avisoBatidas')).toBe(true);

    // Ficar preso por > TEMPO_PRESO_DESATOLAR segurando frente contra parede
    const encostado = criarEstadoDirecao(MAPA, { x: -10.5, z: 3.0, rumo: Math.PI });
    const presoRes = simular(encostado, { frente: true }, TEMPO_PRESO_DESATOLAR + 0.4, { nivel: 'curto' });
    expect(presoRes.estado.preso).toBe(true);

    // Clicar em "Voltar para a rua" solta o carro na rua mais próxima e limpa preso
    const solto = passoDaDirecao(presoRes.estado, { desatolar: true }, 0.05, { nivel: 'curto' });
    expect(solto.estado.preso).toBe(false);
    expect(solto.eventos.some(e => e.tipo === 'voltouParaRua')).toBe(true);
  });
});

describe('Passeio na Cidade — veículos compridos não entram nas paredes (revisão da P20)', () => {
  it('o carrinho segue com um círculo só; os compridos ganham frente e traseira', () => {
    expect(circulosDoVeiculo('carro')).toEqual([0]);
    expect(circulosDoVeiculo('policia')).toEqual([0]);
    expect(circulosDoVeiculo('bombeiros')).toHaveLength(3);
    expect(Math.max(...circulosDoVeiculo('ambulancia'))).toBeCloseTo(2.53 - 1.56, 5);
    expect(Math.min(...circulosDoVeiculo('betoneira'))).toBeCloseTo(-(3.09 - 1.56), 5);
  });

  it('de frente para a casa, o bico de cada veículo para no mesmo lugar que o do carrinho', () => {
    const bicoParado = veiculo => {
      const inicio = criarEstadoDirecao(MAPA, { x: -10.5, z: -1.5, rumo: Math.PI });
      const { estado } = simular(inicio, { frente: true }, 2.5, { nivel: 'longo', veiculo });
      expect(estado.velocidade).toBeCloseTo(0, 1);
      return estado.z + frenteDoVeiculo(veiculo);
    };
    const bicoDoCarro = bicoParado('carro');
    for (const veiculo of ['bombeiros', 'ambulancia', 'familia', 'betoneira', 'tanque']) {
      expect(Math.abs(bicoParado(veiculo) - bicoDoCarro), veiculo).toBeLessThan(0.1);
    }
  });

  it('o freio de segurança segura o caminhão pelo bico, como segura o carrinho', () => {
    const obstaculo = [{ x: -1.1, z: -28, raio: 0.7 }];
    const folgaDoBico = veiculo => {
      const inicio = criarEstadoDirecao(MAPA, { x: -1.1, z: -10, rumo: 0 });
      const { estado } = simular(inicio, { frente: true }, 5, {
        nivel: 'longo', veiculo, obstaculosVivos: obstaculo,
      });
      expect(estado.velocidade).toBeCloseTo(0, 1);
      return (estado.z - frenteDoVeiculo(veiculo)) - (-28);
    };
    const doCarro = folgaDoBico('carro');
    for (const veiculo of ['bombeiros', 'ambulancia', 'betoneira']) {
      expect(folgaDoBico(veiculo), veiculo).toBeGreaterThan(doCarro - 0.15);
    }
  });
});

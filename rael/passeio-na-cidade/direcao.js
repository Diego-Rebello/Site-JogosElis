/**
 * direcao.js — física arcade de direção livre (modelo bicicleta), acelerador
 * automático, ajudas por nível, colisão macia com deslize e detecção de preso.
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { FOLGA_DAS_PONTES_FIXAS, MAPA, obterNo, saidasDoNo } from './mapa.js';
import {
  RAIO_CARRO,
  criarMundoDeColisao,
  pontoDeRuaMaisPerto,
  resolverColisao,
} from './colisao.js';
import { frenteDoVeiculo, traseiraDoVeiculo } from './veiculos.js';

export const PASSO_DIRECAO = 0.05;
export const VELOCIDADE_LIVRE_POR_NIVEL = Object.freeze({
  curto: 7.0,
  medio: 8.0,
  longo: 9.0,
  livre: 7.0,
});
export const VELOCIDADE_RE = 2.5;
export const ENTRE_EIXOS = 2.2;
export const VOLANTE_MAX = 0.62;
export const VELOCIDADE_VOLANTE = 3.2;
export const RETORNO_VOLANTE = 5.0;
export const ACELERACAO = 5.0;
export const FREIO = 12.0;
// Soltando ↑, o carro para em menos de 1 s (de 7 m/s, uns 3 m): só anda quem segura a seta.
export const ATRITO_ROLAMENTO = 8.0;
export const FATOR_GRAMA = 0.6;
export const ANGULO_ALINHAR_RUA = (25 * Math.PI) / 180;
export const DISTANCIA_FREIO_SEGURANCA = 1.5;
export const TEMPO_PRESO_DESATOLAR = 3.0;
export const BATIDAS_PARA_AVISO = 3;

const RUMOS_CARDEAIS = Object.freeze([
  Object.freeze({ direcao: 'norte', seta: 'baixo', fx: 0, fz: -1, rumo: 0 }),
  Object.freeze({ direcao: 'sul', seta: 'cima', fx: 0, fz: 1, rumo: Math.PI }),
  Object.freeze({ direcao: 'leste', seta: 'esquerda', fx: 1, fz: 0, rumo: -Math.PI / 2 }),
  Object.freeze({ direcao: 'oeste', seta: 'direita', fx: -1, fz: 0, rumo: Math.PI / 2 }),
]);

/** Normaliza um ângulo em radianos para o intervalo (-π, π]. */
export function normalizarAngulo(angulo) {
  let a = angulo;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a === -0 ? 0 : a;
}

/** Menor diferença angular assinada de `de` até `para` em (-π, π]. */
export function diferencaAngular(de, para) {
  return normalizarAngulo(para - de);
}

function aproximar(atual, alvo, passo) {
  if (atual < alvo) return Math.min(alvo, atual + passo);
  if (atual > alvo) return Math.max(alvo, atual - passo);
  return alvo;
}

/**
 * Ajudas ativas na direção livre por nível (D3 / D3b da proposta P20):
 * - curto / livre: todas ligadas;
 * - médio: sem curva redondinha;
 * - longo: só paredes macias, freio de segurança e desatolar.
 * Acelerador (D3b, decidido pelo Diego em 2026-12-15): em todos os níveis o carro só anda
 * segurando ↑. O automático (um toque anda, outro para) fica só como opção do adulto.
 */
export function ajudasDoNivel(nivel = 'curto', { aceleradorAuto = 'padrao' } = {}) {
  const base = nivel === 'longo'
    ? {
        alinharVolante: false,
        curvaRedondinha: false,
        pararNoVermelho: false,
        paredesMacias: true,
        freioSeguranca: true,
        desatolar: true,
        aceleradorAuto: false,
      }
    : (nivel === 'medio'
      ? {
          alinharVolante: true,
          curvaRedondinha: false,
          pararNoVermelho: true,
          paredesMacias: true,
          freioSeguranca: true,
          desatolar: true,
          aceleradorAuto: false,
        }
      : {
          alinharVolante: true,
          curvaRedondinha: true,
          pararNoVermelho: true,
          paredesMacias: true,
          freioSeguranca: true,
          desatolar: true,
          aceleradorAuto: false,
        });

  if (aceleradorAuto === 'auto') base.aceleradorAuto = true;
  else if (aceleradorAuto === 'manual') base.aceleradorAuto = false;
  return Object.freeze(base);
}

/** Classifica a superfície sob `(x, z)`: `'rua'`, `'calcada'` ou `'grama'`. */
export function superficieNoPonto(x, z, mapa = MAPA) {
  const meiaRua = mapa.meiaRua ?? 2.2;
  const zRioNorte = mapa.rio?.norte ?? 12;
  const zRioSul = mapa.rio?.sul ?? 17;

  if (z <= zRioNorte) {
    if (mapa.ruasX?.some(rx => Math.abs(x - rx) <= meiaRua)) return 'rua';
    if (mapa.ruasZ?.some(rz => Math.abs(z - rz) <= meiaRua)) return 'rua';
    for (const q of mapa.quadras || []) {
      const { calcada: c, lote: l } = q;
      if (x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1) return 'grama';
      if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1) return 'calcada';
    }
    return 'grama';
  }

  if (z > zRioNorte && z < zRioSul) {
    if (mapa.ponte && Math.abs(x - mapa.ponte.x) <= meiaRua) return 'rua';
    if ((mapa.pontesFixas || []).some(p => Math.abs(x - p.x) <= meiaRua)) return 'rua';
    if ((mapa.pontesFixas || []).some(p => Math.abs(x - p.x) <= meiaRua + FOLGA_DAS_PONTES_FIXAS)) return 'calcada';
    return 'grama';
  }

  // Ao sul do rio: rua de entrada do parque até a garagem
  if (mapa.ponte && mapa.parque && Math.abs(x - mapa.ponte.x) <= meiaRua
    && z <= zRioSul + (mapa.parque.ruaComprimento || 12)) {
    return 'rua';
  }
  // Ruas da cidade grande ao sul do rio (com a folga do cavalete nas pontas).
  for (const r of mapa.ruasSul || []) {
    if (r.x !== undefined) {
      if (Math.abs(x - r.x) <= meiaRua && z >= r.z0 - meiaRua && z <= r.z1 + 3.6) return 'rua';
    } else if (Math.abs(z - r.z) <= meiaRua && x >= r.x0 - 3.6 && x <= r.x1 + 3.6) {
      return 'rua';
    }
  }
  return 'grama';
}

/** Cria o estado inicial de direção livre na largada do mapa. */
export function criarEstadoDirecao(mapa = MAPA, { x, z, rumo } = {}) {
  return {
    x: x ?? mapa.carroInicial?.x ?? -1.1,
    z: z ?? mapa.carroInicial?.z ?? -7.5,
    rumo: normalizarAngulo(rumo ?? mapa.carroInicial?.rotacaoY ?? Math.PI),
    velocidade: 0,
    volante: 0,
    marchaAuto: false,
    taxaGiro: 0,
    curvaAssistida: null,
    aguardandoSoltarLado: null,
    tempoPreso: 0,
    preso: false,
    batidasSeguidas: 0,
    tempoSemBatida: 0,
    cooldownBatida: 0,
    cooldownMeioFio: 0,
    superficie: 'rua',
    odometroRoda: 0,
    encaixe: null,
  };
}

function detectarCurvaRedondinha(x, z, rumo, lado, mapa, { ponteBaixa, portaoAberto }) {
  const cardeal = RUMOS_CARDEAIS.find(c => Math.abs(diferencaAngular(rumo, c.rumo)) < ANGULO_ALINHAR_RUA);
  if (!cardeal) return null;

  const meiaRua = mapa.meiaRua ?? 2.2;
  const faixa = mapa.faixaDireita ?? 1.1;
  const vertical = cardeal.fz !== 0;

  // Confere que o carro está na rua correspondente ao eixo que está seguindo.
  const naRua = vertical
    ? (mapa.ruasX || []).some(rx => Math.abs(x - rx) <= meiaRua + 0.4)
    : (mapa.ruasZ || []).some(rz => Math.abs(z - rz) <= meiaRua + 0.4);
  if (!naRua) return null;

  const eixoAtual = vertical
    ? (mapa.ruasX || []).reduce((m, rx) => (Math.abs(rx - x) < Math.abs(m - x) ? rx : m))
    : (mapa.ruasZ || []).reduce((m, rz) => (Math.abs(rz - z) < Math.abs(m - z) ? rz : m));

  // Direção perpendicular desejada: esquerda = +90° (CCW no plano XZ em rumo), direita = -90°.
  const tx = lado === 'esquerda' ? cardeal.fz : -cardeal.fz;
  const tz = lado === 'esquerda' ? -cardeal.fx : cardeal.fx;
  const alvoCardeal = RUMOS_CARDEAIS.find(c => c.fx === tx && c.fz === tz);
  if (!alvoCardeal) return null;

  const candidatos = vertical ? (mapa.ruasZ || []) : (mapa.ruasX || []);
  let melhor = null;
  let melhorAvanco = Infinity;

  for (const c of candidatos) {
    const avanco = vertical ? (c - z) * cardeal.fz : (c - x) * cardeal.fx;
    if (avanco < -1.2 || avanco > 5.5) continue;
    const rx = vertical ? eixoAtual : c;
    const rz = vertical ? c : eixoAtual;
    const noId = `x${rx}z${rz}`;
    if (!obterNo(noId, mapa)) continue;
    const saida = saidasDoNo(noId, mapa)[alvoCardeal.seta];
    if (!saida) continue;
    if (saida.aresta?.ponte && !ponteBaixa) continue;
    if (saida.aresta?.portao && !portaoAberto) continue;
    if (avanco < melhorAvanco) {
      melhorAvanco = avanco;
      melhor = { rx, rz };
    }
  }

  if (!melhor) return null;

  // Faixa da direita da nova rua: lado direito de (tx, tz) é (-tz, tx).
  const faixaX = melhor.rx - tz * faixa;
  const faixaZ = melhor.rz + tx * faixa;
  return {
    direcao: lado,
    tx,
    tz,
    rumoAlvo: alvoCardeal.rumo,
    alvoX: faixaX,
    alvoZ: faixaZ,
    tempo: 0,
  };
}

function alinharNaRua(x, z, rumo, dt, mapa) {
  const meiaRua = mapa.meiaRua ?? 2.2;
  const faixa = mapa.faixaDireita ?? 1.1;

  // Procura uma rua X ou Z próxima cujo sentido combine (< 25°).
  let melhor = null;
  let melhorModulo = ANGULO_ALINHAR_RUA;

  for (const rx of mapa.ruasX || []) {
    if (Math.abs(x - rx) > meiaRua) continue;
    for (const c of RUMOS_CARDEAIS) {
      if (c.fx !== 0) continue;
      const diff = diferencaAngular(rumo, c.rumo);
      if (Math.abs(diff) < melhorModulo) {
        melhorModulo = Math.abs(diff);
        const centroFaixaX = rx - c.fz * faixa;
        melhor = { rumoAlvo: c.rumo, erroLateral: (x - centroFaixaX) * (-c.fz) };
      }
    }
  }

  for (const rz of mapa.ruasZ || []) {
    if (Math.abs(z - rz) > meiaRua) continue;
    for (const c of RUMOS_CARDEAIS) {
      if (c.fz !== 0) continue;
      const diff = diferencaAngular(rumo, c.rumo);
      if (Math.abs(diff) < melhorModulo) {
        melhorModulo = Math.abs(diff);
        const centroFaixaZ = rz + c.fx * faixa;
        melhor = { rumoAlvo: c.rumo, erroLateral: (z - centroFaixaZ) * c.fx };
      }
    }
  }

  if (!melhor) return rumo;

  // Puxa o rumo para o eixo da rua e suavemente para o centro da faixa da direita.
  const desvioFaixa = Math.max(-0.24, Math.min(0.24, melhor.erroLateral * 0.28));
  const rumoDesejado = normalizarAngulo(melhor.rumoAlvo + desvioFaixa);
  const diff = diferencaAngular(rumo, rumoDesejado);
  return normalizarAngulo(rumo + diff * (1 - Math.exp(-5.0 * dt)));
}

/**
 * Centros dos círculos de colisão ao longo do eixo do veículo (distância do centro, + à frente).
 * O carrinho é um círculo só, como sempre foi; os veículos mais compridos ganham um círculo na
 * frente e outro atrás, deslocados do quanto o bico e a traseira passam dos do carrinho. Assim o
 * bico do caminhão encosta na parede do mesmo jeito que o do carrinho, em vez de entrar nela.
 */
export function circulosDoVeiculo(veiculo = 'carro') {
  const frente = Math.max(0, frenteDoVeiculo(veiculo) - frenteDoVeiculo('carro'));
  const tras = Math.max(0, traseiraDoVeiculo(veiculo) - traseiraDoVeiculo('carro'));
  const offsets = [0];
  if (frente > 0.05) offsets.push(frente);
  if (tras > 0.05) offsets.push(-tras);
  return offsets;
}

/**
 * Resolve a colisão do veículo inteiro (vários círculos presos ao mesmo eixo, de rumo fixo):
 * empurra o centro até nenhum círculo ficar dentro de nada. Com um círculo só, é exatamente
 * `resolverColisao`.
 */
function resolverColisaoDoVeiculo(mundo, x, z, rumo, offsets, opcoes) {
  if (offsets.length === 1) return resolverColisao(mundo, x, z, RAIO_CARRO, opcoes);
  const fx = -Math.sin(rumo);
  const fz = -Math.cos(rumo);
  let px = x;
  let pz = z;
  let bateu = false;
  let sumNx = 0;
  let sumNz = 0;
  let maxPen = 0;
  let tipo = null;
  for (let iter = 0; iter < 3; iter += 1) {
    let moveu = false;
    for (const d of offsets) {
      const cx = px + fx * d;
      const cz = pz + fz * d;
      const col = resolverColisao(mundo, cx, cz, RAIO_CARRO, opcoes);
      if (!col.bateu) continue;
      const dx = col.x - cx;
      const dz = col.z - cz;
      const empurrao = Math.hypot(dx, dz);
      bateu = true;
      if (empurrao > 1e-6) {
        px += dx;
        pz += dz;
        moveu = true;
        sumNx += dx;
        sumNz += dz;
      } else {
        sumNx += col.normalX * col.profundidade;
        sumNz += col.normalZ * col.profundidade;
      }
      if (col.profundidade >= maxPen) {
        maxPen = col.profundidade;
        tipo = col.tipo;
      }
    }
    if (!moveu) break;
  }
  const norma = Math.hypot(sumNx, sumNz);
  return {
    x: px,
    z: pz,
    bateu,
    normalX: norma > 1e-6 ? sumNx / norma : 0,
    normalZ: norma > 1e-6 ? sumNz / norma : 0,
    profundidade: maxPen,
    tipo,
  };
}

function freioDeSegurancaAtivo(x, z, rumo, sinal, velocidade, obstaculosVivos, offsets = [0]) {
  if (!obstaculosVivos?.length || !sinal) return false;
  // Conta do círculo da ponta que vai na frente (o bico, ou a traseira na ré).
  const alcance = sinal > 0 ? Math.max(...offsets) : -Math.min(...offsets);
  const fx = -Math.sin(rumo) * sinal;
  const fz = -Math.cos(rumo) * sinal;
  const rx = Math.cos(rumo);
  const rz = -Math.sin(rumo);
  const distFreio = (velocidade * velocidade) / (2 * FREIO * 1.4);
  const margemFrente = Math.max(DISTANCIA_FREIO_SEGURANCA, distFreio + 0.4);

  for (const obs of obstaculosVivos) {
    if (!obs || !Number.isFinite(obs.x) || !Number.isFinite(obs.z)) continue;
    const dx = obs.x - x;
    const dz = obs.z - z;
    const frente = dx * fx + dz * fz;
    const lateral = Math.abs(dx * rx + dz * rz);
    const raioObs = obs.raio ?? 0.6;
    if (lateral < RAIO_CARRO + raioObs + 0.25 && frente > 0
      && frente <= alcance + RAIO_CARRO + raioObs + margemFrente) {
      return true;
    }
  }
  return false;
}

/**
 * Avança um passo da direção livre (com subpassos <= 0,05 s).
 * Devolve `{ estado, eventos }` sem mutar o estado recebido.
 */
export function passoDaDirecao(estadoBase, entrada = {}, dt = 0, contexto = {}) {
  const mapa = contexto.mapa || MAPA;
  const nivel = contexto.nivel || 'curto';
  const nivelAjudas = contexto.nivelAjudas || nivel;
  const ajudas = ajudasDoNivel(nivelAjudas, { aceleradorAuto: contexto.aceleradorAuto || 'padrao' });
  const veiculo = contexto.veiculo || 'carro';
  const ponteBaixa = contexto.ponteBaixa ?? true;
  const portaoAberto = contexto.portaoAberto ?? true;
  const fatorVelocidade = contexto.fatorVelocidade ?? 1;
  const mundo = criarMundoDeColisao(mapa);
  const eventos = [];

  const s = { ...estadoBase };

  if (entrada?.desatolar) {
    const volta = pontoDeRuaMaisPerto(s.x, s.z, s.rumo, mapa, { ponteBaixa, portaoAberto });
    s.x = volta.x;
    s.z = volta.z;
    s.rumo = volta.rumo;
    s.velocidade = 0;
    s.volante = 0;
    s.marchaAuto = false;
    s.taxaGiro = 0;
    s.curvaAssistida = null;
    s.aguardandoSoltarLado = null;
    s.tempoPreso = 0;
    s.preso = false;
    s.batidasSeguidas = 0;
    s.superficie = superficieNoPonto(s.x, s.z, mapa);
    eventos.push({ tipo: 'voltouParaRua', x: s.x, z: s.z });
    return { estado: s, eventos };
  }

  const dtTotal = Math.max(0, Math.min(Number(dt) || 0, 0.2));
  if (dtTotal <= 0) {
    return { estado: s, eventos };
  }

  const frente = Boolean(entrada?.frente);
  const tras = Boolean(entrada?.tras);
  const esquerda = Boolean(entrada?.esquerda);
  const direita = Boolean(entrada?.direita);
  const toqueFrente = Boolean(entrada?.toqueFrente);
  const toqueTras = Boolean(entrada?.toqueTras);

  if (s.aguardandoSoltarLado === 'esquerda' && !esquerda) s.aguardandoSoltarLado = null;
  if (s.aguardandoSoltarLado === 'direita' && !direita) s.aguardandoSoltarLado = null;

  if (ajudas.aceleradorAuto) {
    if (toqueFrente || (frente && s.velocidade >= -0.05)) {
      s.marchaAuto = true;
    }
    if (toqueTras && (s.marchaAuto || s.velocidade > 0.1)) {
      s.marchaAuto = false;
    }
    if (tras && s.marchaAuto) {
      s.marchaAuto = false;
    }
  } else {
    s.marchaAuto = false;
  }

  const passos = Math.max(1, Math.ceil(dtTotal / PASSO_DIRECAO));
  const h = dtTotal / passos;
  const vMaxNivel = VELOCIDADE_LIVRE_POR_NIVEL[nivel] ?? VELOCIDADE_LIVRE_POR_NIVEL.curto;
  const linha = contexto.linhaSemaforo || null;
  const semaforo = contexto.semaforo || null;
  const frenteCarro = frenteDoVeiculo(veiculo);
  const offsetsColisao = circulosDoVeiculo(veiculo);
  let avisouSinal = false;

  for (let i = 0; i < passos; i += 1) {
    s.cooldownBatida = Math.max(0, (s.cooldownBatida || 0) - h);
    s.cooldownMeioFio = Math.max(0, (s.cooldownMeioFio || 0) - h);

    const supAntes = s.superficie || superficieNoPonto(s.x, s.z, mapa);
    const vMax = vMaxNivel * (supAntes === 'grama' ? FATOR_GRAMA : 1) * fatorVelocidade;

    // 1. Semáforo (Ajuda #3)
    let bloqueadoNoSinal = false;
    let distSinal = Infinity;
    if (linha && semaforo) {
      const sinalFechado = semaforo.cor !== 'verde' || Boolean(semaforo.espera);
      const naFaixaSinal = Math.abs(s.x - linha.ponto.x) <= (mapa.meiaRua ?? 2.2) * 0.85
        && Math.abs(diferencaAngular(s.rumo, Math.PI)) < 0.6;
      if (sinalFechado && naFaixaSinal) {
        const zParada = linha.ponto.z - frenteCarro;
        distSinal = zParada - s.z;
        if (ajudas.pararNoVermelho) {
          if (distSinal >= -0.35 && distSinal <= 10.0 && (s.velocidade > 0.05 || s.paradoNoSinal || s.marchaAuto || frente)) {
            if (!avisouSinal) {
              avisouSinal = true;
              eventos.push({ tipo: 'semaforoAproximando', distancia: Math.max(0, distSinal) });
            }
            const distFreio = (s.velocidade * s.velocidade) / (2 * FREIO) + 0.18;
            if (distSinal <= distFreio || s.paradoNoSinal) {
              bloqueadoNoSinal = true;
              s.curvaAssistida = null;
            }
          }
        } else if (
          semaforo.cor === 'vermelho'
          && !semaforo.espera
          && !s.paradoNoSinal
          && distSinal >= -0.5
          && distSinal <= 5.5
          && Math.abs(s.velocidade) <= 0.15
          && !frente
          && !s.marchaAuto
        ) {
          // Nível longo: sem ajuda automática no sinal, mas elogia se ele mesmo parar!
          s.paradoNoSinal = true;
          bloqueadoNoSinal = true;
          eventos.push({ tipo: 'parouNoSinalVoluntario' });
        }
      }
    }

    // 2. Freio de segurança diante de obstáculos vivos (Ajuda #5)
    const sinalMovimento = Math.abs(s.velocidade) > 0.05
      ? Math.sign(s.velocidade)
      : (tras ? -1 : ((frente || s.marchaAuto) ? 1 : 0));
    const freioVivo = ajudas.freioSeguranca
      && freioDeSegurancaAtivo(
        s.x, s.z, s.rumo, sinalMovimento, s.velocidade, contexto.obstaculosVivos, offsetsColisao,
      );

    // 3. Aceleração, freio e ré
    if (bloqueadoNoSinal) {
      if (distSinal <= 0.12) {
        s.velocidade = 0;
        s.paradoNoSinal = true;
      } else {
        s.velocidade = Math.max(0, s.velocidade - FREIO * h);
        if (s.velocidade <= 0.05) {
          s.velocidade = 0;
          s.paradoNoSinal = true;
        }
      }
    } else {
      s.paradoNoSinal = false;
      if (freioVivo) {
        s.velocidade = aproximar(s.velocidade, 0, FREIO * 1.4 * h);
      } else if (tras) {
        if (s.velocidade > 0.05) {
          s.velocidade = Math.max(0, s.velocidade - FREIO * h);
        } else if (!ajudas.aceleradorAuto || !toqueTras || s.velocidade <= 0.05) {
          s.velocidade = Math.max(-VELOCIDADE_RE, s.velocidade - ACELERACAO * 0.7 * h);
        }
      } else if (frente || s.marchaAuto) {
        s.velocidade = Math.min(vMax, s.velocidade + ACELERACAO * h);
      } else {
        s.velocidade = aproximar(s.velocidade, 0, ATRITO_ROLAMENTO * h);
      }
    }

    // 4. Curva redondinha (Ajuda #2)
    const ladoPedido = (esquerda && !direita && s.aguardandoSoltarLado !== 'esquerda')
      ? 'esquerda'
      : ((direita && !esquerda && s.aguardandoSoltarLado !== 'direita') ? 'direita' : null);

    if (s.curvaAssistida) {
      if (tras || (ladoPedido && ladoPedido !== s.curvaAssistida.direcao)) {
        s.curvaAssistida = null;
      }
    } else if (
      ajudas.curvaRedondinha
      && ladoPedido
      && s.velocidade > 0.8
      && supAntes === 'rua'
    ) {
      s.curvaAssistida = detectarCurvaRedondinha(s.x, s.z, s.rumo, ladoPedido, mapa, {
        ponteBaixa,
        portaoAberto,
      });
    }

    // 5. Volante
    if (s.curvaAssistida) {
      s.curvaAssistida.tempo += h;
      const ca = s.curvaAssistida;
      // Ponto guia à frente na faixa alvo da nova rua
      const prog = (s.x - ca.alvoX) * ca.tx + (s.z - ca.alvoZ) * ca.tz;
      const guiaX = ca.alvoX + ca.tx * Math.max(1.5, prog + 3.2);
      const guiaZ = ca.alvoZ + ca.tz * Math.max(1.5, prog + 3.2);
      const rumoGuia = Math.atan2(-(guiaX - s.x), -(guiaZ - s.z));
      const diffGuia = diferencaAngular(s.rumo, rumoGuia);
      const volanteAlvo = Math.max(-VOLANTE_MAX, Math.min(VOLANTE_MAX, diffGuia * 2.1));
      s.volante = aproximar(s.volante, volanteAlvo, VELOCIDADE_VOLANTE * 1.8 * h);

      const erroAng = Math.abs(diferencaAngular(s.rumo, ca.rumoAlvo));
      const erroFaixa = Math.abs((s.x - ca.alvoX) * (-ca.tz) + (s.z - ca.alvoZ) * ca.tx);
      if ((erroAng < 0.06 && erroFaixa < 0.35 && prog > 0.2) || s.curvaAssistida.tempo >= 2.2) {
        s.aguardandoSoltarLado = ca.direcao;
        s.curvaAssistida = null;
        s.volante = 0;
      }
    } else if (esquerda && !direita) {
      s.volante = Math.min(VOLANTE_MAX, s.volante + VELOCIDADE_VOLANTE * h);
    } else if (direita && !esquerda) {
      s.volante = Math.max(-VOLANTE_MAX, s.volante - VELOCIDADE_VOLANTE * h);
    } else {
      s.volante = aproximar(s.volante, 0, RETORNO_VOLANTE * h);
    }

    // 6. Cinemática de bicicleta
    if (Math.abs(s.velocidade) > 0.05) {
      s.taxaGiro = (s.velocidade / ENTRE_EIXOS) * Math.tan(s.volante);
      s.rumo = normalizarAngulo(s.rumo + s.taxaGiro * h);
    } else {
      s.taxaGiro = 0;
    }

    // 7. Volante que endireita (Ajuda #1)
    if (
      ajudas.alinharVolante
      && !esquerda
      && !direita
      && !s.curvaAssistida
      && s.velocidade > 0.5
      && supAntes === 'rua'
    ) {
      s.rumo = alinharNaRua(s.x, s.z, s.rumo, h, mapa);
    }

    // 8. Integração e colisão macia com deslize
    const fx = -Math.sin(s.rumo);
    const fz = -Math.cos(s.rumo);
    const nx = s.x + fx * s.velocidade * h;
    const nz = s.z + fz * s.velocidade * h;

    const col = resolverColisaoDoVeiculo(mundo, nx, nz, s.rumo, offsetsColisao, {
      ponteBaixa, portaoAberto, circulos: contexto.circulosDinamicos,
    });
    const dxEfetivo = col.x - s.x;
    const dzEfetivo = col.z - s.z;
    const distEfetiva = Math.hypot(dxEfetivo, dzEfetivo);

    s.x = col.x;
    s.z = col.z;
    s.odometroRoda += (s.velocidade >= 0 ? 1 : -1) * distEfetiva;

    if (col.bateu) {
      const vx = fx * s.velocidade;
      const vz = fz * s.velocidade;
      const vn = vx * col.normalX + vz * col.normalZ;
      if (vn < 0) {
        // Deslize: mantém componente tangencial projetada no rumo do carro
        const tx = -col.normalZ;
        const tz = col.normalX;
        const vt = vx * tx + vz * tz;
        const proj = fx * tx + fz * tz;
        const vSlide = vt * proj;
        const forca = -vn;
        s.velocidade = Math.abs(vSlide) > 0.25 ? vSlide * 0.92 : 0;

        if (forca > 1.0 && s.cooldownBatida <= 0) {
          s.cooldownBatida = 0.65;
          s.tempoSemBatida = 0;
          s.batidasSeguidas = (s.batidasSeguidas || 0) + 1;
          eventos.push({
            tipo: 'colisaoMacia',
            forca,
            batidasSeguidas: s.batidasSeguidas,
            x: s.x,
            z: s.z,
            alvoTipo: col.tipo,
          });
          if (s.batidasSeguidas >= BATIDAS_PARA_AVISO) {
            s.batidasSeguidas = 0;
            eventos.push({ tipo: 'avisoBatidas' });
          }
        }
      }
    } else {
      s.tempoSemBatida = (s.tempoSemBatida || 0) + h;
      if (s.tempoSemBatida >= 4.0) {
        s.batidasSeguidas = 0;
      }
    }

    // 9. Detecção de preso (Ajuda #6)
    const tentandoAndar = (frente || tras || s.marchaAuto) && !bloqueadoNoSinal && !freioVivo;
    if (ajudas.desatolar && tentandoAndar && distEfetiva < 0.3 * h) {
      s.tempoPreso = (s.tempoPreso || 0) + h;
      if (s.tempoPreso >= TEMPO_PRESO_DESATOLAR && !s.preso) {
        s.preso = true;
        eventos.push({ tipo: 'ficouPreso' });
      }
    } else if (!tentandoAndar || distEfetiva >= 0.4 * h) {
      s.tempoPreso = 0;
      s.preso = false;
    }

    // 10. Superfície e meio-fio
    const supDepois = superficieNoPonto(s.x, s.z, mapa);
    if (
      supDepois !== supAntes
      && (supAntes === 'rua' || supDepois === 'rua')
      && s.cooldownMeioFio <= 0
      && Math.abs(s.velocidade) > 0.5
    ) {
      s.cooldownMeioFio = 0.4;
      eventos.push({ tipo: 'meioFio', de: supAntes, para: supDepois });
    }
    s.superficie = supDepois;
  }

  return { estado: s, eventos };
}

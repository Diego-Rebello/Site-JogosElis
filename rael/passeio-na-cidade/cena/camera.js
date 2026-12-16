/**
 * camera.js — cálculo puro de distância e posicionamento de câmera
 * para todas as vistas e proporções de tela (sem importar three).
 */

import { MAPA, retanguloDaConstrucao } from '../mapa.js';
import { obterVeiculo } from '../veiculos.js';

export const FOV_PADRAO = 30;
export const FOV_SEGUIR = 55;
export const CAMERA_SEGUIR_BASE = Object.freeze({
  distancia: 7.5,
  altura: 3.2,
  miraFrente: 4.0,
  miraAltura: 1.0,
});
/** Câmera do helicóptero: 14 m atrás, 6 m acima, olhando um pouco para baixo. */
export const CAMERA_DO_HELICOPTERO = Object.freeze({
  distancia: 14,
  altura: 6,
  miraFrente: 8,
  miraAltura: -2.5,
});
/**
 * Perto de um H (dá para pousar), pousando ou em cima do lugar da missão: mais alta e olhando
 * para baixo, para ver o H (ou o gatinho no telhado).
 */
export const CAMERA_DO_HELICOPTERO_NO_POUSO = Object.freeze({
  distancia: 12,
  altura: 10,
  miraFrente: 1,
  miraAltura: -5,
});
export const VISTAS_VALIDAS = Object.freeze(['jogo', 'geral', 'perto', 'ponte', 'parque']);

const OCLUSAO_POR_MAPA = new WeakMap();

function normalizarAnguloCam(angulo) {
  let a = angulo;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

function suavizarExp(atual, alvo, dt, k) {
  if (dt <= 0 || k <= 0) return atual;
  return atual + (alvo - atual) * (1 - Math.exp(-k * dt));
}

function normalizar(x, y, z) {
  const norma = Math.hypot(x, y, z) || 1;
  return { x: x / norma, y: y / norma, z: z / norma };
}

// Ruas sem saída do norte: a câmera olha para o sul, à frente do carro, e a interdição
// ficaria atrás dele, fora da tela. Perto dessas pontas o foco recua para o norte aos poucos.
export const RECUO_CAMERA_NORTE = 5.5;
const DISTANCIA_RAMPA_NORTE = 12;

/**
 * Quanto o foco da vista de jogo recua para o norte (0 a RECUO_CAMERA_NORTE): cresce em
 * rampa nos últimos DISTANCIA_RAMPA_NORTE metros antes do nó de uma ponta do norte, e só
 * quando o carro está na rua dessa ponta.
 */
export function recuoNasPontasDoNorte(carro, mapa) {
  if (!mapa?.interdicoes || !mapa.nos || !carro) return 0;
  let recuo = 0;
  for (const item of mapa.interdicoes) {
    const no = mapa.nos[item.no];
    if (!no || item.z >= no.z) continue;
    if (Math.abs(carro.x - no.x) > (mapa.meiaRua || 2.2) + 0.5) continue;
    const faltam = carro.z - no.z;
    if (faltam > DISTANCIA_RAMPA_NORTE) continue;
    const t = Math.min(1, Math.max(0, 1 - faltam / DISTANCIA_RAMPA_NORTE));
    const suave = t * t * (3 - 2 * t);
    recuo = Math.max(recuo, RECUO_CAMERA_NORTE * suave);
  }
  return recuo;
}

/**
 * Calcula a distância da câmera na vista de jogo pela regra da referência:
 * maior distância entre caber a largura (27 m paisagem / 17 m retrato)
 * e caber 19 m de altura no foco.
 */
export function calcularDistanciaCamera(larguraTela, alturaTela, fov = FOV_PADRAO) {
  const larguraSegura = Math.max(1, larguraTela || 1);
  const alturaSegura = Math.max(1, alturaTela || 1);
  const retrato = alturaSegura > larguraSegura;
  const larguraAlvo = retrato ? 17 : 27;
  const aspecto = larguraSegura / alturaSegura;
  const meiaAltura = Math.tan((fov * Math.PI) / 360);
  return Math.max(
    larguraAlvo / (2 * meiaAltura * aspecto),
    19 / (2 * meiaAltura),
  );
}

/**
 * Calcula foco e posição para a vista geral (e sobrevoo da Etapa 4)
 * exclusivamente a partir dos limites do mapa.
 */
export function calcularPoseGeral(limites, larguraTela = 1180, alturaTela = 820, fov = FOV_PADRAO) {
  const area = limites?.nucleo || limites;
  const larguraSegura = Math.max(1, larguraTela || 1);
  const alturaSegura = Math.max(1, alturaTela || 1);
  const aspecto = larguraSegura / alturaSegura;
  const meiaAltura = Math.tan((fov * Math.PI) / 360);

  // Inclinação fixa (52 acima, 40 ao norte), normalizada.
  const dir = normalizar(0, 52, -40);
  const senoInclinacao = dir.y;
  const distancia = Math.max(
    area.largura / (2 * meiaAltura * aspecto),
    (area.profundidade * senoInclinacao * 0.84) / (2 * meiaAltura),
  );

  const foco = { x: area.centroX, y: 0, z: area.centroZ };
  const posicao = {
    x: foco.x + dir.x * distancia,
    y: foco.y + dir.y * distancia,
    z: foco.z + dir.z * distancia,
  };
  return { foco, posicao, distancia };
}

/**
 * Pontos que precisam ficar dentro do quadro em cada estação do parque (lugares.js / cena.js).
 */
export function pontosDaEstacao(estacaoNome, mapa = MAPA, { carro = null, aspecto = 16 / 9 } = {}) {
  const est = mapa?.parqueDoDino?.estacoes;
  if (estacaoNome === 'lanche' && est?.lanche) {
    const l = est.lanche;
    return {
      alturaMinima: 11,
      pontos: [l.arvore, l.dino, l.cesta, ...(l.frutas || [])],
    };
  }
  if (estacaoNome === 'esconde' && est?.esconde) {
    const e = est.esconde;
    return {
      alturaMinima: 11,
      pontos: [...(e.esconderijos || []), e.dino],
    };
  }
  if (estacaoNome === 'ninho' && est?.ninho) {
    const n = est.ninho;
    return {
      alturaMinima: 10,
      pontos: [...(n.ninhos || []), n.monteDeOvos, n.dino],
    };
  }
  if (estacaoNome === 'musica') {
    return {
      alturaMinima: 10,
      pontos: [...(mapa?.blocos || [])],
    };
  }
  const pontosPulos = [
    ...(mapa?.blocos || []).map(b => ({ x: b.x, z: b.z })),
    ...(est?.pulos?.dino ? [est.pulos.dino] : (mapa?.dinoInicial ? [mapa.dinoInicial] : [])),
  ];
  if (carro && aspecto >= 1.2) pontosPulos.push({ x: carro.x, z: carro.z });
  return {
    alturaMinima: 12,
    pontos: pontosPulos,
  };
}

/**
 * Câmera de estação do Parque do Dino (Etapa D2): mesma direção (0; 27; −23) da câmera do jogo,
 * enquadrando todos os pontos da estação com margem 1,6 m e altura visível mínima de 10 a 12 m.
 */
export function calcularPoseEstacao(
  estacao = 'pulos',
  larguraTela = 1366,
  alturaTela = 768,
  fov = FOV_PADRAO,
  { mapa = MAPA, carro = null } = {},
) {
  const larguraSegura = Math.max(1, larguraTela || 1);
  const alturaSegura = Math.max(1, alturaTela || 1);
  const aspecto = larguraSegura / alturaSegura;
  const meia = Math.tan((fov * Math.PI) / 360);
  const dir = normalizar(0, 27, -23);

  const spec = typeof estacao === 'string'
    ? pontosDaEstacao(estacao, mapa, { carro, aspecto })
    : {
      alturaMinima: estacao?.alturaMinima ?? 11,
      pontos: estacao?.pontos || [],
    };
  const pontos = spec.pontos.length ? spec.pontos : [{ x: 0, z: 23 }];
  const margem = estacao?.margem ?? 1.6;
  const yFoco = estacao?.y ?? 0.6;
  const alturaMinima = spec.alturaMinima ?? 11;

  const xs = pontos.map(p => p.x);
  const zs = pontos.map(p => p.z);
  const xMin = Math.min(...xs) - margem;
  const xMax = Math.max(...xs) + margem;
  const zMin = Math.min(...zs) - margem;
  const zMax = Math.max(...zs) + margem;
  const alturaVisivel = Math.max(alturaMinima, (zMax - zMin) * dir.y + 6);
  const distancia = Math.max(
    (xMax - xMin) / (2 * meia * aspecto),
    alturaVisivel / (2 * meia),
  );
  const foco = { x: (xMin + xMax) / 2, y: yFoco, z: (zMin + zMax) / 2 };
  return {
    foco,
    posicao: {
      x: foco.x + dir.x * distancia,
      y: foco.y + dir.y * distancia,
      z: foco.z + dir.z * distancia,
    },
    distancia,
  };
}

/**
 * Câmera dos pulos do dino (Etapa 6): a mesma direção da câmera do jogo (ela nunca gira),
 * só mais perto, enquadrando os blocos, o lugar de onde o dino sai e, na tela larga, o
 * carrinho estacionado. Tudo vem do mapa; nada de posição fixa aqui.
 */
export function calcularPosePulos({
  mapa,
  carro = null,
  larguraTela = 1366,
  alturaTela = 768,
  fov = FOV_PADRAO,
} = {}) {
  return calcularPoseEstacao('pulos', larguraTela, alturaTela, fov, { mapa, carro });
}

/** Calcula foco e posição para qualquer uma das 5 vistas do jogo/DEV. */
export function calcularPoseCamera({
  vista = 'jogo',
  mapa,
  limites,
  carro = { x: 0, y: 0, z: 0 },
  larguraTela = 1366,
  alturaTela = 768,
  fov = FOV_PADRAO,
} = {}) {
  const limitesAtuais = limites || mapa?.limites;

  if (vista === 'geral') {
    return calcularPoseGeral(limitesAtuais, larguraTela, alturaTela, fov);
  }
  if (vista === 'perto') {
    const foco = { x: carro.x, y: carro.y + 0.6, z: carro.z };
    return {
      foco,
      posicao: { x: foco.x - 4.6, y: foco.y + 3.0, z: foco.z + 6.2 },
      distancia: Math.hypot(4.6, 3.0, 6.2),
    };
  }
  if (vista === 'parque') {
    if (mapa?.parqueDoDino) {
      const foco = { x: -4, y: 0, z: 27 };
      const posicao = { x: -4, y: 46, z: -8 };
      return {
        foco,
        posicao,
        distancia: Math.hypot(posicao.x - foco.x, posicao.y - foco.y, posicao.z - foco.z),
      };
    }
    const foco = { ...mapa.parque.focoCamera };
    return {
      foco,
      posicao: { x: foco.x - 2, y: foco.y + 9, z: foco.z - 9 },
      distancia: Math.hypot(2, 9, 9),
    };
  }
  if (vista === 'ponte') {
    const foco = { x: mapa.ponte.x, y: 0.5, z: (mapa.rio.norte + mapa.rio.sul) / 2 };
    return {
      foco,
      posicao: { x: foco.x + 13, y: foco.y + 6, z: foco.z - 5 },
      distancia: Math.hypot(13, 6, 5),
    };
  }

  const foco = { x: carro.x + 0.6, y: 0, z: carro.z + 6.5 - recuoNasPontasDoNorte(carro, mapa) };
  const distancia = calcularDistanciaCamera(larguraTela, alturaTela, fov);
  const dir = normalizar(0, 27, -23);
  return {
    foco,
    posicao: {
      x: foco.x + dir.x * distancia,
      y: foco.y + dir.y * distancia,
      z: foco.z + dir.z * distancia,
    },
    distancia,
  };
}

/** Aplica a pose calculada na câmera e atualiza o alvo do sol (e o alcance em vistas amplas). */
export function posicionarCamera(camera, posicionarSol, opcoes = {}) {
  const pose = calcularPoseCamera({ ...opcoes, fov: camera.fov });
  const area = opcoes.limites || opcoes.mapa?.limites;
  const alcanceNecessario = Math.max(200, pose.distancia + (area?.profundidade || 0) + 80);
  if (camera.far !== alcanceNecessario && (opcoes.vista === 'geral' || camera.far > 200)) {
    camera.far = alcanceNecessario;
    camera.updateProjectionMatrix();
  }
  if (opcoes.cena?.fog) {
    const escala = Math.max(1, pose.distancia / 80);
    opcoes.cena.fog.near = 55 * escala;
    opcoes.cena.fog.far = 110 * escala;
  }

  camera.position.set(pose.posicao.x, pose.posicao.y, pose.posicao.z);
  camera.lookAt(pose.foco.x, pose.foco.y, pose.foco.z);
  if (typeof posicionarSol === 'function') {
    posicionarSol({ x: pose.foco.x, y: pose.foco.y, z: pose.foco.z });
  }
  return pose;
}

/** Retângulos com altura de todas as construções do mapa para desvio da câmera (com cache). */
export function construcoesParaOclusao(mapa = MAPA) {
  if (mapa && typeof mapa === 'object') {
    const emCache = OCLUSAO_POR_MAPA.get(mapa);
    if (emCache) return emCache;
  }

  const lista = [];
  const addRet = (ret, altura) => {
    if (!ret) return;
    lista.push(Object.freeze({
      x0: Math.min(ret.x0, ret.x1),
      x1: Math.max(ret.x0, ret.x1),
      z0: Math.min(ret.z0, ret.z1),
      z1: Math.max(ret.z0, ret.z1),
      altura,
    }));
  };

  for (const c of mapa?.construcoes || []) {
    if (c.semOclusao) continue;
    const altura = c.altura ?? (c.tipo === 'predio' ? 2.2 * ((c.andares || 2) + 1) + 0.4 : 4.3);
    addRet(retanguloDaConstrucao(c), altura);
  }
  for (const l of mapa?.lojas || []) {
    const r = l.rotacaoY ?? Math.PI;
    if (Math.abs(Math.sin(r)) > Math.abs(Math.cos(r))) {
      const dirX = Math.sin(r) >= 0 ? 1 : -1;
      addRet({
        x0: dirX > 0 ? l.x - l.profundidade : l.x,
        x1: dirX > 0 ? l.x : l.x + l.profundidade,
        z0: l.z - l.largura / 2,
        z1: l.z + l.largura / 2,
      }, 3.35);
    } else {
      addRet(retanguloDaConstrucao(l), 3.35);
    }
  }
  if (mapa?.hospital) {
    addRet(retanguloDaConstrucao(mapa.hospital), 2.2 * ((mapa.hospital.andares || 2) + 1) + 0.4);
  }
  if (mapa?.garagem) {
    addRet(retanguloDaConstrucao(mapa.garagem), 4.3);
  }
  // Cavalete das ruas sem saída: a placa chega a 2,4 m. Virando o carro encostado nele, a câmera
  // de trás ia para o outro lado e o cavalete tampava o carro.
  const meiaRua = mapa?.meiaRua ?? 2.2;
  for (const item of mapa?.interdicoes || []) {
    const atravessaX = Math.abs(Math.cos(item.giroY || 0)) > 0.5;
    const meioX = atravessaX ? meiaRua : 0.3;
    const meioZ = atravessaX ? 0.3 : meiaRua;
    addRet({ x0: item.x - meioX, x1: item.x + meioX, z0: item.z - meioZ, z1: item.z + meioZ }, 2.4);
  }

  const congelada = Object.freeze(lista);
  if (mapa && typeof mapa === 'object') {
    OCLUSAO_POR_MAPA.set(mapa, congelada);
  }
  return congelada;
}

function intersecaoSegmentoAABB(ox, oz, dx, dz, ret, margem) {
  const x0 = ret.x0 - margem;
  const x1 = ret.x1 + margem;
  const z0 = ret.z0 - margem;
  const z1 = ret.z1 + margem;

  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (ox < x0 || ox > x1) return null;
  } else {
    const tx1 = (x0 - ox) / dx;
    const tx2 = (x1 - ox) / dx;
    tMin = Math.max(tMin, Math.min(tx1, tx2));
    tMax = Math.min(tMax, Math.max(tx1, tx2));
  }

  if (Math.abs(dz) < 1e-8) {
    if (oz < z0 || oz > z1) return null;
  } else {
    const tz1 = (z0 - oz) / dz;
    const tz2 = (z1 - oz) / dz;
    tMin = Math.max(tMin, Math.min(tz1, tz2));
    tMax = Math.min(tMax, Math.max(tz1, tz2));
  }

  if (tMax < tMin || tMin <= 0 || tMin >= 1) return null;
  return tMin;
}

const OBSTACULOS_VERTICAIS_POR_MAPA = new WeakMap();

/**
 * Peças finas e altas que a câmera de trás não pode atravessar: o semáforo (a caixa das luzes
 * fica na altura da câmera), os postes e a copa das árvores grandes. Cilindros `{ x, z, raio,
 * altura }`, com cache por mapa. As árvores pequenas (arbustos) ficam abaixo da câmera.
 */
export function obstaculosVerticaisParaCamera(mapa = MAPA) {
  if (mapa && typeof mapa === 'object') {
    const emCache = OBSTACULOS_VERTICAIS_POR_MAPA.get(mapa);
    if (emCache) return emCache;
  }
  const lista = [];
  if (mapa?.semaforo) {
    // A caixa das luzes fica na altura da câmera: com folga de 1 m, ela não enche a tela na curva
    // e ainda deixa passar reto pela faixa (a 1,8 m do semáforo) sem a câmera dar um tranco.
    lista.push(Object.freeze({ x: mapa.semaforo.x, z: mapa.semaforo.z, raio: 1.0, altura: 4.5 }));
  }
  for (const p of mapa?.postes || []) lista.push(Object.freeze({ x: p.x, z: p.z, raio: 0.3, altura: 3.7 }));
  for (const a of mapa?.arvores || []) {
    if (!a.pequena) lista.push(Object.freeze({ x: a.x, z: a.z, raio: 1.1, altura: 2.9 }));
  }
  const congelada = Object.freeze(lista);
  if (mapa && typeof mapa === 'object') OBSTACULOS_VERTICAIS_POR_MAPA.set(mapa, congelada);
  return congelada;
}

/** Primeiro `t` em (0, 1) em que o segmento (no chão) entra no círculo, ou null. */
function intersecaoSegmentoCirculo(ox, oz, dx, dz, cx, cz, raio) {
  const a = dx * dx + dz * dz;
  if (a < 1e-10) return null;
  const fx = ox - cx;
  const fz = oz - cz;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - raio * raio;
  if (c <= 0) return null; // o carro está dentro: não é a câmera que precisa fugir
  const disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t > 0 && t < 1 ? t : null;
}

/**
 * Se uma construção, o semáforo, um poste ou a copa de uma árvore grande ficar entre o carro
 * (`origem`) e a câmera (`desejada`), aproxima e sobe a câmera sem entrar nele (puro, sem raycaster).
 */
export function resolverOclusaoCamera({
  origem,
  desejada,
  mapa = MAPA,
  margem = 0.45,
}) {
  const retangulos = construcoesParaOclusao(mapa);
  const dx = desejada.x - origem.x;
  const dy = desejada.y - origem.y;
  const dz = desejada.z - origem.z;

  let melhorT = 1;
  for (const ret of retangulos) {
    const tEnt = intersecaoSegmentoAABB(origem.x, origem.z, dx, dz, ret, margem);
    if (tEnt === null || tEnt >= melhorT) continue;
    const yNaEntrada = origem.y + dy * tEnt;
    if (yNaEntrada < ret.altura + 0.35) {
      melhorT = tEnt;
    }
  }
  for (const ob of obstaculosVerticaisParaCamera(mapa)) {
    const tEnt = intersecaoSegmentoCirculo(origem.x, origem.z, dx, dz, ob.x, ob.z, ob.raio + margem * 0.75);
    if (tEnt === null || tEnt >= melhorT) continue;
    if (origem.y + dy * tEnt < ob.altura + 0.35) melhorT = tEnt;
  }

  if (melhorT >= 1) {
    return { ...desejada, obstruida: false, t: 1 };
  }

  const tSeguro = Math.max(0.02, Math.min(melhorT * 0.9, melhorT - 0.04));
  const elevacao = (1 - tSeguro) * 2.4;
  return {
    x: origem.x + dx * tSeguro,
    y: origem.y + dy * tSeguro + elevacao,
    z: origem.z + dz * tSeguro,
    obstruida: true,
    t: tSeguro,
  };
}

/** Calcula a pose da câmera de trás para o carro (com escala por veículo e desvio de prédios). */
export function calcularPoseSeguir({
  carro = { x: 0, y: 0.06, z: 0, rumo: Math.PI },
  mapa = MAPA,
  veiculo = 'carro',
  rumoCamera,
  altura = CAMERA_SEGUIR_BASE.altura,
} = {}) {
  const info = obterVeiculo(veiculo);
  const escala = Math.max(1, (info.frente + info.traseira) / 3.12);
  const rumo = rumoCamera ?? carro.rumo ?? Math.PI;
  const fx = -Math.sin(rumo);
  const fz = -Math.cos(rumo);
  const cy = carro.y ?? 0.06;

  // Helicóptero (P20, Fase E): de trás e mais alta, olhando um pouco para baixo, para ver o
  // helicóptero, a sombra dele no chão e a cidade à frente.
  const voa = Boolean(info.voa);
  const camVoo = (carro.pousoPossivel && carro.fase === 'voando') || carro.fase === 'pousando' || carro.cameraDeCima
    ? CAMERA_DO_HELICOPTERO_NO_POUSO
    : CAMERA_DO_HELICOPTERO;
  const dist = voa ? camVoo.distancia : CAMERA_SEGUIR_BASE.distancia * escala;
  const alt = voa ? camVoo.altura : altura * escala;
  const miraFrente = voa ? camVoo.miraFrente : CAMERA_SEGUIR_BASE.miraFrente;
  const miraAltura = voa ? camVoo.miraAltura : CAMERA_SEGUIR_BASE.miraAltura;

  const origem = { x: carro.x, y: cy + 1.0, z: carro.z };
  const desejada = {
    x: carro.x - fx * dist,
    y: cy + alt,
    z: carro.z - fz * dist,
  };
  const foco = {
    x: carro.x + fx * miraFrente,
    y: cy + miraAltura,
    z: carro.z + fz * miraFrente,
  };
  const resolvida = resolverOclusaoCamera({ origem, desejada, mapa });
  const posicao = { x: resolvida.x, y: resolvida.y, z: resolvida.z };
  return {
    posicao,
    foco,
    distancia: Math.hypot(posicao.x - foco.x, posicao.y - foco.y, posicao.z - foco.z),
    fov: FOV_SEGUIR,
    obstruida: resolvida.obstruida,
  };
}

/**
 * Câmera lateral da ação de 3 toques (água, cimento, combustível, maca, hospital):
 * posiciona a câmera do lado aberto da rua olhando para o veículo e o alvo juntos,
 * desviando de construções e obstáculos verticais.
 */
export function calcularPoseAcao({
  carro = { x: 0, y: 0.06, z: 0, rumo: Math.PI },
  pontoAlvo = null,
  enquadramento = {},
  mapa = MAPA,
} = {}) {
  const rumo = carro.rumo ?? Math.PI;
  const fx = -Math.sin(rumo);
  const fz = -Math.cos(rumo);
  const rx = -fz;
  const rz = fx;
  const cy = carro.y ?? 0.06;

  const alvo = pontoAlvo || enquadramento?.pontoAlvo || { x: carro.x + fx * 3, z: carro.z + fz * 3 };
  const foco = {
    x: (carro.x + alvo.x) / 2,
    y: enquadramento?.alturaFoco ?? 1.6,
    z: (carro.z + alvo.z) / 2,
  };

  const distLat = enquadramento?.distanciaLateral ?? 7.0;
  const distFront = enquadramento?.distanciaFrontal ?? 3.0;
  const altura = enquadramento?.altura ?? 4.5;

  const montarCandidato = sinal => {
    const desejada = {
      x: foco.x + rx * sinal * distLat + fx * distFront,
      y: cy + altura,
      z: foco.z + rz * sinal * distLat + fz * distFront,
    };
    const resolvida = resolverOclusaoCamera({ origem: foco, desejada, mapa });
    return {
      posicao: { x: resolvida.x, y: resolvida.y, z: resolvida.z },
      foco,
      distancia: Math.hypot(resolvida.x - foco.x, resolvida.y - foco.y, resolvida.z - foco.z),
      obstruida: resolvida.obstruida,
      t: resolvida.t,
    };
  };

  if (enquadramento?.modo === 'lote') {
    const dotLat = (carro.x - alvo.x) * rx + (carro.z - alvo.z) * rz;
    const sinalPreferido = Math.abs(dotLat) > 0.15 ? Math.sign(dotLat) : 1;
    const pref = montarCandidato(sinalPreferido);
    if (!pref.obstruida) {
      return {
        posicao: pref.posicao,
        foco: pref.foco,
        distancia: pref.distancia,
        fov: FOV_SEGUIR,
        obstruida: false,
      };
    }
    const alt = montarCandidato(-sinalPreferido);
    const escolhido = (!alt.obstruida || alt.t > pref.t + 0.15) ? alt : pref;
    return {
      posicao: escolhido.posicao,
      foco: escolhido.foco,
      distancia: escolhido.distancia,
      fov: FOV_SEGUIR,
      obstruida: escolhido.obstruida,
    };
  }

  const c1 = montarCandidato(1);
  const c2 = montarCandidato(-1);
  const escolhido = (!c1.obstruida || (c2.obstruida && c1.t >= c2.t)) ? c1 : c2;
  return {
    posicao: escolhido.posicao,
    foco: escolhido.foco,
    distancia: escolhido.distancia,
    fov: FOV_SEGUIR,
    obstruida: escolhido.obstruida,
  };
}

/**
 * Avança a câmera de trás com mola suave (atraso ~0,3 s na curva, sem tremor e sem inclinar).
 * Nunca gira para a frente em marcha à ré (segue sempre `carro.rumo`).
 * Quando `poseAlvo` é informada (câmera da ação), transita suavemente até ela e volta ao terminar.
 */
export function avancarEstadoCameraSeguir(
  estadoCam,
  { carro, mapa = MAPA, veiculo = 'carro', dt = 0, imediato = false, altura, poseAlvo = null } = {},
) {
  const rumoCarro = normalizarAnguloCam(carro?.rumo ?? Math.PI);
  if (!estadoCam || imediato) {
    const pose = poseAlvo || calcularPoseSeguir({ carro, mapa, veiculo, rumoCamera: rumoCarro, altura });
    return {
      rumoCam: rumoCarro,
      posicao: { ...pose.posicao },
      foco: { ...pose.foco },
      distancia: pose.distancia,
      fov: pose.fov ?? FOV_SEGUIR,
      obstruida: Boolean(pose.obstruida),
    };
  }

  if (poseAlvo) {
    const kPos = 5.5;
    const kFoco = 6.5;
    const posicao = {
      x: suavizarExp(estadoCam.posicao.x, poseAlvo.posicao.x, dt, kPos),
      y: suavizarExp(estadoCam.posicao.y, poseAlvo.posicao.y, dt, kPos),
      z: suavizarExp(estadoCam.posicao.z, poseAlvo.posicao.z, dt, kPos),
    };
    const foco = {
      x: suavizarExp(estadoCam.foco.x, poseAlvo.foco.x, dt, kFoco),
      y: suavizarExp(estadoCam.foco.y, poseAlvo.foco.y, dt, kFoco),
      z: suavizarExp(estadoCam.foco.z, poseAlvo.foco.z, dt, kFoco),
    };
    return {
      rumoCam: estadoCam.rumoCam,
      posicao,
      foco,
      distancia: Math.hypot(posicao.x - foco.x, posicao.y - foco.y, posicao.z - foco.z),
      fov: FOV_SEGUIR,
      obstruida: Boolean(poseAlvo.obstruida),
    };
  }

  const diffRumo = normalizarAnguloCam(rumoCarro - estadoCam.rumoCam);
  const rumoCam = normalizarAnguloCam(estadoCam.rumoCam + diffRumo * (1 - Math.exp(-3.3 * Math.max(0, dt))));
  const pose = calcularPoseSeguir({ carro, mapa, veiculo, rumoCamera: rumoCam, altura });

  const kPos = pose.obstruida ? 16.0 : 7.0;
  const kFoco = 9.0;
  const posicao = {
    x: suavizarExp(estadoCam.posicao.x, pose.posicao.x, dt, kPos),
    y: suavizarExp(estadoCam.posicao.y, pose.posicao.y, dt, kPos),
    z: suavizarExp(estadoCam.posicao.z, pose.posicao.z, dt, kPos),
  };
  const foco = {
    x: suavizarExp(estadoCam.foco.x, pose.foco.x, dt, kFoco),
    y: suavizarExp(estadoCam.foco.y, pose.foco.y, dt, kFoco),
    z: suavizarExp(estadoCam.foco.z, pose.foco.z, dt, kFoco),
  };

  return {
    rumoCam,
    posicao,
    foco,
    distancia: Math.hypot(posicao.x - foco.x, posicao.y - foco.y, posicao.z - foco.z),
    fov: FOV_SEGUIR,
    obstruida: pose.obstruida,
  };
}

/**
 * camera.js — cálculo puro de distância e posicionamento de câmera
 * para todas as vistas e proporções de tela (sem importar three).
 */

import { MAPA } from '../mapa.js';

export const FOV_PADRAO = 30;
export const VISTAS_VALIDAS = Object.freeze(['jogo', 'geral', 'perto', 'ponte', 'parque']);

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

/**
 * camera.js — cálculo puro de distância e posicionamento de câmera
 * para todas as vistas e proporções de tela (sem importar three).
 */

export const FOV_PADRAO = 30;
export const VISTAS_VALIDAS = Object.freeze(['jogo', 'geral', 'perto', 'ponte', 'parque']);

function normalizar(x, y, z) {
  const norma = Math.hypot(x, y, z) || 1;
  return { x: x / norma, y: y / norma, z: z / norma };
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

  const foco = { x: carro.x + 0.6, y: 0, z: carro.z + 6.5 };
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

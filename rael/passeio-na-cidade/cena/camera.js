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
  const larguraSegura = Math.max(1, larguraTela || 1);
  const alturaSegura = Math.max(1, alturaTela || 1);
  const aspecto = larguraSegura / alturaSegura;
  const meiaAltura = Math.tan((fov * Math.PI) / 360);
  const pontos = [
    ...(mapa.blocos || []).map(b => ({ x: b.x, z: b.z })),
    ...(mapa.dinoInicial ? [{ x: mapa.dinoInicial.x, z: mapa.dinoInicial.z }] : []),
  ];
  // Só na tela larga cabe também o carrinho sem afastar demais a câmera.
  if (carro && aspecto >= 1.2) pontos.push({ x: carro.x, z: carro.z });
  const margem = 1.6;
  const xMin = Math.min(...pontos.map(p => p.x)) - margem;
  const xMax = Math.max(...pontos.map(p => p.x)) + margem;
  const zMin = Math.min(...pontos.map(p => p.z)) - margem;
  const zMax = Math.max(...pontos.map(p => p.z)) + margem;
  const dir = normalizar(0, 27, -23);
  // A profundidade da cena aparece encurtada pela inclinação; 12 m de “altura” no foco
  // deixa os blocos grandes sem cortar quem pula para o bloco de trás.
  const alturaVisivel = Math.max(12, (zMax - zMin) * dir.y + 6);
  const distancia = Math.max(
    (xMax - xMin) / (2 * meiaAltura * aspecto),
    alturaVisivel / (2 * meiaAltura),
  );
  const foco = { x: (xMin + xMax) / 2, y: 0.6, z: (zMin + zMax) / 2 };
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

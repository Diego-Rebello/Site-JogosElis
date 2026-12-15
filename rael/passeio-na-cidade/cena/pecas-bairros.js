/**
 * pecas-bairros.js — peças 3D da Cidade Grande (P20, Fase C): ponte fixa, pisos (terra,
 * areia, pátio, pista) e as construções especiais dos bairros (marcos e casas dos veículos).
 *
 * Como em pecas.js, nenhuma posição de mundo é fixada aqui: tudo vem por parâmetro.
 */
import * as THREE from 'three';
import { COR, material } from './materiais.js';
import { caixa, criarCasa, criarPredio, malha } from './pecas.js';

export const COR_BAIRRO = Object.freeze({
  terra: 0xb98a5a,
  terraEscura: 0x9c6f44,
  areia: 0xf3dfa2,
  patio: 0xc9ccd1,
  pista: 0x3d434c,
  madeira: 0x9a6b45,
  madeiraEscura: 0x7a5235,
});

/** Ponte fixa de concreto, com mureta e postes de luz (o rio corre no eixo x). */
export function criarPonteFixa({ vao, meiaRua }) {
  const g = new THREE.Group();
  const piso = caixa(meiaRua * 2 + 0.6, 0.35, vao + 0.8, 0xc4c0b8);
  piso.position.set(0, -0.12, vao / 2);
  g.add(piso);
  const asfalto = caixa(meiaRua * 2, 0.06, vao + 0.8, COR.asfalto, { roughness: 0.92 });
  asfalto.position.set(0, 0.08, vao / 2);
  asfalto.castShadow = false;
  g.add(asfalto);
  for (const x of [-meiaRua - 0.15, meiaRua + 0.15]) {
    const mureta = caixa(0.3, 0.6, vao + 0.8, 0xe4ded3);
    mureta.position.set(x, 0.35, vao / 2);
    g.add(mureta);
    const faixa = caixa(0.32, 0.1, vao + 0.82, 0x2f80ed);
    faixa.position.set(x, 0.6, vao / 2);
    faixa.castShadow = false;
    g.add(faixa);
  }
  for (const z of [0, vao]) {
    for (const x of [-meiaRua - 0.15, meiaRua + 0.15]) {
      const pilar = caixa(0.6, 1.1, 0.6, 0xd9d2c4);
      pilar.position.set(x, 0.55, z);
      g.add(pilar);
    }
  }
  for (const z of [0.4, vao - 0.4]) {
    const viga = caixa(meiaRua * 2 + 1.4, 0.9, 0.8, 0xb8b2a6);
    viga.position.set(0, -0.6, z);
    viga.castShadow = false;
    g.add(viga);
  }
  return g;
}

/** Piso plano (terra, areia, pátio, pista, canteiro): caixa fininha logo acima do chão. */
export function criarPiso({ x0, x1, z0, z1, cor, y = 0.03, altura = 0.04 }) {
  const piso = caixa(x1 - x0, altura, z1 - z0, cor);
  piso.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  piso.castShadow = false;
  return piso;
}

const FABRICAS = new Map();

/** Registra a fábrica de uma construção especial (`tipo` → `(item) => THREE.Object3D`). */
export function registrarEspecial(tipo, fabrica) {
  FABRICAS.set(tipo, fabrica);
}

/**
 * Cria a peça de uma construção do mapa: casa, prédio ou especial registrado.
 * Os especiais são centrados no (x, z) do item; casa e prédio têm a frente no (x, z).
 */
export function criarConstrucao(item) {
  if (item.tipo === 'casa') return criarCasa(item);
  if (item.tipo === 'predio') return criarPredio(item);
  const fabrica = FABRICAS.get(item.tipo);
  if (fabrica) return fabrica(item);
  // Sem fábrica: um bloco neutro do tamanho do item, para nunca sumir nada do mapa.
  const g = new THREE.Group();
  const altura = item.altura || 3;
  const bloco = caixa(item.largura, altura, item.profundidade, item.cor ?? 0xd9dee5);
  bloco.position.set(0, altura / 2, 0);
  g.add(bloco);
  return g;
}

export { malha, material };

/**
 * cena/helicoptero-desenhos.js — peças 3D das missões do helicóptero (P20, Etapas E3 a E5),
 * registradas em `registrarDesenhoDoHelicoptero`. A missão (pura) diz o quê e onde; aqui fica o
 * desenho.
 */
import * as THREE from 'three';
import { criarAnelNoChao } from './pecas.js';
import { criarBichinho } from './pecas-cidade.js';
import { registrarDesenhoDoHelicoptero } from './helicoptero-visual.js';

const COR_GATINHO = 0xf2a03d;
const COR_GATO_CINZA = 0x9aa3ae;
const ESCALA_GATINHO = 1.0;
const ESCALA_GATINHO_NA_CESTA = 0.55;
const ALTURA_DO_PULO = 1.3;

const v = new THREE.Vector3();

/** Onde a cesta do guincho está agora (mundo), ou null se ela estiver recolhida. */
function posicaoDaCesta(heli) {
  const cesta = heli?.userData?.cesta;
  if (!cesta || !heli.userData.guincho?.visible) return null;
  cesta.updateWorldMatrix(true, false);
  return cesta.getWorldPosition(v).clone();
}

// Gatinho no telhado (E3): laranja, olha para o helicóptero e dá pulinhos chamando; no pulo vai
// do telhado para a cesta e depois viaja dentro dela.
registrarDesenhoDoHelicoptero('gatinho', {
  criar() {
    const g = criarBichinho('gato');
    // O gato de criarBichinho é cinza, com as cores nos vértices (juntarPorMaterial); o pelo
    // vira laranja trocando a cor dos vértices cinza (a geometria é só deste gatinho).
    const cinza = new THREE.Color(COR_GATO_CINZA);
    const laranja = new THREE.Color(COR_GATINHO);
    g.traverse(o => {
      const cores = o.isMesh ? o.geometry?.attributes?.color : null;
      if (!cores) return;
      for (let i = 0; i < cores.count; i += 1) {
        const perto = Math.abs(cores.getX(i) - cinza.r) < 0.01
          && Math.abs(cores.getY(i) - cinza.g) < 0.01
          && Math.abs(cores.getZ(i) - cinza.b) < 0.01;
        if (perto) cores.setXYZ(i, laranja.r, laranja.g, laranja.b);
      }
      cores.needsUpdate = true;
    });
    g.scale.setScalar(ESCALA_GATINHO);
    return g;
  },
  atualizar(obj, d, { tempo, heli, estado, reduzirMovimento }) {
    const c = estado.carro || {};
    const naCesta = Math.max(0, Math.min(1, d.naCesta || 0));
    const cesta = naCesta > 0 ? posicaoDaCesta(heli) : null;
    // Olha para o helicóptero (frente do bichinho em −z).
    const rumo = Math.atan2(-(c.x - d.x), -(c.z - d.z));
    if (!cesta) {
      const pulinho = d.chamando && !reduzirMovimento ? Math.max(0, Math.sin(tempo * 5)) * 0.18 : 0;
      obj.position.set(d.x, d.y + pulinho, d.z);
      obj.rotation.set(0, rumo, 0);
      obj.scale.setScalar(ESCALA_GATINHO);
      return;
    }
    const dentro = { x: cesta.x, y: cesta.y + 0.08, z: cesta.z };
    if (naCesta >= 1) {
      obj.position.set(dentro.x, dentro.y, dentro.z);
      obj.rotation.set(0, (c.rumo || 0) + Math.PI / 2, 0);
      obj.scale.setScalar(ESCALA_GATINHO_NA_CESTA);
      return;
    }
    // Pulo em arco do telhado para a cesta.
    const t = naCesta;
    obj.position.set(
      d.x + (dentro.x - d.x) * t,
      d.y + (dentro.y - d.y) * t + Math.sin(Math.PI * t) * ALTURA_DO_PULO,
      d.z + (dentro.z - d.z) * t,
    );
    obj.rotation.set(0, Math.atan2(-(dentro.x - d.x), -(dentro.z - d.z)), 0);
    obj.scale.setScalar(ESCALA_GATINHO + (ESCALA_GATINHO_NA_CESTA - ESCALA_GATINHO) * t);
  },
});

// Anel verde no lugar da missão (no telhado, no chão ou na água): mostra onde parar em cima.
registrarDesenhoDoHelicoptero('anelNoAlvo', {
  criar() {
    const anel = criarAnelNoChao({ cor: 0x22d36b, opacidade: 0.85 });
    anel.traverse(o => {
      if (o.material) o.material.userData.proprio = true;
    });
    anel.renderOrder = 3;
    return anel;
  },
  atualizar(obj, d, { tempo, reduzirMovimento }) {
    const pulso = reduzirMovimento ? 0 : Math.sin(tempo * 4) * 0.06;
    obj.position.set(d.x, d.y + 0.05, d.z);
    obj.scale.setScalar((d.raio || 2.5) * (1 + pulso));
    obj.visible = true;
  },
});

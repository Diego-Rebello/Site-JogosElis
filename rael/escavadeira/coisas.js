// coisas.js — o que vive na caixa além da areia: bolinhas de gude enterradas, o barquinho e o pato. Sem three.js.
import { BAU, DINO, LARGURA, PROFUNDIDADE, alturaEm, limitar, noDino } from './areia.js';
import { aguaEm, ondular } from './agua.js';
import { CACAMBA, noCaminhao } from './caminhao.js';
import { CONCHA, girar } from './maquina.js';

const BOLINHAS = [
  [-0.9, 0.45, 0.5, 0], [-1.6, 1.7, 0.46, 1], [0.35, -2.3, 0.42, 2], [-1.1, 2.9, 0.5, 3], [4.0, -0.5, 0.45, 4],
  [-4.2, 0.0, 0.4, 5], [1.2, 2.9, 0.38, 1], [4.15, -0.5, 0.8, 2], [0.1, -2.55, 0.6, 0], [3.3, -2.4, 0.62, 3],
];

export function criarCoisas() {
  return {
    bolinhas: BOLINHAS.map(([x, z, y, cor], i) => ({ x, y, z, vx: 0, vy: 0, vz: 0, raio: 0.068 + (i % 3) * 0.008, cor, estado: 'enterrada', rolou: 0, dirX: 1, dirZ: 0 })),
    barcos: [
      { tipo: 'barco', x: 2.35, z: 1.05, y: 0, vx: 0, vz: 0, rumo: 0.7, vRumo: 0, tomba: 0.2, arfa: 0, raio: 0.27, calado: 0.04, boia: false },
      { tipo: 'pato', x: -3.2, z: -2.0, y: 0, vx: 0, vz: 0, rumo: -0.6, vRumo: 0, tomba: 0, arfa: 0, raio: 0.15, calado: 0.03, boia: true },
      { tipo: 'bau', x: BAU.x, z: BAU.z, y: BAU.y, vx: 0, vz: 0, rumo: -2.4, vRumo: 0, tomba: 0, arfa: 0, raio: 0.36, calado: 0.24, boia: false, enterrado: true, pulou: 9 },
    ],
    dino: { acordou: false, desde: 99, visto: 0, x: DINO.x, z: DINO.z, y: DINO.y, dePe: 0, longe: false, raio: 0.5 },
  };
}

/** Onde estão os ossos, para saber quanto do dinossauro já apareceu. */
const OSSOS = [[0.72, 0.36], [0.9, 0.33], [0.5, 0.26], [0.3, 0.16], [0.1, 0.12], [-0.1, 0.12], [-0.35, 0.16], [-0.6, 0.2], [-0.85, 0.16], [0.3, -0.08], [0.1, -0.12], [-0.05, -0.2], [0.08, -0.4]].map(([u, v]) => noDino(u, v));
const TAMPA_DO_BAU = [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.12], [0, -0.12]];

/** A escavadeira afasta o que está solto: o retângulo das esteiras, com a folga do brinquedo. Diz se encostou. */
function afastar(b, m, dt) {
  const sf = Math.sin(m.frente), cf = Math.cos(m.frente);
  const lado = (b.x - m.x) * cf - (b.z - m.z) * sf, longo = (b.x - m.x) * sf + (b.z - m.z) * cf;
  const entraL = 0.42 + b.raio * 0.7 - Math.abs(lado), entraC = 0.48 + b.raio * 0.7 - Math.abs(longo);
  if (entraL <= 0 || entraC <= 0) return false;
  const f = Math.min(1, dt * 9), eL = entraL < entraC ? Math.sign(lado || 1) * entraL * f : 0, eC = entraL < entraC ? 0 : Math.sign(longo || 1) * entraC * f;
  b.x += eL * cf + eC * sf; b.z += -eL * sf + eC * cf;
  return true;
}

const inclinacao = (areia, x, z, e = 0.05) => [
  (alturaEm(areia, x + e, z) - alturaEm(areia, x - e, z)) / (2 * e),
  (alturaEm(areia, x, z + e) - alturaEm(areia, x, z - e)) / (2 * e),
];

/** Devolve os acontecimentos do quadro: ['achou' | 'bateu' | 'boiou' | 'dino' | 'tesouro']. */
export function moverCoisas(c, areia, agua, m, dt, tempo, caminhao = null) {
  const novas = [];
  const cavando = m.modo === 'cava';
  let naConcha = c.bolinhas.filter(b => b.estado === 'concha').length;

  for (const b of c.bolinhas) {
    const longe = Math.hypot(b.x - m.concha.x, b.z - m.concha.z);
    if (b.estado === 'enterrada') {
      if (alturaEm(areia, b.x, b.z) < b.y + b.raio * 0.35) { b.estado = 'solta'; b.vy = 0.5; novas.push('achou'); }
      continue;
    }
    if (b.estado === 'concha') {
      // Vai junto com a areia; sai quando a concha vira.
      const [r, y] = girar([-0.16 + b.vaga * 0.07, -0.12 + 0.1 * (m.carga / CONCHA.cabe)], m.vira);
      const lado = b.vaga * 0.09;
      const s = Math.sin(m.giro), g = Math.cos(m.giro);
      b.x = m.pino.x + s * r + g * lado; b.z = m.pino.z + g * r - s * lado; b.y = m.pino.y + y;
      if (m.modo === 'despeja' && m.vira > 1.6) { b.estado = 'solta'; b.vx = -s * 0.15; b.vz = -g * 0.15; b.vy = 0; }
      continue;
    }
    if (b.estado === 'cacamba') {
      // De carona na caçamba, até ela virar.
      const s = Math.sin(caminhao.tomba), g = Math.cos(caminhao.tomba), r = 0.36 + b.vaga * 0.17, y = 0.04 + 0.2 * Math.min(1, caminhao.carga / CACAMBA.cabe);
      b.x = caminhao.x - 0.6 + r * g - y * s; b.y = caminhao.y + CACAMBA.piso + r * s + y * g; b.z = caminhao.z + b.vaga * 0.08;
      if (caminhao.tomba > 0.6) { b.estado = 'solta'; b.vx = -1.1; b.vy = -0.2; b.vz = b.vaga * 0.1; b.x = caminhao.x - 0.78; b.y = caminhao.y + CACAMBA.piso; }
      continue;
    }
    if (caminhao && caminhao.tomba < 0.05 && b.y > caminhao.y + CACAMBA.piso - 0.05 && b.y < caminhao.y + CACAMBA.borda && Math.abs(b.z - caminhao.z) < CACAMBA.meiaLargura && Math.abs(b.x - caminhao.x - CACAMBA.centro) < CACAMBA.meioComprimento) {
      b.estado = 'cacamba'; b.vaga = b.vaga === 1 ? 1 : -1; b.vx = 0; b.vy = 0; b.vz = 0; novas.push('bateu');
      continue;
    }
    if (cavando && longe < 0.15 && naConcha < 2 && m.tempo > 0.35 && b.y < m.alto + 0.25) {
      b.estado = 'concha'; b.vaga = naConcha ? 1 : -1; naConcha += 1; novas.push('bateu');
      continue;
    }
    const chao = alturaEm(areia, b.x, b.z) + b.raio * 0.72;
    b.vy -= 7 * dt;
    b.y += b.vy * dt;
    if (b.y <= chao) {
      if (b.vy < -0.7) novas.push('bateu');
      b.y = chao;
      b.vy = b.vy < -0.5 ? -b.vy * 0.22 : 0;
      const [gx, gz] = inclinacao(areia, b.x, b.z);
      const ladeira = Math.hypot(gx, gz);
      if (ladeira > 0.12) { b.vx -= gx * 3.4 * dt; b.vz -= gz * 3.4 * dt; }
      const freio = Math.exp(-dt * (ladeira > 0.12 ? 1.3 : 4.5));
      b.vx *= freio; b.vz *= freio;
    }
    // Concha e esteiras empurram.
    if (m.alto < b.y + 0.05 && longe < 0.24 && longe > 0.001) { b.vx += ((b.x - m.concha.x) / longe) * 5 * dt; b.vz += ((b.z - m.concha.z) / longe) * 5 * dt; }
    const dm = Math.hypot(b.x - m.x, b.z - m.z);
    if (dm < 0.5 && dm > 0.001) { b.vx += ((b.x - m.x) / dm) * 6 * dt; b.vz += ((b.z - m.z) / dm) * 6 * dt; }
    if (caminhao && b.y < caminhao.y + 0.2 && noCaminhao(caminhao, b.x, b.z, b.raio)) b.vz += Math.sign(b.z - caminhao.z || 1) * 7 * dt;
    for (const o of c.bolinhas) {
      if (o === b || o.estado !== 'solta') continue;
      const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz), min = b.raio + o.raio;
      if (d < min && d > 0.001) {
        if (Math.hypot(b.vx - o.vx, b.vz - o.vz) > 0.25) novas.push('bateu');
        b.vx += (dx / d) * 0.12; b.vz += (dz / d) * 0.12; b.x += (dx / d) * (min - d) * 0.5; b.z += (dz / d) * (min - d) * 0.5;
      }
    }
    b.x = limitar(b.x + b.vx * dt, -LARGURA / 2 + 0.1, LARGURA / 2 - 0.1);
    b.z = limitar(b.z + b.vz * dt, -PROFUNDIDADE / 2 + 0.1, PROFUNDIDADE / 2 - 0.1);
    const v = Math.hypot(b.vx, b.vz);
    if (v > 0.01) { b.dirX = b.vx / v; b.dirZ = b.vz / v; b.rolou += (v * dt) / b.raio; }
  }

  const d = c.dino;
  d.desde += dt;
  d.visto = OSSOS.filter(o => alturaEm(areia, o.x, o.z) < DINO.y + 0.03).length / OSSOS.length;
  if (!d.acordou && d.visto >= 0.55) { d.acordou = true; d.desde = 0; d.longe = false; novas.push('dino'); } // desenterrado: fica em pé e ruge
  if (d.acordou) {
    // Em pé, sai do caminho quando empurrado; e ruge de novo cada vez que a escavadeira volta para perto.
    afastar(d, m, dt);
    if (caminhao && noCaminhao(caminhao, d.x, d.z, 0.3)) d.z -= 0.9 * dt;
    d.x = limitar(d.x, -LARGURA / 2 + 0.6, LARGURA / 2 - 0.6); d.z = limitar(d.z, -PROFUNDIDADE / 2 + 0.6, PROFUNDIDADE / 2 - 0.6);
    const perto = Math.hypot(d.x - m.x, d.z - m.z);
    if (perto > 2.6) d.longe = true;
    if (d.longe && perto < 1.7 && d.desde > 5) { d.longe = false; d.desde = 0; novas.push('dino'); }
  }
  d.dePe += ((d.acordou ? 1 : 0) - d.dePe) * Math.min(1, dt * 2.4);

  d.y += ((d.acordou ? alturaEm(areia, d.x, d.z) : DINO.y) - d.y) * Math.min(1, dt * 4);

  for (const b of c.barcos) {
    if (b.enterrado) {
      if (TAMPA_DO_BAU.filter(([x, z]) => alturaEm(areia, b.x + x, b.z + z) < BAU.topo).length < 3) continue;
      // Pula para fora da areia, já abrindo, e cai ao lado da escavadeira, onde o braço não o esconde.
      b.enterrado = false; b.pulou = 0;
      const s = Math.cos(m.giro), g = -Math.sin(m.giro), lado = s * b.x + g * b.z > 0 ? -1 : 1; // para o lado do meio da caixa
      b.vx = s * lado * 4.6; b.vz = g * lado * 4.6;
      novas.push('tesouro');
    }
    const p = aguaEm(agua, b.x, b.z);
    const chao = alturaEm(areia, b.x, b.z);
    const boiando = p.fundura > b.calado * 1.15;
    if (boiando && !b.boia) novas.push('boiou');
    b.boia = boiando;
    let alvoY = chao, tomba = 0, arfa = 0;
    if (boiando) {
      alvoY = p.nivel - b.calado * 0.6 + Math.sin(tempo * 1.9 + b.x) * 0.006;
      b.vx += (p.vx * 0.9 + Math.sin(tempo * 0.31 + b.raio * 20) * 0.035 - b.vx) * Math.min(1, dt * 1.4);
      b.vz += (p.vz * 0.9 + Math.cos(tempo * 0.23 + b.raio * 9) * 0.03 - b.vz) * Math.min(1, dt * 1.4);
      b.vRumo += (Math.sin(tempo * 0.4 + b.raio * 7) * 0.22 - b.vRumo) * Math.min(1, dt);
      tomba = Math.sin(tempo * 1.7 + b.raio * 30) * 0.05;
      arfa = Math.sin(tempo * 1.3 + b.raio * 10) * 0.035;
    } else {
      b.vx *= Math.exp(-dt * 6); b.vz *= Math.exp(-dt * 6); b.vRumo *= Math.exp(-dt * 6);
      const [gx, gz] = inclinacao(areia, b.x, b.z, 0.12);
      // Empurrado para o barranco, escorrega de volta para o fundo, onde a água chega.
      if (Math.hypot(gx, gz) > 0.14) { b.vx -= gx * 4 * dt; b.vz -= gz * 4 * dt; }
      // A água chegou do lado: ela puxa o casco para dentro, em vez de deixá-lo na beirada olhando.
      let fundo = p.fundura + 0.01, para = null;
      for (let a = 0; a < 6.2; a += 0.785) {
        const f = aguaEm(agua, b.x + Math.cos(a) * 0.35, b.z + Math.sin(a) * 0.35).fundura;
        if (f > 0.02 && f > fundo) { fundo = f; para = a; }
      }
      if (para !== null) { b.vx += Math.cos(para) * 1.1 * dt; b.vz += Math.sin(para) * 1.1 * dt; }
      const s = Math.sin(b.rumo), g = Math.cos(b.rumo);
      tomba = limitar(gx * g - gz * s, -0.5, 0.5) + (b.tipo === 'barco' ? 0.13 : 0);
      arfa = -limitar(gx * s + gz * g, -0.5, 0.5);
    }
    const dx = b.x - m.concha.x, dz = b.z - m.concha.z, d = Math.hypot(dx, dz) || 1, perto = b.raio + 0.2;
    if (d < perto && m.alto < b.y + 0.3) { b.vx += (dx / d) * 4 * dt; b.vz += (dz / d) * 4 * dt; b.vRumo += dt * 2; }
    afastar(b, m, dt);
    if (caminhao && noCaminhao(caminhao, b.x, b.z, b.raio * 0.7)) b.z += Math.sign(b.z - caminhao.z || -1) * 0.9 * dt;
    // Encalha devagar na margem, em vez de atravessar o barranco.
    const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt;
    for (let a = 0; a < 6.2 && boiando; a += 0.785) {
      const qx = b.x + Math.cos(a) * b.raio * 0.8, qz = b.z + Math.sin(a) * b.raio * 0.8;
      if (alturaEm(areia, qx, qz) > p.nivel - 0.01) { b.vx -= Math.cos(a) * 0.55 * dt; b.vz -= Math.sin(a) * 0.55 * dt; }
    }
    b.x = limitar(nx, -LARGURA / 2 + b.raio, LARGURA / 2 - b.raio);
    b.z = limitar(nz, -PROFUNDIDADE / 2 + b.raio, PROFUNDIDADE / 2 - b.raio);
    b.rumo += b.vRumo * dt;
    if (!b.y) b.y = alvoY;
    if (b.pulou < 0.7) { b.pulou += dt; alvoY += Math.sin(Math.min(1, b.pulou / 0.7) * Math.PI) * 0.75; }
    b.y += (alvoY - b.y) * Math.min(1, dt * (b.pulou < 0.7 ? 14 : 7));
    b.tomba += (tomba - b.tomba) * Math.min(1, dt * 4);
    b.arfa += (arfa - b.arfa) * Math.min(1, dt * 4);
    if (boiando && Math.hypot(b.vx, b.vz) > 0.08) ondular(agua, b.x, b.z, 0.002);
  }
  return novas;
}

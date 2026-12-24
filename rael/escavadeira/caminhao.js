// caminhao.js — o caminhão basculante: espera, enche, dá ré, vira a caçamba e volta. Sem three.js.
//
// Ele só anda em linha reta, de lado para a câmera, numa pista que a escavadeira não ocupa: não tem como se perder.
import { NIVEL, PISTA, alturaEm, amassar, empurrar, limitar, suave } from './areia.js';

export const CACAMBA = Object.freeze({ centro: -0.2, meioComprimento: 0.39, meiaLargura: 0.24, piso: 0.31, borda: 0.53, cabe: 0.069 });
const FRENTE = 0.64, TRAS = 0.64, LADO = 0.3;
const CHEIO = CACAMBA.cabe * 0.8; // umas três conchas

export function criarCaminhao() {
  return { x: PISTA.vaga, z: PISTA.z, y: 0.75, frente: Math.PI / 2, estado: 'espera', tempo: 0, carga: 0, umidade: 0.4, tomba: 0, velocidade: 0, andado: 0, viagens: 0, pisca: 0, apito: 0, chamando: 0 };
}

/** O ponto está em cima do caminhão? */
export const noCaminhao = (c, x, z, folga = 0) => x < c.x + FRENTE + folga && x > c.x - TRAS - folga && Math.abs(z - c.z) < LADO + folga;
export const centroDaCacamba = c => ({ x: c.x + CACAMBA.centro, z: c.z });
/** Onde a concha despeja: o meio da caçamba, um pouco para o lado de onde a máquina está. */
export const pontoDaCacamba = (c, x) => ({ x: c.x + CACAMBA.centro + limitar(x - c.x - CACAMBA.centro, -0.12, 0.12), z: c.z });
const naCacamba = (c, x, z) => Math.abs(x - c.x - CACAMBA.centro) < CACAMBA.meioComprimento && Math.abs(z - c.z) < CACAMBA.meiaLargura;

/** O ponto mais perto que não encosta no caminhão, na frente dele ou do lado da caixa. */
export function aoLado(c, p, folga) {
  if (!noCaminhao(c, p.x, p.z, folga)) return p;
  const x = c.x + FRENTE + folga, z = c.z - LADO - folga;
  return x - p.x < p.z - z ? { x, z: p.z } : { x: p.x, z };
}

/** Altura que a concha precisa vencer para passar por cima; 0 longe dele. */
export function topoDoCaminhao(c, x, z) {
  if (!noCaminhao(c, x, z, 0.17)) {
    // Em viagem, a pista toda pede a concha erguida: o mouse parado ali não segura o caminhão.
    return c.estado !== 'espera' && x > PISTA.fundo - 1.1 && x < PISTA.vaga + 1.1 && Math.abs(z - c.z) < 0.6 ? c.y + 0.7 : 0;
  }
  return c.y + (x > c.x + 0.2 ? 0.66 : CACAMBA.borda + 0.08) + Math.sin(c.tomba) * 0.7;
}

/** Um grão caiu na caçamba? Então o volume dele é do caminhão. */
export function receber(c, x, y, z, volume) {
  if (c.tomba > 0.05 || !naCacamba(c, x, z)) return false;
  if (y > c.y + CACAMBA.piso + 0.2 * Math.min(1, c.carga / CACAMBA.cabe)) return false;
  c.carga += volume;
  return true;
}

/**
 * Um passo. `soltar(volume, { x, y, z })` despeja pela traseira. Devolve o que aconteceu:
 * 'buzina' | 'jaVou' (pediu com ele viajando) | 'partiu' | 're' (um apito) | 'virou' | 'chegou'.
 */
export function moverCaminhao(c, areia, m, dt, soltar) {
  const novas = [];
  c.tempo += dt;
  const ir = (estado) => { c.estado = estado; c.tempo = 0; };
  if (m.tocou) { novas.push(m.tocou); m.tocou = ''; c.pisca = 1.2; }

  // Chama com o pisca-pisca quando a concha está cheia e ele pode receber.
  c.chamando = c.estado === 'espera' && m.carga > 0.01 && m.modo === 'passeia' ? c.chamando + dt : 0;
  if (c.chamando) c.pisca = Math.max(c.pisca, 0.1);
  c.pisca = Math.max(0, c.pisca - dt);

  // Alguém na frente (a máquina, ou a concha baixa): espera um pouco.
  const ponta = lado => c.x + (lado < 0 ? -TRAS - 0.15 : FRENTE + 0.15);
  const livre = (lado) => {
    const x = ponta(lado);
    const concha = m.alto < c.y + 0.75 && Math.abs(m.concha.z - c.z) < 0.55 && Math.abs(m.concha.x - x) < 0.4;
    return !concha && Math.hypot(m.x - x, m.z - c.z) > 0.7;
  };

  let quer = 0;
  if (c.estado === 'espera') {
    const largando = m.sobre && m.modo !== 'passeia';
    if (c.carga >= CHEIO && !largando && c.tempo > 0.6) { ir('sai'); novas.push('buzina', 'partiu'); }
  } else if (c.estado === 'sai') {
    // Dá ré até o fundo da pista, empurrando o monte que já fez.
    if (c.velocidade < -0.05) empurrar(areia, c.x - TRAS - 0.1, c.z, 0.36, Math.min(c.y, NIVEL + 0.05));
    if (c.x <= PISTA.fundo) { if (Math.abs(c.velocidade) < 0.05) { ir('vira'); novas.push('virou'); } } else if (c.tempo > 0.7 && livre(-1)) quer = -0.75 * limitar((c.x - PISTA.fundo) * 2.5 + 0.12, 0, 1);
    if (c.tempo > c.apito) { c.apito += 0.62; novas.push('re'); }
  } else if (c.estado === 'vira') {
    c.apito = 0;
    c.tomba += (0.92 - c.tomba) * Math.min(1, dt * 1.6);
    if (c.tomba > 0.42 && c.carga > 0) {
      const sai = Math.min(c.carga, CACAMBA.cabe * dt * 0.62 * suave(0.42, 0.8, c.tomba) + CACAMBA.cabe * 0.0004);
      c.carga -= sai;
      if (c.carga < 1e-7) c.carga = 0;
      soltar(sai, { x: c.x - TRAS - 0.03, y: c.y + CACAMBA.piso - 0.02, z: c.z });
      if (livre(1)) quer = 0.2; // vai saindo devagar, para o monte não segurar a traseira
    }
    if (c.carga <= 0 && c.tempo > 2.4) ir('volta');
  } else {
    c.tomba = Math.max(0, c.tomba - dt * 0.75);
    if (c.tomba < 0.25 && livre(1)) quer = 0.9 * limitar((PISTA.vaga - c.x) * 2.5 + 0.1, 0, 1);
    if (c.tomba === 0 && (c.x >= PISTA.vaga - 0.01 || (c.x >= PISTA.vaga - 0.15 && !livre(1)))) { c.viagens += 1; ir('espera'); novas.push('chegou'); }
  }

  c.velocidade += (quer - c.velocidade) * Math.min(1, dt * 4);
  if (quer === 0 && Math.abs(c.velocidade) < 0.004) c.velocidade = 0;
  const passo = c.velocidade * dt;
  c.x = limitar(c.x + passo, PISTA.fundo - 0.02, PISTA.vaga);
  c.andado += passo;

  // Senta nas seis rodas e deixa o rastro dos pneus.
  let soma = 0, alto = 0;
  for (const dz of [-0.2, 0.2]) {
    for (const dx of [-0.46, -0.22, 0.42]) { const h = alturaEm(areia, c.x + dx, c.z + dz); soma += h; alto = Math.max(alto, h); }
    amassar(areia, c.x, c.z + dz, c.frente, c.andado, Math.abs(c.velocidade) > 0.05, 0.06, 0.55);
  }
  c.y += (Math.max(soma / 6, alto - 0.1) - c.y) * Math.min(1, dt * 8);
  return novas;
}

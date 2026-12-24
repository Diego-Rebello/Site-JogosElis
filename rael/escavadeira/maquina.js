// maquina.js — a escavadeira que segue o mouse. Sem three.js.
//
// Uma regra só: a concha vai aonde o mouse está. Apertou com ela vazia, cava; apertou com ela cheia, despeja.
// Ela chega erguida ao ponto apertado, só então baixa, e segue o risco que o mouse desenhou, mesmo se ele foi depressa.
// Girar, esticar o braço, dobrar a concha e andar com a esteira acontecem sozinhos.
import { LAGO, LARGURA, PISTA, PROFUNDIDADE, alturaEm, amassar, cavar, limitar, suave } from './areia.js';
import { centroDaCacamba, noCaminhao, topoDoCaminhao } from './caminhao.js';

export const BRACO = Object.freeze({ r: 0.2, y: 0.47, lanca: 1.08, antebraco: 0.84 });
export const CONCHA = Object.freeze({ largura: 0.34, comprimento: 0.27, cabe: 0.023 });
export const ALCANCE = Object.freeze({ min: 0.82, max: 1.72 });
const MARGEM_X = LARGURA / 2 - 0.62, MARGEM_Z = PROFUNDIDADE / 2 - 0.62;
const VIRA = Object.freeze({ carrega: 0.05, cava: 0.95, solta: 2.15 });
const FUNDURA = 0.25;
const LEITO = LAGO.nivel - 0.28; // todo canal nasce abaixo do nível do laguinho: a água sempre corre

/** O perfil da concha com a boca para cima, a partir do pino (0,0): x para longe da cabine, y para cima. */
export const PERFIL = Object.freeze([[0.035, 0.03], [0.06, -0.09], [0.035, -0.2], [-0.05, -0.27], [-0.17, -0.27], [-0.28, -0.19], [-0.35, -0.05]]);
const CENTRO = [-0.15, -0.13];
export const girar = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const maisBaixo = a => Math.min(...PERFIL.map(p => girar(p, a)[1]));

/** Os dois ossos do braço: do ombro (0,0) até (r, y). Devolve os ângulos com o chão; o cotovelo fica para cima. */
export function dobrarBraco(r, y, a = BRACO.lanca, b = BRACO.antebraco) {
  const d = limitar(Math.hypot(r, y), Math.abs(a - b) + 0.02, a + b - 0.001);
  const ombro = Math.atan2(y, r) + Math.acos(limitar((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  const ate = Math.atan2(y, r);
  const ex = Math.cos(ombro) * a, ey = Math.sin(ombro) * a;
  return { ombro, cotovelo: Math.atan2(Math.sin(ate) * d - ey, Math.cos(ate) * d - ex) };
}

export function criarMaquina() {
  return {
    x: -0.35, z: -0.55, frente: 0.5, andado: [0, 0], velocidade: 0,
    giro: 0.55, giroV: 0, r: 1.35, rV: 0, alto: 1.4, vira: VIRA.carrega,
    destino: null, sobre: false, tocou: '', marcado: false, modo: 'passeia', pedido: 'cava', trilha: [], tempo: 0, plano: 0, carga: 0, umidade: 0, apertado: false,
    pino: { x: 0, y: 0, z: 0 }, boca: { x: 0, y: 0, z: 0 }, concha: { x: 0, z: 0 },
    cavou: 0, cavadas: 0, despejadas: 0, esforco: 0,
  };
}

const voltaCurta = a => Math.atan2(Math.sin(a), Math.cos(a));
/** Mola sem balanço: chega depressa e para macio. */
function mola(valor, vel, alvo, rapidez, dt, velMax) {
  const f = 1 + 2 * dt * rapidez, oo = rapidez * rapidez, det = 1 / (f + dt * dt * oo);
  const v = limitar((vel + dt * oo * (alvo - valor)) * det, -velMax, velMax);
  return [valor + dt * v, v];
}

const naPista = (x, z) => x < PISTA.limiteX && z > PISTA.limiteZ;

/**
 * Onde estacionar para alcançar `alvo` sem ficar em cima do risco: o ponto em volta dele mais perto da máquina,
 * dentro da caixa e longe do que ainda falta cavar.
 */
function escolherVaga(m, alvo, trilha) {
  let melhor = null, menor = Infinity;
  for (let k = 0; k < 48; k += 1) {
    const a = (k / 24) * Math.PI * 2, longe = k < 24 ? 1.3 : 1.6; // mais longe, só se precisar
    const x = alvo.x + Math.sin(a) * longe, z = alvo.z + Math.cos(a) * longe;
    if (Math.abs(x) > MARGEM_X || Math.abs(z) > MARGEM_Z || naPista(x, z)) continue;
    let custo = Math.hypot(x - m.x, z - m.z) + z * 0.06 + (k < 24 ? 0 : 0.6); // no empate, fica atrás: não tapa a vista
    for (const q of trilha) custo += Math.max(0, 0.95 - Math.hypot(q.x - x, q.z - z)) * 1.2;
    if (custo < menor) { menor = custo; melhor = { x, z }; }
  }
  return melhor;
}

/** `ponta` = { x, z, apertado }: o mouse já levado para a areia. */
export function mover(m, areia, ponta, dt, soltarGraos, caminhao = null) {
  if (dt <= 0) return;
  const px = limitar(ponta.x, -LARGURA / 2 + 0.24, LARGURA / 2 - 0.24);
  const pz = limitar(ponta.z, -PROFUNDIDADE / 2 + 0.24, PROFUNDIDADE / 2 - 0.24);
  const ate = q => Math.hypot(q.x - m.concha.x, q.z - m.concha.z);

  // ---------------------------------------------------------------- o que a concha está fazendo
  const apertou = ponta.apertado && !m.apertado;
  m.apertado = ponta.apertado;
  m.tempo += dt;
  const cheiaBastante = m.carga > CONCHA.cabe * 0.3;
  const comecar = (modo) => {
    m.modo = modo;
    m.tempo = 0;
    if (modo === 'cava') m.plano = Math.max(LEITO - 0.1, Math.min(LEITO, alturaEm(areia, m.concha.x, m.concha.z) - FUNDURA));
  };
  // Cliques repetidos no mesmo lugar não atropelam a cavada que já começou.
  if (apertou && (m.modo === 'passeia' || Math.hypot(px - m.concha.x, pz - m.concha.z) > 0.35)) {
    const nele = caminhao && noCaminhao(caminhao, px, pz);
    m.marcado = Boolean(nele && caminhao.estado !== 'espera' && m.carga > CONCHA.cabe * 0.1); // ele volta e a concha despeja sozinha
    if (m.marcado) m.tocou = 'jaVou';
    else if (nele && m.carga <= CONCHA.cabe * 0.1) m.tocou = 'buzina';
    else {
      m.sobre = Boolean(nele);
      m.trilha = [nele ? centroDaCacamba(caminhao) : { x: px, z: pz }];
      m.pedido = nele || cheiaBastante ? 'despeja' : 'cava';
      m.modo = 'vai';
      m.tempo = 0;
    }
  } else if (m.apertado && m.modo !== 'passeia' && !m.sobre) {
    const fim = m.trilha[m.trilha.length - 1];
    if (Math.hypot(px - fim.x, pz - fim.z) > 0.05 && !(caminhao && noCaminhao(caminhao, px, pz, 0.2))) m.trilha.push({ x: px, z: pz });
  }
  if (m.marcado && m.modo === 'passeia' && caminhao.estado === 'espera') {
    Object.assign(m, { marcado: false, sobre: true, trilha: [centroDaCacamba(caminhao)], pedido: 'despeja', modo: 'vai', tempo: 0 });
  }
  if (m.modo === 'vai' && (ate(m.trilha[0]) < 0.13 || m.tempo > 5)) comecar(m.pedido);
  if (m.modo === 'cava') {
    // Primeiro a concha entra na areia; depois anda pelo risco.
    if (m.alto < m.plano + 0.1 || m.tempo > 1.2) while (m.trilha.length > 1 && ate(m.trilha[0]) < 0.24) m.trilha.shift();
    if (!m.apertado && m.trilha.length <= 1 && ate(m.trilha[0]) < 0.2 && m.tempo > 1.05) { m.modo = 'passeia'; m.cavadas += 1; }
  } else if (m.modo === 'despeja' && m.carga <= 0 && m.tempo > 0.7) {
    const fim = m.trilha[m.trilha.length - 1];
    // Despejou e ele continuou riscando: segue cavando pelo risco.
    if (Math.hypot(fim.x - m.trilha[0].x, fim.z - m.trilha[0].z) > 0.3) { m.despejadas += 1; comecar('cava'); } else if (!m.apertado) { m.modo = 'passeia'; m.despejadas += 1; }
  }
  const { x: alvoX, z: alvoZ } = m.modo === 'passeia' ? { x: px, z: pz } : m.trilha[0];

  // ---------------------------------------------------------------- esteira: só anda se o braço não alcança ou se está no caminho
  let dx = alvoX - m.x, dz = alvoZ - m.z;
  let dist = Math.hypot(dx, dz) || 0.001;
  const falta = m.modo === 'passeia' ? [] : m.trilha;
  if (!m.destino) {
    const noCaminho = falta.some((q, i) => i % 3 === 0 && Math.hypot(q.x - m.x, q.z - m.z) < 0.78);
    if (dist > ALCANCE.max || dist < ALCANCE.min || noCaminho) m.destino = escolherVaga(m, { x: alvoX, z: alvoZ }, falta);
  } else if (Math.hypot(m.destino.x - alvoX, m.destino.z - alvoZ) > 1.75) m.destino = null; // ele mudou de ideia
  let quer = 0, erro = 0, sentido = 1;
  if (m.destino) {
    // A pista do caminhão fica no meio? Passa primeiro pela quina dela.
    const contorna = (m.z > PISTA.limiteZ && m.destino.x < PISTA.limiteX) || (m.x < PISTA.limiteX && m.destino.z > PISTA.limiteZ);
    const rumoA = contorna ? { x: PISTA.limiteX + 0.12, z: PISTA.limiteZ - 0.12 } : m.destino;
    const ex = rumoA.x - m.x, ez = rumoA.z - m.z, longe = contorna ? 1 : Math.hypot(ex, ez);
    if (longe < 0.09) m.destino = null;
    else {
      // De frente ou de ré, o que virar menos.
      erro = voltaCurta(Math.atan2(ex, ez) - m.frente);
      if (Math.abs(erro) > Math.PI / 2) { erro = voltaCurta(erro + Math.PI); sentido = -1; }
      quer = Math.min(1, longe * 3 + 0.2) * Math.max(0, Math.cos(erro)) ** 3;
    }
  }
  m.velocidade += (quer * sentido - m.velocidade) * Math.min(1, dt * 7);
  const vira = m.destino ? limitar(erro * 5, -2.4, 2.4) * dt : 0;
  if (Math.abs(m.velocidade) > 0.01 || vira) {
    m.frente = voltaCurta(m.frente + vira);
    const passo = m.velocidade * 1.35 * dt;
    m.x = limitar(m.x + Math.sin(m.frente) * passo, -MARGEM_X, MARGEM_X);
    m.z = limitar(m.z + Math.cos(m.frente) * passo, -MARGEM_Z, MARGEM_Z);
    // Na quina da pista do caminhão, escorrega pela beirada em vez de entrar.
    if (naPista(m.x, m.z)) { if (PISTA.limiteX - m.x < m.z - PISTA.limiteZ) m.x = PISTA.limiteX; else m.z = PISTA.limiteZ; }
    m.andado[0] += passo + vira * 0.3;
    m.andado[1] += passo - vira * 0.3;
    dx = alvoX - m.x; dz = alvoZ - m.z; dist = Math.hypot(dx, dz) || 0.001;
  }
  // O peso assenta a areia debaixo das esteiras, andando ou parada.
  for (const lado of [0, 1]) {
    const x = (lado ? 1 : -1) * 0.3;
    amassar(areia, m.x + Math.cos(m.frente) * x, m.z - Math.sin(m.frente) * x, m.frente, m.andado[lado], Math.abs(m.velocidade) > 0.05 || vira !== 0);
  }

  // ---------------------------------------------------------------- giro e alcance
  const pesado = m.modo === 'cava' ? 0.62 : 1;
  const giroAlvo = m.giro + voltaCurta(Math.atan2(dx, dz) - m.giro);
  [m.giro, m.giroV] = mola(m.giro, m.giroV, giroAlvo, 9 * pesado, dt, 3.4 * pesado);
  [m.r, m.rV] = mola(m.r, m.rV, limitar(dist, ALCANCE.min - 0.06, ALCANCE.max + 0.03), 9 * pesado, dt, 3 * pesado);
  const sg = Math.sin(m.giro), cg = Math.cos(m.giro);
  const antesX = m.concha.x, antesZ = m.concha.z;
  m.concha.x = m.x + sg * m.r;
  m.concha.z = m.z + cg * m.r;
  // Para onde a concha vai, de 0 (parada) a 1 (arrastando).
  const vx = (m.concha.x - antesX) / dt, vz = (m.concha.z - antesZ) / dt;
  const pressa = Math.min(1, Math.hypot(vx, vz) / 0.25) / (Math.hypot(vx, vz) || 1);

  // ---------------------------------------------------------------- altura e dobra da concha
  let chao = 0;
  for (const [a, b] of [[0, 0], [0.16, 0], [-0.16, 0], [0, 0.17], [0, -0.17]]) {
    chao = Math.max(chao, alturaEm(areia, m.concha.x + sg * b + cg * a, m.concha.z + cg * b - sg * a));
  }
  if (caminhao) chao = Math.max(chao, topoDoCaminhao(caminhao, m.concha.x, m.concha.z));
  const cheia = m.carga / CONCHA.cabe;
  let viraAlvo = VIRA.carrega;
  let fundoAlvo = chao + 0.2 + 0.14 * cheia; // altura do ponto mais baixo da concha
  let ligeiro = 7, noRisco = false;
  if (m.modo === 'cava') {
    viraAlvo = VIRA.cava - 0.55 * suave(0.2, 1, cheia);
    // O fundo sai reto (a água agradece), mas se passar por um buraco mais fundo ela desce e continua mordendo.
    const h = alturaEm(areia, m.concha.x, m.concha.z);
    if (h < m.alto - 0.03) m.plano = Math.max(LEITO - 0.1, Math.min(m.plano, h - 0.06));
    // Longe do risco (a máquina ainda está se ajeitando), ergue em vez de rasgar o caminho.
    noRisco = ate(m.trilha[0]) < 0.32;
    fundoAlvo = noRisco ? m.plano : chao + 0.08;
    ligeiro = 7;
  } else if (m.modo === 'despeja') {
    viraAlvo = VIRA.solta;
    fundoAlvo = m.sobre ? chao + 0.12 : Math.min(chao + 0.24, 1.4);
  }
  m.vira += (viraAlvo - m.vira) * Math.min(1, dt * (m.modo === 'despeja' ? 4.2 : 6));
  m.alto += limitar((fundoAlvo - m.alto) * Math.min(1, dt * ligeiro), -2.2 * dt, 2.2 * dt);

  const centro = girar(CENTRO, m.vira);
  const pr = m.r - centro[0];
  m.pino.x = m.x + sg * pr;
  m.pino.z = m.z + cg * pr;
  m.pino.y = m.alto - maisBaixo(m.vira);
  const dente = girar(PERFIL[PERFIL.length - 1], m.vira);
  m.boca.x = m.x + sg * (pr + dente[0]);
  m.boca.z = m.z + cg * (pr + dente[0]);
  m.boca.y = m.pino.y + dente[1];

  // ---------------------------------------------------------------- cavar e despejar
  m.cavou = 0;
  if (m.modo === 'cava' && noRisco) {
    const r = cavar(areia, { x: m.concha.x, z: m.concha.z, rumo: m.giro, largura: CONCHA.largura, comprimento: CONCHA.comprimento, base: m.alto, mx: vx * pressa, mz: vz * pressa }, CONCHA.cabe - m.carga);
    if (r.entrou > 0) m.umidade += (0.45 - m.umidade) * Math.min(1, r.entrou / (m.carga + r.entrou));
    m.carga += r.entrou;
    m.cavou = r.tirado;
  } else if (m.modo === 'despeja' && m.vira > 1.35 && m.carga > 0) {
    const sai = Math.min(m.carga, CONCHA.cabe * dt * 1.35 * suave(1.35, 2, m.vira) + CONCHA.cabe * 0.0005);
    m.carga -= sai;
    if (m.carga < 1e-7) m.carga = 0;
    soltarGraos(sai);
  }
  const forca = Math.min(1, m.cavou / dt / 0.05);
  m.esforco += (forca - m.esforco) * Math.min(1, dt * 8);
}

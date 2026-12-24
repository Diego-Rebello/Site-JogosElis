// maquina.js — a escavadeira. Sem three.js.
//
// Cada mão faz uma coisa: as setas andam e giram a máquina; o mouse só mexe o braço; o botão esquerdo cava; o direito solta.
// Cavar é um golpe, como numa escavadeira de verdade: estica, desce de dentes para baixo, puxa para a cabine enquanto a
// concha fecha, e levanta. Segurando o esquerdo e andando, ela não levanta: arrasta a concha e abre um canal.
import { DINO, LAGO, LARGURA, PISTA, PROFUNDIDADE, alturaEm, amassar, cavar, limitar, longeDoDino, suave } from './areia.js';
import { aoLado, noCaminhao, pontoDaCacamba, topoDoCaminhao } from './caminhao.js';

export const BRACO = Object.freeze({ r: 0.2, y: 0.47, lanca: 1.08, antebraco: 0.84 });
export const CONCHA = Object.freeze({ largura: 0.34, comprimento: 0.27, cabe: 0.023 });
export const ALCANCE = Object.freeze({ min: 0.82, max: 1.72 });
const PAREDE_X = LARGURA / 2 - 0.24, PAREDE_Z = PROFUNDIDADE / 2 - 0.24; // até onde a concha vai
const R_MIN = ALCANCE.min - 0.06, R_MAX = ALCANCE.max + 0.03;
export const MARGEM = Object.freeze({ x: PAREDE_X - R_MIN, z: PAREDE_Z - R_MIN }); // de frente para a parede, a concha ainda cabe na caixa
const VIRA = Object.freeze({ carrega: 0.05, arrasta: 0.95, morde: 1.35, solta: 2.2 }); // 0 = boca para cima; crescendo, abre para fora
const FECHA = 0.3; // no fim do puxão
const abertura = g => VIRA.morde - 0.8 * g.cheia; // já com areia dentro, abre menos, para não derramar
const FUNDURA = 0.25; // do canal
const MORDIDA = 0.17; // de um golpe
const PUXAO = 0.74; // quanto a concha anda para a cabine: o braço puxa uns 0,55 e o resto é ela fechando
const PERTO = 0.72; // até onde o golpe traz a concha; espremida na parede, um pouco mais
const LEITO = LAGO.nivel - 0.28; // todo canal nasce abaixo do nível do laguinho: a água sempre corre
/** O mais fundo que a concha vai. Em cima do dinossauro ela raspa os ossos, sem passar por baixo deles. */
const maisFundo = (x, z) => (longeDoDino(x, z) < 1 ? DINO.y - 0.045 : LEITO - 0.1);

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
    x: -2.2, z: 0.5, frente: 1.62, andado: [0, 0], velocidade: 0,
    giro: 1.67, giroV: 0, r: 1.35, rV: 0, alto: 1.4, vira: VIRA.carrega,
    mira: null, alvo: { x: 0, z: 0 }, anel: { x: 0, z: 0 }, golpe: { fase: '', t: 0, p: 0, de: 0, ate: 0, cheia: 0, conta: true, vale: false }, descanso: null, longe: false, guinada: 0, rodou: 0,
    modo: 'passeia', pedido: 'cava', depois: null, botao: { cava: false, solta: false }, sobre: false, tocou: '', marcado: false, tinha: false, tempo: 0,
    plano: 0, carga: 0, umidade: 0,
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

/** O ponto do mundo que uma mira { a: ângulo com a frente da máquina, r: distância } aponta. */
const lugar = (m, q, r = q.r) => ({ x: m.x + Math.sin(m.frente + q.a) * r, z: m.z + Math.cos(m.frente + q.a) * r });
const miraPara = (m, x, z) => {
  const dx = x - m.x, dz = z - m.z, r = Math.hypot(dx, dz);
  return { a: r < 0.25 && m.mira ? m.mira.a : voltaCurta(Math.atan2(dx, dz) - m.frente), r }; // em cima da cabine, não rodopia
};
/** Até onde o braço estica nesse rumo sem a concha sair da caixa. */
const ateAParede = (m, rumo) => {
  const s = Math.sin(rumo), c = Math.cos(rumo);
  return Math.min((PAREDE_X - m.x * Math.sign(s)) / (Math.abs(s) || 1e-6), (PAREDE_Z - m.z * Math.sign(c)) / (Math.abs(c) || 1e-6));
};

/**
 * Um passo. `mando` = { x, z, mira, cava, solta, anda, gira }: o mouse já levado para a areia (só vale com `mira`),
 * os dois botões, e as setas de -1 a 1 (anda: 1 = frente; gira: 1 = esquerda).
 */
export function mover(m, areia, mando, dt, soltarGraos, caminhao = null) {
  if (dt <= 0) return;
  if (!m.mira) m.mira = { a: voltaCurta(m.giro - m.frente), r: m.r };
  m.tempo += dt;

  // ---------------------------------------------------------------- setas: a esteira. Cavando, anda devagar.
  const forca0 = m.modo !== 'cava' ? 1 : m.golpe.fase === 'arrasta' ? 0.45 : 0.15; // no golpe quase para: andar desfaria o puxão
  m.velocidade += ((mando.anda ?? 0) * forca0 - m.velocidade) * Math.min(1, dt * 7);
  m.guinada += ((mando.gira ?? 0) * 1.7 * forca0 - m.guinada) * Math.min(1, dt * 9);
  if (Math.abs(m.velocidade) < 0.004) m.velocidade = 0;
  if (Math.abs(m.guinada) < 0.004) m.guinada = 0;
  const passo = m.velocidade * 1.35 * dt, vira = m.guinada * dt;
  m.frente = voltaCurta(m.frente + vira);
  m.giro += vira; // o braço vai junto
  m.x = limitar(m.x + Math.sin(m.frente) * passo, -MARGEM.x, MARGEM.x);
  m.z = limitar(m.z + Math.cos(m.frente) * passo, -MARGEM.z, MARGEM.z);
  // Na quina da pista do caminhão, escorrega pela beirada em vez de entrar.
  if (naPista(m.x, m.z)) { if (PISTA.limiteX - m.x < m.z - PISTA.limiteZ) m.x = PISTA.limiteX; else m.z = PISTA.limiteZ; }
  m.andado[0] += passo + vira * 0.3;
  m.andado[1] += passo - vira * 0.3;
  m.rodou += Math.abs(passo) + Math.abs(vira) * 0.3;

  // ---------------------------------------------------------------- mouse: para onde o braço aponta
  const olhar = mando.mira
    ? miraPara(m, limitar(mando.x, -PAREDE_X, PAREDE_X), limitar(mando.z, -PAREDE_Z, PAREDE_Z))
    : { a: m.mira.a, r: limitar(m.mira.r, R_MIN, R_MAX) };
  let g = m.golpe;
  const dirige = Boolean(mando.anda || mando.gira);
  // Um clique termina onde foi dado, mesmo se o mouse já saiu de lá; arrastando, o braço segue o mouse.
  if (m.modo === 'passeia' || (m.modo === 'cava' && g.fase === 'arrasta' && mando.cava)) m.mira = olhar;
  // Depois do golpe, a concha cheia fica perto da cabine até o mouse ir para outro lugar.
  if (m.descanso && (Math.abs(olhar.r - m.descanso.r) > 0.1 || Math.abs(voltaCurta(olhar.a - m.descanso.a)) > 0.08)) m.descanso = null;

  // ---------------------------------------------------------------- botões: o que a concha faz
  for (const [botao, pedido] of [['cava', 'cava'], ['solta', 'despeja']]) {
    if (mando[botao] && !m.botao[botao]) {
      const onde = lugar(m, olhar), repetido = m.modo === 'cava' && pedido === 'cava' && Math.hypot(onde.x - m.concha.x, onde.z - m.concha.z) < 0.35;
      if (!repetido) m.depois = { pedido, ...olhar }; // espera a vez: clicar depressa não atropela a cavada
    }
    m.botao[botao] = Boolean(mando[botao]);
  }
  const irAoCaminhao = () => {
    const p = pontoDaCacamba(caminhao, m.x), perto = Math.hypot(p.x - m.x, p.z - m.z) <= R_MAX;
    if (perto) Object.assign(m, { sobre: true, pedido: 'despeja', modo: 'vai', tempo: 0 }); else m.tocou = 'buzina'; // longe: ele chama
  };
  // Segurou o botão e saiu andando, ou levou o mouse: a concha volta para o chão e arrasta.
  if (!mando.cava) g.vale = false;
  if (!m.depois && g.vale && ((m.modo === 'passeia' && (dirige || !m.descanso)) || (m.modo === 'vai' && m.pedido === 'cava' && dirige))) {
    g.conta = m.modo === 'vai';
    Object.assign(m, { modo: 'cava', tempo: 0, descanso: null, mira: olhar });
    Object.assign(g, { fase: 'arrasta', t: 0 });
    m.plano = LEITO;
  }
  if (m.modo === 'passeia' || (m.modo === 'vai' && !m.sobre)) {
    // Cavar e soltar depressa: o segundo clique espera o golpe do primeiro, em vez de tomar o lugar dele.
    if (m.depois && (m.modo === 'passeia' || m.depois.pedido === m.pedido)) {
      const q = m.depois, onde = lugar(m, q);
      m.depois = null;
      m.marcado = false;
      if (!caminhao || !noCaminhao(caminhao, onde.x, onde.z)) Object.assign(m, { mira: { a: q.a, r: q.r }, sobre: false, pedido: q.pedido, modo: 'vai', tempo: 0, golpe: { ...g, vale: q.pedido === 'cava' && Boolean(mando.cava) } });
      else if (q.pedido === 'cava' || m.carga <= CONCHA.cabe * 0.1) m.tocou = 'buzina';
      else if (caminhao.estado !== 'espera') { m.marcado = true; m.tocou = 'jaVou'; } else irAoCaminhao(); // viajando: ele volta e a concha despeja sozinha
    } else if (m.marcado && caminhao.estado === 'espera') { m.marcado = false; irAoCaminhao(); }
  }
  g = m.golpe;
  if (m.sobre && m.modo !== 'passeia') { const p = pontoDaCacamba(caminhao, m.x); m.mira = miraPara(m, p.x, p.z); }
  let mira = m.mira;
  if (caminhao && m.pedido === 'cava' && m.modo !== 'passeia') { // rente ao caminhão, cava do lado dele
    const p = aoLado(caminhao, lugar(m, mira, limitar(mira.r, R_MIN, R_MAX)), 0.24);
    mira = miraPara(m, p.x, p.z);
  }
  const rumo = m.frente + mira.a, naCaixa = (r, min = R_MIN) => Math.min(limitar(r, min, R_MAX), Math.max(R_MIN, ateAParede(m, rumo)));
  const centro0 = girar(CENTRO, m.vira)[0];
  let r = m.descanso ? naCaixa(m.descanso.fica, 0.55) : naCaixa(mira.r);
  if (m.pedido === 'cava' && m.modo === 'vai') {
    // O golpe começa um pouco além do ponto pedido, para passar por ele puxando. Nunca em cima do caminhão.
    let de = naCaixa(Math.max(mira.r + 0.28, 1.36));
    if (caminhao) while (de > R_MIN && mira.r < de && noCaminhao(caminhao, lugar(m, mira, de).x, lugar(m, mira, de).z, 0.22)) de -= 0.04;
    Object.assign(g, { de, ate: Math.max(de < 1 ? 0.6 : PERTO, de - PUXAO), cheia: Math.min(1, m.carga / CONCHA.cabe) });
    r = de;
  } else if (m.modo === 'cava' && g.fase !== 'arrasta') {
    // Quem é puxado é o pino, na ponta do braço, com arranque firme; a concha fecha por cima desse movimento.
    const pinoDe = g.de - girar(CENTRO, abertura(g))[0], pinoAte = g.ate - girar(CENTRO, FECHA)[0];
    r = pinoDe + (pinoAte - pinoDe) * (1 - (1 - g.p) ** 1.7) + centro0;
  }
  else if (m.pedido === 'despeja' && m.modo === 'vai') r = Math.max(R_MIN - 0.05, naCaixa(mira.r) - 0.27); // recolhe, para a boca abrir em cima do alvo
  else if (m.modo === 'despeja') r = naCaixa(mira.r) - 0.12 + centro0; // o pino fica parado e a concha gira nele
  m.alvo = lugar(m, mira, r);
  m.anel = lugar(m, mira, naCaixa(mira.r));
  m.longe = m.mira.r > R_MAX + 0.12;
  const falta = () => Math.hypot(m.alvo.x - m.concha.x, m.alvo.z - m.concha.z);
  if (m.modo === 'vai' && (falta() < 0.13 || m.tempo > 1.6)) {
    m.modo = m.pedido;
    m.tempo = 0;
    m.tinha = m.carga > 0;
    m.descanso = null;
    if (m.modo === 'cava') {
      Object.assign(g, { fase: 'desce', t: 0, p: 0, conta: true });
      m.plano = Math.max(maisFundo(m.concha.x, m.concha.z), alturaEm(areia, m.concha.x, m.concha.z) - MORDIDA);
    }
  } else if (m.modo === 'cava') {
    g.t += dt;
    const passa = (fase) => { g.fase = fase; g.t = 0; };
    if (g.fase !== 'arrasta' && mando.cava && dirige) { passa('arrasta'); m.plano = Math.min(LEITO, m.plano); }
    if (g.fase === 'desce') { if (m.alto < m.plano + 0.15 || g.t > 0.45) passa('puxa'); } else if (g.fase === 'puxa') {
      g.p = Math.min(1, g.p + dt / 0.85);
      if (g.p >= 1) passa('levanta');
    } else if (g.fase === 'arrasta') { if (!mando.cava) passa('levanta'); } else if (g.t > 0.4) {
      m.modo = 'passeia';
      m.descanso = { a: olhar.a, r: olhar.r, fica: m.r };
      if (g.conta) m.cavadas += 1;
    }
  } else if (m.modo === 'despeja' && m.carga <= 0 && m.tempo > 1 && (m.sobre || !mando.solta)) { m.modo = 'passeia'; if (m.tinha) m.despejadas += 1; }

  // O peso assenta a areia debaixo das esteiras, andando ou parada.
  for (const lado of [0, 1]) {
    const x = (lado ? 1 : -1) * 0.3;
    amassar(areia, m.x + Math.cos(m.frente) * x, m.z - Math.sin(m.frente) * x, m.frente, m.andado[lado], Math.abs(m.velocidade) > 0.05 || Math.abs(m.guinada) > 0.05);
  }

  // ---------------------------------------------------------------- giro e alcance
  const pesado = m.modo === 'cava' && g.fase === 'arrasta' ? 0.62 : 1;
  // Pelo caminho mais curto; mas de um lado ao outro ele passa pela frente, nunca por trás, na cara da câmera.
  const agora = voltaCurta(m.giro - m.frente), quer = voltaCurta(mira.a);
  const giroAlvo = m.giro + (Math.abs(quer) < 2.1 && Math.abs(agora) < 2.6 ? quer - agora : voltaCurta(rumo - m.giro));
  [m.giro, m.giroV] = mola(m.giro, m.giroV, giroAlvo, 9 * pesado, dt, 3.4 * pesado);
  [m.r, m.rV] = mola(m.r, m.rV, r, 9 * pesado, dt, 3 * pesado);
  m.r = Math.min(m.r, Math.max(R_MIN, ateAParede(m, m.giro))); // andando de encontro à parede, o braço encolhe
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
  let fundoAlvo = chao + 0.22 + 0.2 * Math.min(1, cheia); // altura do ponto mais baixo da concha: cheia, vai mais alto
  let ligeiro = 7, noRisco = false;
  if (m.modo === 'cava') {
    // O fundo sai reto (a água agradece), mas se passar por um buraco mais fundo ela desce e continua mordendo.
    const h = alturaEm(areia, m.concha.x, m.concha.z);
    if (h < m.alto - 0.03 && (g.fase === 'arrasta' || g.p < 0.6)) m.plano = Math.min(m.plano, h - 0.06);
    m.plano = Math.max(m.plano, maisFundo(m.concha.x, m.concha.z));
    // O mouse pulou para longe, ou a concha está em cima do caminhão: ergue em vez de rasgar o caminho.
    noRisco = falta() < 0.75 && !(caminhao && noCaminhao(caminhao, m.concha.x, m.concha.z, 0.2));
    if (g.fase === 'arrasta') viraAlvo = VIRA.arrasta - 0.55 * suave(0.2, 1, cheia);
    else if (g.fase === 'levanta') noRisco = false;
    else viraAlvo = abertura(g) + (FECHA - abertura(g)) * suave(0.35, 1, g.p); // puxando, a concha fecha
    // Morde raso, aprofunda enquanto puxa e sai em curva para cima: a concha enche aos poucos.
    if (noRisco) fundoAlvo = m.plano + (g.fase === 'arrasta' ? 0 : 0.11 * (1 - suave(0, 0.5, g.p)) + 0.14 * suave(0.6, 1, g.p));
    else if (g.fase !== 'levanta') fundoAlvo = chao + 0.08;
    ligeiro = g.fase === 'desce' ? 10 : 7;
  } else if (m.modo === 'vai' && m.pedido === 'cava') {
    viraAlvo = VIRA.morde - 0.8 * Math.min(1, cheia); // já chega de dentes para baixo; com areia dentro, abre menos
    fundoAlvo = chao + 0.1;
  } else if (m.modo === 'despeja') {
    // Ergue, gira para fora e, no fim, dá uma sacudida para cair o resto.
    viraAlvo = m.carga > 0 || m.tempo < 0.75 ? VIRA.solta : VIRA.carrega;
    if (m.carga > 0 && m.tempo > 0.55 && !m.sobre) m.vira += Math.cos(m.tempo * 30) * 30 * 0.07 * dt;
    fundoAlvo = m.sobre ? chao + 0.12 : Math.min(chao + 0.36, 1.45);
  }
  m.vira += (viraAlvo - m.vira) * Math.min(1, dt * (m.modo === 'despeja' ? 4.6 : 7));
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
  } else if (m.modo === 'despeja' && m.vira > (m.sobre ? 1.6 : 1.05) && m.carga > 0) {
    const sai = Math.min(m.carga, CONCHA.cabe * dt * 1.35 * suave(1.05, 1.9, m.vira) + CONCHA.cabe * 0.0005);
    m.carga -= sai;
    if (m.carga < 1e-7) m.carga = 0;
    soltarGraos(sai);
  }
  const forca = Math.min(1, m.cavou / dt / 0.05);
  m.esforco += (forca - m.esforco) * Math.min(1, dt * 8);
}

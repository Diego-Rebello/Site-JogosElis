/**
 * transito.js — trânsito leve da cidade grande (P20, Etapa C6). Módulo puro, sem three.
 *
 * De 6 a 10 carrinhos e um ônibus andam pelo grafo de ruas, na faixa da direita, como num
 * trilho: em cada cruzamento sorteiam para onde seguir (sem voltar, sem rua sem saída, sem a
 * ponte levadiça nem o parque). Eles **nunca batem no Rael**: freiam quando ele está na frente
 * e, a cada passo, não andam para um ponto que encoste nele. Também param atrás de outro carro
 * do trânsito e diante do que a missão põe na rua (paciente, carro sem combustível).
 *
 * Fora da cidade grande (a cidade de hoje, no trilho) não há trânsito.
 *
 * Uso por quadro: `avancarTransito(transito, dt, { rael, obstaculos })` (muda o estado no lugar,
 * para não criar lixo a cada quadro) e `obstaculosDoTransito(transito)` para o freio de
 * segurança do carro do Rael.
 */
import { obterNo } from './mapa.js';

export const TIPOS_DO_TRANSITO = Object.freeze({
  carrinho: Object.freeze({ velocidade: 4.6, comprimento: 3.4, largura: 1.7, raio: 1.1 }),
  onibus: Object.freeze({ velocidade: 3.6, comprimento: 7.6, largura: 2.1, raio: 1.25 }),
});

export const CORES_DO_TRANSITO = Object.freeze([
  0xe8333a, 0x2f80ed, 0xffcc1f, 0x2fbf5a, 0xff8a3d, 0x8e5bd8, 0xff6fa8, 0x2fbfbf, 0xf4f6f8, 0x5b6b7c,
]);

const FAIXA = 1.1;
const ACELERACAO = 3;
const FRENAGEM = 9;
/** Folga mínima (m) entre a lataria de um carro do trânsito e o carro do Rael. */
export const FOLGA_DO_RAEL = 0.6;
/** Depois de esperar isto (s) por outro carro do trânsito, segue assim mesmo (sem trava eterna). */
const ESPERA_MAXIMA_ENTRE_ELES = 5;
/** Depois de desistir de esperar outro, quantos segundos segue sem olhar para os outros. */
const TEMPO_PASSANDO = 2;
/**
 * Depois de esperar isto (s) pelo Rael, o carro do trânsito some encolhendo e reaparece longe:
 * assim ele nunca prende o Rael (o freio de segurança do Rael também para por ele).
 */
export const ESPERA_MAXIMA_PELO_RAEL = 3;
/** Quanto dura o encolher (e o crescer de volta, ao reaparecer), em segundos. */
export const DURACAO_DO_SUMIR = 0.5;
/** Distância mínima (m) do Rael para reaparecer (a névoa da câmera de trás começa aos 55 m). */
const LONGE_PARA_REAPARECER = 70;
/** Raio da curva (m): o carro começa a virar isto antes do meio do cruzamento. */
const CURVA = 2.6;

function sorteador(semente) {
  let s = (semente >>> 0) || 1;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const unitario = (dx, dz) => {
  const d = Math.hypot(dx, dz) || 1;
  return { x: dx / d, z: dz / d };
};

/**
 * Ruas em que o trânsito anda: o grafo das ruas sem a ponte levadiça, o parque, a garagem e
 * as ruas sem saída (podadas até sobrar só o que tem saída dos dois lados). A rua do semáforo
 * do Centro, no sentido do sinal, fica de fora: o semáforo é do Rael. Devolve
 * `Map<idDoNo, idsDosVizinhos[]>` (sentido de ida: de → para).
 */
export function ruasDoTransito(mapa) {
  const proibidos = new Set(['ponteNorte', 'ponteSul', 'parque', 'garagem']);
  for (const i of mapa.interdicoes || []) proibidos.add(i.no);
  const vizinhos = new Map();
  const ligar = (a, b) => {
    if (!vizinhos.has(a)) vizinhos.set(a, new Set());
    vizinhos.get(a).add(b);
  };
  for (const a of mapa.arestas || []) {
    if (a.ponte || a.portao) continue;
    if (proibidos.has(a.de) || proibidos.has(a.para)) continue;
    ligar(a.de, a.para);
    ligar(a.para, a.de);
  }
  // Poda as pontas que sobraram (um vizinho só) até não sobrar nenhuma.
  let podou = true;
  while (podou) {
    podou = false;
    for (const [no, lista] of vizinhos) {
      if (lista.size >= 2) continue;
      for (const outro of lista) vizinhos.get(outro)?.delete(no);
      vizinhos.delete(no);
      podou = true;
    }
  }
  // O semáforo do Centro: a rua que chega nele vindo do norte, no sentido sul, é só do Rael.
  const sentidos = new Map();
  const noDoSinal = mapa.semaforo ? noMaisPerto(mapa, mapa.semaforo.x, mapa.semaforo.z, vizinhos) : null;
  for (const [no, lista] of vizinhos) {
    const daqui = obterNo(no, mapa);
    const saidas = [...lista].filter(para => {
      if (!noDoSinal) return true;
      const ali = obterNo(para, mapa);
      const rumoSul = Math.abs(ali.x - daqui.x) < 0.01 && ali.z > daqui.z;
      return !(rumoSul && Math.abs(ali.x - noDoSinal.x) < 0.01 && ali.z <= noDoSinal.z && daqui.z >= noDoSinal.z - 30);
    });
    sentidos.set(no, saidas);
  }
  return sentidos;
}

function noMaisPerto(mapa, x, z, vizinhos) {
  let melhor = null;
  let menor = Infinity;
  for (const id of vizinhos.keys()) {
    const n = obterNo(id, mapa);
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < menor) {
      menor = d;
      melhor = n;
    }
  }
  return melhor;
}

/** Pontos da faixa da direita de `de` até o fim da curva em `para` (rumo a `depois`). */
function trechoNaFaixa(mapa, deId, paraId, depoisId, inicio = null) {
  const a = obterNo(deId, mapa);
  const b = obterNo(paraId, mapa);
  const c = obterNo(depoisId, mapa);
  const f1 = unitario(b.x - a.x, b.z - a.z);
  const f2 = unitario(c.x - b.x, c.z - b.z);
  const r1 = { x: -f1.z, z: f1.x };
  const r2 = { x: -f2.z, z: f2.x };
  const pontos = [inicio || { x: a.x + r1.x * FAIXA, z: a.z + r1.z * FAIXA }];
  const produto = r1.x * r2.x + r1.z * r2.z;
  if (produto < -0.5) {
    // Volta (só se não houver outro caminho): contorna o meio do cruzamento.
    pontos.push({ x: b.x + r1.x * FAIXA - f1.x * 2, z: b.z + r1.z * FAIXA - f1.z * 2 });
    pontos.push({ x: b.x + f1.x * 1.2, z: b.z + f1.z * 1.2 });
    pontos.push({ x: b.x + r2.x * FAIXA + f2.x * 2, z: b.z + r2.z * FAIXA + f2.z * 2 });
    return pontos;
  }
  const canto = {
    x: b.x + (FAIXA * (r1.x + r2.x)) / (1 + produto),
    z: b.z + (FAIXA * (r1.z + r2.z)) / (1 + produto),
  };
  if (produto > 0.5) {
    pontos.push(canto);
    return pontos;
  }
  // Curva: Bézier do ponto antes do canto ao ponto depois dele (raio pequeno à direita, maior à esquerda).
  const viraDireita = f1.x * f2.z - f1.z * f2.x < 0;
  const k = viraDireita ? CURVA * 0.55 : CURVA * 1.4;
  const p0 = { x: canto.x - f1.x * k, z: canto.z - f1.z * k };
  const p2 = { x: canto.x + f2.x * k, z: canto.z + f2.z * k };
  for (let i = 0; i <= 4; i += 1) {
    const t = i / 4;
    const u = 1 - t;
    pontos.push({
      x: u * u * p0.x + 2 * u * t * canto.x + t * t * p2.x,
      z: u * u * p0.z + 2 * u * t * canto.z + t * t * p2.z,
    });
  }
  return pontos;
}

function comprimentos(pontos) {
  const lista = [0];
  for (let i = 1; i < pontos.length; i += 1) {
    lista.push(lista[i - 1] + Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].z - pontos[i - 1].z));
  }
  return lista;
}

function escolherProximo(ruas, deId, paraId, sorte) {
  const saidas = (ruas.get(paraId) || []).filter(id => id !== deId);
  if (!saidas.length) return deId;
  return saidas[Math.floor(sorte() * saidas.length)];
}

function montarTrecho(v, mapa, ruas, inicio) {
  v.depois = escolherProximo(ruas, v.de, v.para, v.sorte);
  v.pontos = trechoNaFaixa(mapa, v.de, v.para, v.depois, inicio);
  v.acumulado = comprimentos(v.pontos);
  v.s = 0;
}

function pontoNoTrecho(v, s) {
  const { pontos, acumulado } = v;
  let i = 1;
  while (i < pontos.length - 1 && acumulado[i] < s) i += 1;
  const a = pontos[i - 1];
  const b = pontos[i];
  const trecho = acumulado[i] - acumulado[i - 1] || 1;
  const t = Math.min(1, Math.max(0, (s - acumulado[i - 1]) / trecho));
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    // Rumo no padrão do jogo: frente = (−sen, −cos).
    rumo: Math.atan2(-(b.x - a.x), -(b.z - a.z)),
  };
}

/**
 * Cria o trânsito: `quantidade` carrinhos (6 a 10) e um ônibus, espalhados pelas ruas, longe
 * de `longeDe` (onde o carro do Rael começa). Sem ruas para andar, devolve `null`.
 */
export function criarTransito(mapa, { quantidade = 8, onibus = true, semente = 7, longeDe = null } = {}) {
  if (!mapa?.areas?.length) return null;
  const ruas = ruasDoTransito(mapa);
  const pares = [];
  for (const [de, lista] of ruas) for (const para of lista) pares.push([de, para]);
  if (!pares.length) return null;
  const sorte = sorteador(semente);
  const total = Math.max(6, Math.min(10, quantidade));
  const veiculos = [];
  const usados = new Set();
  let tentativas = 0;
  while (veiculos.length < total + (onibus ? 1 : 0) && tentativas < 500) {
    tentativas += 1;
    const [de, para] = pares[Math.floor(sorte() * pares.length)];
    const chave = `${de}|${para}`;
    if (usados.has(chave)) continue;
    const a = obterNo(de, mapa);
    const b = obterNo(para, mapa);
    const meio = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    if (longeDe && Math.hypot(meio.x - longeDe.x, meio.z - longeDe.z) < 30) continue;
    usados.add(chave);
    usados.add(`${para}|${de}`);
    const tipo = onibus && veiculos.length === 0 ? 'onibus' : 'carrinho';
    const v = {
      id: `${tipo}-${veiculos.length}`,
      tipo,
      cor: tipo === 'onibus' ? 0xffcc1f : CORES_DO_TRANSITO[veiculos.length % CORES_DO_TRANSITO.length],
      de,
      para,
      depois: null,
      pontos: null,
      acumulado: null,
      s: 0,
      x: 0,
      z: 0,
      rumo: 0,
      velocidade: 0,
      esperaPorOutro: 0,
      esperaPeloRael: 0,
      sumindo: 0,
      surgindo: 0,
      parado: false,
      sorte: sorteador(semente * 31 + veiculos.length * 7 + 1),
    };
    montarTrecho(v, mapa, ruas);
    // Começa no meio da rua (não no cruzamento).
    v.s = Math.min(v.acumulado[1] * 0.5, v.acumulado.at(-1));
    Object.assign(v, pontoNoTrecho(v, v.s));
    veiculos.push(v);
  }
  return { mapa, ruas, veiculos, pares, sorte, tempo: 0 };
}

/** Põe `v` numa rua longe do Rael e dos outros carros (para reaparecer fora da vista). */
function reaparecerLonge(transito, v, rael) {
  const { mapa, ruas, pares, sorte, veiculos } = transito;
  for (let tentativa = 0; tentativa < 80; tentativa += 1) {
    const [de, para] = pares[Math.floor(sorte() * pares.length)];
    const a = obterNo(de, mapa);
    const b = obterNo(para, mapa);
    const meio = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    if (rael && Math.hypot(meio.x - rael.x, meio.z - rael.z) < LONGE_PARA_REAPARECER) continue;
    if (veiculos.some(o => o !== v && Math.hypot(o.x - meio.x, o.z - meio.z) < 15)) continue;
    v.de = de;
    v.para = para;
    montarTrecho(v, mapa, ruas);
    v.s = Math.min(v.acumulado[1] * 0.5, v.acumulado.at(-1));
    Object.assign(v, pontoNoTrecho(v, v.s));
    v.velocidade = 0;
    v.esperaPorOutro = 0;
    v.esperaPeloRael = 0;
    v.surgindo = DURACAO_DO_SUMIR;
    return true;
  }
  return false;
}

/** Escala do desenho (0 a 1) enquanto o carro encolhe ou cresce de volta. */
export function escalaDoVeiculo(v) {
  if (v.sumindo > 0) return Math.max(0, v.sumindo / DURACAO_DO_SUMIR);
  if (v.surgindo > 0) return Math.min(1, 1 - v.surgindo / DURACAO_DO_SUMIR);
  return 1;
}

/** O que está na frente de `v` até `alcance` m, dentro da largura da faixa. */
function naFrente(v, x, z, raioOutro, alcance, meiaLarguraOutro = raioOutro) {
  const fx = -Math.sin(v.rumo);
  const fz = -Math.cos(v.rumo);
  const dx = x - v.x;
  const dz = z - v.z;
  const frente = dx * fx + dz * fz;
  const lateral = Math.abs(dx * -fz + dz * fx);
  const tipo = TIPOS_DO_TRANSITO[v.tipo];
  return frente > 0 && frente < alcance + raioOutro + tipo.comprimento / 2
    && lateral < meiaLarguraOutro + tipo.largura / 2 + 0.2;
}

/** Círculos que cobrem a lataria (o ônibus, comprido, vira três). */
function circulosDe(v) {
  const tipo = TIPOS_DO_TRANSITO[v.tipo];
  if (v.tipo !== 'onibus') return [{ x: v.x, z: v.z, raio: tipo.raio }];
  const fx = -Math.sin(v.rumo);
  const fz = -Math.cos(v.rumo);
  const meio = tipo.comprimento / 2 - tipo.raio;
  return [-meio, 0, meio].map(d => ({ x: v.x + fx * d, z: v.z + fz * d, raio: tipo.raio }));
}

function encostaNoRael(circulos, rael) {
  if (!rael) return false;
  const raioRael = rael.raio ?? 1;
  return circulos.some(c => Math.hypot(c.x - rael.x, c.z - rael.z) < c.raio + raioRael + FOLGA_DO_RAEL);
}

/**
 * Conta a espera pelo Rael (ou pelo que a missão pôs na rua); passou de
 * `ESPERA_MAXIMA_PELO_RAEL`, o carro começa a sumir.
 */
function esperarPeloRael(v, peloRael, passo) {
  v.esperaPeloRael = peloRael ? v.esperaPeloRael + passo : 0;
  if (v.esperaPeloRael > ESPERA_MAXIMA_PELO_RAEL) {
    v.sumindo = DURACAO_DO_SUMIR;
    v.esperaPeloRael = 0;
  }
}

/**
 * Avança o trânsito `dt` segundos (muda `transito` no lugar). `rael`: `{ x, z, raio }` do
 * veículo do Rael; `obstaculos`: outras coisas paradas na rua (`{ x, z, raio }`).
 */
export function avancarTransito(transito, dt, { rael = null, obstaculos = [] } = {}) {
  if (!transito || !(dt > 0)) return transito;
  const passo = Math.min(dt, 0.1);
  transito.tempo += passo;
  const { mapa, ruas, veiculos } = transito;
  for (const v of veiculos) {
    const tipo = TIPOS_DO_TRANSITO[v.tipo];
    if (v.sumindo > 0) {
      v.sumindo -= passo;
      if (v.sumindo <= 0) {
        v.sumindo = 0;
        if (!reaparecerLonge(transito, v, rael)) v.surgindo = DURACAO_DO_SUMIR;
      }
      continue;
    }
    if (v.surgindo > 0) v.surgindo = Math.max(0, v.surgindo - passo);
    const alcance = 2.2 + (v.velocidade * v.velocidade) / (2 * FRENAGEM);
    let frear = false;
    let porOutro = false;
    // Só para pelo Rael quando ele está no caminho (na frente, na faixa); se ele só está do lado,
    // o carro segue (e a regra de nunca encostar, mais abaixo, continua valendo).
    let peloRael = Boolean(rael && naFrente(v, rael.x, rael.z, (rael.raio ?? 1) + FOLGA_DO_RAEL, alcance + 0.5));
    // O que a missão põe na rua (o carro sem combustível, o paciente) não sai do lugar: parado
    // atrás dele, conta como esperar pelo Rael (some depois de 3 s). Senão ficava ali para
    // sempre, bem no anel em que o Rael precisa parar.
    for (const o of obstaculos) {
      if (!peloRael && naFrente(v, o.x, o.z, o.raio ?? 0.6, alcance + 1)) peloRael = true;
    }
    frear = peloRael;
    // Passou de ESPERA_MAXIMA_ENTRE_ELES esperando outro, segue sem olhar para os outros por
    // TEMPO_PASSANDO segundos (antes valia um quadro só, e o carro andava de centímetro em
    // centímetro).
    const passando = v.esperaPorOutro >= ESPERA_MAXIMA_ENTRE_ELES;
    if (!frear && !passando) {
      for (const outro of veiculos) {
        if (outro === v) continue;
        // Mede de lado pela largura de verdade do outro (o círculo é mais largo): quem vem na
        // outra faixa, na mão contrária, não está na frente.
        const meiaLargura = TIPOS_DO_TRANSITO[outro.tipo].largura / 2;
        if (circulosDe(outro).some(c => naFrente(v, c.x, c.z, c.raio, alcance + 0.8, meiaLargura))) {
          frear = true;
          porOutro = true;
          break;
        }
      }
    }
    if (passando) {
      v.esperaPorOutro += passo;
      if (v.esperaPorOutro > ESPERA_MAXIMA_ENTRE_ELES + TEMPO_PASSANDO) v.esperaPorOutro = 0;
    } else {
      v.esperaPorOutro = porOutro ? v.esperaPorOutro + passo : 0;
    }

    const alvo = frear ? 0 : tipo.velocidade;
    v.velocidade = alvo > v.velocidade
      ? Math.min(alvo, v.velocidade + ACELERACAO * passo)
      : Math.max(alvo, v.velocidade - FRENAGEM * passo);
    if (v.velocidade <= 0) {
      v.parado = true;
      esperarPeloRael(v, peloRael, passo);
      continue;
    }

    // Anda, mas nunca para um ponto que encoste no Rael.
    let s = v.s + v.velocidade * passo;
    let trocarTrecho = s >= v.acumulado.at(-1);
    const ponto = pontoNoTrecho(v, Math.min(s, v.acumulado.at(-1)));
    const candidato = { ...v, ...ponto };
    if (encostaNoRael(circulosDe(candidato), rael)) {
      v.velocidade = 0;
      v.parado = true;
      esperarPeloRael(v, true, passo);
      continue;
    }
    v.esperaPeloRael = 0;
    v.parado = false;
    if (trocarTrecho) {
      const sobra = s - v.acumulado.at(-1);
      const fim = v.pontos.at(-1);
      v.de = v.para;
      v.para = v.depois;
      montarTrecho(v, mapa, ruas, fim);
      s = Math.min(sobra, v.acumulado.at(-1));
      trocarTrecho = false;
    }
    v.s = s;
    Object.assign(v, pontoNoTrecho(v, s));
  }
  return transito;
}

/**
 * Obstáculos vivos para o freio de segurança do carro do Rael (e para a colisão macia): um
 * círculo por carrinho e três pelo ônibus.
 */
export function obstaculosDoTransito(transito) {
  if (!transito) return [];
  // O que está sumindo já não segura o Rael (é justamente para ele poder seguir).
  return transito.veiculos.filter(v => !(v.sumindo > 0)).flatMap(circulosDe);
}

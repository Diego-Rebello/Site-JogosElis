// voar.js — o voo do Pteranodonte (Etapa 4A, PURO: sem three e sem DOM).
//
// Quem joga só aponta: ↑ voa, ← → viram, e a altura é automática. Ele fica a 14 m do chão, começa a subir antes do
// vulcão e vai sozinho para a altura da estrela, da argola ou da pedra que está à frente. Solto, plana no lugar.

import { limitar, passoSuave } from '../../Games/ilhas-dos-dragoes/mundo.js';
import { CAPITULOS_PRONTOS, MISSAO_POR_ID, estrelasDisponiveis } from './dados.js';
import { lugarAgora, missaoAberta } from './lugares.js';
import * as V from './vale.js';

export const DADOS_VOO = Object.freeze({
  voar: 10, correr: 13, re: 3, giro: 1.6, raio: 0.6,
  altura: 14,   // m acima do chão, sem nada para pegar
  folga: 5,     // m acima do chão quando desce até a altura de um alvo
  vertical: 9,  // m/s para cima ou para baixo
});
export const ALCANCE_DO_ALVO = 35;
/** Acima disto ele está “no alto”: passar por cima de um ovo ou de um amigo não conta como encostar. */
export const ALTURA_NO_ALTO = 4.5;

const RAMPA = 0.55;             // m de subida por metro à frente, na conta antecipada do relevo
const OLHA_ATE = 44;            // m
const ANGULO_DO_ALVO = 40;      // graus para cada lado
const ANGULO_DA_MIRA = 16;      // sem virar, o rumo se acerta sozinho até este erro
const GIRO_DA_MIRA = 32;        // graus/s
const BORDA_MACIA = 14;         // m antes do limite do vale em que ele começa a virar sozinho
const TEMPO_PARA_CORRER = 1.2;
const GRAUS = 180 / Math.PI;

const frenteDe = rumo => [Math.sin(rumo / GRAUS), -Math.cos(rumo / GRAUS)];
const erroDeRumo = (de, para) => ((para - de + 540) % 360) - 180;
const normalizar = g => ((g % 360) + 360) % 360;

export function estaNoAlto(estado, alturaDoChao = V.alturaDoChao) {
  return Boolean(estado?.voo) && estado.y - alturaDoChao(estado.x, estado.z) > ALTURA_NO_ALTO;
}

/**
 * Desce até as pedras do vulcão? Com a Missão 11 no alto da tela, ou quando é a vez dela: argolas prontas e nada começado.
 * Fora disso não, senão ele mergulharia toda vez que passasse por uma pedra.
 */
function buscaPedras(estado) {
  if (estado.atual) return estado.atual.id === 'm11';
  return Boolean(estado.concluidas?.m10?.feita) && missaoAberta(estado, 'm11');
}

/** O que ele pode ir buscar voando agora, cada um com a altura certa. */
export function alvosDoVoo(estadoMissoes, estadoEstrelas, capitulos = CAPITULOS_PRONTOS) {
  const alvos = [];
  for (const e of estrelasDisponiveis(capitulos)) {
    if (e.como === 'voo' && !estadoEstrelas?.pegas.has(e.id)) alvos.push({ tipo: 'estrela', id: e.id, x: e.x, y: V.alturaDaEstrela(e), z: e.z, folga: DADOS_VOO.folga });
  }
  const itensDe = id => (estadoMissoes?.atual?.id === id ? estadoMissoes.atual.itens : estadoMissoes?.parciais?.[id]);
  if (MISSAO_POR_ID.m10?.capitulo <= capitulos && missaoAberta(estadoMissoes, 'm10')) {
    const i = (itensDe('m10') ?? [false]).indexOf(false);
    const { x, y, z } = lugarAgora(estadoMissoes, 'm10', Math.max(0, i));
    alvos.push({ tipo: 'argola', id: `argola-${i}`, x, y, z, folga: DADOS_VOO.folga });
  }
  const m11 = MISSAO_POR_ID.m11;
  if (m11 && estadoMissoes?.carregando?.missaoId === 'm11') {
    alvos.push({ tipo: 'cratera', id: 'cratera', x: V.CRATERA.x, y: V.alturaDoChao(V.CRATERA.x + V.CRATERA.beirada + 1, V.CRATERA.z) + 7.5, z: V.CRATERA.z, folga: DADOS_VOO.folga });
  } else if (m11?.capitulo <= capitulos && estadoMissoes && !estadoMissoes.carregando && buscaPedras(estadoMissoes)) {
    const itens = itensDe('m11') ?? [];
    m11.itens.forEach((id, i) => {
      const p = lugarAgora(estadoMissoes, 'm11', i);
      if (!itens[i]) alvos.push({ tipo: 'pedra', id, x: p.x, y: V.alturaDoChao(p.x, p.z) + 2.2, z: p.z, folga: 1.6 });
    });
  }
  return alvos;
}

/** O alvo à frente, a até 35 m, de preferência o mais perto e o mais reto. */
export function alvoDaFrente(estado, alvos = []) {
  let melhor = null;
  let menor = Infinity;
  for (const a of alvos) {
    const dist = Math.hypot(a.x - estado.x, a.z - estado.z);
    if (dist > ALCANCE_DO_ALVO) continue;
    const erro = erroDeRumo(estado.rumo, Math.atan2(a.x - estado.x, -(a.z - estado.z)) * GRAUS);
    if (Math.abs(erro) > ANGULO_DO_ALVO && dist > 4) continue;
    const nota = dist * (1 + Math.abs(erro) / 40);
    if (nota < menor) { menor = nota; melhor = { ...a, dist, erro }; }
  }
  return melhor;
}

/** Altura mínima agora para passar `folga` metros acima de tudo o que vem pela frente, subindo aos poucos. */
export function alturaDeCruzeiro(x, z, rumo, folga = DADOS_VOO.altura, { alturaDoChao = V.alturaDoChao, ate = OLHA_ATE } = {}) {
  const [fx, fz] = frenteDe(rumo);
  let y = alturaDoChao(x, z) + folga;
  for (let s = 4; s <= ate; s += 4) y = Math.max(y, alturaDoChao(x + fx * s, z + fz * s) + folga - s * RAMPA);
  return y;
}

export function decolar(estado) {
  if (estado?.especie !== 'ptero') return false;
  if (estado.voo?.fase === 'voando') return false;
  const vy = estado.voo ? 0 : 4; // o pulinho da decolagem; no meio do pouso, só volta a subir
  estado.voo = { fase: 'voando', vy, tempo: estado.voo ? 1 : 0, tempoFrente: 0, alvo: null };
  estado.naAgua = false;
  return true;
}

/** O lugar livre mais perto de (x, z) para um dino a pé: nem água funda, nem pedra, nem lava. */
export function lugarDePouso(x, z, { obstaculos = [], alturaDoChao = V.alturaDoChao, raioDoVale = V.RAIO_DO_VALE } = {}) {
  const livre = (px, pz) => Math.hypot(px, pz) <= raioDoVale - 1
    && alturaDoChao(px, pz) >= -0.3
    && obstaculos.every(o => Math.hypot(o.x - px, o.z - pz) >= o.raio + DADOS_VOO.raio + 0.4);
  if (livre(x, z)) return { x, z };
  for (let r = 0.75; r <= 70; r += 0.75) {
    const n = Math.max(12, Math.ceil(r * 3));
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const [px, pz] = [x + Math.sin(a) * r, z - Math.cos(a) * r];
      if (livre(px, pz)) return { x: px, z: pz };
    }
  }
  return { x: V.LARGADA.x, z: V.LARGADA.z };
}

export function pousar(estado, opcoes = {}) {
  if (estado?.voo?.fase !== 'voando') return false;
  const { alturaDoChao = V.alturaDoChao } = opcoes;
  const [fx, fz] = frenteDe(estado.rumo);
  const embalo = Math.max(0, Math.min(8, estado.velocidade * 0.8));
  const para = lugarDePouso(estado.x + fx * embalo, estado.z + fz * embalo, opcoes);
  const dist = Math.hypot(para.x - estado.x, para.z - estado.z);
  const desce = Math.max(0, estado.y - alturaDoChao(para.x, para.z));
  estado.voo = {
    ...estado.voo,
    fase: 'pousando',
    tempo: 0,
    alvo: null,
    de: { x: estado.x, y: estado.y, z: estado.z },
    para: { ...para, y: alturaDoChao(para.x, para.z) },
    duracao: limitar(Math.max(dist / 9, desce / 9), 0.7, 3),
  };
  return true;
}

function passoPousar(estado, h, alturaDoChao) {
  const v = estado.voo;
  const [x0, y0, z0] = [estado.x, estado.y, estado.z];
  v.tempo += h;
  const u = Math.min(1, v.tempo / v.duracao);
  const anda = 1 - (1 - u) ** 2;
  estado.x = v.de.x + (v.para.x - v.de.x) * anda;
  estado.z = v.de.z + (v.para.z - v.de.z) * anda;
  const desce = v.de.y + (v.para.y - v.de.y) * passoSuave(0, 1, u);
  estado.y = Math.max(desce, alturaDoChao(estado.x, estado.z) + (1 - u) * 1.2);
  v.vy = (estado.y - y0) / h;
  const andou = Math.hypot(estado.x - x0, estado.z - z0);
  if (Math.hypot(v.para.x - v.de.x, v.para.z - v.de.z) > 4 && andou > 0.02) {
    const erro = erroDeRumo(estado.rumo, Math.atan2(estado.x - x0, -(estado.z - z0)) * GRAUS);
    estado.rumo = normalizar(estado.rumo + limitar(erro, -170 * h, 170 * h));
  }
  estado.velocidade = andou / h;
  estado.giro *= Math.exp(-8 * h);
  if (u < 1) return false;
  Object.assign(estado, { voo: null, y: alturaDoChao(estado.x, estado.z), velocidade: 0, tempoFrente: 0, giro: 0 });
  return true;
}

/**
 * Um quadro no ar. Devolve o mesmo que `passoAndar`, mais `pousou`.
 * `alvos` vem de `alvosDoVoo`; `estado.voo.alvo` guarda o que ele está indo buscar.
 */
export function passoVoar(estado, entrada = {}, dt = 0, {
  obstaculos = [], alvos = [], alturaDoChao = V.alturaDoChao, raioDoVale = V.RAIO_DO_VALE,
} = {}) {
  const ev = { andou: 0, passoDado: false, respingo: false, entrouNaAgua: false, naAgua: false, correndo: false, impacto: null, emCabecada: false, pousou: false };
  const total = limitar(dt, 0, 0.1);
  if (!estado.voo || total <= 0) return ev;
  const D = DADOS_VOO;
  const n = Math.max(1, Math.ceil(total / 0.025));
  const h = total / n;

  for (let s = 0; s < n; s += 1) {
    const v = estado.voo;
    if (v.fase === 'pousando') {
      if (passoPousar(estado, h, alturaDoChao)) { ev.pousou = true; return ev; }
      continue;
    }
    v.tempo += h;
    const { frente = false, tras = false, esquerda = false, direita = false } = entrada;
    const vira = (direita ? 1 : 0) - (esquerda ? 1 : 0);
    const alvo = alvoDaFrente(estado, alvos);
    v.alvo = alvo;

    // ---- rumo: teclas, mira macia e a borda do vale
    estado.giro += (vira - estado.giro) * (1 - Math.exp(-(vira ? 7 : 11) * h));
    if (!vira && Math.abs(estado.giro) < 1e-3) estado.giro = 0;
    estado.rumo += estado.giro * D.giro * GRAUS * h;
    if (alvo && frente && !vira && alvo.dist > 3 && Math.abs(alvo.erro) <= ANGULO_DA_MIRA) {
      estado.rumo += limitar(alvo.erro, -GIRO_DA_MIRA * h, GIRO_DA_MIRA * h);
    }
    let [fx, fz] = frenteDe(estado.rumo);
    const dCentro = Math.hypot(estado.x, estado.z);
    const perto = limitar((dCentro - (raioDoVale - BORDA_MACIA)) / BORDA_MACIA, 0, 1);
    const paraFora = dCentro > 1 ? (estado.x * fx + estado.z * fz) / dCentro : 0;
    if (perto > 0 && paraFora > -0.15 && estado.velocidade > 1) {
      // positivo vira à direita: escolhe o lado em que falta menos para acompanhar a serra
      const lado = fx * estado.z - fz * estado.x >= 0 ? -1 : 1;
      estado.rumo += lado * perto * (paraFora + 0.15) * 2.4 * GRAUS * h;
      [fx, fz] = frenteDe(estado.rumo);
    }
    estado.rumo = normalizar(estado.rumo);

    // ---- altura automática
    const seguro = alturaDeCruzeiro(estado.x, estado.z, estado.rumo, alvo?.folga ?? D.folga, { alturaDoChao, ate: alvo ? Math.min(OLHA_ATE, alvo.dist + 4) : OLHA_ATE });
    const quer = alvo ? Math.max(alvo.y, seguro) : alturaDeCruzeiro(estado.x, estado.z, estado.rumo, D.altura, { alturaDoChao });
    const vyAlvo = limitar((quer - estado.y) * 1.7, -D.vertical, D.vertical);
    v.vy += limitar(vyAlvo - v.vy, -30 * h, 30 * h);

    // ---- velocidade: mais devagar na decolagem, contra a encosta e quando falta altura para o alvo
    v.tempoFrente = frente && !tras ? v.tempoFrente + h : 0;
    let quanto = 0;
    if (frente && !tras) quanto = D.voar + (D.correr - D.voar) * limitar((v.tempoFrente - TEMPO_PARA_CORRER) / 0.6, 0, 1);
    else if (tras && !frente) quanto = -D.re;
    if (quanto > 0) {
      const doChao = estado.y - alturaDoChao(estado.x, estado.z);
      quanto *= limitar(doChao / 4, 0.3, 1);
      quanto *= limitar(1 - (seguro - estado.y) / 6, 0.12, 1);
      if (alvo) quanto = Math.min(quanto, Math.max(3.5, alvo.dist / (Math.abs(quer - estado.y) / 7.5 + 0.12)));
    }
    estado.velocidade += limitar(quanto - estado.velocidade, -26 * h, 18 * h);
    if (quanto === 0 && Math.abs(estado.velocidade) < 0.02) estado.velocidade = 0;

    const [x0, z0] = [estado.x, estado.z];
    estado.x += fx * estado.velocidade * h;
    estado.z += fz * estado.velocidade * h;
    estado.y += v.vy * h;

    // O ímã da argola: a até 3 m do centro ele escorrega para o meio, e a asa não raspa no aro.
    if (alvo?.tipo === 'argola' && alvo.dist < 14) {
      const lateral = (estado.x - alvo.x) * fz - (estado.z - alvo.z) * fx;
      if (Math.abs(lateral) <= 3) {
        const puxa = lateral * (1 - Math.exp(-2.2 * h));
        estado.x -= fz * puxa;
        estado.z += fx * puxa;
      }
    }

    // ---- baixinho, os troncos e as pedras ainda seguram
    for (const o of obstaculos) {
      if (o.tipo === 'cratera') continue;
      const soma = o.raio + D.raio;
      const dx = estado.x - o.x;
      const dz = estado.z - o.z;
      if (Math.abs(dx) >= soma || Math.abs(dz) >= soma) continue;
      const d = Math.hypot(dx, dz);
      if (d >= soma || estado.y > alturaDoChao(o.x, o.z) + (o.alto ?? 5) + 0.8) continue;
      estado.x = o.x + (d > 1e-4 ? dx / d : 1) * soma;
      estado.z = o.z + (d > 1e-4 ? dz / d : 0) * soma;
    }
    const d = Math.hypot(estado.x, estado.z);
    if (d > raioDoVale) {
      estado.x *= raioDoVale / d;
      estado.z *= raioDoVale / d;
    }
    // Garantia: nunca entra no chão. Depois de decolar, nem encosta.
    const chao = Math.max(V.NIVEL_DA_AGUA, alturaDoChao(estado.x, estado.z));
    const piso = chao + Math.min(1.4, v.tempo * 1.6);
    if (estado.y < piso) { estado.y = piso; v.vy = Math.max(0, v.vy); }
    ev.andou += Math.hypot(estado.x - x0, estado.z - z0);
  }
  return ev;
}

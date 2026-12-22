// sete-luzes.js — a noite das sete luzes: o voo em V, a volta pelas 7 casas, o desenho, as luzes que viram
// estrelas e o cartão final (PURO).
//
// A constelação dela fica ao norte (az = 0°, elev = 32°), longe (> 15°) do Cruzeiro do Sul, das Três Marias,
// de Vênus e do arco da Lua (62° de elevação). A câmera final fica em (-45, 235, -60), de onde as 7 lanternas
// aparecem sem nenhum obstáculo.

import { DONOS_DAS_CASAS, MAX_LINHAS_DA_CONSTELACAO } from './casas-base.js';
import { CASAS, PECAS, pisoEm, pontoDaCasa } from './casas-lugares.js';
import { CORRENTE_DE_AR, ILHAS_DO_CEU, alturaDoTerreno } from './mundo.js';

export const CAMERA_SETE_LUZES = Object.freeze({ x: -45, y: 235, z: -60 });
export const SUGESTOES_CONSTELACAO = Object.freeze([
  'Sete Luzes',
  'Asa Brilhante',
  'Caminho dos Dragões',
  'Céu do Ninho',
]);

export const FALAS_SETE_LUZES = Object.freeze({
  brasa: 'Daqui de cima, o Monte Brasa parece uma estrelinha quente!',
  gelo: 'Olha o brilho azul dos Picos Gelados!',
  folha: 'Meu jardim verde acendeu junto com a Floresta!',
  agua: 'A Lagoa de Cristal está refletindo a minha luz!',
  nuvem: 'Aqui no alto, a casa da nuvem acena para todas as outras!',
  cristal: 'O Cânion Cantante mandou um raio de luz para a noite!',
  lua: 'E a casa da lua completa as sete luzes do arquipélago!',
});

/** Segundos: a volta começa no escuro, para em cada casa o tempo de ler a frase, e acaba com as 7 acesas. */
export const TEMPO_ANTES_DAS_LUZES = 1.6;
export const TEMPO_POR_LUZ = 4.4;
export const TEMPO_CENA_SETE_LUZES = TEMPO_ANTES_DAS_LUZES + TEMPO_POR_LUZ * DONOS_DAS_CASAS.length + 1;

/** Direção central da constelação no céu (norte, 32° acima do horizonte). */
const ELEV_CONSTELACAO_RAD = (32 * Math.PI) / 180;
export const DIR_CONSTELACAO = Object.freeze({
  x: 0,
  y: Math.sin(ELEV_CONSTELACAO_RAD),
  z: -Math.cos(ELEV_CONSTELACAO_RAD),
});

/** Coordenada 3D de cada lanterna pronta. */
export function posicaoLanterna(id) {
  const c = CASAS[id];
  const L = PECAS[id]?.lanterna;
  const p = L ? pontoDaCasa(id, L.x, L.z) : { x: c.x, z: c.z };
  return { x: p.x, y: (c.piso ?? 12) + 2.3, z: p.z };
}

/** Confere se a linha reta entre dois pontos não corta o terreno nem nenhuma ilha do céu. */
export function linhaDeVisaoLivre(origem, destino, passos = 600) {
  for (let i = 1; i < passos; i += 1) {
    const u = i / passos;
    const x = origem.x + (destino.x - origem.x) * u;
    const y = origem.y + (destino.y - origem.y) * u;
    const z = origem.z + (destino.z - origem.z) * u;
    if (alturaDoTerreno(x, z) > y) return false;
    if (ILHAS_DO_CEU.some(k => Math.hypot(x - k.x, z - k.z) < k.raio && y < k.y + 1 && y > k.y - k.raio * 0.9)) {
      return false;
    }
  }
  return true;
}

/** Os 7 pontos das luzes normalizados em `[0.12..0.88]` com o mesmo desenho do mapa da folha 1. */
export const PONTOS_CONSTELACAO = (() => {
  const coords = DONOS_DAS_CASAS.map(id => ({ id, x: CASAS[id].x, z: CASAS[id].z }));
  const xs = coords.map(c => c.x);
  const zs = coords.map(c => c.z);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  return Object.freeze(coords.map((c, i) => Object.freeze({
    indice: i,
    id: c.id,
    u: 0.14 + ((c.x - minX) / spanX) * 0.72,
    v: 0.14 + ((c.z - minZ) / spanZ) * 0.72,
    cor: CASAS[c.id].cor,
  })));
})();

/** Onde a luz `i` fica num desenho de `w` × `h` pixels, com folga para o círculo e o número. */
export function posicaoNoDesenho(i, w, h) {
  const { u, v } = PONTOS_CONSTELACAO[i];
  return { x: u * w, y: v * h };
}

const VOLTA = Math.PI * 2;
/** Para que lado (rad, 0 = norte, crescendo para leste) e quanto para baixo a câmera olha cada lanterna. */
const olharPara = (id) => {
  const p = posicaoLanterna(id);
  const dx = p.x - CAMERA_SETE_LUZES.x;
  const dz = p.z - CAMERA_SETE_LUZES.z;
  return { az: Math.atan2(dx, -dz), el: Math.atan2(p.y - CAMERA_SETE_LUZES.y, Math.hypot(dx, dz)) };
};

/** A ordem da volta: sempre para a direita, e a casa da lua por último (a frase dela fecha a conta das sete). */
export const ORDEM_CENA_LUZES = (() => {
  const roda = [...DONOS_DAS_CASAS].sort((a, b) => olharPara(a).az - olharPara(b).az);
  const lua = roda.indexOf('lua');
  return Object.freeze([...roda.slice(lua + 1), ...roda.slice(0, lua + 1)]);
})();

/** Os olhares da volta inteira: sai da casa da lua, ainda apagada, e volta a ela. O azimute só cresce. */
const OLHARES = (() => {
  const lista = [olharPara('lua')];
  for (const id of ORDEM_CENA_LUZES) {
    const { az, el } = olharPara(id);
    const antes = lista[lista.length - 1].az;
    const anda = (((az - antes) % VOLTA) + VOLTA) % VOLTA;
    lista.push({ az: antes + (anda < 1e-6 ? VOLTA : anda), el });
  }
  return Object.freeze(lista);
})();

const chaveLinha = (a, b) => `${Math.min(a, b)}:${Math.max(a, b)}`;

/** Adiciona ou remove uma linha entre `a` e `b` (sem repetir, sem ligar ponto nele mesmo, máx. 12). */
export function alternarLinhaConstelacao(linhas = [], a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || a < 0 || a >= 7 || b < 0 || b >= 7) return [...linhas];
  const alvo = chaveLinha(a, b);
  const existe = linhas.findIndex(([x, y]) => chaveLinha(x, y) === alvo);
  if (existe >= 0) return linhas.filter((_, i) => i !== existe);
  if (linhas.length >= MAX_LINHAS_DA_CONSTELACAO) return [...linhas];
  return [...linhas, [a, b]];
}

/** Adiciona uma linha ignorando duplicatas, ponto igual e limite de 12. */
export function adicionarLinhaConstelacao(linhas = [], a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a === b || a < 0 || a >= 7 || b < 0 || b >= 7) return [...linhas];
  const alvo = chaveLinha(a, b);
  if (linhas.some(([x, y]) => chaveLinha(x, y) === alvo)) return [...linhas];
  if (linhas.length >= MAX_LINHAS_DA_CONSTELACAO) return [...linhas];
  return [...linhas, [a, b]];
}

export const podeConfirmarConstelacao = linhas => Array.isArray(linhas) && linhas.length >= 1 && linhas.length <= MAX_LINHAS_DA_CONSTELACAO;

export function nomeFinalConstelacao(texto = '') {
  const limpo = String(texto ?? '').replace(/\s+/g, ' ').trim().slice(0, 24);
  return limpo || SUGESTOES_CONSTELACAO[0];
}

const noCeu = (az, el, raio) => [Math.cos(el) * Math.sin(az) * raio, Math.sin(el) * raio, -Math.cos(el) * Math.cos(az) * raio];
/** Onde cada estrela fica: ±12° para os lados do norte e ±7° de altura, em volta dos 32°. */
const lugarDaEstrela = pt => ({ az: (pt.u - 0.5) * 0.42, el: ELEV_CONSTELACAO_RAD + (0.5 - pt.v) * 0.24 });

/** Coordenadas 3D na abóbada (`raio = 2150`), ao norte, 32° acima do horizonte. */
export function posicoesConstelacaoNoCeu(raio = 2150) {
  return PONTOS_CONSTELACAO.map((pt) => {
    const { az, el } = lugarDaEstrela(pt);
    return noCeu(az, el, raio);
  });
}

const limitar = v => Math.max(0, Math.min(1, v));
const suave = (v) => { const u = limitar(v); return u * u * (3 - 2 * u); };

// ---------------- Voo em V dos 7 jovens (do Ninho até ceu-4) ----------------

/** Ela já está lá em cima, na ilha do céu mais alta. */
const TOPO = Object.freeze({ x: -45, z: -165, raio: 32, y: 152 });
export const noTopoDasSeteLuzes = p => Boolean(p) && Math.hypot(p.x - TOPO.x, p.z - TOPO.z) <= TOPO.raio && (p.y ?? 0) >= TOPO.y;

const SAIDA_NINHO = Object.freeze({ x: 0, y: 36, z: 250 });
/**
 * O caminho que ela também consegue fazer: do Ninho até a corrente de ar, que sobe, e dali para a ilha. Reto do Ninho
 * até o alto, o V passava por dentro de uma ilha do céu, e ela, sem a corrente, não tinha como subir atrás.
 */
export const ROTA_DO_V = Object.freeze([
  Object.freeze({ x: 0, y: 46, z: 190 }),
  Object.freeze({ x: CORRENTE_DE_AR.x, y: 50, z: CORRENTE_DE_AR.z }),
  Object.freeze({ x: CORRENTE_DE_AR.x, y: 180, z: CORRENTE_DE_AR.z }),
  Object.freeze({ x: -45, y: 180, z: -150 }),
]);
export const TEMPO_DE_REUNIR = 5;
/** Além de 60 m, eles param e dão voltas; além de 130, vão buscar; a 35, seguem. A folga entre os três evita o vaivém. */
const LONGE = 60;
const LONGE_DEMAIS = 130;
const PERTO_DE_NOVO = 35;
const VELOCIDADE_DO_V = 20;
const VELOCIDADE_DA_BUSCA = 30;
const SUBIDA_DO_V = 12;
const RAIO_DA_ESPERA = 14;

function posicoesEmV({ x, y, z }, giro, ordem) {
  const fx = Math.sin(giro);
  const fz = Math.cos(giro);
  const jovens = {};
  ordem.forEach((esp, idx) => {
    const lado = idx % 2 === 1 ? -1 : 1;
    const fila = Math.ceil(idx / 2);
    jovens[esp] = {
      x: x - fx * fila * 6.5 + fz * lado * fila * 5.2,
      y: y + fila * 0.5,
      z: z - fz * fila * 6.5 - fx * lado * fila * 5.2,
      giro,
      pose: 'voando',
      noAr: true,
    };
  });
  return jovens;
}

/** `lugares`: onde cada um está agora (`{ brasa: { x, y, z } }`); dali ele decola até o lugar dele no V. */
export function criarVooSeteLuzes(ordem = DONOS_DAS_CASAS, lugares = {}) {
  const fila = Array.isArray(ordem) && ordem.length === 7 ? [...ordem] : [...DONOS_DAS_CASAS];
  const giro = Math.atan2(ROTA_DO_V[0].x - SAIDA_NINHO.x, ROTA_DO_V[0].z - SAIDA_NINHO.z);
  const voo = {
    ordem: fila, ...SAIDA_NINHO, giro, fase: 'reunindo', t: 0, trecho: 0, volta: null, lugares,
  };
  return { ...voo, jovens: jovensReunindo(voo) };
}

function jovensReunindo(voo) {
  const vaga = posicoesEmV(voo, voo.giro, voo.ordem);
  const u = suave(voo.t / TEMPO_DE_REUNIR);
  for (const esp of voo.ordem) {
    const de = voo.lugares[esp];
    if (!de) continue;
    const v = vaga[esp];
    const giro = u < 0.95 ? Math.atan2(v.x - de.x, v.z - de.z) : v.giro;
    vaga[esp] = {
      ...v, x: de.x + (v.x - de.x) * u, y: de.y + (v.y - de.y) * u + Math.sin(u * Math.PI) * 6, z: de.z + (v.z - de.z) * u, giro,
    };
  }
  return vaga;
}

/** Um passo reto até `alvo`. Subindo na corrente de ar, eles não viram para trás. */
function irAte(voo, alvo, velocidade, dt) {
  const dx = alvo.x - voo.x;
  const dy = alvo.y - voo.y;
  const dz = alvo.z - voo.z;
  const lado = Math.hypot(dx, dz);
  const tempo = Math.max(lado / velocidade, Math.abs(dy) / SUBIDA_DO_V);
  const k = tempo > 1e-6 ? Math.min(1, dt / tempo) : 1;
  const giro = lado > 2 ? virar(voo.giro, Math.atan2(dx, dz), 2.2 * dt) : voo.giro;
  return { ...voo, x: voo.x + dx * k, y: voo.y + dy * k, z: voo.z + dz * k, giro, chegouLa: k >= 1 };
}
function virar(de, para, maximo) {
  const dif = ((((para - de + Math.PI) % VOLTA) + VOLTA) % VOLTA) - Math.PI;
  return de + Math.max(-maximo, Math.min(maximo, dif));
}

/**
 * Um quadro do V. Ela para trás: eles dão voltas esperando. Muito longe: vão buscar. Quando ela pousa ou passa em
 * cima da ilha mais alta, `fase = 'chegou'`, na frente ou atrás deles.
 */
export function passoDoVooSeteLuzes(voo, posJog, dt = 0.05) {
  if (!voo || !posJog || voo.fase === 'chegou') return voo;
  const passo = Math.max(0, Math.min(0.2, dt));
  const pos = { x: posJog.x, y: posJog.y ?? 0, z: posJog.z };
  if (noTopoDasSeteLuzes(pos)) {
    const fim = ROTA_DO_V[ROTA_DO_V.length - 1];
    return { ...voo, ...fim, fase: 'chegou', giro: Math.PI, jovens: posicoesEmV(fim, Math.PI, voo.ordem) };
  }
  if (voo.fase === 'reunindo') {
    const agora = { ...voo, t: voo.t + passo };
    if (agora.t < TEMPO_DE_REUNIR) return { ...agora, jovens: jovensReunindo(agora) };
    return { ...agora, fase: 'voando', jovens: posicoesEmV(agora, agora.giro, agora.ordem) };
  }
  const longe = Math.hypot(voo.x - pos.x, voo.y - pos.y, voo.z - pos.z);
  let { fase, trecho, volta } = voo;
  if (longe > LONGE_DEMAIS) fase = 'buscando';
  else if (fase === 'voando' && longe > LONGE) {
    fase = 'esperando';
    const cx = voo.x + Math.cos(voo.giro) * RAIO_DA_ESPERA;
    const cz = voo.z - Math.sin(voo.giro) * RAIO_DA_ESPERA;
    volta = { x: cx, z: cz, a: Math.atan2(voo.z - cz, voo.x - cx) };
  } else if (fase !== 'voando' && longe < PERTO_DE_NOVO) {
    // Depois de buscar, o caminho recomeça de onde ela está: embaixo, pela corrente de ar.
    if (fase === 'buscando') trecho = pos.y >= 140 ? ROTA_DO_V.length - 1 : 1;
    fase = 'voando';
  }

  let novo = { ...voo, fase, trecho, volta };
  if (fase === 'esperando') {
    const a = volta.a - passo;
    const giro = Math.atan2(Math.sin(a), -Math.cos(a));
    novo = { ...novo, volta: { ...volta, a }, x: volta.x + Math.cos(a) * RAIO_DA_ESPERA, z: volta.z + Math.sin(a) * RAIO_DA_ESPERA, giro };
  } else if (fase === 'buscando') {
    const chao = Math.max(0, alturaDoTerreno(voo.x, voo.z)) + 20;
    novo = irAte(novo, { x: pos.x, y: Math.max(chao, 40, pos.y + 10), z: pos.z }, VELOCIDADE_DA_BUSCA, passo);
  } else {
    novo = irAte(novo, ROTA_DO_V[trecho], VELOCIDADE_DO_V, passo);
    if (novo.chegouLa) novo.trecho = Math.min(ROTA_DO_V.length - 1, trecho + 1);
  }
  return { ...novo, jovens: posicoesEmV(novo, novo.giro, novo.ordem) };
}

// ---------------- As duas cenas ----------------

/**
 * A volta pelas 7 casas. A câmera fica em `(-45, 235, -60)` e gira uma volta inteira, sempre para a direita, parando
 * em cada casa; em movimento reduzido, são 7 cortes.
 */
export function quadroDasSeteLuzes(t, { movimentoReduzido = false } = {}) {
  const n = ORDEM_CENA_LUZES.length;
  const relogio = t - TEMPO_ANTES_DAS_LUZES;
  const idx = relogio < 0 ? -1 : Math.min(n - 1, Math.floor(relogio / TEMPO_POR_LUZ));
  let u;
  if (idx < 0) u = suave(t / TEMPO_ANTES_DAS_LUZES);
  else u = idx < n - 1 ? suave(((relogio - idx * TEMPO_POR_LUZ) / TEMPO_POR_LUZ - 0.7) / 0.3) : 0;
  // OLHARES[0] é o começo da volta; a casa `idx` está em OLHARES[idx + 1].
  const de = OLHARES[idx + 1];
  const para = OLHARES[Math.min(n, idx + 2)];
  if (movimentoReduzido) u = idx < 0 ? 1 : 0;
  const az = de.az + (para.az - de.az) * u;
  const el = de.el + (para.el - de.el) * u;
  const [x, y, z] = noCeu(az, el, 200);
  const cam = CAMERA_SETE_LUZES;
  const atual = idx < 0 ? null : ORDEM_CENA_LUZES[idx];
  return {
    cam,
    mira: { x: cam.x + x, y: cam.y + y, z: cam.z + z },
    pisca: atual,
    acesas: ORDEM_CENA_LUZES.slice(0, idx + 1),
    fala: atual ? FALAS_SETE_LUZES[atual] : null,
    idx,
    jovens: posicoesEmV(ROTA_DO_V[ROTA_DO_V.length - 1], Math.PI, DONOS_DAS_CASAS),
    ela: { x: -45, y: pisoEm(-45, -183), z: -183, direcao: 180, modo: 'chao', pose: 'feliz' },
  };
}

/** Acima das árvores da ilha: de dentro delas, uma copa tapava o céu inteiro. */
const CAMERA_DAS_ESTRELAS = Object.freeze({ x: -45, y: 186, z: -170 });
const OLHAR_DAS_ESTRELAS = 0.3;
const ESPERA_ENTRE_ESTRELAS = 0.4;
const TEMPO_DE_UMA_ESTRELA = 2.4;
const TEMPO_DE_SUBIR = ESPERA_ENTRE_ESTRELAS * 6 + TEMPO_DE_UMA_ESTRELA;
const TEMPO_DAS_LINHAS = 2;
export const TEMPO_CENA_ESTRELAS = TEMPO_DE_SUBIR + TEMPO_DAS_LINHAS + 2.4;

/**
 * As luzes sobem do horizonte e viram a constelação dela (3.3, passo 5). `pontos` já vem no formato do céu, e `linhas`
 * diz quantas das `total` linhas já apareceram. O último quadro é o fundo do cartão e da foto: os 7 e a constelação.
 */
export function quadroDasEstrelas(t, total = 12, { ordem = DONOS_DAS_CASAS, movimentoReduzido = false } = {}) {
  const tempo = movimentoReduzido ? TEMPO_CENA_ESTRELAS : t;
  const pontos = PONTOS_CONSTELACAO.map((pt) => {
    const fim = lugarDaEstrela(pt);
    const u = suave((tempo - pt.indice * ESPERA_ENTRE_ESTRELAS) / TEMPO_DE_UMA_ESTRELA);
    return noCeu(fim.az * (1.6 - 0.6 * u), -0.1 + (fim.el + 0.1) * u, 2150);
  });
  const cam = CAMERA_DAS_ESTRELAS;
  const jovens = Object.fromEntries(ordem.map((esp, i) => {
    // O primeiro que chocou no meio, e os outros para os dois lados.
    const lugar = i === 0 ? 0 : Math.ceil(i / 2) * (i % 2 ? -1 : 1);
    return [esp, { x: cam.x + lugar * 7.2, y: cam.y + (lugar ? 2.4 + Math.abs(lugar) * 0.5 : 6.5), z: cam.z - 30 + Math.abs(lugar) * 1.2, giro: Math.PI, pose: 'voando', noAr: true }];
  }));
  return {
    cam,
    mira: { x: cam.x, y: cam.y + Math.sin(OLHAR_DAS_ESTRELAS) * 100, z: cam.z - Math.cos(OLHAR_DAS_ESTRELAS) * 100 },
    pontos,
    linhas: Math.floor(limitar((tempo - TEMPO_DE_SUBIR) / TEMPO_DAS_LINHAS) * total + 1e-6),
    jovens,
    ela: { x: cam.x, y: cam.y - 3.4, z: cam.z - 16, direcao: 0, modo: 'voo', pose: 'planando' },
  };
}

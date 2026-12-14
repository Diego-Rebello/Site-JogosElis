// ilha-misteriosa.js — a ilha nova da expansão em números (PURO: não importa three, não toca no DOM).
//
// Referência do docs/planos/PLANO-J16-EXPANSAO.md. O jogo copia este arquivo para
// Games/ilhas-dos-dragoes/ilha-misteriosa.js trocando SÓ a linha do import por `from './mundo.js'`;
// o teste compara os dois textos sem essa linha.
//
// Convenções do mundo.js: 1 unidade = 1 m; norte = −z, leste = +x; y = altura; mar em y = 0.
// Os ângulos `a` deste arquivo são Math.atan2(dz, dx) a partir do centro da ilha: 0 = leste,
// −90° = norte, 90° = sul, 180° = oeste.

import { FUNDO_DO_MAR, criarSorteio, limitar, passoSuave, ruidoFractal } from '../../../Games/ilhas-dos-dragoes/mundo.js';

const GRAU = Math.PI / 180;

/** C7, a sudoeste do Ninho e ao sul da Floresta (proposta, seção 3). */
export const ILHA_MISTERIOSA = Object.freeze({
  id: 'misteriosa', nome: 'Ilha Misteriosa', bioma: 'nova', forma: 'nova',
  x: -330, z: 470, raio: 120, altura: 62, semente: 4243,
});

/**
 * As fases do jeito da ilha. Cada capítulo que muda o chão sobe a fase; o jogo salvo guarda o número.
 * 0: ainda não nasceu (só a erupção no mar); 1: pedra preta; 2: depois da chuva (lago e riacho);
 * 3: depois das sementes (terra e verde). A Parte 2 do plano acrescenta as fases 4 em diante.
 */
export const FASES_DA_ILHA = Object.freeze(['mar', 'pedra', 'chuva', 'verde']);

/** Ângulos (graus) dos lados da ilha que importam para a história. */
export const LADOS = Object.freeze({
  bercario: -36,  // nordeste: a praia de frente para o Ninho
  riacho: 22,     // les-sudeste: a fenda por onde a água da chuva desce até o mar
  sombra: 92,     // sul: a encosta da sombra (casinha de gelo, Parte 2)
  tubo: 178,      // oeste: a boca do tubo de lava (Parte 2)
  piscina: -118,  // norte-noroeste: as pedras da piscina natural (Parte 2)
});

const C = ILHA_MISTERIOSA;
const pontoNoLado = (graus, d) => Object.freeze({
  x: Math.round((C.x + Math.cos(graus * GRAU) * d * C.raio) * 10) / 10,
  z: Math.round((C.z + Math.sin(graus * GRAU) * d * C.raio) * 10) / 10,
});

/** A cratera: raio da boca e altura do fundo. A fenda do riacho corta a borda no lado `riacho`. */
export const CRATERA = Object.freeze({ x: C.x, z: C.z, raio: 0.16 * C.raio, fundo: 38 });
/**
 * O lago da cratera (fase 2): raso (uns 70 cm sobre o fundo), para ela andar dentro com a água pela
 * canela. Não é água de nadar: a física do jogo só conhece o mar (y = 0). O disco é maior que o fundo
 * plano de propósito: a encosta da cratera esconde a sobra e desenha a margem.
 */
export const LAGO_DA_CRATERA = Object.freeze({ x: C.x, z: C.z, raio: 0.15 * C.raio, nivel: 38.7 });

/** As 3 fumarolas da praia do berçário (vapor quente; o termômetro passa de 60 °C perto delas). */
export const FUMAROLAS = Object.freeze([
  pontoNoLado(LADOS.bercario - 11, 0.67),
  pontoNoLado(LADOS.bercario + 1, 0.65),
  pontoNoLado(LADOS.bercario + 12, 0.68),
]);

/** A praia do berçário: só ali se cava o berçário (areia preta, fora d'água e sem pedra). */
export const PRAIA_DO_BERCARIO = Object.freeze({ ...pontoNoLado(LADOS.bercario, 0.8), raio: 22 });

/** Onde ela chega voando do Ninho e a câmera da primeira chegada dá a volta. */
export const CHEGADA = pontoNoLado(LADOS.bercario, 0.87);

/**
 * O riacho (fase 2): a água da chuva que escorre pela fenda, do lado de fora da borda da cratera até
 * o mar (não é o lago transbordando: lago de cratera de verdade muitas vezes não tem saída). De cima
 * para baixo, no formato de RIOS do mundo.js (pontos [x, z] e meia largura em cada um).
 */
export const RIACHO_DA_ILHA = Object.freeze({
  pontos: Object.freeze([0.24, 0.3, 0.38, 0.48, 0.58, 0.7, 0.82, 0.95].map((d, i) => {
    const p = pontoNoLado(LADOS.riacho + Math.sin(i * 1.3) * 3, d);
    return Object.freeze([p.x, p.z]);
  })),
  larguras: Object.freeze([0.8, 1, 1.2, 1.4, 1.6, 1.9, 2.3, 2.8]),
});

/** Ângulo (rad) entre dois rumos, em [0, π]. */
function difAngulo(a, b) {
  const d = Math.abs(((a - b) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
  return d;
}

/** Altura do chão da ilha em (x, z); −Infinity longe dela. Só vale depois que ela nasce (fase ≥ 1). */
export function alturaDaIlhaMisteriosa(x, z) {
  const dx = x - C.x;
  const dz = z - C.z;
  const d = Math.hypot(dx, dz) / C.raio;
  if (d > 1.15) return -Infinity;
  const a = Math.atan2(dz, dx);
  const n = ruidoFractal(x / 60, z / 60, { semente: C.semente });
  const nFino = ruidoFractal(x / 18, z / 18, { oitavas: 3, semente: C.semente + 7 });
  const dI = d * (1 + n * 0.12);
  const costa = 1 - passoSuave(0.74, 1.04, dI);

  // Cone novo, de encosta reta, e os derrames de lava em lóbulos descendo a encosta.
  const cone = Math.pow(limitar(1 - dI, 0, 1), 1.25);
  const lobos = 0.5 + 0.5 * Math.cos(5 * a + n * 2.5);
  const derrames = 4 * lobos * passoSuave(0.2, 0.6, dI) * (1 - passoSuave(0.62, 0.86, dI));
  let h = C.altura * cone + derrames + nFino * 1.8;

  // A cratera: borda com beiço e fundo plano.
  const r = CRATERA.raio / C.raio;
  h += 2.5 * Math.exp(-(((d - r) / 0.035) ** 2));
  const dentro = 1 - passoSuave(r - 0.035, r + 0.01, d);
  h += (CRATERA.fundo + nFino * 0.4 - h) * dentro;

  // A fenda do riacho: um rego que corta a borda e desce até o mar.
  const naFenda = Math.exp(-((difAngulo(a, LADOS.riacho * GRAU) / 0.07) ** 2));
  const fundoDaFenda = 11 * passoSuave(r - 0.04, r + 0.02, d) * (1 - passoSuave(0.55, 0.9, d));
  h -= naFenda * fundoDaFenda;

  h = h * costa + (FUNDO_DO_MAR * 0.55) * (1 - costa);

  // A praia do berçário: um degrau largo e quase plano de areia, de frente para o Ninho, que desce
  // de uns 5 m (junto das fumarolas) até a água.
  const noLado = Math.exp(-((difAngulo(a, LADOS.bercario * GRAU) / 0.3) ** 2));
  const faixa = passoSuave(0.58, 0.66, d) * (1 - passoSuave(0.93, 1.0, d));
  const degrau = 1.0 + (0.9 - d) * 16 + nFino * 0.25;
  h += (degrau - h) * noLado * faixa * 0.92;
  return h;
}

/** Cores do chão da ilha (hex sRGB), como corDoChao do mundo.js. */
export const COR_ILHA = Object.freeze({
  fundo: 0x3f6f73,         // areia preta vista através da água rasa
  areiaPreta: 0x4a4a51, areiaPretaClara: 0x5a5a61, // cinza-carvão: não se confunde com a pedra marrom
  basalto: 0x4a4042, basaltoClaro: 0x5d5251, lavaNova: 0x352e30, cinza: 0x8a817d,
  ferrugem: 0x7d5a4c,
  lama: 0x4a3d36,          // pedra molhada na beira do riacho (fase 2)
  grama: 0x86cc5c, gramaEscura: 0x5fae4c, musgo: 0x79b85a, // as mesmas do mundo.js: o capim nasce nelas
});

function distanciaAoRiacho(x, z) {
  let melhor = Infinity;
  const P = RIACHO_DA_ILHA.pontos;
  for (let i = 0; i < P.length - 1; i += 1) {
    const [ax, az] = P[i];
    const [bx, bz] = P[i + 1];
    const vx = bx - ax;
    const vz = bz - az;
    const t = limitar(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
    melhor = Math.min(melhor, Math.hypot(x - ax - vx * t, z - az - vz * t));
  }
  return melhor;
}

/** Cor de um triângulo do chão da ilha na fase `fase` (x, z, altura y, inclinação s, ruído n). */
export function corDaIlhaMisteriosa(x, y, z, s, n, fase = 1) {
  const K = COR_ILHA;
  if (y < -0.6) return K.fundo;
  const praia = y < 2.4 + n * 0.8;
  const dFum = Math.min(...FUMAROLAS.map(f => Math.hypot(x - f.x, z - f.z)));
  if (dFum < 5 + n) return K.ferrugem; // o amarelo do enxofre fica na peça da fumarola (pecas-ilha.js)
  const dPraia = Math.hypot(x - PRAIA_DO_BERCARIO.x, z - PRAIA_DO_BERCARIO.z);
  if (praia || (dPraia < PRAIA_DO_BERCARIO.raio && y < 6 && s < 0.35)) return n > 0.3 ? K.areiaPretaClara : K.areiaPreta;
  if (fase >= 2 && distanciaAoRiacho(x, z) < 3.5 + n) return K.lama;
  // Fase 3: tudo o que está abaixo de uns 28 m fica verde (só tons de verde: um marrom no meio
  // viraria remendos de triângulo vistos de longe). A terra escura do cap. 3 é peça, não cor do chão.
  if (fase >= 3 && y < 28 + n * 3 && s < 1.3) {
    if (n > 0.3) return K.gramaEscura;
    return n > -0.5 ? K.grama : K.musgo;
  }
  if (y > 46) return n > 0.1 ? K.cinza : K.basaltoClaro;
  // Os derrames de lava (os mesmos 5 lóbulos da altura) descem escuros; entre eles, a cinza clara.
  const a = Math.atan2(z - C.z, x - C.x);
  const lobos = 0.5 + 0.5 * Math.cos(5 * a + n * 1.2);
  if (y > 6 && lobos > 0.62) return K.lavaNova;
  if (s > 0.8) return K.basalto;
  if (lobos < 0.3 && y > 10) return n > 0 ? K.cinza : K.basaltoClaro;
  return n > 0.15 ? K.basaltoClaro : K.basalto;
}

/** A ilha pronta para mundo.js → definirIlhasExtras([ilhaMisteriosa(fase)]). Fase 0: nenhuma. */
export function ilhaMisteriosa(fase) {
  if (!(fase >= 1)) return null;
  return Object.freeze({
    ...ILHA_MISTERIOSA,
    fase,
    altura: alturaDaIlhaMisteriosa,
    cor: (x, y, z, s, n) => corDaIlhaMisteriosa(x, y, z, s, n, fase),
  });
}

// ---------------------------------------------------------------------------------------------
// Capítulo 1: a temperatura da areia (°C de verdade, X10)
// ---------------------------------------------------------------------------------------------

/** Faixa certa para os ovos, por nível (seção 2.5 da proposta). Inclui as duas pontas. */
export const FAIXA_DOS_OVOS = Object.freeze({
  passeio: Object.freeze([28, 38]),
  aventura: Object.freeze([30, 36]),
  desafio: Object.freeze([32, 34]),
});

/** Quanto o sol esquenta a areia seca, de 0 (noite) a 1 (meio da tarde). */
function solNaAreia(hora) {
  const h = ((hora % 24) + 24) % 24;
  if (h < 6 || h >= 19) return 0;
  return Math.sin(Math.PI * (h - 6) / 13) ** 0.7;
}

/**
 * Temperatura da areia (°C, número inteiro, como o termômetro mostra) em (x, z) às `hora` horas.
 * Beira d'água: uns 22 °C. Areia seca ao sol: até 27 °C. Perto de uma fumarola: passa de 60 °C.
 * A faixa morninha é um anel em volta das fumarolas; de noite a areia esfria e o anel chega mais perto
 * delas (é a variação do Desafio).
 */
export function temperaturaDaAreia(x, z, hora = 12, altura = null) {
  const h = altura ?? alturaDaIlhaMisteriosa(x, z);
  if (h < 0) return Math.round(21 + 1 * solNaAreia(hora));
  const seco = passoSuave(0.2, 3, h);
  let calor = 0;
  for (const f of FUMAROLAS) {
    const d = Math.hypot(x - f.x, z - f.z);
    calor = Math.max(calor, 42 * Math.exp(-((d / 12.5) ** 2)));
  }
  return Math.round(22 + seco * (1 + 4 * solNaAreia(hora)) + calor);
}

/** A areia em (x, z) serve para o berçário no `nivel`? (praia do berçário, areia preta, faixa certa) */
export function serveParaOBercario(x, z, hora, nivel = 'aventura') {
  const h = alturaDaIlhaMisteriosa(x, z);
  if (h < 0.3) return false;
  if (Math.hypot(x - PRAIA_DO_BERCARIO.x, z - PRAIA_DO_BERCARIO.z) > PRAIA_DO_BERCARIO.raio) return false;
  if (Math.min(...FUMAROLAS.map(f => Math.hypot(x - f.x, z - f.z))) < 6) return false;
  const [min, max] = FAIXA_DOS_OVOS[nivel] ?? FAIXA_DOS_OVOS.aventura;
  const t = temperaturaDaAreia(x, z, hora, h);
  return t >= min && t <= max;
}

// ---------------------------------------------------------------------------------------------
// Capítulo 3: o verde que nasce sozinho na manhã seguinte (além das mudas que ela plantou)
// ---------------------------------------------------------------------------------------------

/** Faixas de altura (m) de cada planta. As mesmas peças do jogo (cena/pecas.js). */
const ONDE_NASCE = Object.freeze({
  palmeira: [0.9, 4.5], denteLeao: [2.5, 18], arbusto: [4, 22], arvore: [6, 26], samambaia: [9, 30],
});

function inclinacaoDaIlha(x, z) {
  const hx = alturaDaIlhaMisteriosa(x + 1.5, z) - alturaDaIlhaMisteriosa(x - 1.5, z);
  const hz = alturaDaIlhaMisteriosa(x, z + 1.5) - alturaDaIlhaMisteriosa(x, z - 1.5);
  return Math.hypot(hx, hz) / 3;
}

/**
 * As plantas da ilha na fase `fase` (fase ≥ 3), sempre as mesmas: `{ tipo, x, z }`. Ficam longe das
 * fumarolas (8 m), do meio da praia do berçário (12 m), do riacho (4 m) e umas das outras (3 m).
 */
export function plantasDaIlha(fase) {
  if (!(fase >= 3)) return [];
  const sorte = criarSorteio(C.semente * 7 + 311);
  const lista = [];
  const tipos = Object.keys(ONDE_NASCE).filter(t => t !== 'palmeira');
  // Primeiro os 8 coqueiros da praia (o coco chega boiando), depois o resto encosta acima.
  for (let t = 0; t < 2400 && lista.length < 70; t += 1) {
    const praia = lista.length < 8;
    const a = sorte() * Math.PI * 2;
    const d = (praia ? 0.78 + sorte() * 0.17 : Math.sqrt(sorte()) * 0.95) * C.raio;
    const x = C.x + Math.cos(a) * d;
    const z = C.z + Math.sin(a) * d;
    const tipo = praia ? 'palmeira' : tipos[Math.floor(sorte() * tipos.length)];
    const [hMin, hMax] = ONDE_NASCE[tipo];
    const h = alturaDaIlhaMisteriosa(x, z);
    if (h < hMin || h > hMax || inclinacaoDaIlha(x, z) > 0.7) continue;
    if (FUMAROLAS.some(f => Math.hypot(x - f.x, z - f.z) < 8)) continue;
    if (Math.hypot(x - PRAIA_DO_BERCARIO.x, z - PRAIA_DO_BERCARIO.z) < 12) continue;
    if (distanciaAoRiacho(x, z) < 4) continue;
    if (lista.some(p => Math.hypot(p.x - x, p.z - z) < 3)) continue;
    lista.push(Object.freeze({ tipo, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 }));
  }
  return Object.freeze(lista);
}

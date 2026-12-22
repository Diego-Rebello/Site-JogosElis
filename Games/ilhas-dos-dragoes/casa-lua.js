// casa-lua.js — “O observatório”, a casa da lua na Ilha do Ninho (PURO: sem three, sem DOM).
//
// A geometria do Cruzeiro do Sul reproduz exatamente a de `cena/ceu.js`:
// centro (-260, sin(0.44)*2200, cos(0.44)*2200), olhando (0,0,0), rotateZ(-0.35).
// Prolongando 4,5 vezes o braço maior a partir do pé cai em ~180,33° (sul exato, < 1° de folga!).

export const PALITOS_DO_SUL = 4.5;
export const TOLERANCIA_SUL_DESAFIO = 4; // graus de folga para marcar o sul no Desafio
export const TEMPO_EXPOSICAO_FOTO = 12; // segundos reais na tela para a foto das estrelas

export const FOTO_POR_NIVEL = Object.freeze({
  passeio: Object.freeze({ inicio: 18, fim: 6, duracao: 12, parte: 'metade', rotulo: 'das 18 h às 6 h' }),
  aventura: Object.freeze({ inicio: 18, fim: 6, duracao: 12, parte: 'metade', rotulo: 'das 18 h às 6 h' }),
  desafio: Object.freeze({ inicio: 20, fim: 2, duracao: 6, parte: 'quarta', rotulo: 'das 20 h às 2 h' }),
});

export const OPCOES_PARTE_DIA = Object.freeze([
  Object.freeze({ id: 'metade', texto: 'A metade do dia' }),
  Object.freeze({ id: 'quarta', texto: 'A quarta parte do dia' }),
  Object.freeze({ id: 'decima', texto: 'A décima parte do dia' }),
]);

export const FALAS_LUA = Object.freeze({
  problema: 'Preciso montar a luneta e achar o sul olhando as estrelas — só que aqui ainda está sem a lente!',
  montar: 'Encaixe o cristal bem polido que o amigo da gruta te deu para montar a luneta!',
  sul: 'Sem bússola! Ponha o palito no braço maior do Cruzeiro do Sul e repita para baixo: 4 palitos e mais meio.',
  comparar: 'Veja só! A bússola voltou: o ponto que você achou pelas estrelas é o sul de verdade!',
  foto: 'Agora deixe a luneta aberta olhando para esse ponto: as estrelas vão desenhar arcos no céu!',
  pedido: 'Falta apagar o lampião da obra, para o céu ficar bem escuro. Chegue perto do anel laranja e me peça!',
  depois: 'Escureceu! Agora dá para ver muito mais estrelas!',
  luz: 'Está pronto! Vamos acender a sétima e última lanterna juntos?',
  cresceu: 'As sete luzes estão acesas! A Coruja já está nos esperando para a noite das sete luzes!',
  pai: 'Você achou o sul pelas estrelas e abriu o céu do Ninho! Que lindo!',
  soNoite: 'A casa da lua só abre de noite! Quer dormir até escurecer?',
});

export const DICAS_LUA = Object.freeze({
  palitos: Object.freeze([
    'Conte os palitos para baixo a partir do pé do Cruzeiro: 1, 2, 3, 4 e mais meio.',
    'Ainda faltam palitos! Quantos você já pôs?',
  ]),
  marca: Object.freeze([
    'Desça os olhos reto da ponta do último palito até o horizonte. A marca está bem embaixo?',
    'Para que lado a marca precisa andar para ficar embaixo do último palito?',
  ]),
  horas: Object.freeze([
    'Das 20 h até a meia-noite são 4 horas. Depois, da meia-noite até as 2 h, são mais 2 horas.',
    'Conte nos dedos: 21, 22, 23, 24, 1, 2. Quantas horas deu?',
  ]),
  parte: Object.freeze([
    'Um dia inteiro tem 24 horas. Quantas vezes essa foto cabe dentro de 24 horas?',
    'Reparta 24 horas em partes iguais do tamanho da foto!',
  ]),
});

// ---------------- Geometria pura do Cruzeiro do Sul (idêntica a cena/ceu.js) ----------------

const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (v) => {
  const m = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / m, v[1] / m, v[2] / m];
};

// Em Three.js: cruz.position = C; cruz.lookAt(0,0,0) alinha +Z local para (0 - C);
// cruz.rotateZ(-0.35) gira os eixos X e Y locais no plano perpendicular a +Z.
const C_CRUZ = [-260, Math.sin(0.44) * 2200, Math.cos(0.44) * 2200];
const zAxis = norm([-C_CRUZ[0], -C_CRUZ[1], -C_CRUZ[2]]);
const xBase = norm(cross([0, 1, 0], zAxis));
const yBase = cross(zAxis, xBase);
const RZ = -0.35;
const cZ = Math.cos(RZ);
const sZ = Math.sin(RZ);
const xAxis = [
  xBase[0] * cZ + yBase[0] * sZ,
  xBase[1] * cZ + yBase[1] * sZ,
  xBase[2] * cZ + yBase[2] * sZ,
];
const yAxis = [
  -xBase[0] * sZ + yBase[0] * cZ,
  -xBase[1] * sZ + yBase[1] * cZ,
  -xBase[2] * sZ + yBase[2] * cZ,
];

function paraMundo(lx, ly, lz = 0) {
  return {
    x: C_CRUZ[0] + xAxis[0] * lx + yAxis[0] * ly + zAxis[0] * lz,
    y: C_CRUZ[1] + xAxis[1] * lx + yAxis[1] * ly + zAxis[1] * lz,
    z: C_CRUZ[2] + xAxis[2] * lx + yAxis[2] * ly + zAxis[2] * lz,
  };
}

/** As 5 estrelas do Cruzeiro do Sul no mundo, exatamente como em `cena/ceu.js`. */
export const CRUZEIRO_PONTOS = Object.freeze([
  Object.freeze({ ...paraMundo(0, -1.0 * 80), nome: 'pé', r: 4.2 }),
  Object.freeze({ ...paraMundo(0, 1.15 * 80), nome: 'topo', r: 3.6 }),
  Object.freeze({ ...paraMundo(-0.62 * 80, 0.2 * 80), nome: 'lado-esq', r: 3.4 }),
  Object.freeze({ ...paraMundo(0.7 * 80, 0.32 * 80), nome: 'lado-dir', r: 3.0 }),
  Object.freeze({ ...paraMundo(0.32 * 80, -0.42 * 80), nome: 'intrometida', r: 2.2 }),
]);

/** Prolonga o braço maior do Cruzeiro `n` vezes para baixo a partir do pé. */
export function pontoDoPalito(n = PALITOS_DO_SUL) {
  const pe = CRUZEIRO_PONTOS[0];
  const topo = CRUZEIRO_PONTOS[1];
  const dx = pe.x - topo.x;
  const dy = pe.y - topo.y;
  const dz = pe.z - topo.z;
  return { x: pe.x + dx * n, y: pe.y + dy * n, z: pe.z + dz * n };
}

/** Azimute em graus (0° = norte = −z, 90° = leste = +x, 180° = sul = +z). */
export function azimuteDoVetor(v) {
  return ((Math.atan2(v.x, -v.z) * 180) / Math.PI + 360) % 360;
}

export const ELEV_DO_POLO = (() => {
  const p = pontoDoPalito(PALITOS_DO_SUL);
  return (Math.atan2(p.y, Math.hypot(p.x, p.z)) * 180) / Math.PI;
})();

export const AZIMUTE_SUL_CRUZEIRO = azimuteDoVetor(pontoDoPalito(PALITOS_DO_SUL));

/** Abertura em radianos dos arcos das estrelas para uma exposição de `duracaoHoras`. */
export function anguloDosArcos(duracaoHoras = 12) {
  return (Math.max(0, Math.min(24, Number(duracaoHoras) || 0)) / 24) * Math.PI * 2;
}

/** A bússola só some enquanto ela procura o sul pelas estrelas. */
export const escondeBussolaNoBrinquedoLua = b => Boolean(b && b.f === 'sul');

const FASES_LUA = Object.freeze(['montar', 'sul', 'comparar', 'foto', 'pergunta', 'pronto']);

/** Lê o estado salvo do observatório. */
export function lerBrinquedoLua(dados = {}, nivel = 'aventura') {
  const f = FASES_LUA.includes(dados?.f) ? dados.f : 'montar';
  const palitos = Number.isFinite(dados?.p) ? Math.max(0, Math.min(PALITOS_DO_SUL, dados.p)) : (nivel === 'passeio' ? PALITOS_DO_SUL : 0);
  const mira = Number.isFinite(dados?.m) ? Math.max(150, Math.min(210, dados.m)) : (nivel === 'desafio' ? 168 : 180);
  const t = Number.isFinite(dados?.t) ? Math.max(0, Math.min(TEMPO_EXPOSICAO_FOTO, dados.t)) : 0;
  const sub = dados?.s === 'parte' ? 'parte' : (nivel === 'desafio' ? 'horas' : 'parte');
  return {
    f,
    p: palitos,
    m: mira,
    t,
    s: sub,
    e: Number.isInteger(dados?.e) && dados.e >= 0 ? dados.e : 0,
  };
}

export function guardarBrinquedoLua(b) {
  return { f: b.f, p: Math.round(b.p * 10) / 10, m: Math.round(b.m * 10) / 10, t: Math.round(b.t * 10) / 10, s: b.s, e: b.e };
}

export function montarCristalNaLuneta(b) {
  if (b.f !== 'montar') return b;
  return { ...b, f: 'sul', e: 0 };
}

/** O que o botão do palito diz. Sem vírgula: ela conta palitos (regra do 4.º ano). */
export function rotuloDoPalito(b) {
  if (b.p >= PALITOS_DO_SUL) return '4 palitos e meio!';
  if (b.p >= 4) return 'Pôr mais meio palito';
  return `Pôr o ${Math.floor(b.p) + 1}.º palito`;
}

/** Põe mais 1 palito (ou meio, no último). */
export function porPalito(b) {
  if (b.f !== 'sul') return b;
  const prox = b.p < 4 ? Math.min(4, b.p + 1) : PALITOS_DO_SUL;
  return { ...b, p: prox };
}

/** Ajusta a marca no horizonte (Desafio). */
export function moverMiraSul(b, deltaGraus) {
  if (b.f !== 'sul') return b;
  const m = Math.max(150, Math.min(210, Math.round((b.m + deltaGraus) * 10) / 10));
  return { ...b, m };
}

export function confirmarSul(b, nivel = 'aventura') {
  if (b.f !== 'sul') return b;
  if (nivel === 'passeio') {
    return { ...b, p: PALITOS_DO_SUL, m: 180, f: 'comparar', e: 0 };
  }
  if (b.p < PALITOS_DO_SUL) {
    return { ...b, e: b.e + 1 };
  }
  if (nivel === 'desafio' && Math.abs(b.m - 180) > TOLERANCIA_SUL_DESAFIO) {
    return { ...b, e: b.e + 1 };
  }
  return { ...b, f: 'comparar', e: 0 };
}

export function continuarAposComparar(b) {
  if (b.f !== 'comparar') return b;
  return { ...b, f: 'foto', t: 0, e: 0 };
}

export function avancarFotoEstrelas(b, dt) {
  if (b.f !== 'foto') return b;
  const t = Math.min(TEMPO_EXPOSICAO_FOTO, b.t + Math.max(0, dt));
  if (t >= TEMPO_EXPOSICAO_FOTO) return { ...b, t: TEMPO_EXPOSICAO_FOTO, f: 'pergunta', e: 0 };
  return { ...b, t };
}

export function responderHorasFoto(b, texto, nivel = 'desafio') {
  if (b.f !== 'pergunta' || b.s !== 'horas') return b;
  const certo = (FOTO_POR_NIVEL[nivel] ?? FOTO_POR_NIVEL.desafio).duracao;
  const n = Number.parseInt(String(texto ?? '').trim(), 10);
  if (n === certo) return { ...b, s: 'parte', e: 0 };
  return { ...b, e: b.e + 1 };
}

export function responderParteDia(b, escolhaId, nivel = 'aventura') {
  if (b.f !== 'pergunta') return b;
  const certa = (FOTO_POR_NIVEL[nivel] ?? FOTO_POR_NIVEL.aventura).parte;
  if (nivel === 'passeio' || escolhaId === certa) return { ...b, f: 'pronto', e: 0 };
  return { ...b, e: b.e + 1 };
}

export function dicaDaLua(b, nivel = 'aventura') {
  if (b.f === 'sul' && b.e > 0) {
    const lista = b.p < PALITOS_DO_SUL ? DICAS_LUA.palitos : DICAS_LUA.marca;
    return lista[(b.e + 1) % lista.length];
  }
  if (b.f === 'pergunta' && b.e > 0) {
    const lista = b.s === 'horas' ? DICAS_LUA.horas : DICAS_LUA.parte;
    return lista[b.e % lista.length];
  }
  if (b.f === 'sul' && nivel === 'aventura' && b.p >= PALITOS_DO_SUL) {
    return 'Agora você já pôs os 4 palitos e mais meio! Pode marcar o sul no horizonte.';
  }
  return '';
}

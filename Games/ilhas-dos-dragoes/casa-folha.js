// casa-folha.js — a casa da folha, “A água que sai limpa” (PURO: sem three, sem DOM).
//
// Conteúdo do 4.º ano (seção 8 do plano):
//   - EF04CI01: misturas do dia a dia (água com terra que desce para o fundo quando fica parada).
//   - EF04MA09 (a partir de EF03MA09): décima, quarta e metade de 20 canteiros (2, 5 e 10).
//   - EF04GE11: o que as plantas fazem para conservar o solo na chuva.

export const RAMPAS = Object.freeze([
  Object.freeze({ id: 'pelada', nome: 'Terra pelada', de: 'sem nada por cima', sujo: 3 }),
  Object.freeze({ id: 'folhas', nome: 'Com folhas secas', de: 'coberta de palha e folhas', sujo: 2 }),
  Object.freeze({ id: 'plantas', nome: 'Com plantas', de: 'raízes segurando a terra', sujo: 1 }),
]);

/** Do pote mais limpo ao mais sujo. */
export const ORDEM_LIMPA = Object.freeze(['plantas', 'folhas', 'pelada']);

export const TOTAL_CANTEIROS = 20;
export const COLUNAS_CANTEIROS = 4;
export const LINHAS_CANTEIROS = 5;
/** Duração (s) da chuva acelerada nas três rampas. */
export const TEMPO_DA_CHUVA = 3.5;

export const ETAPAS_CANTEIROS = Object.freeze({
  passeio: Object.freeze([
    Object.freeze({ meta: 10, parte: 'a metade', pedirConta: false }),
  ]),
  aventura: Object.freeze([
    Object.freeze({ meta: 5, parte: 'a quarta parte', opcoes: Object.freeze([4, 5, 10]), pedirConta: true }),
    Object.freeze({ meta: 10, parte: 'a metade', opcoes: Object.freeze([8, 10, 12]), pedirConta: true }),
  ]),
  desafio: Object.freeze([
    Object.freeze({ meta: 2, parte: 'a décima parte', pedirConta: true }),
    Object.freeze({ meta: 5, parte: 'a quarta parte', pedirConta: true }),
    Object.freeze({ meta: 10, parte: 'a metade', pedirConta: true }),
  ]),
});

export const FALAS_FOLHA = Object.freeze({
  problema: 'Quando chove, a terra da minha porta escorre toda! Como a gente segura ela aqui?',
  chuva: 'Três rampas de madeira com terra: uma pelada, uma com folhas secas e uma com plantas. Vamos fazer chover!',
  chovendo: 'A água suja é uma mistura de água com terra. Quando fica parada no pote, a terra desce para o fundo!',
  ordem: 'Clique nos potes, do mais limpo ao mais sujo.',
  jardim: 'O jardim tem 20 canteiros. Plante as mudas e veja a água do pote ficar mais clara!',
  pedido: 'Agora pede para mim: fazer crescer! Chega perto do anel laranja e aperta E.',
  depois: 'Olha como ficou verde! Agora a chuva vai escorrer bem mais limpa.',
  luz: 'Nosso jardim está lindo! Vamos acender a lanterna juntos?',
  pai: 'Que jardim mais cheio de vida! Você soube cuidar da terra direitinho.',
  cresceu: 'Uau! Minhas asas cresceram! Agora a Floresta dos Cogumelos tem a minha casa!',
});

export const DICAS_ORDEM_FOLHA = Object.freeze([
  'Olhe o fundo de cada pote: qual água tem menos terra parada lá embaixo?',
  'Pense nas raízes das plantas: elas ajudam a segurar a terra quando a chuva cai.',
  'Compare os três potes: primeiro o mais claro, depois o do meio e por último o mais barrento.',
]);

export const DICAS_CONTA_FOLHA = Object.freeze({
  2: Object.freeze([
    'A décima parte é dividir os 20 canteiros em 10 montinhos iguais.',
    'Quantas vezes o 10 cabe dentro do 20?',
    'Conte de 10 em 10 até chegar em 20: dá quantos?',
  ]),
  5: Object.freeze([
    'A quarta parte é dividir os 20 canteiros em 4 fileiras iguais.',
    'Quantos canteiros ficam em cada uma das 4 fileiras do jardim?',
    'Pense na metade (10) e divida na metade de novo!',
  ]),
  10: Object.freeze([
    'A metade é dividir os 20 canteiros em 2 partes iguais.',
    'Se 2 amigos dividem 20 mudas igualmente, cada um fica com quantas?',
    'Que número somado com ele mesmo dá 20?',
  ]),
});

const TONS_AGUA = Object.freeze([
  Object.freeze({ id: 'barrenta', nome: 'barrenta', cor: '#8b5e34' }),
  Object.freeze({ id: 'turva', nome: 'turva', cor: '#b58d58' }),
  Object.freeze({ id: 'clareando', nome: 'clareando', cor: '#7db8b8' }),
  Object.freeze({ id: 'limpa', nome: 'limpa', cor: '#4db8e8' }),
]);

const MASCARA_COMPLETA = (1 << TOTAL_CANTEIROS) - 1;
const FASES = Object.freeze(['chuva', 'chovendo', 'ordem', 'conta', 'plantar', 'fim']);

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

/** Quantos canteiros estão plantados na máscara de 20 bits. */
export function contarPlantados(mascara) {
  let m = (Number.isInteger(mascara) ? mascara : 0) & MASCARA_COMPLETA;
  let n = 0;
  while (m) {
    n += m & 1;
    m >>>= 1;
  }
  return n;
}

/** O canteiro `idx` (0..19) já tem muda? */
export function canteiroPlantado(mascara, idx) {
  if (!Number.isInteger(idx) || idx < 0 || idx >= TOTAL_CANTEIROS) return false;
  return Boolean(((mascara ?? 0) >>> idx) & 1);
}

/** Clareza da água do pote do jardim em `[0.15, 1]`, estritamente crescente de 0 a 20. */
export function clarezaDaAgua(plantados) {
  const p = limitar(Number.isFinite(plantados) ? plantados : 0, 0, TOTAL_CANTEIROS);
  return 0.15 + 0.85 * (p / TOTAL_CANTEIROS);
}

/** Faixa visual (0..3) da água do pote, para texto, acessibilidade e cor. */
export function tomDaAgua(plantados) {
  const p = limitar(Number.isFinite(plantados) ? plantados : 0, 0, TOTAL_CANTEIROS);
  const indice = p >= 10 ? 3 : (p >= 5 ? 2 : (p >= 2 ? 1 : 0));
  return { indice, ...TONS_AGUA[indice] };
}

export const etapasDaFolha = nivel => ETAPAS_CANTEIROS[nivel] ?? ETAPAS_CANTEIROS.desafio;
export const etapaAtualFolha = (b, nivel) => {
  const lista = etapasDaFolha(nivel);
  return lista[Math.min(Math.max(0, b.passo), lista.length - 1)];
};

/** Estado inicial ou restaurado do jogo salvo (tolerante a dados ruins ou troca de nível). */
export function lerBrinquedoFolha(dados, nivel = 'desafio') {
  const base = { fase: 'chuva', t: 0, postas: 0, passo: 0, mascara: 0, enganos: 0 };
  if (!dados || typeof dados !== 'object') return base;
  const fase = FASES.includes(dados.f) ? dados.f : 'chuva';
  const t = Number.isFinite(dados.t) ? limitar(dados.t, 0, TEMPO_DA_CHUVA) : 0;
  const postas = Number.isInteger(dados.p) ? limitar(dados.p, 0, ORDEM_LIMPA.length) : 0;
  const lista = etapasDaFolha(nivel);
  const passo = Number.isInteger(dados.e) ? limitar(dados.e, 0, lista.length - 1) : 0;
  const mascara = Number.isInteger(dados.m) ? dados.m & MASCARA_COMPLETA : 0;
  const enganos = Number.isInteger(dados.g) ? Math.max(0, dados.g) : 0;

  // Se trocou para o Passeio e não há conta, pula `conta` direto para `plantar`.
  const etapa = lista[passo];
  if (fase === 'conta' && !etapa.pedirConta) {
    return { fase: 'plantar', t: TEMPO_DA_CHUVA, postas: ORDEM_LIMPA.length, passo, mascara, enganos: 0 };
  }
  if (fase === 'chovendo' && t >= TEMPO_DA_CHUVA) {
    return { fase: 'ordem', t: TEMPO_DA_CHUVA, postas: 0, passo, mascara, enganos: 0 };
  }
  if (fase === 'fim' && contarPlantados(mascara) < lista[lista.length - 1].meta) {
    return { fase: 'plantar', t: TEMPO_DA_CHUVA, postas: ORDEM_LIMPA.length, passo: lista.length - 1, mascara, enganos: 0 };
  }
  return { fase, t, postas, passo, mascara, enganos };
}

/** Formato compacto (<= 180 bytes em JSON) para o jogo salvo. */
export function guardarBrinquedoFolha(b) {
  return {
    f: b.fase,
    t: Math.round((b.t ?? 0) * 10) / 10,
    p: b.postas ?? 0,
    e: b.passo ?? 0,
    m: (b.mascara ?? 0) & MASCARA_COMPLETA,
    g: b.enganos ?? 0,
  };
}

/** Começa a chuva acelerada sobre as três rampas. */
export function fazerChover(b) {
  if (b.fase !== 'chuva') return b;
  return { ...b, fase: 'chovendo', t: 0, enganos: 0 };
}

/** Avança a chuva até os potes encherem e a terra assentar no fundo. */
export function avancarChuva(b, dt) {
  if (b.fase !== 'chovendo') return b;
  const t = Math.min(TEMPO_DA_CHUVA, (b.t ?? 0) + Math.max(0, dt));
  if (t >= TEMPO_DA_CHUVA) return { ...b, fase: 'ordem', t: TEMPO_DA_CHUVA, postas: 0, enganos: 0 };
  return { ...b, t };
}

/** Ordena os potes do mais limpo ao mais sujo. */
export function porPoteNaOrdem(b, id, nivel = 'desafio') {
  if (b.fase !== 'ordem') return b;
  const lugar = ORDEM_LIMPA.indexOf(id);
  if (lugar < 0 || lugar < b.postas) return b;
  if (lugar !== b.postas) return { ...b, enganos: b.enganos + 1 };
  const postas = b.postas + 1;
  if (postas < ORDEM_LIMPA.length) return { ...b, postas, enganos: 0 };
  const primeira = etapasDaFolha(nivel)[0];
  return {
    ...b,
    postas,
    passo: 0,
    enganos: 0,
    fase: primeira.pedirConta ? 'conta' : 'plantar',
  };
}

export function recomecarOrdemFolha(b) {
  if (b.fase !== 'ordem') return b;
  return { ...b, postas: 0, enganos: 0 };
}

/**
 * Responde quantos canteiros correspondem à parte pedida (2, 5 ou 10).
 * Se ela já plantou essa quantidade antes (por exemplo, plantou a mais), avança direto sem travar.
 */
export function responderContaFolha(b, texto, nivel = 'desafio') {
  if (b.fase !== 'conta') return b;
  const limpo = String(texto ?? '').trim();
  if (!/^\d{1,2}$/.test(limpo)) return b;
  const valor = Number(limpo);
  const lista = etapasDaFolha(nivel);
  const etapa = etapaAtualFolha(b, nivel);
  if (valor !== etapa.meta) return { ...b, enganos: b.enganos + 1 };
  if (contarPlantados(b.mascara) >= etapa.meta) {
    if (b.passo + 1 >= lista.length) return { ...b, fase: 'fim', enganos: 0 };
    const prox = lista[b.passo + 1];
    return { ...b, passo: b.passo + 1, enganos: 0, fase: prox.pedirConta ? 'conta' : 'plantar' };
  }
  return { ...b, fase: 'plantar', enganos: 0 };
}

/**
 * Planta uma muda no canteiro `idx` (0..19).
 * Plantar canteiro já ocupado não muda nada; plantar a mais nunca trava.
 */
export function plantarCanteiro(b, idx, nivel = 'desafio') {
  if (b.fase !== 'plantar' && b.fase !== 'fim') return b;
  if (!Number.isInteger(idx) || idx < 0 || idx >= TOTAL_CANTEIROS) return b;
  const novoBit = 1 << idx;
  if (b.mascara & novoBit) return b;
  const mascara = (b.mascara | novoBit) & MASCARA_COMPLETA;
  if (b.fase === 'fim') return { ...b, mascara };
  const total = contarPlantados(mascara);
  const lista = etapasDaFolha(nivel);
  const etapa = etapaAtualFolha(b, nivel);
  if (total < etapa.meta) return { ...b, mascara, enganos: 0 };
  if (b.passo + 1 >= lista.length) return { ...b, mascara, fase: 'fim', enganos: 0 };
  const prox = lista[b.passo + 1];
  return {
    ...b,
    mascara,
    passo: b.passo + 1,
    enganos: 0,
    fase: prox.pedirConta ? 'conta' : 'plantar',
  };
}

/** Índices dos canteiros que piscam no Passeio (até completar a metade). */
export function canteirosPiscando(b, nivel = 'desafio') {
  if (nivel !== 'passeio' || b.fase !== 'plantar') return [];
  const meta = etapaAtualFolha(b, nivel).meta;
  const faltam = Math.max(0, meta - contarPlantados(b.mascara));
  if (faltam === 0) return [];
  const lista = [];
  for (let i = 0; i < TOTAL_CANTEIROS && lista.length < faltam; i += 1) {
    if (!canteiroPlantado(b.mascara, i)) lista.push(i);
  }
  return lista;
}

/** Dica atual, sem repetir a mesma duas vezes seguidas e sem dizer "errado". */
export function dicaDaFolha(b, nivel = 'desafio') {
  if (!b.enganos) return '';
  if (b.fase === 'ordem') {
    return DICAS_ORDEM_FOLHA[(b.enganos - 1) % DICAS_ORDEM_FOLHA.length];
  }
  if (b.fase === 'conta') {
    const etapa = etapaAtualFolha(b, nivel);
    const lista = DICAS_CONTA_FOLHA[etapa.meta] ?? DICAS_CONTA_FOLHA[10];
    return lista[(b.enganos - 1) % lista.length];
  }
  return '';
}

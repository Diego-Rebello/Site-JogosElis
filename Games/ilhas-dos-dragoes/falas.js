// falas.js — todos os textos das falas e pistas do jogo (PURO: sem three, DOM nem armazenamento).
// Copiados exatamente do Apêndice A do plano J16.

export const FALAS_COMECAR = Object.freeze({
  ovo: 'Olá, {exploradora}! Eu sou a Coruja, guardiã destas ilhas. Este ovo está quentinho… acho que está na hora! Aperte E para ajudar.',
  toque1: 'Ele mexeu!',
  toque2: 'Está rachando! Mais uma vez!',
  toque3: 'Um dragãozinho! Ele já gosta de você.',
  nome: 'Como vai se chamar o seu dragão?',
  cores: 'Escolha as cores dele: corpo, barriga e asas.',
  pronto: '{nome}! Que nome bonito. Vamos aprender a voar?',
});

export const PISTAS_TUTORIAL = Object.freeze({
  andar: 'Use W, A, S e D (ou as setas) para andar pela grama.',
  decolar: 'Aperte Espaço para bater as asas e decolar!',
  voar: 'No ar, Espaço sobe e Shift desce. A e D viram. W voa mais rápido.',
  pousar: 'Para pousar, chegue devagar perto do chão e segure Shift. Pouse no Campo de Pouso, a {rumo}.',
  coruja: 'Venha me visitar! Minha casa fica a {rumo}. Aperte E perto de mim.',
  crescer: 'Descubra 8 coisas na Ilha do Ninho para {nome} crescer. Procure os brilhos ✨! ({n} de 8)',
  cresceu: '{nome} cresceu! Agora é um dragão jovem e pode voar pelo mar. Aperte M e veja o mapa: há mais 5 ilhas para descobrir!',
});

export const RUMOS_EXTENSO = Object.freeze({
  N: 'norte',
  NE: 'nordeste',
  L: 'leste',
  SE: 'sudeste',
  S: 'sul',
  SO: 'sudoeste',
  O: 'oeste',
  NO: 'noroeste',
});

export function rumoPorExtenso(rumo) {
  return RUMOS_EXTENSO[rumo] ?? 'norte';
}

export function formatarFala(modelo, vars = {}) {
  return modelo.replace(/\{(\w+)\}/g, (_tudo, chave) => (vars[chave] !== undefined ? String(vars[chave]) : `{${chave}}`));
}

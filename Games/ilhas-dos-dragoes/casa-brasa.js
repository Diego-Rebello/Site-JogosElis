// casa-brasa.js — a experiência das três placas (sem DOM e sem three.js).

/** `segundos` é o tempo na tela, com o relógio acelerado. A ORDEM é a de verdade; os números são do jogo. */
export const PLACAS = Object.freeze([
  Object.freeze({ id: 'cobre', nome: 'Cobre', de: 'chapa do navio afundado', segundos: 8 }),
  Object.freeze({ id: 'obsidiana', nome: 'Obsidiana', de: 'vidro do vulcão', segundos: 16 }),
  Object.freeze({ id: 'pomes', nome: 'Pedra-pomes', de: 'pedra cheia de furinhos', segundos: 32 }),
]);
export const TEMPERATURA = 31; // a mesma nas três

export const placasDoNivel = nivel => (nivel === 'passeio' ? PLACAS.filter(p => p.id !== 'obsidiana') : PLACAS);
/** Quanto do cubo ainda não derreteu (1 → 0) aos `t` segundos. */
export const geloQueResta = (id, t) => Math.max(0, 1 - t / PLACAS.find(p => p.id === id).segundos);
export const VEZES = PLACAS[2].segundos / PLACAS[0].segundos;

export const FALAS_BRASA = Object.freeze({
  problema: 'Aqui é o meu lugar! Só que de dia torra, e de noite gela. Do que a gente faz a parede?',
  aposta: 'As placas estão na mesma temperatura. Em qual delas o gelo derrete primeiro?',
  aposta_outra: 'Gostei da aposta! Vamos ver?',
  aposta_certa: 'Será? Olhe bem os cubos!',
  surpresa: 'No cobre, o gelo virou água primeiro! Na pedra-pomes, demorou muito mais: o calor passa devagar. É dela que a parede precisa!',
  prova: 'Agora a prova: eu esquento de um lado, e você olha o outro.',
  prova_pronta: 'Fora, 60 graus. Dentro, quase nada mudou!',
  luz: 'Ficou do meu tamanho! Acende a luz comigo?',
  pai: 'Você fez uma casa melhor do que a minha primeira.',
  cresceu: 'Olhe o tamanho das minhas asas! Pode vir quando quiser. A porta é sua também.',
});
export const DICAS_VEZES = Object.freeze([
  'Quantos 8 cabem em 32?',
  'Conte de 8 em 8 até chegar em 32: 8, 16…',
  'O cobre levou 8 segundos. O dobro é 16. E o dobro de 16?',
]);
/** Nenhuma dica diz “errado”: elas contam onde olhar. */
export const DICAS_ORDEM = Object.freeze([
  'Olhe os segundos: 8 acaba antes de 16, e 16 acaba antes de 32.',
  'Quem gastou menos segundos derreteu antes. Qual número é o menor?',
  'Em qual placa sobrou gelo até o fim? Essa vem por último.',
]);

// ---- O brinquedo, passo a passo. Fases: aposta → derrete → pergunta → surpresa. No Passeio não há pergunta. ----
/** Segundos do relógio da tela por segundo de verdade: os 32 s passam em uns 13. */
export const RITMO_DO_RELOGIO = 2.5;
const FASES = ['aposta', 'derrete', 'pergunta', 'surpresa'];
const FIM_DO_GELO = PLACAS[2].segundos;
const temPergunta = nivel => nivel !== 'passeio';

/** Lê o andamento guardado. Valor estranho volta para a aposta, sem travar. */
export function lerBrinquedoBrasa(dados, nivel) {
  const { f, a, t, n, e } = dados ?? {};
  const aposta = placasDoNivel(nivel).some(p => p.id === a) ? a : null;
  let fase = FASES.includes(f) && aposta ? f : 'aposta';
  if (fase === 'pergunta' && !temPergunta(nivel)) fase = 'surpresa';
  const inteiro = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
  return {
    fase,
    aposta: fase === 'aposta' ? null : aposta,
    t: fase === 'derrete' && t >= 0 && t < FIM_DO_GELO ? t : (fase === 'aposta' || fase === 'derrete' ? 0 : FIM_DO_GELO),
    postas: fase === 'pergunta' ? inteiro(n, PLACAS.length - 1) : 0,
    enganos: fase === 'pergunta' ? inteiro(e, 1e6) : 0,
  };
}
export const guardarBrinquedoBrasa = b => ({ f: b.fase, a: b.aposta, t: Math.round(b.t * 10) / 10, n: b.postas, e: b.enganos });

/** Toda aposta segue em frente. */
export const apostar = (b, id, nivel) => (b.fase === 'aposta' && placasDoNivel(nivel).some(p => p.id === id) ? { ...b, fase: 'derrete', aposta: id, t: 0 } : b);
export function derreter(b, dt, nivel) {
  if (b.fase !== 'derrete') return b;
  const t = Math.min(FIM_DO_GELO, b.t + Math.max(0, dt) * RITMO_DO_RELOGIO);
  return { ...b, t, fase: t < FIM_DO_GELO ? 'derrete' : (temPergunta(nivel) ? 'pergunta' : 'surpresa') };
}
/** Aventura: a próxima placa da ordem. */
export function porNaOrdem(b, id) {
  if (b.fase !== 'pergunta') return b;
  const lugar = PLACAS.findIndex(p => p.id === id);
  if (lugar < b.postas) return b; // já está posta
  if (lugar !== b.postas) return { ...b, enganos: b.enganos + 1 };
  const postas = b.postas + 1;
  return { ...b, postas, enganos: 0, fase: postas === PLACAS.length ? 'surpresa' : 'pergunta' };
}
export const recomecarOrdem = b => ({ ...b, postas: 0, enganos: 0 });
/** Desafio: quantas vezes o tempo do cobre cabe no da pedra-pomes. */
export function responderVezes(b, texto) {
  if (b.fase !== 'pergunta' || !/^\d{1,3}$/.test(String(texto).trim())) return b;
  return Number(texto) === VEZES ? { ...b, enganos: 0, fase: 'surpresa' } : { ...b, enganos: b.enganos + 1 };
}
/** A dica depois de um engano: nunca a mesma duas vezes seguidas. */
export const dicaDoBrasa = (b, nivel) => {
  const lista = nivel === 'desafio' ? DICAS_VEZES : DICAS_ORDEM;
  return b.fase === 'pergunta' && b.enganos > 0 ? lista[(b.enganos - 1) % lista.length] : '';
};

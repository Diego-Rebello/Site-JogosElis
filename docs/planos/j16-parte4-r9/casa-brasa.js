// casa-brasa.js — a experiência das três placas (sem DOM e sem three.js). Vai para a 4C.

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
  aposta_certa: 'Será? Olhe bem os três cubos!',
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

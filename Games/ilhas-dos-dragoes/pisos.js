// pisos.js — chão feito pelos dragões por cima do relevo: a base de cada casa da Parte 4 e a laje dos blocos (PURO).
//
// O relevo do arquipélago não muda. Quem está na altura de um piso anda e pousa nele, e o capim não nasce ali.
// Sem definirPisosExtras(), a lista fica vazia e o jogo é o de sempre.

/** Quem está até isto abaixo do piso ainda sobe nele andando (os 3 degraus da frente têm 1,3 m). */
export const DEGRAU_DO_PISO = 1.6;

let pisos = [];
let assinatura = '';

/** `lista`: `{ x, z, y, raio }` (redondo) ou `{ x, z, y, meio }` (quadrado, sem giro); `clareira`: raio sem capim. */
export function definirPisosExtras(lista = []) {
  pisos = Object.freeze([...lista]);
  assinatura = pisos.map(p => `${p.x},${p.z},${p.y}`).join(';');
}

export const pisosExtras = () => pisos;
export const assinaturaDosPisos = () => assinatura;

/** A altura do piso em (x, z), para quem está em `yAtual`, ou −∞ onde não há nenhum. */
export function pisoExtraEm(x, z, yAtual = Infinity) {
  let y = -Infinity;
  for (const p of pisos) {
    if (yAtual < p.y - DEGRAU_DO_PISO) continue;
    const dentro = p.meio ? Math.abs(x - p.x) <= p.meio && Math.abs(z - p.z) <= p.meio : Math.hypot(x - p.x, z - p.z) <= p.raio;
    if (dentro) y = Math.max(y, p.y);
  }
  return y;
}

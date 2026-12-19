// cena/alem.js — como a folha 2 se veste. (A parede de névoa e o acampamento entram na N1B e na N1C.)

import { FOLHAS } from '../folhas.js';
import { ACAMPAMENTO as A } from '../ilha-das-pegadas.js';
import { COR_NEVOA } from './pecas-alem.js';

/**
 * As cores e as distâncias da folha 2, para `ceu.vestirFolha` e `criarAgua`. A cor do horizonte é UMA só:
 * névoa, horizonte e parte de baixo do céu. Se uma delas mudar sozinha, aparece uma faixa dura no mar.
 * As distâncias valem em todas as qualidades: a névoa daqui é história, não é economia.
 */
export const CENARIO_DO_ALEM = Object.freeze({
  x: FOLHAS[2].x,
  z: FOLHAS[2].z,
  nevoa: Object.freeze({ dia: Object.freeze([70, 430]), noite: Object.freeze([60, 380]) }),
  ceu: Object.freeze({
    dia: Object.freeze({ topo: COR_NEVOA.alto, horizonte: COR_NEVOA.horizonte }),
    noite: Object.freeze({ topo: 0x101b33, horizonte: 0x22324a }),
  }),
  mar: Object.freeze({
    raso: COR_NEVOA.raso, fundo: COR_NEVOA.fundo, rasoNoite: 0x2a6aa0, fundoNoite: 0x0c2440,
  }),
  fundoDoMar: 0x2a5f7c,
});

/** A câmera da tela inicial com o jogo salvo na folha 2 (V12): o acampamento, visto do mar. */
export const TELA_INICIAL_DO_ALEM = Object.freeze({
  cam: Object.freeze([A.x - 21, 10.5, A.z + 6]),
  mira: Object.freeze([A.x + 6, 5.4, A.z - 1.5]),
});

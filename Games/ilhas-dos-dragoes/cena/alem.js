// cena/alem.js — a cena da expansão “Além da névoa” (parede, vultos e acampamento).

import * as THREE from 'three';
import { FOLHAS } from '../folhas.js';
import { ACAMPAMENTO as A } from '../ilha-das-pegadas.js';
import { PASSAGEM } from '../travessia.js';
import { COR_NEVOA, paredeDeNevoa, vultosDaNevoa } from './pecas-alem.js';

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

const corDiaParede = new THREE.Color(COR_NEVOA.parede);
const corDiaSombra = new THREE.Color(COR_NEVOA.paredeSombra);
const corNoiteParede = new THREE.Color(COR_NEVOA.paredeNoite);
const corNoiteSombra = new THREE.Color(COR_NEVOA.paredeSombraNoite);
const corTmpClara = new THREE.Color();
const corTmpSombra = new THREE.Color();

/**
 * Monta os elementos 3D da Fase 1 do “Além da névoa”:
 * - Na folha 1: a parede de névoa em x = 700 (escondida enquanto a névoa está fechada — V4).
 * - Na folha 2: a parede de volta em x = 900.
 * - Nas duas: os vultos de nuvem usados apenas durante o `fechar` da travessia.
 */
export function criarCenaDoAlem(cena, { folha = 1 } = {}) {
  const grupo = new THREE.Group();
  grupo.name = `alem-folha-${folha}`;
  cena.add(grupo);

  const parede = paredeDeNevoa({ lado: folha === 1 ? -1 : 1 });
  parede.position.set(folha === 1 ? PASSAGEM.ida.x : PASSAGEM.volta.x, 0, 0);
  parede.visible = folha === 2;
  grupo.add(parede);

  const vultos = vultosDaNevoa();
  vultos.visible = false;
  grupo.add(vultos);

  function atualizar(t, estado, {
    fatorNoite = 0,
    movimentoReduzido = false,
    travessia = null,
  } = {}) {
    const aberta = Boolean(estado?.alem?.aberta);
    parede.visible = folha === 2 || aberta;
    if (parede.visible) {
      corTmpClara.copy(corDiaParede).lerp(corNoiteParede, fatorNoite);
      corTmpSombra.copy(corDiaSombra).lerp(corNoiteSombra, fatorNoite);
      parede.userData.pintar(corTmpClara, corTmpSombra);
      parede.userData.atualizar(movimentoReduzido ? 0 : t);
    }

    if (travessia) {
      vultos.visible = true;
      const sinal = travessia.lado === 'ida' ? 1 : -1;
      vultos.position.set(travessia.x - sinal * 13, travessia.y, travessia.z);
      vultos.rotation.y = sinal > 0 ? Math.PI / 2 : -Math.PI / 2;
      vultos.userData.atualizar(movimentoReduzido ? 0 : travessia.t);
    } else {
      vultos.visible = false;
    }
  }

  return {
    grupo,
    parede,
    vultos,
    atualizar,
  };
}

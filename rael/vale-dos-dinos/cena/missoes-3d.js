// missoes-3d.js — desenho 3D das missões da Fase 1 (mamães, ovos, frutas e filhotes).
// Baseado em docs/planos/p21-referencia/cena.js.
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { FIGURA_OVO, MISSAO_POR_ID } from '../dados.js';
import * as V from '../vale.js';
import { criarDino, posar } from './dinos.js';

const POS_OVOS_NO_NINHO = [
  [-0.85, 0.52, -0.45],
  [0.75, 0.52, 0.45],
  [0.0, 0.52, 0.85],
];

const OFFSET_CABECA = Object.freeze({
  rex: 0.72,
  tri: 0.78,
  braq: 0.58,
  ptero: 0.52,
});

const giroDoRumo = rumo => Math.PI - (rumo * Math.PI) / 180;

export function criarMissoes3d() {
  const grupo = new THREE.Group();
  const vCabeca = new THREE.Vector3();

  // ---- Missão 1: mamãe tricerátops e 3 ovos pintados
  const m1MaePos = V.PONTO_POR_ID['m1-mae'];
  const m1Mae = criarDino('tri');
  m1Mae.raiz.position.set(m1MaePos.x, V.alturaDoChao(m1MaePos.x, m1MaePos.z), m1MaePos.z);
  m1Mae.raiz.rotation.y = giroDoRumo(210);
  grupo.add(m1Mae.raiz);

  const ovos = ['m1-ovo-1', 'm1-ovo-2', 'm1-ovo-3'].map((id) => {
    const p = V.PONTO_POR_ID[id];
    const obj = P.juntar(P.ovo(0xfff3dc, 0x4a92dd, 0.8));
    obj.position.set(p.x, V.alturaDoChao(p.x, p.z), p.z);
    obj.rotation.y = 0.4;
    grupo.add(obj);
    return { id, obj, origem: p, pulo: null };
  });

  let festaM1 = 0;

  function celebrarEntrega(missaoId, indice) {
    if (missaoId === 'm1' && ovos[indice]) {
      const o = ovos[indice];
      o.pulo = {
        deX: o.obj.position.x,
        deY: o.obj.position.y,
        deZ: o.obj.position.z,
        paraX: V.NINHO.x + POS_OVOS_NO_NINHO[indice][0],
        paraY: 2.35 + POS_OVOS_NO_NINHO[indice][1],
        paraZ: V.NINHO.z + POS_OVOS_NO_NINHO[indice][2],
        idade: 0,
        duracao: 0.45,
      };
      festaM1 = 1.4;
    }
  }

  function celebrarConclusao(missaoId) {
    if (missaoId === 'm1') festaM1 = 3.2;
  }

  function atualizar(dt, t, estadoMissoes, dinoAtivo = null, { parado = false } = {}) {
    // Mamãe Tricerátops (M1)
    if (festaM1 > 0 && !parado) {
      festaM1 = Math.max(0, festaM1 - dt);
      const pulo = Math.abs(Math.sin(t * 7)) * 0.45;
      m1Mae.raiz.position.y = V.alturaDoChao(m1MaePos.x, m1MaePos.z) + pulo;
    } else {
      m1Mae.raiz.position.y = V.alturaDoChao(m1MaePos.x, m1MaePos.z);
    }
    posar(m1Mae, { modo: 'parado', t });

    // Ovos (M1)
    const m1Concluida = Boolean(estadoMissoes?.concluidas?.m1?.feita);
    const m1Itens = estadoMissoes?.atual?.id === 'm1'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m1 ?? [false, false, false]);

    for (let i = 0; i < ovos.length; i += 1) {
      const o = ovos[i];
      if (o.pulo && !parado) {
        o.pulo.idade += dt;
        const u = Math.min(1, o.pulo.idade / o.pulo.duracao);
        o.obj.position.set(
          o.pulo.deX + (o.pulo.paraX - o.pulo.deX) * u,
          o.pulo.deY + (o.pulo.paraY - o.pulo.deY) * u + Math.sin(u * Math.PI) * 1.4,
          o.pulo.deZ + (o.pulo.paraZ - o.pulo.deZ) * u,
        );
        if (u >= 1) o.pulo = null;
        continue;
      }

      if (m1Concluida || m1Itens[i]) {
        const [ox, oy, oz] = POS_OVOS_NO_NINHO[i];
        o.obj.position.set(V.NINHO.x + ox, 2.35 + oy, V.NINHO.z + oz);
        o.obj.rotation.z = 0.08 * (i - 1);
      } else if (estadoMissoes?.carregando?.missaoId === 'm1' && estadoMissoes.carregando.indice === i && dinoAtivo) {
        dinoAtivo.raiz.updateMatrixWorld(true);
        dinoAtivo.ossos.cabeca.getWorldPosition(vCabeca);
        const off = OFFSET_CABECA[dinoAtivo.especie] ?? 0.72;
        o.obj.position.set(vCabeca.x, vCabeca.y + off, vCabeca.z);
        o.obj.rotation.z = 0;
      } else {
        const y = V.alturaDoChao(o.origem.x, o.origem.z);
        o.obj.position.set(o.origem.x, y, o.origem.z);
        o.obj.rotation.z = 0;
      }
    }
  }

  function prepararVistaOvos(dinoAtivo) {
    m1Mae.raiz.position.set(7.2, V.alturaDoChao(7.2, 2.6), 2.6);
    m1Mae.raiz.rotation.y = giroDoRumo(215);
    ovos[0].obj.position.set(-0.9, 2.35 + 0.5, 5.4);
    ovos[1].obj.position.set(0.8, 2.35 + 0.5, 6.6);
    if (dinoAtivo) {
      dinoAtivo.raiz.updateMatrixWorld(true);
      dinoAtivo.ossos.cabeca.getWorldPosition(vCabeca);
      ovos[2].obj.position.set(vCabeca.x, vCabeca.y + 0.72, vCabeca.z);
    }
  }

  function balaoAtivo(estadoMissoes, dinoPos) {
    if (!dinoPos) return null;
    if (estadoMissoes?.concluidas?.m1?.feita) return null;
    const m1Itens = estadoMissoes?.atual?.id === 'm1'
      ? estadoMissoes.atual.itens
      : (estadoMissoes?.parciais?.m1 ?? [false, false, false]);
    const carregandoM1 = estadoMissoes?.carregando?.missaoId === 'm1' ? 1 : 0;
    const faltam = Math.max(0, m1Itens.filter(v => !v).length - carregandoM1);
    const dist = Math.hypot(m1MaePos.x - dinoPos.x, m1MaePos.z - dinoPos.z);
    if (dist > 34 || faltam <= 0) return null;
    return {
      mundo: [m1Mae.raiz.position.x, m1Mae.raiz.position.y + 3.6, m1Mae.raiz.position.z],
      figura: FIGURA_OVO,
      quantidade: faltam,
    };
  }

  function resumoHudMissao(estadoMissoes) {
    const atual = estadoMissoes?.atual;
    if (!atual) return null;
    const def = MISSAO_POR_ID[atual.id];
    if (!def) return null;
    return {
      quem: def.amigoEspecie,
      figura: def.figura,
      feitas: atual.itens.filter(Boolean).length,
      total: def.itens.length,
    };
  }

  return {
    grupo,
    celebrarEntrega,
    celebrarConclusao,
    atualizar,
    prepararVistaOvos,
    balaoAtivo,
    resumoHudMissao,
  };
}

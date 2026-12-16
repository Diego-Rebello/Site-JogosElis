/**
 * cena/helicoptero-visual.js — o que se mexe com o Helicóptero de resgate (P20, Fase E): altura,
 * inclinação e hélice, a sombra redonda no chão (que mostra a altura), o brilho dos helipontos e
 * as peças das missões dele. Chamado a cada quadro pelo sincronizador, depois da pose do veículo.
 */
import * as THREE from 'three';
import { alturaDoChaoEm, helipontosDoMapa } from '../helicoptero.js';
import { tipoDaMissao } from '../missoes/registro.js';
import { animarHelicoptero, ligarHolofote, posicionarBalde, posicionarCesta } from './helicoptero-3d.js';
import { descartarObjeto3D } from './veiculos.js';

const ESCALA = 1.2;

/**
 * Fábricas das peças das missões do helicóptero. A missão (módulo puro) devolve só dados em
 * `visualDoHelicoptero(...).desenhos` (`{ chave, tipo, ... }`); aqui cada `tipo` vira peça 3D:
 * `{ criar(dados) → Object3D, atualizar(obj, dados, ctx) }`.
 */
const FABRICAS = new Map();
export function registrarDesenhoDoHelicoptero(tipo, fabrica) {
  FABRICAS.set(tipo, fabrica);
}

function materialBasico(cor, opacidade) {
  const m = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opacidade, depthWrite: false });
  m.userData.proprio = true;
  return m;
}

/**
 * Cria o visual do helicóptero. `pecasDaMissao(estado, ctx)` das missões (E3–E5) devolvem o que
 * mostrar; aqui ficam as peças comuns (sombra, helipontos, cesta, balde e holofote).
 */
export function criarVisualDoHelicoptero({ cidade, grupoMissoes, mapa, reduzirMovimento = false }) {
  let tempo = 0;
  let sombra = null;
  let aneis = null; // Map id → { anel, heliponto }
  const extras = new Map(); // peças das missões, por chave
  const ultimoUso = new Map(); // chave → tempo em que a missão desenhou a peça pela última vez

  function garantirSombra() {
    if (sombra) return sombra;
    sombra = new THREE.Mesh(new THREE.CircleGeometry(1.9, 28), materialBasico(0x000000, 0.34));
    sombra.rotation.x = -Math.PI / 2;
    sombra.renderOrder = 2;
    sombra.name = 'sombra-do-helicoptero';
    cidade.raiz.add(sombra);
    return sombra;
  }

  function garantirAneis() {
    if (aneis) return aneis;
    aneis = new Map();
    for (const h of helipontosDoMapa(mapa)) {
      const raio = Math.max(2.2, h.raio);
      const anel = new THREE.Mesh(new THREE.RingGeometry(raio + 0.15, raio + 0.75, 40), materialBasico(0xffd21f, 0.5));
      anel.rotation.x = -Math.PI / 2;
      anel.position.set(h.x, h.y + 0.06, h.z);
      anel.renderOrder = 3;
      anel.name = `anel-heliponto-${h.id}`;
      cidade.raiz.add(anel);
      aneis.set(h.id, { anel, heliponto: h });
    }
    return aneis;
  }

  function esconder() {
    if (sombra) sombra.visible = false;
    if (aneis) for (const { anel } of aneis.values()) anel.visible = false;
    for (const peca of extras.values()) peca.visible = false;
  }

  /** Peça de missão guardada por chave (criada uma vez). */
  function peca(chave, criar) {
    let p = extras.get(chave);
    if (!p) {
      p = criar();
      p.name = `heli-${chave}`;
      grupoMissoes.add(p);
      extras.set(chave, p);
    }
    p.visible = true;
    return p;
  }

  function atualizar(estado, dt, { tempoFixo = null, imediato = false } = {}) {
    const heli = cidade.dinamicos?.carro;
    if (estado?.direcao !== 'livre' || heli?.userData?.tipo !== 'helicoptero' || !estado.carro?.fase) {
      esconder();
      return;
    }
    tempo = tempoFixo !== null ? tempoFixo : tempo + Math.max(0, dt || 0);
    const c = estado.carro;
    const voando = c.fase !== 'pousado';
    const flutua = voando && c.fase === 'voando' && !reduzirMovimento && !imediato;
    heli.position.y = (c.y ?? 0.3) + (flutua ? Math.sin(tempo * 2.2) * 0.07 : 0);
    const corpo = heli.userData.corpo;
    corpo.rotation.x = reduzirMovimento ? 0 : (c.arfagem || 0);
    corpo.rotation.z = reduzirMovimento ? 0 : (c.rolagem || 0);
    corpo.scale.set(1, 1, 1);
    animarHelicoptero(heli, tempo, c.helice ?? (voando ? 1 : 0), { reduzirMovimento });
    heli.userData.contato.visible = !voando || (c.y ?? 0) < 1.2;

    // Sombra no chão (ou no telhado) embaixo dele: mais clara e maior quanto mais alto.
    const s = garantirSombra();
    const yChao = alturaDoChaoEm(c.x, c.z, mapa, 0.3);
    const altura = Math.max(0, (c.y ?? 0) - yChao);
    s.visible = voando && altura > 0.8;
    s.position.set(c.x, yChao + 0.08, c.z);
    s.scale.setScalar(1 + Math.min(0.5, altura * 0.015));
    s.material.opacity = Math.max(0.16, 0.38 - altura * 0.008);

    // Helipontos: anel amarelo em todos; o do alvo e o de pousar agora pulsam.
    const missao = estado.missoes?.[estado.indiceMissao];
    const def = tipoDaMissao(missao?.tipo);
    const alvoPouso = def?.helipontoAlvo?.(missao, estado) ?? null;
    const pulso = reduzirMovimento ? 1 : 0.5 + 0.5 * Math.sin(tempo * 5);
    for (const [id, { anel }] of garantirAneis()) {
      anel.visible = true;
      const destaque = c.pousoPossivel === id && c.fase === 'voando';
      const alvo = id === alvoPouso;
      anel.material.opacity = destaque ? 0.55 + 0.4 * pulso : (alvo ? 0.45 + 0.3 * pulso : 0.32);
      anel.scale.setScalar(destaque ? 1 + 0.08 * pulso : 1);
    }

    // Peças comuns das missões: cesta (guincho), balde e holofote.
    const pecas = def?.visualDoHelicoptero?.(missao, estado, mapa) || {};
    posicionarCesta(heli, pecas.cesta ? pecas.cesta / ESCALA : 0);
    // A entrega usa o guincho sem a cesta: a caixa vai no gancho.
    heli.userData.cesta.visible = !pecas.semCesta;
    if (pecas.balde) {
      posicionarBalde(heli, pecas.balde.comprimento / ESCALA, { cheio: pecas.balde.cheio, visivel: true });
    } else {
      posicionarBalde(heli, 0, { visivel: false });
    }
    ligarHolofote(heli, pecas.holofote ? pecas.holofote / ESCALA : 0);

    // Peças próprias da missão (gatinho no telhado, fogo, caixa, argolas…), desenhadas por ela.
    const usadas = new Set();
    for (const desenho of pecas.desenhos || []) {
      const fabrica = FABRICAS.get(desenho.tipo);
      if (!fabrica) continue;
      const obj = peca(desenho.chave, () => fabrica.criar(desenho));
      obj.userData.fabrica = fabrica;
      usadas.add(desenho.chave);
      ultimoUso.set(desenho.chave, tempo);
      fabrica.atualizar?.(obj, desenho, { tempo, heli, estado, reduzirMovimento, imediato });
    }
    // Peça que a missão parou de desenhar some, ou fica onde estava por `permanece` segundos
    // (a caixa entregue fica no chão um pouco depois da missão acabar).
    for (const [chave, obj] of extras) {
      if (usadas.has(chave)) continue;
      const fica = obj.userData.fabrica?.permanece || 0;
      obj.visible = obj.visible && tempo - (ultimoUso.get(chave) ?? -Infinity) < fica;
    }
  }

  function limpar() {
    for (const obj of extras.values()) {
      obj.parent?.remove(obj);
      descartarObjeto3D(obj);
    }
    extras.clear();
    ultimoUso.clear();
    esconder();
  }

  return { atualizar, limpar };
}

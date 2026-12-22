// cena/casas.js — as casas da Parte 4 no mundo: as bases, as lanternas, a bancada, a laje, o varal e a cena de crescer.
//
// De longe, uma casa é 1 malha e 1 halo. Nenhuma luz de verdade é criada: isso refaria os materiais no meio do jogo.

import * as THREE from 'three';
import { blocosDaPilha, lerObra, listaDeBlocos } from '../casa-gelo.js';
import { placasDoNivel } from '../casa-brasa.js';
import {
  CASAS, CASAS_PRONTAS, LAJE, PECAS, pisoEm, pontoDaCasa,
} from '../casas-lugares.js';
import {
  HISTORIA_DAS_CASAS, casasNoMundo, docaDaNuvem, jaCresceu, naObra, nuvemNaDoca, paredePronta, passoDaCasa, pedidoEsperando,
} from '../casas-passos.js';
import {
  bancadaDasPlacas, blocosDeGelo, casaDoBrasa, casaDoGelo, casaInteira, cursorDeBloco, lajeDosBlocos, lanternaDaCasa,
  marcaDoPedido, varalDosDesenhos,
} from './pecas-casas-a.js';
import {
  VITRINE, bancadaDasRampas, canteirosDaFolha, casaDaAgua, casaDaFolha, casaDaNuvem, fitasDeVento, latoesDaPraia,
  lixoDaPraia, nuvemDeCarona, plantasDasIlhasDoCeu,
} from './pecas-casas-b.js';
import {
  arcosDasEstrelas, casaDoCristal, casaDaLua, guiaDoCruzeiro, lampiaoDaObra, lunetaDaLua, mesaDeCristais, periscopioDaGruta,
} from './pecas-casas-c.js';
import { TEMPO_DA_CHUVA, TOTAL_CANTEIROS } from '../casa-folha.js';
import { PERISCOPIO_ALTURA, lerBrinquedoCristal, tabuleiroDoNivel, tracarRaio } from '../casa-cristal.js';
import {
  TEMPO_CENA_ESTRELAS, TEMPO_CENA_SETE_LUZES, quadroDasEstrelas, quadroDasSeteLuzes,
} from '../sete-luzes.js';
import { lerBrinquedoNuvem } from '../casa-nuvem.js';
import { alturaDoTerreno } from '../mundo.js';

/** Além disto (m) da câmera, só a luz da casa aparece. */
const CASA_VISIVEL = 450;
const PERTO = 130;
const COM_SOMBRA = 80;
const BASES = Object.freeze({
  brasa: Object.freeze({ fundo: 3.4 }),
  gelo: Object.freeze({ fundo: 4, cor: 0x7f98ab, corClara: 0xa9c4d6, corPiso: 0xdcebf4 }),
  folha: Object.freeze({ fundo: 3.2, cor: 0x7c5c3e, corClara: 0x9b7653, corPiso: 0xc2ab82 }),
  agua: Object.freeze({ fundo: 3.4, cor: 0xbda77e, corClara: 0xd9c7a3, corPiso: 0xefe3c8 }),
  nuvem: Object.freeze({ fundo: 2.6, cor: 0xcfe4fa, corClara: 0xe8f3ff, corPiso: 0xf7fbff }),
  cristal: Object.freeze({ fundo: 3.2, cor: 0x5c4f6e, corClara: 0x806e98, corPiso: 0xb8a8c9 }),
  lua: Object.freeze({ fundo: 3.0, cor: 0x626b8c, corClara: 0x8f98bd, corPiso: 0xdcd6eb }),
});
const TODOS_OS_CANTEIROS = (1 << TOTAL_CANTEIROS) - 1;
const CORUJA = Object.freeze({ x: 30, z: 286 });
const GIRO_DO_VARAL = Math.PI * 0.95;

/**
 * A cena de crescer: `[para o lado, altura, para a frente]` em metros da casa. Primeiro os dois sopram a lanterna;
 * depois do corte, ele cresce no meio, com ela de um lado e o pai do outro.
 */
const PALCOS = Object.freeze({
  brasa: Object.freeze({
    sopro: { dono: [-2.5, 3.7], ela: [0.7, 5.2], cam: [-7.4, 3.7, 9.6], mira: [-2.4, 1.9, 1.4] },
    dono: [0, 3.9], ela: [4.3, 3.2], pai: [-5.6, 5.6], cam: [-1.6, 4.4, 17], mira: [-0.9, 1.7, 1], olhar: [-2, 13], fim: [1, 6.4],
  }),
  gelo: Object.freeze({
    sopro: { dono: [1.6, 5.6], ela: [-2, 6.8], cam: [7.6, 4.2, 10.4], mira: [2, 1.9, 2.6] },
    dono: [0.6, 6.4], ela: [-4.8, 5.4], pai: [5.8, 4], cam: [1.4, 5, 17], mira: [0.6, 1.9, 2], olhar: [1, 16], fim: [-1.6, 11],
  }),
  folha: Object.freeze({
    sopro: { dono: [-2.4, 4.1], ela: [0.9, 5.3], cam: [-7.2, 4.0, 9.8], mira: [-2.2, 1.8, 1.5] },
    dono: [0, 4.6], ela: [4.2, 3.8], pai: [-5.1, 4.4], cam: [-1.5, 4.6, 16.5], mira: [-0.8, 1.7, 1.4], olhar: [0, 14], fim: [1.2, 6.8],
  }),
  agua: Object.freeze({
    sopro: { dono: [-2.3, 4.2], ela: [0.9, 5.4], cam: [-7.2, 4.1, 9.8], mira: [-2.2, 1.8, 1.5] },
    dono: [0, 4.5], ela: [4.1, 3.8], pai: [-5.0, 4.3], cam: [-1.4, 4.5, 16.5], mira: [-0.8, 1.7, 1.4], olhar: [0, 14], fim: [0.2, 6.8],
  }),
  nuvem: Object.freeze({
    sopro: { dono: [-2.2, 4.0], ela: [0.9, 5.2], cam: [-7.0, 4.0, 9.6], mira: [-2.1, 1.8, 1.5] },
    dono: [0, 4.4], ela: [4.0, 3.6], pai: [-4.8, 4.2], cam: [-1.4, 4.4, 16.0], mira: [-0.8, 1.7, 1.4], olhar: [0, 14], fim: [-0.5, 6.8],
  }),
  cristal: Object.freeze({
    sopro: { dono: [-2.4, 4.0], ela: [0.8, 5.2], cam: [-7.2, 4.0, 9.8], mira: [-2.2, 1.8, 1.5] },
    dono: [0, 4.4], ela: [4.1, 3.6], pai: [-4.9, 4.3], cam: [-1.4, 4.4, 16.4], mira: [-0.8, 1.7, 1.4], olhar: [0, 14], fim: [0.4, 6.8],
  }),
  lua: Object.freeze({
    sopro: { dono: [-2.2, 3.9], ela: [0.8, 5.0], cam: [-7.0, 3.9, 9.5], mira: [-2.0, 1.8, 1.5] },
    dono: [0, 4.2], ela: [3.9, 3.5], pai: [-4.7, 4.1], cam: [-1.3, 4.2, 15.8], mira: [-0.8, 1.7, 1.4], olhar: [0, 14], fim: [0.2, 6.6],
  }),
});
const MODELOS = Object.freeze({
  brasa: pronta => casaDoBrasa({ parede: pronta ? 1 : 0 }),
  gelo: pronta => casaDoGelo({ fechado: pronta }),
  folha: pronta => casaDaFolha({ pronta }),
  agua: pronta => casaDaAgua({ pronta }),
  nuvem: pronta => casaDaNuvem({ pronta }),
  cristal: pronta => casaDoCristal({ pronta }),
  lua: pronta => casaDaLua({ pronta }),
});
export const TEMPOS_DE_CRESCER = Object.freeze({ acende: 1.7, corte: 2.6, vira: 4.1, cresceu: 5.6, fala: 6, fim: 10.5 });
const T = TEMPOS_DE_CRESCER;

const local = (id, [lx, lz]) => { const p = pontoDaCasa(id, lx, lz); return { ...p, y: pisoEm(p.x, p.z) }; };
const local3 = (id, [lx, y, lz]) => ({ ...pontoDaCasa(id, lx, lz), y: CASAS[id].piso + y });
/** O tablado dos latões, de frente para a casa e um palmo acima da parte mais alta do chão embaixo dele. */
export function lugarDosLatoes() {
  const L = PECAS.agua.latoes;
  const alto = Math.max(...[-3.2, 0, 4].flatMap(dx => [-1.3, 1.3].map((dz) => {
    const p = pontoDaCasa('agua', L.x + dx, L.z + dz);
    return alturaDoTerreno(p.x, p.z);
  })));
  return { ...pontoDaCasa('agua', L.x, L.z), y: alto + 0.12, giro: CASAS.agua.giro + Math.PI };
}
const giroPara = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
/** Giro do modelo (olha para +z) → direção de bússola do jogo. */
const direcaoDe = giro => (((Math.PI - giro) * 180) / Math.PI + 360) % 360;

/** A câmera da pilha e da construção, girada `angulo` radianos em volta da laje. */
export function cameraDaLaje(angulo = 0) {
  const s = Math.sin(angulo);
  const k = Math.cos(angulo);
  const na = (x, y, z) => ({ x: LAJE.x + x * k + z * s, y: LAJE.topo + y, z: LAJE.z - x * s + z * k });
  return { cam: na(7.6, 8, 9.4), mira: na(1.4, 0.9, 0.2) };
}

/** O que a cena de crescer mostra aos `t` segundos (puro): o corpo dele, onde ela e o pai estão, e a câmera. */
export function quadroDeCrescer(id, t) {
  const P = PALCOS[id];
  const luz = pontoDaCasa(id, PECAS[id].lanterna.x, PECAS[id].lanterna.z);
  if (t < T.corte) {
    const dono = local(id, P.sopro.dono);
    const ela = local(id, P.sopro.ela);
    return {
      acesa: t >= T.acende,
      jovem: false,
      crescendo: 0,
      corpo: { ...dono, giro: giroPara(dono, luz), pose: 'soprando', noAr: false },
      ela: { ...ela, direcao: direcaoDe(giroPara(ela, luz)), modo: 'chao', pose: 'soprando' },
      pai: null,
      sopro: t < 0.3 ? null : { vez: Math.floor((t - 0.3) / 0.5), quem: Math.floor((t - 0.3) / 0.5) % 2 ? 'ela' : 'dono', alvo: { ...luz, y: CASAS[id].piso + 2.6 } },
      cam: local3(id, P.sopro.cam),
      mira: local3(id, P.sopro.mira),
    };
  }
  const dono = local(id, P.dono);
  const ela = local(id, P.ela);
  const pai = local(id, P.pai);
  const crescendo = Math.min(1, (t - T.corte) / (T.cresceu - T.corte));
  const jovem = t >= T.vira;
  // Estica até a metade, vira jovem e termina do tamanho certo.
  const escala = t >= T.cresceu ? 1 : (jovem ? 0.8 + 0.4 * (crescendo - 0.5) : 1 + 0.36 * crescendo);
  return {
    acesa: true,
    jovem,
    crescendo,
    corpo: { ...dono, giro: giroPara(dono, pontoDaCasa(id, ...P.olhar)), pose: 'feliz', noAr: false, escala },
    ela: { ...ela, direcao: direcaoDe(giroPara(ela, dono)), modo: 'chao', pose: jovem ? 'feliz' : 'parado' },
    pai: { amigoId: id, ...pai, giro: giroPara(pai, dono), pose: jovem ? 'feliz' : 'parado', estado: 'seguindo' },
    cam: local3(id, P.cam),
    mira: local3(id, P.mira),
  };
}

export function criarCenaDasCasas(cena) {
  const raiz = new THREE.Group();
  raiz.name = 'as-sete-casas';
  cena.add(raiz);
  const casas = {}; // id → { malha, pronta, luz }
  let bancada = null;
  let idsDaBancada = '';
  let laje = null;
  let blocos = null;
  let blocosDeAgora = null;
  let cursor = null;
  let varal = null;
  let marca = null;
  let rampas = null;
  let canteiros = null;
  let latoes = null;
  let lixo = null;
  let nuvemCarona = null;
  let fitas = null;
  let plantasCeu = null;
  let mesaCristal = null;
  let periscopio = null;
  let luneta = null;
  let arcosEstrelas = null;
  let guiaCeu = null;
  let mesaParada = null;
  let lampiao = null;

  const por = (o, { x, y, z }, giro = 0) => { o.position.set(x, y, z); o.rotation.y = giro; raiz.add(o); return o; };
  const soltar = (o) => {
    if (!o) return;
    raiz.remove(o);
    o.traverse((m) => { if (m.isMesh) m.geometry?.dispose?.(); });
  };

  function garantirCasa(id, pronta) {
    const c = casas[id] ?? (casas[id] = { malha: null, pronta: null, luz: null });
    if (c.pronta !== pronta) {
      soltar(c.malha);
      const casa = MODELOS[id](pronta);
      const { x, z, piso, raio, giro } = CASAS[id];
      c.malha = por(casaInteira({ casa, lugar: PECAS[id], base: { raio, ...BASES[id] } }), { x, y: piso, z }, giro);
      c.pronta = pronta;
    }
    if (!c.luz) {
      const L = PECAS[id].lanterna;
      c.luz = por(lanternaDaCasa(CASAS[id].cor), { ...pontoDaCasa(id, L.x, L.z), y: CASAS[id].piso }, CASAS[id].giro + Math.PI);
      c.luz.updateWorldMatrix(true, true);
    }
    return c;
  }

  /**
   * A casa já tem o jeito de pronta? Quase sempre, quando a conta acaba. A gruta só clareia quando ele segura a luz, e
   * as janelas do observatório acendem junto com a lanterna (antes, o pedido é justo deixar tudo escuro).
   */
  function jeitoDePronta(estado, id) {
    if (id === 'cristal') return ['luz', 'pronta'].includes(passoDaCasa(estado, id));
    if (id === 'lua') return jaCresceu(estado, id) || Boolean(estado.casaCena?.especie === id && estado.casaCena.acesa);
    return paredePronta(estado, id);
  }

  /** O tabuleiro que a mesa mostra: o da tela aberta, o salvo ou, com a casa pronta, o resolvido. */
  function quadroDaMesa(estado, painel) {
    if (painel?.especie === 'cristal') return painel;
    const resolvido = paredePronta(estado, 'cristal');
    const { nivel } = estado;
    const dados = estado.casas.casa.cristal?.dados;
    if (mesaParada?.dados === dados && mesaParada.nivel === nivel && mesaParada.iluminou === resolvido) return mesaParada;
    const tabuleiro = tabuleiroDoNivel(nivel);
    const rumos = resolvido ? tabuleiro.solucao : lerBrinquedoCristal(dados, nivel).r;
    const { segmentos, atingidos } = tracarRaio(tabuleiro, rumos);
    mesaParada = { dados, nivel, tabuleiro, rumos, segmentos, atingidos, iluminou: resolvido };
    return mesaParada;
  }

  function atualizarBancada(estado, visivel, resta) {
    if (!visivel) {
      if (bancada) bancada.visible = false;
      return;
    }
    const ids = placasDoNivel(estado.nivel).map(p => p.id);
    if (idsDaBancada !== ids.join()) {
      soltar(bancada);
      idsDaBancada = ids.join();
      const B = PECAS.brasa.bancada;
      bancada = por(bancadaDasPlacas({ placas: ids, resta: Object.fromEntries(ids.map(id => [id, 1])) }), local3('brasa', [B.x, 0, B.z]), CASAS.brasa.giro);
    }
    bancada.visible = true;
    for (const [id, cubo] of Object.entries(bancada.userData.cubos)) cubo.userData.atualizar(resta?.[id] ?? 1);
  }

  /** A pilha que falta fica à vista até o iglu fechar. A lista é a mesma de um quadro para o outro. */
  const pilhas = {};
  const pilhaDe = nivel => (pilhas[nivel] ??= blocosDaPilha(nivel).map(b => ({ ...b, cor: 2 })));
  const faltaFechar = estado => naObra(estado, 'gelo') && !paredePronta(estado, 'gelo');

  function atualizarLaje(estado, visivel, painel) {
    if (!visivel) {
      for (const o of [laje, blocos, cursor]) if (o) o.visible = false;
      return;
    }
    const lugar = { x: LAJE.x, y: LAJE.topo, z: LAJE.z };
    laje ??= por(lajeDosBlocos(), lugar);
    blocos ??= por(blocosDeGelo(), lugar);
    laje.visible = true;
    blocos.visible = true;
    const mostrar = painel?.blocos ?? (faltaFechar(estado) ? pilhaDe(estado.nivel) : estado.casas.blocos) ?? '';
    if (mostrar !== blocosDeAgora) {
      blocosDeAgora = mostrar;
      blocos.userData.definir(typeof mostrar === 'string' ? (mostrar ? listaDeBlocos(lerObra(mostrar)) : []) : mostrar);
    }
    if (painel?.cursor) {
      cursor ??= por(cursorDeBloco(), lugar);
      cursor.userData.definir(painel.cursor);
    }
    if (cursor) cursor.visible = Boolean(painel?.cursor);
  }

  /** `painel`: o que a tela aberta quer mostrar (`resta`, `blocos`, `cursor`). */
  function atualizar(t, estado, { camera, noite = false, painel = null, qualidade = 'bonito' } = {}) {
    const daCoruja = ['chamado', 'casas'].includes(estado?.casas?.etapa) && Math.hypot(camera.x - CORUJA.x, camera.z - CORUJA.z) < PERTO;
    if (daCoruja && !varal) {
      const x = CORUJA.x + 6.2 * Math.sin(GIRO_DO_VARAL);
      const z = CORUJA.z + 6.2 * Math.cos(GIRO_DO_VARAL);
      varal = por(varalDosDesenhos(), { x, y: pisoEm(x, z), z }, GIRO_DO_VARAL);
    }
    if (varal) varal.visible = daCoruja;

    const noMundo = casasNoMundo(estado);
    for (const id of CASAS_PRONTAS) {
      if (!noMundo) {
        if (casas[id]) { casas[id].malha.visible = false; casas[id].luz.visible = false; }
        continue;
      }
      const dist = Math.hypot(camera.x - CASAS[id].x, camera.y - CASAS[id].piso, camera.z - CASAS[id].z);
      const c = garantirCasa(id, jeitoDePronta(estado, id));
      c.malha.visible = dist < CASA_VISIVEL;
      c.malha.castShadow = dist < COM_SOMBRA && qualidade !== 'leve';
      const naCena = estado.casaCena?.especie === id;
      const pisca = estado.casaCena?.pisca === id;
      c.luz.visible = true;
      const acesa = estado.casaCena?.acesas ? estado.casaCena.acesas.includes(id) : (naCena && !estado.casaCena.pisca ? Boolean(estado.casaCena.acesa) : jaCresceu(estado, id));
      c.luz.userData.atualizar({ acesa: acesa || pisca, noite: noite || pisca, camera });
      if (pisca) {
        const s = 1.6 + Math.sin(t * 9) * 0.45;
        c.luz.scale.setScalar(s);
      } else if (c.luz.scale.x !== 1) {
        c.luz.scale.setScalar(1);
      }
    }
    const perto = (x, z) => noMundo && Math.hypot(camera.x - x, camera.z - z) < PERTO;
    const placas = perto(CASAS.brasa.x, CASAS.brasa.z) && naObra(estado, 'brasa') && !paredePronta(estado, 'brasa')
      && passoDaCasa(estado, 'brasa') === 'brinquedo';
    atualizarBancada(estado, placas, painel?.resta);
    atualizarLaje(estado, perto(LAJE.x, LAJE.z), painel);

    const pertoFolha = perto(CASAS.folha.x, CASAS.folha.z);
    const daFolha = estado.casas?.casa?.folha?.dados ?? {};
    const verRampas = pertoFolha && naObra(estado, 'folha') && !paredePronta(estado, 'folha')
      && passoDaCasa(estado, 'folha') === 'brinquedo';
    if (verRampas) {
      rampas ??= por(bancadaDasRampas(), local3('folha', [PECAS.folha.rampas.x, 0, PECAS.folha.rampas.z]), CASAS.folha.giro);
      const choveu = (daFolha.t ?? 0) / TEMPO_DA_CHUVA;
      rampas.userData.atualizar({ chuva: Boolean(painel?.chuva), nivel: painel?.nivelAgua ?? choveu, assentado: painel?.assentado ?? choveu >= 1, t });
    }
    if (rampas) rampas.visible = verRampas;
    if (pertoFolha) {
      canteiros ??= por(canteirosDaFolha((lx, lz) => {
        const p = pontoDaCasa('folha', lx, lz);
        return { ...p, y: Math.max(0, alturaDoTerreno(p.x, p.z)) };
      }, CASAS.folha.giro), { x: 0, y: 0, z: 0 });
      // As mudas esperam o pedido. Com o sopro, as dela crescem; as outras nascem quando a lanterna acende.
      const mascara = painel?.mascara ?? daFolha.m ?? 0;
      const acendeu = jaCresceu(estado, 'folha') || (estado.casaCena?.especie === 'folha' && estado.casaCena.acesa);
      const crescidas = acendeu ? TODOS_OS_CANTEIROS : (passoDaCasa(estado, 'folha') === 'luz' ? mascara : 0);
      canteiros.userData.atualizar({ mascara, crescidas, piscar: painel?.piscar ?? [], t });
    }
    if (canteiros) canteiros.visible = pertoFolha;

    const pertoAgua = perto(CASAS.agua.x, CASAS.agua.z);
    if (pertoAgua && naObra(estado, 'agua') && !paredePronta(estado, 'agua')) {
      const L = lugarDosLatoes();
      latoes ??= por(latoesDaPraia(), L, L.giro);
      latoes.visible = true;
      lixo ??= por(lixoDaPraia(alturaDoTerreno, { ...pontoDaCasa('agua', PECAS.agua.latoes.x - VITRINE.x, PECAS.agua.latoes.z - VITRINE.z), y: L.y, giro: L.giro }), { x: 0, y: 0, z: 0 });
      lixo.visible = true;
      const m = painel?.especie === 'agua' ? painel.mascara : (estado.casas.casa.agua?.dados?.m ?? 0);
      lixo.userData.atualizar({ mascara: m, atual: painel?.especie === 'agua' ? painel.atual : null, t });
    } else {
      if (latoes) latoes.visible = false;
      if (lixo) lixo.visible = false;
    }

    const pertoCeu = noMundo && Math.hypot(camera.x + 90, camera.z + 95) < 220 && camera.y > 70;
    if (pertoCeu || estado.casaNuvem) {
      const bn = lerBrinquedoNuvem(estado.casas.casa.nuvem?.dados);
      const regadas = jaCresceu(estado, 'nuvem') ? 31 : bn.regadas;
      plantasCeu ??= por(plantasDasIlhasDoCeu(), { x: 0, y: 0, z: 0 });
      plantasCeu.visible = true;
      plantasCeu.userData.atualizar(regadas);
      if (!nuvemCarona) {
        nuvemCarona = por(nuvemDeCarona(), { x: 0, y: 0, z: 0 });
        raiz.add(nuvemCarona.userData.pena);
      }
      // Sem ninguém em cima, ela espera na grama ao lado da casa: é nela que a Elis sobe.
      nuvemCarona.userData.atualizar(estado.casaNuvem ?? (nuvemNaDoca(estado) ? docaDaNuvem() : null), t);
      if (estado.casaNuvem) fitas ??= por(fitasDeVento(), { x: 0, y: 0, z: 0 });
      if (fitas) {
        fitas.visible = Boolean(estado.casaNuvem);
        if (fitas.visible) fitas.userData.atualizar({ nivel: jaCresceu(estado, 'nuvem') ? 'passeio' : estado.nivel, penas: bn.penas, t, nuvem: estado.casaNuvem });
      }
    } else {
      if (plantasCeu) plantasCeu.visible = false;
      nuvemCarona?.userData.atualizar(null, t);
      if (fitas) fitas.visible = false;
    }

    const pertoCristal = perto(CASAS.cristal.x, CASAS.cristal.z);
    if (pertoCristal) {
      const P = PECAS.cristal.pedestais;
      mesaCristal ??= por(mesaDeCristais(), local3('cristal', [P.x, 0, P.z]), CASAS.cristal.giro);
      mesaCristal.visible = true;
      mesaCristal.userData.atualizar(quadroDaMesa(estado, painel));
      const PR = PECAS.cristal.periscopio;
      periscopio ??= por(periscopioDaGruta(), local3('cristal', [PR.x, 0, PR.z]), CASAS.cristal.giro);
      periscopio.visible = true;
    } else {
      if (mesaCristal) mesaCristal.visible = false;
      if (periscopio) periscopio.visible = false;
    }

    const pertoLua = perto(CASAS.lua.x, CASAS.lua.z);
    if (pertoLua) {
      const LN = PECAS.lua.luneta;
      luneta ??= por(lunetaDaLua(), local3('lua', [LN.x, 0, LN.z]), CASAS.lua.giro);
      luneta.visible = true;
    } else if (luneta) {
      luneta.visible = false;
    }
    const comLampiao = pertoLua && !jaCresceu(estado, 'lua');
    if (comLampiao) {
      const LP = PECAS.lua.lampiao;
      lampiao ??= por(lampiaoDaObra(), local3('lua', [LP.x, 0, LP.z]), CASAS.lua.giro);
      lampiao.userData.atualizar({ aceso: passoDaCasa(estado, 'lua') !== 'luz', t });
    }
    if (lampiao) lampiao.visible = comLampiao;
    const guia = painel?.especie === 'lua' ? painel.guia : null;
    if (guia) {
      guiaCeu ??= por(guiaDoCruzeiro(), { x: camera.x, y: 0, z: camera.z });
      guiaCeu.userData.atualizar({ ...guia, centro: camera });
    }
    if (guiaCeu) guiaCeu.visible = Boolean(guia);
    const mostrarArcos = Boolean(painel?.especie === 'lua' && painel.mostrarArcos);
    if (mostrarArcos) {
      arcosEstrelas ??= por(arcosDasEstrelas(), { x: camera.x, y: 0, z: camera.z });
      arcosEstrelas.visible = true;
      arcosEstrelas.userData.atualizar({ duracaoHoras: painel.duracaoHoras ?? 12, progresso: painel.progressoFoto ?? 1, centro: camera });
    } else if (arcosEstrelas) {
      arcosEstrelas.visible = false;
    }

    const pedido = noMundo && !estado.casaPedido && !estado.casaCena ? pedidoEsperando(estado) : null;
    if (pedido) {
      marca ??= por(marcaDoPedido(0.95), pedido);
      marca.position.set(pedido.x, pedido.y, pedido.z);
      marca.rotation.y = pedido.giro;
      marca.userData.atualizar?.(t);
    }
    if (marca) marca.visible = Boolean(pedido);
  }

  /** A câmera parada do brinquedo. `angulo`: o giro em volta da laje, em radianos. */
  function enquadrarPainel(camera, painel) {
    let cam;
    let mira;
    if (painel.especie === 'brasa') {
      const B = PECAS.brasa.bancada;
      cam = local3('brasa', [B.x + 1.9, 3.9, B.z + 6.6]);
      mira = local3('brasa', [B.x + 1.9, 1.5, B.z]);
    } else if (painel.especie === 'folha') {
      if (painel.parte === 'jardim') {
        const J = PECAS.folha.jardim;
        cam = local3('folha', [J.x + 2.4, 8.2, J.z + 9.4]);
        mira = local3('folha', [J.x + 2.4, -1.4, J.z - 0.6]);
      } else {
        const R = PECAS.folha.rampas;
        cam = local3('folha', [R.x + 1.35, 3.3, R.z + 5]);
        mira = local3('folha', [R.x + 1.35, 1.35, R.z]);
      }
    } else if (painel.especie === 'agua') {
      const L = PECAS.agua.latoes;
      cam = local3('agua', [L.x - 1.6, 1.9, L.z - 7]);
      mira = local3('agua', [L.x - 1.6, -3.4, L.z + 0.9]);
    } else if (painel.especie === 'cristal') {
      // Olha reto para o norte: o tabuleiro da mesa fica igual ao do painel e à bússola.
      const P = PECAS.cristal.pedestais;
      cam = local3('cristal', [P.x + 1.45, 5.3, P.z + 3.9]);
      mira = local3('cristal', [P.x + 1.45, 0.5, P.z - 0.1]);
    } else if (painel.especie === 'periscopio') {
      const PR = PECAS.cristal.periscopio;
      const ang = painel.angulo ?? 0;
      cam = local3('cristal', [PR.x, PERISCOPIO_ALTURA, PR.z]);
      mira = { x: cam.x + Math.sin(ang) * 90, y: cam.y - 8, z: cam.z + Math.cos(ang) * 90 };
    } else if (painel.especie === 'lua') {
      // Quase reto para o sul, um pouco à direita dele: o Cruzeiro e o ponto do sul ficam no lado livre da tela.
      cam = local3('lua', [3.4, 2.6, -0.3]);
      // Na comparação, reto para o sul: a seta do horizonte fica embaixo do S da bússola.
      const az = ((painel.paraOSul ? 180 : 198) * Math.PI) / 180;
      mira = { x: cam.x + Math.sin(az) * 100, y: cam.y + 23, z: cam.z - Math.cos(az) * 100 };
    } else {
      ({ cam, mira } = cameraDaLaje(painel.angulo));
    }
    camera.position.set(cam.x, cam.y, cam.z);
    camera.fov = 50;
    camera.updateProjectionMatrix();
    camera.lookAt(mira.x, mira.y, mira.z);
  }

  function quadroDaCena(tipo, t, especie, camera, { movimentoReduzido = false, linhas = [], ordem } = {}) {
    if (tipo === 'sete-luzes') {
      const q = quadroDasSeteLuzes(t, { movimentoReduzido });
      camera.position.set(q.cam.x, q.cam.y, q.cam.z);
      camera.fov = 52;
      camera.updateProjectionMatrix();
      camera.lookAt(q.mira.x, q.mira.y, q.mira.z);
      return {
        ...q,
        casaCena: { especie: q.pisca, t, pisca: q.pisca, acesas: q.acesas, acesa: true, jovens: q.jovens },
        fala: q.fala,
      };
    }
    if (tipo === 'luzes-sobem') {
      const q = quadroDasEstrelas(t, linhas.length, { ordem, movimentoReduzido });
      camera.position.set(q.cam.x, q.cam.y, q.cam.z);
      camera.fov = 58;
      camera.updateProjectionMatrix();
      camera.lookAt(q.mira.x, q.mira.y, q.mira.z);
      return {
        cam: q.cam,
        mira: q.mira,
        ela: q.ela,
        ceu: { pontos: q.pontos, linhas: linhas.slice(0, q.linhas) },
        casaCena: { especie: null, t, jovens: q.jovens },
        fala: null,
      };
    }
    if (tipo !== 'casa-cresce' || !PALCOS[especie]) return null;
    const q = quadroDeCrescer(especie, t);
    camera.position.set(q.cam.x, q.cam.y, q.cam.z);
    camera.fov = 50;
    camera.updateProjectionMatrix();
    camera.lookAt(q.mira.x, q.mira.y, q.mira.z);
    return {
      ...q,
      casaCena: { especie, t, corpo: q.corpo, acesa: q.acesa, jovem: q.jovem ? especie : null },
      fala: t >= T.fala ? HISTORIA_DAS_CASAS[especie].falas.pai : null,
    };
  }

  return {
    atualizar,
    enquadrarPainel,
    quadroDaCena,
    /** De frente para a casa, com o jovem ao lado: na câmera do jogo, os três cabem na tela. */
    lugarDelaNoFim(especie) {
      const p = local(especie, PALCOS[especie].fim);
      return { ...p, direcao: direcaoDe(giroPara(p, CASAS[especie])), modo: 'chao' };
    },
    duracaoDaCena: tipo => ({ 'casa-cresce': T.fim, 'sete-luzes': TEMPO_CENA_SETE_LUZES, 'luzes-sobem': TEMPO_CENA_ESTRELAS }[tipo] ?? null),
  };
}

// cena/ilha-parte3.js — os 7 filhotes e as peças da Parte 3 (“Os filhotes voam”), com estátua a mais de 16 m e cortes da 3.13.

import * as THREE from 'three';
import { ILHA_MISTERIOSA } from '../ilha-misteriosa.js';
import {
  ORDEM_DOS_FILHOTES, RAIO_DO_CIRCULO, SANTUARIO, aneisDaLicao, escolherCirculoDePouso,
  PRIMEIRO_PODER, lugarNoSantuario,
} from '../ilha-parte3.js';
import { POLEIROS_SANTUARIO } from '../amigos.js';
import { casas } from '../casas-ponte.js';
import { alturaDoTerreno } from '../mundo.js';
import {
  DURACAO_DA_CHEGADA, bandoNoV, estaDormindo, falanteFilhote, lugarDelaNaChegada, lugarDoFilhote,
  momentoDaFestaNaFila, obterParte3, ordemDaFila, parte3Aberta, passoDaViagem, posicoesNaPraiaParte3, quadroDaChegada, raioEfetivoCirculo, topoPalmeiraCochilo,
} from '../parte3.js';
import { aplicarPose } from './dragao.js';
import { estatuaDoDragao, montarDragao } from './dragao-pele.js';
import { anelDeVento, juntarComCores } from './pecas.js';
import { circuloDePouso, primeiroPoder, zzz } from './pecas-parte3.js';

export const DISTANCIA_ESTATUA_FILHOTE = 16;
/**
 * Na escola, em voo, a fila é desenhada 2,4 m à esquerda do caminho dela (e 0,6 m abaixo). A câmera fica
 * uns 16 m atrás e à direita: sem o desvio, os primeiros filhotes ficavam entre a câmera e o dragão dela e
 * tampavam a tela (revisão da 3B). Só o desenho muda: a fila de `bando.js` continua no rastro, e 2,4 m
 * ainda passa por dentro dos anéis (raio 5,5 m).
 */
export const DESVIO_DA_FILA = Object.freeze({ lado: 2.4, baixo: 0.6, tempo: 0.6 });
const DISTANCIA_VISIVEL = 350;
const chao = (x, z) => Math.max(0, alturaDoTerreno(x, z));
const arred1 = v => Math.round(v * 10) / 10;

function descartarGrupo(grupo) {
  if (!grupo) return;
  grupo.traverse((o) => {
    if (o.isMesh || o.isSprite) {
      o.geometry?.dispose?.();
      if (Array.isArray(o.material)) o.material.forEach(m => m.dispose?.());
      else o.material?.dispose?.();
    }
  });
}

const CORES_DOS_FOGOS = Object.freeze(Object.fromEntries(
  Object.entries(PRIMEIRO_PODER).map(([esp, p]) => [esp, p.cor]),
));

/**
 * O passeio da câmera na festa, na ordem da fila (no formato do `PASSEIO_FESTIVAL` de camera.js):
 * `[tempo, ângulo, raio, altura, raio da mira, ângulo da mira, altura da mira]`, em volta do Ninho.
 * De dentro da roda, ela olha de frente o filhote da vez e o pai ou a mãe dele (a câmera da R3), com os
 * fogos por trás, e no fim se afasta para mostrar os 14 dragões.
 */
const DESVIO_DA_CAMERA = Object.freeze({ brasa: 20, nuvem: -10, folha: -16, agua: -14, cristal: 10, gelo: -14, lua: 34 });
/** O arbusto na frente do Luar pede a câmera mais alta. */
const ALTURA_DA_CAMERA = Object.freeze({ lua: 7.4 });
export function roteiroDaFesta(ordem = ORDEM_DOS_FILHOTES) {
  const yS = chao(SANTUARIO.x, SANTUARIO.z);
  const perto = (a, antes) => a + Math.round((antes - a) / 360) * 360;
  let angC = -55;
  let angM = 0;
  const quadros = [[0, -75, 46, 22, 0, 0, 7], [3.4, -55, 38, 16, 0, 0, 7]];
  ordem.forEach((esp, i) => {
    const pol = POLEIROS_SANTUARIO[esp];
    const L = lugarNoSantuario(esp);
    const y = chao(L.x, L.z) - yS;
    angC = perto(pol.angulo + DESVIO_DA_CAMERA[esp], angC);
    angM = perto(pol.angulo + 5, i === 0 ? angC : angM);
    const alto = y + (ALTURA_DA_CAMERA[esp] ?? 3.8);
    quadros.push([7 + i * 4, angC, 12.8, alto, 23, angM, y + 3.8], [9.2 + i * 4, angC, 13.6, alto, 23, angM, y + 3.8]);
  });
  quadros.push([36.4, angC + 40, 38, 13, 0, angM, 12], [42, angC + 85, 45, 17, 0, angM, 15]);
  return {
    quadros,
    fov: 62,
    /** Com movimento reduzido: um quadro parado por ato. */
    parado(tempo) {
      const m = momentoDaFestaNaFila(tempo, ordem);
      if (m.ato === 'abertura') return 0;
      return m.ato === 'final' ? quadros.length - 1 : 2 + ordem.indexOf(m.especie) * 2;
    },
  };
}

export function criarIlhaParte3Cena(cena, { qualidade = 'normal' } = {}) {
  let modoQualidade = qualidade;
  const modelos = new Map();
  const guardados = new Map(); // `especie:idade` → modelo e estátuas; `modelos` e as estátuas apontam para o da vez
  const estatuasSentado = new Map();
  const estatuasVoando = new Map();
  const estatuasFeliz = new Map();
  const posFilhotesAtuais = {};
  const posTmp = new THREE.Vector3();

  let circuloMesh = null;
  let circuloInfo = null; // { x, z, raio }
  let animCrescimento = null;
  let circuloAnimGrupo = null;

  let grupoAneis = null;
  let anelDourado = null;
  const aneisBrancos = [];
  let grupoZzz = null;
  let cenaOverride = null; // onde cada filhote está durante uma cena (abertura, chegada)
  const viagens = {}; // onde cada um está depois da festa (voa entre o Santuário e a ilha)
  const felizAte = new Map();
  const poderes = new Map(); // o primeiro poder de cada um, preso na boca
  let ultimoT = 0;
  const desvioFila = {}; // 0..1 por espécie: quanto do DESVIO_DA_FILA está aplicado agora

  /** O modelo inteiro e as 3 estátuas de um filhote ou, na Parte 4, do jovem que ele virou. Cada um é montado uma vez. */
  function garantirFilhote(especie, idade = 0) {
    const pronto = guardados.get(`${especie}:${idade}`);
    if (pronto) {
      if (modelos.get(especie) !== pronto.d) {
        for (const o of [modelos.get(especie)?.raiz, estatuasSentado.get(especie), estatuasVoando.get(especie), estatuasFeliz.get(especie)]) if (o) o.visible = false;
        modelos.set(especie, pronto.d);
        estatuasSentado.set(especie, pronto.estS);
        estatuasVoando.set(especie, pronto.estV);
        estatuasFeliz.set(especie, pronto.estF);
        poderes.delete(especie);
      }
      return;
    }
    for (const o of [modelos.get(especie)?.raiz, estatuasSentado.get(especie), estatuasVoando.get(especie), estatuasFeliz.get(especie)]) if (o) o.visible = false;
    poderes.delete(especie);
    const d = montarDragao({ especie, idade });
    d.raiz.visible = false;
    cena.add(d.raiz);
    modelos.set(especie, d);

    aplicarPose(d, 'sentado', 2);
    const estS = estatuaDoDragao(d);
    estS.visible = false;
    for (const m of estS.children) m.receiveShadow = false;
    cena.add(estS);
    estatuasSentado.set(especie, estS);

    aplicarPose(d, 'voando', 0.4);
    const estV = estatuaDoDragao(d);
    estV.visible = false;
    for (const m of estV.children) m.receiveShadow = false;
    cena.add(estV);
    estatuasVoando.set(especie, estV);

    aplicarPose(d, 'feliz', 0.4);
    const estF = estatuaDoDragao(d);
    estF.visible = false;
    for (const m of estF.children) m.receiveShadow = false;
    cena.add(estF);
    estatuasFeliz.set(especie, estF);
    guardados.set(`${especie}:${idade}`, { d, estS, estV, estF });
  }

  function garantirAneis() {
    if (grupoAneis) return;
    grupoAneis = new THREE.Group();
    anelDourado = juntarComCores(anelDeVento(5.5, true), { sombra: false });
    anelDourado.visible = false;
    grupoAneis.add(anelDourado);
    for (let i = 0; i < 6; i += 1) {
      const m = juntarComCores(anelDeVento(5.5, false), { sombra: false });
      m.visible = false;
      grupoAneis.add(m);
      aneisBrancos.push(m);
    }
    cena.add(grupoAneis);
  }

  function garantirZzz() {
    if (grupoZzz) return grupoZzz;
    grupoZzz = zzz();
    grupoZzz.visible = false;
    cena.add(grupoZzz);
    return grupoZzz;
  }

  /** O primeiro poder na boca do filhote inteiro. Sem a luz pontual da peça da lua (custa caro acender). */
  function mostrarPoder(especie, ligado, tempo) {
    let p = poderes.get(especie);
    if (!ligado) {
      if (p) p.visible = false;
      return;
    }
    if (!p) {
      p = primeiroPoder(especie, 0.97);
      p.children.filter(o => o.isLight).forEach(o => p.remove(o));
      const d = modelos.get(especie);
      if (d.partes?.boca) d.partes.boca.add(p);
      else {
        p.position.set(0, 0.9, 0.5);
        d.raiz.add(p);
      }
      poderes.set(especie, p);
    }
    p.visible = true;
    p.rotation.z = tempo * 1.4;
    p.scale.setScalar(1 + Math.sin(tempo * 7) * 0.12);
  }

  function comemorarFilhote(especie, duracao = 2.5) {
    felizAte.set(especie, ultimoT + duracao);
  }

  function limparCirculo() {
    if (circuloMesh) {
      cena.remove(circuloMesh);
      descartarGrupo(circuloMesh);
      circuloMesh = null;
    }
    if (circuloAnimGrupo) {
      cena.remove(circuloAnimGrupo);
      descartarGrupo(circuloAnimGrupo);
      circuloAnimGrupo = null;
    }
    circuloInfo = null;
    animCrescimento = null;
  }

  function construirCirculoMesclado(circulo, raio) {
    const cx = circulo.x;
    const cz = circulo.z;
    const yC = chao(cx, cz);
    const ladoDoMar = Math.atan2(cx - ILHA_MISTERIOSA.x, cz - ILHA_MISTERIOSA.z);
    const relevo = (dx, dz) => chao(cx + dx, cz + dz) - yC;
    const raw = circuloDePouso({ raio, relevo, ladoDoMar });
    const mesh = juntarComCores(raw, { sombra: false });
    mesh.position.set(cx, yC, cz);
    descartarGrupo(raw);
    cena.add(mesh);
    circuloMesh = mesh;
    circuloInfo = { x: arred1(cx), z: arred1(cz), raio };
  }

  function iniciarAnimacaoCrescimento(circulo, de, para) {
    if (circuloMesh) {
      cena.remove(circuloMesh);
      descartarGrupo(circuloMesh);
      circuloMesh = null;
    }
    const cx = circulo.x;
    const cz = circulo.z;
    const yC = chao(cx, cz);
    const ladoDoMar = Math.atan2(cx - ILHA_MISTERIOSA.x, cz - ILHA_MISTERIOSA.z);
    const relevo = (dx, dz) => chao(cx + dx, cz + dz) - yC;
    const raw = circuloDePouso({ raio: de, relevo, ladoDoMar });
    raw.position.set(cx, yC, cz);
    const itens = raw.children.map((child, idx) => ({
      child,
      ehDisco: idx === 0,
      baseX: child.position.x,
      baseZ: child.position.z,
      distBase: Math.hypot(child.position.x, child.position.z),
    }));
    cena.add(raw);
    circuloAnimGrupo = raw;
    circuloInfo = { x: arred1(cx), z: arred1(cz), raio: para };
    animCrescimento = { t: 0, duracao: 1.0, de, para, cx, cz, yC, itens };
  }

  function atualizarCirculo(visivel, circulo, nivel, cresceu, dt) {
    if (!visivel) {
      if (circuloMesh) circuloMesh.visible = false;
      if (circuloAnimGrupo) circuloAnimGrupo.visible = false;
      return;
    }
    const raioAlvo = raioEfetivoCirculo(nivel, cresceu);
    const cx = arred1(circulo.x);
    const cz = arred1(circulo.z);

    if (animCrescimento) {
      animCrescimento.t += Math.max(0, dt || 0.016);
      const u = Math.min(1, animCrescimento.t / animCrescimento.duracao);
      const rAtual = animCrescimento.de + (animCrescimento.para - animCrescimento.de) * u;
      const escalaDisco = rAtual / animCrescimento.de;
      for (const item of animCrescimento.itens) {
        if (item.ehDisco) {
          item.child.scale.set(escalaDisco, 1, escalaDisco);
        } else if (item.distBase > 1.8) {
          const fator = (item.distBase + (rAtual - animCrescimento.de)) / item.distBase;
          const nx = item.baseX * fator;
          const nz = item.baseZ * fator;
          item.child.position.x = nx;
          item.child.position.z = nz;
        }
      }
      if (circuloAnimGrupo) circuloAnimGrupo.visible = true;
      if (u >= 1) {
        cena.remove(circuloAnimGrupo);
        descartarGrupo(circuloAnimGrupo);
        circuloAnimGrupo = null;
        animCrescimento = null;
        construirCirculoMesclado(circulo, raioAlvo);
      }
      return;
    }

    if (
      circuloInfo
      && circuloInfo.x === cx
      && circuloInfo.z === cz
      && circuloInfo.raio === RAIO_DO_CIRCULO.desafio
      && raioAlvo === RAIO_DO_CIRCULO.aventura
    ) {
      iniciarAnimacaoCrescimento(circulo, RAIO_DO_CIRCULO.desafio, RAIO_DO_CIRCULO.aventura);
      return;
    }

    if (!circuloInfo || circuloInfo.x !== cx || circuloInfo.z !== cz || circuloInfo.raio !== raioAlvo) {
      limparCirculo();
      construirCirculoMesclado(circulo, raioAlvo);
    }
    if (circuloMesh) circuloMesh.visible = true;
  }

  function atualizarAneis(etapa, p3, nivel, circulo) {
    if (etapa !== 'escola' || !p3.emAula) {
      if (grupoAneis) {
        anelDourado.visible = false;
        aneisBrancos.forEach((m) => { m.visible = false; });
      }
      return;
    }
    garantirAneis();
    anelDourado.visible = false;
    aneisBrancos.forEach((m) => { m.visible = false; });

    const aneis = aneisDaLicao(p3.licao, nivel, chao, circulo);
    // Só aparecem os que faltam: o próximo, dourado, e os seguintes, brancos. O anel passado some
    // (branco, ele parecia um anel que ela ainda não tinha achado).
    let usadosBrancos = 0;
    aneis.forEach((a, i) => {
      if (i < p3.anel) return;
      let malha = null;
      if (i === p3.anel) {
        malha = anelDourado;
      } else if (usadosBrancos < aneisBrancos.length) {
        malha = aneisBrancos[usadosBrancos];
        usadosBrancos += 1;
      }
      if (!malha) return;
      malha.position.set(a.x, a.y, a.z);
      malha.rotation.set(0, a.giro, 0);
      malha.visible = true;
    });
  }

  function esconderTodos() {
    for (const d of modelos.values()) d.raiz.visible = false;
    for (const e of estatuasSentado.values()) e.visible = false;
    for (const e of estatuasVoando.values()) e.visible = false;
    for (const e of estatuasFeliz.values()) e.visible = false;
    for (const esp of ORDEM_DOS_FILHOTES) delete posFilhotesAtuais[esp];
    if (circuloMesh) circuloMesh.visible = false;
    if (circuloAnimGrupo) circuloAnimGrupo.visible = false;
    if (anelDourado) anelDourado.visible = false;
    aneisBrancos.forEach((m) => { m.visible = false; });
    if (grupoZzz) grupoZzz.visible = false;
  }

  function duracaoDaCena(tipo) {
    return { 'p3-abertura': 8, 'p3-chegada': DURACAO_DA_CHEGADA }[tipo] ?? null;
  }

  /** A chegada ao Santuário: a câmera da R3 (a 46 m, olhando a roda inteira), girando devagar. */
  function quadroDaCenaDaChegada(tempo, estado, camera) {
    const inicio = (estado?.bandoParte3 ?? bandoNoV(estado)).filhotes;
    const { filhotes, recebendo } = quadroDaChegada(tempo, inicio, ordemDaFila(estado?.ilhaNova));
    cenaOverride = filhotes;
    const yC = chao(SANTUARIO.x, SANTUARIO.z);
    const u = Math.min(1, Math.max(0, tempo / DURACAO_DA_CHEGADA));
    const graus = estado?.opcoes?.movimentoReduzido ? 110 : 98 + 24 * u;
    const ang = (graus * Math.PI) / 180;
    const cx = SANTUARIO.x + Math.cos(ang) * 46;
    const cz = SANTUARIO.z + Math.sin(ang) * 46;
    camera.position.set(cx, Math.max(chao(cx, cz) + 4, yC + 17), cz);
    camera.fov = 55;
    camera.updateProjectionMatrix();
    camera.lookAt(SANTUARIO.x, yC + 1, SANTUARIO.z - 4);
    return { fala: null, adultos: true, felizes: recebendo, ela: lugarDelaNaChegada(estado.posicao, tempo) };
  }

  function quadroDaCena(tipo, _t, tempo, estado, camera) {
    if (tipo === 'p3-chegada') return quadroDaCenaDaChegada(tempo, estado, camera);
    if (tipo !== 'p3-abertura') return null;
    const il = estado?.ilhaNova;
    const p3 = obterParte3(il);
    const circulo = p3.circulo ?? escolherCirculoDePouso(il?.mudas ?? [], estado?.nivel ?? 'aventura');
    const ordem = ordemDaFila(il);
    const posPraia = posicoesNaPraiaParte3(circulo, ordem);

    const dxMar = circulo.x - ILHA_MISTERIOSA.x;
    const dzMar = circulo.z - ILHA_MISTERIOSA.z;
    const norm = Math.hypot(dxMar, dzMar) || 1;
    const ux = dxMar / norm;
    const uz = dzMar / norm;
    const tx = -uz;
    const tz = ux;

    const camX = circulo.x + ux * 15 - tx * 6;
    const camZ = circulo.z + uz * 15 - tz * 6;
    const yC = chao(circulo.x, circulo.z);
    camera.position.set(camX, Math.max(chao(camX, camZ) + 2, yC + 6.5), camZ);
    camera.fov = 52;
    camera.updateProjectionMatrix();
    camera.lookAt(circulo.x - ux * 4, yC + 1.5, circulo.z - uz * 4);

    const espCaiu = ordem[0];
    const override = {};
    for (const esp of ordem) {
      const pp = posPraia[esp];
      if (!pp) continue;
      if (esp === espCaiu) {
        if (tempo >= 1.2 && tempo < 2.8) {
          const u = (tempo - 1.2) / 1.6;
          override[esp] = {
            ...pp,
            y: pp.y + Math.sin(u * Math.PI) * 1.8,
            pose: 'voando',
          };
        } else if (tempo >= 2.8) {
          const quique = tempo < 3.3 ? Math.sin(((tempo - 2.8) / 0.5) * Math.PI) * 0.25 : 0;
          override[esp] = { ...pp, y: pp.y + quique, pose: 'sentado' };
        } else {
          override[esp] = { ...pp, pose: 'feliz' };
        }
      } else {
        override[esp] = { ...pp, pose: 'feliz' };
      }
    }
    cenaOverride = override;

    return {
      fala: tempo >= 3.0
        ? {
          texto: 'Ai! Caí sentado! Hahaha!',
          falante: falanteFilhote(il, espCaiu),
          duracao: 4.5,
          chave: 'p3-abertura-caiu',
        }
        : null,
    };
  }

  function encerrarCenas() {
    cenaOverride = null;
  }

  function atualizar(t, estado, posCam, {
    movimentoReduzido = false,
    bando = null,
    tempoFesta = null,
    forcarEstatuaVoo = false,
    dt = 0.016,
  } = {}) {
    const il = estado?.ilhaNova;
    if (!parte3Aberta(il)) {
      esconderTodos();
      return;
    }

    const p3 = obterParte3(il);
    const etapa = p3.etapa;
    const nivel = estado?.nivel ?? 'aventura';
    const pJog = estado?.posicao ?? { x: 0, y: 0, z: 0 };
    const tempoAnim = movimentoReduzido ? 1.2 : t;
    const circulo = p3.circulo ?? escolherCirculoDePouso(il.mudas ?? [], nivel);
    const posPraia = (etapa === 'abertura' || etapa === 'escola')
      ? posicoesNaPraiaParte3(circulo, ordemDaFila(il))
      : null;
    const momFesta = etapa === 'festa' ? momentoDaFestaNaFila(tempoFesta ?? 0, ordemDaFila(il)) : null;
    ultimoT = t;

    atualizarCirculo(etapa === 'abertura' || etapa === 'escola', circulo, nivel, p3.cresceu, dt);
    atualizarAneis(etapa, p3, nivel, circulo);

    const luaCochilandoEscola = etapa === 'escola'
      && p3.emAula
      && p3.licao === 3
      && Boolean(p3.dados?.luaDormindo)
      && !p3.dados?.luaAcordou;

    const visiveis = [];
    let maisPertoVooIdx = -1;
    let menorDistVoo = Infinity;
    let luaZzzPos = null;

    for (let idx = 0; idx < ORDEM_DOS_FILHOTES.length; idx += 1) {
      const esp = ORDEM_DOS_FILHOTES[idx];
      if (!il.filhotes?.[esp]) continue;
      garantirFilhote(esp, casas()?.idadeDoDono?.(estado, esp) ?? 0);

      let px;
      let py;
      let pz;
      let rotY;
      let pose = 'sentado';
      let dorme = false;

      const ov = cenaOverride?.[esp];
      const doBando = bando?.filhotes?.[esp];
      if (ov) {
        px = ov.x;
        py = ov.y;
        pz = ov.z;
        rotY = ov.giro;
        pose = ov.pose;
      } else if (doBando) {
        px = doBando.x;
        py = doBando.y;
        pz = doBando.z;
        rotY = doBando.giro ?? 0;
        pose = doBando.pose ?? 'voando';
        const naFila = etapa === 'escola' && p3.emAula && pJog.modo === 'voo'
          && !p3.dados?.pousandoNoCirculo && !p3.dados?.pousandoNaIlha
          && (pose === 'voando' || pose === 'planando')
          && !(luaCochilandoEscola && esp === 'lua');
        const alvoDesvio = naFila ? 1 : 0;
        const atualDesvio = desvioFila[esp] ?? alvoDesvio;
        desvioFila[esp] = dt > 0
          ? atualDesvio + (alvoDesvio - atualDesvio) * (1 - Math.exp(-dt / DESVIO_DA_FILA.tempo))
          : alvoDesvio;
        const k = desvioFila[esp];
        if (k > 0.001) {
          // esquerda de quem olha para (sin giro, cos giro) é (cos giro, −sin giro)
          const ex = Math.cos(rotY);
          const ez = -Math.sin(rotY);
          px += ex * DESVIO_DA_FILA.lado * k;
          pz += ez * DESVIO_DA_FILA.lado * k;
          py = Math.max(chao(px, pz) + 1.2, py - DESVIO_DA_FILA.baixo * k);
        }
        if (luaCochilandoEscola && esp === 'lua' && pose === 'sentado') {
          dorme = true;
          luaZzzPos = { x: px, y: py, z: pz };
        }
      } else if (casas()?.corpoDoDono?.(estado, esp)) {
        // Parte 4: indo para a casa com ela, fazendo um pedido ou crescendo. Na volta, ele sai daqui.
        ({ x: px, y: py, z: pz, giro: rotY, pose } = casas().corpoDoDono(estado, esp));
        if (pose === 'parado' && (felizAte.get(esp) ?? -1) > t) pose = 'feliz';
        viagens[esp] = { x: px, y: py, z: pz, giro: rotY, noAr: pose === 'voando' || pose === 'planando' };
      } else if (estado.passeioParte3?.amigoId === esp) {
        // Passeando com ela (3.10): as regras são as da companhia. Na volta, ele sai voando daqui.
        const f = estado.passeioParte3;
        ({ x: px, y: py, z: pz, giro: rotY, pose } = f);
        if (pose === 'parado' && (felizAte.get(esp) ?? -1) > t) pose = 'feliz';
        viagens[esp] = { x: px, y: py, z: pz, giro: rotY, noAr: true };
      } else if (posPraia?.[esp]) {
        const pp = posPraia[esp];
        px = pp.x;
        py = pp.y;
        pz = pp.z;
        rotY = pp.giro;
        pose = etapa === 'abertura' ? 'feliz' : 'sentado';
      } else {
        const L = etapa === 'fim' || etapa === 'esperar-noite' ? lugarDoFilhote(estado, esp) : null;
        if (L) {
          viagens[esp] = passoDaViagem(viagens[esp], L, dt, posCam);
          ({ x: px, y: py, z: pz } = viagens[esp]);
        } else {
          delete viagens[esp];
          const S = lugarNoSantuario(esp);
          px = S.x;
          pz = S.z;
          py = chao(px, pz);
        }
        const meio = L?.visita ? ILHA_MISTERIOSA : SANTUARIO;
        rotY = L?.visita ? Math.atan2(px - meio.x, pz - meio.z) : Math.atan2(meio.x - px, meio.z - pz);
        if (etapa === 'festa') {
          pose = momFesta?.ato === 'filhote' && momFesta.especie === esp ? 'soprando' : 'feliz';
        } else if (etapa === 'chegada') {
          pose = 'feliz';
        } else if (viagens[esp]?.noAr) {
          pose = 'voando';
          rotY = viagens[esp].giro;
        } else {
          dorme = estaDormindo(estado, esp);
          const feliz = (felizAte.get(esp) ?? -1) > t;
          if (Number.isFinite(L?.giro)) rotY = L.giro;
          if (!dorme && Math.hypot(pJog.x - px, pJog.z - pz) <= 12) rotY = Math.atan2(pJog.x - px, pJog.z - pz);
          if (feliz) {
            pose = 'feliz';
            dorme = false;
          } else pose = L?.visita && esp === 'agua' ? 'planando' : 'sentado';
        }
      }

      const viajando = Boolean(viagens[esp]?.noAr);
      posFilhotesAtuais[esp] = { x: px, y: py, z: pz, noAr: viajando };
      const distCam = posCam ? posTmp.set(px, py, pz).distanceTo(posCam) : 0;
      const noAr = pose === 'voando' || pose === 'planando';
      if (noAr && distCam <= DISTANCIA_ESTATUA_FILHOTE && distCam < menorDistVoo) {
        menorDistVoo = distCam;
        maisPertoVooIdx = idx;
      }
      visiveis.push({ esp, idx, px, py, pz, rotY, pose, dorme, noAr, distCam });
    }

    if (luaCochilandoEscola && luaZzzPos) {
      const z = garantirZzz();
      const flutuacao = movimentoReduzido ? 0 : Math.sin(tempoAnim * 2) * 0.08;
      z.position.set(luaZzzPos.x + 0.3, luaZzzPos.y + 1.5 + flutuacao, luaZzzPos.z);
      z.visible = true;
    } else if (grupoZzz) {
      grupoZzz.visible = false;
    }

    for (const item of visiveis) {
      const { esp, idx, px, py, pz, rotY, pose, dorme, noAr, distCam } = item;
      const md = modelos.get(esp);
      const estS = estatuasSentado.get(esp);
      const estV = estatuasVoando.get(esp);
      const estF = estatuasFeliz.get(esp);

      if (distCam > DISTANCIA_VISIVEL) {
        md.raiz.visible = false;
        estS.visible = false;
        estV.visible = false;
        estF.visible = false;
        continue;
      }

      let usarInteiro = false;
      let sombra = false;
      if (etapa === 'festa') {
        usarInteiro = modoQualidade !== 'leve' && momFesta?.ato === 'filhote' && momFesta.especie === esp;
        sombra = false;
      } else if (noAr) {
        usarInteiro = !forcarEstatuaVoo && etapa !== 'grande-voo' && modoQualidade !== 'leve' && idx === maisPertoVooIdx;
        sombra = false;
      } else {
        const limiteDist = dorme && luaCochilandoEscola ? 28 : DISTANCIA_ESTATUA_FILHOTE;
        usarInteiro = modoQualidade !== 'leve' && distCam <= limiteDist;
        sombra = etapa !== 'abertura' && etapa !== 'escola'
          && modoQualidade === 'bonito' && distCam <= DISTANCIA_ESTATUA_FILHOTE;
      }

      if (etapa === 'festa' || pose === 'soprando' || poderes.has(esp)) {
        mostrarPoder(esp, usarInteiro && (pose === 'soprando' || (felizAte.get(esp) ?? -1) > t), tempoAnim);
      }
      if (usarInteiro) {
        estS.visible = false;
        estV.visible = false;
        estF.visible = false;
        md.raiz.visible = true;
        if (md.raiz.userData.castShadow !== sombra) {
          md.raiz.userData.castShadow = sombra;
          md.raiz.traverse((o) => { if (o.isMesh) o.castShadow = sombra; });
        }
        md.raiz.position.set(px, py, pz);
        md.raiz.rotation.y = rotY;
        md.raiz.scale.setScalar(casas()?.corpoDoDono?.(estado, esp)?.escala ?? 1);
        aplicarPose(md, pose, tempoAnim + idx * 0.37, {
          noAr,
          planando: pose === 'planando',
          andando: pose === 'andando',
        });
        if (dorme) {
          md.partes.cabeca.rotation.x += 0.35;
          for (const o of md.partes.olhos) o.scale.y = 0.12;
        }
      } else {
        md.raiz.visible = false;
        const estAtiva = etapa === 'festa' ? estF : (noAr ? estV : estS);
        if (estS !== estAtiva) estS.visible = false;
        if (estV !== estAtiva) estV.visible = false;
        if (estF !== estAtiva) estF.visible = false;
        estAtiva.visible = true;
        for (const m of estAtiva.children) m.castShadow = false;
        estAtiva.position.set(px, py, pz);
        if (etapa === 'festa') {
          estAtiva.rotation.set(0, rotY, 0);
          if (!movimentoReduzido) estAtiva.position.y = py + Math.abs(Math.sin(tempoAnim * 4.5 + idx * 0.9)) * 0.4;
          estAtiva.scale.y = 1 + Math.sin(tempoAnim * 6 + idx) * 0.04;
        } else if (noAr) {
          estAtiva.rotation.set(0, rotY, Math.sin(tempoAnim * 3 + idx) * 0.06);
          estAtiva.scale.y = 1;
        } else {
          estAtiva.rotation.set(0, rotY, 0);
          estAtiva.scale.y = 1;
        }
      }
    }
  }

  /** Monta o jovem antes da cena de crescer: feito no meio dela, dava um tranco. */
  function prepararJovem(especie) {
    garantirFilhote(especie, 0.5);
    garantirFilhote(especie, 0);
  }

  function aplicarQualidade(q) {
    modoQualidade = q;
  }

  function descartar() {
    for (const g of guardados.values()) cena.remove(g.d.raiz, g.estS, g.estV, g.estF);
    limparCirculo();
    if (grupoAneis) {
      cena.remove(grupoAneis);
      descartarGrupo(grupoAneis);
      grupoAneis = null;
      anelDourado = null;
      aneisBrancos.length = 0;
    }
    if (grupoZzz) {
      cena.remove(grupoZzz);
      descartarGrupo(grupoZzz);
      grupoZzz = null;
    }
  }

  return {
    atualizar,
    duracaoDaCena,
    quadroDaCena,
    encerrarCenas,
    comemorarFilhote,
    prepararJovem,
    roteiroDaFesta,
    coresDosFogos: () => CORES_DOS_FOGOS,
    posicoesFilhotes: () => posFilhotesAtuais,
    topoPalmeiraCochilo,
    aplicarQualidade,
    descartar,
  };
}

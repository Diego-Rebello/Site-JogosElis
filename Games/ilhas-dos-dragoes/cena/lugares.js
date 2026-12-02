import * as THREE from 'three';
import {
  CORRENTE_DE_AR, ILHAS, ILHAS_DO_CEU, LUGARES, RIOS, alturaDoTerreno, noChao,
} from '../mundo.js';
import { ALTURA_PEDRA_DA_FOCA, BICHO_POR_ID } from '../bichos.js';
import { criarBau } from './enfeites.js';
import * as P from './pecas.js';
import { criarGeleira, criarRiacho } from './rios.js';
import { ENTRADA_POR_ID } from '../dados.js';
import { marcoQuePisca } from '../pistas.js';
import {
  BAU_ARMARIO, CRISTAIS_CANTANTES, GIRO_DO_BAU, IPES, PEDRAS_DA_FOCA,
} from '../obstaculos.js';

function criarBraseiros(acesosIniciais = 0) {
  const g = new THREE.Group();
  const base = LUGARES.find(l => l.id === 'braseiros');
  const yBase = alturaDoTerreno(base.x, base.z);
  const basesGrupo = new THREE.Group();
  const fogos = [];
  const posicoes = [];

  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.sin(a) * 10;
    const z = -Math.cos(a) * 10;
    const aceso = i < acesosIniciais;
    const b = P.braseiro(false);
    const yLocal = alturaDoTerreno(base.x + x, base.z + z) - yBase;
    b.position.set(x, yLocal, z);
    basesGrupo.add(b);

    const fogo = P.juntarComCores(P.fogo(1), { sombra: false });
    fogo.position.set(x, yLocal, z);
    fogo.visible = aceso;
    if (aceso && acesosIniciais > 0) {
      const luzFixa = new THREE.PointLight(0xff8a2a, 60, 18, 1.6);
      luzFixa.position.y = 4;
      fogo.add(luzFixa);
    }
    g.add(fogo);
    fogos.push(fogo);
    posicoes.push({ x, y: yLocal, z });
  }
  g.add(P.juntarComCores(basesGrupo));

  let luzDinamica = null;
  if (acesosIniciais === 0) {
    luzDinamica = new THREE.PointLight(0xff8a2a, 0, 32, 1.5);
    luzDinamica.position.set(0, 4.5, 0);
    g.add(luzDinamica);
  }

  const anelDica = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 2.2, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffcf4d,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  anelDica.rotation.x = -Math.PI / 2;
  anelDica.visible = false;
  g.add(anelDica);

  g.userData.fogos = fogos;
  g.userData.posicoes = posicoes;
  g.userData.luzDinamica = luzDinamica;
  g.userData.anelDica = anelDica;
  g.userData.acesosIniciais = acesosIniciais;
  return g;
}

function criarCristaisCantantes() {
  const g = new THREE.Group();
  const { cristalRosa, cristalAzul, cristalLilas } = P.COR;
  const cores = [cristalRosa, cristalAzul, cristalLilas, cristalAzul, cristalRosa];
  for (const [i, [x, z, e]] of CRISTAIS_CANTANTES.entries()) {
    const cor = cores[i];
    const c = P.cristais(cor);
    c.position.set(x, 0, z);
    c.scale.setScalar(e);
    g.add(c);
  }
  return P.juntar(g);
}

function criarRelogioDinamico() {
  const g = new THREE.Group();
  const bruto = P.relogioDeSol();
  const filhos = [...bruto.children];

  const base = new THREE.Group();
  for (let i = 0; i < 3; i += 1) {
    if (filhos[i]) base.add(filhos[i]);
  }
  g.add(P.juntar(base));

  const marcos = [];
  for (let i = 3; i < filhos.length; i += 1) {
    const m = filhos[i];
    m.material = new THREE.MeshStandardMaterial({
      color: 0x8f8676,
      roughness: 0.75,
    });
    g.add(m);
    marcos.push(m);
  }

  // Linha escura da sombra do gnômon (calculada pela direção do Sol em atualizarRelogio)
  const geoSombra = new THREE.BoxGeometry(0.28, 0.04, 1);
  geoSombra.translate(0, 0, 0.5); // pivô na base do gnômon, estende para +Z local
  const matSombra = new THREE.MeshBasicMaterial({
    color: 0x2a231c,
    transparent: true,
    opacity: 0.72,
  });
  const linhaSombra = new THREE.Mesh(geoSombra, matSombra);
  linhaSombra.position.set(0, 0.53, 0);
  linhaSombra.visible = false;
  g.add(linhaSombra);

  g.userData.marcos = marcos;
  g.userData.linhaSombra = linhaSombra;
  return g;
}

/**
 * Cria todos os lugares fixos do arquipélago, a lava do vulcão, as 5 ilhas do céu e a corrente de ar.
 */
export function criarLugares(cena, { braseirosAcesos = 0 } = {}) {
  const objetos = {};
  const gruposPorLocal = [];
  const mirantesPorIlha = {};
  let relogioObj = null;

  for (const lugar of LUGARES) {
    const l = noChao(lugar);
    let obj;
    switch (l.tipo) {
      case 'ninho': {
        obj = new THREE.Group();
        const baseNinho = P.juntar(P.ninho({ comOvo: false }));
        obj.add(baseNinho);
        const ovo = P.juntar(P.ovo());
        ovo.name = 'ovo';
        ovo.position.y = 0.45;
        ovo.scale.setScalar(1.35);
        ovo.rotation.z = 0.12;
        obj.add(ovo);
        obj.userData.ovo = ovo;
        break;
      }
      case 'campo':
      case 'cratera':
      case 'geleira': // a língua de gelo entra abaixo, em coordenadas do mundo
        obj = new THREE.Group();
        break;
      case 'relogio':
        obj = criarRelogioDinamico();
        relogioObj = obj;
        break;
      case 'coruja':
        obj = P.juntar(P.casaDaCoruja());
        obj.rotation.y = Math.PI * 0.95;
        break;
      case 'mirante': {
        const bruto = P.mirante();
        const cristal = bruto.getObjectByName('cristal-farol');
        if (cristal) bruto.remove(cristal);
        obj = P.juntar(bruto);
        if (cristal) {
          cristal.material = cristal.material.clone();
          cristal.material.emissiveIntensity = 0.12;
          obj.add(cristal);
          obj.userData.cristalFarol = cristal;
        }
        mirantesPorIlha[l.ilha] = obj;
        break;
      }
      case 'braseiros':
        obj = criarBraseiros(braseirosAcesos);
        break;
      case 'cristais':
        obj = criarCristaisCantantes();
        break;
      case 'circulo-cogumelos':
        obj = P.juntar(P.circuloDeCogumelos());
        break;
      case 'arvore-oca':
        obj = P.juntar(P.arvoreOca());
        break;
      case 'lago-congelado':
        obj = P.juntar(P.lagoCongelado());
        break;
      case 'gruta-fria':
        obj = P.juntar(P.grutaFria());
        break;
      case 'recife':
        obj = P.juntar(P.recifeMarco((dx, dz) => alturaDoTerreno(l.x + dx, l.z + dz) - l.y, -l.y));
        break;
      case 'ilhota':
        obj = P.juntar(P.ilhotaFarol());
        break;
      default:
        obj = new THREE.Group();
    }

    obj.position.set(l.x, l.y - 0.1, l.z);
    cena.add(obj);
    objetos[l.id] = obj;
    gruposPorLocal.push({ x: l.x, z: l.z, obj });
  }

  // Geleira dos Picos e riacho do Monte Brasa (fitas que seguem o relevo)
  const geleira = P.juntarComCores(criarGeleira(RIOS.geleira, alturaDoTerreno));
  const riacho = P.juntarComCores(criarRiacho(RIOS.riacho, alturaDoTerreno));
  cena.add(geleira, riacho);
  gruposPorLocal.push({ x: 475, z: -290, obj: geleira }, { x: 95, z: -230, obj: riacho });

  // Pedras chatas da costa dos Picos, onde a foca dorme
  const foca = BICHO_POR_ID.foca;
  const pedrasFoca = new THREE.Group();
  for (const [dx, dz, r] of PEDRAS_DA_FOCA) {
    const p = P.rochaChata(r, r === 2.1 ? ALTURA_PEDRA_DA_FOCA : 0.5);
    p.position.set(foca.x + dx, alturaDoTerreno(foca.x + dx, foca.z + dz), foca.z + dz);
    p.rotation.y = dx;
    pedrasFoca.add(p);
  }
  const pedrasDaFoca = P.juntar(pedrasFoca);
  cena.add(pedrasDaFoca);
  gruposPorLocal.push({ x: foca.x, z: foca.z, obj: pedrasDaFoca });

  // Lava na cratera do Monte Brasa
  const vulcao = ILHAS.find(i => i.id === 'vulcao');
  const yLava = alturaDoTerreno(vulcao.x, vulcao.z) + 2.5;
  const lava = new THREE.Mesh(
    new THREE.CircleGeometry(vulcao.raio * 0.12, 24),
    new THREE.MeshStandardMaterial({
      color: 0xff8a2a,
      emissive: 0xff5a10,
      emissiveIntensity: 1.6,
      flatShading: true,
    }),
  );
  lava.rotation.x = -Math.PI / 2;
  lava.position.set(vulcao.x, yLava, vulcao.z);
  cena.add(lava);

  const brilhoLava = new THREE.PointLight(0xff7a2a, 400, 90, 1.6);
  brilhoLava.position.set(vulcao.x, yLava + 10, vulcao.z);
  cena.add(brilhoLava);

  // Fumacinha da cratera (6 nuvens juntas em 1 malha)
  const fumacaGrupo = new THREE.Group();
  const matFumaca = P.mat(0xd8d2d0, {
    flatShading: true,
    roughness: 1,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 6; i += 1) {
    const f = P.nuvem(i);
    f.scale.setScalar(0.5 + i * 0.12);
    f.position.set(vulcao.x + i * 4, yLava + 25 + i * 9, vulcao.z - i * 5);
    f.traverse((o) => {
      if (o.isMesh) o.material = matFumaca;
    });
    fumacaGrupo.add(f);
  }
  cena.add(P.juntar(fumacaGrupo));

  // As 5 Ilhas do Céu juntadas em uma malha por material
  const grupoIlhasCeu = new THREE.Group();
  for (const ic of ILHAS_DO_CEU) {
    const ilha = P.ilhaFlutuante(ic.raio);
    ilha.position.set(ic.x, ic.y, ic.z);
    ilha.rotation.y = ic.x * 0.05;
    grupoIlhasCeu.add(ilha);
  }
  const ilhasDoCeu = P.juntar(grupoIlhasCeu);
  cena.add(ilhasDoCeu);

  // Corrente de ar juntada por material
  const corrente = P.juntar(P.correnteDeAr(CORRENTE_DE_AR.altura));
  corrente.position.set(CORRENTE_DE_AR.x, 0, CORRENTE_DE_AR.z);
  cena.add(corrente);

  // Os 3 ipês-amarelos da Ilha do Ninho (A5), juntados em uma malha por material
  const grupoIpes = new THREE.Group();
  for (const [ix, iz] of IPES) {
    const ipe = P.arvoreRedonda(0xf2c12e);
    ipe.position.set(ix, Math.max(0, alturaDoTerreno(ix, iz)) - 0.15, iz);
    ipe.rotation.y = (ix + iz) * 0.1;
    grupoIpes.add(ipe);
  }
  const ipes = P.juntar(grupoIpes);
  cena.add(ipes);
  gruposPorLocal.push({ x: 35, z: 286, obj: ipes });

  // Baú do Armário ao lado do Ninho (B3)
  const bauObj = P.juntarComCores(criarBau());
  bauObj.name = 'bau-armario';
  bauObj.position.set(BAU_ARMARIO.x, Math.max(0, alturaDoTerreno(BAU_ARMARIO.x, BAU_ARMARIO.z)) - 0.05, BAU_ARMARIO.z);
  bauObj.rotation.y = GIRO_DO_BAU;
  cena.add(bauObj);
  gruposPorLocal.push({ x: BAU_ARMARIO.x, z: BAU_ARMARIO.z, obj: bauObj });

  // Plantas únicas e das Ilhas do Céu (Etapa B2, C.5)
  const jequitibaObj = P.juntar(P.jequitiba());
  jequitibaObj.position.set(-395, Math.max(0, alturaDoTerreno(-395, 45)) - 0.15, 45);
  cena.add(jequitibaObj);
  gruposPorLocal.push({ x: -395, z: 45, obj: jequitibaObj });

  const barrigudaObj = P.juntar(P.barriguda());
  barrigudaObj.position.set(-495, Math.max(0, alturaDoTerreno(-495, -285)) - 0.15, -285);
  cena.add(barrigudaObj);
  gruposPorLocal.push({ x: -495, z: -285, obj: barrigudaObj });

  // A orquídea vive agarrada no tronco da árvore maior da `ceu-1`, virada para a corrente de ar
  const ondeOrquidea = ENTRADA_POR_ID.orquidea.onde;
  const orquideaObj = P.juntar(P.orquidea());
  orquideaObj.position.set(ondeOrquidea.x, ondeOrquidea.y, ondeOrquidea.z);
  orquideaObj.rotation.y = Math.atan2(CORRENTE_DE_AR.x - ondeOrquidea.x, CORRENTE_DE_AR.z - ondeOrquidea.z);
  orquideaObj.scale.setScalar(1.6);
  cena.add(orquideaObj);
  gruposPorLocal.push({ x: ondeOrquidea.x, z: ondeOrquidea.z, obj: orquideaObj });

  const bromeliaObj = P.juntar(P.bromelia());
  const ondeBromelia = ENTRADA_POR_ID.bromelia.onde;
  bromeliaObj.position.set(ondeBromelia.x, ondeBromelia.y, ondeBromelia.z);
  cena.add(bromeliaObj);
  gruposPorLocal.push({ x: ondeBromelia.x, z: ondeBromelia.z, obj: bromeliaObj });

  function atualizarEstado(estado, dirSol, t = 0) {
    // Atualiza faróis dos mirantes
    const ativos = new Set(estado?.mirantes ?? []);
    for (const [ilhaId, objMirante] of Object.entries(mirantesPorIlha)) {
      const c = objMirante?.userData?.cristalFarol;
      if (!c) continue;
      const aceso = ativos.has(ilhaId);
      c.material.emissiveIntensity = aceso ? (1.35 + Math.sin(t * 3) * 0.25) : 0.12;
      c.rotation.y = t * (aceso ? 1.4 : 0.3);
    }

    // Atualiza marco N (vermelho após atividade) e linha escura da sombra do Relógio de Sol
    if (relogioObj) {
      const marcoN = relogioObj.userData.marcos?.[0];
      if (marcoN) {
        // No Passeio, depois de 2 erros, o marco do norte pisca em dourado (Apêndice C.4).
        const pisca = marcoQuePisca(estado?.estadoRelogio, estado?.nivel) === 0
          && Math.sin(t * 7) > 0;
        let cor = estado?.relogioFeito ? 0xe8504a : 0x8f8676;
        if (pisca) cor = 0xffcf4d;
        marcoN.material.color.setHex(cor);
        marcoN.material.emissive?.setHex(pisca ? 0x8a5a00 : 0x000000);
      }
      const linha = relogioObj.userData.linhaSombra;
      if (linha && dirSol && dirSol.y > 0.05) {
        const sx = -dirSol.x;
        const sz = -dirSol.z;
        const horiz = Math.hypot(sx, sz);
        if (horiz > 0.001) {
          const comp = Math.min(3.55, Math.max(1.2, (3.4 * horiz) / Math.max(0.45, dirSol.y)));
          linha.visible = true;
          linha.rotation.y = Math.atan2(sx, sz);
          linha.scale.set(1, 1, comp);
        } else {
          linha.visible = false;
        }
      } else if (linha) {
        linha.visible = false;
      }
    }

    // Atualiza os 8 braseiros do Monte Brasa (C2)
    const braseirosObj = objetos.braseiros;
    if (braseirosObj && braseirosObj.userData.acesosIniciais === 0) {
      const infoBrasa = estado?.amigos?.brasa;
      const ehAmigo = infoBrasa?.etapa === 'amigo';
      const acesosSet = new Set(infoBrasa?.dados?.acesos ?? []);
      const fogos = braseirosObj.userData.fogos ?? [];
      const posicoes = braseirosObj.userData.posicoes ?? [];
      let sx = 0;
      let sz = 0;
      let nAcesos = 0;
      for (let i = 0; i < fogos.length; i += 1) {
        const aceso = ehAmigo || acesosSet.has(i);
        fogos[i].visible = aceso;
        if (aceso && posicoes[i]) {
          sx += posicoes[i].x;
          sz += posicoes[i].z;
          nAcesos += 1;
        }
      }
      const luz = braseirosObj.userData.luzDinamica;
      if (luz) {
        luz.intensity = nAcesos > 0 ? 75 : 0;
        if (nAcesos > 0) luz.position.set(sx / nAcesos, 4.5, sz / nAcesos);
      }
      const anel = braseirosObj.userData.anelDica;
      const dicaIdx = infoBrasa?.etapa === 'atividade' ? (infoBrasa?.dados?.brilharBraseiro ?? -1) : -1;
      if (anel) {
        if (dicaIdx >= 0 && posicoes[dicaIdx]) {
          anel.visible = true;
          anel.position.set(posicoes[dicaIdx].x, posicoes[dicaIdx].y + 2.45, posicoes[dicaIdx].z);
          anel.scale.setScalar(1 + Math.sin(t * 6) * 0.15);
        } else {
          anel.visible = false;
        }
      }
    }
  }

  function atualizar(t, posCam = null, { mostrarTudo = false } = {}) {
    corrente.rotation.y = t * 0.6;
    if (posCam) {
      for (const item of gruposPorLocal) {
        if (mostrarTudo) {
          item.obj.visible = true;
        } else {
          item.obj.visible = Math.hypot(item.x - posCam.x, item.z - posCam.z) <= 1050;
        }
      }
    }
  }

  return {
    objetos,
    ilhasDoCeu,
    corrente,
    ipes,
    atualizarEstado,
    atualizar,
  };
}

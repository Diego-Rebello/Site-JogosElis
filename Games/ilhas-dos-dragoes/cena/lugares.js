import * as THREE from 'three';
import {
  CORRENTE_DE_AR, ILHAS, ILHAS_DO_CEU, LUGARES, alturaDoTerreno, noChao,
} from '../mundo.js';
import * as P from './pecas.js';

function criarBraseirosRef() {
  const g = new THREE.Group();
  const base = LUGARES.find(l => l.id === 'braseiros');
  const yBase = alturaDoTerreno(base.x, base.z);
  [[-7, -7], [7, -7], [7, 7], [-7, 7]].forEach(([x, z], i) => {
    const b = P.juntar(P.braseiro(i < 2));
    if (i < 2) {
      const luz = new THREE.PointLight(0xff8a2a, 60, 18, 1.6);
      luz.position.y = 4;
      b.add(luz);
    }
    const yLocal = alturaDoTerreno(base.x + x, base.z + z) - yBase;
    b.position.set(x, yLocal, z);
    g.add(b);
  });
  return g;
}

function criarCristaisCantantes() {
  const g = new THREE.Group();
  const defs = [
    [0, 0, P.COR.cristalRosa, 1.6],
    [6, 3, P.COR.cristalAzul, 1.2],
    [-5, 4, P.COR.cristalLilas, 1.3],
    [2, -6, P.COR.cristalAzul, 1.0],
    [-4, -4, P.COR.cristalRosa, 0.9],
  ];
  for (const [x, z, cor, e] of defs) {
    const c = P.cristais(cor);
    c.position.set(x, 0, z);
    c.scale.setScalar(e);
    g.add(c);
  }
  return P.juntar(g);
}

/**
 * Cria todos os lugares fixos do arquipélago, a lava do vulcão, as 5 ilhas do céu e a corrente de ar.
 */
export function criarLugares(cena) {
  const objetos = {};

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
        obj = new THREE.Group();
        break;
      case 'relogio':
        obj = P.juntar(P.relogioDeSol());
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
          obj.add(cristal);
          obj.userData.cristalFarol = cristal;
        }
        break;
      }
      case 'braseiros':
        obj = criarBraseirosRef();
        break;
      case 'cristais':
        obj = criarCristaisCantantes();
        break;
      default:
        obj = new THREE.Group();
    }

    obj.position.set(l.x, l.y - 0.1, l.z);
    cena.add(obj);
    objetos[l.id] = obj;
  }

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
  for (const [ix, iz] of [[12, 306], [58, 284], [50, 268]]) {
    const ipe = P.arvoreRedonda(0xf2c12e);
    ipe.position.set(ix, Math.max(0, alturaDoTerreno(ix, iz)) - 0.15, iz);
    ipe.rotation.y = (ix + iz) * 0.1;
    grupoIpes.add(ipe);
  }
  const ipes = P.juntar(grupoIpes);
  cena.add(ipes);

  function atualizar(t) {
    corrente.rotation.y = t * 0.6;
  }

  return {
    objetos,
    ilhasDoCeu,
    corrente,
    ipes,
    atualizar,
  };
}

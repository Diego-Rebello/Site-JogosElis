/**
 * cena/veiculos.js — fábricas 3D dos cinco veículos do Passeio na Cidade,
 * copiadas da referência em docs/planos/p18-referencia/veiculos.js e otimizadas
 * com juntarPorMaterial para manter <= 150 chamadas de desenho.
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo, texturaDeListras } from './materiais.js';
import { caixa, caixaRedonda, criarCarrinho, juntarPorMaterial, malha } from './pecas.js';
import { criarAcessoriosDoCarro } from './pecas-cidade.js';

export const COR_VEICULO = Object.freeze({
  bombeiro: 0xe02a2a,
  bombeiroEscuro: 0xa81c1c,
  branco: 0xf6f7fb,
  prata: 0xc9d1db,
  cromado: 0xe9edf2,
  escuro: 0x2b2f36,
  policia: 0xffffff,
  policiaAzul: 0x1f4fd1,
  betoneira: 0xff9f1c,
  tambor: 0xf2f2f2,
  tanque: 0xffc41f,
  tanqueMetal: 0xd7dde5,
  luzVermelha: 0xff2a2a,
  luzAzul: 0x2a7bff,
  amareloObra: 0xffc928,
  concreto: 0xb9b6ae,
  concretoEscuro: 0x8d8a84,
  terra: 0x8a5a3b,
  fogo: 0xff7a1a,
  fogoClaro: 0xffd23f,
  fumaca: 0x8b8f96,
  agua: 0x7cc8ff,
  guaxinim: 0x8a8f99,
  guaxinimClaro: 0xd9dce2,
  guaxinimEscuro: 0x2a2d33,
});

let texturaTamborCache = null;
function obterTexturaTambor() {
  if (texturaTamborCache) return texturaTamborCache;
  const textura = texturaDeListras('#ff9f1c', '#f7f7f7', 8);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(1, 2);
  textura.rotation = 0.6;
  texturaTamborCache = textura;
  return textura;
}

function rodas(grupo, posicoes, raio = 0.32) {
  const lista = [];
  for (const [x, z] of posicoes) {
    const rodaBruta = new THREE.Group();
    const pneu = malha(new THREE.CylinderGeometry(raio, raio, 0.28, 20), material(COR.pneu, { roughness: 0.9 }), { sombra: false });
    pneu.rotation.z = Math.PI / 2;
    const calota = malha(new THREE.CylinderGeometry(raio * 0.5, raio * 0.5, 0.3, 16), material(COR.calota), { sombra: false });
    calota.rotation.z = Math.PI / 2;
    rodaBruta.add(pneu, calota);
    const roda = juntarPorMaterial(rodaBruta);
    roda.position.set(x, raio, z);
    grupo.add(roda);
    lista.push(roda);
  }
  return lista;
}

function sombraDeContato(grupo, largura, comprimento) {
  const mat = new THREE.MeshBasicMaterial({
    map: texturaDeHalo(),
    color: 0x000000,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  mat.userData.proprio = true;
  const contato = new THREE.Mesh(new THREE.PlaneGeometry(largura, comprimento), mat);
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.075;
  grupo.add(contato);
}

/** Cabine de caminhão: bloco arredondado com para-brisa grande e faróis. Frente em -z. */
function cabine(grupoBruto, { cor, z = -1.25, comprimento = 1.15, altura = 1.2 }) {
  const pintura = material(cor, { roughness: 0.35, metalness: 0.15 });
  const bloco = caixaRedonda(1.56, altura, comprimento, 0.22, pintura);
  bloco.position.set(0, 0.42 + altura / 2, z);
  const vidro = caixaRedonda(1.36, 0.5, 0.2, 0.08, material(COR.vidro, { roughness: 0.08, metalness: 0.3 }));
  vidro.position.set(0, 0.42 + altura - 0.36, z - comprimento / 2 + 0.06);
  vidro.castShadow = false;
  for (const lado of [-1, 1]) {
    const janela = caixa(0.04, 0.42, 0.62, COR.vidro, { roughness: 0.08, metalness: 0.3 });
    janela.position.set(lado * 0.79, 0.42 + altura - 0.38, z - 0.05);
    janela.castShadow = false;
    grupoBruto.add(janela);
    const farol = malha(
      new THREE.SphereGeometry(0.14, 16, 12),
      material(0xfffbe6, { emissive: 0xfff3b0, emissiveIntensity: 0.9 }),
      { sombra: false },
    );
    farol.scale.z = 0.5;
    farol.position.set(lado * 0.5, 0.62, z - comprimento / 2 - 0.02);
    grupoBruto.add(farol);
  }
  const parachoque = caixaRedonda(1.62, 0.22, 0.2, 0.08, COR_VEICULO.cromado, { roughness: 0.4, metalness: 0.4 });
  parachoque.castShadow = false;
  parachoque.position.set(0, 0.36, z - comprimento / 2 - 0.06);
  grupoBruto.add(bloco, vidro, parachoque);
  return bloco;
}

/** Barra de luzes da sirene. `cores` = [esquerda, direita]. Devolve as duas luzes (piscam). */
function barraDeLuzes(grupoBruto, corpo, { y, z, cores, largura = 0.9, incluirBase = true }) {
  if (incluirBase && grupoBruto) {
    const base = caixaRedonda(largura + 0.1, 0.1, 0.3, 0.04, COR_VEICULO.escuro);
    base.castShadow = false;
    base.position.set(0, y, z);
    grupoBruto.add(base);
  }
  const luzes = cores.map((cor, i) => {
    const matLuz = new THREE.MeshStandardMaterial({
      color: cor,
      emissive: cor,
      emissiveIntensity: 0.15,
      roughness: 0.2,
    });
    matLuz.userData.proprio = true;
    const luz = caixaRedonda(largura / 2 - 0.04, 0.18, 0.26, 0.07, matLuz);
    luz.position.set((i === 0 ? 1 : -1) * (largura / 4), y + 0.12, z);
    luz.castShadow = false;
    corpo.add(luz);

    const matBrilho = new THREE.SpriteMaterial({
      map: texturaDeHalo(),
      color: cor,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    matBrilho.userData.proprio = true;
    const brilho = new THREE.Sprite(matBrilho);
    brilho.scale.set(1.1, 1.1, 1);
    brilho.position.set(luz.position.x, y + 0.2, z);
    brilho.visible = false;
    corpo.add(brilho);
    luz.userData.brilho = brilho;
    return luz;
  });
  return luzes;
}

/** Pisca da sirene: `t` em segundos. Alterna as duas luzes ~3 vezes por segundo. */
export function piscarLuzes(veiculo, t, ligada = true, { estatico = false } = {}) {
  const luzes = veiculo?.userData?.luzes || [];
  luzes.forEach((luz, i) => {
    const acesa = Boolean(ligada) && (estatico || Math.floor(t * 6) % 2 === i);
    luz.material.emissiveIntensity = acesa ? (estatico ? 1.0 : 1.4) : 0.15;
    if (luz.userData.brilho) luz.userData.brilho.visible = acesa;
  });
}

export function criarCaminhaoDeBombeiros() {
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  const corpoBruto = new THREE.Group();

  const vermelho = material(COR_VEICULO.bombeiro, { roughness: 0.35, metalness: 0.15 });
  cabine(corpoBruto, { cor: COR_VEICULO.bombeiro, z: -1.3 });
  const bau = caixaRedonda(1.56, 1.05, 2.35, 0.12, vermelho);
  bau.position.set(0, 0.42 + 0.52, 0.58);
  corpoBruto.add(bau);
  for (const lado of [-1, 1]) {
    const faixa = caixa(0.03, 0.12, 3.5, COR_VEICULO.branco);
    faixa.position.set(lado * 0.795, 0.66, -0.02);
    faixa.castShadow = false;
    corpoBruto.add(faixa);
    for (const z of [0.05, 0.85]) {
      const persiana = caixa(0.03, 0.46, 0.66, COR_VEICULO.prata, { roughness: 0.5, metalness: 0.5 });
      persiana.position.set(lado * 0.8, 1.06, z);
      persiana.castShadow = false;
      corpoBruto.add(persiana);
    }
  }
  const traseira = caixaRedonda(1.62, 0.22, 0.2, 0.08, COR_VEICULO.cromado, { roughness: 0.4, metalness: 0.4 });
  traseira.castShadow = false;
  traseira.position.set(0, 0.36, 1.8);
  corpoBruto.add(traseira);
  const carretel = malha(new THREE.CylinderGeometry(0.26, 0.26, 0.9, 20), material(0xffd23f, { roughness: 0.6 }), { sombra: false });
  carretel.rotation.z = Math.PI / 2;
  carretel.position.set(0, 1.62, 1.45);
  corpoBruto.add(carretel);

  // Escada giratória articulada (fica separada da junção estática para girar e subir).
  const escada = new THREE.Group();
  escada.position.set(0, 1.62, 1.0);
  const escadaBruta = new THREE.Group();
  const base = malha(new THREE.CylinderGeometry(0.34, 0.38, 0.18, 20), material(COR_VEICULO.escuro));
  base.position.y = -0.1;
  escadaBruta.add(base);
  const branco = material(COR_VEICULO.branco, { roughness: 0.5 });
  const comprimento = 3.1;
  for (const lado of [-1, 1]) {
    const trilho = malha(new THREE.BoxGeometry(0.09, 0.12, comprimento), branco);
    trilho.position.set(lado * 0.34, 0.08, -comprimento / 2 + 0.2);
    escadaBruta.add(trilho);
  }
  for (let i = 0; i < 9; i += 1) {
    const degrau = malha(new THREE.BoxGeometry(0.68, 0.05, 0.06), branco);
    degrau.position.set(0, 0.08, 0.05 - i * 0.34);
    escadaBruta.add(degrau);
  }
  escada.add(juntarPorMaterial(escadaBruta));
  const bico = new THREE.Object3D();
  bico.position.set(0, 0.2, -comprimento + 0.2);
  escada.add(bico);
  escada.rotation.order = 'YXZ';
  escada.rotation.x = -0.04;
  corpo.add(escada);

  const luzes = barraDeLuzes(corpoBruto, corpo, {
    y: 1.98,
    z: -1.3,
    cores: [COR_VEICULO.luzVermelha, COR_VEICULO.luzVermelha],
  });
  corpo.add(juntarPorMaterial(corpoBruto));
  g.add(corpo);

  const listaRodas = rodas(g, [[-0.66, -1.25], [0.66, -1.25], [-0.66, 0.95], [0.66, 0.95]], 0.34);
  sombraDeContato(g, 2, 4.2);
  g.userData = {
    corpo,
    rodas: listaRodas,
    luzes,
    escada,
    bico,
    raioRoda: 0.34,
    tipo: 'bombeiros',
  };
  return g;
}

export function criarCarroDePolicia() {
  const azul = material(COR_VEICULO.policiaAzul, { roughness: 0.35, metalness: 0.15 });
  const g = criarCarrinho(COR_VEICULO.policia, {
    adicionarAoCorpo(corpoBruto) {
      for (const lado of [-1, 1]) {
        const porta = caixa(0.04, 0.34, 1.3, azul);
        porta.position.set(lado * 0.765, 0.52, 0.1);
        corpoBruto.add(porta);
        const estrela = malha(
          new THREE.CircleGeometry(0.15, 5),
          material(0xffc928, { roughness: 0.35, metalness: 0.15 }),
        );
        estrela.rotation.y = lado * (Math.PI / 2);
        estrela.position.set(lado * 0.79, 0.56, 0.1);
        corpoBruto.add(estrela);
      }
      const capo = caixaRedonda(1.44, 0.06, 0.62, 0.03, azul);
      capo.position.set(0, 0.77, -0.86);
      corpoBruto.add(capo);

      const baseLuzes = caixaRedonda(1.1 + 0.1, 0.1, 0.3, 0.04, COR_VEICULO.escuro);
      baseLuzes.castShadow = false;
      baseLuzes.position.set(0, 1.4, 0.12);
      corpoBruto.add(baseLuzes);
    },
  });

  const luzes = barraDeLuzes(null, g.userData.corpo, {
    y: 1.4,
    z: 0.12,
    cores: [COR_VEICULO.luzVermelha, COR_VEICULO.luzAzul],
    largura: 1.1,
    incluirBase: false,
  });
  g.userData.luzes = luzes;
  g.userData.raioRoda = 0.3;
  g.userData.tipo = 'policia';
  g.userData.bancoDeTras = new THREE.Vector3(0, 0.75, 0.55);
  return g;
}

export function criarBetoneira() {
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  const corpoBruto = new THREE.Group();

  cabine(corpoBruto, { cor: COR_VEICULO.betoneira, z: -1.3 });
  const chassi = caixa(1.2, 0.22, 3.0, COR_VEICULO.escuro);
  chassi.position.set(0, 0.5, 0.45);
  corpoBruto.add(chassi);

  const calha = malha(
    new THREE.BoxGeometry(0.34, 0.06, 0.9),
    material(COR_VEICULO.prata, { metalness: 0.5, roughness: 0.4 }),
  );
  calha.position.set(0, 0.95, 2.05);
  calha.rotation.x = 0.45;
  corpoBruto.add(calha);
  corpo.add(juntarPorMaterial(corpoBruto));

  const suporte = new THREE.Group();
  suporte.position.set(0, 1.35, 0.55);
  suporte.rotation.x = -0.2;
  corpo.add(suporte);
  const tambor = new THREE.Group();
  suporte.add(tambor);
  const perfil = [
    [0.0, -1.3], [0.28, -1.25], [0.62, -0.75], [0.74, -0.1], [0.7, 0.45], [0.48, 1.05], [0.3, 1.3], [0.0, 1.32],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const corpoTambor = malha(
    new THREE.LatheGeometry(perfil, 28),
    material(0xffffff, { map: obterTexturaTambor(), roughness: 0.45 }),
  );
  corpoTambor.rotation.x = Math.PI / 2;
  tambor.add(corpoTambor);

  const bocaCalha = new THREE.Object3D();
  bocaCalha.position.set(0, 0.75, 2.45);
  corpo.add(bocaCalha);

  g.add(corpo);
  const listaRodas = rodas(
    g,
    [[-0.66, -1.25], [0.66, -1.25], [-0.66, 0.75], [0.66, 0.75], [-0.66, 1.45], [0.66, 1.45]],
    0.32,
  );
  sombraDeContato(g, 2, 4.3);
  g.userData = {
    corpo,
    rodas: listaRodas,
    luzes: [],
    tambor,
    calha,
    bocaCalha,
    raioRoda: 0.32,
    tipo: 'betoneira',
  };
  return g;
}

export function criarCaminhaoTanque() {
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  const corpoBruto = new THREE.Group();

  cabine(corpoBruto, { cor: COR_VEICULO.tanque, z: -1.3 });
  const chassi = caixa(1.2, 0.22, 3.0, COR_VEICULO.escuro);
  chassi.position.set(0, 0.5, 0.45);
  corpoBruto.add(chassi);

  const metal = material(COR_VEICULO.tanqueMetal, { roughness: 0.25, metalness: 0.6 });
  const tanque = new THREE.Group();
  tanque.position.set(0, 1.25, 0.6);
  const corpoTanque = malha(new THREE.CylinderGeometry(0.7, 0.7, 2.3, 28), metal);
  corpoTanque.rotation.x = Math.PI / 2;
  tanque.add(corpoTanque);
  for (const lado of [-1, 1]) {
    const tampa = malha(new THREE.SphereGeometry(0.7, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), metal);
    tampa.scale.y = 0.35;
    tampa.rotation.x = lado * (Math.PI / 2);
    tampa.position.z = lado * 1.15;
    tanque.add(tampa);
  }
  const faixa = malha(
    new THREE.CylinderGeometry(0.715, 0.715, 0.5, 28, 1, true),
    material(0xff7a1a, { roughness: 0.4 }),
  );
  faixa.rotation.x = Math.PI / 2;
  tanque.add(faixa);
  const passarela = caixa(0.36, 0.05, 1.7, COR_VEICULO.escuro);
  passarela.position.set(0, 0.73, 0);
  tanque.add(passarela);
  const escotilha = malha(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 18), material(COR_VEICULO.escuro));
  escotilha.position.set(0, 0.76, -0.4);
  tanque.add(escotilha);
  for (const lado of [-1, 1]) {
    const placa = malha(new THREE.CircleGeometry(0.26, 24), material(0xffffff), { sombra: false });
    placa.rotation.y = lado * (Math.PI / 2);
    placa.position.set(lado * 0.72, 0, -0.65);
    tanque.add(placa);
    const gota = malha(new THREE.SphereGeometry(0.12, 16, 12), material(0x2f9e44), { sombra: false });
    gota.scale.set(1, 1.3, 0.3);
    gota.position.set(lado * 0.74, -0.03, -0.65);
    tanque.add(gota);
  }
  corpoBruto.add(tanque);
  corpo.add(juntarPorMaterial(corpoBruto));

  const mangueira = new THREE.Object3D();
  mangueira.position.set(0.75, 0.75, 1.7);
  corpo.add(mangueira);
  g.add(corpo);

  const listaRodas = rodas(
    g,
    [[-0.66, -1.25], [0.66, -1.25], [-0.66, 0.85], [0.66, 0.85], [-0.66, 1.5], [0.66, 1.5]],
    0.32,
  );
  sombraDeContato(g, 2, 4.3);
  g.userData = {
    corpo,
    rodas: listaRodas,
    luzes: [],
    mangueira,
    raioRoda: 0.32,
    tipo: 'tanque',
  };
  return g;
}

/** Cria o modelo 3D de um dos 5 veículos (mantendo `criarCarrinho` para o azul). */
export function criarVeiculo(tipo = 'carro') {
  if (tipo === 'bombeiros') return criarCaminhaoDeBombeiros();
  if (tipo === 'policia') return criarCarroDePolicia();
  if (tipo === 'betoneira') return criarBetoneira();
  if (tipo === 'tanque') return criarCaminhaoTanque();
  const carro = criarCarrinho(COR.carro);
  const materiaisBrilho = [];
  const clonesMat = new Map();
  carro.userData.corpo.traverse(obj => {
    if (!obj.isMesh || !obj.material) return;
    const orig = obj.material;
    if (orig.isMaterial && orig.color?.getHex?.() === COR.carro && 'emissiveIntensity' in orig) {
      let copia = clonesMat.get(orig);
      if (!copia) {
        copia = orig.clone();
        copia.userData = { ...(orig.userData || {}), proprio: true };
        clonesMat.set(orig, copia);
        materiaisBrilho.push(copia);
      }
      obj.material = copia;
    }
  });
  const acessorios = criarAcessoriosDoCarro();
  carro.userData.corpo.add(acessorios);
  carro.userData.acessorios = acessorios;
  carro.userData.materiaisBrilho = materiaisBrilho;
  carro.userData.tipo = 'carro';
  carro.userData.luzes = [];
  carro.userData.raioRoda = 0.3;
  return carro;
}

/** Libera geometrias e apenas materiais próprios (nunca os materiais compartilhados em cache). */
export function descartarObjeto3D(raiz) {
  if (!raiz) return;
  raiz.traverse(obj => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (mat && mat.userData?.proprio && typeof mat.dispose === 'function') {
        if (mat.userData.texturaPropria && typeof mat.map?.dispose === 'function') {
          mat.map.dispose();
        }
        mat.dispose();
      }
    }
  });
}

/**
 * veiculos.js — referência de arte da Fase B da P18 (Veículos de trabalho).
 *
 * ALVO VISUAL, não código de produção. Nas Etapas B1 a B5 o executor leva estas funções para
 * `rael/passeio-na-cidade/cena/veiculos.js` (veículos) e `cena/pecas-missoes.js` (o resto), juntando as partes paradas por material
 * (`juntarPorMaterial`) como o `criarCarrinho` já faz.
 *
 * Convenção igual à do carrinho: frente do veículo em −z, chão em y = 0, rodas de raio ~0,3
 * no espaço do modelo; o jogo usa escala 1,2. Todos têm `userData.corpo` e `userData.rodas`
 * (o jogo gira as rodas) e `userData.luzes` (o pisca da sirene).
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo, texturaDeListras } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { caixa, caixaRedonda, criarCarrinho, malha } from '../../../rael/passeio-na-cidade/cena/pecas.js';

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

// ------------------------------------------------------------------ peças comuns
function rodas(grupo, posicoes, raio = 0.32) {
  const lista = [];
  for (const [x, z] of posicoes) {
    const roda = new THREE.Group();
    const pneu = malha(new THREE.CylinderGeometry(raio, raio, 0.28, 20), material(COR.pneu, { roughness: 0.9 }));
    pneu.rotation.z = Math.PI / 2;
    const calota = malha(new THREE.CylinderGeometry(raio * 0.5, raio * 0.5, 0.3, 16), material(COR.calota));
    calota.rotation.z = Math.PI / 2;
    roda.add(pneu, calota);
    roda.position.set(x, raio, z);
    grupo.add(roda);
    lista.push(roda);
  }
  return lista;
}

function sombraDeContato(grupo, largura, comprimento) {
  const contato = new THREE.Mesh(
    new THREE.PlaneGeometry(largura, comprimento),
    new THREE.MeshBasicMaterial({ map: texturaDeHalo(), color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.075;
  grupo.add(contato);
}

/** Cabine de caminhão: bloco arredondado com para-brisa grande e faróis. Frente em −z. */
function cabine(grupo, { cor, z = -1.25, comprimento = 1.15, altura = 1.2 }) {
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
    grupo.add(janela);
    const farol = malha(
      new THREE.SphereGeometry(0.14, 16, 12),
      material(0xfffbe6, { emissive: 0xfff3b0, emissiveIntensity: 0.9 }),
      { sombra: false },
    );
    farol.scale.z = 0.5;
    farol.position.set(lado * 0.5, 0.62, z - comprimento / 2 - 0.02);
    grupo.add(farol);
  }
  const parachoque = caixaRedonda(1.62, 0.22, 0.2, 0.08, COR_VEICULO.cromado, { roughness: 0.4, metalness: 0.4 });
  parachoque.position.set(0, 0.36, z - comprimento / 2 - 0.06);
  grupo.add(bloco, vidro, parachoque);
  return bloco;
}

/** Barra de luzes da sirene. `cores` = [esquerda, direita]. Devolve as duas luzes (piscam). */
function barraDeLuzes(grupo, { y, z, cores, largura = 0.9 }) {
  const base = caixaRedonda(largura + 0.1, 0.1, 0.3, 0.04, COR_VEICULO.escuro);
  base.position.set(0, y, z);
  grupo.add(base);
  const luzes = cores.map((cor, i) => {
    // Material próprio de cada luz (o cache de `material()` faria as duas piscarem juntas).
    const luz = caixaRedonda(largura / 2 - 0.04, 0.18, 0.26, 0.07, new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.8, roughness: 0.2 }));
    luz.position.set((i === 0 ? 1 : -1) * (largura / 4), y + 0.12, z);
    luz.castShadow = false;
    grupo.add(luz);
    const brilho = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texturaDeHalo(), color: cor, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    brilho.scale.set(1.1, 1.1, 1);
    brilho.position.set(luz.position.x, y + 0.2, z);
    grupo.add(brilho);
    luz.userData.brilho = brilho;
    return luz;
  });
  return luzes;
}

/** Pisca da sirene: `t` em segundos. Alterna as duas luzes ~3 vezes por segundo. */
export function piscarLuzes(veiculo, t, ligada = true) {
  const luzes = veiculo.userData.luzes || [];
  luzes.forEach((luz, i) => {
    const acesa = ligada && Math.floor(t * 6) % 2 === i;
    luz.material.emissiveIntensity = acesa ? 1.4 : 0.15;
    luz.userData.brilho.visible = acesa;
  });
}

// ------------------------------------------------------------------ 1. caminhão de bombeiros
/**
 * Vermelho, faixa branca, persianas prateadas nas laterais e a ESCADA BRANCA em cima de tudo
 * (é ela que faz o caminhão ser lido de cima). A escada gira na base de trás (`escada`) e o
 * bico do jato fica na ponta (`bico`).
 */
export function criarCaminhaoDeBombeiros() {
  const g = new THREE.Group();
  const vermelho = material(COR_VEICULO.bombeiro, { roughness: 0.35, metalness: 0.15 });
  cabine(g, { cor: COR_VEICULO.bombeiro, z: -1.3 });
  const bau = caixaRedonda(1.56, 1.05, 2.35, 0.12, vermelho);
  bau.position.set(0, 0.42 + 0.52, 0.58);
  g.add(bau);
  for (const lado of [-1, 1]) {
    const faixa = caixa(0.03, 0.12, 3.5, COR_VEICULO.branco);
    faixa.position.set(lado * 0.795, 0.66, -0.02);
    faixa.castShadow = false;
    g.add(faixa);
    for (const z of [0.05, 0.85]) {
      const persiana = caixa(0.03, 0.46, 0.66, COR_VEICULO.prata, { roughness: 0.5, metalness: 0.5 });
      persiana.position.set(lado * 0.8, 1.06, z);
      persiana.castShadow = false;
      g.add(persiana);
    }
  }
  const traseira = caixaRedonda(1.62, 0.22, 0.2, 0.08, COR_VEICULO.cromado, { roughness: 0.4, metalness: 0.4 });
  traseira.position.set(0, 0.36, 1.8);
  g.add(traseira);
  // Carretel da mangueira (amarelo) atrás, em cima.
  const carretel = malha(new THREE.CylinderGeometry(0.26, 0.26, 0.9, 20), material(0xffd23f, { roughness: 0.6 }));
  carretel.rotation.z = Math.PI / 2;
  carretel.position.set(0, 1.62, 1.45);
  g.add(carretel);

  // Escada: base giratória atrás; trilhos brancos com degraus, apoiada em cima da cabine.
  const escada = new THREE.Group();
  escada.position.set(0, 1.62, 1.0);
  const base = malha(new THREE.CylinderGeometry(0.34, 0.38, 0.18, 20), material(COR_VEICULO.escuro));
  base.position.y = -0.1;
  g.add(escada);
  escada.add(base);
  const branco = material(COR_VEICULO.branco, { roughness: 0.4 });
  const comprimento = 3.1;
  for (const lado of [-1, 1]) {
    const trilho = malha(new THREE.BoxGeometry(0.09, 0.12, comprimento), branco);
    trilho.position.set(lado * 0.34, 0.08, -comprimento / 2 + 0.2);
    escada.add(trilho);
  }
  for (let i = 0; i < 9; i += 1) {
    const degrau = malha(new THREE.BoxGeometry(0.68, 0.05, 0.06), branco, { sombra: false });
    degrau.position.set(0, 0.08, 0.05 - i * 0.34);
    escada.add(degrau);
  }
  const bico = new THREE.Object3D();
  bico.position.set(0, 0.2, -comprimento + 0.2);
  escada.add(bico);
  escada.rotation.x = -0.04;

  const luzes = barraDeLuzes(g, { y: 1.98, z: -1.3, cores: [COR_VEICULO.luzVermelha, COR_VEICULO.luzVermelha] });
  const listaRodas = rodas(g, [[-0.66, -1.25], [0.66, -1.25], [-0.66, 0.95], [0.66, 0.95]], 0.34);
  sombraDeContato(g, 2, 4.2);
  g.userData = { corpo: bau, rodas: listaRodas, luzes, escada, bico, tipo: 'bombeiros' };
  return g;
}

// ------------------------------------------------------------------ 2. carro de polícia
/**
 * O carrinho do jogo em branco, com as portas e o capô azuis e a BARRA DE LUZES vermelha e
 * azul bem larga no teto (de cima é o que diz "polícia"). Estrela dourada nas portas.
 */
export function criarCarroDePolicia() {
  const g = criarCarrinho(COR_VEICULO.policia);
  const azul = material(COR_VEICULO.policiaAzul, { roughness: 0.35, metalness: 0.15 });
  for (const lado of [-1, 1]) {
    const porta = caixa(0.04, 0.34, 1.3, azul);
    porta.position.set(lado * 0.765, 0.52, 0.1);
    porta.castShadow = false;
    g.add(porta);
    const estrela = malha(new THREE.CircleGeometry(0.15, 5), material(0xffc928, { emissive: 0xffa800, emissiveIntensity: 0.25 }), { sombra: false });
    estrela.rotation.y = lado * Math.PI / 2;
    estrela.position.set(lado * 0.79, 0.56, 0.1);
    g.add(estrela);
  }
  const capo = caixaRedonda(1.44, 0.06, 0.62, 0.03, azul);
  capo.position.set(0, 0.77, -0.86);
  capo.castShadow = false;
  g.add(capo);
  const luzes = barraDeLuzes(g, { y: 1.4, z: 0.12, cores: [COR_VEICULO.luzVermelha, COR_VEICULO.luzAzul], largura: 1.1 });
  g.userData.luzes = luzes;
  g.userData.tipo = 'policia';
  // O banco de trás, onde o bandido vai sentado depois de pego (ele aparece pela janela).
  g.userData.bancoDeTras = new THREE.Vector3(0, 0.75, 0.55);
  return g;
}

// ------------------------------------------------------------------ 3. betoneira
/** Tambor com listras em espiral (laranja/branco), inclinado para trás, que GIRA (`tambor`). */
export function criarBetoneira() {
  const g = new THREE.Group();
  cabine(g, { cor: COR_VEICULO.betoneira, z: -1.3 });
  const chassi = caixa(1.2, 0.22, 3.0, COR_VEICULO.escuro);
  chassi.position.set(0, 0.5, 0.45);
  g.add(chassi);

  const suporte = new THREE.Group();
  suporte.position.set(0, 1.35, 0.55);
  suporte.rotation.x = -0.2; // boca do tambor sobe para trás
  g.add(suporte);
  const tambor = new THREE.Group();
  suporte.add(tambor);
  const perfil = [
    [0.0, -1.3], [0.28, -1.25], [0.62, -0.75], [0.74, -0.1], [0.7, 0.45], [0.48, 1.05], [0.3, 1.3], [0.0, 1.32],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const textura = texturaDeListras('#ff9f1c', '#f7f7f7', 8);
  textura.wrapS = THREE.RepeatWrapping;
  textura.wrapT = THREE.RepeatWrapping;
  textura.repeat.set(1, 2);
  textura.rotation = 0.6;
  const corpoTambor = malha(new THREE.LatheGeometry(perfil, 28), new THREE.MeshStandardMaterial({ color: 0xffffff, map: textura, roughness: 0.45 }));
  corpoTambor.rotation.x = Math.PI / 2;
  tambor.add(corpoTambor);
  // Calha atrás (por onde sai o cimento).
  const calha = malha(new THREE.BoxGeometry(0.34, 0.06, 0.9), material(COR_VEICULO.prata, { metalness: 0.5, roughness: 0.4 }));
  calha.position.set(0, 0.95, 2.05);
  calha.rotation.x = 0.45;
  g.add(calha);
  const bocaCalha = new THREE.Object3D();
  bocaCalha.position.set(0, 0.75, 2.45);
  g.add(bocaCalha);
  const listaRodas = rodas(g, [[-0.66, -1.25], [0.66, -1.25], [-0.66, 0.75], [0.66, 0.75], [-0.66, 1.45], [0.66, 1.45]], 0.32);
  sombraDeContato(g, 2, 4.3);
  g.userData = {
    corpo: chassi, rodas: listaRodas, luzes: [], tambor, calha, bocaCalha, tipo: 'betoneira',
  };
  return g;
}

// ------------------------------------------------------------------ 4. caminhão-tanque
/** Cabine amarela e TANQUE prateado deitado com faixa laranja e a gota de combustível. */
export function criarCaminhaoTanque() {
  const g = new THREE.Group();
  cabine(g, { cor: COR_VEICULO.tanque, z: -1.3 });
  const chassi = caixa(1.2, 0.22, 3.0, COR_VEICULO.escuro);
  chassi.position.set(0, 0.5, 0.45);
  g.add(chassi);
  const metal = material(COR_VEICULO.tanqueMetal, { roughness: 0.25, metalness: 0.6 });
  const tanque = new THREE.Group();
  tanque.position.set(0, 1.25, 0.6);
  g.add(tanque);
  const corpoTanque = malha(new THREE.CylinderGeometry(0.7, 0.7, 2.3, 28), metal);
  corpoTanque.rotation.x = Math.PI / 2;
  tanque.add(corpoTanque);
  for (const lado of [-1, 1]) {
    const tampa = malha(new THREE.SphereGeometry(0.7, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), metal);
    tampa.scale.y = 0.35;
    tampa.rotation.x = lado * Math.PI / 2;
    tampa.position.z = lado * 1.15;
    tanque.add(tampa);
  }
  const faixa = malha(new THREE.CylinderGeometry(0.715, 0.715, 0.5, 28, 1, true), material(0xff7a1a, { roughness: 0.4 }));
  faixa.rotation.x = Math.PI / 2;
  tanque.add(faixa);
  // Passarela e escotilha em cima.
  const passarela = caixa(0.36, 0.05, 1.7, COR_VEICULO.escuro);
  passarela.position.set(0, 0.73, 0);
  tanque.add(passarela);
  const escotilha = malha(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 18), material(COR_VEICULO.escuro));
  escotilha.position.set(0, 0.76, -0.4);
  tanque.add(escotilha);
  // Gota de combustível nos dois lados (placa redonda).
  for (const lado of [-1, 1]) {
    const placa = malha(new THREE.CircleGeometry(0.26, 24), material(0xffffff), { sombra: false });
    placa.rotation.y = lado * Math.PI / 2;
    placa.position.set(lado * 0.72, 0, -0.65);
    tanque.add(placa);
    const gota = malha(new THREE.SphereGeometry(0.12, 16, 12), material(0x2f9e44), { sombra: false });
    gota.scale.set(1, 1.3, 0.3);
    gota.position.set(lado * 0.74, -0.03, -0.65);
    tanque.add(gota);
  }
  const mangueira = new THREE.Object3D();
  mangueira.position.set(0.75, 0.75, 1.7);
  g.add(mangueira);
  const listaRodas = rodas(g, [[-0.66, -1.25], [0.66, -1.25], [-0.66, 0.85], [0.66, 0.85], [-0.66, 1.5], [0.66, 1.5]], 0.32);
  sombraDeContato(g, 2, 4.3);
  g.userData = { corpo: chassi, rodas: listaRodas, luzes: [], tanque, mangueira, tipo: 'tanque' };
  return g;
}

// ------------------------------------------------------------------ alvos das missões
/**
 * Fogo no telhado: 5 chamas (cone laranja + miolo amarelo, com brilho) e uma coluna de fumaça
 * cinza que sobe ALTO (é o que se vê de longe e diz para onde ir). `definirFogo(fogo, 0..1)`.
 */
export function criarFogo() {
  const g = new THREE.Group();
  const chamas = [];
  // Chamas GRANDES e mais amarelas que laranja: os telhados da cidade são laranja e vermelhos.
  const posicoes = [[0, 0, 0, 1.9], [-0.95, -0.1, 0.35, 1.45], [0.95, -0.1, 0.3, 1.5], [-0.45, -0.1, -0.6, 1.3], [0.5, -0.1, -0.55, 1.35]];
  const laranja = material(0xff9a1a, { emissive: 0xff6a00, emissiveIntensity: 1.2, roughness: 0.6 });
  const amarelo = material(0xfff27a, { emissive: 0xffe000, emissiveIntensity: 1.4, roughness: 0.6 });
  for (const [x, y, z, s] of posicoes) {
    const chama = new THREE.Group();
    const fora = malha(new THREE.ConeGeometry(0.42, 1.3, 14), laranja, { sombra: false });
    fora.position.y = 0.65;
    const bolaFora = malha(new THREE.SphereGeometry(0.42, 14, 10), laranja, { sombra: false });
    const dentro = malha(new THREE.ConeGeometry(0.3, 1.0, 12), amarelo, { sombra: false });
    dentro.position.set(0, 0.5, -0.2);
    const bolaDentro = malha(new THREE.SphereGeometry(0.3, 12, 8), amarelo, { sombra: false });
    bolaDentro.position.set(0, 0.05, -0.2);
    chama.add(fora, bolaFora, dentro, bolaDentro);
    chama.position.set(x, y, z);
    chama.scale.setScalar(s);
    chama.userData.escala = s;
    g.add(chama);
    chamas.push(chama);
  }
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaDeHalo(), color: 0xff8a2a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  brilho.scale.set(6, 6, 1);
  brilho.position.y = 1;
  g.add(brilho);
  const fumaca = [];
  const materialFumaca = new THREE.MeshStandardMaterial({ color: COR_VEICULO.fumaca, roughness: 1, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 7; i += 1) {
    const bola = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55 + i * 0.12, 1), materialFumaca);
    bola.position.set(Math.sin(i * 1.7) * 0.35, 2.4 + i * 0.95, Math.cos(i * 1.3) * 0.25);
    bola.userData.base = bola.position.clone();
    g.add(bola);
    fumaca.push(bola);
  }
  g.userData = { chamas, fumaca, brilho, intensidade: 1 };
  return g;
}

export function definirFogo(fogo, quanto) {
  const { chamas, fumaca, brilho } = fogo.userData;
  fogo.userData.intensidade = quanto;
  chamas.forEach(c => { c.scale.setScalar(c.userData.escala * Math.max(0.001, quanto)); c.visible = quanto > 0.02; });
  brilho.material.opacity = 0.6 * quanto;
  // Fumaça: some devagar e fica branquinha (vapor) quando o fogo apaga.
  fumaca.forEach((b, i) => {
    b.visible = i < Math.ceil(2 + 5 * quanto);
    b.material.color.setHex(quanto > 0.05 ? COR_VEICULO.fumaca : 0xeef2f6);
  });
}

/** Jato d'água: gotas azul-claras numa parábola de `de` até `para` (InstancedMesh, 36 gotas). */
export function criarJatoDeAgua() {
  const n = 36;
  const gotas = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.12, 10, 8),
    new THREE.MeshStandardMaterial({ color: COR_VEICULO.agua, roughness: 0.2, emissive: 0x2a8cff, emissiveIntensity: 0.25, transparent: true, opacity: 0.9 }),
    n,
  );
  gotas.castShadow = false;
  gotas.userData = { n };
  return gotas;
}

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
/** Posiciona as gotas ao longo da parábola. `t` faz as gotas andarem (0 = parado). */
export function posicionarJato(jato, de, para, t = 0, alturaArco = 2.2) {
  const { n } = jato.userData;
  for (let i = 0; i < n; i += 1) {
    const u = ((i / n) + t * 0.9) % 1;
    _p.lerpVectors(de, para, u);
    _p.y += Math.sin(u * Math.PI) * alturaArco;
    const s = 0.7 + 0.6 * Math.sin(u * Math.PI);
    _m.makeScale(s, s, s).setPosition(_p);
    jato.setMatrixAt(i, _m);
  }
  jato.instanceMatrix.needsUpdate = true;
}

/**
 * Guaxinim bandido: de pé, correndo, com MÁSCARA PRETA nos olhos, camiseta listrada preta e
 * branca, rabo com anéis e o BOLO roubado nos braços. Cômico, nunca assustador: sorri, sem arma.
 */
export function criarGuaxinim() {
  const g = new THREE.Group();
  const pelo = material(COR_VEICULO.guaxinim, { roughness: 0.75 });
  const claro = material(COR_VEICULO.guaxinimClaro, { roughness: 0.7 });
  const escuro = material(COR_VEICULO.guaxinimEscuro, { roughness: 0.6 });
  const listras = texturaDeListras('#1d2433', '#f7f7f7', 6);
  listras.rotation = Math.PI / 2;
  const camiseta = new THREE.MeshStandardMaterial({ color: 0xffffff, map: listras, roughness: 0.7 });

  const corpo = malha(new THREE.SphereGeometry(0.3, 20, 14), camiseta);
  corpo.scale.set(1, 1.2, 0.9);
  corpo.position.y = 0.62;
  g.add(corpo);
  const pernas = [];
  for (const lado of [-1, 1]) {
    const perna = malha(new THREE.CapsuleGeometry(0.09, 0.22, 4, 10), pelo);
    perna.position.set(lado * 0.14, 0.2, 0);
    const pe = malha(new THREE.SphereGeometry(0.1, 12, 8), escuro);
    pe.scale.set(1, 0.6, 1.4);
    pe.position.set(lado * 0.14, 0.05, -0.05);
    g.add(perna, pe);
    pernas.push(perna);
  }
  // Cabeça: redonda, focinho claro, MÁSCARA escura atravessando os olhos.
  const cabeca = new THREE.Group();
  cabeca.position.y = 1.12;
  g.add(cabeca);
  const cranio = malha(new THREE.SphereGeometry(0.3, 22, 16), pelo);
  cranio.scale.set(1.12, 0.95, 1);
  cabeca.add(cranio);
  const mascara = malha(new THREE.SphereGeometry(0.305, 22, 10, Math.PI * 0.95, Math.PI * 1.1, Math.PI * 0.36, Math.PI * 0.2), escuro, { sombra: false });
  mascara.scale.set(1.13, 0.96, 1.02);
  cabeca.add(mascara);
  const focinho = malha(new THREE.SphereGeometry(0.14, 16, 12), claro);
  focinho.scale.set(1.1, 0.8, 1);
  focinho.position.set(0, -0.08, -0.26);
  const nariz = malha(new THREE.SphereGeometry(0.055, 12, 8), escuro, { sombra: false });
  nariz.position.set(0, -0.03, -0.39);
  cabeca.add(focinho, nariz);
  for (const lado of [-1, 1]) {
    const olho = malha(new THREE.SphereGeometry(0.075, 14, 10), material(0xffffff, { roughness: 0.3 }), { sombra: false });
    olho.position.set(lado * 0.12, 0.05, -0.25);
    const pupila = malha(new THREE.SphereGeometry(0.04, 10, 8), material(0x111111), { sombra: false });
    pupila.position.set(lado * 0.12, 0.05, -0.32);
    const sobrancelha = malha(new THREE.SphereGeometry(0.06, 10, 6), claro, { sombra: false });
    sobrancelha.scale.set(1.6, 0.5, 0.6);
    sobrancelha.position.set(lado * 0.13, 0.17, -0.24);
    const orelha = malha(new THREE.SphereGeometry(0.1, 12, 8), pelo);
    orelha.scale.set(1, 1.1, 0.5);
    orelha.position.set(lado * 0.22, 0.25, 0);
    const orelhaDentro = malha(new THREE.SphereGeometry(0.06, 10, 6), escuro, { sombra: false });
    orelhaDentro.scale.set(1, 1.1, 0.4);
    orelhaDentro.position.set(lado * 0.22, 0.25, -0.04);
    cabeca.add(olho, pupila, sobrancelha, orelha, orelhaDentro);
  }
  const sorriso = malha(new THREE.TorusGeometry(0.06, 0.014, 6, 16, Math.PI), escuro, { sombra: false });
  sorriso.rotation.z = Math.PI;
  sorriso.position.set(0, -0.12, -0.36);
  cabeca.add(sorriso);
  // Rabo com anéis, levantado para trás.
  const rabo = new THREE.Group();
  rabo.position.set(0, 0.45, 0.25);
  rabo.rotation.x = -0.9;
  g.add(rabo);
  for (let i = 0; i < 5; i += 1) {
    const anel = malha(new THREE.SphereGeometry(0.11 - i * 0.008, 12, 8), i % 2 === 0 ? pelo : escuro);
    anel.scale.set(1, 1, 1.15);
    anel.position.set(0, 0, i * 0.15);
    rabo.add(anel);
  }
  // Braços segurando o bolo roubado na frente da barriga.
  const bracos = [];
  for (const lado of [-1, 1]) {
    const braco = malha(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), pelo);
    braco.position.set(lado * 0.24, 0.72, -0.18);
    braco.rotation.x = -1.1;
    g.add(braco);
    bracos.push(braco);
  }
  const maos = new THREE.Object3D();
  maos.position.set(0, 0.78, -0.42);
  g.add(maos);
  const contato = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.02;
  g.add(contato);
  g.userData = { cabeca, rabo, pernas, bracos, maos, tipo: 'guaxinim' };
  return g;
}

/**
 * Obra no lote de um prédio: tapume laranja e branco, guindaste amarelo (marco de longe) e o
 * prédio que cresce. `definirEtapaDaObra(obra, 0..3)`: 0 buraco com terra, 1 térreo,
 * 2 primeiro andar, 3 pronto (pintado, com laço de inauguração).
 */
export function criarObra({ largura = 6, profundidade = 5, cor = 0xf7d774 } = {}) {
  const g = new THREE.Group();
  const tapumeTex = texturaDeListras('#ff7a1a', '#ffffff', 10);
  const tapume = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tapumeTex, roughness: 0.6 });
  // Tapume em U (aberto na frente, onde a betoneira encosta), recuado 0,4 m do lote.
  const alturaTapume = 0.9;
  const lados = [
    [largura + 0.6, 0, -profundidade - 0.3, 0],
    [profundidade + 0.3, -(largura / 2 + 0.3), -profundidade / 2 - 0.15, Math.PI / 2],
    [profundidade + 0.3, largura / 2 + 0.3, -profundidade / 2 - 0.15, Math.PI / 2],
  ];
  const tapumes = new THREE.Group();
  for (const [comp, x, z, rot] of lados) {
    const placa = malha(new THREE.BoxGeometry(comp, alturaTapume, 0.08), tapume);
    placa.position.set(x, alturaTapume / 2, z);
    placa.rotation.y = rot;
    tapumes.add(placa);
  }
  g.add(tapumes);
  const terra = malha(new THREE.BoxGeometry(largura, 0.12, profundidade), material(COR_VEICULO.terra, { roughness: 1 }));
  terra.position.set(0, 0.06, -profundidade / 2);
  g.add(terra);
  const monte = malha(new THREE.SphereGeometry(0.9, 14, 10), material(0x9c6a45, { roughness: 1 }));
  monte.scale.set(1.2, 0.5, 1);
  monte.position.set(-largura / 2 + 1.3, 0.1, -profundidade + 1.2);
  g.add(monte);

  // Andares: laje + 4 colunas de concreto; o último ganha paredes e janelas na etapa 3.
  const concreto = material(COR_VEICULO.concreto, { roughness: 0.9 });
  const alturaAndar = 2.2;
  const andares = [];
  for (let a = 0; a < 2; a += 1) {
    const andar = new THREE.Group();
    andar.position.y = a * alturaAndar;
    const laje = malha(new THREE.BoxGeometry(largura - 0.6, 0.25, profundidade - 0.6), concreto);
    laje.position.set(0, 0.25, -profundidade / 2);
    andar.add(laje);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const coluna = malha(new THREE.BoxGeometry(0.32, alturaAndar, 0.32), concreto);
      coluna.position.set(x * (largura / 2 - 0.55), 0.25 + alturaAndar / 2, -profundidade / 2 + z * (profundidade / 2 - 0.55));
      andar.add(coluna);
    }
    g.add(andar);
    andares.push(andar);
  }
  const telhado = malha(new THREE.BoxGeometry(largura - 0.6, 0.25, profundidade - 0.6), concreto);
  telhado.position.set(0, 0.25 + 2 * alturaAndar, -profundidade / 2);
  g.add(telhado);
  // Andaime amarelo na frente.
  const amarelo = material(COR_VEICULO.amareloObra, { roughness: 0.5 });
  const andaime = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const tubo = malha(new THREE.CylinderGeometry(0.05, 0.05, 4.6, 8), amarelo);
    tubo.position.set(-largura / 2 + 0.5 + i * ((largura - 1) / 3), 2.3, 0.35);
    andaime.add(tubo);
  }
  for (const y of [1.2, 2.4, 3.6]) {
    const tabua = malha(new THREE.BoxGeometry(largura - 0.8, 0.07, 0.4), material(0xc8935a));
    tabua.position.set(0, y, 0.35);
    andaime.add(tabua);
  }
  g.add(andaime);
  // Prédio pronto (etapa 3): paredes pintadas, janelas e laço vermelho.
  const pronto = new THREE.Group();
  const paredes = malha(new THREE.BoxGeometry(largura - 0.5, 2 * alturaAndar + 0.25, profundidade - 0.5), material(cor, { roughness: 0.8 }));
  paredes.position.set(0, 0.25 + alturaAndar + 0.12, -profundidade / 2);
  pronto.add(paredes);
  for (let a = 0; a < 2; a += 1) {
    for (let i = -1; i <= 1; i += 1) {
      const janela = caixa(0.9, 0.8, 0.06, COR.vidro, { roughness: 0.1, metalness: 0.3 });
      janela.position.set(i * (largura / 3.4), 1.6 + a * alturaAndar, -0.2);
      pronto.add(janela);
    }
  }
  const laco = malha(new THREE.BoxGeometry(largura + 0.2, 0.2, 0.05), material(0xe8333a, { emissive: 0x801010, emissiveIntensity: 0.2 }));
  laco.position.set(0, 1.3, 0.1);
  pronto.add(laco);
  g.add(pronto);
  // Guindaste: torre treliçada (caixa amarela vazada por listras), lança e contrapeso.
  const guindaste = new THREE.Group();
  guindaste.position.set(largura / 2 - 0.7, 0, -profundidade + 0.7);
  const torre = malha(new THREE.BoxGeometry(0.45, 7.2, 0.45), amarelo);
  torre.position.y = 3.6;
  const lanca = malha(new THREE.BoxGeometry(5.6, 0.32, 0.32), amarelo);
  lanca.position.set(-1.9, 7.2, 0);
  const contrapeso = caixa(0.8, 0.6, 0.6, COR_VEICULO.concretoEscuro);
  contrapeso.position.set(1.1, 7.0, 0);
  const cabo = malha(new THREE.CylinderGeometry(0.02, 0.02, 2.4, 6), material(COR_VEICULO.escuro), { sombra: false });
  cabo.position.set(-3.8, 5.95, 0);
  const gancho = caixa(0.5, 0.4, 0.5, COR_VEICULO.bombeiro);
  gancho.position.set(-3.8, 4.6, 0);
  guindaste.add(torre, lanca, contrapeso, cabo, gancho);
  g.add(guindaste);
  // Ponto onde o cimento cai (na frente, aberto) e o monte de cimento que cresce.
  const montinho = malha(new THREE.SphereGeometry(0.7, 16, 10), material(COR_VEICULO.concretoEscuro, { roughness: 0.6 }));
  montinho.scale.set(1.1, 0.45, 1);
  montinho.position.set(0, 0.15, 0.2);
  g.add(montinho);
  g.userData = { andares, telhado, andaime, pronto, guindaste, tapumes, terra, monte, montinho, etapa: 0, tipo: 'obra' };
  definirEtapaDaObra(g, 0);
  return g;
}

export function definirEtapaDaObra(obra, etapa) {
  const u = obra.userData;
  u.etapa = etapa;
  u.andares[0].visible = etapa >= 1;
  u.andares[1].visible = etapa >= 2;
  u.telhado.visible = etapa >= 2;
  u.andaime.visible = etapa >= 1 && etapa < 3;
  u.pronto.visible = etapa >= 3;
  u.terra.visible = etapa < 3;
  u.monte.visible = etapa < 2;
  u.montinho.visible = false;
  // Pronto: sai o guindaste e o tapume (fica o prédio com o laço da inauguração).
  u.guindaste.visible = etapa < 3;
  u.tapumes.visible = etapa < 3;
}

/** Buraco na rua: mancha escura irregular, borda rachada e 4 cones. `remendo` = depois. */
export function criarBuracoNaRua() {
  const g = new THREE.Group();
  const forma = new THREE.Shape();
  for (let i = 0; i <= 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    const r = 0.9 + 0.22 * Math.sin(a * 3 + 0.5) + 0.1 * Math.cos(a * 5);
    if (i === 0) forma.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else forma.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const borda = malha(new THREE.ShapeGeometry(forma), material(0x6b6f76, { roughness: 1 }), { sombra: false });
  borda.rotation.x = -Math.PI / 2;
  borda.scale.setScalar(1.25);
  borda.position.y = 0.205;
  const buraco = malha(new THREE.ShapeGeometry(forma), material(0x1c1e22, { roughness: 1 }), { sombra: false });
  buraco.rotation.x = -Math.PI / 2;
  buraco.position.y = 0.21;
  g.add(borda, buraco);
  const remendo = malha(new THREE.ShapeGeometry(forma), material(COR_VEICULO.concreto, { roughness: 0.8 }), { sombra: false });
  remendo.rotation.x = -Math.PI / 2;
  remendo.scale.setScalar(1.3);
  remendo.position.y = 0.215;
  remendo.visible = false;
  g.add(remendo);
  const cones = [];
  for (const [x, z] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) {
    const cone = new THREE.Group();
    const corpo = malha(new THREE.ConeGeometry(0.22, 0.6, 14), material(0xff7a1a, { roughness: 0.5 }));
    corpo.position.y = 0.5;
    const faixa = malha(new THREE.CylinderGeometry(0.12, 0.155, 0.12, 14), material(0xffffff), { sombra: false });
    faixa.position.y = 0.52;
    const base = caixa(0.5, 0.06, 0.5, 0xff7a1a);
    base.position.y = 0.23;
    cone.add(corpo, faixa, base);
    cone.position.set(x, 0, z);
    g.add(cone);
    cones.push(cone);
  }
  g.userData = { buraco, borda, remendo, cones, tipo: 'buraco' };
  return g;
}

/**
 * Carro sem combustível: carrinho de outra cor, parado na faixa, com o pisca-alerta laranja e
 * o balão de pensamento com a bomba de combustível (desenhada em canvas, sem baixar figura).
 */
export function criarCarroSemCombustivel(cor = 0xff8fc8) {
  const g = criarCarrinho(cor);
  const piscas = [];
  for (const [x, z] of [[-0.62, -1.16], [0.62, -1.16], [-0.62, 1.16], [0.62, 1.16]]) {
    const pisca = malha(new THREE.SphereGeometry(0.1, 12, 8), material(0xffa21f, { emissive: 0xff8a00, emissiveIntensity: 1.2 }), { sombra: false });
    pisca.position.set(x, 0.66, z);
    g.add(pisca);
    piscas.push(pisca);
  }
  g.userData.piscas = piscas;
  g.userData.tipo = 'semCombustivel';
  return g;
}

/** Ícone desenhado da bomba de combustível (para o balão de pensamento e o painel). */
export function desenharBombaDeCombustivel(ctx, tamanho) {
  const s = tamanho / 100;
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = '#2f9e44';
  ctx.strokeStyle = '#1d2433';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(24, 18, 38, 64, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(30, 26, 26, 18, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1d2433';
  ctx.fillRect(18, 80, 50, 8);
  ctx.beginPath();
  ctx.moveTo(62, 34);
  ctx.lineTo(74, 34);
  ctx.lineTo(78, 64);
  ctx.lineTo(70, 66);
  ctx.stroke();
  ctx.restore();
}

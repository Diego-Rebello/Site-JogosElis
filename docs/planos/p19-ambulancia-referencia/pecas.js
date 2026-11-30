/**
 * pecas.js — referência de arte da P19 (Ambulância): ambulância, maca, paciente, hospital,
 * balão de socorro e coração.
 *
 * ALVO VISUAL, não código de produção. Nas Etapas A1 a A3 do plano o executor leva estas
 * funções para `rael/passeio-na-cidade/cena/veiculos.js` (ambulância, A1),
 * `cena/pecas-cidade.js` (hospital, A2) e `cena/pecas-missoes.js` (maca, paciente, balão e
 * coração, A3), juntando as partes paradas por material (`juntarPorMaterial`), como os outros
 * veículos.
 *
 * Convenção igual à dos outros veículos: frente em −z, chão em y = 0, o jogo usa escala 1,2.
 * `userData.corpo`, `userData.rodas` e `userData.luzes` como nos outros; mais `portas` (as duas
 * portas de trás, que abrem) e `saidaMaca` (onde a maca encosta no chão, atrás do veículo).
 */
import * as THREE from 'three';
import { COR, material, texturaDeHalo } from '../../../rael/passeio-na-cidade/cena/materiais.js';
import { caixa, caixaRedonda, malha } from '../../../rael/passeio-na-cidade/cena/pecas.js';
import { criarBichinho } from '../../../rael/passeio-na-cidade/cena/pecas-cidade.js';

export const COR_AMBULANCIA = Object.freeze({
  branco: 0xf6f7fb,
  vermelho: 0xe8333a,
  cromado: 0xe9edf2,
  escuro: 0x2b2f36,
  interior: 0x46505f,
  luzVermelha: 0xff2a2a,
  luzBranca: 0xfff1c9,
  metal: 0xc9d1db,
  colchao: 0xf4f6fa,
  cobertor: 0x6db8ff,
  hospital: 0xf7f9fc,
  hospitalRodape: 0xd5dce6,
  moldura: 0xc3cfdd,
  heliponto: 0x5b6370,
  galo: 0xff9db0,
  gelo: 0x9fdcff,
  curativo: 0xf2c48d,
  bochechaFebre: 0xff5a5a,
});

// ------------------------------------------------------------------ desenhos em canvas
/** Cruz vermelha de pontas arredondadas, centrada num quadrado de lado `tamanho`. */
export function desenharCruz(ctx, tamanho, cor = '#e8333a') {
  const braco = tamanho * 0.32;
  const comprimento = tamanho * 0.9;
  const margem = (tamanho - comprimento) / 2;
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.roundRect((tamanho - braco) / 2, margem, braco, comprimento, braco * 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(margem, (tamanho - braco) / 2, comprimento, braco, braco * 0.2);
  ctx.fill();
}

/** Coração vermelho (o paciente curado). */
export function desenharCoracao(ctx, tamanho, cor = '#ff4f7b') {
  const s = tamanho / 100;
  ctx.fillStyle = cor;
  ctx.beginPath();
  ctx.moveTo(50 * s, 88 * s);
  ctx.bezierCurveTo(10 * s, 60 * s, 2 * s, 34 * s, 18 * s, 18 * s);
  ctx.bezierCurveTo(32 * s, 4 * s, 48 * s, 12 * s, 50 * s, 26 * s);
  ctx.bezierCurveTo(52 * s, 12 * s, 68 * s, 4 * s, 82 * s, 18 * s);
  ctx.bezierCurveTo(98 * s, 34 * s, 90 * s, 60 * s, 50 * s, 88 * s);
  ctx.fill();
}

const cacheTexturas = new Map();
function texturaDeCanvas(chave, largura, altura, pintar) {
  if (cacheTexturas.has(chave)) return cacheTexturas.get(chave);
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  pintar(tela.getContext('2d'));
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  cacheTexturas.set(chave, textura);
  return textura;
}

/** Placa redonda: fundo branco, borda vermelha e a cruz (igual às placas das lojas). */
export function texturaDaPlacaDoHospital() {
  return texturaDeCanvas('placa-hospital', 256, 256, c => {
    c.fillStyle = '#e8333a';
    c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.fill();
    c.translate(128 - 70, 128 - 70);
    desenharCruz(c, 140);
  });
}

/** Faixa vermelha da marquise com o nome em caixa alta (para o adulto; a criança vê a cor). */
function texturaDaFaixa(texto) {
  return texturaDeCanvas(`faixa-${texto}`, 1024, 128, c => {
    c.fillStyle = '#e8333a';
    c.fillRect(0, 0, 1024, 128);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 78px "Fredoka One", system-ui, sans-serif';
    c.fillText(texto, 512, 70);
  });
}

/** Heliponto: círculo escuro, anel branco e o H. */
function texturaDoHeliponto() {
  return texturaDeCanvas('heliponto', 256, 256, c => {
    c.fillStyle = '#5b6370';
    c.beginPath(); c.arc(128, 128, 126, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 12;
    c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ffffff';
    c.fillRect(78, 66, 26, 124);
    c.fillRect(152, 66, 26, 124);
    c.fillRect(78, 115, 100, 26);
  });
}

/**
 * Balão de fala branco com rabicho e um desenho (o mesmo formato de `balaoDesenhado` do jogo,
 * que já existe em `cena/pecas-missoes.js`: lá é só passar `desenharCruz`).
 */
export function balaoComDesenho(desenhar, escala = 2.2) {
  const tela = document.createElement('canvas');
  tela.width = 256;
  tela.height = 256;
  const ctx = tela.getContext('2d');
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.beginPath(); ctx.roundRect(28, 22, 200, 174, 48); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1d2433';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.roundRect(24, 14, 200, 174, 48); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(106, 184); ctx.lineTo(128, 226); ctx.lineTo(154, 184); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillRect(102, 174, 56, 16);
  ctx.save();
  ctx.translate(124 - 64, 100 - 64);
  desenhar(ctx, 128);
  ctx.restore();
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
  sprite.scale.set(escala, escala, 1);
  sprite.renderOrder = 6;
  return sprite;
}

/** Coração flutuante (sprite), sem balão. */
export function criarCoracao(tamanho = 0.9) {
  const textura = texturaDeCanvas('coracao', 128, 128, c => desenharCoracao(c, 128));
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura, transparent: true, depthWrite: false }));
  sprite.scale.set(tamanho, tamanho, 1);
  sprite.renderOrder = 6;
  return sprite;
}

// ------------------------------------------------------------------ peças comuns de veículo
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

function luzDaSirene(grupo, cor, { x, y, z, largura = 0.4, altura = 0.18, profundidade = 0.26 }) {
  // Material próprio de cada luz (o cache de `material()` faria todas piscarem juntas).
  const luz = caixaRedonda(largura, altura, profundidade, 0.07, new THREE.MeshStandardMaterial({
    color: cor, emissive: cor, emissiveIntensity: 0.15, roughness: 0.2,
  }));
  luz.position.set(x, y, z);
  luz.castShadow = false;
  grupo.add(luz);
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texturaDeHalo(), color: cor, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  brilho.scale.set(1.1, 1.1, 1);
  brilho.position.set(x, y + 0.1, z);
  brilho.visible = false;
  grupo.add(brilho);
  luz.userData.brilho = brilho;
  return luz;
}

/**
 * Pisca da ambulância: as luzes pares e as ímpares se alternam ~3 vezes por segundo.
 * (No jogo, generalizar o `piscarLuzes` de `cena/veiculos.js` para `i % 2`, porque a
 * ambulância tem 4 luzes e os outros veículos têm 2.)
 */
export function piscarLuzesDaAmbulancia(veiculo, t, ligada = true) {
  (veiculo.userData.luzes || []).forEach((luz, i) => {
    const acesa = ligada && Math.floor(t * 6) % 2 === i % 2;
    luz.material.emissiveIntensity = acesa ? 1.5 : 0.15;
    luz.userData.brilho.visible = acesa;
  });
}

// ------------------------------------------------------------------ 1. ambulância
/**
 * Ambulância tipo furgão-baú: cabine branca na frente e um BAÚ BRANCO mais alto e mais largo
 * atrás, com faixa vermelha em volta, cruz vermelha nas laterais e uma CRUZ VERMELHA GRANDE
 * NO TETO (de cima, que é como a câmera do jogo vê, é ela que diz “ambulância”). Barra de
 * luzes vermelha e branca na cabine e duas luzes vermelhas nos cantos de trás do baú.
 * Atrás, duas portas que abrem (dobradiças nas bordas de fora) e o degrau cromado.
 */
export function criarAmbulancia() {
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  g.add(corpo);
  const branco = material(COR_AMBULANCIA.branco, { roughness: 0.35, metalness: 0.1 });
  const vermelho = material(COR_AMBULANCIA.vermelho, { roughness: 0.4 });
  const vidro = material(COR.vidro, { roughness: 0.08, metalness: 0.3 });

  // Cabine: z de −1,83 a −0,78.
  const zCabine = -1.3;
  const compCabine = 1.05;
  const altCabine = 1.15;
  const cabine = caixaRedonda(1.56, altCabine, compCabine, 0.22, branco);
  cabine.position.set(0, 0.42 + altCabine / 2, zCabine);
  const parabrisa = caixaRedonda(1.36, 0.48, 0.2, 0.08, vidro);
  parabrisa.position.set(0, 0.42 + altCabine - 0.36, zCabine - compCabine / 2 + 0.06);
  parabrisa.castShadow = false;
  corpo.add(cabine, parabrisa);
  for (const lado of [-1, 1]) {
    const janela = caixa(0.04, 0.4, 0.58, COR.vidro, { roughness: 0.08, metalness: 0.3 });
    janela.position.set(lado * 0.79, 0.42 + altCabine - 0.37, zCabine - 0.05);
    janela.castShadow = false;
    const faixaCabine = caixa(0.03, 0.2, compCabine - 0.1, vermelho);
    faixaCabine.position.set(lado * 0.795, 0.8, zCabine);
    faixaCabine.castShadow = false;
    const farol = malha(
      new THREE.SphereGeometry(0.14, 16, 12),
      material(0xfffbe6, { emissive: 0xfff3b0, emissiveIntensity: 0.9 }),
      { sombra: false },
    );
    farol.scale.z = 0.5;
    farol.position.set(lado * 0.5, 0.62, zCabine - compCabine / 2 - 0.02);
    corpo.add(janela, faixaCabine, farol);
  }
  const parachoque = caixaRedonda(1.62, 0.22, 0.2, 0.08, COR_AMBULANCIA.cromado, { roughness: 0.4, metalness: 0.4 });
  parachoque.position.set(0, 0.36, zCabine - compCabine / 2 - 0.06);
  corpo.add(parachoque);
  // Faixa vermelha no capô (de cima, a frente também é “de ambulância”).
  const faixaCapo = caixa(1.2, 0.03, 0.22, vermelho);
  faixaCapo.position.set(0, 0.42 + altCabine + 0.005, zCabine - 0.2);
  faixaCapo.castShadow = false;
  corpo.add(faixaCapo);

  // Baú: z de −0,78 a 1,72, mais alto (topo em y = 2,2) e mais largo que a cabine.
  const zBau = 0.47;
  const compBau = 2.5;
  const altBau = 1.78;
  const largBau = 1.74;
  const bau = caixaRedonda(largBau, altBau, compBau, 0.14, branco);
  bau.position.set(0, 0.42 + altBau / 2, zBau);
  corpo.add(bau);
  const topoBau = 0.42 + altBau;
  for (const lado of [-1, 1]) {
    const faixa = caixa(0.03, 0.28, compBau - 0.12, vermelho);
    faixa.position.set(lado * (largBau / 2 + 0.01), 1.0, zBau);
    faixa.castShadow = false;
    const cruzV = caixa(0.03, 0.66, 0.22, vermelho);
    const cruzH = caixa(0.03, 0.22, 0.66, vermelho);
    for (const parte of [cruzV, cruzH]) {
      parte.position.set(lado * (largBau / 2 + 0.012), 1.62, zBau + 0.35);
      parte.castShadow = false;
      corpo.add(parte);
    }
    const janelinha = caixa(0.03, 0.34, 0.5, COR.vidro, { roughness: 0.08, metalness: 0.3 });
    janelinha.position.set(lado * (largBau / 2 + 0.012), 1.62, zBau - 0.75);
    janelinha.castShadow = false;
    corpo.add(faixa, janelinha);
  }
  // Cruz grande no teto e um friso vermelho na borda do teto.
  const cruzTetoV = caixa(0.36, 0.03, 1.3, vermelho);
  const cruzTetoH = caixa(1.3, 0.03, 0.36, vermelho);
  for (const parte of [cruzTetoV, cruzTetoH]) {
    parte.position.set(0, topoBau + 0.012, zBau + 0.1);
    parte.castShadow = false;
    corpo.add(parte);
  }

  // Interior escuro (aparece quando as portas abrem).
  const interior = caixa(largBau - 0.24, altBau - 0.3, 0.02, COR_AMBULANCIA.interior);
  interior.position.set(0, 0.42 + altBau / 2, zBau + compBau / 2 + 0.012);
  interior.castShadow = false;
  corpo.add(interior);

  // Portas de trás: pivô na borda de fora; abrir = girar para fora (ver abrirPortas).
  const portas = [-1, 1].map(lado => {
    const pivo = new THREE.Group();
    pivo.position.set(lado * (largBau / 2 - 0.02), 0, zBau + compBau / 2 + 0.035);
    const larguraPorta = largBau / 2 - 0.03;
    const folha = caixaRedonda(larguraPorta, altBau - 0.12, 0.06, 0.03, branco);
    folha.position.set(-lado * larguraPorta / 2, 0.42 + altBau / 2, 0);
    const faixa = caixa(larguraPorta, 0.28, 0.07, vermelho);
    faixa.position.set(-lado * larguraPorta / 2, 1.0, 0.002);
    faixa.castShadow = false;
    const janela = caixa(larguraPorta - 0.3, 0.42, 0.07, COR.vidro, { roughness: 0.08, metalness: 0.3 });
    janela.position.set(-lado * larguraPorta / 2, 1.78, 0.002);
    janela.castShadow = false;
    const macaneta = caixa(0.05, 0.16, 0.06, COR_AMBULANCIA.escuro);
    macaneta.position.set(-lado * (larguraPorta - 0.1), 1.3, 0.04);
    pivo.add(folha, faixa, janela, macaneta);
    pivo.userData.lado = lado;
    corpo.add(pivo);
    return pivo;
  });
  const degrau = caixaRedonda(1.4, 0.08, 0.28, 0.03, COR_AMBULANCIA.cromado, { roughness: 0.4, metalness: 0.4 });
  degrau.position.set(0, 0.36, zBau + compBau / 2 + 0.16);
  corpo.add(degrau);

  // Luzes: barra vermelha e branca na cabine, duas vermelhas nos cantos de trás do baú.
  const base = caixaRedonda(1.1, 0.1, 0.3, 0.04, COR_AMBULANCIA.escuro);
  base.position.set(0, 0.42 + altCabine + 0.06, zCabine + 0.05);
  corpo.add(base);
  const yBarra = 0.42 + altCabine + 0.18;
  const luzes = [
    luzDaSirene(corpo, COR_AMBULANCIA.luzVermelha, { x: 0.27, y: yBarra, z: zCabine + 0.05, largura: 0.5 }),
    luzDaSirene(corpo, COR_AMBULANCIA.luzBranca, { x: -0.27, y: yBarra, z: zCabine + 0.05, largura: 0.5 }),
    luzDaSirene(corpo, COR_AMBULANCIA.luzVermelha, { x: -0.68, y: topoBau + 0.1, z: zBau + compBau / 2 - 0.16, largura: 0.26, altura: 0.16, profundidade: 0.22 }),
    luzDaSirene(corpo, COR_AMBULANCIA.luzVermelha, { x: 0.68, y: topoBau + 0.1, z: zBau + compBau / 2 - 0.16, largura: 0.26, altura: 0.16, profundidade: 0.22 }),
  ];

  const listaRodas = rodas(g, [[-0.7, -1.2], [0.7, -1.2], [-0.72, 1.0], [0.72, 1.0]], 0.33);
  sombraDeContato(g, 2.1, 4.1);
  g.userData = {
    corpo,
    rodas: listaRodas,
    luzes,
    portas,
    // Ponto no chão, atrás das portas, onde a maca desce (coordenadas do modelo).
    saidaMaca: new THREE.Vector3(0, 0, zBau + compBau / 2 + 0.95),
    tipo: 'ambulancia',
  };
  return g;
}

/** Abre as portas de trás: `quanto` de 0 (fechadas) a 1 (abertas, ~110°). */
export function abrirPortas(ambulancia, quanto) {
  for (const porta of ambulancia.userData.portas) {
    porta.rotation.y = porta.userData.lado * quanto * 1.92;
  }
}

// ------------------------------------------------------------------ 2. maca e paciente
/**
 * Maca: quadro de metal, colchão branco, travesseiro e cobertor azul-claro; 4 rodinhas.
 * Cabeceira em −z. `userData.assento` = onde o paciente senta (coordenadas da maca).
 */
export function criarMaca() {
  const g = new THREE.Group();
  const metal = material(COR_AMBULANCIA.metal, { roughness: 0.35, metalness: 0.5 });
  const quadro = caixaRedonda(0.64, 0.07, 1.62, 0.03, metal);
  quadro.position.y = 0.52;
  g.add(quadro);
  for (const [x, z] of [[-0.25, -0.66], [0.25, -0.66], [-0.25, 0.66], [0.25, 0.66]]) {
    const perna = malha(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 8), metal);
    perna.position.set(x, 0.3, z);
    const rodinha = malha(new THREE.SphereGeometry(0.075, 12, 8), material(COR_AMBULANCIA.escuro));
    rodinha.position.set(x, 0.075, z);
    g.add(perna, rodinha);
  }
  const colchao = caixaRedonda(0.6, 0.14, 1.56, 0.05, COR_AMBULANCIA.colchao);
  colchao.position.y = 0.62;
  const travesseiro = caixaRedonda(0.5, 0.13, 0.32, 0.06, 0xffffff);
  travesseiro.position.set(0, 0.74, -0.56);
  const cobertor = caixaRedonda(0.66, 0.1, 0.86, 0.04, COR_AMBULANCIA.cobertor);
  cobertor.position.set(0, 0.72, 0.33);
  const alca = caixa(0.56, 0.04, 0.04, COR_AMBULANCIA.metal);
  alca.position.set(0, 0.72, 0.83);
  g.add(colchao, travesseiro, cobertor, alca);
  g.userData = { assento: new THREE.Vector3(0, 0.66, -0.3) };
  return g;
}

/**
 * Paciente: um bichinho da cidade (`criarBichinho`) com o dodói. Sem dodói (`null`), é o
 * paciente da Fase A. Dodóis da Fase B, todos NA CABEÇA (é o que a câmera de cima mostra):
 * 'galo' (bateu a cabeça), 'arranhao' (ralou a testa), 'febre' (bochechas vermelhas e
 * termômetro). Curado: 'gelo' (bolsa de gelo no galo), 'curativo' (na testa); a febre curada
 * é o bichinho sem nada, com o coração em cima (`criarCoracao`).
 */
export function criarPaciente(tipo = 'coelho', estado = null) {
  const bicho = criarBichinho(tipo);
  const { cabeca } = bicho.userData;
  if (estado === 'galo') {
    const galo = malha(new THREE.SphereGeometry(0.11, 14, 10), material(COR_AMBULANCIA.galo, { roughness: 0.5 }));
    galo.position.set(0.08, 0.27, -0.06);
    cabeca.add(galo);
  }
  if (estado === 'gelo') {
    const bolsa = caixaRedonda(0.34, 0.1, 0.26, 0.05, COR_AMBULANCIA.gelo);
    bolsa.position.set(0.04, 0.3, -0.04);
    bolsa.rotation.z = -0.25;
    const tampa = malha(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 10), material(0x2f80ed));
    tampa.position.set(0.22, 0.34, -0.04);
    tampa.rotation.z = Math.PI / 2 - 0.25;
    cabeca.add(bolsa, tampa);
  }
  if (estado === 'arranhao') {
    // Três risquinhos vermelhos na testa, do lado direito do bichinho.
    for (let i = 0; i < 3; i += 1) {
      const risco = caixaRedonda(0.16, 0.03, 0.03, 0.012, COR_AMBULANCIA.bochechaFebre);
      risco.position.set(0.1, 0.17 - i * 0.045, -0.235 + i * 0.01);
      risco.rotation.set(-0.5, 0, 0.55);
      cabeca.add(risco);
    }
  }
  if (estado === 'curativo') {
    // Curativo bege atravessado na testa, com a almofadinha clara no meio.
    const fita = caixaRedonda(0.3, 0.09, 0.035, 0.03, COR_AMBULANCIA.curativo);
    fita.position.set(0.09, 0.14, -0.245);
    fita.rotation.set(-0.5, 0, 0.55);
    const almofada = caixaRedonda(0.1, 0.07, 0.04, 0.02, 0xfff3e0);
    almofada.position.set(0.09, 0.14, -0.252);
    almofada.rotation.set(-0.5, 0, 0.55);
    cabeca.add(fita, almofada);
  }
  if (estado === 'febre') {
    for (const lado of [-1, 1]) {
      const bochecha = malha(new THREE.SphereGeometry(0.06, 10, 8), material(COR_AMBULANCIA.bochechaFebre, { roughness: 0.6 }));
      bochecha.scale.set(1, 0.6, 0.4);
      bochecha.position.set(lado * 0.17, -0.06, -0.24);
      cabeca.add(bochecha);
    }
    const termometro = malha(new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), material(0xffffff));
    termometro.rotation.set(Math.PI / 2, 0, -0.5);
    termometro.position.set(0.08, -0.12, -0.36);
    const ponta = malha(new THREE.SphereGeometry(0.03, 8, 6), material(COR_AMBULANCIA.vermelho));
    ponta.position.set(0.14, -0.12, -0.47);
    cabeca.add(termometro, ponta);
  }
  bicho.userData.estado = estado;
  return bicho;
}

// ------------------------------------------------------------------ 3. hospital
function janelaDoHospital(grupo, x, y, z, giro = 0) {
  const janela = new THREE.Group();
  const moldura = caixa(1.0, 0.95, 0.08, COR_AMBULANCIA.moldura);
  const vidroJanela = caixa(0.82, 0.77, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  const cruzV = caixa(0.06, 0.77, 0.12, COR_AMBULANCIA.moldura);
  for (const p of [moldura, vidroJanela, cruzV]) {
    p.castShadow = false;
    janela.add(p);
  }
  janela.position.set(x, y, z);
  janela.rotation.y = giro;
  grupo.add(janela);
}

/**
 * Hospital: prédio branco de térreo + 2 andares com FAIXA VERMELHA em volta, placa redonda com
 * a cruz na fachada, entrada do pronto-socorro no meio (portas de vidro que correm para os lados)
 * sob uma MARQUISE branca com faixa vermelha, e heliponto no teto. Mesma convenção do
 * `criarPredio`: frente da fachada em z = 0, o prédio cresce para −z (no mapa, `rotacaoY = π`).
 * `userData.placa` é a placa flutuante (sai para os dinâmicos, como a das lojas);
 * `userData.portas` são as duas folhas de vidro; `userData.entrada` é a porta, no chão.
 */
export function criarHospital({ largura = 7.2, profundidade = 7, andares = 2 } = {}) {
  const g = new THREE.Group();
  const alturaAndar = 2.2;
  const altura = alturaAndar * (andares + 1);
  const branco = material(COR_AMBULANCIA.hospital, { roughness: 0.7 });
  const vermelho = material(COR_AMBULANCIA.vermelho, { roughness: 0.55 });

  const corpo = caixa(largura, altura, profundidade, branco);
  corpo.position.set(0, altura / 2, -profundidade / 2);
  const rodape = caixa(largura + 0.08, 0.32, profundidade + 0.08, COR_AMBULANCIA.hospitalRodape);
  rodape.position.set(0, 0.16, -profundidade / 2);
  g.add(corpo, rodape);

  // Faixa vermelha em volta, no alto do térreo.
  for (const [l, p, x, z] of [
    [largura + 0.12, 0.08, 0, 0.03],
    [largura + 0.12, 0.08, 0, -profundidade - 0.03],
    [0.08, profundidade + 0.12, largura / 2 + 0.03, -profundidade / 2],
    [0.08, profundidade + 0.12, -largura / 2 - 0.03, -profundidade / 2],
  ]) {
    const faixa = caixa(l, 0.36, p, vermelho);
    faixa.position.set(x, alturaAndar + 0.12, z);
    faixa.castShadow = false;
    g.add(faixa);
  }

  // Laje, mureta e heliponto.
  const laje = caixa(largura - 0.1, 0.06, profundidade - 0.1, 0xb9c0c9);
  laje.position.set(0, altura + 0.03, -profundidade / 2);
  laje.castShadow = false;
  g.add(laje);
  for (const [l, p, x, z] of [
    [largura + 0.2, 0.2, 0, 0.0],
    [largura + 0.2, 0.2, 0, -profundidade],
    [0.2, profundidade, largura / 2, -profundidade / 2],
    [0.2, profundidade, -largura / 2, -profundidade / 2],
  ]) {
    const mureta = caixa(l, 0.4, p, 0xffffff);
    mureta.position.set(x, altura + 0.2, z);
    g.add(mureta);
  }
  const heliponto = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 40),
    new THREE.MeshStandardMaterial({ map: texturaDoHeliponto(), roughness: 0.8 }),
  );
  heliponto.rotation.x = -Math.PI / 2;
  heliponto.rotation.z = Math.PI; // o H fica de pé para quem olha da câmera do jogo
  heliponto.position.set(0, altura + 0.07, -profundidade + 2.15);
  heliponto.receiveShadow = true;
  g.add(heliponto);

  // Janelas dos andares (fachada e fundos) e das laterais; a coluna do meio da fachada fica
  // livre para a placa da cruz.
  const colunas = [-2.75, -1.6, 1.6, 2.75].map(x => x * (largura / 7.2));
  for (let a = 1; a <= andares; a += 1) {
    const y = alturaAndar * a + 1.1;
    for (const x of colunas) {
      janelaDoHospital(g, x, y, 0.04);
      janelaDoHospital(g, x, y, -profundidade - 0.04, Math.PI);
    }
    janelaDoHospital(g, 0, y, -profundidade - 0.04, Math.PI);
    for (const z of [-profundidade * 0.25, -profundidade * 0.5, -profundidade * 0.75]) {
      janelaDoHospital(g, largura / 2 + 0.04, y, z, Math.PI / 2);
      janelaDoHospital(g, -largura / 2 - 0.04, y, z, -Math.PI / 2);
    }
  }
  const placaFachada = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 40),
    new THREE.MeshBasicMaterial({ map: texturaDaPlacaDoHospital() }),
  );
  placaFachada.position.set(0, alturaAndar * 1.5 + 1.1, 0.06);
  g.add(placaFachada);

  // Térreo: vitrines dos lados e a entrada do pronto-socorro no meio.
  for (const lado of [-1, 1]) {
    const vitrine = caixa(1.9, 1.25, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
    vitrine.position.set(lado * 2.45 * (largura / 7.2), 1.2, 0.05);
    vitrine.castShadow = false;
    g.add(vitrine);
  }
  const batente = caixa(2.3, 2.3, 0.08, COR_AMBULANCIA.escuro);
  batente.position.set(0, 1.15, 0.03);
  batente.castShadow = false;
  g.add(batente);
  const portas = [-1, 1].map(lado => {
    const folha = caixa(1.0, 2.05, 0.08, COR.vidro, { roughness: 0.1, metalness: 0.2 });
    folha.position.set(lado * 0.52, 1.08, 0.09);
    folha.castShadow = false;
    folha.userData.xFechada = lado * 0.52;
    folha.userData.lado = lado;
    g.add(folha);
    return folha;
  });
  // Faixa vermelha no chão da entrada (onde a maca entra).
  const tapete = caixa(2.2, 0.03, 1.3, COR_AMBULANCIA.vermelho);
  tapete.position.set(0, 0.015, 0.7);
  tapete.castShadow = false;
  g.add(tapete);

  // Marquise sobre a calçada, com colunas e a faixa vermelha “PRONTO-SOCORRO”.
  const marquise = caixaRedonda(3.6, 0.22, 1.7, 0.06, branco);
  marquise.position.set(0, 2.62, 0.85);
  g.add(marquise);
  const faixaMarquise = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 0.45),
    new THREE.MeshBasicMaterial({ map: texturaDaFaixa('PRONTO-SOCORRO') }),
  );
  faixaMarquise.position.set(0, 2.62, 1.711);
  g.add(faixaMarquise);
  for (const lado of [-1, 1]) {
    const coluna = malha(new THREE.CylinderGeometry(0.08, 0.08, 2.52, 12), branco);
    coluna.position.set(lado * 1.62, 1.26, 1.52);
    g.add(coluna);
  }

  // Placa flutuante (sprite) sobre a frente do telhado: a mesma das lojas, com a cruz.
  const placa = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaDaPlacaDoHospital(), depthWrite: false }));
  placa.scale.set(1.8, 1.8, 1);
  placa.position.set(0, altura + 1.5, -0.35);
  placa.renderOrder = 5;
  g.add(placa);

  g.userData = { placa, portas, entrada: new THREE.Vector3(0, 0, 0.35), altura };
  return g;
}

/** Abre as portas de vidro do pronto-socorro: `quanto` de 0 a 1 (correm 0,9 m para os lados). */
export function abrirPortasDoHospital(hospital, quanto) {
  for (const folha of hospital.userData.portas) {
    folha.position.x = folha.userData.xFechada + folha.userData.lado * 0.9 * quanto;
  }
}

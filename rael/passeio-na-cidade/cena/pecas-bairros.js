/**
 * pecas-bairros.js — peças 3D da Cidade Grande (P20, Fase C): ponte fixa, pisos (terra,
 * areia, pátio, pista) e as construções especiais dos bairros (marcos e casas dos veículos).
 *
 * Como em pecas.js, nenhuma posição de mundo é fixada aqui: tudo vem por parâmetro.
 */
import * as THREE from 'three';
import { COR, fonteDosNumerosAtual, material, texturaDeListras, texturaDePlaca } from './materiais.js';
import { caixa, criarCasa, criarPredio, malha } from './pecas.js';
import { texturaDeFigura, texturaDoHeliponto } from './pecas-cidade.js';

export const COR_BAIRRO = Object.freeze({
  terra: 0xb98a5a,
  terraEscura: 0x9c6f44,
  areia: 0xf3dfa2,
  patio: 0xc9ccd1,
  pista: 0x3d434c,
  madeira: 0x9a6b45,
  madeiraEscura: 0x7a5235,
});

/** Ponte fixa de concreto, com mureta e postes de luz (o rio corre no eixo x). */
export function criarPonteFixa({ vao, meiaRua, folga = 0 }) {
  const g = new THREE.Group();
  const meia = meiaRua + folga;
  const piso = caixa(meia * 2 + 0.6, 0.35, vao + 0.8, 0xc4c0b8);
  piso.position.set(0, -0.12, vao / 2);
  g.add(piso);
  const asfalto = caixa(meiaRua * 2, 0.06, vao + 0.8, COR.asfalto, { roughness: 0.92 });
  asfalto.position.set(0, 0.08, vao / 2);
  asfalto.castShadow = false;
  g.add(asfalto);
  if (folga > 0) {
    for (const lado of [-1, 1]) {
      const calcadinha = caixa(folga, 0.16, vao + 0.8, 0xd6d0c4);
      calcadinha.position.set(lado * (meiaRua + folga / 2), 0.1, vao / 2);
      calcadinha.castShadow = false;
      g.add(calcadinha);
    }
  }
  for (const x of [-meia - 0.15, meia + 0.15]) {
    const mureta = caixa(0.3, 0.6, vao + 0.8, 0xe4ded3);
    mureta.position.set(x, 0.35, vao / 2);
    g.add(mureta);
    const faixa = caixa(0.32, 0.12, vao + 0.82, 0x2f80ed);
    faixa.position.set(x, 0.61, vao / 2);
    faixa.castShadow = false;
    g.add(faixa);
  }
  for (const z of [0, vao]) {
    for (const x of [-meia - 0.15, meia + 0.15]) {
      const pilar = caixa(0.6, 1.1, 0.6, 0xd9d2c4);
      pilar.position.set(x, 0.55, z);
      g.add(pilar);
    }
  }
  for (const z of [0.4, vao - 0.4]) {
    const viga = caixa(meia * 2 + 1.4, 0.9, 0.8, 0xb8b2a6);
    viga.position.set(0, -0.6, z);
    viga.castShadow = false;
    g.add(viga);
  }
  return g;
}

/** Piso plano (terra, areia, pátio, pista, canteiro): caixa fininha logo acima do chão. */
export function criarPiso({ x0, x1, z0, z1, cor, y = 0.03, altura = 0.04 }) {
  const piso = caixa(x1 - x0, altura, z1 - z0, cor);
  piso.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  piso.castShadow = false;
  return piso;
}

const FABRICAS = new Map();

/** Registra a fábrica de uma construção especial (`tipo` → `(item) => THREE.Object3D`). */
export function registrarEspecial(tipo, fabrica) {
  FABRICAS.set(tipo, fabrica);
}

/**
 * Cria a peça de uma construção do mapa: casa, prédio ou especial registrado.
 * Os especiais são centrados no (x, z) do item; casa e prédio têm a frente no (x, z).
 */
export function criarConstrucao(item) {
  if (item.tipo === 'casa') return criarCasa(item);
  if (item.tipo === 'predio') return criarPredio(item);
  const fabrica = FABRICAS.get(item.tipo);
  if (fabrica) return fabrica(item);
  // Sem fábrica: um bloco neutro do tamanho do item, para nunca sumir nada do mapa.
  const g = new THREE.Group();
  const altura = item.altura || 3;
  const bloco = caixa(item.largura, altura, item.profundidade, item.cor ?? 0xd9dee5);
  bloco.position.set(0, altura / 2, 0);
  g.add(bloco);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Ajudantes
// ---------------------------------------------------------------------------------------------

const cacheBasico = new Map();
function materialBasico(textura) {
  if (!cacheBasico.has(textura.uuid)) {
    cacheBasico.set(textura.uuid, new THREE.MeshBasicMaterial({ map: textura }));
  }
  return cacheBasico.get(textura.uuid);
}

const cacheTexturas = new Map();
function placaDeTexto(texto, cores) {
  const chave = `${texto}|${JSON.stringify(cores || {})}`;
  if (!cacheTexturas.has(chave)) cacheTexturas.set(chave, texturaDePlaca(texto, cores));
  return cacheTexturas.get(chave);
}

/** Placa de texto (3:1) pregada numa parede: `largura` em metros, de frente para +z. */
export function placaNaParede(texto, largura, cores) {
  const placa = malha(
    new THREE.PlaneGeometry(largura, largura / 3),
    materialBasico(placaDeTexto(texto, cores)),
    { sombra: false, recebe: false },
  );
  return placa;
}

/** Disco com figura (das figuras do jogo), de frente para +z. */
export function discoDeFigura(arquivo, raio, opcoes) {
  return malha(
    new THREE.CircleGeometry(raio, 28),
    materialBasico(texturaDeFigura(arquivo, opcoes)),
    { sombra: false, recebe: false },
  );
}

function cilindro(rTopo, rBase, altura, cor, segmentos = 10, extra) {
  return malha(new THREE.CylinderGeometry(rTopo, rBase, altura, segmentos), material(cor, extra));
}

function bolinha(raio, cor, detalhe = 0) {
  return malha(new THREE.IcosahedronGeometry(raio, detalhe), material(cor, { flatShading: true }));
}

/** Fileira de janelas (vidro com moldura) numa fachada de frente para +z. */
function janelas(g, { largura, z, andares, alturaAndar = 2.2, base = 1.1, colunas, cor = COR.vidro, moldura = 0xffffff, vaoNoMeio = 0 }) {
  const n = colunas ?? Math.max(2, Math.floor(largura / 1.7));
  for (let a = 0; a < andares; a += 1) {
    for (let c = 0; c < n; c += 1) {
      const x = -largura / 2 + (largura / n) * (c + 0.5);
      // `vaoNoMeio`: largura livre no meio da fachada (porta, placa).
      if (Math.abs(x) < vaoNoMeio / 2 + 0.5) continue;
      const y = base + a * alturaAndar;
      const m = caixa(1.0, 1.0, 0.06, moldura);
      m.position.set(x, y, z);
      m.castShadow = false;
      const v = caixa(0.8, 0.8, 0.08, cor, { roughness: 0.15, metalness: 0.1 });
      v.position.set(x, y, z + 0.01);
      v.castShadow = false;
      g.add(m, v);
    }
  }
}

/** Telhado plano com mureta branca e caixa d'água (os prédios da cidade de hoje). */
function laje(g, largura, profundidade, altura, { caixaDagua = true } = {}) {
  const topo = caixa(largura - 0.1, 0.06, profundidade - 0.1, 0xb9c0c9);
  topo.position.set(0, altura + 0.03, 0);
  topo.castShadow = false;
  g.add(topo);
  for (const [l, p, x, z] of [
    [largura + 0.2, 0.2, 0, profundidade / 2],
    [largura + 0.2, 0.2, 0, -profundidade / 2],
    [0.2, profundidade, largura / 2, 0],
    [0.2, profundidade, -largura / 2, 0],
  ]) {
    const mureta = caixa(l, 0.4, p, 0xffffff);
    mureta.position.set(x, altura + 0.2, z);
    g.add(mureta);
  }
  if (caixaDagua) {
    const cx = caixa(1.2, 0.9, 1.2, 0xd0d6dc);
    cx.position.set(largura * 0.25, altura + 0.6, -profundidade * 0.15);
    g.add(cx);
  }
}

// ---------------------------------------------------------------------------------------------
// Vila das Flores (C2)
// ---------------------------------------------------------------------------------------------

const CORES_FLORES = [0xff6fa8, 0xffd23f, 0xb07cff, 0xff8a3d, 0xffffff, 0xe8333a];

/** Canteiro de flores: caixinha de terra com folhas e flores coloridas (sem colisão). */
registrarEspecial('canteiro', ({ largura = 1.6, profundidade = 0.8, semente = 0 }) => {
  const g = new THREE.Group();
  const borda = caixa(largura, 0.28, profundidade, 0xc98b5a);
  borda.position.y = 0.14;
  const terra = caixa(largura - 0.16, 0.05, profundidade - 0.16, 0x6b4a32);
  terra.position.y = 0.29;
  terra.castShadow = false;
  g.add(borda, terra);
  const n = Math.max(2, Math.round(largura / 0.45));
  for (let k = 0; k < n; k += 1) {
    const x = -largura / 2 + (largura / n) * (k + 0.5);
    const folha = bolinha(0.2, 0x4caf50);
    folha.position.set(x, 0.4, 0);
    folha.castShadow = false;
    const flor = bolinha(0.14, CORES_FLORES[(k + semente) % CORES_FLORES.length]);
    flor.position.set(x + 0.05, 0.58, 0.04);
    flor.castShadow = false;
    g.add(folha, flor);
  }
  return g;
});

/** Cata-vento gigante (marco da Vila das Flores): mastro listrado e quatro pás coloridas. */
registrarEspecial('cataVento', ({ altura = 10 }) => {
  const g = new THREE.Group();
  const base = cilindro(0.9, 1.1, 0.6, 0xc98b5a, 12);
  base.position.y = 0.3;
  g.add(base);
  const partes = 6;
  for (let k = 0; k < partes; k += 1) {
    const pedaco = cilindro(0.22, 0.26, altura / partes, k % 2 ? 0xffffff : 0xff6fa8, 10);
    pedaco.position.y = 0.6 + (altura / partes) * (k + 0.5);
    g.add(pedaco);
  }
  // As pás ficam a 45° (para sudeste): de qualquer rua em volta dá para ver o cata-vento.
  const cabeca = new THREE.Group();
  cabeca.position.set(0, altura + 0.6, 0);
  cabeca.rotation.y = Math.PI / 4;
  g.add(cabeca);
  const eixo = bolinha(0.45, 0xffd23f, 1);
  eixo.position.set(0, 0, 0.35);
  cabeca.add(eixo);
  const cores = [0xff6fa8, 0x2f80ed, 0xffd23f, 0x2fbf5a];
  for (let k = 0; k < 4; k += 1) {
    const forma = new THREE.Shape();
    forma.moveTo(0, 0);
    forma.lineTo(3.2, 0);
    forma.lineTo(0, 3.2);
    forma.closePath();
    const pa = malha(new THREE.ExtrudeGeometry(forma, { depth: 0.08, bevelEnabled: false }), material(cores[k], { side: THREE.DoubleSide }));
    pa.position.set(0, 0, 0.25);
    pa.rotation.z = (Math.PI / 2) * k + 0.4;
    cabeca.add(pa);
  }
  return g;
});

/** Escola: dois andares amarelos, entrada com marquise, placa, sino e mastro com bandeira. */
registrarEspecial('escola', ({ largura = 16, profundidade = 8 }) => {
  const g = new THREE.Group();
  const altura = 6.6;
  const corpo = caixa(largura, altura, profundidade, 0xffd66b);
  corpo.position.y = altura / 2;
  g.add(corpo);
  const faixa = caixa(largura + 0.1, 0.35, profundidade + 0.1, 0x2f80ed);
  faixa.position.y = 2.2;
  faixa.castShadow = false;
  g.add(faixa);
  laje(g, largura, profundidade, altura, { caixaDagua: false });
  janelas(g, { largura, z: profundidade / 2 + 0.03, andares: 2, base: 1.25, alturaAndar: 2.9, vaoNoMeio: 4.2 });
  janelas(g, { largura, z: -profundidade / 2 - 0.03, andares: 2, base: 1.25, alturaAndar: 2.9 });
  // Entrada no meio: porta dupla azul e marquise.
  const porta = caixa(2.2, 2.2, 0.12, 0x2f6fe8);
  porta.position.set(0, 1.1, profundidade / 2 + 0.06);
  porta.castShadow = false;
  const marquise = caixa(4.2, 0.2, 1.8, 0xe2553f);
  marquise.position.set(0, 2.7, profundidade / 2 + 0.9);
  for (const x of [-1.9, 1.9]) {
    const pilar = caixa(0.2, 2.7, 0.2, 0xffffff);
    pilar.position.set(x, 1.35, profundidade / 2 + 1.7);
    g.add(pilar);
  }
  g.add(porta, marquise);
  const placa = placaNaParede('Escola', 5.4, { borda: '#2f6fe8', cor: '#1d4f9c' });
  placa.position.set(0, altura - 0.9, profundidade / 2 + 0.07);
  g.add(placa);
  // Torre do sino no telhado.
  const torre = caixa(2, 2.2, 2, 0xffffff);
  torre.position.set(-largura * 0.3, altura + 1.1, 0);
  const telhadoTorre = malha(new THREE.ConeGeometry(1.7, 1.6, 4), material(0xe2553f));
  telhadoTorre.position.set(-largura * 0.3, altura + 3, 0);
  telhadoTorre.rotation.y = Math.PI / 4;
  const sino = bolinha(0.45, 0xffd23f, 1);
  sino.position.set(-largura * 0.3, altura + 1.3, 1.02);
  g.add(torre, telhadoTorre, sino);
  return g;
});

/** Mastro com bandeira (sem colisão: fica no pátio). */
registrarEspecial('mastro', ({ altura = 7, cor = 0x2fbf5a }) => {
  const g = new THREE.Group();
  const haste = cilindro(0.07, 0.09, altura, 0xd9dde3, 8, { metalness: 0.4, roughness: 0.4 });
  haste.position.y = altura / 2;
  const bandeira = caixa(1.6, 1.0, 0.05, cor);
  bandeira.position.set(0.82, altura - 0.6, 0);
  const estrela = bolinha(0.22, 0xffd23f);
  estrela.position.set(0.82, altura - 0.6, 0.06);
  g.add(haste, bandeira, estrela);
  return g;
});

/** Parquinho: escorregador, balanço e caixa de areia, com cerquinha baixa. */
registrarEspecial('parquinho', ({ largura = 8, profundidade = 5 }) => {
  const g = new THREE.Group();
  const areia = caixa(largura, 0.06, profundidade, 0xf3dfa2);
  areia.position.y = 0.03;
  areia.castShadow = false;
  g.add(areia);
  // Escorregador
  const escada = caixa(0.8, 2.0, 0.3, 0x2f80ed);
  escada.position.set(-largura / 4, 1.0, -0.8);
  const plataforma = caixa(1.0, 0.15, 1.0, 0xffd23f);
  plataforma.position.set(-largura / 4, 2.0, -0.3);
  const rampa = caixa(0.8, 0.12, 3.0, 0xe8333a);
  rampa.position.set(-largura / 4, 1.05, 1.1);
  rampa.rotation.x = 0.68;
  g.add(escada, plataforma, rampa);
  // Balanço
  for (const x of [largura / 4 - 1.2, largura / 4 + 1.2]) {
    for (const z of [-0.5, 0.5]) {
      const perna = cilindro(0.06, 0.06, 2.4, 0x8e5bd8, 6);
      perna.position.set(x, 1.15, z);
      perna.rotation.x = z > 0 ? 0.25 : -0.25;
      g.add(perna);
    }
  }
  const trave = cilindro(0.07, 0.07, 2.6, 0x8e5bd8, 6);
  trave.rotation.z = Math.PI / 2;
  trave.position.set(largura / 4, 2.3, 0);
  g.add(trave);
  for (const x of [largura / 4 - 0.6, largura / 4 + 0.6]) {
    const assento = caixa(0.5, 0.08, 0.3, 0xffd23f);
    assento.position.set(x, 0.6, 0);
    const corda = caixa(0.03, 1.7, 0.03, 0x555555);
    corda.position.set(x, 1.45, 0);
    g.add(assento, corda);
  }
  return g;
});

/** Mercado: galpão largo, letreiro, vitrines e carrinhos de compras na frente. */
registrarEspecial('mercado', ({ largura = 18, profundidade = 7 }) => {
  const g = new THREE.Group();
  const altura = 4.6;
  const corpo = caixa(largura, altura, profundidade, 0xf6f1e7);
  corpo.position.y = altura / 2;
  const faixa = caixa(largura + 0.1, 1.1, profundidade + 0.1, 0x2fbf5a);
  faixa.position.y = altura - 0.55;
  g.add(corpo, faixa);
  laje(g, largura, profundidade, altura);
  const vitrine = caixa(largura * 0.7, 2.2, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  vitrine.position.set(0, 1.3, profundidade / 2 + 0.05);
  vitrine.castShadow = false;
  const porta = caixa(2.4, 2.4, 0.12, 0x9fd4f5, { roughness: 0.1 });
  porta.position.set(0, 1.2, profundidade / 2 + 0.08);
  porta.castShadow = false;
  g.add(vitrine, porta);
  const placa = placaNaParede('Mercado', 6, { borda: '#2fbf5a', cor: '#1f7a3b' });
  placa.position.set(-largura * 0.22, altura - 0.55, profundidade / 2 + 0.08);
  const figura = discoDeFigura('melancia.svg', 0.9, { borda: '#2fbf5a' });
  figura.position.set(largura * 0.22, altura - 0.55, profundidade / 2 + 0.08);
  g.add(placa, figura);
  for (let k = 0; k < 3; k += 1) {
    const cesto = caixa(0.6, 0.45, 0.8, 0xd9dde3, { metalness: 0.4, roughness: 0.4 });
    cesto.position.set(largura / 2 - 1.2 - k * 0.7, 0.75, profundidade / 2 + 1.0);
    g.add(cesto);
  }
  return g;
});

/** Estacionamento: asfalto com as vagas pintadas (sem colisão). */
/** Cores e desenho das figuras das vagas (as mesmas de `missoes/familia-lugares.js`). */
const CORES_DAS_FIGURAS = Object.freeze({
  circulo: '#e8333a', triangulo: '#2f80ed', quadrado: '#2fbf5a', estrela: '#f2b705', coracao: '#ff6fa8',
});

/** Desenha uma figura de vaga centrada em (cx, cy), com raio r, no canvas. */
export function desenharFiguraDaVaga(c, id, cx, cy, r) {
  c.save();
  c.fillStyle = CORES_DAS_FIGURAS[id] || '#ffffff';
  c.strokeStyle = '#ffffff';
  c.lineWidth = r * 0.16;
  c.lineJoin = 'round';
  c.beginPath();
  if (id === 'circulo') {
    c.arc(cx, cy, r, 0, Math.PI * 2);
  } else if (id === 'triangulo') {
    c.moveTo(cx, cy - r);
    c.lineTo(cx + r * 0.95, cy + r * 0.75);
    c.lineTo(cx - r * 0.95, cy + r * 0.75);
    c.closePath();
  } else if (id === 'quadrado') {
    c.rect(cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64);
  } else if (id === 'estrela') {
    for (let i = 0; i < 10; i += 1) {
      const raio = i % 2 === 0 ? r : r * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = cx + Math.cos(a) * raio;
      const y = cy + Math.sin(a) * raio;
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.closePath();
  } else if (id === 'coracao') {
    c.moveTo(cx, cy + r * 0.85);
    c.bezierCurveTo(cx - r * 1.2, cy + r * 0.1, cx - r * 0.95, cy - r * 0.95, cx, cy - r * 0.45);
    c.bezierCurveTo(cx + r * 0.95, cy - r * 0.95, cx + r * 1.2, cy + r * 0.1, cx, cy + r * 0.85);
    c.closePath();
  }
  c.fill();
  c.stroke();
  c.restore();
}

const cachePinturaVagas = new Map();
/**
 * Pintura do chão das vagas numa textura só (uma chamada de desenho por estacionamento): o número
 * de cada vaga em branco ou a figura colorida dela. O alto do canvas fica no fundo das vagas.
 */
function texturaDasVagas({ vagas, numeros, figuras, proporcao }) {
  const chave = `${vagas}|${numeros ? 1 : 0}|${(figuras || []).join(',')}|${proporcao.toFixed(3)}`;
  if (cachePinturaVagas.has(chave)) return cachePinturaVagas.get(chave);
  const tela = document.createElement('canvas');
  tela.width = 1024;
  tela.height = Math.max(64, Math.round(1024 * proporcao));
  const c = tela.getContext('2d');
  const passo = tela.width / vagas;
  const r = Math.min(passo * 0.34, tela.height * 0.3);
  for (let k = 0; k < vagas; k += 1) {
    const cx = (k + 0.5) * passo;
    const cy = tela.height * 0.42;
    if (figuras?.[k]) {
      desenharFiguraDaVaga(c, figuras[k], cx, cy, r);
    } else if (numeros) {
      c.fillStyle = '#ffffff';
      c.font = `${Math.round(r * 2)}px ${fonteDosNumerosAtual()}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(k + 1), cx, cy + r * 0.08);
    }
  }
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  cachePinturaVagas.set(chave, textura);
  return textura;
}

registrarEspecial('estacionamento', ({ largura = 24, profundidade = 7, vagas = 8, numeros = false, figuras = null }) => {
  const g = new THREE.Group();
  const piso = caixa(largura, 0.05, profundidade, COR.asfalto, { roughness: 0.92 });
  piso.position.y = 0.025;
  piso.castShadow = false;
  g.add(piso);
  const passo = largura / vagas;
  for (let k = 0; k <= vagas; k += 1) {
    const linha = caixa(0.14, 0.02, profundidade * 0.55, 0xffffff);
    linha.position.set(-largura / 2 + k * passo, 0.06, -profundidade * 0.2);
    linha.castShadow = false;
    g.add(linha);
  }
  // P20, D3: números (mercado) ou figuras (estádio) pintados no chão de cada vaga.
  if (numeros || figuras) {
    const fundoDaPintura = profundidade * 0.55;
    const mat = new THREE.MeshBasicMaterial({
      map: texturaDasVagas({ vagas, numeros, figuras, proporcao: fundoDaPintura / largura }),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const pintura = malha(new THREE.PlaneGeometry(largura, fundoDaPintura), mat, { sombra: false, recebe: false });
    pintura.rotation.x = -Math.PI / 2;
    pintura.position.set(0, 0.07, -profundidade * 0.2);
    g.add(pintura);
  }
  return g;
});

/** Lojinha do posto (sólida): conveniência com vidro e placa. */
registrarEspecial('lojaDoPosto', ({ largura = 7, profundidade = 5 }) => {
  const g = new THREE.Group();
  const altura = 3.2;
  const corpo = caixa(largura, altura, profundidade, 0xffffff);
  corpo.position.y = altura / 2;
  const faixa = caixa(largura + 0.1, 0.7, profundidade + 0.1, 0xe8333a);
  faixa.position.y = altura - 0.35;
  g.add(corpo, faixa);
  const vidro = caixa(largura * 0.75, 1.8, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  vidro.position.set(0, 1.1, profundidade / 2 + 0.05);
  vidro.castShadow = false;
  g.add(vidro);
  laje(g, largura, profundidade, altura, { caixaDagua: false });
  return g;
});

/** Cobertura do posto com duas bombas (sem colisão: o carro passa por baixo). */
registrarEspecial('coberturaDoPosto', ({ largura = 9, profundidade = 6 }) => {
  const g = new THREE.Group();
  const alturaTeto = 4.4;
  const teto = caixa(largura, 0.5, profundidade, 0xffffff);
  teto.position.y = alturaTeto;
  const borda = caixa(largura + 0.1, 0.4, profundidade + 0.1, 0xe8333a);
  borda.position.y = alturaTeto - 0.05;
  g.add(teto, borda);
  for (const x of [-largura / 2 + 0.6, largura / 2 - 0.6]) {
    const pilar = caixa(0.4, alturaTeto, 0.4, 0xd9dde3);
    pilar.position.set(x, alturaTeto / 2, 0);
    g.add(pilar);
  }
  const ilha = caixa(largura * 0.55, 0.2, 1.2, 0xe4ded3);
  ilha.position.y = 0.1;
  ilha.castShadow = false;
  g.add(ilha);
  for (const x of [-largura * 0.14, largura * 0.14]) {
    const bomba = caixa(0.7, 1.5, 0.6, 0xe8333a);
    bomba.position.set(x, 0.95, 0);
    const visor = caixa(0.5, 0.35, 0.62, 0x2b2f36);
    visor.position.set(x, 1.35, 0);
    visor.castShadow = false;
    const mangueira = caixa(0.08, 0.9, 0.08, 0x2b2f36);
    mangueira.position.set(x + 0.42, 0.8, 0.2);
    g.add(bomba, visor, mangueira);
  }
  return g;
});

/** Totem do posto: coluna alta com a placa (marca que se vê de longe). */
registrarEspecial('totemDoPosto', ({ altura = 6 }) => {
  const g = new THREE.Group();
  const coluna = caixa(0.4, altura - 0.9, 0.3, 0xd9dde3);
  coluna.position.y = (altura - 0.9) / 2;
  const fundo = caixa(2.6, 1.0, 0.3, 0xe8333a);
  fundo.position.y = altura - 0.4;
  g.add(coluna, fundo);
  const placa = placaNaParede('Posto', 2.4, { borda: '#e8333a', cor: '#c8202a' });
  placa.position.set(0, altura - 0.4, 0.16);
  const atras = placa.clone();
  atras.rotation.y = Math.PI;
  atras.position.z = -0.16;
  g.add(placa, atras);
  return g;
});

// ---------------------------------------------------------------------------------------------
// Porto e Fábricas (C3)
// ---------------------------------------------------------------------------------------------

/** Galpão: paredes, faixa colorida, porta de enrolar grande e telhado em arco baixo. */
registrarEspecial('galpao', ({ largura = 14, profundidade = 9, cor = 0xd9dee5, corFaixa = 0x4f86c6, altura = 5.5 }) => {
  const g = new THREE.Group();
  const corpo = caixa(largura, altura, profundidade, cor);
  corpo.position.y = altura / 2;
  const faixa = caixa(largura + 0.1, 0.6, profundidade + 0.1, corFaixa);
  faixa.position.y = altura - 0.3;
  g.add(corpo, faixa);
  // Meia-volta de cilindro deitada no eixo x: o lado de x local positivo vira o de cima.
  const teto = malha(
    new THREE.CylinderGeometry(profundidade / 2 + 0.3, profundidade / 2 + 0.3, largura + 0.4, 14, 1, false, 0, Math.PI),
    material(0x8a97a6, { side: THREE.DoubleSide }),
  );
  teto.rotation.z = Math.PI / 2;
  teto.scale.set(0.35, 1, 1);
  teto.position.y = altura;
  g.add(teto);
  const porta = caixa(Math.min(5, largura * 0.4), altura * 0.62, 0.12, 0x6b7b8c);
  porta.position.set(0, altura * 0.31, profundidade / 2 + 0.06);
  porta.castShadow = false;
  g.add(porta);
  for (let k = 0; k < 5; k += 1) {
    const ripa = caixa(Math.min(5, largura * 0.4), 0.06, 0.14, 0x56636f);
    ripa.position.set(0, altura * 0.12 * (k + 1), profundidade / 2 + 0.08);
    ripa.castShadow = false;
    g.add(ripa);
  }
  return g;
});

/** Silo da usina de concreto: tanque alto sobre pernas, funil e escada, com a faixa laranja. */
registrarEspecial('siloDeConcreto', ({ raio = 2.6, altura = 14 }) => {
  const g = new THREE.Group();
  const corpoAltura = altura - 5;
  const corpo = cilindro(raio, raio, corpoAltura, 0xe4e7eb, 16);
  corpo.position.y = 5 + corpoAltura / 2;
  const funil = cilindro(raio, 0.5, 2.2, 0xc9ccd1, 16);
  funil.position.y = 3.9;
  const faixa = cilindro(raio + 0.05, raio + 0.05, 1.1, 0xff8a1f, 16);
  faixa.position.y = altura - 2.5;
  const tampa = malha(new THREE.ConeGeometry(raio + 0.1, 1.2, 16), material(0xc9ccd1));
  tampa.position.y = altura + 0.6;
  g.add(corpo, funil, faixa, tampa);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const perna = caixa(0.35, 5, 0.35, 0x6b7b8c);
    perna.position.set(x * raio * 0.7, 2.5, z * raio * 0.7);
    g.add(perna);
  }
  return g;
});

/** Esteira inclinada da usina (sem colisão: fica no alto). */
registrarEspecial('esteira', ({ comprimento = 10, alturaFim = 9 }) => {
  const g = new THREE.Group();
  const inclinacao = Math.atan2(alturaFim, comprimento);
  const viga = caixa(1.0, 0.5, Math.hypot(comprimento, alturaFim), 0xffcc1f);
  viga.rotation.x = inclinacao;
  viga.position.set(0, alturaFim / 2 + 0.4, 0);
  g.add(viga);
  for (const f of [0.25, 0.6]) {
    const pe = caixa(0.25, alturaFim * f + 0.4, 0.25, 0x6b7b8c);
    pe.position.set(0, (alturaFim * f + 0.4) / 2, comprimento * (0.5 - f));
    g.add(pe);
  }
  return g;
});

/** Tanque branco de combustível com faixa vermelha e escadinha em volta. */
registrarEspecial('tanqueDeCombustivel', ({ raio = 4, altura = 6 }) => {
  const g = new THREE.Group();
  const corpo = cilindro(raio, raio, altura, 0xf4f6f8, 20);
  corpo.position.y = altura / 2;
  const faixa = cilindro(raio + 0.05, raio + 0.05, 0.9, 0xe8333a, 20);
  faixa.position.y = altura * 0.62;
  const tampa = cilindro(raio * 0.85, raio, 0.6, 0xd9dde3, 20);
  tampa.position.y = altura + 0.3;
  const corrimao = malha(new THREE.TorusGeometry(raio - 0.1, 0.06, 6, 28), material(0xffcc1f));
  corrimao.rotation.x = Math.PI / 2;
  corrimao.position.y = altura + 0.9;
  g.add(corpo, faixa, tampa, corrimao);
  return g;
});

/** Fábrica: galpão de telhado em serra e chaminé listrada alta (marco do Porto). */
registrarEspecial('fabrica', ({ largura = 20, profundidade = 10, altura = 6, alturaChamine = 18 }) => {
  const g = new THREE.Group();
  const corpo = caixa(largura, altura, profundidade, 0xc0573e);
  corpo.position.y = altura / 2;
  g.add(corpo);
  const dentes = 4;
  for (let k = 0; k < dentes; k += 1) {
    const forma = new THREE.Shape();
    forma.moveTo(0, 0);
    forma.lineTo(largura / dentes, 0);
    forma.lineTo(largura / dentes, 2);
    forma.closePath();
    const dente = malha(new THREE.ExtrudeGeometry(forma, { depth: profundidade, bevelEnabled: false }), material(0x8a97a6));
    dente.position.set(-largura / 2 + (largura / dentes) * k, altura, -profundidade / 2);
    g.add(dente);
    const vidro = caixa(0.08, 1.7, profundidade - 0.4, COR.vidro, { roughness: 0.15, metalness: 0.1 });
    vidro.position.set(-largura / 2 + (largura / dentes) * (k + 1) - 0.05, altura + 1, 0);
    vidro.castShadow = false;
    g.add(vidro);
  }
  janelas(g, { largura, z: profundidade / 2 + 0.03, andares: 1, base: 2.6, colunas: 6 });
  const porta = caixa(3.6, 3.4, 0.12, 0x6b7b8c);
  porta.position.set(largura * 0.3, 1.7, profundidade / 2 + 0.06);
  g.add(porta);
  const partes = 7;
  for (let k = 0; k < partes; k += 1) {
    const anel = cilindro(0.95, 1.05, alturaChamine / partes, k % 2 ? 0xffffff : 0xe8333a, 14);
    anel.position.set(-largura * 0.32, (alturaChamine / partes) * (k + 0.5), -profundidade * 0.15);
    g.add(anel);
  }
  const fumaca = bolinha(1.2, 0xf2f4f7, 1);
  fumaca.position.set(-largura * 0.32, alturaChamine + 1.4, -profundidade * 0.15);
  fumaca.castShadow = false;
  const fumaca2 = bolinha(1.6, 0xf2f4f7, 1);
  fumaca2.position.set(-largura * 0.32 + 1.2, alturaChamine + 3.0, -profundidade * 0.15);
  fumaca2.castShadow = false;
  g.add(fumaca, fumaca2);
  return g;
});

const CORES_CONTEINER = [0xe8333a, 0x2f80ed, 0x2fbf5a, 0xff8a1f, 0xffcc1f, 0x8e5bd8];

/** Pilha de contêineres coloridos (`colunas` × `andares`), de 6 m × 2,5 m cada. */
registrarEspecial('conteineres', ({ colunas = 3, andares = 2, semente = 0 }) => {
  const g = new THREE.Group();
  let k = semente;
  for (let c = 0; c < colunas; c += 1) {
    for (let a = 0; a < andares - (c % 2 ? 1 : 0); a += 1) {
      const cont = caixa(6, 2.5, 2.4, CORES_CONTEINER[(k += 1) % CORES_CONTEINER.length]);
      cont.position.set(0, 1.25 + a * 2.55, -((colunas - 1) * 2.5) / 2 + c * 2.5);
      g.add(cont);
      for (const x of [-2.96, 2.96]) {
        const porta = caixa(0.1, 2.3, 2.2, 0xf4f6f8);
        porta.position.set(x, 1.25 + a * 2.55, -((colunas - 1) * 2.5) / 2 + c * 2.5);
        porta.castShadow = false;
        g.add(porta);
      }
    }
  }
  return g;
});

/** Guindaste do porto (marco): torre amarela, braço longo e gancho pendurado. */
registrarEspecial('guindaste', ({ altura = 18, braco = 14 }) => {
  const g = new THREE.Group();
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const perna = caixa(0.5, altura, 0.5, 0xffcc1f);
    perna.position.set(x * 1.4, altura / 2, z * 1.4);
    g.add(perna);
  }
  for (let y = 3; y < altura; y += 3) {
    for (const [l, p, x, z] of [[3.3, 0.25, 0, 1.4], [3.3, 0.25, 0, -1.4], [0.25, 3.3, 1.4, 0], [0.25, 3.3, -1.4, 0]]) {
      const trave = caixa(l, 0.25, p, 0xe8333a);
      trave.position.set(x, y, z);
      g.add(trave);
    }
  }
  const cabine = caixa(3.4, 2.4, 3.4, 0xe8333a);
  cabine.position.y = altura + 1.2;
  const vidro = caixa(3.0, 1.0, 0.1, COR.vidro, { roughness: 0.15 });
  vidro.position.set(0, altura + 1.6, 1.72);
  g.add(cabine, vidro);
  const lanca = caixa(1.0, 1.0, braco + 5, 0xffcc1f);
  lanca.position.set(0, altura + 3, braco / 2 - 2.5);
  const contrapeso = caixa(2.6, 1.6, 2.4, 0x6b7b8c);
  contrapeso.position.set(0, altura + 3, -4.8);
  const cabo = caixa(0.06, 7, 0.06, 0x2b2f36);
  cabo.position.set(0, altura - 0.5, braco - 1.5);
  cabo.castShadow = false;
  const gancho = caixa(0.7, 0.7, 0.7, 0xe8333a);
  gancho.position.set(0, altura - 4.2, braco - 1.5);
  g.add(lanca, contrapeso, cabo, gancho);
  return g;
});

/** Barco de carga parado no rio (sem colisão: o rio já segura). */
registrarEspecial('barco', ({ comprimento = 12, cor = 0x2f80ed }) => {
  const g = new THREE.Group();
  const casco = caixa(comprimento, 1.4, 3.6, cor);
  casco.position.y = -0.05;
  const borda = caixa(comprimento + 0.1, 0.25, 3.7, 0xffffff);
  borda.position.y = 0.7;
  const proa = malha(new THREE.CylinderGeometry(1.8, 1.8, 1.4, 3, 1, false, -Math.PI / 6, (2 * Math.PI) / 3), material(cor));
  proa.position.set(comprimento / 2, -0.05, 0);
  proa.rotation.y = 0;
  g.add(casco, borda, proa);
  const ponte = caixa(2.6, 2.2, 2.8, 0xffffff);
  ponte.position.set(-comprimento / 2 + 1.8, 1.9, 0);
  const janelaBarco = caixa(2.0, 0.6, 2.9, COR.vidro, { roughness: 0.15 });
  janelaBarco.position.set(-comprimento / 2 + 1.8, 2.4, 0);
  g.add(ponte, janelaBarco);
  for (let k = 0; k < 2; k += 1) {
    const cont = caixa(3, 1.6, 2.6, CORES_CONTEINER[k + 1]);
    cont.position.set(k ? 2.9 : -0.3, 1.5, 0);
    g.add(cont);
  }
  return g;
});

/** Escritório baixo (guarita, administração) com placa opcional. */
registrarEspecial('escritorio', ({ largura = 6, profundidade = 4, cor = 0xf4f6f8, corFaixa = 0x4f86c6, placa }) => {
  const g = new THREE.Group();
  const altura = 3;
  const corpo = caixa(largura, altura, profundidade, cor);
  corpo.position.y = altura / 2;
  const faixa = caixa(largura + 0.1, 0.4, profundidade + 0.1, corFaixa);
  faixa.position.y = altura - 0.2;
  g.add(corpo, faixa);
  laje(g, largura, profundidade, altura, { caixaDagua: false });
  janelas(g, { largura, z: profundidade / 2 + 0.03, andares: 1, base: 1.5 });
  if (placa) {
    const p = placaNaParede(placa.texto, Math.min(largura * 0.8, 4.5), placa.cores);
    p.position.set(0, altura + 1.0, profundidade / 2 - 0.2);
    g.add(p);
    const suporte = caixa(Math.min(largura * 0.8, 4.5), 1.6, 0.12, 0xffffff);
    suporte.position.set(0, altura + 1.0, profundidade / 2 - 0.3);
    g.add(suporte);
  }
  return g;
});

// ---------------------------------------------------------------------------------------------
// Centro Alto (C3)
// ---------------------------------------------------------------------------------------------

/**
 * Prédio alto: faixas de vidro por andar (barato em triângulos), térreo com portaria e, se
 * pedido, heliponto com o H no telhado.
 */
registrarEspecial('predioAlto', ({ largura = 10, profundidade = 10, andares = 6, cor = 0x9fd0e8, heliponto = false }) => {
  const g = new THREE.Group();
  const alturaAndar = 3;
  const altura = alturaAndar * (andares + 1);
  const corpo = caixa(largura, altura, profundidade, cor);
  corpo.position.y = altura / 2;
  g.add(corpo);
  const vidro = material(COR.vidro, { roughness: 0.15, metalness: 0.1 });
  for (let a = 1; a <= andares; a += 1) {
    const y = a * alturaAndar + 1.5;
    for (const [l, p, x, z] of [
      [largura * 0.86, 0.1, 0, profundidade / 2 + 0.02],
      [largura * 0.86, 0.1, 0, -profundidade / 2 - 0.02],
      [0.1, profundidade * 0.86, largura / 2 + 0.02, 0],
      [0.1, profundidade * 0.86, -largura / 2 - 0.02, 0],
    ]) {
      const faixa = malha(new THREE.BoxGeometry(l, 1.5, p), vidro);
      faixa.position.set(x, y, z);
      faixa.castShadow = false;
      g.add(faixa);
    }
  }
  const portaria = caixa(largura * 0.5, 2.4, 0.12, COR.vidro, { roughness: 0.15 });
  portaria.position.set(0, 1.3, profundidade / 2 + 0.06);
  const marquise = caixa(largura * 0.6, 0.25, 1.6, 0xffffff);
  marquise.position.set(0, 2.8, profundidade / 2 + 0.8);
  g.add(portaria, marquise);
  laje(g, largura, profundidade, altura, { caixaDagua: !heliponto });
  if (heliponto) {
    const base = cilindro(Math.min(largura, profundidade) * 0.42, Math.min(largura, profundidade) * 0.42, 0.2, 0x5b6370, 24);
    base.position.y = altura + 0.15;
    const h = malha(
      new THREE.CircleGeometry(Math.min(largura, profundidade) * 0.4, 32),
      materialBasico(texturaDoHeliponto()),
      { sombra: false },
    );
    h.rotation.x = -Math.PI / 2;
    h.position.y = altura + 0.27;
    g.add(base, h);
  }
  return g;
});

/** Torre do relógio (marco do Centro Alto): torre de tijolo, quatro relógios e telhado pontudo. */
registrarEspecial('torreDoRelogio', ({ altura = 16, lado = 3.4 }) => {
  const g = new THREE.Group();
  const base = caixa(lado + 1.2, 1.2, lado + 1.2, 0xd9d2c4);
  base.position.y = 0.6;
  const corpo = caixa(lado, altura, lado, 0xc0573e);
  corpo.position.y = altura / 2;
  g.add(base, corpo);
  for (let y = 3; y < altura - 3; y += 3) {
    const friso = caixa(lado + 0.12, 0.25, lado + 0.12, 0xf4e6c8);
    friso.position.y = y;
    g.add(friso);
  }
  const topo = caixa(lado + 0.6, 3.2, lado + 0.6, 0xf4e6c8);
  topo.position.y = altura + 1.6;
  g.add(topo);
  for (let k = 0; k < 4; k += 1) {
    const relogio = discoDeFigura('relogio.svg', lado * 0.38, { borda: '#c0573e' });
    const giro = (Math.PI / 2) * k;
    relogio.position.set(Math.sin(giro) * (lado / 2 + 0.32), altura + 1.6, Math.cos(giro) * (lado / 2 + 0.32));
    relogio.rotation.y = giro;
    g.add(relogio);
  }
  const telhado = malha(new THREE.ConeGeometry(lado * 0.85, 4, 4), material(0x2f6fe8));
  telhado.position.y = altura + 5.2;
  telhado.rotation.y = Math.PI / 4;
  const bola = bolinha(0.35, 0xffd23f, 1);
  bola.position.y = altura + 7.4;
  g.add(telhado, bola);
  return g;
});

/** Chafariz redondo com água (sólido: o carro contorna). */
registrarEspecial('chafariz', ({ raio = 3 }) => {
  const g = new THREE.Group();
  const borda = cilindro(raio, raio, 0.7, 0xe4ded3, 24);
  borda.position.y = 0.35;
  const agua = cilindro(raio - 0.3, raio - 0.3, 0.1, COR.agua, 24, { roughness: 0.15 });
  agua.position.y = 0.66;
  const coluna = cilindro(0.35, 0.5, 2.2, 0xe4ded3, 12);
  coluna.position.y = 1.4;
  const prato = cilindro(1.3, 0.6, 0.35, 0xe4ded3, 16);
  prato.position.y = 2.5;
  const jato = bolinha(0.6, 0xbfe6ff, 1);
  jato.position.y = 3.1;
  jato.castShadow = false;
  g.add(borda, agua, coluna, prato, jato);
  return g;
});

/** Banco de praça (sem colisão). */
registrarEspecial('banco', () => {
  const g = new THREE.Group();
  const assento = caixa(1.8, 0.12, 0.5, COR_BAIRRO.madeira);
  assento.position.y = 0.48;
  const encosto = caixa(1.8, 0.45, 0.1, COR_BAIRRO.madeira);
  encosto.position.set(0, 0.8, -0.22);
  g.add(assento, encosto);
  for (const x of [-0.75, 0.75]) {
    const pe = caixa(0.1, 0.48, 0.45, 0x4a5160);
    pe.position.set(x, 0.24, 0);
    g.add(pe);
  }
  return g;
});

/** Quartel dos bombeiros: vermelho, três portões grandes, torre de secar mangueira e placa. */
registrarEspecial('quartel', ({ largura = 15, profundidade = 9, heliponto = false }) => {
  const g = new THREE.Group();
  const altura = 6.4;
  const corpo = caixa(largura, altura, profundidade, 0xd7262e);
  corpo.position.y = altura / 2;
  g.add(corpo);
  const friso = caixa(largura + 0.1, 0.4, profundidade + 0.1, 0xffffff);
  friso.position.y = 4.4;
  g.add(friso);
  laje(g, largura, profundidade, altura, { caixaDagua: false });
  for (let k = 0; k < 3; k += 1) {
    const x = -largura / 2 + (largura / 3) * (k + 0.5);
    const portao = caixa(3.4, 3.6, 0.12, 0xf4f6f8);
    portao.position.set(x, 1.8, profundidade / 2 + 0.06);
    portao.castShadow = false;
    g.add(portao);
    for (let r = 1; r < 4; r += 1) {
      const janelaPortao = caixa(2.8, 0.35, 0.14, COR.vidro, { roughness: 0.15 });
      janelaPortao.position.set(x, 3.0, profundidade / 2 + 0.07);
      janelaPortao.castShadow = false;
      if (r === 1) g.add(janelaPortao);
    }
  }
  const placa = placaNaParede('Bombeiros', 6.6, { borda: '#d7262e', cor: '#b01f26' });
  placa.position.set(0, 5.4, profundidade / 2 + 0.07);
  g.add(placa);
  const torre = caixa(3, 10, 3, 0xd7262e);
  torre.position.set(largura / 2 - 1.5, 5, -profundidade / 2 + 1.5);
  const topoTorre = caixa(3.4, 0.5, 3.4, 0xffffff);
  topoTorre.position.set(largura / 2 - 1.5, 10.25, -profundidade / 2 + 1.5);
  const sirene = bolinha(0.4, 0xffcc1f, 1);
  sirene.position.set(largura / 2 - 1.5, 10.8, -profundidade / 2 + 1.5);
  g.add(torre, topoTorre, sirene);
  if (heliponto) {
    // H no telhado, do lado oposto da torre (helicoptero.js usa o mesmo lugar: largura/2 − 4,2).
    const x = -(largura / 2 - 4.2);
    const base = cilindro(3.2, 3.2, 0.1, 0x5b6370, 24);
    base.position.set(x, altura + 0.08, 0.4);
    base.castShadow = false;
    const h = malha(new THREE.CircleGeometry(3, 32), materialBasico(texturaDoHeliponto()), { sombra: false });
    h.rotation.x = -Math.PI / 2;
    h.position.set(x, altura + 0.14, 0.4);
    g.add(base, h);
  }
  return g;
});

/** Delegacia: azul e branca, placa POLÍCIA, giroflex no telhado e escada na entrada. */
registrarEspecial('delegacia', ({ largura = 14, profundidade = 9 }) => {
  const g = new THREE.Group();
  const altura = 6.6;
  const corpo = caixa(largura, altura, profundidade, 0xf4f6f8);
  corpo.position.y = altura / 2;
  const base = caixa(largura + 0.1, 1.2, profundidade + 0.1, 0x1d4f9c);
  base.position.y = 0.6;
  const faixa = caixa(largura + 0.1, 0.5, profundidade + 0.1, 0x2f6fe8);
  faixa.position.y = altura - 0.25;
  g.add(corpo, base, faixa);
  laje(g, largura, profundidade, altura, { caixaDagua: false });
  janelas(g, { largura, z: profundidade / 2 + 0.03, andares: 2, base: 2.0, alturaAndar: 2.6, vaoNoMeio: 5.6 });
  const porta = caixa(2.4, 2.6, 0.12, 0x1d4f9c);
  porta.position.set(0, 1.3, profundidade / 2 + 0.07);
  const degrau = caixa(4, 0.3, 1.2, 0xe4ded3);
  degrau.position.set(0, 0.15, profundidade / 2 + 0.6);
  g.add(porta, degrau);
  const placa = placaNaParede('Polícia', 5.4, { borda: '#1d4f9c', cor: '#1d4f9c' });
  placa.position.set(0, 4.7, profundidade / 2 + 0.07);
  g.add(placa);
  const giroflexBase = caixa(1.6, 0.3, 0.8, 0x2b2f36);
  giroflexBase.position.set(0, altura + 0.6, 0);
  const luzA = bolinha(0.32, 0x2f6fe8, 1);
  luzA.position.set(-0.45, altura + 0.95, 0);
  const luzB = bolinha(0.32, 0xe8333a, 1);
  luzB.position.set(0.45, altura + 0.95, 0);
  g.add(giroflexBase, luzA, luzB);
  return g;
});

// ---------------------------------------------------------------------------------------------
// Feira (C4)
// ---------------------------------------------------------------------------------------------

/** Estádio: arquibancadas coloridas em volta do campo e quatro torres de luz. */
registrarEspecial('estadio', ({ largura = 30, profundidade = 24 }) => {
  const g = new THREE.Group();
  const campo = caixa(largura - 8, 0.06, profundidade - 8, 0x4caf50);
  campo.position.y = 0.05;
  campo.castShadow = false;
  g.add(campo);
  for (const [l, p, x, z] of [
    [largura - 8.6, 0.1, 0, 0], [0.1, profundidade - 8.6, 0, 0],
  ]) {
    const linha = caixa(l, 0.02, p, 0xffffff);
    linha.position.set(x, 0.1, z);
    linha.castShadow = false;
    g.add(linha);
  }
  const circulo = malha(new THREE.TorusGeometry(2.2, 0.06, 4, 24), material(0xffffff));
  circulo.rotation.x = Math.PI / 2;
  circulo.position.y = 0.1;
  g.add(circulo);
  for (const sinal of [-1, 1]) {
    const gol = caixa(0.15, 1.4, 4, 0xffffff);
    gol.position.set(sinal * (largura / 2 - 4.6), 0.75, 0);
    g.add(gol);
  }
  const cores = [0xe8333a, 0x2f80ed, 0xffcc1f, 0x2fbf5a];
  for (let degrau = 0; degrau < 3; degrau += 1) {
    const h = 1.2 + degrau * 1.2;
    const recuo = 4 - degrau * 1.3;
    for (const [l, p, x, z, k] of [
      [largura - 2 * recuo + 2.6, 1.3, 0, profundidade / 2 - recuo + 0.65, 0],
      [largura - 2 * recuo + 2.6, 1.3, 0, -(profundidade / 2 - recuo + 0.65), 1],
      [1.3, profundidade - 2 * recuo, largura / 2 - recuo + 0.65, 0, 2],
      [1.3, profundidade - 2 * recuo, -(largura / 2 - recuo + 0.65), 0, 3],
    ]) {
      const banco = caixa(l, h, p, cores[(k + degrau) % 4]);
      banco.position.set(x, h / 2, z);
      g.add(banco);
    }
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const torre = caixa(0.5, 16, 0.5, 0xd9dde3);
    torre.position.set(x * (largura / 2 - 0.6), 8, z * (profundidade / 2 - 0.6));
    const luzes = caixa(2.4, 1.4, 0.4, 0xfff6d8, { emissive: 0xfff0b8, emissiveIntensity: 0.35 });
    luzes.position.set(x * (largura / 2 - 0.6), 16.4, z * (profundidade / 2 - 0.6));
    luzes.rotation.y = Math.atan2(x, z);
    g.add(torre, luzes);
  }
  return g;
});

/** Roda-gigante (marco da Feira): duas rodas, raios, cabines coloridas e o pé em A. */
registrarEspecial('rodaGigante', ({ raio = 8 }) => {
  const g = new THREE.Group();
  const centro = raio + 1.6;
  for (const z of [-0.9, 0.9]) {
    const aro = malha(new THREE.TorusGeometry(raio, 0.16, 6, 36), material(0xffffff));
    aro.position.set(0, centro, z);
    g.add(aro);
    for (const lado of [-1, 1]) {
      const pe = caixa(0.4, centro + 0.4, 0.4, 0xe8333a);
      pe.position.set(lado * raio * 0.32, centro / 2, z * 1.4);
      pe.rotation.z = lado * 0.3;
      g.add(pe);
    }
  }
  const eixo = cilindro(0.35, 0.35, 2.4, 0xffcc1f, 10);
  eixo.rotation.x = Math.PI / 2;
  eixo.position.y = centro;
  g.add(eixo);
  const cores = [0xe8333a, 0x2f80ed, 0xffcc1f, 0x2fbf5a, 0x8e5bd8, 0xff8a3d, 0xff6fa8, 0x2fbfbf];
  for (let k = 0; k < 8; k += 1) {
    const ang = (Math.PI * 2 * k) / 8;
    const raioBarra = caixa(0.12, raio, 0.12, 0xffffff);
    raioBarra.position.set(Math.sin(ang) * raio / 2, centro + Math.cos(ang) * raio / 2, 0);
    raioBarra.rotation.z = -ang;
    g.add(raioBarra);
    const cabine = caixaRedondaSimples(1.4, 1.2, 1.4, cores[k]);
    cabine.position.set(Math.sin(ang) * raio, centro + Math.cos(ang) * raio - 0.9, 0);
    g.add(cabine);
  }
  const base = caixa(raio * 1.2, 0.4, 3.4, 0xd9d2c4);
  base.position.y = 0.2;
  g.add(base);
  return g;
});

function caixaRedondaSimples(l, a, p, cor) {
  const corpo = caixa(l, a, p, cor);
  const teto = caixa(l + 0.2, 0.15, p + 0.2, 0xffffff);
  teto.position.y = a / 2 + 0.07;
  const grupo = new THREE.Group();
  grupo.add(corpo, teto);
  return grupo;
}

const listrasDaFeira = [['#e8333a', '#ffffff'], ['#2f80ed', '#ffffff'], ['#ffcc1f', '#ff8a3d'], ['#2fbf5a', '#ffffff']];
const materiaisListra = new Map();
function materialListrado(par) {
  const chave = par.join('|');
  if (!materiaisListra.has(chave)) {
    materiaisListra.set(chave, new THREE.MeshStandardMaterial({ map: texturaDeListras(par[0], par[1], 6), roughness: 0.8 }));
  }
  return materiaisListra.get(chave);
}

/** Barraca da feira: mesa com frutas e toldo listrado. */
registrarEspecial('barraca', ({ largura = 3, profundidade = 2.2, cor = 0 }) => {
  const g = new THREE.Group();
  const mesa = caixa(largura, 0.9, profundidade * 0.6, 0xc98b5a);
  mesa.position.set(0, 0.45, profundidade * 0.15);
  g.add(mesa);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const pau = caixa(0.1, 2.4, 0.1, 0xffffff);
    pau.position.set(x * (largura / 2 - 0.1), 1.2, z * (profundidade / 2 - 0.1));
    g.add(pau);
  }
  const toldo = malha(new THREE.BoxGeometry(largura + 0.3, 0.1, profundidade + 0.4), materialListrado(listrasDaFeira[cor % listrasDaFeira.length]));
  toldo.position.y = 2.45;
  toldo.rotation.x = 0.12;
  g.add(toldo);
  const frutas = [0xe8333a, 0xffcc1f, 0x2fbf5a, 0xff8a3d];
  for (let k = 0; k < 4; k += 1) {
    const f = bolinha(0.2, frutas[(k + cor) % 4]);
    f.position.set(-largura / 2 + 0.5 + k * ((largura - 1) / 3), 1.05, profundidade * 0.2);
    f.castShadow = false;
    g.add(f);
  }
  return g;
});

/** Sorveteria drive-thru: casinha rosa com uma casquinha gigante no telhado e a janela do lado. */
registrarEspecial('sorveteria', ({ largura = 9, profundidade = 6 }) => {
  const g = new THREE.Group();
  const altura = 3.4;
  const corpo = caixa(largura, altura, profundidade, 0xffe3ef);
  corpo.position.y = altura / 2;
  const faixa = caixa(largura + 0.1, 0.5, profundidade + 0.1, 0xff6fa8);
  faixa.position.y = altura - 0.25;
  g.add(corpo, faixa);
  laje(g, largura, profundidade, altura, { caixaDagua: false });
  const vitrine = caixa(largura * 0.5, 1.6, 0.1, COR.vidro, { roughness: 0.15 });
  vitrine.position.set(-largura * 0.15, 1.3, profundidade / 2 + 0.05);
  g.add(vitrine);
  const janelaDrive = caixa(0.1, 1.2, 1.6, COR.vidro, { roughness: 0.15 });
  janelaDrive.position.set(largura / 2 + 0.05, 1.5, 0);
  const balcao = caixa(0.6, 0.12, 1.8, 0xff6fa8);
  balcao.position.set(largura / 2 + 0.3, 0.95, 0);
  g.add(janelaDrive, balcao);
  const placa = placaNaParede('Sorvete', 4.2, { borda: '#ff6fa8', cor: '#d94f8a' });
  placa.position.set(largura * 0.2, altura - 0.9, profundidade / 2 + 0.07);
  g.add(placa);
  const casquinha = malha(new THREE.ConeGeometry(1.1, 3.2, 12), material(0xe0a35a));
  casquinha.rotation.x = Math.PI;
  casquinha.position.set(0, altura + 2.2, 0);
  const bola1 = bolinha(1.2, 0xff8fb1, 1);
  bola1.position.set(0, altura + 4.2, 0);
  const bola2 = bolinha(1.0, 0xfff3d6, 1);
  bola2.position.set(0, altura + 5.5, 0);
  const cereja = bolinha(0.32, 0xe8333a, 1);
  cereja.position.set(0, altura + 6.6, 0);
  g.add(casquinha, bola1, bola2, cereja);
  return g;
});

// ---------------------------------------------------------------------------------------------
// Sítio do Vovô (C4)
// ---------------------------------------------------------------------------------------------

/** Celeiro vermelho com telhado de duas águas, portão com X branco e janelinha do feno. */
registrarEspecial('celeiro', ({ largura = 12, profundidade = 10 }) => {
  const g = new THREE.Group();
  const altura = 5;
  const corpo = caixa(largura, altura, profundidade, 0xc0392b);
  corpo.position.y = altura / 2;
  g.add(corpo);
  const forma = new THREE.Shape();
  forma.moveTo(-largura / 2 - 0.4, 0);
  forma.lineTo(largura / 2 + 0.4, 0);
  forma.lineTo(0, 3.4);
  forma.closePath();
  const telhado = malha(new THREE.ExtrudeGeometry(forma, { depth: profundidade + 0.6, bevelEnabled: false }), material(0x6b4a32));
  telhado.position.set(0, altura, -profundidade / 2 - 0.3);
  g.add(telhado);
  const oitao = new THREE.Shape();
  oitao.moveTo(-largura / 2, 0);
  oitao.lineTo(largura / 2, 0);
  oitao.lineTo(0, 3.0);
  oitao.closePath();
  for (const z of [profundidade / 2 + 0.01, -profundidade / 2 - 0.01]) {
    const f = malha(new THREE.ShapeGeometry(oitao), material(0xc0392b, { side: THREE.DoubleSide }));
    f.position.set(0, altura, z);
    g.add(f);
  }
  const portao = caixa(4, 3.6, 0.12, 0xa93226);
  portao.position.set(0, 1.8, profundidade / 2 + 0.06);
  g.add(portao);
  for (const giro of [0.73, -0.73]) {
    const x = caixa(0.22, 5.2, 0.14, 0xffffff);
    x.position.set(0, 1.8, profundidade / 2 + 0.12);
    x.rotation.z = giro;
    g.add(x);
  }
  const moldura = caixa(4.2, 0.2, 0.14, 0xffffff);
  moldura.position.set(0, 3.7, profundidade / 2 + 0.12);
  const janelaFeno = caixa(1.4, 1.2, 0.14, 0xf3dfa2);
  janelaFeno.position.set(0, altura + 1.2, profundidade / 2 + 0.06);
  g.add(moldura, janelaFeno);
  return g;
});

/** Caixa-d'água alta (marco do Sítio): tanque redondo sobre quatro pernas e escada. */
registrarEspecial('caixaDaguaAlta', ({ altura = 14 }) => {
  const g = new THREE.Group();
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const perna = caixa(0.35, altura - 3, 0.35, 0x8a5a3b);
    perna.position.set(x * 1.6, (altura - 3) / 2, z * 1.6);
    g.add(perna);
  }
  for (let y = 3; y < altura - 3; y += 3) {
    for (const [l, p, x, z] of [[3.5, 0.2, 0, 1.6], [3.5, 0.2, 0, -1.6], [0.2, 3.5, 1.6, 0], [0.2, 3.5, -1.6, 0]]) {
      const trave = caixa(l, 0.2, p, 0x8a5a3b);
      trave.position.set(x, y, z);
      g.add(trave);
    }
  }
  const tanque = cilindro(2.6, 2.6, 3.2, 0x2f80ed, 18);
  tanque.position.y = altura - 1.4;
  const faixa = cilindro(2.65, 2.65, 0.5, 0xffffff, 18);
  faixa.position.y = altura - 1.4;
  const tampa = malha(new THREE.ConeGeometry(2.8, 1.4, 18), material(0xe2553f));
  tampa.position.y = altura + 0.9;
  g.add(tanque, faixa, tampa);
  return g;
});

/** Vaquinha malhada (sem colisão: fica dentro do pasto cercado). */
registrarEspecial('vaca', () => {
  const g = new THREE.Group();
  const corpo = caixa(1.6, 0.9, 0.8, 0xffffff);
  corpo.position.y = 1.0;
  const mancha = caixa(0.6, 0.5, 0.82, 0x2b2f36);
  mancha.position.set(-0.2, 1.15, 0);
  const cabeca = caixa(0.55, 0.55, 0.55, 0xffffff);
  cabeca.position.set(1.0, 1.3, 0);
  const focinho = caixa(0.25, 0.3, 0.5, 0xffb3c6);
  focinho.position.set(1.32, 1.18, 0);
  g.add(corpo, mancha, cabeca, focinho);
  for (const [x, z] of [[0.6, 0.3], [0.6, -0.3], [-0.6, 0.3], [-0.6, -0.3]]) {
    const perna = caixa(0.18, 0.6, 0.18, 0xffffff);
    perna.position.set(x, 0.3, z);
    g.add(perna);
  }
  for (const z of [-0.22, 0.22]) {
    const chifre = caixa(0.08, 0.2, 0.08, 0xf3dfa2);
    chifre.position.set(1.0, 1.68, z);
    g.add(chifre);
  }
  return g;
});

/** Cerca de madeira em volta de um retângulo (pasto), com porteira aberta no lado +z. */
registrarEspecial('cercaDeMadeira', ({ largura = 12, profundidade = 10, porteira = 3 }) => {
  const g = new THREE.Group();
  const lados = [
    [-largura / 2, -profundidade / 2, largura / 2, -profundidade / 2],
    [-largura / 2, -profundidade / 2, -largura / 2, profundidade / 2],
    [largura / 2, -profundidade / 2, largura / 2, profundidade / 2],
    [-largura / 2, profundidade / 2, -porteira / 2, profundidade / 2],
    [porteira / 2, profundidade / 2, largura / 2, profundidade / 2],
  ];
  for (const [ax, az, bx, bz] of lados) {
    const comp = Math.hypot(bx - ax, bz - az);
    const ang = Math.atan2(bz - az, bx - ax);
    for (const y of [0.45, 0.9]) {
      const tabua = caixa(comp, 0.14, 0.08, COR_BAIRRO.madeira);
      tabua.position.set((ax + bx) / 2, y, (az + bz) / 2);
      tabua.rotation.y = -ang;
      g.add(tabua);
    }
    for (let d = 0; d <= comp + 1e-6; d += 2) {
      const mourao = caixa(0.16, 1.15, 0.16, COR_BAIRRO.madeiraEscura);
      mourao.position.set(ax + ((bx - ax) * d) / comp, 0.58, az + ((bz - az) * d) / comp);
      g.add(mourao);
    }
  }
  return g;
});

/** Plantação: canteiros de terra com fileiras de pés verdes (e abóboras, se pedir). */
registrarEspecial('plantacao', ({ largura = 14, profundidade = 10, fileiras = 6, abobora = false }) => {
  const g = new THREE.Group();
  const passo = profundidade / fileiras;
  for (let f = 0; f < fileiras; f += 1) {
    const z = -profundidade / 2 + passo * (f + 0.5);
    const leira = caixa(largura, 0.2, passo * 0.6, COR_BAIRRO.terraEscura);
    leira.position.set(0, 0.1, z);
    leira.castShadow = false;
    g.add(leira);
    for (let x = -largura / 2 + 0.8; x < largura / 2; x += 1.4) {
      const pe = bolinha(0.32, f % 2 ? 0x5fbf4a : 0x6cc644);
      pe.position.set(x, 0.42, z);
      pe.castShadow = false;
      g.add(pe);
      if (abobora && (x * 3 + f) % 4 < 1) {
        const ab = bolinha(0.28, 0xff8a1f, 1);
        ab.position.set(x + 0.4, 0.38, z);
        g.add(ab);
      }
    }
  }
  return g;
});

/** Trator verde parado (sólido). */
registrarEspecial('trator', () => {
  const g = new THREE.Group();
  const corpo = caixa(2.2, 1.0, 1.4, 0x2fbf5a);
  corpo.position.set(0.3, 1.1, 0);
  const cabine = caixa(1.1, 1.2, 1.3, 0x2fbf5a);
  cabine.position.set(-0.4, 2.2, 0);
  const vidro = caixa(1.12, 0.6, 1.0, COR.vidro, { roughness: 0.15 });
  vidro.position.set(-0.4, 2.4, 0);
  const chamine = cilindro(0.08, 0.08, 0.8, 0x2b2f36, 6);
  chamine.position.set(0.9, 2.0, 0.3);
  g.add(corpo, cabine, vidro, chamine);
  for (const z of [-0.85, 0.85]) {
    const grande = cilindro(0.8, 0.8, 0.45, 0x2b2f36, 14);
    grande.rotation.x = Math.PI / 2;
    grande.position.set(-0.5, 0.8, z);
    const pequena = cilindro(0.45, 0.45, 0.35, 0x2b2f36, 12);
    pequena.rotation.x = Math.PI / 2;
    pequena.position.set(1.1, 0.45, z);
    const calota = cilindro(0.3, 0.3, 0.5, 0xffcc1f, 10);
    calota.rotation.x = Math.PI / 2;
    calota.position.set(-0.5, 0.8, z);
    g.add(grande, pequena, calota);
  }
  return g;
});

/** Laguinho do sítio: água, pedrinhas na beira e taboas (sólido: o carro contorna). */
registrarEspecial('laguinho', ({ largura = 18, profundidade = 12 }) => {
  const g = new THREE.Group();
  const agua = cilindro(1, 1, 0.08, COR.agua, 28, { roughness: 0.12 });
  agua.scale.set(largura / 2, 1, profundidade / 2);
  agua.position.y = 0.06;
  agua.castShadow = false;
  const beira = cilindro(1, 1, 0.06, COR_BAIRRO.areia, 28);
  beira.scale.set(largura / 2 + 0.8, 1, profundidade / 2 + 0.8);
  beira.position.y = 0.03;
  beira.castShadow = false;
  g.add(beira, agua);
  for (let k = 0; k < 10; k += 1) {
    const ang = (Math.PI * 2 * k) / 10;
    const pedra = bolinha(0.35 + (k % 3) * 0.1, 0xb8b2a6);
    pedra.position.set(Math.cos(ang) * (largura / 2 + 0.3), 0.15, Math.sin(ang) * (profundidade / 2 + 0.3));
    g.add(pedra);
  }
  for (let k = 0; k < 6; k += 1) {
    const taboa = caixa(0.08, 1.2, 0.08, 0x5fbf4a);
    taboa.position.set(largura * 0.3 + (k % 3) * 0.3, 0.6, -profundidade * 0.25 + Math.floor(k / 3) * 0.4);
    const ponta = caixa(0.14, 0.4, 0.14, 0x8a5a3b);
    ponta.position.set(taboa.position.x, 1.3, taboa.position.z);
    g.add(taboa, ponta);
  }
  const pato = bolinha(0.3, 0xffffff, 1);
  pato.position.set(-largura * 0.15, 0.3, 0);
  const bico = caixa(0.2, 0.08, 0.1, 0xff8a1f);
  bico.position.set(-largura * 0.15 + 0.3, 0.35, 0);
  g.add(pato, bico);
  return g;
});

/** Galinheiro de madeira com telhadinho. */
registrarEspecial('galinheiro', ({ largura = 3, profundidade = 2.4 }) => {
  const g = new THREE.Group();
  const corpo = caixa(largura, 1.8, profundidade, 0xd9b38c);
  corpo.position.y = 0.9;
  const telhado = caixa(largura + 0.4, 0.15, profundidade + 0.4, 0xc0392b);
  telhado.position.y = 1.9;
  telhado.rotation.z = 0.12;
  const porta = caixa(0.6, 0.8, 0.08, 0x6b4a32);
  porta.position.set(0, 0.4, profundidade / 2 + 0.04);
  g.add(corpo, telhado, porta);
  for (let k = 0; k < 3; k += 1) {
    const galinha = bolinha(0.22, 0xffffff, 1);
    galinha.position.set(-0.8 + k * 0.8, 0.22, profundidade / 2 + 0.9);
    const crista = caixa(0.08, 0.12, 0.06, 0xe8333a);
    crista.position.set(-0.8 + k * 0.8, 0.46, profundidade / 2 + 0.9);
    g.add(galinha, crista);
  }
  return g;
});

// ---------------------------------------------------------------------------------------------
// Praia do Lago (C4)
// ---------------------------------------------------------------------------------------------

/** Farol listrado (marco da Praia): torre vermelha e branca, varanda e a luz amarela. */
registrarEspecial('farol', ({ altura = 15 }) => {
  const g = new THREE.Group();
  const base = cilindro(2.4, 2.6, 1, 0xb8b2a6, 14);
  base.position.y = 0.5;
  g.add(base);
  const partes = 6;
  for (let k = 0; k < partes; k += 1) {
    const r0 = 1.8 - (k / partes) * 0.6;
    const r1 = 1.8 - ((k + 1) / partes) * 0.6;
    const anel = cilindro(r1, r0, (altura - 1) / partes, k % 2 ? 0xffffff : 0xe8333a, 14);
    anel.position.y = 1 + ((altura - 1) / partes) * (k + 0.5);
    g.add(anel);
  }
  const varanda = cilindro(1.7, 1.7, 0.25, 0x2b2f36, 14);
  varanda.position.y = altura + 0.1;
  const luz = cilindro(0.9, 0.9, 1.4, 0xfff3a0, 12, { emissive: 0xffe066, emissiveIntensity: 0.6 });
  luz.position.y = altura + 0.95;
  const chapeu = malha(new THREE.ConeGeometry(1.25, 1.2, 12), material(0xe8333a));
  chapeu.position.y = altura + 2.2;
  g.add(varanda, luz, chapeu);
  return g;
});

/** Píer de madeira sobre a água (sem colisão: o lago já segura o carro). */
registrarEspecial('pier', ({ largura = 3, profundidade = 16 }) => {
  const g = new THREE.Group();
  const deck = caixa(largura, 0.2, profundidade, COR_BAIRRO.madeira);
  deck.position.y = 0.35;
  g.add(deck);
  for (let z = -profundidade / 2 + 0.5; z < profundidade / 2; z += 0.7) {
    const tabua = caixa(largura - 0.1, 0.03, 0.08, COR_BAIRRO.madeiraEscura);
    tabua.position.set(0, 0.46, z);
    tabua.castShadow = false;
    g.add(tabua);
  }
  for (let z = -profundidade / 2 + 1; z <= profundidade / 2; z += 3) {
    for (const x of [-largura / 2, largura / 2]) {
      const estaca = cilindro(0.14, 0.14, 1.6, COR_BAIRRO.madeiraEscura, 6);
      estaca.position.set(x, 0.2, z);
      g.add(estaca);
    }
  }
  return g;
});

/** Quiosque de praia: balcão, telhado de palha e duas mesinhas. */
registrarEspecial('quiosque', ({ largura = 4, profundidade = 4 }) => {
  const g = new THREE.Group();
  const balcao = caixa(largura, 1.1, profundidade, 0xd9b38c);
  balcao.position.y = 0.55;
  g.add(balcao);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const pau = cilindro(0.1, 0.1, 2.8, COR_BAIRRO.madeira, 6);
    pau.position.set(x * (largura / 2 - 0.1), 1.4, z * (profundidade / 2 - 0.1));
    g.add(pau);
  }
  const palha = malha(new THREE.ConeGeometry(largura * 0.85, 1.6, 4), material(0xe8c872, { flatShading: true }));
  palha.position.y = 3.5;
  palha.rotation.y = Math.PI / 4;
  g.add(palha);
  const placa = placaNaParede('Sucos', 2.4, { borda: '#ff8a1f', cor: '#c4610f' });
  placa.position.set(0, 2.3, profundidade / 2 + 0.02);
  g.add(placa);
  return g;
});

/** Guarda-sol com duas cadeirinhas (sem colisão). */
registrarEspecial('guardaSol', ({ cor = 0 }) => {
  const g = new THREE.Group();
  const pau = cilindro(0.05, 0.05, 2.3, 0xffffff, 6);
  pau.position.y = 1.15;
  const cores = [['#e8333a', '#ffffff'], ['#2f80ed', '#ffffff'], ['#ffcc1f', '#2fbf5a']];
  const pano = malha(new THREE.ConeGeometry(1.4, 0.6, 8), materialListrado(cores[cor % cores.length]));
  pano.position.y = 2.35;
  g.add(pau, pano);
  for (const x of [-0.7, 0.7]) {
    const cadeira = caixa(0.5, 0.1, 1.2, cor % 2 ? 0xff8a3d : 0x2fbfbf);
    cadeira.position.set(x, 0.3, 0.6);
    cadeira.rotation.x = -0.25;
    g.add(cadeira);
  }
  return g;
});

/** Coqueiro: tronco curvado em gomos e folhas compridas. */
registrarEspecial('coqueiro', ({ altura = 6, giro = 0 }) => {
  const g = new THREE.Group();
  const gomos = 6;
  let x = 0;
  for (let k = 0; k < gomos; k += 1) {
    const gomo = cilindro(0.2, 0.26, altura / gomos, k % 2 ? 0x9c6f44 : 0x8a5a3b, 7);
    x += 0.08 * k;
    gomo.position.set(x, (altura / gomos) * (k + 0.5), 0);
    g.add(gomo);
  }
  for (let k = 0; k < 6; k += 1) {
    const ang = (Math.PI * 2 * k) / 6 + giro;
    const folha = caixa(2.6, 0.08, 0.6, 0x3f9e4f);
    folha.position.set(x + Math.cos(ang) * 1.1, altura + 0.1, Math.sin(ang) * 1.1);
    folha.rotation.y = -ang;
    folha.rotation.z = -0.35;
    g.add(folha);
  }
  for (let k = 0; k < 3; k += 1) {
    const coco = bolinha(0.18, 0x6b4a32);
    coco.position.set(x + Math.cos(k * 2.1) * 0.3, altura - 0.2, Math.sin(k * 2.1) * 0.3);
    g.add(coco);
  }
  return g;
});

/** Barquinho a vela no lago (sem colisão). */
registrarEspecial('barcoAVela', ({ cor = 0xe8333a }) => {
  const g = new THREE.Group();
  const casco = caixa(3.2, 0.6, 1.2, 0xffffff);
  casco.position.y = 0.3;
  const faixa = caixa(3.22, 0.18, 1.22, cor);
  faixa.position.y = 0.5;
  const mastro = cilindro(0.05, 0.05, 3.2, 0x8a5a3b, 6);
  mastro.position.set(0, 2.1, 0);
  const vela = new THREE.Shape();
  vela.moveTo(0, 0);
  vela.lineTo(1.4, 0);
  vela.lineTo(0, 2.6);
  vela.closePath();
  const pano = malha(new THREE.ShapeGeometry(vela), material(0xfff8e8, { side: THREE.DoubleSide }));
  pano.position.set(0.05, 0.75, 0);
  g.add(casco, faixa, mastro, pano);
  return g;
});

// ---------------------------------------------------------------------------------------------
// Aeroportinho (C4)
// ---------------------------------------------------------------------------------------------

/** Pista de pouso: asfalto, faixa central tracejada e as listras das cabeceiras. */
registrarEspecial('pista', ({ largura = 70, profundidade = 10 }) => {
  const g = new THREE.Group();
  const asfalto = caixa(largura, 0.05, profundidade, COR_BAIRRO.pista, { roughness: 0.92 });
  asfalto.position.y = 0.03;
  asfalto.castShadow = false;
  g.add(asfalto);
  for (let x = -largura / 2 + 10; x < largura / 2 - 9; x += 5) {
    const traco = caixa(2.6, 0.02, 0.3, 0xffffff);
    traco.position.set(x, 0.07, 0);
    traco.castShadow = false;
    g.add(traco);
  }
  for (const sinal of [-1, 1]) {
    for (let k = -3; k <= 3; k += 1) {
      const listra = caixa(4, 0.02, 0.6, 0xffffff);
      listra.position.set(sinal * (largura / 2 - 3), 0.07, k * 1.2);
      listra.castShadow = false;
      g.add(listra);
    }
  }
  return g;
});

/** Torre de controle (marco do Aeroportinho): coluna, cabine de vidro e antena. */
registrarEspecial('torreDeControle', ({ altura = 13 }) => {
  const g = new THREE.Group();
  const coluna = cilindro(1.2, 1.5, altura, 0xf4f6f8, 12);
  coluna.position.y = altura / 2;
  const faixa = cilindro(1.25, 1.3, 0.6, 0xff8a1f, 12);
  faixa.position.y = altura * 0.6;
  const cabine = cilindro(2.4, 1.8, 2.2, 0x9fd4f5, 8, { roughness: 0.15, metalness: 0.1 });
  cabine.position.y = altura + 1.1;
  const teto = cilindro(2.6, 2.6, 0.4, 0xf4f6f8, 8);
  teto.position.y = altura + 2.4;
  const antena = caixa(0.1, 2.2, 0.1, 0xd9dde3);
  antena.position.y = altura + 3.7;
  const luz = bolinha(0.2, 0xe8333a, 1);
  luz.position.y = altura + 4.9;
  g.add(coluna, faixa, cabine, teto, antena, luz);
  return g;
});

/** Terminal do aeroporto: comprido, de vidro na frente, com placa. */
registrarEspecial('terminal', ({ largura = 16, profundidade = 8 }) => {
  const g = new THREE.Group();
  const altura = 4.4;
  const corpo = caixa(largura, altura, profundidade, 0xf4f6f8);
  corpo.position.y = altura / 2;
  const vidro = caixa(largura * 0.86, 2.6, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  vidro.position.set(0, 1.6, profundidade / 2 + 0.05);
  const marquise = caixa(largura + 1, 0.3, 2.2, 0x2f80ed);
  marquise.position.set(0, 3.2, profundidade / 2 + 1.0);
  g.add(corpo, vidro, marquise);
  laje(g, largura, profundidade, altura, { caixaDagua: false });
  const placa = placaNaParede('Aeroporto', 6, { borda: '#2f80ed', cor: '#1d4f9c' });
  placa.position.set(0, altura - 0.5, profundidade / 2 + 0.08);
  g.add(placa);
  const aviao = discoDeFigura('aviao.svg', 0.9, { borda: '#2f80ed' });
  aviao.position.set(largura / 2 - 1.4, altura - 0.6, profundidade / 2 + 0.08);
  g.add(aviao);
  return g;
});

/** Heliponto no chão: placa redonda com o H (sem colisão). */
registrarEspecial('helipontoNoChao', ({ raio = 4 }) => {
  const g = new THREE.Group();
  const base = cilindro(raio + 0.3, raio + 0.3, 0.1, 0xffcc1f, 28);
  base.position.y = 0.05;
  base.castShadow = false;
  const h = malha(new THREE.CircleGeometry(raio, 32), materialBasico(texturaDoHeliponto()), { sombra: false });
  h.rotation.x = -Math.PI / 2;
  h.position.y = 0.12;
  g.add(base, h);
  return g;
});

/** Aviãozinho de hélice parado (sólido): frente para +x local. */
registrarEspecial('aviao', ({ cor = 0xffffff, corFaixa = 0xe8333a }) => {
  const g = new THREE.Group();
  const fuselagem = cilindro(0.6, 0.45, 6, cor, 12);
  fuselagem.rotation.z = Math.PI / 2;
  fuselagem.position.y = 1.4;
  const nariz = malha(new THREE.ConeGeometry(0.6, 1.0, 12), material(corFaixa));
  nariz.rotation.z = -Math.PI / 2;
  nariz.position.set(3.5, 1.4, 0);
  const asa = caixa(1.6, 0.14, 8, cor);
  asa.position.set(0.6, 1.6, 0);
  const faixa = caixa(1.62, 0.16, 1.2, corFaixa);
  faixa.position.set(0.6, 1.6, 3.3);
  const faixa2 = faixa.clone();
  faixa2.position.z = -3.3;
  const cauda = caixa(1.0, 1.4, 0.12, corFaixa);
  cauda.position.set(-2.7, 2.2, 0);
  const estab = caixa(0.8, 0.1, 2.6, cor);
  estab.position.set(-2.7, 1.55, 0);
  const helice = caixa(0.08, 2.0, 0.22, 0x2b2f36);
  helice.position.set(4.05, 1.4, 0);
  const janela = caixa(0.9, 0.5, 1.0, COR.vidro, { roughness: 0.15 });
  janela.position.set(1.6, 1.85, 0);
  g.add(fuselagem, nariz, asa, faixa, faixa2, cauda, estab, helice, janela);
  for (const [x, z] of [[1.4, 0.9], [1.4, -0.9], [-2.4, 0]]) {
    const roda = cilindro(0.28, 0.28, 0.2, 0x2b2f36, 10);
    roda.rotation.x = Math.PI / 2;
    roda.position.set(x, 0.3, z);
    const perna = caixa(0.08, 0.8, 0.08, 0x9aa3ad);
    perna.position.set(x, 0.75, z);
    g.add(roda, perna);
  }
  return g;
});

/** Biruta listrada no mastro (sem colisão). */
registrarEspecial('biruta', () => {
  const g = new THREE.Group();
  const mastro = cilindro(0.06, 0.08, 5, 0xd9dde3, 6);
  mastro.position.y = 2.5;
  g.add(mastro);
  for (let k = 0; k < 4; k += 1) {
    const anel = cilindro(0.38 - k * 0.06, 0.44 - k * 0.06, 0.55, k % 2 ? 0xffffff : 0xff8a1f, 8);
    anel.rotation.z = Math.PI / 2;
    anel.position.set(0.4 + k * 0.55, 4.7, 0);
    g.add(anel);
  }
  return g;
});

export { malha, material };

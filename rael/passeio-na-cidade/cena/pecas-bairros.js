/**
 * pecas-bairros.js — peças 3D da Cidade Grande (P20, Fase C): ponte fixa, pisos (terra,
 * areia, pátio, pista) e as construções especiais dos bairros (marcos e casas dos veículos).
 *
 * Como em pecas.js, nenhuma posição de mundo é fixada aqui: tudo vem por parâmetro.
 */
import * as THREE from 'three';
import { COR, material, texturaDePlaca } from './materiais.js';
import { caixa, criarCasa, criarPredio, malha } from './pecas.js';
import { texturaDeFigura } from './pecas-cidade.js';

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
export function criarPonteFixa({ vao, meiaRua }) {
  const g = new THREE.Group();
  const piso = caixa(meiaRua * 2 + 0.6, 0.35, vao + 0.8, 0xc4c0b8);
  piso.position.set(0, -0.12, vao / 2);
  g.add(piso);
  const asfalto = caixa(meiaRua * 2, 0.06, vao + 0.8, COR.asfalto, { roughness: 0.92 });
  asfalto.position.set(0, 0.08, vao / 2);
  asfalto.castShadow = false;
  g.add(asfalto);
  for (const x of [-meiaRua - 0.15, meiaRua + 0.15]) {
    const mureta = caixa(0.3, 0.6, vao + 0.8, 0xe4ded3);
    mureta.position.set(x, 0.35, vao / 2);
    g.add(mureta);
    const faixa = caixa(0.32, 0.1, vao + 0.82, 0x2f80ed);
    faixa.position.set(x, 0.6, vao / 2);
    faixa.castShadow = false;
    g.add(faixa);
  }
  for (const z of [0, vao]) {
    for (const x of [-meiaRua - 0.15, meiaRua + 0.15]) {
      const pilar = caixa(0.6, 1.1, 0.6, 0xd9d2c4);
      pilar.position.set(x, 0.55, z);
      g.add(pilar);
    }
  }
  for (const z of [0.4, vao - 0.4]) {
    const viga = caixa(meiaRua * 2 + 1.4, 0.9, 0.8, 0xb8b2a6);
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
function janelas(g, { largura, z, andares, alturaAndar = 2.2, base = 1.1, colunas, cor = COR.vidro, moldura = 0xffffff }) {
  const n = colunas ?? Math.max(2, Math.floor(largura / 1.7));
  for (let a = 0; a < andares; a += 1) {
    for (let c = 0; c < n; c += 1) {
      const x = -largura / 2 + (largura / n) * (c + 0.5);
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
  janelas(g, { largura, z: profundidade / 2 + 0.03, andares: 2, base: 1.25, alturaAndar: 2.9 });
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
registrarEspecial('estacionamento', ({ largura = 24, profundidade = 7, vagas = 8 }) => {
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

export { malha, material };

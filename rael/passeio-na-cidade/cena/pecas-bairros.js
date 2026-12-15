/**
 * pecas-bairros.js — peças 3D da Cidade Grande (P20, Fase C): ponte fixa, pisos (terra,
 * areia, pátio, pista) e as construções especiais dos bairros (marcos e casas dos veículos).
 *
 * Como em pecas.js, nenhuma posição de mundo é fixada aqui: tudo vem por parâmetro.
 */
import * as THREE from 'three';
import { COR, material, texturaDePlaca } from './materiais.js';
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
registrarEspecial('quartel', ({ largura = 15, profundidade = 9 }) => {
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

export { malha, material };

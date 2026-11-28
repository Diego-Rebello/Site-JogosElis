/**
 * Referência de arte — Passeio na Cidade (Jogos do Rael).
 *
 * ALVO VISUAL, não código de produção. O executor copia daqui as medidas, as
 * cores, a luz, a câmera e o jeito de montar cada peça com primitivas; a
 * arquitetura do jogo (módulos, estado, testes) está no plano.
 *
 * Tudo é feito com caixas, cilindros, cones e esferas do próprio three.js:
 * nenhum modelo, textura ou imagem de fora. Os únicos "desenhos" são os
 * números e listras, feitos em <canvas> na hora (CanvasTexture).
 *
 * Unidade: 1 = 1 metro de brinquedo. O carrinho tem 2,3 de comprimento.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const parametros = new URLSearchParams(location.search);
const VISTA = parametros.get('vista') || 'jogo';
const PARADO = parametros.has('parado');
const numeroOuNulo = nome => (parametros.has(nome) ? Math.min(1, Math.max(0, Number(parametros.get(nome)) || 0)) : null);
const PONTE_FIXA = numeroOuNulo('ponte');
const PORTAO_FIXO = numeroOuNulo('portao');
const SINAL_FIXO = parametros.get('sinal');

// ---------------------------------------------------------------- paleta
// Cores de brinquedo: saturadas, mas nunca neon. Copiar estes valores.
export const COR = {
  ceu: 0xbfe6ff,
  grama: 0x8ccf63,
  gramaParque: 0x9edb70,
  asfalto: 0x545b66,
  faixaBranca: 0xffffff,
  faixaAmarela: 0xffd23f,
  calcada: 0xe4ded3,
  meioFio: 0xb9b2a5,
  quintal: 0xa5dc78,
  agua: 0x49aee6,
  pedra: 0xb8b2a6,
  tronco: 0x8a5a3b,
  folhas: [0x4caf50, 0x5fbf4a, 0x3f9e4f, 0x6cc644],
  paredes: [0xfff3d6, 0xffd9c2, 0xd6ecff, 0xe5f5d0, 0xffe9a8, 0xf6d6f0],
  telhados: [0xe2553f, 0xd9643a, 0x8e5bd8, 0x2f80ed, 0xe2553f],
  predios: [0xf4b183, 0x9fd0e8, 0xf7d774, 0xc9b6e4, 0xa8d8a0],
  vidro: 0x9fd4f5,
  porta: 0x8a5a3b,
  carro: 0x2f80ed, // o azul do tema do Rael
  pneu: 0x2b2f36,
  calota: 0xd9dde3,
  luzVermelha: 0xff3b30,
  luzAmarela: 0xffc400,
  luzVerde: 0x22d36b,
  baloes: { vermelho: 0xe8333a, azul: 0x2f6fe8, amarelo: 0xffcc1f, verde: 0x2fbf5a },
  blocos: [0xe8333a, 0xff8a1f, 0xffcc1f, 0x2fbf5a, 0x2f6fe8],
  dino: 0x5cc85a,
  portao: 0xf2b632,
  cerca: 0xffffff,
};

// ---------------------------------------------------------------- cidade
// Ruas (eixo central). As de X correm de norte a sul; as de Z, de leste a oeste.
const RUAS_X = [-22, 0, 22];
const RUAS_Z = [-22, 0];
const MEIA_RUA = 2.2; // rua com 4,4 de largura: carro (1,3) cabe com folga de sobra
const CALCADA = 1.4;
const LIMITE = 44;
const RIO = { norte: 12, sul: 17 }; // margem norte e sul (z)

// ---------------------------------------------------------------- render
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // no r187 o PCFSoft saiu; a suavidade vem de shadow.radius
renderer.toneMapping = THREE.NeutralToneMapping; // não desbota as cores como o ACES
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);

const cena = new THREE.Scene();
cena.background = new THREE.Color(COR.ceu);
cena.fog = new THREE.Fog(COR.ceu, 55, 110);

const hemisferio = new THREE.HemisphereLight(0xdff1ff, 0x86b46a, 1.6);
cena.add(hemisferio);
const sol = new THREE.DirectionalLight(0xfff1dc, 2.6);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
sol.shadow.camera.left = -30;
sol.shadow.camera.right = 30;
sol.shadow.camera.top = 30;
sol.shadow.camera.bottom = -30;
sol.shadow.camera.near = 1;
sol.shadow.camera.far = 120;
sol.shadow.bias = -0.0004;
sol.shadow.normalBias = 0.03;
sol.shadow.radius = 3;
cena.add(sol, sol.target);
// O sol vem de noroeste e alto: a sombra cai para sudeste, longe da câmera,
// sem esconder o carrinho nem as portas que ficam viradas para a câmera.
const DIRECAO_DO_SOL = new THREE.Vector3(-14, 30, -18);

// ---------------------------------------------------------------- ajudas
const materiais = new Map();
function material(cor, extra = {}) {
  const chave = `${cor}-${JSON.stringify(extra)}`;
  if (!materiais.has(chave)) {
    materiais.set(chave, new THREE.MeshStandardMaterial({ color: cor, roughness: 0.78, metalness: 0, ...extra }));
  }
  return materiais.get(chave);
}

function malha(geometria, mat, { sombra = true, recebe = true } = {}) {
  const m = new THREE.Mesh(geometria, mat);
  m.castShadow = sombra;
  m.receiveShadow = recebe;
  return m;
}

function caixa(l, a, p, cor, extra) {
  return malha(new THREE.BoxGeometry(l, a, p), typeof cor === 'number' ? material(cor, extra) : cor);
}

function caixaRedonda(l, a, p, raio, cor, extra) {
  return malha(new RoundedBoxGeometry(l, a, p, 4, raio), typeof cor === 'number' ? material(cor, extra) : cor);
}

/** Gera números de 0 a 1 sempre iguais: a cidade não muda entre aberturas. */
function sorteador(semente) {
  let s = semente >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const sorte = sorteador(7);
const escolher = lista => lista[Math.floor(sorte() * lista.length)];

let fonteDosNumeros = 'bold';
async function carregarFonte() {
  try {
    const fonte = new FontFace('Fredoka One', 'url(/shared/fontes/fredoka-one-400.woff2)');
    await fonte.load();
    document.fonts.add(fonte);
    fonteDosNumeros = '"Fredoka One", system-ui, sans-serif';
  } catch {
    fonteDosNumeros = 'bold system-ui, sans-serif';
  }
}

/** Placa redonda com número: branca, borda azul, número azul-escuro. */
function texturaDeNumero(numero, { fundo = '#ffffff', borda = '#0f5aa8', cor = '#17518f' } = {}) {
  const tela = document.createElement('canvas');
  tela.width = tela.height = 256;
  const c = tela.getContext('2d');
  c.fillStyle = borda;
  c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.fill();
  c.fillStyle = fundo;
  c.beginPath(); c.arc(128, 128, 104, 0, Math.PI * 2); c.fill();
  c.fillStyle = cor;
  c.font = `170px ${fonteDosNumeros}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(numero), 128, 140);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

function texturaDeListras(corA, corB, listras = 6) {
  const tela = document.createElement('canvas');
  tela.width = 256; tela.height = 64;
  const c = tela.getContext('2d');
  const largura = tela.width / listras;
  for (let i = 0; i < listras; i += 1) {
    c.fillStyle = i % 2 ? corB : corA;
    c.fillRect(i * largura, 0, largura, tela.height);
  }
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}

/** Mancha de luz redonda para o chão: centro forte, borda some. */
function texturaDeHalo() {
  const tela = document.createElement('canvas');
  tela.width = tela.height = 128;
  const c = tela.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  return textura;
}
const HALO = texturaDeHalo();

/** Sprite: sempre virado para a câmera. Toda informação de missão usa isto. */
function placaFlutuante(numero, tamanho = 1.6) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturaDeNumero(numero), depthWrite: false }));
  sprite.scale.set(tamanho, tamanho, 1);
  sprite.renderOrder = 5;
  return sprite;
}

// ---------------------------------------------------------------- chão
function montarChao() {
  const norte = caixa(LIMITE * 2 + 40, 0.4, LIMITE + RIO.norte + 20, COR.grama);
  norte.position.set(0, -0.2, (RIO.norte - LIMITE - 20) / 2);
  norte.castShadow = false;
  const sul = caixa(LIMITE * 2 + 40, 0.4, LIMITE - RIO.sul + 20, COR.gramaParque);
  sul.position.set(0, -0.2, (RIO.sul + LIMITE + 20) / 2);
  sul.castShadow = false;
  cena.add(norte, sul);

  // Rio: canal com paredes de pedra e água um pouco abaixo do chão.
  const agua = malha(new THREE.BoxGeometry(LIMITE * 2 + 40, 0.2, RIO.sul - RIO.norte),
    material(COR.agua, { roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.92 }), { sombra: false });
  agua.position.set(0, -0.55, (RIO.norte + RIO.sul) / 2);
  cena.add(agua);
  for (const z of [RIO.norte, RIO.sul]) {
    const parede = caixa(LIMITE * 2 + 40, 0.7, 0.4, COR.pedra);
    parede.position.set(0, -0.3, z + (z === RIO.norte ? -0.2 : 0.2));
    cena.add(parede);
  }
  // Brilhos na água (três ondinhas brancas), animados em animar().
  ondas.forEach((onda, i) => {
    onda.position.set(-12 + i * 9, -0.43, RIO.norte + 1.2 + (i % 2) * 2.4);
    cena.add(onda);
  });
}
const ondas = Array.from({ length: 6 }, () => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
  m.rotation.x = -Math.PI / 2;
  return m;
});

// ---------------------------------------------------------------- ruas
function montarRuas() {
  const asfalto = material(COR.asfalto, { roughness: 0.92 });
  const branco = material(COR.faixaBranca, { roughness: 0.6 });
  const amarelo = material(COR.faixaAmarela, { roughness: 0.6 });

  for (const x of RUAS_X) {
    const fim = x === 0 ? RIO.norte : RIO.norte; // todas param na margem; a do meio segue pela ponte
    const comprimento = fim + LIMITE;
    const rua = malha(new THREE.BoxGeometry(MEIA_RUA * 2, 0.06, comprimento), asfalto, { sombra: false });
    rua.position.set(x, 0.03, (fim - LIMITE) / 2);
    cena.add(rua);
    faixasTracejadas({ x, z0: -LIMITE, z1: fim, ao: 'z', mat: amarelo });
  }
  for (const z of RUAS_Z) {
    const rua = malha(new THREE.BoxGeometry(LIMITE * 2, 0.061, MEIA_RUA * 2), asfalto, { sombra: false });
    rua.position.set(0, 0.031, z);
    cena.add(rua);
    faixasTracejadas({ z, x0: -LIMITE, x1: LIMITE, ao: 'x', mat: amarelo });
  }
  // Rua do parque, depois da ponte, até a garagem.
  const ruaParque = malha(new THREE.BoxGeometry(MEIA_RUA * 2, 0.06, 12), asfalto, { sombra: false });
  ruaParque.position.set(0, 0.03, RIO.sul + 6);
  cena.add(ruaParque);

  // Cruzamentos: um quadrado de asfalto limpo (sem tracejado) e faixas de pedestre.
  for (const x of RUAS_X) {
    for (const z of RUAS_Z) {
      const quadrado = malha(new THREE.BoxGeometry(MEIA_RUA * 2, 0.064, MEIA_RUA * 2), asfalto, { sombra: false });
      quadrado.position.set(x, 0.033, z);
      cena.add(quadrado);
      faixaDePedestre(x, z + MEIA_RUA + 0.9, 'z', branco);
      faixaDePedestre(x, z - MEIA_RUA - 0.9, 'z', branco);
      faixaDePedestre(x + MEIA_RUA + 0.9, z, 'x', branco);
      faixaDePedestre(x - MEIA_RUA - 0.9, z, 'x', branco);
    }
  }
}

function faixasTracejadas({ x = 0, z = 0, x0, x1, z0, z1, ao, mat }) {
  const passo = 2.4;
  const inicio = ao === 'z' ? z0 : x0;
  const fim = ao === 'z' ? z1 : x1;
  for (let p = inicio + 1; p < fim - 1; p += passo) {
    const perto = (ao === 'z' ? RUAS_Z : RUAS_X).some(c => Math.abs(p - c) < MEIA_RUA + 3.4);
    if (perto) continue;
    const traco = malha(new THREE.BoxGeometry(ao === 'z' ? 0.16 : 1.2, 0.02, ao === 'z' ? 1.2 : 0.16), mat, { sombra: false });
    traco.position.set(ao === 'z' ? x : p, 0.07, ao === 'z' ? p : z);
    cena.add(traco);
  }
}

function faixaDePedestre(x, z, ao, mat) {
  for (let i = -3; i <= 3; i += 1) {
    const listra = malha(new THREE.BoxGeometry(ao === 'z' ? 0.32 : 1.3, 0.02, ao === 'z' ? 1.3 : 0.32), mat, { sombra: false });
    listra.position.set(ao === 'z' ? x + i * 0.6 : x, 0.075, ao === 'z' ? z : z + i * 0.6);
    cena.add(listra);
  }
}

// ---------------------------------------------------------------- quarteirões
/** Calçada com meio-fio: faixa externa mais escura, miolo claro um pouco mais alto. */
function calcada(x0, x1, z0, z1) {
  const meio = caixa(x1 - x0, 0.16, z1 - z0, COR.meioFio);
  meio.position.set((x0 + x1) / 2, 0.08, (z0 + z1) / 2);
  meio.castShadow = false;
  const piso = caixa(x1 - x0 - 0.3, 0.02, z1 - z0 - 0.3, COR.calcada);
  piso.position.set((x0 + x1) / 2, 0.17, (z0 + z1) / 2);
  piso.castShadow = false;
  cena.add(meio, piso);
}

function quintal(x0, x1, z0, z1, cor = COR.quintal) {
  const q = caixa(x1 - x0, 0.04, z1 - z0, cor);
  q.position.set((x0 + x1) / 2, 0.19, (z0 + z1) / 2);
  q.castShadow = false;
  cena.add(q);
}

const temRuaX = x => RUAS_X.includes(x);
const temRuaZ = z => RUAS_Z.includes(z);

function montarQuarteiroes() {
  const xs = [-LIMITE, ...RUAS_X, LIMITE];
  const zs = [-LIMITE, ...RUAS_Z, RIO.norte];
  for (let i = 0; i < xs.length - 1; i += 1) {
    for (let j = 0; j < zs.length - 1; j += 1) {
      const x0 = xs[i] + (temRuaX(xs[i]) ? MEIA_RUA : 0);
      const x1 = xs[i + 1] - (temRuaX(xs[i + 1]) ? MEIA_RUA : 0);
      const z0 = zs[j] + (temRuaZ(zs[j]) ? MEIA_RUA : 0);
      const z1 = zs[j + 1] - (temRuaZ(zs[j + 1]) ? MEIA_RUA : 0) - (zs[j + 1] === RIO.norte ? 0.4 : 0);
      calcada(x0, x1, z0, z1);
      const lote = {
        x0: x0 + (temRuaX(xs[i]) ? CALCADA : 0), x1: x1 - (temRuaX(xs[i + 1]) ? CALCADA : 0),
        z0: z0 + (temRuaZ(zs[j]) ? CALCADA : 0), z1: z1 - (temRuaZ(zs[j + 1]) ? CALCADA : 0.8),
      };
      quintal(lote.x0, lote.x1, lote.z0, lote.z1);
      preencher(lote, { norte: temRuaZ(zs[j]), sul: temRuaZ(zs[j + 1]) }, i, j);
      arvoresNaCalcada(x0, x1, z0, z1, { oeste: temRuaX(xs[i]), leste: temRuaX(xs[i + 1]), norte: temRuaZ(zs[j]), sul: temRuaZ(zs[j + 1]) });
    }
  }
}

/** Fileira de construções numa borda do lote, com a frente virada para a rua. */
function preencher(lote, ruas, i, j) {
  const fileiras = [];
  if (ruas.sul) fileiras.push('sul');
  if (ruas.norte) fileiras.push('norte');
  const profundidadeMaxima = fileiras.length === 2 ? (lote.z1 - lote.z0) / 2 - 0.6 : (lote.z1 - lote.z0) - 0.8;

  for (const lado of fileiras) {
    let x = lote.x0 + 0.6;
    let n = 0;
    while (x < lote.x1 - 3) {
      const especial = especiais[`${i},${j},${lado},${n}`];
      // Fileira "sul" fica entre a câmera e o carro: só casas (baixas), para não tampar a rua.
      const tipo = especial?.tipo || (lado === 'sul' ? 'casa' : (sorte() < 0.5 ? 'predio' : 'casa'));
      const largura = especial?.largura || (tipo === 'predio' ? 5 + Math.round(sorte() * 2) : 3.8 + Math.round(sorte()));
      if (x + largura > lote.x1 - 0.4) break;
      const profundidade = Math.min(tipo === 'predio' ? 5 : 4.2, profundidadeMaxima);
      const peca = tipo === 'predio'
        ? predio({ largura, profundidade, andares: especial?.andares || 1 + Math.round(sorte() * 2), toldo: especial?.toldo })
        : casa({ largura, profundidade, numero: especial?.numero });
      const zFrente = lado === 'sul' ? lote.z1 - 0.5 : lote.z0 + 0.5;
      peca.position.set(x + largura / 2, 0.2, zFrente);
      peca.rotation.y = lado === 'sul' ? 0 : Math.PI;
      cena.add(peca);
      if (tipo === 'casa' && sorte() < 0.6) {
        const arbusto = arvore({ pequena: true });
        arbusto.position.set(x + largura + 0.5, 0.2, zFrente - (lado === 'sul' ? 1.2 : -1.2));
        cena.add(arbusto);
      }
      x += largura + 0.9;
      n += 1;
    }
  }
  if (!fileiras.length) {
    for (let k = 0; k < 5; k += 1) {
      const a = arvore();
      a.position.set(lote.x0 + 2 + sorte() * (lote.x1 - lote.x0 - 4), 0.2, lote.z0 + 2 + sorte() * (lote.z1 - lote.z0 - 4));
      cena.add(a);
    }
  }
}

// A câmera olha sempre do norte para o sul (o rio e o parque ficam no alto da
// tela). Por isso as casas com número ficam na fileira "norte" dos quarteirões
// da beira do rio: a porta e o número viram para a câmera.
// Olhando para o sul, o leste (+x) fica à ESQUERDA da tela: os números são
// dados de modo que a tela mostre 1 2 3 | rua | 4 5, da esquerda para a direita.
const especiais = {
  '2,2,norte,0': { tipo: 'casa', numero: 3, largura: 3.8 },
  '2,2,norte,1': { tipo: 'casa', numero: 2, largura: 3.8 },
  '2,2,norte,2': { tipo: 'casa', numero: 1, largura: 3.8 },
  '1,2,norte,0': { tipo: 'predio', largura: 4.6, andares: 3, toldo: ['#2f80ed', '#ffffff'] },
  '1,2,norte,1': { tipo: 'casa', numero: 5, largura: 3.6 },
  '1,2,norte,2': { tipo: 'casa', numero: 4, largura: 3.6 },
};

function arvoresNaCalcada(x0, x1, z0, z1, ruas) {
  const passo = 7;
  if (ruas.sul) for (let x = x0 + 2.5; x < x1 - 1.5; x += passo) plantar(x, z1 - 0.7);
  if (ruas.norte) for (let x = x0 + 4; x < x1 - 1.5; x += passo) plantar(x, z0 + 0.7);
  if (ruas.oeste) for (let z = z0 + 3; z < z1 - 1.5; z += passo) plantar(x0 + 0.7, z);
  if (ruas.leste) for (let z = z0 + 3; z < z1 - 1.5; z += passo) plantar(x1 - 0.7, z);
}

function plantar(x, z) {
  const perto = (z > 1.5 && z < 4.5) || (Math.abs(x) < 5 && Math.abs(z) < 5); // livre: frente das casas numeradas e semáforo
  if (perto && sorte() < 0.7) return;
  const a = sorte() < 0.18 ? poste() : arvore({ pequena: sorte() < 0.25 });
  a.position.set(x, 0.18, z);
  cena.add(a);
}

// ---------------------------------------------------------------- peças
/**
 * Casa: paredes, telhado de duas águas com o triângulo para a frente, porta,
 * duas janelas com moldura branca, chaminé às vezes. Origem no meio da frente,
 * no chão; o corpo ocupa z de -profundidade até 0 (a frente fica em +z).
 */
function casa({ largura = 4, profundidade = 4.2, numero } = {}) {
  const g = new THREE.Group();
  const altura = 2.6;
  const corParede = escolher(COR.paredes);
  const corTelhado = escolher(COR.telhados);

  const parede = caixa(largura, altura, profundidade, corParede);
  parede.position.set(0, altura / 2, -profundidade / 2);
  g.add(parede);

  // Telhado: prisma triangular com beiral de 0,3 para os lados e para a frente.
  const beiral = 0.3;
  const alturaTelhado = 1.7;
  const forma = new THREE.Shape();
  forma.moveTo(-largura / 2 - beiral, 0);
  forma.lineTo(largura / 2 + beiral, 0);
  forma.lineTo(0, alturaTelhado);
  forma.closePath();
  const telhado = malha(new THREE.ExtrudeGeometry(forma, { depth: profundidade + beiral * 2, bevelEnabled: false }), material(corTelhado, { roughness: 0.7 }));
  telhado.position.set(0, altura, -profundidade - beiral);
  g.add(telhado);
  // Triângulo da fachada na cor da parede, recuado 0,02 do beiral (o "oitão").
  const oitao = new THREE.Shape();
  oitao.moveTo(-largura / 2, 0); oitao.lineTo(largura / 2, 0); oitao.lineTo(0, alturaTelhado - 0.35); oitao.closePath();
  const fachada = malha(new THREE.ShapeGeometry(oitao), material(corParede));
  fachada.position.set(0, altura, 0.01);
  g.add(fachada);
  const janelinha = caixa(0.7, 0.7, 0.08, COR.vidro, { roughness: 0.2 });
  janelinha.position.set(0, altura + 0.55, 0.05);
  g.add(janelinha);

  // Porta com degrau e maçaneta.
  const porta = caixa(0.95, 1.7, 0.1, COR.porta);
  porta.position.set(-largura * 0.18, 0.85, 0.05);
  const macaneta = malha(new THREE.SphereGeometry(0.06, 12, 8), material(0xffd23f, { metalness: 0.6, roughness: 0.3 }));
  macaneta.position.set(-largura * 0.18 + 0.3, 0.85, 0.13);
  const degrau = caixa(1.3, 0.12, 0.5, COR.meioFio);
  degrau.position.set(-largura * 0.18, 0.06, 0.25);
  g.add(porta, macaneta, degrau);

  janela(g, largura * 0.22, 1.45, 0.05);
  // Janelas dos lados e de trás: a câmera não vê a frente de todas as casas.
  janela(g, 0, 1.45, -profundidade - 0.05, Math.PI);
  janela(g, largura / 2 + 0.05, 1.45, -profundidade / 2, Math.PI / 2);
  janela(g, -largura / 2 - 0.05, 1.45, -profundidade / 2, -Math.PI / 2);

  if (sorte() < 0.5) {
    const chamine = caixa(0.45, 1.1, 0.45, 0xc9b8a6);
    chamine.position.set(largura * 0.25, altura + 1.15, -profundidade * 0.6);
    g.add(chamine);
  }

  if (numero) {
    // Placa na porta (detalhe) + placa flutuante sempre de frente (para a missão).
    const placa = new THREE.Mesh(new THREE.CircleGeometry(0.32, 32), new THREE.MeshBasicMaterial({ map: texturaDeNumero(numero) }));
    placa.position.set(-largura * 0.18, 2.05, 0.11);
    g.add(placa);
    const flutuante = placaFlutuante(numero, 1.5);
    flutuante.position.set(0, altura + alturaTelhado + 0.7, -profundidade / 2);
    g.add(flutuante);
    g.userData.placa = flutuante;
    casasNumeradas.set(numero, g);
  }
  return g;
}
const casasNumeradas = new Map();

function janela(g, x, y, z, giro = 0) {
  const grupo = new THREE.Group();
  const moldura = caixa(1.0, 1.0, 0.08, 0xffffff);
  const vidro = caixa(0.8, 0.8, 0.1, COR.vidro, { roughness: 0.15, metalness: 0.1 });
  const cruzV = caixa(0.07, 0.8, 0.12, 0xffffff);
  const cruzH = caixa(0.8, 0.07, 0.12, 0xffffff);
  [moldura, vidro, cruzV, cruzH].forEach(p => { p.castShadow = false; grupo.add(p); });
  grupo.position.set(x, y, z);
  grupo.rotation.y = giro;
  g.add(grupo);
}

/**
 * Prédio baixo (1 a 3 andares + térreo): janelas em grade, platibanda no
 * topo, porta de vidro e, às vezes, toldo listrado de loja.
 */
function predio({ largura = 6, profundidade = 5, andares = 2, toldo } = {}) {
  const g = new THREE.Group();
  const alturaAndar = 2.2;
  const altura = alturaAndar * (andares + 1);
  const cor = escolher(COR.predios);
  const corpo = caixa(largura, altura, profundidade, cor);
  corpo.position.set(0, altura / 2, -profundidade / 2);
  g.add(corpo);
  // Laje cinza com mureta branca em volta (não uma tampa branca inteira).
  const laje = caixa(largura - 0.1, 0.06, profundidade - 0.1, 0xb9c0c9);
  laje.position.set(0, altura + 0.03, -profundidade / 2);
  laje.castShadow = false;
  g.add(laje);
  for (const [l, p, x, z] of [[largura + 0.2, 0.2, 0, 0.0], [largura + 0.2, 0.2, 0, -profundidade], [0.2, profundidade, largura / 2, -profundidade / 2], [0.2, profundidade, -largura / 2, -profundidade / 2]]) {
    const mureta = caixa(l, 0.4, p, 0xffffff);
    mureta.position.set(x, altura + 0.2, z);
    g.add(mureta);
  }
  const caixaDagua = caixa(1.2, 0.9, 1.2, 0xd0d6dc);
  caixaDagua.position.set(largura * 0.25, altura + 0.6, -profundidade * 0.6);
  g.add(caixaDagua);

  const colunas = Math.max(2, Math.floor(largura / 1.6));
  for (let a = 1; a <= andares; a += 1) {
    for (let c = 0; c < colunas; c += 1) {
      const x = -largura / 2 + (largura / colunas) * (c + 0.5);
      janela(g, x, alturaAndar * a + 1.1, 0.04);
      janela(g, x, alturaAndar * a + 1.1, -profundidade - 0.04, Math.PI);
    }
    for (const z of [-profundidade * 0.3, -profundidade * 0.7]) {
      janela(g, largura / 2 + 0.04, alturaAndar * a + 1.1, z, Math.PI / 2);
      janela(g, -largura / 2 - 0.04, alturaAndar * a + 1.1, z, -Math.PI / 2);
    }
  }
  // Térreo: vitrine larga + porta.
  const vitrine = caixa(largura * 0.55, 1.4, 0.1, COR.vidro, { roughness: 0.15 });
  vitrine.position.set(largura * 0.15, 1.05, 0.05);
  const porta = caixa(1.0, 1.9, 0.1, 0x3d6fa8, { roughness: 0.3 });
  porta.position.set(-largura * 0.33, 0.95, 0.05);
  g.add(vitrine, porta);

  if (toldo) {
    const textura = texturaDeListras(toldo[0], toldo[1], 8);
    const pano = malha(new THREE.BoxGeometry(largura * 0.95, 0.08, 1.2), new THREE.MeshStandardMaterial({ map: textura, roughness: 0.8 }));
    pano.position.set(0, 2.05, 0.55);
    pano.rotation.x = 0.28;
    g.add(pano);
  }
  return g;
}

/** Árvore: tronco + três bolas facetadas (flatShading dá o ar de brinquedo). */
function arvore({ pequena = false } = {}) {
  const g = new THREE.Group();
  const escala = pequena ? 0.6 : 1;
  if (!pequena) {
    const tronco = malha(new THREE.CylinderGeometry(0.16, 0.22, 1.3, 8), material(COR.tronco));
    tronco.position.y = 0.65;
    g.add(tronco);
  }
  const corFolha = escolher(COR.folhas);
  const folha = material(corFolha, { flatShading: true, roughness: 0.85 });
  [[0, 1.9, 0, 1.0], [0.55, 1.6, 0.25, 0.75], [-0.45, 1.65, -0.2, 0.7]].forEach(([x, y, z, r]) => {
    const bola = malha(new THREE.IcosahedronGeometry(r, 1), folha);
    bola.position.set(x, pequena ? y - 1.3 : y, z);
    g.add(bola);
  });
  g.scale.setScalar(escala);
  return g;
}

function poste() {
  const g = new THREE.Group();
  const haste = malha(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 8), material(0x4a5160, { metalness: 0.4, roughness: 0.5 }));
  haste.position.y = 1.6;
  const lampada = malha(new THREE.SphereGeometry(0.28, 16, 12), material(0xfff6d8, { emissive: 0xfff0b8, emissiveIntensity: 0.4 }));
  lampada.position.y = 3.35;
  g.add(haste, lampada);
  return g;
}

/**
 * O carrinho do Rael: proporção de brinquedo (rodas grandes, cabine alta),
 * cantos arredondados, para-choques, faróis que acendem, lanternas.
 * Frente em -z no modelo; na largada ele é girado para andar para o sul.
 */
function carrinho(cor = COR.carro) {
  const g = new THREE.Group();
  const corpo = new THREE.Group(); // o que pula e amassa; as rodas ficam no chão
  g.add(corpo);
  const pintura = material(cor, { roughness: 0.35, metalness: 0.15 });

  const chassi = caixaRedonda(1.5, 0.52, 2.35, 0.22, pintura);
  chassi.position.y = 0.5;
  const cabine = caixaRedonda(1.2, 0.6, 1.25, 0.2, material(COR.vidro, { roughness: 0.08, metalness: 0.3 }));
  cabine.position.set(0, 0.98, 0.15);
  const teto = caixaRedonda(1.26, 0.14, 1.15, 0.06, pintura);
  teto.position.set(0, 1.3, 0.15);
  corpo.add(chassi, cabine, teto);
  [[-1.2], [1.2]].forEach(([z]) => {
    const parachoque = caixaRedonda(1.56, 0.2, 0.18, 0.08, 0xe9edf2, { roughness: 0.4, metalness: 0.4 });
    parachoque.position.set(0, 0.34, z);
    corpo.add(parachoque);
  });
  [-0.42, 0.42].forEach(x => {
    const farol = malha(new THREE.SphereGeometry(0.14, 16, 12), material(0xfffbe6, { emissive: 0xfff3b0, emissiveIntensity: 0.9 }));
    farol.scale.z = 0.5;
    farol.position.set(x, 0.56, -1.18);
    const lanterna = caixa(0.26, 0.14, 0.06, COR.luzVermelha, { emissive: 0xff2a2a, emissiveIntensity: 0.5 });
    lanterna.position.set(x, 0.6, 1.18);
    corpo.add(farol, lanterna);
  });
  // "Olhinhos" no para-brisa? Não: o carrinho é carro, não personagem. Fica a antena com bolinha.
  const antena = malha(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), material(0x2b2f36));
  antena.position.set(0.45, 1.57, 0.6);
  const bolinha = malha(new THREE.SphereGeometry(0.08, 12, 8), material(0xffcc1f));
  bolinha.position.set(0.45, 1.89, 0.6);
  corpo.add(antena, bolinha);

  const rodas = [];
  // Rodas por baixo da carroceria: só a metade de fora aparece (nada de "monster truck").
  [[-0.62, -0.74], [0.62, -0.74], [-0.62, 0.76], [0.62, 0.76]].forEach(([x, z]) => {
    const roda = new THREE.Group();
    const pneu = malha(new THREE.CylinderGeometry(0.3, 0.3, 0.26, 20), material(COR.pneu, { roughness: 0.9 }));
    pneu.rotation.z = Math.PI / 2;
    const calota = malha(new THREE.CylinderGeometry(0.15, 0.15, 0.28, 16), material(COR.calota, { metalness: 0.5, roughness: 0.3 }));
    calota.rotation.z = Math.PI / 2;
    roda.add(pneu, calota);
    roda.position.set(x, 0.3, z);
    g.add(roda);
    rodas.push(roda);
  });
  // Sombra de contato: um disco escuro e suave sob o carro (o carro "pousa" no chão).
  const contato = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.9), new THREE.MeshBasicMaterial({ map: HALO, color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }));
  contato.rotation.x = -Math.PI / 2;
  contato.position.y = 0.075;
  g.add(contato);
  g.userData = { corpo, rodas };
  return g;
}

/** Semáforo de três luzes; a luz acesa brilha e pinta uma mancha no asfalto. */
function semaforo() {
  const g = new THREE.Group();
  const haste = malha(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 10), material(0x3a404b, { metalness: 0.4, roughness: 0.5 }));
  haste.position.y = 1.7;
  const caixaLuzes = caixaRedonda(0.6, 1.55, 0.5, 0.12, 0x2b2f36);
  caixaLuzes.position.set(0, 3.55, 0);
  g.add(haste, caixaLuzes);
  const cores = [['vermelho', COR.luzVermelha, 4.0], ['amarelo', COR.luzAmarela, 3.55], ['verde', COR.luzVerde, 3.1]];
  const luzes = {};
  for (const [nome, cor, y] of cores) {
    const lampada = malha(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0, roughness: 0.3 }));
    lampada.scale.z = 0.6;
    lampada.position.set(0, y, 0.24);
    const viseira = caixa(0.46, 0.05, 0.22, 0x2b2f36);
    viseira.position.set(0, y + 0.21, 0.33);
    // Halo em volta da lâmpada acesa (sprite aditivo).
    const brilho = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, color: cor, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    brilho.scale.set(1.3, 1.3, 1);
    brilho.position.set(0, y, 0.34);
    g.add(lampada, viseira, brilho);
    luzes[nome] = { lampada, brilho, cor };
  }
  // Mancha de luz no chão, na frente do semáforo (é o que "acende o asfalto").
  const mancha = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: HALO, color: COR.luzVermelha, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  mancha.rotation.x = -Math.PI / 2;
  mancha.position.set(-1.7, -0.08, 1.6);
  g.add(mancha);
  // Luz de verdade, fraca e sem sombra: tinge o carro quando ele chega perto.
  const pontual = new THREE.PointLight(COR.luzVermelha, 6, 7, 2);
  pontual.position.set(-0.6, 3.4, 0.9);
  g.add(pontual);
  g.userData = { luzes, mancha, pontual };
  return g;
}

function acender(sinal, nome) {
  const { luzes, mancha, pontual } = sinal.userData;
  for (const [chave, luz] of Object.entries(luzes)) {
    const ligada = chave === nome;
    luz.lampada.material.emissiveIntensity = ligada ? 2.2 : 0.04;
    luz.brilho.material.opacity = ligada ? 0.9 : 0;
  }
  mancha.material.color.setHex(luzes[nome].cor);
  pontual.color.setHex(luzes[nome].cor);
}

/** Ponte levadiça: tabuleiro com grade, articulado na margem norte. */
function ponte() {
  const g = new THREE.Group(); // o pivô fica na margem norte
  const vao = RIO.sul - RIO.norte + 0.6;
  const tabuleiro = new THREE.Group();
  const piso = caixa(MEIA_RUA * 2, 0.3, vao, 0x9a6b45);
  piso.position.set(0, -0.15, vao / 2);
  tabuleiro.add(piso);
  for (let z = 0.3; z < vao; z += 0.55) {
    const tabua = caixa(MEIA_RUA * 2 - 0.1, 0.03, 0.06, 0x7a5235);
    tabua.position.set(0, 0.01, z);
    tabua.castShadow = false;
    tabuleiro.add(tabua);
  }
  for (const x of [-MEIA_RUA + 0.08, MEIA_RUA - 0.08]) {
    const corrimao = caixa(0.12, 0.12, vao, 0xe2553f);
    corrimao.position.set(x, 0.75, vao / 2);
    tabuleiro.add(corrimao);
    for (let z = 0.3; z < vao; z += 1.0) {
      const pino = caixa(0.1, 0.75, 0.1, 0xffffff);
      pino.position.set(x, 0.38, z);
      tabuleiro.add(pino);
    }
  }
  g.add(tabuleiro);
  // Torres listradas nas duas margens.
  const listras = new THREE.MeshStandardMaterial({ map: texturaDeListras('#ffcc1f', '#2b2f36', 6), roughness: 0.6 });
  for (const x of [-MEIA_RUA - 0.45, MEIA_RUA + 0.45]) {
    for (const z of [-0.3, vao + 0.3]) {
      const torre = malha(new THREE.BoxGeometry(0.5, 2.0, 0.5), listras);
      torre.position.set(x, 1.0, z);
      g.add(torre);
    }
  }
  g.userData = { tabuleiro };
  return g;
}

/** Alavanca da ponte: base, haste e bola vermelha grande (alvo de toque). */
function alavanca() {
  const g = new THREE.Group();
  const base = caixaRedonda(0.9, 0.5, 0.9, 0.1, 0x3a404b);
  base.position.y = 0.25;
  const braco = new THREE.Group();
  const haste = malha(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), material(0xd9dde3, { metalness: 0.5 }));
  haste.position.y = 0.6;
  const bola = malha(new THREE.SphereGeometry(0.24, 18, 12), material(0xe8333a, { roughness: 0.35 }));
  bola.position.y = 1.25;
  braco.add(haste, bola);
  braco.position.y = 0.5;
  g.add(base, braco);
  g.userData = { braco };
  return g;
}

/** Portão de duas folhas, dobradiças nas pontas; abre para dentro do parque. */
function portao() {
  const g = new THREE.Group();
  const folhas = [];
  for (const lado of [-1, 1]) {
    const dobradica = new THREE.Group();
    dobradica.position.set(lado * MEIA_RUA, 0, 0);
    const folha = new THREE.Group();
    const largura = MEIA_RUA;
    const mat = material(COR.portao, { roughness: 0.4, metalness: 0.3 });
    [[0.15, 0.12], [1.55, 0.12]].forEach(([y, h]) => {
      const barra = caixa(largura, h, 0.12, mat);
      barra.position.set(-lado * largura / 2, y, 0);
      folha.add(barra);
    });
    for (let k = 0; k < 6; k += 1) {
      const grade = caixa(0.08, 1.5, 0.08, mat);
      grade.position.set(-lado * (0.2 + k * (largura - 0.3) / 5), 0.85, 0);
      folha.add(grade);
    }
    dobradica.add(folha);
    g.add(dobradica);
    folhas.push({ dobradica, lado });
  }
  // Fechadura em forma de cadeado no meio (some quando abre).
  const cadeado = caixaRedonda(0.4, 0.45, 0.2, 0.08, 0xffd23f, { metalness: 0.6, roughness: 0.3 });
  cadeado.position.set(0, 1.0, 0.12);
  g.add(cadeado);
  for (const lado of [-1, 1]) {
    const pilar = caixaRedonda(0.5, 2.1, 0.5, 0.08, 0xffffff);
    pilar.position.set(lado * (MEIA_RUA + 0.25), 1.05, 0);
    const bola = malha(new THREE.SphereGeometry(0.26, 16, 12), material(COR.portao));
    bola.position.set(lado * (MEIA_RUA + 0.25), 2.35, 0);
    g.add(pilar, bola);
  }
  g.userData = { folhas, cadeado };
  return g;
}

function cerca(x0, x1, z) {
  const mat = material(COR.cerca, { roughness: 0.6 });
  for (let x = x0; x <= x1; x += 0.55) {
    const ripa = caixa(0.14, 0.9, 0.08, mat);
    ripa.position.set(x, 0.45, z);
    cena.add(ripa);
  }
  const travessa = caixa(x1 - x0, 0.1, 0.06, mat);
  travessa.position.set((x0 + x1) / 2, 0.6, z - 0.05);
  cena.add(travessa);
}

function chave() {
  const g = new THREE.Group();
  const ouro = material(0xffd23f, { metalness: 0.7, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.25 });
  const argola = malha(new THREE.TorusGeometry(0.28, 0.09, 12, 24), ouro);
  argola.position.y = 0.45;
  const haste = caixa(0.12, 0.8, 0.1, ouro);
  haste.position.y = -0.2;
  const dente1 = caixa(0.25, 0.1, 0.1, ouro); dente1.position.set(0.15, -0.5, 0);
  const dente2 = caixa(0.18, 0.1, 0.1, ouro); dente2.position.set(0.12, -0.3, 0);
  g.add(argola, haste, dente1, dente2);
  return g;
}

function balao(cor) {
  const g = new THREE.Group();
  const esfera = malha(new THREE.SphereGeometry(0.55, 24, 18), material(cor, { roughness: 0.25, metalness: 0.05 }));
  esfera.scale.y = 1.18;
  esfera.position.y = 2.3;
  const no = malha(new THREE.ConeGeometry(0.1, 0.16, 10), material(cor));
  no.position.y = 1.62;
  no.rotation.x = Math.PI;
  const brilho = malha(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
  brilho.position.set(-0.2, 2.6, 0.38);
  const fio = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 1.55, 0), new THREE.Vector3(0.05, 0.8, 0), new THREE.Vector3(0, 0.2, 0)]), new THREE.LineBasicMaterial({ color: 0x555555 }));
  const peso = caixaRedonda(0.3, 0.2, 0.3, 0.06, 0xffffff);
  peso.position.y = 0.1;
  g.add(esfera, no, brilho, fio, peso);
  return g;
}

/** Seta de missão: cone apontando para baixo + anel no chão, pulando. */
function marcador(cor = 0x22d36b) {
  const g = new THREE.Group();
  const seta = malha(new THREE.ConeGeometry(0.6, 1.1, 4), new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.35, roughness: 0.4 }), { recebe: false });
  seta.rotation.x = Math.PI;
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.2, 40), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.75, depthWrite: false }));
  anel.rotation.x = -Math.PI / 2;
  g.add(seta, anel);
  g.userData = { seta, anel };
  return g;
}

/** Bloco de pular: cubo arredondado colorido com número em cima. */
function blocoDePular(numero, cor, altura) {
  const g = new THREE.Group();
  const bloco = caixaRedonda(1.7, altura, 1.7, 0.2, cor, { roughness: 0.5 });
  bloco.position.y = altura / 2;
  const tampa = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshBasicMaterial({ map: texturaDeNumero(numero, { borda: '#ffffff', fundo: '#ffffff', cor: '#21384d' }) }));
  tampa.rotation.set(-Math.PI / 2, 0, Math.PI); // o topo do número aponta para o alto da tela
  tampa.position.y = altura + 0.01;
  g.add(bloco, tampa);
  g.userData = { altura };
  return g;
}

/** Dino amigo: corpo oval, cabeça redonda, rabo, espinhos, olhos grandes. */
function dino() {
  const g = new THREE.Group();
  const corpo = new THREE.Group();
  g.add(corpo);
  const verde = material(COR.dino, { roughness: 0.55 });
  const barriga = material(0xd9f5b0, { roughness: 0.6 });
  const tronco = malha(new THREE.SphereGeometry(0.6, 24, 18), verde);
  tronco.scale.set(0.9, 0.85, 1.15);
  tronco.position.y = 0.75;
  const peito = malha(new THREE.SphereGeometry(0.45, 20, 14), barriga);
  peito.scale.set(0.8, 0.8, 0.6);
  peito.position.set(0, 0.7, -0.35);
  const cabeca = malha(new THREE.SphereGeometry(0.45, 24, 18), verde);
  cabeca.scale.set(1, 0.92, 1.1);
  cabeca.position.set(0, 1.45, -0.55);
  const rabo = malha(new THREE.ConeGeometry(0.3, 1.0, 14), verde);
  rabo.rotation.x = -Math.PI / 2 - 0.35;
  rabo.position.set(0, 0.7, 0.95);
  corpo.add(tronco, peito, cabeca, rabo);
  [-0.2, 0.2].forEach(x => {
    const olho = malha(new THREE.SphereGeometry(0.13, 14, 10), material(0xffffff, { roughness: 0.3 }));
    olho.position.set(x, 1.57, -0.92);
    const pupila = malha(new THREE.SphereGeometry(0.07, 12, 8), material(0x1c1c1c, { roughness: 0.2 }));
    pupila.position.set(x, 1.57, -1.03);
    corpo.add(olho, pupila);
    const perna = malha(new THREE.CylinderGeometry(0.14, 0.16, 0.4, 10), verde);
    perna.position.set(x * 1.6, 0.2, 0.05);
    corpo.add(perna);
  });
  [0, 1, 2, 3].forEach(k => {
    const espinho = malha(new THREE.ConeGeometry(0.12, 0.3, 4), material(0xff8a1f));
    espinho.position.set(0, 1.25 - k * 0.12, -0.2 + k * 0.3);
    corpo.add(espinho);
  });
  g.userData = { corpo };
  return g;
}

// ---------------------------------------------------------------- montagem
let carro, sinal, aPonte, aAlavanca, oPortao, aChave, oDino, alvo, baloes = [], blocos = [];

function montarParque() {
  quintal(-LIMITE, LIMITE, RIO.sul + 0.6, LIMITE, COR.gramaParque);
  cerca(-20, -MEIA_RUA - 0.6, RIO.sul + 2.2);
  cerca(MEIA_RUA + 0.6, 20, RIO.sul + 2.2);
  oPortao = portao();
  oPortao.position.set(0, 0.2, RIO.sul + 2.2);
  cena.add(oPortao);

  const alturas = [0.7, 0.95, 1.2, 0.95, 0.7];
  // Da esquerda para a direita na tela (leste → oeste): 1, 2, 3, 4, 5.
  const posicoes = [[12, 22.5], [9.6, 21.2], [7.1, 22.4], [4.8, 23.8], [7.4, 25.6]];
  posicoes.forEach(([x, z], k) => {
    const b = blocoDePular(k + 1, COR.blocos[k], alturas[k]);
    b.position.set(x, 0.2, z);
    cena.add(b);
    blocos.push(b);
  });
  oDino = dino();
  cena.add(oDino);

  // Garagem do Rael: o fim de cada passeio.
  const garagem = casa({ largura: 6, profundidade: 4.6 });
  garagem.position.set(0, 0.2, RIO.sul + 13.5);
  garagem.rotation.y = Math.PI; // frente para o norte, para a câmera
  const portaGaragem = malha(new THREE.BoxGeometry(2.8, 1.9, 0.1), new THREE.MeshStandardMaterial({ map: texturaDeListras('#ffffff', '#d6ecff', 10), roughness: 0.6 }));
  portaGaragem.rotation.z = Math.PI / 2;
  portaGaragem.position.set(-0.9, 1.15, RIO.sul + 13.42);
  cena.add(garagem, portaGaragem);

  for (const [x, z] of [[8, 21], [12, 25], [-16, 27], [15, 30], [6, 31], [-3, 33], [-14, 20.5], [17, 20.5]]) {
    const a = arvore();
    a.position.set(x, 0.2, z);
    cena.add(a);
  }
  for (let k = 0; k < 40; k += 1) {
    const flor = malha(new THREE.SphereGeometry(0.12, 8, 6), material(escolher([0xff6b9a, 0xffffff, 0xffcc1f, 0xb07cff])), { sombra: false });
    flor.position.set(-18 + sorte() * 36, 0.32, RIO.sul + 3 + sorte() * 16);
    if (Math.abs(flor.position.x) < 3) continue;
    cena.add(flor);
  }
}

function montarObjetosDaMissao() {
  // Carrinho na rua do meio, faixa da direita, indo para o sul (para o rio).
  carro = carrinho();
  carro.scale.setScalar(1.2); // um pouco maior que o real: é o herói da tela
  carro.position.set(-1.1, 0.06, -7.5);
  carro.rotation.y = Math.PI;
  cena.add(carro);

  sinal = semaforo();
  sinal.position.set(-MEIA_RUA - 0.7, 0.18, -MEIA_RUA - 0.7);
  sinal.rotation.y = Math.PI; // de frente para quem vem do norte
  cena.add(sinal);
  const linhaDePare = malha(new THREE.BoxGeometry(MEIA_RUA, 0.02, 0.3), material(0xffffff), { sombra: false });
  linhaDePare.position.set(-MEIA_RUA / 2, 0.08, -MEIA_RUA - 2.3);
  cena.add(linhaDePare);

  const cores = ['vermelho', 'azul', 'amarelo', 'verde'];
  // Balões entre as casas, nunca na frente de uma porta numerada.
  [[8.75, 2.7], [13.85, 2.7], [-9.0, 2.7], [-16.5, 2.7]].forEach(([x, z], k) => {
    const b = balao(COR.baloes[cores[k]]);
    b.position.set(x, 0.18, z);
    b.userData.fase = k * 1.7;
    cena.add(b);
    baloes.push(b);
  });
  alvo = marcador();
  cena.add(alvo);

  aPonte = ponte();
  aPonte.position.set(0, 0.2, RIO.norte - 0.3);
  cena.add(aPonte);
  aAlavanca = alavanca();
  aAlavanca.position.set(-MEIA_RUA - 0.9, 0.18, RIO.norte - 1.4);
  cena.add(aAlavanca);

  aChave = chave();
  aChave.position.set(-9.5, 1.3, -2.9);
  cena.add(aChave);
}

// ---------------------------------------------------------------- câmera
const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.5, 200);
/**
 * Câmera do jogo: fixa no ângulo (nunca gira com o carro), ao norte e acima,
 * olhando para o sul. Em retrato ela recua para caber a rua.
 * "Para cima na tela" é sempre sul (rumo ao rio e ao parque): as setas
 * ▲▼◀▶ nunca mudam de sentido, como no Meu Primeiro Labirinto.
 */
function posicionarCamera() {
  const retrato = window.innerHeight > window.innerWidth;
  const foco = new THREE.Vector3(carro.position.x + 0.6, 0, carro.position.z + 6.5);
  let deslocamento;
  if (VISTA === 'geral') {
    foco.set(0, 0, 4);
    deslocamento = new THREE.Vector3(0, 52, -40);
  } else if (VISTA === 'perto') {
    foco.copy(carro.position).add(new THREE.Vector3(0, 0.6, 0));
    deslocamento = new THREE.Vector3(-4.6, 3.0, 6.2);
  } else if (VISTA === 'parque') {
    foco.set(7.5, 0.8, 23.2);
    deslocamento = new THREE.Vector3(-2, 9, -9);
  } else if (VISTA === 'ponte') {
    foco.set(0, 0.5, (RIO.norte + RIO.sul) / 2);
    deslocamento = new THREE.Vector3(13, 6, -5);
  } else {
    // Mesma inclinação sempre. A distância é a MAIOR entre a que mostra a
    // largura pedida (27 m em paisagem, 17 m em retrato) e a que mostra 19 m
    // de "altura" no foco. Sem a segunda regra, telas 16:9 de computador
    // ficam perto demais e cortam a ponte e as placas.
    const largura = retrato ? 17 : 27;
    const meiaAltura = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distancia = Math.max(largura / (2 * meiaAltura * camera.aspect), 19 / (2 * meiaAltura));
    deslocamento = new THREE.Vector3(0, 27, -23).normalize().multiplyScalar(distancia);
  }
  camera.position.copy(foco).add(deslocamento);
  camera.lookAt(foco);
  sol.target.position.copy(foco);
  sol.position.copy(foco).add(DIRECAO_DO_SOL);
}

function redimensionar() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  posicionarCamera();
}
window.addEventListener('resize', redimensionar);

// ---------------------------------------------------------------- animação
/** Sobe e desce rápido, desacelera no fim e quica uma vez (ponte, portão). */
function moleDeChegada(t) {
  if (t >= 1) return 1;
  const c4 = (2 * Math.PI) / 3;
  return t <= 0 ? 0 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

/**
 * Pulo fofinho: agacha (amassa), sobe em arco, estica no ar, pousa e balança.
 * Devolve { altura, escalaY } para t de 0 a 1 do pulo.
 */
export function puloFofinho(t, alturaMaxima = 1.4) {
  if (t < 0.15) { // agachar
    const k = t / 0.15;
    return { altura: 0, escalaY: 1 - 0.25 * Math.sin(k * Math.PI / 2) };
  }
  if (t < 0.75) { // voo
    const k = (t - 0.15) / 0.6;
    return { altura: alturaMaxima * 4 * k * (1 - k), escalaY: 1 + 0.18 * Math.sin(k * Math.PI) };
  }
  const k = (t - 0.75) / 0.25; // pouso com mola
  return { altura: 0, escalaY: 1 - 0.22 * Math.exp(-4 * k) * Math.cos(k * Math.PI * 3) };
}

function aplicarEscala(objeto, escalaY) {
  objeto.scale.set(1 / Math.sqrt(escalaY), escalaY, 1 / Math.sqrt(escalaY)); // conserva o volume
}

const relogio = new THREE.Timer();
let tempo = PARADO ? (Number(parametros.get('tempo')) || 2.4) : 0; // ?parado&tempo=1.9 congela num instante

function animar() {
  relogio.update();
  if (!PARADO) tempo += Math.min(relogio.getDelta(), 1 / 20);

  // Semáforo: 3 s vermelho, 1 s amarelo... na referência alterna devagar.
  const ciclo = tempo % 7;
  const cor = SINAL_FIXO || (ciclo < 3 ? 'vermelho' : ciclo < 4 ? 'amarelo' : 'verde');
  acender(sinal, cor);

  // Ponte: levantada → abaixa com quique → fica → levanta devagar.
  const tPonte = PONTE_FIXA ?? (() => {
    const c = tempo % 8;
    if (c < 1) return 0;
    if (c < 3) return moleDeChegada((c - 1) / 2);
    if (c < 6) return 1;
    return 1 - (c - 6) / 2;
  })();
  aPonte.userData.tabuleiro.rotation.x = -1.25 * (1 - tPonte);
  aAlavanca.userData.braco.rotation.z = 0.7 - 1.4 * tPonte;

  const tPortao = PORTAO_FIXO ?? (() => {
    const c = (tempo + 3) % 8;
    if (c < 1) return 0;
    if (c < 3) return moleDeChegada((c - 1) / 2);
    if (c < 6) return 1;
    return 1 - (c - 6) / 2;
  })();
  for (const { dobradica, lado } of oPortao.userData.folhas) dobradica.rotation.y = lado * 1.75 * tPortao;
  oPortao.userData.cadeado.visible = tPortao < 0.05;

  // Balões balançam; a seta da missão quica sobre o balão vermelho.
  baloes.forEach(b => {
    b.position.y = 0.18 + Math.sin(tempo * 1.6 + b.userData.fase) * 0.12;
    b.rotation.z = Math.sin(tempo * 1.1 + b.userData.fase) * 0.06;
  });
  const alvoBalao = baloes[0];
  alvo.position.set(alvoBalao.position.x, 0.2, alvoBalao.position.z);
  alvo.userData.seta.position.y = 3.7 + Math.abs(Math.sin(tempo * 3)) * 0.5;
  alvo.userData.anel.position.y = 0.02;
  alvo.userData.anel.scale.setScalar(1 + 0.12 * Math.sin(tempo * 4));

  aChave.rotation.y = tempo * 1.5;
  aChave.position.y = 1.3 + Math.sin(tempo * 2) * 0.12;

  // Dino pula de bloco em bloco, em ordem, sem parar.
  const passo = 1.1;
  const indice = Math.floor(tempo / passo) % blocos.length;
  const t = (tempo % passo) / passo;
  const de = blocos[indice];
  const para = blocos[(indice + 1) % blocos.length];
  const pulo = puloFofinho(t, 1.3);
  const k = Math.min(1, Math.max(0, (t - 0.15) / 0.6));
  oDino.position.set(
    THREE.MathUtils.lerp(de.position.x, para.position.x, k),
    0.2 + THREE.MathUtils.lerp(de.userData.altura, para.userData.altura, k) + pulo.altura,
    THREE.MathUtils.lerp(de.position.z, para.position.z, k),
  );
  oDino.rotation.y = Math.atan2(de.position.x - para.position.x, de.position.z - para.position.z);
  aplicarEscala(oDino.userData.corpo, pulo.escalaY);

  // Carrinho: parado no sinal vermelho, motor "respirando"; pulinho a cada 4 s.
  const tCarro = (tempo % 4) / 1.0;
  const puloCarro = tCarro < 1 ? puloFofinho(tCarro, 0.7) : { altura: 0, escalaY: 1 + Math.sin(tempo * 18) * 0.008 };
  // O carro inteiro sobe (rodas junto); só a carroceria amassa e estica.
  carro.position.y = 0.06 + puloCarro.altura;
  aplicarEscala(carro.userData.corpo, puloCarro.escalaY);

  ondas.forEach((onda, i) => {
    onda.position.x = -20 + ((tempo * 0.8 + i * 7) % 40);
    onda.material.opacity = 0.35 + 0.3 * Math.sin(tempo * 2 + i);
  });

  renderer.render(cena, camera);
  if (!PARADO) requestAnimationFrame(animar);
  else document.title = 'pronto';
}

await carregarFonte();
montarChao();
montarRuas();
montarQuarteiroes();
montarParque();
montarObjetosDaMissao();
redimensionar();
animar();
window.__cena = { cena, renderer, camera };

/**
 * materiais.js — paleta de cores, cache de materiais e texturas em <canvas>
 * para o Passeio na Cidade. Valores copiados da referência em
 * docs/planos/passeio-na-cidade-referencia/cena.js.
 */
import * as THREE from 'three';
import fredokaUrl from '../../../shared/fontes/fredoka-one-400.woff2?url';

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
  carro: 0x2f80ed,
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

const materiais = new Map();
let fonteDosNumeros = 'bold system-ui, sans-serif';
let promessaFonte = null;
let haloCache = null;

function chaveExtra(extra) {
  return Object.entries(extra)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([chave, valor]) => {
      const serializado = valor && typeof valor === 'object' && 'uuid' in valor
        ? valor.uuid
        : JSON.stringify(valor);
      return `${chave}:${serializado}`;
    })
    .join('|');
}

/** Devolve um MeshStandardMaterial em cache para reaproveitar entre malhas. */
export function material(cor, extra = {}) {
  const chave = `${cor}-${chaveExtra(extra)}`;
  if (!materiais.has(chave)) {
    materiais.set(
      chave,
      new THREE.MeshStandardMaterial({ color: cor, roughness: 0.78, metalness: 0, ...extra }),
    );
  }
  return materiais.get(chave);
}

/** Garante que a fonte local Fredoka One esteja pronta antes de desenhar placas. */
/** Fonte dos números já carregada (Fredoka One, ou a do sistema se ela não carregar). */
export function fonteDosNumerosAtual() {
  return fonteDosNumeros;
}

export function carregarFonte() {
  if (promessaFonte) return promessaFonte;
  promessaFonte = (async () => {
    if (typeof document === 'undefined' || !document.fonts) return fonteDosNumeros;
    try {
      await document.fonts.load('400 170px "Fredoka One"');
      if (!document.fonts.check('400 170px "Fredoka One"') && typeof FontFace !== 'undefined') {
        const fonte = new FontFace('Fredoka One', `url(${fredokaUrl})`);
        await fonte.load();
        document.fonts.add(fonte);
      }
      fonteDosNumeros = '"Fredoka One", system-ui, sans-serif';
    } catch {
      fonteDosNumeros = 'bold system-ui, sans-serif';
    }
    return fonteDosNumeros;
  })();
  return promessaFonte;
}

/** Placa redonda com número: branca, borda azul, número azul-escuro. */
export function texturaDeNumero(
  numero,
  { fundo = '#ffffff', borda = '#0f5aa8', cor = '#17518f' } = {},
) {
  const tela = document.createElement('canvas');
  tela.width = 256;
  tela.height = 256;
  const c = tela.getContext('2d');
  c.fillStyle = borda;
  c.beginPath();
  c.arc(128, 128, 124, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = fundo;
  c.beginPath();
  c.arc(128, 128, 104, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = cor;
  // Dois algarismos (a casa 10 da Cidade Grande) cabem no círculo com a letra menor.
  c.font = `${String(numero).length > 1 ? 128 : 170}px ${fonteDosNumeros}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(numero), 128, String(numero).length > 1 ? 136 : 140);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 4;
  return textura;
}

/**
 * Placa retangular com uma palavra em caixa alta: fundo branco, borda vermelha e letras
 * vermelhas (placa de rua interditada). Proporção 3:1.
 */
export function texturaDePlaca(texto, { fundo = '#ffffff', borda = '#d7262e', cor = '#c8202a' } = {}) {
  const tela = document.createElement('canvas');
  tela.width = 768;
  tela.height = 256;
  const c = tela.getContext('2d');
  const arredondado = (x, y, l, a, r) => {
    c.beginPath();
    c.roundRect(x, y, l, a, r);
    c.fill();
  };
  c.fillStyle = borda;
  arredondado(0, 0, 768, 256, 40);
  c.fillStyle = fundo;
  arredondado(22, 22, 724, 212, 24);
  c.fillStyle = cor;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const palavra = String(texto).toLocaleUpperCase('pt-BR');
  let tamanho = 150;
  c.font = `${tamanho}px ${fonteDosNumeros}`;
  while (tamanho > 40 && c.measureText(palavra).width > 660) {
    tamanho -= 6;
    c.font = `${tamanho}px ${fonteDosNumeros}`;
  }
  c.fillText(palavra, 384, 136);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  textura.anisotropy = 8;
  return textura;
}

/** Textura listrada horizontal usada nos toldos, torres da ponte e garagem. */
export function texturaDeListras(corA, corB, listras = 6) {
  const tela = document.createElement('canvas');
  tela.width = 256;
  tela.height = 64;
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

/** Mancha de luz redonda para sombra de contato e halo do semáforo. */
export function texturaDeHalo() {
  if (haloCache) return haloCache;
  const tela = document.createElement('canvas');
  tela.width = 128;
  tela.height = 128;
  const c = tela.getContext('2d');
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const textura = new THREE.CanvasTexture(tela);
  textura.colorSpace = THREE.SRGBColorSpace;
  haloCache = textura;
  return textura;
}

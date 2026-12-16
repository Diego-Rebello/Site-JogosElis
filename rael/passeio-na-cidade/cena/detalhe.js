/**
 * detalhe.js — versão simples das quadras longe (P20, Etapa C5).
 *
 * Na cidade grande, cada quadra (e cada área ao sul do rio) tem duas versões: a completa, com
 * janelas, telhados e árvores de verdade, e uma simples, feita só de caixas coloridas numa
 * chamada de desenho só e sem sombra. Antes de cada quadro, `atualizarNiveisDeDetalhe` mostra
 * a completa quando a câmera está perto (no chão, contando só x e z) e a simples quando está
 * longe; a névoa da câmera de trás começa aos 55 m e esconde a troca.
 *
 * A cidade de hoje (trilho) não usa: lá tudo continua completo, como antes.
 */
import * as THREE from 'three';
import { retanguloDaConstrucao } from '../mapa.js';
import { COR, material } from './materiais.js';
import { juntarPorMaterial, malha } from './pecas.js';

/** Distância (m, no chão) da câmera até a beira da quadra a partir da qual vale a versão simples. */
export const LIMIAR_DO_DETALHE = 42;

/** Cor principal de cada peça especial na versão simples (quando o item não traz `cor`). */
const COR_SIMPLES = Object.freeze({
  estadio: 0x2f80ed,
  rodaGigante: 0xe8333a,
  barraca: 0xffcc1f,
  sorveteria: 0xffd1e3,
  celeiro: 0xc0392b,
  caixaDaguaAlta: 0x2f80ed,
  cercaDeMadeira: 0x9a6b45,
  plantacao: 0x6cc644,
  trator: 0x2fbf5a,
  laguinho: COR.agua,
  galinheiro: 0xd9b38c,
  farol: 0xe8333a,
  quiosque: 0xe8c872,
  guardaSol: 0xe8333a,
  coqueiro: 0x3f9e4f,
  pista: 0x3d434c,
  torreDeControle: 0xf4f6f8,
  terminal: 0xf4f6f8,
  aviao: 0xffffff,
  helipontoNoChao: 0x2b2f36,
  cataVento: 0xffffff,
  escola: 0xffe9a8,
  mercado: 0xd6ecff,
  lojaDoPosto: 0xffffff,
  siloDeConcreto: 0xd9d2c4,
  tanqueDeCombustivel: 0xf4f6f8,
  fabrica: 0xc0573e,
  conteineres: 0x2f80ed,
  guindaste: 0xffcc1f,
  escritorio: 0xf4f6f8,
  torreDoRelogio: 0xc0573e,
  quartel: 0xe8333a,
  delegacia: 0x2f6fe8,
  chafariz: 0xd9d2c4,
});

/**
 * Peças cujo `cor` é o número da cor numa paleta (o guarda-sol e a barraca listrados), não a cor
 * em si: a versão simples usa a primeira cor da listra (0, 1 e 2 lidos como cor davam preto).
 */
const COR_POR_INDICE = Object.freeze({
  guardaSol: [0xe8333a, 0x2f80ed, 0xffcc1f],
  barraca: [0xe8333a, 0x2f80ed, 0xffcc1f, 0x2fbf5a],
});

/** A cor da caixa de uma construção na versão simples. */
export function corNaVersaoSimples(c) {
  const paleta = COR_POR_INDICE[c.tipo];
  if (paleta) return paleta[(Number(c.cor) || 0) % paleta.length];
  return c.cor ?? c.corParede ?? COR_SIMPLES[c.tipo] ?? 0xe4e0d6;
}

/** Marcos dos bairros: continuam completos de longe (são o que se vê de longe). */
export const MARCOS_COMPLETOS = new Set(['cataVento', 'guindaste', 'torreDoRelogio', 'rodaGigante', 'caixaDaguaAlta', 'farol', 'torreDeControle']);

/** Altura da caixa simples quando a peça é vazada ou baixa por dentro (o estádio é arquibancada). */
const ALTURA_SIMPLES = Object.freeze({ estadio: 4.8, cercaDeMadeira: 1.1, plantacao: 0.4, laguinho: 0.1, pista: 0.06, helipontoNoChao: 0.1 });

/** Peças que somem na versão simples (pequenas demais para se ver de longe). */
const SEM_VERSAO_SIMPLES = new Set(['canteiro', 'banco', 'mastro', 'vaca', 'biruta', 'esteira', 'totemDoPosto', 'pier', 'barco', 'barcoAVela', 'guardaSol']);

function caixaSimples(ret, y0, altura, cor) {
  const largura = Math.max(0.2, ret.x1 - ret.x0);
  const fundo = Math.max(0.2, ret.z1 - ret.z0);
  const m = malha(new THREE.BoxGeometry(largura, altura, fundo), material(cor), { sombra: false, recebe: false });
  m.position.set((ret.x0 + ret.x1) / 2, y0 + altura / 2, (ret.z0 + ret.z1) / 2);
  return m;
}

function alturaDaConstrucao(c) {
  if (c.altura !== undefined) return c.altura;
  if (c.tipo === 'predio') return 2.2 * ((c.andares || 2) + 1) + 0.4;
  return 4.3;
}

/**
 * Monta a versão simples de uma quadra ou área: chão (`chao`: retângulos com cor), pisos,
 * construções (caixa da cor da parede, com o telhado das casas por cima), lojas, hospital e
 * árvores (copas de 8 triângulos). Devolve um objeto 3D de uma chamada só, invisível de início.
 */
export function montarVersaoSimples(nome, {
  chao = [], pisos = [], construcoes = [], lojas = [], hospital = null, arvores = [], criarCompleto = null,
} = {}) {
  const bruto = new THREE.Group();
  for (const c of chao) bruto.add(caixaSimples(c, c.y ?? 0, c.altura ?? 0.2, c.cor));
  for (const p of pisos) bruto.add(caixaSimples(p, 0.2, 0.03, p.cor));

  for (const c of construcoes) {
    if (SEM_VERSAO_SIMPLES.has(c.tipo)) continue;
    if (MARCOS_COMPLETOS.has(c.tipo) && criarCompleto) {
      const peca = criarCompleto(c);
      peca.position.set(c.x, c.y ?? 0.2, c.z);
      peca.rotation.y = c.rotacaoY || 0;
      bruto.add(peca);
      continue;
    }
    const ret = retanguloDaConstrucao(c);
    const y0 = c.naAgua ? 0 : 0.2;
    const altura = ALTURA_SIMPLES[c.tipo] ?? alturaDaConstrucao(c);
    if (c.tipo === 'casa') {
      bruto.add(caixaSimples(ret, y0, 2.6, c.corParede ?? 0xfff3d6));
      const telhado = { x0: ret.x0 - 0.2, x1: ret.x1 + 0.2, z0: ret.z0 - 0.2, z1: ret.z1 + 0.2 };
      bruto.add(caixaSimples(telhado, y0 + 2.6, 1.3, c.corTelhado ?? 0xe2553f));
      continue;
    }
    const cor = corNaVersaoSimples(c);
    // Peças baixas e chatas (pista, plantação) viram só um tapete; as altas, uma caixa cheia.
    bruto.add(caixaSimples(ret, y0, Math.max(0.05, altura), cor));
  }

  for (const l of lojas) {
    const r = l.rotacaoY ?? Math.PI;
    let ret;
    if (Math.abs(Math.sin(r)) > Math.abs(Math.cos(r))) {
      const dirX = Math.sin(r) >= 0 ? 1 : -1;
      ret = {
        x0: dirX > 0 ? l.x - l.profundidade : l.x,
        x1: dirX > 0 ? l.x : l.x + l.profundidade,
        z0: l.z - l.largura / 2,
        z1: l.z + l.largura / 2,
      };
    } else {
      ret = retanguloDaConstrucao(l);
    }
    bruto.add(caixaSimples(ret, 0.18, 3.35, l.corParede ?? l.cor ?? 0xfff3d6));
  }
  if (hospital) {
    bruto.add(caixaSimples(retanguloDaConstrucao(hospital), 0.2, 2.2 * ((hospital.andares || 2) + 1) + 0.4, 0xf4f6f8));
  }

  const geoCopa = new THREE.OctahedronGeometry(1, 0);
  for (const a of arvores) {
    const raio = a.pequena ? 0.7 : 1.5;
    const copa = malha(geoCopa, material(a.corFolha ?? 0x4caf50), { sombra: false, recebe: false });
    copa.scale.set(raio, raio * 1.1, raio);
    copa.position.set(a.x, (a.y ?? 0.2) + (a.pequena ? 0.7 : 2.2), a.z);
    bruto.add(copa);
  }

  const simples = juntarPorMaterial(bruto);
  simples.name = `${nome}-simples`;
  simples.visible = false;
  simples.traverse(o => {
    o.castShadow = false;
    o.receiveShadow = false;
  });
  return simples;
}

/** Retângulo que cobre uma lista de retângulos e pontos (para as áreas fora da grade). */
export function retanguloQueCobre(itens) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const r of itens) {
    x0 = Math.min(x0, r.x0 ?? r.x);
    x1 = Math.max(x1, r.x1 ?? r.x);
    z0 = Math.min(z0, r.z0 ?? r.z);
    z1 = Math.max(z1, r.z1 ?? r.z);
  }
  return { x0, x1, z0, z1 };
}

/** Distância no chão de um ponto até um retângulo (0 dentro dele). */
export function distanciaAoRetangulo(x, z, r) {
  const dx = Math.max(r.x0 - x, 0, x - r.x1);
  const dz = Math.max(r.z0 - z, 0, z - r.z1);
  return Math.hypot(dx, dz);
}

/**
 * Junta a parte principal (caixas de cor por vértice, todas com o mesmo material) das versões
 * simples num lote só (`THREE.BatchedMesh`): uma chamada de desenho para todas as quadras
 * longe, cada uma ligada ou desligada pela sua instância. O que sobra (peças de textura dos
 * marcos) fica no grupo de cada nível. Muda os `niveis` no lugar (ganham `lote` e `instancia`)
 * e devolve o lote, ou `null` se não houver nada para juntar.
 */
export function juntarVersoesSimplesNumLote(niveis) {
  const principais = niveis.map(n => {
    let maior = null;
    n.simples.traverse(o => {
      if (!o.isMesh || !o.material?.vertexColors || o.material.map) return;
      const tri = o.geometry.attributes.position.count;
      if (!maior || tri > maior.geometry.attributes.position.count) maior = o;
    });
    return maior;
  });
  const materialDoLote = principais.find(Boolean)?.material;
  if (!materialDoLote) return null;
  const usados = principais.map(m => (m && m.material === materialDoLote && !m.geometry.index ? m : null));
  const vertices = usados.reduce((soma, m) => soma + (m ? m.geometry.attributes.position.count : 0), 0);
  const quantas = usados.filter(Boolean).length;
  const lote = new THREE.BatchedMesh(quantas, vertices, 0, materialDoLote);
  lote.name = 'quadras-simples';
  lote.castShadow = false;
  lote.receiveShadow = false;
  niveis.forEach((n, i) => {
    const m = usados[i];
    if (!m) return;
    m.updateMatrixWorld(true);
    const geo = m.geometry.clone().applyMatrix4(m.matrixWorld);
    const id = lote.addGeometry(geo);
    n.instancia = lote.addInstance(id);
    lote.setVisibleAt(n.instancia, false);
    n.lote = lote;
    m.parent.remove(m);
    m.geometry.dispose();
  });
  return lote;
}

/**
 * Mostra a versão completa ou a simples de cada nível conforme a distância da câmera (no chão).
 * `niveis`: lista de `{ cheio, simples, ret, lote?, instancia? }`. Devolve quantos ficaram na
 * versão simples.
 */
export function atualizarNiveisDeDetalhe(niveis, posicaoCamera, limiar = LIMIAR_DO_DETALHE) {
  let simples = 0;
  for (const nivel of niveis) {
    const longe = distanciaAoRetangulo(posicaoCamera.x, posicaoCamera.z, nivel.ret) > limiar;
    if (longe) simples += 1;
    if (nivel.longe === longe) continue;
    nivel.longe = longe;
    nivel.cheio.visible = !longe;
    nivel.simples.visible = longe;
    if (nivel.lote) nivel.lote.setVisibleAt(nivel.instancia, longe);
  }
  return simples;
}

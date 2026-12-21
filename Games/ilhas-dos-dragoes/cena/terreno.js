import * as THREE from 'three';
import { FOLHAS, TAMANHO_DA_FOLHA, origemDaFolha } from '../folhas.js';
import { TAM_PEDACO, dadosDoPedaco } from './terreno-dados.js';

const TAM_SETOR = 400; // 4×4 pedaços por setor -> máximo de 16 draw calls para o terreno todo

function passoAlvo(dist, passoAtual, detalheFixo) {
  if (detalheFixo) return detalheFixo;
  // Histerese de 20 m para evitar troca constante de LOD na fronteira
  if (passoAtual === 4 && dist <= 270) return 4;
  if (passoAtual === 8 && dist <= 620 && dist > 230) return 8;
  if (passoAtual === 16 && dist > 580) return 16;
  if (dist <= 250) return 4;
  if (dist <= 600) return 8;
  return 16;
}

/**
 * Cor e luz macias, com manchas miúdas e areia molhada; só a rocha inclinada continua facetada.
 * No Leve saem as manchas (`uManchas` 0), que são a parte cara.
 */
function criarMaterialDoChao(uManchas) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uManchas = uManchas;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vMundo;
        uniform float uManchas;
        float acaso(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float manchas(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(acaso(i), acaso(i + vec2(1, 0)), f.x), mix(acaso(i + vec2(0, 1)), acaso(i + vec2(1, 1)), f.x), f.y);
        }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float margem = 0.2;
        if (uManchas > 0.5) {
          float fino = manchas(vMundo.xz * 1.9) * (1.0 - smoothstep(25.0, 90.0, length(vViewPosition)));
          float medio = manchas(vMundo.xz * 0.23) + 0.5 * manchas(vMundo.xz * 0.61);
          diffuseColor.rgb *= 0.86 + 0.17 * medio + 0.12 * (fino - 0.5);
          margem = 0.4 * manchas(vMundo.xz * 0.4);
        }
        // areia molhada: mais escura rente ao mar (o fundo do mar não muda)
        diffuseColor.rgb *= mix(0.74, 1.0, min(1.0, smoothstep(0.15, 0.95, vMundo.y + margem) + step(vMundo.y, -0.6)));`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        vec3 faceta = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        float ladeira = 1.0 - abs(dot(faceta, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));
        normal = normalize(mix(normal, faceta, smoothstep(0.14, 0.34, ladeira)));`);
  };
  return m;
}

/**
 * Monta o terreno da folha (na 1, de -800 a 800 m) em pedaços de 100 m com 3 níveis de detalhe (4, 8 e 16 m),
 * agrupados por setor de 400x400 m para manter poucas chamadas de desenho.
 */
export function criarTerreno(cena, posInicial = { x: 0, z: 250 }, {
  detalheFixo = 0, qualidade = 'normal', folha = 1, corDoFundo = 0x2c77a8, furoDoFundo = null,
} = {}) {
  const origem = origemDaFolha(folha);
  const uManchas = { value: qualidade === 'leve' ? 0 : 1 };
  const material = criarMaterialDoChao(uManchas);

  const grupo = new THREE.Group();
  cena.add(grupo);

  const pedacos = [];
  const setores = new Map();

  for (let x0 = origem.x; x0 < origem.x + TAMANHO_DA_FOLHA; x0 += TAM_PEDACO) {
    for (let z0 = origem.z; z0 < origem.z + TAMANHO_DA_FOLHA; z0 += TAM_PEDACO) {
      const cx = x0 + TAM_PEDACO / 2;
      const cz = z0 + TAM_PEDACO / 2;
      const dist = Math.hypot(cx - posInicial.x, cz - posInicial.z);
      const passo = passoAlvo(dist, 0, detalheFixo);
      const dados = dadosDoPedaco(x0, z0, passo);
      if (!dados) continue;

      const sx = Math.floor((x0 - origem.x) / TAM_SETOR);
      const sz = Math.floor((z0 - origem.z) / TAM_SETOR);
      const chaveSetor = `${sx},${sz}`;
      if (!setores.has(chaveSetor)) {
        setores.set(chaveSetor, { chave: chaveSetor, mesh: null, pedacos: [], sujo: true });
      }
      const setor = setores.get(chaveSetor);
      const pedaco = { x0, z0, cx, cz, passo, dados, setor };
      pedacos.push(pedaco);
      setor.pedacos.push(pedaco);
    }
  }

  function reconstruirSetor(setor) {
    let totalPontos = 0;
    let totalIndices = 0;
    for (const { dados } of setor.pedacos) {
      totalPontos += dados.posicoes.length / 3;
      totalIndices += dados.indices.length;
    }
    const pos = new Float32Array(totalPontos * 3);
    const nrm = new Float32Array(totalPontos * 3);
    const cor = new Float32Array(totalPontos * 3);
    const idx = new Uint32Array(totalIndices);
    let ponto = 0;
    let q = 0;
    for (const { dados } of setor.pedacos) {
      pos.set(dados.posicoes, ponto * 3);
      nrm.set(dados.normais, ponto * 3);
      cor.set(dados.cores, ponto * 3);
      for (let k = 0; k < dados.indices.length; k += 1) idx[q + k] = dados.indices[k] + ponto;
      q += dados.indices.length;
      ponto += dados.posicoes.length / 3;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere();

    if (setor.mesh) {
      setor.mesh.geometry.dispose();
      setor.mesh.geometry = geo;
    } else {
      const mesh = new THREE.Mesh(geo, material);
      mesh.receiveShadow = true;
      setor.mesh = mesh;
      grupo.add(mesh);
    }
    setor.sujo = false;
  }

  for (const setor of setores.values()) {
    reconstruirSetor(setor);
  }

  let geoFundo;
  if (furoDoFundo && Number.isFinite(furoDoFundo.x) && Number.isFinite(furoDoFundo.z) && furoDoFundo.raio > 0) {
    const shape = new THREE.Shape();
    shape.moveTo(-2500, -2500);
    shape.lineTo(2500, -2500);
    shape.lineTo(2500, 2500);
    shape.lineTo(-2500, 2500);
    shape.closePath();
    const furo = new THREE.Path();
    // Como a malha gira -π/2 em X, o +Z do mundo vira -Y local no Shape.
    const lx = furoDoFundo.x - FOLHAS[folha].x;
    const ly = -(furoDoFundo.z - FOLHAS[folha].z);
    furo.absarc(lx, ly, furoDoFundo.raio, 0, Math.PI * 2, true);
    shape.holes.push(furo);
    geoFundo = new THREE.ShapeGeometry(shape, 48);
  } else {
    geoFundo = new THREE.PlaneGeometry(5000, 5000);
  }
  const fundo = new THREE.Mesh(
    geoFundo,
    new THREE.MeshStandardMaterial({ color: corDoFundo, roughness: 0.95, flatShading: true }),
  );
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.set(FOLHAS[folha].x, -12.5, FOLHAS[folha].z);
  cena.add(fundo);

  function atualizar(posCam) {
    if (detalheFixo) return;
    let refeitos = 0;
    const setoresSujos = new Set();

    for (const p of pedacos) {
      const dist = Math.hypot(p.cx - posCam.x, p.cz - posCam.z);
      const desejado = passoAlvo(dist, p.passo, 0);
      if (desejado !== p.passo) {
        p.passo = desejado;
        p.dados = dadosDoPedaco(p.x0, p.z0, desejado);
        setoresSujos.add(p.setor);
        refeitos += 1;
        if (refeitos >= 2) break;
      }
    }

    for (const setor of setoresSujos) {
      reconstruirSetor(setor);
    }
  }

  function aplicarQualidade(modo) {
    uManchas.value = modo === 'leve' ? 0 : 1;
  }

  /**
   * Corte da névoa (3.4, W16): esconde setores cuja borda mais próxima está além de `fimNevoa + folga`.
   * Na folha 1 nunca é chamado, mantendo o comportamento intacto.
   */
  function atualizarCorteNevoa(posCam, fimNevoa, folga = 60) {
    if (!posCam || !Number.isFinite(fimNevoa)) return;
    const meiaDiagonal = (TAM_SETOR * Math.SQRT2) / 2;
    for (const setor of setores.values()) {
      if (!setor.mesh) continue;
      const [sx, sz] = setor.chave.split(',').map(Number);
      const cx = origem.x + (sx + 0.5) * TAM_SETOR;
      const cz = origem.z + (sz + 0.5) * TAM_SETOR;
      const distBorda = Math.hypot(cx - posCam.x, cz - posCam.z) - meiaDiagonal;
      setor.mesh.visible = distBorda <= fimNevoa + folga;
    }
  }

  return {
    grupo,
    fundo,
    pedacos,
    setores,
    atualizar,
    atualizarCorteNevoa,
    aplicarQualidade,
  };
}

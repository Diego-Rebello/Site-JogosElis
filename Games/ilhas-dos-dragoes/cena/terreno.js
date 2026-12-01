import * as THREE from 'three';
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
 * Monta o terreno de -800 a 800 m em pedaços de 100 m com 3 níveis de detalhe (4, 8 e 16 m),
 * agrupados por setor de 400x400 m para manter poucas chamadas de desenho.
 */
export function criarTerreno(cena, posInicial = { x: 0, z: 250 }, { detalheFixo = 0 } = {}) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.95,
  });

  const grupo = new THREE.Group();
  cena.add(grupo);

  const pedacos = [];
  const setores = new Map();

  for (let x0 = -800; x0 < 800; x0 += TAM_PEDACO) {
    for (let z0 = -800; z0 < 800; z0 += TAM_PEDACO) {
      const cx = x0 + TAM_PEDACO / 2;
      const cz = z0 + TAM_PEDACO / 2;
      const dist = Math.hypot(cx - posInicial.x, cz - posInicial.z);
      const passo = passoAlvo(dist, 0, detalheFixo);
      const dados = dadosDoPedaco(x0, z0, passo);
      if (!dados) continue;

      const sx = Math.floor((x0 + 800) / TAM_SETOR);
      const sz = Math.floor((z0 + 800) / TAM_SETOR);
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
    let totalFloats = 0;
    for (const p of setor.pedacos) {
      totalFloats += p.dados.posicoes.length;
    }
    const pos = new Float32Array(totalFloats);
    const cor = new Float32Array(totalFloats);
    let offset = 0;
    for (const p of setor.pedacos) {
      pos.set(p.dados.posicoes, offset);
      cor.set(p.dados.cores, offset);
      offset += p.dados.posicoes.length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    geo.computeVertexNormals();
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

  const fundo = new THREE.Mesh(
    new THREE.PlaneGeometry(5000, 5000),
    new THREE.MeshStandardMaterial({ color: 0x2c77a8, roughness: 0.95, flatShading: true }),
  );
  fundo.rotation.x = -Math.PI / 2;
  fundo.position.y = -12.5;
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
    const receber = modo !== 'leve';
    for (const setor of setores.values()) {
      if (setor.mesh) setor.mesh.receiveShadow = receber;
    }
  }

  return {
    grupo,
    fundo,
    pedacos,
    setores,
    atualizar,
    aplicarQualidade,
  };
}

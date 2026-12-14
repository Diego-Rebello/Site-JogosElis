import * as THREE from 'three';
import { aplicarPose } from './dragao.js';
import { definirLuzDoDia, descartarDragao, montarDragao } from './dragao-pele.js';
import { criarBicho } from './bichos.js';
import { criarModeloSegredoEstudio } from './segredos.js';
import * as P from './pecas.js';

const LARGURA = 512;
const ALTURA = 320;

/**
 * Gera fotos 512x320 do caderno sob demanda e guarda só em memória.
 * Dragões/plantas/bichos vão para um pequeno estúdio creme; lugares/céu/segredos
 * são fotografados do mundo real com uma câmera fixa.
 */
export function criarRetratos({
  renderer, cena, obterDragaoJogador = () => null, ceu, obterRelogio = () => null,
}) {
  const cache = new Map();
  let alvo = null;
  let cenaEstudio = null;
  let camEstudio = null;
  let camMundo = null;
  let canvasTemp = null;
  let ctxTemp = null;
  let bufferPixels = null;

  function garantirRecursos() {
    if (alvo) return;
    alvo = new THREE.WebGLRenderTarget(LARGURA, ALTURA, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      samples: 4,
      // Sem isto a foto sai em cor linear: bem mais escura do que o jogo mostra
      colorSpace: THREE.SRGBColorSpace,
    });

    cenaEstudio = new THREE.Scene();
    cenaEstudio.background = new THREE.Color(0xfdf4de);
    cenaEstudio.add(new THREE.HemisphereLight(0xfff8eb, 0xd8c6a8, 1.55));
    const dir = new THREE.DirectionalLight(0xfff1dc, 1.85);
    dir.position.set(4, 7, 5);
    cenaEstudio.add(dir);

    camEstudio = new THREE.PerspectiveCamera(36, LARGURA / ALTURA, 0.2, 80);
    camMundo = new THREE.PerspectiveCamera(50, LARGURA / ALTURA, 0.5, 4000);

    canvasTemp = document.createElement('canvas');
    canvasTemp.width = LARGURA;
    canvasTemp.height = ALTURA;
    ctxTemp = canvasTemp.getContext('2d');
    bufferPixels = new Uint8Array(LARGURA * ALTURA * 4);
  }

  function exportarAlvoParaDataUrl() {
    renderer.readRenderTargetPixels(alvo, 0, 0, LARGURA, ALTURA, bufferPixels);
    const imgData = ctxTemp.createImageData(LARGURA, ALTURA);
    const dest = imgData.data;
    const linhaBytes = LARGURA * 4;
    for (let y = 0; y < ALTURA; y += 1) {
      const origemY = (ALTURA - 1 - y) * linhaBytes;
      const destY = y * linhaBytes;
      dest.set(bufferPixels.subarray(origemY, origemY + linhaBytes), destY);
    }
    ctxTemp.putImageData(imgData, 0, 0);
    return canvasTemp.toDataURL('image/png');
  }

  function chaveDaEntrada(entrada, estado) {
    if (entrada.id === 'faisca') {
      const c = estado?.dragao?.cores ?? {};
      const id = estado?.dragao?.idade ?? 'filhote';
      return `${entrada.id}:${id}:${c.corpo}:${c.barriga}:${c.asa}`;
    }
    return entrada.id;
  }

  function montarModeloEstudio(entrada, estado) {
    const f = entrada.foto;
    if (!f) return null;
    if (f.tipo === 'dragao') {
      const ehElis = f.especie === 'elis';
      const idadeNum = ehElis
        ? (estado?.dragao?.idade === 'adulto' ? 1 : (estado?.dragao?.idade === 'jovem' ? 0.5 : 0))
        : (f.idade ?? 0.8);
      const d = montarDragao({
        especie: f.especie || 'elis',
        idade: idadeNum,
        cores: ehElis ? estado?.dragao?.cores : undefined,
      });
      aplicarPose(d, 'parado', 0.97);
      d.raiz.rotation.y = 0.32;
      d.raiz.userData.dragao = d;
      return d.raiz;
    }
    if (f.tipo === 'bicho') {
      const b = criarBicho(f.id);
      if (!b) return null;
      b.raiz.rotation.y = 0.38;
      return b.raiz;
    }
    if (f.tipo === 'segredo') {
      const m = criarModeloSegredoEstudio(f.id);
      if (!m) return null;
      m.rotation.y = 0.32;
      // O que é baixinho (trevo, ninho, laje) é fotografado um pouco de cima
      const t = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      const g = new THREE.Group().add(m);
      if (t.y < t.x * 0.5) g.rotation.x = 0.75;
      return g;
    }
    if (f.tipo === 'planta') {
      if (f.peca === 'arvoreRedonda') return P.juntar(P.arvoreRedonda(f.cor ?? 0xf2c12e));
      if (f.peca === 'arbustoComFlores') return P.juntar(P.arbustoComFlores(f.cor ?? P.COR.flor1));
      if (f.peca === 'palmeira') return P.juntar(P.palmeira());
      if (f.peca === 'cogumeloGigante') return P.juntar(P.cogumeloGigante(f.cor ?? P.COR.cogumeloChapeu1, 5));
      if (typeof P[f.peca] === 'function') return P.juntar(P[f.peca]());
    }
    return null;
  }

  function enquadrarNoEstudio(objeto, { ehDragao = false } = {}) {
    objeto.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(objeto);
    const centro = caixa.getCenter(new THREE.Vector3());
    const tamanho = caixa.getSize(new THREE.Vector3());
    const tanHalf = Math.tan((camEstudio.fov * Math.PI) / 360);
    const alturaAlvo = Math.max(tamanho.y, 0.8);
    const larguraAlvo = Math.max(tamanho.x / (LARGURA / ALTURA), 0.8);
    const span = ehDragao ? alturaAlvo : Math.max(alturaAlvo, larguraAlvo);
    // Dragão: a distância conta a partir da frente da caixa, não do centro: ele tem a cauda longa
    // para trás (caixa de 4,8 m de fundo no jovem), e medindo do centro a cabeça ficava perto
    // demais da câmera. Por isso o fator é menor (0,56): o corpo enche ~2/3 da altura da foto.
    const dist = (span * (ehDragao ? 0.56 : 0.88)) / tanHalf;
    const focoY = ehDragao ? centro.y + tamanho.y * 0.04 : centro.y;
    const frenteZ = ehDragao ? caixa.max.z - centro.z : 0;
    camEstudio.position.set(centro.x + dist * 0.16, focoY + tamanho.y * 0.08, centro.z + frenteZ + dist);
    camEstudio.lookAt(centro.x, focoY, centro.z);
    camEstudio.updateProjectionMatrix();
  }

  function gerar(entrada, estado) {
    if (!renderer || !entrada) return null;
    const chave = chaveDaEntrada(entrada, estado);
    if (cache.has(chave)) return cache.get(chave);

    const f = entrada.foto;
    if (!f || f.tipo === 'figura') return null;

    garantirRecursos();
    const alvoAnterior = renderer.getRenderTarget();
    let url = null;
    let desfazer = null;
    // As fotos ficam guardadas: o dragão sai com a luz da hora da foto (estúdio = dia), não com a do jogo.
    const diaAntes = definirLuzDoDia(1);

    try {
      if (f.tipo === 'dragao' || f.tipo === 'planta' || f.tipo === 'bicho' || f.tipo === 'segredo') {
        const modelo = montarModeloEstudio(entrada, estado);
        if (!modelo) return null;
        cenaEstudio.add(modelo);
        enquadrarNoEstudio(modelo, { ehDragao: f.tipo === 'dragao' });
        renderer.setRenderTarget(alvo);
        renderer.clear();
        renderer.render(cenaEstudio, camEstudio);
        url = exportarAlvoParaDataUrl();
        cenaEstudio.remove(modelo);
        if (modelo.userData?.dragao) descartarDragao(modelo.userData.dragao);
      } else if (f.tipo === 'cena' && cena) {
        // O dragão dela é refeito ao crescer e ao carregar o jogo: pega sempre o atual.
        const dragaoJogador = obterDragaoJogador();
        const visJogador = dragaoJogador?.raiz?.visible;
        const estavaSubmerso = Boolean(ceu?.submerso);
        const relogioAgora = obterRelogio();
        // Tudo o que a foto muda no mundo volta no fim, mesmo se o desenho falhar.
        desfazer = () => {
          if (relogioAgora) ceu?.atualizarTempo?.(relogioAgora.hora, relogioAgora.dia);
          ceu?.definirSubmerso?.(estavaSubmerso);
          if (dragaoJogador?.raiz) dragaoJogador.raiz.visible = visJogador;
        };
        if (dragaoJogador?.raiz) dragaoJogador.raiz.visible = false;
        // Com ela mergulhando, a névoa de debaixo d’água deixava a foto toda azul (e ela fica no cache).
        ceu?.definirSubmerso?.(false);
        const pos = f.pos ?? [34, 24, 270];
        const mirar = f.alvo ?? [0, 8, 250];
        camMundo.position.set(...pos);
        camMundo.lookAt(...mirar);
        camMundo.fov = f.fov ?? 50; // `foto.fov` aproxima o que é pequeno no céu
        camMundo.updateProjectionMatrix();
        // A foto do lugar sai na hora dela (`foto.hora`, padrão meio-dia), não na hora do jogo:
        // senão, quem abre o caderno à noite guarda fotos escuras até recarregar a página.
        if (ceu?.atualizarTempo) {
          const fatorNoite = ceu.atualizarTempo(f.hora ?? 12, 1);
          definirLuzDoDia(1 - (fatorNoite ?? 0));
        }
        // Só depois da hora: a sombra usa a direção do Sol da foto. O Sol, a Lua e as estrelas
        // acompanham a câmera da foto, e no quadro seguinte o jogo os leva de volta.
        if (ceu?.focarSombra) ceu.focarSombra(...mirar);
        if (ceu?.seguirCamera) ceu.seguirCamera(camMundo.position);
        renderer.setRenderTarget(alvo);
        renderer.clear();
        renderer.render(cena, camMundo);
        url = exportarAlvoParaDataUrl();
      }
    } catch {
      url = null;
    } finally {
      desfazer?.();
      definirLuzDoDia(diaAntes);
      renderer.setRenderTarget(alvoAnterior);
    }

    if (url) cache.set(chave, url);
    return url;
  }

  function obter(entrada, estado) {
    if (!entrada) return null;
    return cache.get(chaveDaEntrada(entrada, estado)) ?? null;
  }

  return {
    gerar,
    obter,
  };
}

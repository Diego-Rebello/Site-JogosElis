import * as THREE from 'three';
import { AMIGOS_IDS, POLEIROS_SANTUARIO } from '../amigos.js';
import { expansao } from '../expansao-ponte.js';
import { DURACAO_FESTIVAL, momentoDoFestival } from '../jogo.js';
import { alturaDoTerreno, ilhasExtras } from '../mundo.js';
import { DADOS_IDADE, alturaDoSuporte } from '../voo.js';

const GRAUS_PARA_RAD = Math.PI / 180;
const MAX_ORBITA = (120 * Math.PI) / 180;
const ANGULO_CEU = (35 * Math.PI) / 180;

const PASSO_DO_DESVIO = (4 * Math.PI) / 180;

/** O segmento (ax, az)–(bx, bz) passa dentro do círculo? */
function cruzaCirculo(ax, az, bx, bz, { x, z }, raio) {
  const dx = bx - ax;
  const dz = bz - az;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * u - x, az + dz * u - z) < raio;
}

/**
 * O menor giro (radianos) da câmera em volta do dragão que tira a coluna do meio dos dois; 0 se já está livre.
 * `ladoAntes` (1 ou -1) segura o lado escolhido, para a câmera não ficar pulando de um para o outro.
 */
export function giroParaLivrar(dragao, cam, coluna, ladoAntes = 0) {
  if (Math.min(dragao.y, cam.y) > coluna.topo) return 0;
  // encostada na torre, ela mesma está dentro do círculo de folga: vale o que cabe
  const raio = Math.min(coluna.raio, Math.hypot(dragao.x - coluna.x, dragao.z - coluna.z) - 0.2);
  if (raio <= 0) return 0;
  const dx = cam.x - dragao.x;
  const dz = cam.z - dragao.z;
  const livre = (giro) => {
    const c = Math.cos(giro);
    const s = Math.sin(giro);
    return !cruzaCirculo(dragao.x, dragao.z, dragao.x + dx * c - dz * s, dragao.z + dx * s + dz * c, coluna, raio);
  };
  if (livre(0)) return 0;
  const lados = ladoAntes ? [ladoAntes, -ladoAntes] : [1, -1];
  const folga = ladoAntes ? 40 * GRAUS_PARA_RAD : 0; // só troca de lado se o outro for bem mais curto
  const achar = (lado) => {
    for (let g = PASSO_DO_DESVIO; g <= Math.PI; g += PASSO_DO_DESVIO) if (livre(g * lado)) return g;
    return Infinity;
  };
  const [a, b] = lados.map(achar);
  if (!Number.isFinite(a) && !Number.isFinite(b)) return 0;
  return a <= b + folga ? a * lados[0] : b * lados[1];
}

/**
 * Prende a câmera dentro do Buraco Azul (seção 3.7): ela fica a 1,5 m da parede e chega mais perto, em vez de subir.
 * Com a Elis na caverna ou na frente da boca, a câmera também pode estar no corredor da caverna. Sem isso, na saída
 * ela era puxada para o poço e parava dentro do dragão.
 */
export function prenderCameraNoBuraco(camPos, dragaoPos, buraco) {
  if (!buraco || !camPos || !dragaoPos) return camPos;
  const { poco, caverna } = buraco;
  if (!poco || Math.hypot(dragaoPos.x - poco.x, dragaoPos.z - poco.z) > poco.raio + (caverna ? 16 : 4)) return camPos;
  camPos.y = Math.max((poco.fundoY ?? -60) + 1.2, camPos.y);
  const r = Math.hypot(camPos.x - poco.x, camPos.z - poco.z);
  const rMax = Math.max(4, poco.raioLivre(camPos.y));
  if (r <= rMax) return camPos;
  const noCorredor = Boolean(caverna) && dragaoPos.x >= caverna.x - 14
    && Math.abs(dragaoPos.z - caverna.z) <= caverna.meiaLargura
    && dragaoPos.y >= caverna.yMin && dragaoPos.y <= caverna.yMax
    && camPos.x > poco.x;
  if (noCorredor) {
    const prender = (v, min, max) => Math.max(min, Math.min(max, v));
    camPos.x = Math.min(caverna.fundoX - 1.2, camPos.x);
    camPos.z = prender(camPos.z, caverna.z - caverna.meiaLargura + 1.2, caverna.z + caverna.meiaLargura - 1.2);
    camPos.y = prender(porCimaDela(camPos, dragaoPos), caverna.yMin + 1.2, caverna.yMax - 1.2);
    return camPos;
  }
  camPos.x = poco.x + ((camPos.x - poco.x) / r) * rMax;
  camPos.z = poco.z + ((camPos.z - poco.z) / r) * rMax;
  camPos.y = porCimaDela(camPos, dragaoPos);
  return camPos;
}

/** De costas para a rocha não sobra água atrás dela: a câmera passa por cima, e não por dentro do dragão. */
function porCimaDela(camPos, dragaoPos) {
  const perto = Math.hypot(camPos.x - dragaoPos.x, camPos.z - dragaoPos.z);
  const altura = perto < 6.5 ? Math.sqrt(6.5 ** 2 - perto ** 2) * 0.75 : 0;
  return Math.max(camPos.y, Math.min(-0.6, dragaoPos.y + altura));
}

/** Só vale dentro do poço ou da caverna: no resto do mar fundo da folha 2, a câmera é a de sempre. */
function estaNoBuraco(p, buraco) {
  if (!buraco?.poco) return false;
  return Math.hypot(p.x - buraco.poco.x, p.z - buraco.poco.z) <= buraco.poco.raio + 4
    || Boolean(buraco.caverna && p.x >= buraco.caverna.x - 1 && p.x <= buraco.caverna.fundoX
      && Math.abs(p.z - buraco.caverna.z) <= buraco.caverna.meiaLargura);
}

/**
 * Câmera que segue o dragão no voo e no chão (seção 1.4), com arraste do mouse e tecla V.
 */
export function criarCamera(camera, canvas) {
  const posAtual = new THREE.Vector3();
  const alvoAtual = new THREE.Vector3();
  const posDesejada = new THREE.Vector3();
  const alvoDesejado = new THREE.Vector3();

  let anguloOrbita = 0;
  let arrastando = false;
  let ultimoX = 0;
  let olhandoCeu = 0;
  let panorama = null;
  let colunas = [];
  let ladoDoDesvio = 0;
  let buracoAzulCam = null;

  /** Torres por onde a câmera não pode passar: `[{ x, z, raio, topo }]`. */
  function definirColunas(lista = []) {
    colunas = lista;
  }

  /** Configura o poço/caverna do Buraco Azul para prender a câmera sem subir na parede. */
  function definirBuracoAzul(info = null) {
    buracoAzulCam = info;
  }

  /** Gira a câmera e a mira em volta do dragão (como o arraste do mouse) até a torre sair da frente. */
  function desviarDasColunas({ x, y, z }) {
    let desviou = false;
    for (const coluna of colunas) {
      const giro = giroParaLivrar({ x, y, z }, posDesejada, coluna, ladoDoDesvio);
      if (giro === 0) continue;
      desviou = true;
      ladoDoDesvio = Math.sign(giro);
      const c = Math.cos(giro);
      const s = Math.sin(giro);
      for (const v of [posDesejada, alvoDesejado]) {
        const dx = v.x - x;
        const dz = v.z - z;
        v.x = x + dx * c - dz * s;
        v.z = z + dx * s + dz * c;
      }
    }
    if (!desviou) ladoDoDesvio = 0;
  }

  /** No caminho suave até o lugar novo, a câmera escorrega por fora da torre em vez de cortar por dentro. */
  function sairDasColunas(pos) {
    for (const { x, z, raio, topo } of colunas) {
      const d = Math.hypot(pos.x - x, pos.z - z);
      if (pos.y > topo || d >= raio || d < 1e-3) continue;
      pos.x = x + ((pos.x - x) / d) * raio;
      pos.z = z + ((pos.z - z) / d) * raio;
    }
  }

  function iniciarPanorama(centro, { duracao = 6, movimentoReduzido = false, direcao = 0 } = {}) {
    if (movimentoReduzido || !centro) {
      panorama = null;
      return false;
    }
    panorama = {
      x: centro.x,
      y: centro.y,
      z: centro.z,
      // começa 90° à esquerda de para onde o dragão olhava e gira 180° no sentido horário
      angulo0: (direcao - 90) * GRAUS_PARA_RAD,
      tempo: 0,
      duracao,
    };
    return true;
  }

  function pularPanorama() {
    if (!panorama) return false;
    panorama = null;
    return true;
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      arrastando = true;
      ultimoX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!arrastando) return;
      const dx = e.clientX - ultimoX;
      ultimoX = e.clientX;
      anguloOrbita = Math.max(-MAX_ORBITA, Math.min(MAX_ORBITA, anguloOrbita - dx * 0.006));
    });
    window.addEventListener('pointerup', () => {
      arrastando = false;
    });
    window.addEventListener('pointercancel', () => {
      arrastando = false;
    });
  }

  /**
   * Tecla V (1.4): gira a mira para cima, em volta da própria câmera, até o centro da tela ficar
   * 35° acima do horizonte. Assim a Lua (até 62° de altura) e o Cruzeiro do Sul cabem na mira de
   * 25° do caderno (1.6). Antes, a mira só subia uns 15°.
   */
  function inclinarParaCeu() {
    if (olhandoCeu <= 0.001) return;
    const dx = alvoDesejado.x - posDesejada.x;
    const dy = alvoDesejado.y - posDesejada.y;
    const dz = alvoDesejado.z - posDesejada.z;
    const horiz = Math.hypot(dx, dz) || 1;
    const dist = Math.hypot(horiz, dy);
    const anguloAtual = Math.atan2(dy, horiz);
    const angulo = anguloAtual + (ANGULO_CEU - anguloAtual) * olhandoCeu;
    alvoDesejado.set(
      posDesejada.x + (dx / horiz) * Math.cos(angulo) * dist,
      posDesejada.y + Math.sin(angulo) * dist,
      posDesejada.z + (dz / horiz) * Math.cos(angulo) * dist,
    );
  }

  function calcularAlvos(estado, { olhandoParaCeu = false } = {}) {
    const { x, y, z, direcao, modo, velocidade } = estado.posicao;
    const idade = estado.dragao.idade;
    const dados = DADOS_IDADE[idade] ?? DADOS_IDADE.filhote;
    const k = dados.escala / 1.065;
    const noChao = modo === 'chao';

    const rad = direcao * GRAUS_PARA_RAD + anguloOrbita;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    const rx = Math.cos(rad);
    const rz = Math.sin(rad);

    if (noChao) {
      const distAtras = 7.5 * k;
      const altCam = 3.2 * k;
      const distFrente = 6 * k;
      const altAlvo = 1.4 * k;
      posDesejada.set(x - fx * distAtras, y + altCam, z - fz * distAtras);
      alvoDesejado.set(x + fx * distFrente, y + altAlvo, z + fz * distFrente);
      inclinarParaCeu();
      return 50;
    }

    const dir = direcao * GRAUS_PARA_RAD;
    const fBaseX = Math.sin(dir);
    const fBaseZ = -Math.cos(dir);
    const rBaseX = Math.cos(dir);
    const rBaseZ = Math.sin(dir);

    if (modo === 'mergulho') {
      const offsetSub = new THREE.Vector3(rBaseX * 1.4 * k - fBaseX * 9.5 * k, 1.8 * k, rBaseZ * 1.4 * k - fBaseZ * 9.5 * k);
      if (anguloOrbita !== 0) {
        offsetSub.applyAxisAngle(new THREE.Vector3(0, 1, 0), anguloOrbita);
      }
      posDesejada.set(x + offsetSub.x, Math.min(-0.6, y + offsetSub.y), z + offsetSub.z);
      alvoDesejado.set(x + fx * 10 * k, Math.min(-0.4, y + 1.2 * k), z + fz * 10 * k);
      return 55;
    }

    // Base da referência (1.8 para a direita, 4.4 acima, 11 atrás; mira 12 à frente e 2.2 acima)
    const offsetBase = new THREE.Vector3(rBaseX * 1.8 * k - fBaseX * 11 * k, 4.4 * k, rBaseZ * 1.8 * k - fBaseZ * 11 * k);
    if (anguloOrbita !== 0) {
      offsetBase.applyAxisAngle(new THREE.Vector3(0, 1, 0), anguloOrbita);
    }
    posDesejada.set(x + offsetBase.x, y + offsetBase.y, z + offsetBase.z);

    const miraX = x + fx * 12 * k;
    const miraZ = z + fz * 12 * k;
    alvoDesejado.set(miraX, y + 2.2 * k, miraZ);
    inclinarParaCeu();

    const rapido = velocidade >= dados.rapida * 0.9;
    return rapido ? 62 : 55;
  }

  /** A câmera nunca entra no morro nem na grama de uma Ilha do Céu (ou no fundo submerso). */
  function chaoDaCamera(yDragao, modo) {
    if (modo === 'mergulho') {
      return alturaDoTerreno(posDesejada.x, posDesejada.z) + 0.8;
    }
    return Math.max(0, alturaDoSuporte(alturaDoTerreno, posDesejada.x, posDesejada.z, yDragao)) + 2;
  }

  function posicionarImediato(estado) {
    const fov = calcularAlvos(estado);
    desviarDasColunas(estado.posicao);
    if (estado.posicao.modo === 'mergulho' && estado.posicao.y < -5 && estaNoBuraco(estado.posicao, buracoAzulCam)) {
      prenderCameraNoBuraco(posDesejada, estado.posicao, buracoAzulCam);
    } else {
      posDesejada.y = Math.max(posDesejada.y, chaoDaCamera(estado.posicao.y, estado.posicao.modo));
    }
    posAtual.copy(posDesejada);
    alvoAtual.copy(alvoDesejado);
    camera.position.copy(posAtual);
    camera.fov = fov;
    camera.lookAt(alvoAtual);
    camera.updateProjectionMatrix();
  }

  function atualizar(estado, dt, { olharCeu = false, movimentoReduzido = false, dirAlvoCeu = null } = {}) {
    if (panorama) {
      panorama.tempo += Math.max(0, dt);
      const prog = Math.min(1, panorama.tempo / panorama.duracao);
      // Meia volta em torno da torre (1.7), olhando PARA FORA: a câmera fica um pouco atrás e
      // acima do topo, e o topo da torre aparece embaixo da tela. Antes ela olhava através da
      // torre, que tampava o meio da tela o tempo todo.
      const ang = panorama.angulo0 + prog * Math.PI;
      const fx = Math.sin(ang);
      const fz = -Math.cos(ang);
      camera.position.set(panorama.x - fx * 9, panorama.y + 9, panorama.z - fz * 9);
      camera.lookAt(panorama.x + fx * 120, panorama.y - 14, panorama.z + fz * 120);
      if (Math.abs(camera.fov - 58) > 0.1) {
        camera.fov = 58;
        camera.updateProjectionMatrix();
      }
      if (prog >= 1) {
        panorama = null;
        posicionarImediato(estado);
      }
      return;
    }

    if (!arrastando && Math.abs(anguloOrbita) > 0.001) {
      // Volta para trás do dragão em ~1,5 s ao soltar o mouse (1.4): e^(−3·1,5) ≈ 1 %.
      anguloOrbita *= Math.exp(-3 * dt);
      if (Math.abs(anguloOrbita) < 0.002) anguloOrbita = 0;
    }
    const alvoCeu = olharCeu ? 1 : 0;
    olhandoCeu += (alvoCeu - olhandoCeu) * (1 - Math.exp(-8 * dt));

    const fovAlvo = calcularAlvos(estado, { olhandoParaCeu: olharCeu });
    if (olhandoCeu > 0.01 && dirAlvoCeu) {
      const dist = posDesejada.distanceTo(alvoDesejado) || 12;
      const mx = posDesejada.x + dirAlvoCeu.x * dist;
      const my = posDesejada.y + dirAlvoCeu.y * dist;
      const mz = posDesejada.z + dirAlvoCeu.z * dist;
      alvoDesejado.set(
        alvoDesejado.x + (mx - alvoDesejado.x) * olhandoCeu,
        alvoDesejado.y + (my - alvoDesejado.y) * olhandoCeu,
        alvoDesejado.z + (mz - alvoDesejado.z) * olhandoCeu,
      );
    }
    desviarDasColunas(estado.posicao);
    const noBuraco = estado.posicao.modo === 'mergulho' && estado.posicao.y < -5 && estaNoBuraco(estado.posicao, buracoAzulCam);
    if (noBuraco) {
      prenderCameraNoBuraco(posDesejada, estado.posicao, buracoAzulCam);
    } else {
      posDesejada.y = Math.max(posDesejada.y, chaoDaCamera(estado.posicao.y, estado.posicao.modo));
    }

    const kPos = 1 - Math.exp(-(movimentoReduzido ? 10 : 5) * dt);
    const kAlvo = 1 - Math.exp(-(movimentoReduzido ? 12 : 8) * dt);
    posAtual.lerp(posDesejada, kPos);
    alvoAtual.lerp(alvoDesejado, kAlvo);
    sairDasColunas(posAtual);
    if (noBuraco) prenderCameraNoBuraco(posAtual, estado.posicao, buracoAzulCam);

    const fovFinal = movimentoReduzido ? (estado.posicao.modo === 'chao' ? 50 : 55) : fovAlvo;
    if (Math.abs(camera.fov - fovFinal) > 0.05) {
      camera.fov += (fovFinal - camera.fov) * (1 - Math.exp(-4 * dt));
      camera.updateProjectionMatrix();
    }

    camera.position.copy(posAtual);
    camera.lookAt(alvoAtual);
  }

  // Câmera do Festival (1.14): abre de longe e entra na roda. De perto do Ninho ela olha de frente para
  // cada amigo, na vez dele, com os fogos por trás; vira para o dragão que cresce e se afasta no final.
  // `[tempo, ângulo, raio, altura, raio da mira, ângulo da mira, altura da mira]`, em volta do Ninho.
  // O desvio de cada amigo passa a câmera ao lado das árvores da roda.
  const DESVIO_FESTIVAL = { folha: -20, brasa: 20, gelo: -16, agua: -16, cristal: 8, nuvem: 0, lua: 15 };
  const PASSEIO_FESTIVAL = [
    [0, -75, 46, 22, 0, 0, 7],
    [3, -55, 38, 16, 0, 0, 7],
    ...AMIGOS_IDS.flatMap((id, i) => {
      const angulo = POLEIROS_SANTUARIO[id].angulo - (id === 'folha' ? 360 : 0);
      const a = angulo + DESVIO_FESTIVAL[id];
      const y = alturaDoTerreno(POLEIROS_SANTUARIO[id].x, POLEIROS_SANTUARIO[id].z) - alturaDoTerreno(-18, 262);
      // a câmera para um pouco na frente de cada um antes de ir para o próximo
      return [[7.2 + i * 4, a, 13, y + 3.5, 25, angulo, y + 4.4], [9.4 + i * 4, a, 13.6, y + 3.5, 25, angulo, y + 4.4]];
    }),
    [36.2, 385, 12, 5, 0, 310, 2.4],
    [41.5, 400, 11, 4.5, 0, 310, 2.8],
    [46, 440, 42, 15, 0, 310, 15],
    [DURACAO_FESTIVAL, 455, 45, 17, 0, 310, 15],
  ];

  /** `roteiro` (a Festa dos Filhotes): `{ quadros, parado(tempo), fov }` no lugar do passeio do Festival. */
  function atualizarFestival(tempo, ninho, { movimentoReduzido = false, roteiro = null } = {}) {
    const quadros = roteiro?.quadros ?? PASSEIO_FESTIVAL;
    let i = quadros.findIndex(q => q[0] > tempo) - 1;
    if (i < 0) i = quadros.length - 2;
    const [de, ate] = [quadros[i], quadros[i + 1]];
    const u = Math.min(1, Math.max(0, (tempo - de[0]) / (ate[0] - de[0])));
    // Com movimento reduzido não há passeio: um quadro parado para cada ato
    const { ato, amigo } = momentoDoFestival(tempo);
    const parado = roteiro
      ? roteiro.parado(tempo)
      : { abertura: 0, crescer: 16, final: 18 }[ato] ?? 2 + AMIGOS_IDS.indexOf(amigo) * 2;
    const s = u * u * (3 - 2 * u);
    const [, ang, raio, alto, miraR, miraA, miraY] = movimentoReduzido
      ? quadros[parado]
      : de.map((v, k) => v + (ate[k] - v) * s);
    const em = (graus, r) => [ninho.x + Math.cos(graus * GRAUS_PARA_RAD) * r, ninho.z + Math.sin(graus * GRAUS_PARA_RAD) * r];
    const [x, z] = em(ang, raio);
    camera.position.set(x, Math.max(ninho.y + alto, alturaDoTerreno(x, z) + 3), z);
    const [mx, mz] = em(miraA, miraR);
    camera.lookAt(mx, ninho.y + miraY, mz);
    const fov = roteiro?.fov ?? 56;
    if (Math.abs(camera.fov - fov) > 0.1) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  function dadosIlhaExtra() {
    const extra = ilhasExtras().find(i => i.id === 'misteriosa');
    const exp = expansao();
    const ilha = extra ?? exp?.ILHA_MISTERIOSA ?? null;
    const chegada = extra?.chegada ?? exp?.CHEGADA ?? ilha;
    const praia = extra?.praia ?? exp?.PRAIA_DO_BERCARIO ?? chegada;
    return { ilha, chegada, praia };
  }

  /** Câmera de 8 s da chegada na Ilha Misteriosa: dá meia volta a 60 m de altura e termina atrás dela. */
  function atualizarChegadaIlha(tempo, duracao = 8, { posDragao, movimentoReduzido = false } = {}) {
    const { ilha: C, chegada: ch } = dadosIlhaExtra();
    if (!C || !ch) return;
    const p = posDragao ?? { x: ch.x, y: 30, z: ch.z, direcao: 225, modo: 'voo' };
    const u = Math.min(1, Math.max(0, tempo / Math.max(0.1, duracao)));
    if (movimentoReduzido) {
      camera.position.set(C.x + 150, 60, C.z - 110);
      camera.fov = 55;
      camera.updateProjectionMatrix();
      camera.lookAt(C.x, 22, C.z);
      return;
    }
    const rad = (p.direcao ?? 0) * GRAUS_PARA_RAD;
    const fx = Math.sin(rad);
    const fz = -Math.cos(rad);
    const angBase = Math.atan2(p.z - C.z, p.x - C.x);
    if (u <= 0.78) {
      const k = u / 0.78;
      const s = k * k * (3 - 2 * k);
      const ang = angBase + Math.PI * s;
      const r = 185 - 20 * s;
      const alt = 60 - 10 * s;
      camera.position.set(C.x + Math.cos(ang) * r, alt, C.z + Math.sin(ang) * r);
      camera.lookAt(C.x, 22, C.z);
    } else {
      const k = (u - 0.78) / 0.22;
      const s = k * k * (3 - 2 * k);
      const xStart = C.x + Math.cos(angBase + Math.PI) * 165;
      const zStart = C.z + Math.sin(angBase + Math.PI) * 165;
      const xEnd = p.x - fx * 14;
      const yEnd = Math.max(p.y + 6, alturaDoTerreno(xEnd, p.z - fz * 14) + 3);
      const zEnd = p.z - fz * 14;
      camera.position.set(
        xStart + (xEnd - xStart) * s,
        50 + (yEnd - 50) * s,
        zStart + (zEnd - zStart) * s,
      );
      camera.lookAt(
        C.x + (p.x + fx * 18 - C.x) * s,
        22 + (p.y + 1.8 - 22) * s,
        C.z + (p.z + fz * 18 - C.z) * s,
      );
    }
    if (Math.abs(camera.fov - 55) > 0.1) {
      camera.fov = 55;
      camera.updateProjectionMatrix();
    }
  }

  /** Câmera da cena dos 7 amigos na praia do berçário (meia-lua). */
  function atualizarCenaAmigos(tempo, duracao = 24, { movimentoReduzido = false } = {}) {
    const { praia: pr } = dadosIlhaExtra();
    if (!pr) return;
    const u = Math.min(1, Math.max(0, tempo / Math.max(0.1, duracao)));
    if (movimentoReduzido) {
      camera.position.set(pr.x + 19, 10, pr.z - 16);
      camera.fov = 54;
      camera.updateProjectionMatrix();
      camera.lookAt(pr.x - 1, 3.2, pr.z + 1);
      return;
    }
    const ang = -0.75 + Math.sin(u * Math.PI) * 0.28;
    const dist = 24 - Math.sin(u * Math.PI) * 3;
    const cx = pr.x + Math.cos(ang) * dist;
    const cz = pr.z + Math.sin(ang) * dist;
    const cy = Math.max(8.5, alturaDoTerreno(cx, cz) + 6);
    camera.position.set(cx, cy, cz);
    camera.lookAt(pr.x - 1.5, 3.2, pr.z + 1.2);
    if (Math.abs(camera.fov - 54) > 0.1) {
      camera.fov = 54;
      camera.updateProjectionMatrix();
    }
  }

  /** Câmera da cena dos ovos no berçário (vistas bercario / ovos). */
  function atualizarCenaOvos(tempo, duracao = 24, bercario, { movimentoReduzido = false } = {}) {
    const { chegada: ch, praia: pr } = dadosIlhaExtra();
    const b = bercario ?? pr;
    if (!b || !ch) return;
    const dx = ch.x - b.x;
    const dz = ch.z - b.z;
    const dirMar = Math.atan2(dx, dz);
    const y0 = Math.max(0, alturaDoTerreno(b.x, b.z));
    if (movimentoReduzido) {
      camera.position.set(b.x + Math.sin(dirMar) * 11.5, y0 + 6.5, b.z + Math.cos(dirMar) * 11.5);
      camera.fov = 50;
      camera.updateProjectionMatrix();
      camera.lookAt(b.x, y0 + 2.0, b.z);
      return;
    }
    const u = Math.min(1, Math.max(0, tempo / Math.max(0.1, duracao)));
    const ang = dirMar + (u - 0.5) * 0.55;
    const dist = 12.2 - Math.sin(u * Math.PI) * 1.8;
    const cx = b.x + Math.sin(ang) * dist;
    const cz = b.z + Math.cos(ang) * dist;
    const cy = Math.max(y0 + 5.8, alturaDoTerreno(cx, cz) + 4.5);
    camera.position.set(cx, cy, cz);
    camera.lookAt(b.x, y0 + 1.8, b.z);
    if (Math.abs(camera.fov - 50) > 0.1) {
      camera.fov = 50;
      camera.updateProjectionMatrix();
    }
  }

  /** Câmera baixa do filhote saindo do ovo (vista choca: filhote no terço direito, painel à esquerda). */
  function atualizarCenaChoca(bercario) {
    const { chegada: ch, praia: pr } = dadosIlhaExtra();
    const b = bercario ?? pr;
    if (!b || !ch) return;
    const dirMar = Math.atan2(ch.x - b.x, ch.z - b.z);
    const ux = Math.sin(dirMar);
    const uz = Math.cos(dirMar);
    const px = Math.cos(dirMar);
    const pz = -Math.sin(dirMar);
    const fx = b.x + ux * 3.35;
    const fz = b.z + uz * 3.35;
    const camX = b.x + ux * 9.5 + px * 1.2;
    const camZ = b.z + uz * 9.5 + pz * 1.2;
    const y0 = Math.max(0, alturaDoTerreno(b.x, b.z));
    const yf = Math.max(0, alturaDoTerreno(fx, fz));
    camera.position.set(camX, y0 + 2.4, camZ);
    camera.fov = 46;
    camera.updateProjectionMatrix();
    camera.lookAt(fx - px * 2.4, yf + 0.5, fz - pz * 2.4);
  }

  return {
    definirColunas,
    definirBuracoAzul,
    posicionarImediato,
    atualizar,
    atualizarFestival,
    atualizarChegadaIlha,
    atualizarCenaAmigos,
    atualizarCenaOvos,
    atualizarCenaChoca,
    iniciarPanorama,
    pularPanorama,
    emPanorama: () => Boolean(panorama),
  };
}

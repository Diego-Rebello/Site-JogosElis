// fase4-3d.js — desenho do céu: o filhote no poleiro, as argolas (Missão 10), as brasas e a erupção (Missão 11).
import * as THREE from 'three';
import * as P from '../../../Games/ilhas-dos-dragoes/cena/pecas.js';
import { FIGURA_ARGOLA, MISSAO_POR_ID } from '../dados.js';
import { lugarDoItem, rodadaDaMissao } from '../lugares.js';
import { RAIO_ARGOLA, argolaDaVez, missaoAberta, temConvite } from '../missoes.js';
import * as V from '../vale.js';
import { criarDino, posar } from './dinos.js';

const POLEIRO = Object.freeze({ x: V.PONTO_POR_ID['m10-poleiro'].x + 3.6, z: V.PONTO_POR_ID['m10-poleiro'].z - 0.6, raio: 0.95, alto: 1.7 });
/** O poleiro segura quem anda; cabe na área livre do ponto `m10-poleiro`. */
export const OBSTACULOS_FASE4 = Object.freeze([Object.freeze({ x: POLEIRO.x, z: POLEIRO.z, raio: POLEIRO.raio, tipo: 'pedra', alto: POLEIRO.alto })]);

const TUBO = 0.36;
const DURACAO_ESTOURO = 0.55;  // s: a argola cresce e some quando ele passa
const DURACAO_QUEDA = 1.0;     // s: a brasa caindo na lava
const DURACAO_ERUPCAO = 7;     // s
const OURO = new THREE.Color(0xffc21f);
const OURO_CLARO = new THREE.Color(0xffe250);
const CLARINHA = new THREE.Color(0xbfd3e6);
const FESTA = [0xff5d8f, 0xffd23f, 0x3fb7ff, 0x7bd957, 0xb37bff, 0xff8a3c].map(c => new THREE.Color(c));
const FUMACAS = [0xff9ec4, 0xffe27a, 0x9fdcff, 0xc4a6ff, 0xa8ecb0].map(c => new THREE.Color(c));

const suave = u => u * u * (3 - 2 * u);

/** Uma pedra gordinha de facetas alaranjadas, com o miolo claro aparecendo: não parece com nenhuma pedra cinza do vale. */
function geoBrasa() {
  const g = new THREE.DodecahedronGeometry(0.62, 0);
  const pos = g.attributes.position;
  const cores = [];
  const tons = [0xff7a1f, 0xff9a2e, 0xffb93e, 0xffd45a, 0xff8a26].map(c => new THREE.Color(c));
  const face = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 9) { // cada face do dodecaedro são 3 triângulos
    face.set(0, 0, 0);
    for (let k = i; k < i + 9; k += 1) face.add(new THREE.Vector3().fromBufferAttribute(pos, k));
    const tom = tons[(i / 9 * 2) % tons.length];
    for (let k = i; k < i + 9; k += 1) cores.push(tom.r, tom.g, tom.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  g.scale(1.1, 0.92, 1);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function geoEstrelinha() {
  const f = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 ? 0.2 : 0.46;
    const a = (i / 10) * Math.PI * 2;
    f[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  return new THREE.ShapeGeometry(f);
}

export function criarFase4_3d({ pintarFumaca = null } = {}) {
  const grupo = new THREE.Group();
  const matriz = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const esc = new THREE.Vector3();
  const cor = new THREE.Color();

  // ---- Missão 10: o filhote no poleiro. Só aparece depois de o Pteranodonte nascer: antes, estragaria a surpresa do ovo.
  const chaoPoleiro = V.alturaDoChao(POLEIRO.x, POLEIRO.z);
  const poleiro = P.juntar(P.rochaChata(POLEIRO.raio, POLEIRO.alto)).children[0];
  poleiro.position.set(POLEIRO.x, chaoPoleiro, POLEIRO.z);
  poleiro.material = poleiro.material.clone();
  poleiro.material.color.set(0x8d7768); // da cor da terra do vulcão
  poleiro.castShadow = true;
  const amigo = criarDino('ptero', { bebe: true, cor: 0x3fb7a8, escuro: 0x1f7f78 });
  amigo.malha.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.6, 0), 4);
  amigo.malha.frustumCulled = true;
  amigo.raiz.position.set(POLEIRO.x, chaoPoleiro + POLEIRO.alto, POLEIRO.z);
  amigo.raiz.rotation.y = Math.atan2(-POLEIRO.x, 30 - POLEIRO.z); // olha para quem vem pela trilha
  amigo.raiz.visible = false;
  grupo.add(poleiro, amigo.raiz);
  let festaM10 = 0;

  // ---- Missão 10: a argola da vez (dourada), a seguinte (apagada) e a que acabou de estourar, numa chamada
  const argolas = new THREE.InstancedMesh(
    new THREE.TorusGeometry(RAIO_ARGOLA, TUBO, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    3,
  );
  argolas.frustumCulled = false;
  argolas.count = 0;
  argolas.visible = false;
  argolas.setColorAt(0, OURO);
  grupo.add(argolas);
  let estouro = null; // { indice, giro, idade }

  // ---- Missão 11: 3 brasas, e a que está caindo
  const matBrasa = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff6a12, emissiveIntensity: 0.55, roughness: 0.45, flatShading: true });
  const geo = geoBrasa();
  const brasas = MISSAO_POR_ID.m11.itens.map((id, indice) => {
    const p = V.PONTO_POR_ID[id];
    const malha = new THREE.Mesh(geo, matBrasa);
    malha.castShadow = true;
    malha.position.set(p.x, V.alturaDoChao(p.x, p.z) + 0.75, p.z);
    grupo.add(malha);
    return { indice, malha, p, chao: V.alturaDoChao(p.x, p.z), queda: null };
  });

  // ---- a erupção de brincadeira: confete, estrelinhas e bolas de fumaça colorida (3 chamadas, só enquanto dura)
  const peca = (g, m, n) => {
    const malha = new THREE.InstancedMesh(g, m, n);
    malha.frustumCulled = false;
    malha.visible = false;
    malha.count = 0;
    malha.setColorAt(0, OURO);
    grupo.add(malha);
    return malha;
  };
  const chapado = extra => new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, ...extra });
  const confete = peca(new THREE.PlaneGeometry(0.42, 0.62), chapado(), 110);
  const estrelinhas = peca(geoEstrelinha(), chapado(), 36);
  const fumacas = peca(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.12 }), 14);
  let sopros = []; // { tipo, x, y, z, vx, vy, vz, idade, vida, tamanho, cor, giro }
  let fonte = 0;   // s que faltam de erupção

  function soprar(tipo, forca = 1) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 3;
    const lado = tipo === 'fumaca' ? 0.8 + Math.random() * 1.2 : 2 + Math.random() * 5.5;
    sopros.push({
      tipo,
      x: V.CRATERA.x + Math.cos(a) * r,
      y: V.NIVEL_DA_LAVA + 0.5,
      z: V.CRATERA.z + Math.sin(a) * r,
      vx: Math.cos(a) * lado,
      vy: (tipo === 'fumaca' ? 5 + Math.random() * 2 : 15 + Math.random() * 8) * forca,
      vz: Math.sin(a) * lado,
      idade: 0,
      vida: tipo === 'fumaca' ? 3.2 : 4.2 + Math.random(),
      tamanho: tipo === 'fumaca' ? 1.1 + Math.random() * 0.8 : 0.8 + Math.random() * 0.6,
      cor: tipo === 'fumaca' ? FUMACAS[Math.floor(Math.random() * FUMACAS.length)] : (tipo === 'estrela' ? OURO : FESTA[Math.floor(Math.random() * FESTA.length)]),
      giro: Math.random() * 6,
    });
  }

  function atualizarErupcao(dt) {
    if (fonte > 0) {
      const antes = fonte;
      fonte = Math.max(0, fonte - dt);
      const quantos = taxa => Math.floor(antes * taxa) - Math.floor(fonte * taxa);
      for (let i = quantos(26); i > 0 && sopros.length < 150; i -= 1) soprar('confete');
      for (let i = quantos(8); i > 0; i -= 1) soprar('estrela');
      for (let i = quantos(3.2); i > 0; i -= 1) soprar('fumaca');
    }
    if (sopros.length === 0 && !confete.visible && !estrelinhas.visible && !fumacas.visible) return;
    const conta = { confete: 0, estrela: 0, fumaca: 0 };
    const malhas = { confete, estrela: estrelinhas, fumaca: fumacas };
    sopros = sopros.filter((s) => {
      s.idade += dt;
      const leve = s.tipo === 'fumaca';
      s.vy += (leve ? -1.1 : -9) * dt;
      if (!leve) s.vy = Math.max(s.vy, -4.5); // papel picado cai devagar
      const freia = Math.exp(-(leve ? 0.3 : 0.45) * dt);
      s.vx *= freia;
      s.vz *= freia;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      return s.idade < s.vida && s.y > V.alturaDoChao(s.x, s.z) - 0.5;
    });
    for (const s of sopros) {
      const malha = malhas[s.tipo];
      const i = conta[s.tipo];
      if (i >= malha.instanceMatrix.count) continue;
      const u = s.idade / s.vida;
      const some = Math.min(1, (1 - u) * 4);
      pos.set(s.x, s.y, s.z);
      if (s.tipo === 'fumaca') quat.identity();
      else quat.setFromEuler(euler.set(s.tipo === 'estrela' ? 0 : s.giro + s.idade * 5, s.giro + s.idade * 3, s.idade * 2));
      esc.setScalar(s.tamanho * (s.tipo === 'fumaca' ? (0.6 + u * 1.3) * Math.sin(Math.min(1, (1 - u) * 1.6) * Math.PI / 2) : some));
      malha.setMatrixAt(i, matriz.compose(pos, quat, esc));
      malha.setColorAt(i, s.cor);
      conta[s.tipo] = i + 1;
    }
    for (const [tipo, malha] of Object.entries(malhas)) {
      malha.count = conta[tipo];
      malha.visible = conta[tipo] > 0;
      malha.instanceMatrix.needsUpdate = true;
      malha.instanceColor.needsUpdate = true;
    }
  }

  let caminho = 0;    // qual caminho de argolas vale agora
  let rodadaBrasas = 0;
  /** Repetindo (D10): outro caminho de argolas, e as pedras quentes em outros cantos da encosta. */
  function conferirRodadas(estadoMissoes) {
    caminho = rodadaDaMissao(estadoMissoes, 'm10');
    const rodada = rodadaDaMissao(estadoMissoes, 'm11');
    if (rodada === rodadaBrasas) return;
    rodadaBrasas = rodada;
    for (const b of brasas) {
      const p = lugarDoItem('m11', b.indice, rodada);
      Object.assign(b, { p, chao: V.alturaDoChao(p.x, p.z), queda: null });
    }
  }
  const argola = indice => lugarDoItem('m10', indice, caminho);

  const itensDe = (estado, id) => (estado?.atual?.id === id ? estado.atual.itens : estado?.parciais?.[id]);
  const vCorpo = new THREE.Vector3();

  /** A brasa vai nas garras no ar e na cabeça no chão, como o ovo e o osso. */
  function ondeCarrega(dino, voando) {
    dino.raiz.updateMatrixWorld(true);
    if (!voando) {
      dino.ossos.cabeca.getWorldPosition(vCorpo);
      vCorpo.y += 0.95;
      return vCorpo;
    }
    return dino.raiz.localToWorld(vCorpo.set(0, 0.05, -0.15));
  }

  function celebrarEntrega(missaoId, indice) {
    if (missaoId === 'm10') {
      const { x, z } = argola(indice);
      estouro = { indice, giro: Math.atan2(ultimoDino.x - x, ultimoDino.z - z), idade: 0 };
      festaM10 = Math.max(festaM10, 1.4);
    } else if (missaoId === 'm11') {
      const b = brasas[indice];
      b.queda = { de: b.malha.position.clone(), idade: 0, ultima: false };
    }
  }

  function celebrarConclusao(missaoId) {
    if (missaoId === 'm10') festaM10 = 5;
    if (missaoId === 'm11') for (const b of brasas) if (b.queda) b.queda.ultima = true;
  }

  const ultimoDino = { x: 0, z: 0 };

  /**
   * Devolve `{ caiu, acordou }`: a brasa encostou na lava agora, e se foi a terceira (começa a erupção).
   * `nascido`: o Pteranodonte já nasceu; antes disso não há argolas nem filhote no poleiro.
   */
  function atualizar(dt, t, estadoMissoes, dinoAtivo = null, { nascido = false, voando = false, parado = false } = {}) {
    conferirRodadas(estadoMissoes);
    let caiu = null;
    let acordou = false;
    if (dinoAtivo) Object.assign(ultimoDino, { x: dinoAtivo.raiz.position.x, z: dinoAtivo.raiz.position.z });

    // filhote no poleiro: bate as asas quando está feliz
    poleiro.visible = true;
    amigo.raiz.visible = nascido;
    if (nascido) {
      festaM10 = Math.max(0, festaM10 - dt);
      const feliz = Math.min(1, festaM10);
      const aceno = Math.max(0, Math.sin(t * 0.55)) ** 6; // de vez em quando, abre as asas
      const abre = Math.max(feliz, aceno * 0.9);
      posar(amigo, { modo: abre > 0.02 ? 'voar' : 'parado', t: t * (feliz > 0 ? 1.7 : 1), abre: suave(Math.min(1, abre)), forca: 1 });
      amigo.raiz.position.y = chaoPoleiro + POLEIRO.alto + feliz * Math.abs(Math.sin(t * 5)) * 0.9;
    }

    // argolas
    let n = 0;
    const porArgola = (indice, giro, escala, tom, tuboBrilha = 0) => {
      const { x, y, z } = argola(indice);
      quat.setFromEuler(euler.set(0, giro, 0));
      argolas.setMatrixAt(n, matriz.compose(pos.set(x, y, z), quat, esc.set(escala, escala, 1)));
      argolas.setColorAt(n, cor.copy(tom).lerp(OURO_CLARO, tuboBrilha));
      n += 1;
    };
    const vez = nascido && estadoMissoes ? argolaDaVez(estadoMissoes) : -1;
    if (vez >= 0) {
      const { x: ax, z: az } = argola(vez);
      const giro = estadoMissoes.argola?.indice === vez ? estadoMissoes.argola.giro : Math.atan2(ultimoDino.x - ax, ultimoDino.z - az);
      const pulso = parado ? 0 : Math.sin(t * 4);
      porArgola(vez, giro, 1 + pulso * 0.025, OURO, 0.5 + pulso * 0.5);
      if (vez + 1 < V.ARGOLAS.length) {
        const { x: bx, z: bz } = argola(vez + 1);
        porArgola(vez + 1, Math.atan2(ultimoDino.x - bx, ultimoDino.z - bz), 0.8, CLARINHA);
      }
    }
    if (estouro) {
      estouro.idade += dt;
      const u = estouro.idade / DURACAO_ESTOURO;
      if (u >= 1) estouro = null;
      else porArgola(estouro.indice, estouro.giro, 1 + u * 0.5, OURO, u);
      if (estouro) argolas.setMatrixAt(n - 1, matriz.compose(pos, quat, esc.set(1 + u * 0.5, 1 + u * 0.5, 1 - u)));
    }
    argolas.count = n;
    argolas.visible = n > 0;
    if (n > 0) {
      argolas.instanceMatrix.needsUpdate = true;
      argolas.instanceColor.needsUpdate = true;
    }

    // brasas
    matBrasa.emissiveIntensity = parado ? 0.55 : 0.55 + Math.sin(t * 3.2) * 0.2;
    const feita = !missaoAberta(estadoMissoes, 'm11');
    const itens = itensDe(estadoMissoes, 'm11');
    let naLava = feita ? 3 : (itens?.filter(Boolean).length ?? 0);
    for (const b of brasas) {
      const levada = estadoMissoes?.carregando?.missaoId === 'm11' && estadoMissoes.carregando.indice === b.indice;
      if (b.queda) {
        naLava -= 1; // a fumaça só muda quando a brasa encosta na lava
        b.queda.idade += dt;
        const u = Math.min(1, b.queda.idade / DURACAO_QUEDA);
        b.malha.visible = true;
        b.malha.position.set(
          b.queda.de.x + (V.CRATERA.x - b.queda.de.x) * suave(u),
          b.queda.de.y + (V.NIVEL_DA_LAVA - b.queda.de.y) * u * u + Math.sin(u * Math.PI) * 1.6,
          b.queda.de.z + (V.CRATERA.z - b.queda.de.z) * suave(u),
        );
        b.malha.rotation.set(u * 5, u * 3, 0);
        if (u >= 1) {
          caiu = { x: V.CRATERA.x, y: V.NIVEL_DA_LAVA, z: V.CRATERA.z };
          naLava += 1;
          if (b.queda.ultima) { acordou = true; fonte = DURACAO_ERUPCAO; } else for (let i = 0; i < 3; i += 1) soprar('fumaca', 0.8);
          b.queda = null;
          b.malha.visible = false;
        }
      } else if (feita || itens?.[b.indice]) {
        b.malha.visible = false;
      } else if (levada && dinoAtivo) {
        b.malha.visible = true;
        b.malha.position.copy(ondeCarrega(dinoAtivo, voando));
        b.malha.rotation.set(0, t * 0.6, 0);
      } else {
        b.malha.visible = true;
        b.malha.position.set(b.p.x, b.chao + 0.75 + (parado ? 0 : Math.sin(t * 2.2 + b.indice) * 0.12), b.p.z);
        b.malha.rotation.set(0, parado ? 0.4 : t * 0.7, 0.12);
      }
    }
    pintarFumaca?.(Math.max(0, naLava));
    if (!parado) atualizarErupcao(dt);
    return { caiu, acordou };
  }

  function balaoAtivo(estadoMissoes, foco) {
    if (!foco || !amigo.raiz.visible || !temConvite(estadoMissoes, 'm10')) return null;
    const dist = Math.hypot(POLEIRO.x - foco.x, POLEIRO.z - foco.z);
    if (dist >= 34) return null;
    const faltam = (itensDe(estadoMissoes, 'm10') ?? MISSAO_POR_ID.m10.itens.map(() => false)).filter(v => !v).length;
    return faltam > 0 ? { dist, mundo: [POLEIRO.x, chaoPoleiro + POLEIRO.alto + 2.3, POLEIRO.z], figura: FIGURA_ARGOLA, quantidade: faltam } : null;
  }

  return {
    grupo,
    dinos: [amigo],
    pecasDeLonge: [{ malha: poleiroComCor(poleiro) }, ...brasas.map(b => ({ malha: b.malha }))],
    celebrarEntrega,
    celebrarConclusao,
    atualizar,
    balaoAtivo,
    debugEstado: () => ({
      argolas: argolas.count,
      brasas: brasas.map(b => (b.malha.visible ? b.malha.position.toArray() : null)),
      erupcao: fonte,
      sopros: sopros.length,
      calls: grupo.children.length,
    }),
  };
}

/** O lote de longe pinta por vértice; a pedra do poleiro tem a cor no material. */
function poleiroComCor(malha) {
  const { color } = malha.material;
  const n = malha.geometry.attributes.position.count;
  malha.geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [color.r, color.g, color.b]).flat(), 3));
  return malha;
}

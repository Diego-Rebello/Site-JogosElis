// festa-3d.js — a Festa das estrelas (Missão 12): a noite, os convidados dançando, o céu de estrelas, os vaga-lumes
// e os fogos. Os convidados são os próprios amigos do vale: enquanto a festa dura, este arquivo decide onde eles estão.
import * as THREE from 'three';
import * as V from '../vale.js';
import { TEMPO_DANCA } from '../festa.js';
import { criarDino, posar } from './dinos.js';
import { geoEstrelinha } from './fase4-3d.js';

const RAIO_GRANDES = 12.2;  // m do ninho: mamães e dinos grandes atrás, filhotes na frente
const RAIO_FILHOTES = 8.4;
const RAIO_DA_ENTRADA = 21; // de onde vem quem mora longe; até aqui não nasce árvore
const VEL_CHEGADA = 5;      // m/s
const TEMPO_APARECER = 0.45;
const ABERTURA = 1.25;      // rad: a roda não fecha do lado da câmera, para ninguém tapar a festa
const RAIO_DO_CEU = 300;
const MAX_FAISCAS = 330;
const VAGALUMES = 34;
const DE_PERTO = 10;        // convidados com a pele fina; os outros, lá atrás, usam a simples (limite de triângulos)
const SOBE = 0.75;          // s: a faísca subindo, antes de abrir
const ABRE = 2.1;           // s: o fogo aberto, caindo e sumindo
const BATIDA = 5.0;         // rad/s do balanço de quem está parado

const suave = u => u * u * (3 - 2 * u);
const limite = v => Math.max(0, Math.min(1, v));
const BRANCO = new THREE.Color(0xffffff);
const CORES = [0xff6f9f, 0xffd23f, 0x5cc4ff, 0x8be36a, 0xc08bff, 0xff9a4d].map(c => new THREE.Color(c));

const DIA = { alto: 0x3f8fe0, baixo: 0xcfeeff, nevoa: 0xcfeeff, cima: 0xdff2ff, chao: 0x7a9a55, hemi: 1.5, luz: 0xfff0cf, sol: 3.0 };
// Noite clara, de desenho animado: azul em volta, mas o chão e os dinos continuam fáceis de ver.
const NOITE = { alto: 0x141d5c, baixo: 0x5a5fc0, nevoa: 0x4a50a8, cima: 0xb9c6ff, chao: 0x5a6a92, hemi: 1.75, luz: 0xdfe2ff, sol: 1.5 };

/** `ceu`: { domo, fundo, nevoa, hemisferio, sol }. `k` de 0 (dia) a 1 (noite). */
export function criarNoite({ domo, fundo, nevoa, hemisferio, sol }) {
  const c = nome => [new THREE.Color(DIA[nome]), new THREE.Color(NOITE[nome])];
  const [alto, baixo, cn, cima, chao, luz] = ['alto', 'baixo', 'nevoa', 'cima', 'chao', 'luz'].map(c);
  const mix = (a, b, k) => a + (b - a) * k;
  let atual = 0;
  return function pintar(noite) {
    const k = suave(limite(noite));
    if (k === atual) return;
    atual = k;
    domo.uniforms.a.value.lerpColors(...alto, k);
    domo.uniforms.b.value.lerpColors(...baixo, k);
    fundo.lerpColors(...cn, k);
    nevoa.color.lerpColors(...cn, k);
    hemisferio.color.lerpColors(...cima, k);
    hemisferio.groundColor.lerpColors(...chao, k);
    hemisferio.intensity = mix(DIA.hemi, NOITE.hemi, k);
    sol.color.lerpColors(...luz, k);
    sol.intensity = mix(DIA.sol, NOITE.sol, k);
  };
}

/**
 * O gesto da dança num instante: quanto sobe, gira e inclina. `u` de 0 a 1. Começa e acaba no lugar, então dá para
 * emendar uma na outra. Com movimento reduzido ninguém roda nem salta: só balança.
 */
export function gestoDaDanca(tipo, u, reduzido = false) {
  const g = { sobe: 0, gira: 0, inclina: 0, empina: 0 };
  if (u <= 0 || u >= 1) return g;
  const entra = Math.sin(u * Math.PI);
  if (reduzido || tipo === 'balanco') {
    g.inclina = Math.sin(u * Math.PI * 4) * 0.2 * entra;
    g.sobe = reduzido ? 0 : Math.abs(Math.sin(u * Math.PI * 4)) * 0.22;
  } else if (tipo === 'pulinho') {
    g.sobe = Math.abs(Math.sin(u * Math.PI * 3)) * 0.85;
  } else if (tipo === 'giro') {
    g.gira = suave(u) * Math.PI * 2;
    g.sobe = Math.abs(Math.sin(u * Math.PI * 2)) * 0.3;
  } else if (tipo === 'rabo') {
    g.gira = Math.sin(u * Math.PI * 6) * 0.42 * entra;
    g.sobe = Math.abs(Math.sin(u * Math.PI * 6)) * 0.14;
  } else if (tipo === 'salto') {
    g.sobe = entra * 1.9;
    g.gira = suave(u) * Math.PI * 2;
    g.empina = -Math.sin(u * Math.PI * 2) * 0.16;
  }
  return g;
}

/** Soma o gesto ao corpo já posto no lugar. */
export function aplicarGesto(raiz, g, tamanho = 1) {
  raiz.position.y += g.sobe * tamanho;
  raiz.rotation.order = 'YXZ';
  raiz.rotation.y += g.gira;
  raiz.rotation.x = g.empina;
  raiz.rotation.z = g.inclina;
}

/** Para onde vai cada faísca, na tela (direita, para cima), com raio 1. */
export function formaDoFogo(forma, i, n) {
  const a = (i / n) * Math.PI * 2;
  if (forma === 'anel') return [Math.cos(a), Math.sin(a) * 0.72];
  if (forma === 'coracao') return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
  if (forma === 'estrela') {
    // anda pelas 10 arestas de uma estrela de 5 pontas
    const p = (i / n) * 10;
    const canto = k => { const r = k % 2 ? 0.42 : 1.05; const b = (k / 10) * Math.PI * 2; return [Math.sin(b) * r, Math.cos(b) * r]; };
    const [de, para] = [canto(Math.floor(p)), canto(Math.floor(p) + 1)];
    return de.map((v, j) => v + (para[j] - v) * (p % 1));
  }
  if (forma === 'palmeira') { // 8 galhos para cima, em 3 distâncias
    const b = -0.95 + ((i % 8) / 7) * 1.9;
    const r = 0.45 + (Math.floor(i / 8) / Math.max(1, Math.ceil(n / 8) - 1)) * 0.7;
    return [Math.sin(b) * r * 1.1, Math.cos(b) * r];
  }
  const r = Math.sqrt((i + 0.5) / n); // bola: girassol
  return [Math.cos(i * 2.39996) * r, Math.sin(i * 2.39996) * r];
}

/** Onde fica no céu a estrela `i` de `n`: poucas ficam juntas à frente; com as 60, enchem o céu de lado a lado. */
export function lugarNoCeu(i, n, frente = 0) {
  const abre = 0.5 + (n / 60) * 1.35;
  const az = frente + (((i * 0.618034 + 0.5) % 1) * 2 - 1) * abre;
  const alto = 0.2 + ((i * 0.754878) % 1) * 0.36;
  return [Math.sin(az) * Math.cos(alto), Math.sin(alto), -Math.cos(az) * Math.cos(alto)];
}

export function criarFesta3d({ amigos = [], noite: pintarNoite = () => {}, movimentoReduzido = false } = {}) {
  const grupo = new THREE.Group();
  const matriz = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const esc = new THREE.Vector3();
  const cor = new THREE.Color();
  const lote = (geo, material, n) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, ...material }), n);
    m.frustumCulled = false;
    m.visible = false;
    m.count = 0;
    m.setColorAt(0, CORES[1]);
    grupo.add(m);
    return m;
  };
  const estrelas = lote(geoEstrelinha(), { fog: false }, V.ESTRELAS.length);
  const vagalumes = lote(new THREE.IcosahedronGeometry(0.1, 0), {}, VAGALUMES);
  const manchas = lote(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), { color: 0x0d1838, transparent: true, opacity: 0.38, depthWrite: false }, 40);
  const faiscas = lote(geoEstrelinha(), { fog: false }, MAX_FAISCAS);

  // ---- convidados
  let grandes = null; // os 4 dinos do jogador; o que ele está usando não aparece duas vezes
  let convidados = [];
  let estado = 'fora'; // fora | festa | saindo
  let relogio = 0;
  let quantas = 0;
  let frente = 0;      // rumo (rad) da câmera para o ninho, quando a festa começou
  const fogos = [];    // { forma, cor, x, y, z, idade }
  let agenda = [];     // fogos que a missão pronta solta sozinhos: [{ falta, forma }]
  let vez = 0;
  let aberto = 0;      // quantos fogos abriram neste quadro, para o som

  const simples = new Map(); // a pele simples de cada cor, com os mesmos ossos
  function peleSimples({ especie, bebe, cor: pele, escuro }) {
    const chave = [especie, bebe, pele, escuro].join('|');
    if (!simples.has(chave)) simples.set(chave, criarDino(especie, { bebe, cor: pele, escuro, detalhe: 'longe' }).malha.geometry);
    return simples.get(chave);
  }

  /** Quem está mais perto da câmera fica com a pele fina. Só troca com folga, para não ficar piscando entre as duas. */
  function escolherPeles(camera) {
    for (const c of convidados) {
      c.longe = c.raiz.position.distanceTo(camera.position) * (c.bebe ? 1.4 : 1) - (c.fina ? 1.5 : 0) + (c.aparece > 0 ? 0 : 99);
    }
    [...convidados].sort((a, d) => a.longe - d.longe).forEach((c, i) => {
      const fina = i < DE_PERTO;
      if (c.fina === fina) return;
      c.fina = fina;
      c.dino.malha.geometry = fina ? c.pele : peleSimples(c.dino);
    });
  }

  function convidar(dino, casa) {
    const { raiz, bebe } = dino;
    return {
      dino, raiz, bebe, casa,
      escala: raiz.scale.x,
      sombra: dino.malha.castShadow,
      pele: dino.malha.geometry,
      fina: true,
      longe: 0,
      x: 0, z: 0, giro: 0, passo: 0, atraso: 0, aparece: 1, lugar: null, desvio: { x: 0, z: 0 },
    };
  }

  /** Espalha os convidados em duas rodas em volta do ninho, os grandes atrás. */
  function montar(especieAtiva) {
    grandes ??= ['rex', 'tri', 'braq', 'ptero'].map((especie) => {
      const d = criarDino(especie, { detalhe: 'leve' });
      d.raiz.visible = false;
      grupo.add(d.raiz);
      return d;
    });
    const novos = grandes.filter(d => d.especie !== especieAtiva).map(d => convidar(d, null));
    const daqui = amigos.filter(d => d.raiz.visible).map(d => convidar(d, { x: d.raiz.position.x, y: d.raiz.position.y, z: d.raiz.position.z, giro: d.raiz.rotation.y }));
    // alterna um dino do jogador e as mamães, para as cores não ficarem juntas
    const adultos = [...daqui.filter(c => !c.bebe)];
    novos.forEach((c, i) => adultos.splice(i * 3 + 1, 0, c));
    const filhotes = daqui.filter(c => c.bebe);
    const roda = (lista, raio) => lista.forEach((c, i) => {
      const a = frente - Math.PI + ABERTURA / 2 + ((i + 0.5) / lista.length) * (Math.PI * 2 - ABERTURA);
      c.lugar = { x: V.NINHO.x + Math.sin(a) * raio, z: V.NINHO.z - Math.cos(a) * raio };
      const perto = c.casa && Math.hypot(c.casa.x - V.NINHO.x, c.casa.z - V.NINHO.z) <= RAIO_DA_ENTRADA;
      c.entrada = perto ? c.casa : { x: V.NINHO.x + Math.sin(a) * RAIO_DA_ENTRADA, z: V.NINHO.z - Math.cos(a) * RAIO_DA_ENTRADA };
      c.vemDePerto = Boolean(perto);
      c.atraso = 0.25 + (i % 5) * 0.32;
    });
    roda(adultos, RAIO_GRANDES);
    roda(filhotes, RAIO_FILHOTES);
    convidados = [...adultos, ...filhotes];
    for (const c of convidados) {
      Object.assign(c, { x: c.entrada.x, z: c.entrada.z, aparece: c.vemDePerto ? 1 : 0, passo: 0 });
      c.giro = Math.atan2(V.NINHO.x - c.x, V.NINHO.z - c.z);
      c.dino.malha.castShadow = false; // no lugar da sombra de verdade, a mancha no chão: 25 desenhos viram 1
      c.raiz.visible = true;
    }
  }

  function comecar({ especie, camera, quantasEstrelas = 0 }) {
    if (estado !== 'fora') soltarTodos();
    frente = Math.atan2(V.NINHO.x - camera.position.x, -(V.NINHO.z - camera.position.z));
    montar(especie);
    estado = 'festa';
    relogio = 0;
    quantas = quantasEstrelas;
  }

  function soltarTodos() {
    for (const c of convidados) {
      c.raiz.scale.setScalar(c.escala);
      c.raiz.rotation.x = 0;
      c.raiz.rotation.z = 0;
      if (c.casa) { // quem não se mexe sozinho não volta sozinho
        c.raiz.position.set(c.casa.x, c.casa.y, c.casa.z);
        c.raiz.rotation.y = c.casa.giro;
      }
      c.dino.malha.castShadow = c.sombra;
      c.dino.malha.geometry = c.pele;
      if (!c.casa) c.raiz.visible = false;
    }
    convidados = [];
    estado = 'fora';
  }

  function acabar() {
    if (estado !== 'festa') return;
    estado = 'saindo';
    relogio = 0;
    agenda = [];
  }

  /** Ele trocou de dino no meio da festa: o que saiu entra na roda no lugar do que entrou. */
  function trocarLugar(especie) {
    const c = convidados.find(k => !k.casa && k.dino.especie === especie);
    if (!c) return;
    c.raiz.visible = false;
    c.dino.malha.geometry = c.pele;
    c.dino = grandes.find(d => d.especie !== especie && !convidados.some(k => k.dino === d));
    Object.assign(c, { raiz: c.dino.raiz, pele: c.dino.malha.geometry, fina: true });
    c.dino.malha.castShadow = false;
    c.raiz.visible = true;
    c.aparece = 0;
  }

  function soltarFogo(forma) {
    vez += 1;
    fogos.push({ forma, tom: CORES[vez % CORES.length], tom2: CORES[(vez + 2) % CORES.length], lado: [0, -9, 8, -4, 11][vez % 5], idade: 0, base: null });
  }

  /** Missão pronta: mais alguns, um de cada vez (menos de um por segundo e meio, sem piscar a tela). */
  function finale(formas) {
    agenda = formas.map((forma, i) => ({ falta: 1.4 + i * 0.75, forma }));
  }

  function posicionar(c, dt, t, danca, camera, jogador) {
    const saindo = estado === 'saindo';
    const alvo = saindo ? c.entrada : c.lugar;
    const esperando = relogio < c.atraso;
    const dx = alvo.x - c.x;
    const dz = alvo.z - c.z;
    const d = Math.hypot(dx, dz);
    let andando = 0;
    if (!esperando && d > 0.05) {
      const anda = Math.min(d, VEL_CHEGADA * dt);
      c.x += (dx / d) * anda;
      c.z += (dz / d) * anda;
      c.passo += anda * (c.bebe ? 2.2 : 1.2);
      andando = limite(d / 0.6);
    }
    const some = saindo && !c.vemDePerto && d < 1.5;
    const quer = some || (!saindo && esperando && !c.vemDePerto) ? 0 : 1;
    c.aparece = limite(c.aparece + (Math.sign(quer - c.aparece) * dt) / TEMPO_APARECER);

    // Abre caminho: ninguém fica em cima do dino dele nem entre ele e a câmera.
    const folga = c.bebe ? 1.7 : 2.8;
    const [ax, az] = [camera.position.x, camera.position.z];
    const [bx, bz] = [jogador.x - ax, jogador.z - az];
    const u = limite(((c.x - ax) * bx + (c.z - az) * bz) / (bx * bx + bz * bz || 1));
    let [lx, lz] = [c.x - (ax + bx * u), c.z - (az + bz * u)];
    let perto = Math.hypot(lx, lz);
    if (perto < 1e-3) { [lx, lz, perto] = [-bz, bx, Math.hypot(bx, bz) || 1]; }
    const empurra = Math.max(0, folga - Math.hypot(c.x - (ax + bx * u), c.z - (az + bz * u)));
    const k = 1 - Math.exp(-5 * dt);
    c.desvio.x += ((lx / perto) * empurra - c.desvio.x) * k;
    c.desvio.z += ((lz / perto) * empurra - c.desvio.z) * k;

    // Chegando, olha para onde anda; na roda, olha para o jogador.
    const olha = andando > 0.5 ? Math.atan2(dx, dz) : Math.atan2(jogador.x - c.x, jogador.z - c.z);
    const falta = Math.atan2(Math.sin(olha - c.giro), Math.cos(olha - c.giro));
    c.giro += falta * (1 - Math.exp(-7 * dt));
    const [x, z] = [c.x + c.desvio.x, c.z + c.desvio.z];
    c.raiz.position.set(x, V.alturaDoChao(x, z), z);
    c.raiz.rotation.y = c.giro;
    c.raiz.scale.setScalar(Math.max(0.001, c.escala * suave(c.aparece)));
    const tamanho = c.bebe ? 0.75 : 1;
    const fase = c.lugar.x * 0.35 + c.lugar.z * 0.2;
    if (andando > 0) {
      posar(c.dino, { modo: 'andar', t, passo: c.passo, forca: andando });
      aplicarGesto(c.raiz, gestoDaDanca('', 0));
      return;
    }
    // A dança passa pela roda como uma onda: cada um começa um tiquinho depois.
    const atraso = 0.16 * (0.5 + 0.5 * Math.sin(fase));
    const uDanca = danca ? limite((danca.tempo - atraso) / (TEMPO_DANCA - 0.16)) : 0;
    const asas = c.dino.especie === 'ptero';
    posar(c.dino, asas ? { modo: 'voar', t: t * 1.1, abre: 0.5 + 0.5 * Math.sin(uDanca * Math.PI), forca: 0.7 } : { modo: danca ? 'comer' : 'parado', t: t * 1.5, giro: Math.sin(t * BATIDA * 0.5 + fase) * 0.7 });
    aplicarGesto(c.raiz, gestoDaDanca(danca?.tipo, uDanca, movimentoReduzido), tamanho);
    if (!danca && !movimentoReduzido) c.raiz.position.y += Math.abs(Math.sin(t * BATIDA * 0.5 + fase)) * 0.16 * tamanho;
  }

  /** Uma mancha escura embaixo de cada convidado, menor quando ele pula. */
  function atualizarManchas() {
    manchas.count = convidados.length;
    manchas.visible = convidados.length > 0;
    if (!manchas.visible) return;
    convidados.forEach(({ raiz, bebe }, i) => {
      const { x, y, z } = raiz.position;
      const chao = V.alturaDoChao(x, z);
      const raio = (bebe ? 0.62 : 1.5) * (raiz.scale.x > 0.01 ? 1 : 0.001) * (1 - limite((y - chao) / 5));
      quat.setFromEuler(euler.set(0, raiz.rotation.y, 0));
      manchas.setMatrixAt(i, matriz.compose(pos.set(x, chao + 0.06, z), quat, esc.set(raio * 0.75, 1, raio * 1.25)));
      manchas.setColorAt(i, BRANCO);
    });
    manchas.instanceMatrix.needsUpdate = true;
    manchas.instanceColor.needsUpdate = true;
  }

  function atualizarFogos(dt, camera, jogador) {
    for (const a of agenda) a.falta -= dt;
    while (agenda.length > 0 && agenda[0].falta <= 0) soltarFogo(agenda.shift().forma);
    let n = 0;
    const dirX = V.NINHO.x - camera.position.x;
    const dirZ = V.NINHO.z - camera.position.z;
    const comp = Math.hypot(dirX, dirZ) || 1;
    for (let f = fogos.length - 1; f >= 0; f -= 1) {
      const fogo = fogos[f];
      if (!fogo.base) {
        // Na frente da câmera, longe e alto, para caber inteiro na tela.
        const mira = camera.getWorldDirection(new THREE.Vector3());
        const m = Math.hypot(mira.x, mira.z) || 1;
        const [fx, fz] = [mira.x / m, mira.z / m];
        const longe = Math.max(30, comp);
        const x = camera.position.x + fx * longe - fz * fogo.lado;
        const z = camera.position.z + fz * longe + fx * fogo.lado;
        fogo.base = { x, z, y: V.alturaDoChao(jogador.x, jogador.z), dx: -fz, dz: fx, giro: Math.atan2(-fx, -fz) };
        fogo.topo = fogo.base.y + 13 + (vez % 3) * 1.6;
      }
      fogo.idade += dt;
      const { x, z, y, dx, dz, giro } = fogo.base;
      quat.setFromEuler(euler.set(0, giro, 0));
      if (fogo.idade < SOBE) {
        const u = fogo.idade / SOBE;
        for (let i = 0; i < 6 && n < MAX_FAISCAS; i += 1) { // a faísca e o rastro
          const v = limite(u - i * 0.05);
          pos.set(x, y + 1 + (fogo.topo - y - 1) * (1 - (1 - v) ** 2), z);
          faiscas.setMatrixAt(n, matriz.compose(pos, quat, esc.setScalar(0.8 - i * 0.11)));
          faiscas.setColorAt(n, CORES[1]);
          n += 1;
        }
        continue;
      }
      if (!fogo.abriu) { fogo.abriu = true; aberto += 1; }
      const u = (fogo.idade - SOBE) / ABRE;
      if (u >= 1) { fogos.splice(f, 1); continue; }
      const total = 48;
      const raio = 5.6 * (1 - Math.exp(-u * 7));
      const tamanho = 1.15 * Math.min(1, u * 12) * (1 - Math.max(0, u - 0.35) / 0.65) ** 1.2;
      for (let i = 0; i < total && n < MAX_FAISCAS; i += 1) {
        const [px, py] = formaDoFogo(fogo.forma, i, total);
        pos.set(x + dx * px * raio, fogo.topo + py * raio - u * u * 2.6, z + dz * px * raio);
        faiscas.setMatrixAt(n, matriz.compose(pos, quat, esc.setScalar(Math.max(0.001, tamanho * (0.8 + 0.2 * Math.sin(fogo.idade * 9 + i))))));
        faiscas.setColorAt(n, cor.copy(i % 3 === 0 ? fogo.tom2 : fogo.tom));
        n += 1;
      }
    }
    faiscas.count = n;
    faiscas.visible = n > 0;
    if (n > 0) { faiscas.instanceMatrix.needsUpdate = true; faiscas.instanceColor.needsUpdate = true; }
  }

  function atualizarCeu(t, noite, camera) {
    const acesas = noite > 0.45 ? quantas : 0;
    estrelas.visible = acesas > 0;
    estrelas.count = acesas;
    for (let i = 0; i < acesas; i += 1) {
      const [x, y, z] = lugarNoCeu(i, quantas, frente);
      const nasce = limite((noite - 0.45 - (i / quantas) * 0.4) / 0.12); // acendem uma depois da outra
      const pisca = 1 + (movimentoReduzido ? 0 : Math.sin(t * 1.3 + i * 2.1) * 0.12);
      pos.set(x, y, z).multiplyScalar(RAIO_DO_CEU).add(camera.position);
      quat.setFromEuler(euler.set(0, Math.atan2(-x, -z), Math.sin(i * 3) * 0.3));
      estrelas.setMatrixAt(i, matriz.compose(pos, quat, esc.setScalar(Math.max(0.001, 11 * suave(nasce) * pisca))));
      estrelas.setColorAt(i, cor.set(0xffe37a));
    }
    if (acesas > 0) { estrelas.instanceMatrix.needsUpdate = true; estrelas.instanceColor.needsUpdate = true; }

    vagalumes.visible = noite > 0.3;
    vagalumes.count = VAGALUMES;
    if (!vagalumes.visible) return;
    const forca = limite((noite - 0.3) / 0.4);
    quat.identity();
    for (let i = 0; i < VAGALUMES; i += 1) {
      const a = i * 2.39996 + t * (movimentoReduzido ? 0.03 : 0.1) * (i % 2 ? 1 : -1);
      const r = 5 + ((i * 0.618034) % 1) * 13;
      const x = V.NINHO.x + Math.sin(a) * r;
      const z = V.NINHO.z + Math.cos(a) * r;
      pos.set(x, V.alturaDoChao(x, z) + 1.2 + ((i * 0.754878) % 1) * 3 + Math.sin(t * 0.9 + i) * 0.4, z);
      const perto = limite((pos.distanceTo(camera.position) - 5) / 5); // colado na lente viraria um borrão
      vagalumes.setMatrixAt(i, matriz.compose(pos, quat, esc.setScalar(Math.max(0.001, perto * forca * (0.75 + 0.45 * Math.sin(t * 1.6 + i * 1.9))))));
      vagalumes.setColorAt(i, cor.set(0xe9ff7a));
    }
    vagalumes.instanceMatrix.needsUpdate = true;
    vagalumes.instanceColor.needsUpdate = true;
  }

  /**
   * Chamar depois de as missões porem cada amigo no lugar e antes da câmera do quadro. Devolve quantos fogos abriram.
   */
  function atualizar(dt, t, { noite = 0, danca = null, especie, camera, jogador }) {
    pintarNoite(noite);
    aberto = 0;
    if (estado !== 'fora') {
      relogio += dt;
      trocarLugar(especie);
      for (const c of convidados) posicionar(c, dt, t, danca, camera, jogador);
      if (estado === 'saindo' && relogio > 1.6 + 1.5 && convidados.every(c => c.aparece === 0 || c.vemDePerto)) soltarTodos();
      escolherPeles(camera);
      atualizarManchas();
    }
    if (noite <= 0 && fogos.length === 0) {
      estrelas.visible = false;
      vagalumes.visible = false;
      faiscas.visible = false;
      return { abriram: 0 };
    }
    atualizarFogos(dt, camera, jogador);
    atualizarCeu(t, noite, camera);
    return { abriram: aberto };
  }

  return {
    grupo,
    comecar,
    acabar,
    soltarFogo,
    finale,
    atualizar,
    debugEstado: () => ({ estado, convidados: convidados.length, chegaram: convidados.filter(c => Math.hypot(c.x - c.lugar.x, c.z - c.lugar.z) < 0.2).length, fogos: fogos.length, estrelas: estrelas.visible ? estrelas.count : 0 }),
  };
}

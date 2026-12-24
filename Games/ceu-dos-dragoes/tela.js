// tela.js — o laço, os comandos e a câmera. Na capa o dragão passeia sozinho; em “Voar”, quem manda é ela.
import * as THREE from 'three';
import { abrir, caminho, crescer, criarCeu, criarRonda, densidadeEm, desmanchar, iluminar, montarCanion, solEm } from './nuvem.js';
import { criarBrincar } from './brincar.js';
import { DURA, criarChuva } from './chuva.js';
import { criarAmigos } from './amigos.js';
import { criarFoto } from './foto.js';
import { apagar, empacotar, gravar, ler, porNoCeu, vale } from './guardar.js';
import { criarRaio } from './raio.js';
import { SALTO, acharNinhos, criarSurpresas, noSalto, perto } from './surpresas.js';
import { criarTurma } from './cena/turma.js';
import { criarGotas } from './gotas.js';
import { criarSom } from './som.js';
import { criarVoo, voar } from './voo.js';
import { criarCena } from './cena/ceu.js';
import { carregarDragao } from './cena/dragao.js';
import { COR_DO_SOL, SOL } from './cena/luz.js';
import { criarFitas, criarParticulas } from './cena/particulas.js';
import { ILHAS, altura } from './cena/terra.js';

const q = new URLSearchParams(window.location.search), canvas = document.querySelector('#ceu'), mix = (a, b, t) => a + (b - a) * t, suave = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: q.has('foto') });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = true; renderer.info.autoReset = false;

const inicio = performance.now(), lendo = q.has('foto') || q.has('novo') ? null : ler(), ceu = criarCeu(); montarCanion(ceu); ceu.base = Uint8Array.from(ceu.dens, d => Math.round(d * 255));
const chuva = criarChuva(ILHAS.filter(i => i.i === 2 || i.i === 5)), ninhos = acharNinhos(ceu, altura), salvo = await lendo, tem1 = vale(salvo, ceu, chuva); if (tem1) porNoCeu(salvo, ceu, chuva, ninhos); iluminar(ceu, SOL.toArray());
const gotas = criarGotas(), cena = criarCena(renderer, ceu, chuva, gotas, ninhos), palco = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 2, 20000);
palco.environment = cena.ambiente; palco.environmentIntensity = 1.0; const abobada = new THREE.HemisphereLight(0x9dbbe6, 0xb8947a, 0.62); palco.add(abobada); // azul do céu em cima, nuvem dourada embaixo
const sol = new THREE.DirectionalLight(COR_DO_SOL.clone().multiplyScalar(0.86), 1); sol.castShadow = true; Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); sol.shadow.mapSize.set(1536, 1536); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.035; sol.shadow.radius = 2; palco.add(sol, sol.target);
const dragao = await carregarDragao(); dragao.ossos.cavaleira.scale.setScalar(1.3); palco.add(dragao.raiz); const brasa = new THREE.PointLight(0xff7a2a, 0, 46, 1.6); palco.add(brasa);
const part = criarParticulas(cena.u), fitas = criarFitas(cena.u), raio = criarRaio(chuva), brincar = criarBrincar(ceu, part, cena.fogos, altura, chuva, raio), surpresas = criarSurpresas(ninhos, altura), amigos = criarAmigos(altura), turma = criarTurma(palco, cena, amigos.lista), rondar = criarRonda(ceu, SOL.toArray()), som = criarSom(); palco.add(part.malha, fitas.malha, cena.cortinas, cena.risco.malha);

const abriu = performance.now() - inicio;
// ---------------------------------------------------------------- tamanho e nitidez
// degraus de nitidez: [tela, nuvens]. O jogo desce se o quadro atrasa e sobe se sobra folga por bastante tempo.
const DEGRAUS = [[1.3, 0.46], [1.12, 0.44], [1, 0.4], [0.86, 0.36], [0.72, 0.33], [0.58, 0.3]], FIXA = q.has('nitidez') || q.has('foto');
let degrau = window.devicePixelRatio > 1 ? 1 : 2, nitidez = Number(q.get('nitidez') ?? DEGRAUS[degrau][0]), nuvens = Number(q.get('nuvens') ?? DEGRAUS[degrau][1]), tempos = [], folga = 0, teto = 0, pausa = 12;
let subiu = false; // se ele sobe a nitidez e logo precisa baixar de novo, passa a pausar o dobro
function conferirRitmo(ms) {
  if (FIXA || foto.tirando || document.hidden || ms > 250) { tempos = []; return; } tempos.push(ms); if (tempos.length < 75) return;
  const m = tempos.sort((a, b) => a - b)[Math.floor(tempos.length * 0.6)], solucos = tempos.filter(t => t > 25).length; tempos = [];
  if ((m > 19.5 || solucos > 7) && degrau < DEGRAUS.length - 1) { if (subiu) pausa = Math.min(48, pausa * 2); subiu = false; teto = degrau + 1; folga = 0; degrau += 1; } else if (m < 17.4 && degrau > 0) { folga += 1; if (folga < (degrau > teto ? 8 : pausa)) return; subiu = true; folga = 0; degrau -= 1; teto = Math.min(teto, degrau); } else return;
  [nitidez, nuvens] = DEGRAUS[degrau]; medir();
}
function medir() { const l = window.innerWidth, a = window.innerHeight, w = Math.min(1.3, window.devicePixelRatio); cena.vidro(Math.round(l * w), Math.round(a * w)); renderer.setPixelRatio(nitidez); renderer.setSize(l, a, false); camera.aspect = l / a; camera.updateProjectionMatrix(); cena.tamanho(Math.round(l * nitidez), Math.round(a * nitidez), nuvens / Math.max(1, nitidez / 1.25)); }
window.addEventListener('resize', medir); medir();

// ---------------------------------------------------------------- comandos: vale o último que ela mexeu, mouse ou teclas
const $ = s => document.querySelector(s), teclas = new Set(), rato = { x: 0, y: 0, fogo: false, junta: false, dentro: false }, c = { virar: 0, subir: 0, acelerar: 0, fogo: false, junta: false, pirueta: false, mira: false }, tem = (...k) => k.some(t => teclas.has(t));
let jogando = false, modo = 'rato', parada = 0;
const VOO = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown'], TODAS = [...VOO, 'KeyW', 'KeyS', 'KeyE', 'KeyQ', 'KeyR', 'KeyF'];
window.addEventListener('keydown', (e) => { if (!jogando || !TODAS.includes(e.code) || e.metaKey || e.ctrlKey) return; e.preventDefault(); parada = 0; if (e.code === 'KeyR' && !e.repeat) c.pirueta = true; if (e.code === 'KeyF') { if (!e.repeat) foto.tirar(); return; } teclas.add(e.code); if (VOO.includes(e.code)) modo = 'teclas'; });
window.addEventListener('keyup', (e) => { teclas.delete(e.code); });
const soltar = () => { teclas.clear(); rato.fogo = rato.junta = false; }; window.addEventListener('blur', soltar); document.addEventListener('visibilitychange', () => { soltar(); som.dormir(document.hidden); });
const botoes = (e) => { rato.fogo = jogando && (e.buttons & 1) > 0 && !e.ctrlKey; rato.junta = jogando && ((e.buttons & 2) > 0 || ((e.buttons & 1) > 0 && e.ctrlKey)); }; // esquerdo: fogo; direito: junta nuvem
canvas.addEventListener('pointermove', (e) => { botoes(e); rato.x = e.clientX / window.innerWidth * 2 - 1; rato.y = 1 - e.clientY / window.innerHeight * 2; rato.dentro = true; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) { modo = 'rato'; parada = 0; } });
canvas.addEventListener('pointerdown', (e) => { if (!jogando) return; canvas.setPointerCapture(e.pointerId); botoes(e); parada = 0; });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { rato.fogo = rato.junta = false; });
for (const e of [canvas, document.documentElement]) e.addEventListener('pointerleave', () => { rato.dentro = false; }); // indo a um botão, o dragão segue reto canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', (e) => { e.preventDefault(); longe = Math.min(1.8, Math.max(0.6, longe * Math.exp(e.deltaY * 0.0008))); }, { passive: false });
const leve = (v, folga) => { const a = Math.max(0, Math.abs(v) - folga) / (1 - folga); return Math.sign(v) * Math.min(1, a ** 1.35 * 1.25); }; // no meio da tela ele segue reto
function lerComandos() {
  c.acelerar = (tem('KeyW') ? 1 : 0) - (tem('KeyS') ? 1 : 0); c.fogo = rato.fogo || tem('KeyE'); c.junta = !c.fogo && (rato.junta || tem('KeyQ')); if (c.fogo || c.junta || c.acelerar) parada = 0; if (c.junta && !c.acelerar) c.acelerar = -0.7; // devagar, para dar tempo de desenhar
  c.mira = modo === 'rato' && rato.dentro;
  if (modo === 'teclas') { c.virar = (tem('KeyA', 'ArrowLeft') ? 1 : 0) - (tem('KeyD', 'ArrowRight') ? 1 : 0); c.subir = (tem('Space', 'ArrowUp') ? 1 : 0) - (tem('ShiftLeft', 'ShiftRight', 'ArrowDown') ? 1 : 0); if (c.virar || c.subir) parada = 0; } else { c.virar = rato.dentro ? -leve(rato.x, 0.07) : 0; c.subir = rato.dentro ? leve(rato.y, 0.08) : 0; }
  if (parada > 22) { c.virar = 0.26 * Math.sin(v.tempo * 0.21) + 0.12 * Math.sin(v.tempo * 0.53); c.subir = Math.max(-0.4, Math.min(0.4, (390 - v.y) / 260)); } // ninguém mexe: ele passeia sozinho
}

// ---------------------------------------------------------------- câmera: [giro em volta dele, altura, distância, olhar para o lado, olhar para cima]
const VISTAS = [[-0.95, 0.12, 17, -1.2, -1.6], [-2.42, 0.2, 21, 1.6, 0.8], [2.55, 0.05, 23, -1.5, 1.6], [-1.75, 0.02, 20, 0.5, 0.6], [2.95, 0.34, 25, 0, 2.2]], ATRAS = [Math.PI - 0.14, 0.36, 20.5, 0, 2.3], ABERTURA = 46;
const cam = { a: VISTAS[0][0], e: VISTAS[0][1], d: VISTAS[0][2], x: VISTAS[0][3], y: VISTAS[0][4], rumo: 0, treme: 0, pega: 1 }; let companhia = 0, vista = 0, troca = 0, longe = 1, desvio = 0;
const p = new THREE.Vector3(), p1 = new THREE.Vector3(), p2 = new THREE.Vector3(), alvo = new THREE.Vector3(), lado = new THREE.Vector3(), boca = new THREE.Vector3(), mira = new THREE.Vector3(), frente = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0), pontas = [new THREE.Vector3(), new THREE.Vector3()], VOLTA = 5600, PASSEIO = 24, k = (dt, q) => 1 - Math.exp(-dt * q), volta = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------------------------------------------------------------- voo
const capa = { t: Number(q.get('t') ?? 0.672), sobe: 0 }, v = criarVoo(...caminho(capa.t), 0), pose = { fase: 0, forca: 1, curva: 0, sobe: 0, tempo: 0, recolhe: 0, boca: 0, olhaX: 0, olhaY: 0 }; v.fase = Number(q.get('fase') ?? 0); let luz = 1, tempo = 0;
function passear(dt) { // a capa: uma volta pelo cânion, em câmera de cinema
  capa.t = (capa.t + dt * PASSEIO / VOLTA) % 1; p.set(...caminho(capa.t)); p1.set(...caminho(capa.t + 0.004)); p2.set(...caminho(capa.t + 0.012)); const g0 = Math.atan2(p1.x - p.x, p1.z - p.z), g1 = Math.atan2(p2.x - p1.x, p2.z - p1.z), ciclo = tempo % 15;
  v.tempo += dt; v.x = p.x; v.y = p.y + 1.4 * Math.sin(tempo * 0.5); v.z = p.z; v.rumo = g0; v.forca = q.has('forca') ? Number(q.get('forca')) : 1 - 0.93 * suave((ciclo - 8.5) / 1.6) * suave((15 - ciclo) / 1.6); v.fase += dt * (3.9 + 0.5 * v.forca);
  v.curva = mix(v.curva, q.has('curva') ? Number(q.get('curva')) : Math.max(-1, Math.min(1, volta(g1 - g0) * 5 + 0.24 * Math.sin(tempo * 0.37 + 0.6) + 0.1 * Math.sin(tempo * 0.83))), dt ? k(dt, 1.2) : 1); capa.sobe = mix(capa.sobe, (p2.y - p.y) / 60, k(dt, 1.2)); v.subida = capa.sobe * 0.5; v.vel = 30;
}
function andar(dt) {
  tempo += dt; parada += dt; if (jogando) { if (!roteiro) lerComandos(); if (c.pirueta && v.giro === 0) som.pirueta(); voar(v, c, dt, altura); c.pirueta = false; } else passear(dt);
  // o corpo
  const r = dragao.raiz; r.position.set(v.x, v.y, v.z); r.rotation.set(-v.subida * 0.9 + 0.02, v.rumo, 0, 'YXZ'); r.rotateZ(-v.curva * (jogando ? 0.92 : 0.62) - v.rola);
  frente.set(Math.sin(v.rumo) * Math.cos(v.subida), Math.sin(v.subida), Math.cos(v.rumo) * Math.cos(v.subida)); mirar();
  const vira = volta(Math.atan2(mira.x, mira.z) - v.rumo), ergue = Math.asin(Math.max(-1, Math.min(1, mira.y))) - v.subida, f = Math.max(brincar.estado.fogo, brincar.estado.junta); pose.olhaX = mix(pose.olhaX, vira * f, k(dt, 9)); pose.olhaY = mix(pose.olhaY, ergue * f, k(dt, 9));
  Object.assign(pose, { fase: v.fase, forca: v.forca, curva: v.curva, sobe: v.subida, tempo, recolhe: v.recolhe, boca: f }); dragao.pose(pose); r.updateMatrixWorld(true);
  dragao.ossos.queixo.localToWorld(boca.set(0, 0.12, 1.35)); dragao.ossos.dedo0cE.localToWorld(pontas[0].set(1.8, -0.45, -2)); dragao.ossos.dedo0cD.localToWorld(pontas[1].set(-1.8, -0.45, -2));
  // o que ele faz com o céu
  if (jogando) { brincar.andar(dt, v, c, boca, mira, pontas); som.mover(v, brincar.estado); molhar(dt); }
  surpreender(dt); rondar(ceu.luzVelha > 1 ? (c.junta ? 7 : 12) : 3, tempo); part.andar(dt, c.fogo && jogando ? 1 : 3);
  brasa.position.copy(boca).addScaledVector(mira, 5); brasa.intensity = brincar.estado.fogo * (900 + 260 * Math.sin(tempo * 29) + 150 * Math.sin(tempo * 47));
  luz = mix(luz, solEm(ceu, v.x, v.y, v.z), dt ? k(dt, 2.5) : 1); sol.intensity = 0.12 + 0.88 * suave(luz * 1.35); sol.target.position.copy(r.position); sol.position.copy(r.position).addScaledVector(SOL, 30);
  filmar(dt); fitas.andar(dt, pontas, jogando ? Math.min(1, suave((v.vel - 44) / 24) * 0.8 + suave((Math.abs(v.curva) - 0.45) / 0.5) + v.recolhe) : 0, camera.position); cena.bando((tempo * PASSEIO / VOLTA + capa0) % 1, v.x, v.z);
}
const capa0 = capa.t;
// ---------------------------------------------------------------- surpresas: baleia, ninhos, amigos, relâmpago e a nuvem que se desmancha depois de chover
const bico = new THREE.Vector3(), adiante = new THREE.Vector3(); let trovoou = 0, seca = 0;
function surpreender(dt) {
  if (jogando) {
    for (const f of surpresas.andar(dt, v)) {
      const longe = Math.hypot(f.x - v.x, f.z - v.z);
      if (f.tipo === 'sopro') { brincar.espirrar(f.x, f.z, 0); som.sopraBaleia(); }
      if (f.tipo === 'sobe') { brincar.espirrar(f.x, f.z, 0.7); som.onda(0.6); som.canto(); }
      if (f.tipo === 'cai') { brincar.espirrar(f.x, f.z, 1.25); som.onda(1); if (longe < 190) gotas.respingo(1.5 - longe / 190); }
      if (f.tipo === 'chocou') { const a = amigos.nascer(f.i, f.x, f.y, f.z, v); brincar.festejar(f.x, f.y + 3, f.z, 130); som.brilho(); if (a) setTimeout(() => som.piado(0.8 + a.i * 0.15), 500); guardarLogo = true; }
    }
    { const b = surpresas.baleia; if (b.salta) for (let i = 0; i < 4; i += 1) { const t = b.t + (Math.random() - 0.5) * 1.5; if (t > 1.1 && t < 4.6) brincar.escorrer(...noSalto(b, t), b.dx * SALTO.frente * 0.7, b.dz * SALTO.frente * 0.7); } }
    for (const n of ninhos) { if (n.aberto || Math.random() > dt * 9) continue; const x = perto(n.x, v.x), z = perto(n.z, v.z), d = Math.hypot(v.x - x, v.y - n.y, v.z - z); if (d > 170 && d < 800) brincar.fagulha(x + (v.x - x) / d * 125, n.y + (v.y - n.y) / d * 125, z + (v.z - z) / d * 125); } // vaga-lumes que saem da nuvem do ninho
    for (const a of amigos.andar(dt, v)) { som.chamado(); brincar.festejar(a.x, a.y, a.z, 46); guardarLogo = true; }
    for (const n of ninhos) { const x = perto(n.x, v.x), z = perto(n.z, v.z), d = Math.hypot(x - v.x, n.y - v.y, z - v.z); if (d < 135 && !n.aberto) abrir(ceu, x, n.y + 3, z, 78, 1 - Math.exp(-dt * 3)); if (d < 17) v.y += (v.y >= n.y ? 1 : -1) * dt * 26 * (1 - d / 17); } // chegando perto, a nuvem se abre e mostra o ninho
    if (brincar.estado.fogo > 0.4) for (const a of amigos.lista) if (a.estado === 'junto' && turma.feitos[a.i]) { adiante.set(Math.sin(a.rumo) * Math.cos(a.subida), Math.sin(a.subida), Math.cos(a.rumo) * Math.cos(a.subida)); brincar.amigoSopra(turma.boca(a.i, bico), adiante, v.vel, a.escala, dt); }
  }
  turma.andar(v, tempo, jogando ? brincar.estado.fogo : 0); cena.baleia(surpresas.baleia); ninhos.forEach((n, i) => { const x = perto(n.x, camera.position.x), z = perto(n.z, camera.position.z); cena.casas[i](x, z, tempo); cena.u.uNinhos.value[i].set(x, n.y + 3, z, n.aberto ? 0 : 0.7 + 0.3 * Math.sin(tempo * 1.7 + i) + 1.2 * n.choca); });
  raio.andar(dt); const rx = perto(raio.x, camera.position.x), rz = perto(raio.z, camera.position.z); if (raio.conta !== trovoou) { trovoou = raio.conta; som.trovao(Math.hypot(rx - v.x, rz - v.z)); } cena.u.uRaio.value.set(rx, raio.y, rz, raio.f); cena.risco.andar({ ...raio, x: rx, z: rz }, altura, camera.position); abobada.intensity = 0.62 + 2.6 * raio.f * Math.exp(-Math.hypot(rx - v.x, rz - v.z) / 500);
  seca += dt; if (seca > 0.25) { seca = 0; for (const o of chuva.chuvas) if (o.idade > DURA - 9 && o.idade < DURA + 6) desmanchar(ceu, o.x, o.y + 70, o.z, 205, 0.035); }
}
// ---------------------------------------------------------------- o céu guardado: grava sozinho quando algo muda
let guardarLogo = false, passou = 0, marca = '', esquecer = false;
const assinatura = () => `${ceu.versao}/${chuva.comecou}/${chuva.chuvas.some(o => o.f > 0.2) ? Math.floor(tempo / 10) : ''}/${amigos.lista.filter(a => a.estado === 'junto').length}/${ninhos.filter(n => n.aberto).length}`;
function guardar(ja) { if (!jogando || esquecer || roteiro || q.has('foto')) return; const m = assinatura(); if (m === marca && !ja) return; marca = m; gravar(empacotar(ceu, chuva, amigos, ninhos)); }
document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(false); }); window.addEventListener('pagehide', () => guardar(false));
function molhar(dt) { // chuva, mar e névoa molham a lente; quanto mais rápido, mais água pega e mais depressa ela vai embora
  const e = brincar.estado, r = Math.min(1, Math.max(0, (v.vel - 15) / 55)); if (e.chuva > 0.03) gotas.molhar(dt, e.chuva * (0.5 + 0.6 * r), e.chuva * (0.6 + 0.9 * r)); if (e.agua > 0.05) gotas.molhar(dt, e.agua * (0.25 + 0.9 * r), e.agua * (0.15 + 1.3 * r), true); if (e.dentro > 0.3) gotas.molhar(dt, e.dentro * 0.16, 0.03);
  gotas.andar(dt, r, v.curva);
}
function mirar() { // o fogo vai para onde o mouse aponta, sem torcer demais o pescoço
  if (!c.mira || !jogando) { mira.copy(frente); return; }
  mira.set(rato.x, rato.y, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(170).add(camera.position).sub(boca).normalize(); const a = mira.angleTo(frente); if (a > 0.5) mira.lerp(frente, 1 - 0.5 / a).normalize();
}
function filmar(dt) {
  companhia = mix(companhia, Math.min(0.26, amigos.lista.filter(a => a.estado === 'junto').length * 0.075), k(dt, 0.5)); const cine = !jogando || parada > 26; let V = ATRAS, q0 = 2.6;
  if (cine) { if (!q.has('parada')) troca += dt; if (troca > 13) { troca = 0; vista = (vista + 1) % VISTAS.length; } V = VISTAS[vista]; q0 = q.has('parada') ? 0 : 0.42; }
  desvio = mix(desvio, brincar.estado.fogo * (cam.lado = brincar.estado.fogo < 0.02 && Math.abs(v.curva) > 0.1 ? Math.sign(v.curva) : cam.lado ?? 1) * 0.17, k(dt, 1.6)); // no fogo a câmera sai de trás, para ela ver o jato
  cam.pega = mix(cam.pega, q0, k(dt, 1.4)); const g = k(dt, cine ? q0 : cam.pega), corre = cine ? 0 : suave((v.vel - 36) / 36), balanco = cine && !q.has('parada') ? 0.12 * Math.sin(tempo * 0.21) : 0;
  cam.rumo += volta(v.rumo - cam.rumo) * (dt ? k(dt, cine ? 30 : 2.7) : 1); cam.a += volta(V[0] + balanco + (cine ? 0 : -v.curva * 0.34 + desvio) - cam.a) * g; cam.e = mix(cam.e, V[1] - (cine ? 0 : v.subida * 0.72), g); cam.d = mix(cam.d, V[2] * (cine ? 1 : longe * (1 + 0.12 * corre + 0.3 * v.recolhe + companhia)), g); cam.x = mix(cam.x, V[3], g); cam.y = mix(cam.y, V[4], g);
  const a = cam.rumo + cam.a, ce = Math.cos(cam.e); camera.position.set(v.x + Math.sin(a) * ce * cam.d, v.y + Math.sin(cam.e) * cam.d + 0.6, v.z + Math.cos(a) * ce * cam.d); lado.set(Math.cos(a), 0, -Math.sin(a)); alvo.set(v.x, v.y, v.z).addScaledVector(lado, cam.x).addScaledVector(CIMA, cam.y); if (!cine) alvo.addScaledVector(frente, 13 * brincar.estado.mostra); // enquanto o fogo abre a nuvem, o furo fica perto do meio da tela
  if (jogando) { const h = Math.max(altura(camera.position.x, camera.position.z), 0) + 2.6; if (camera.position.y < h) camera.position.y = h; }
  const ab = ABERTURA + (cine ? 0 : 6) + 13 * corre; if (Math.abs(ab - camera.fov) > 0.01) { camera.fov = mix(camera.fov, ab, k(dt, 1.8)); camera.updateProjectionMatrix(); }
  cam.treme = mix(cam.treme, jogando ? corre * 0.05 + brincar.estado.dentro * 0.05 + brincar.estado.fogo * 0.035 : 0, k(dt, 4)); camera.position.x += Math.sin(tempo * 31) * cam.treme; camera.position.y += Math.sin(tempo * 37 + 1) * cam.treme; camera.lookAt(alvo); camera.updateMatrixWorld();
}
const desenhar = () => { renderer.info.reset(); cena.desenhar(camera, palco, camera.position.distanceTo(dragao.raiz.position), tempo); };
cam.rumo = (() => { const a = caminho(capa.t), b = caminho(capa.t + 0.004); return Math.atan2(b[0] - a[0], b[2] - a[2]); })();
if (q.has('vista')) { vista = Number(q.get('vista')); [cam.a, cam.e, cam.d, cam.x, cam.y] = VISTAS[vista]; }
if (q.has('cam')) { [cam.a, cam.e, cam.d, cam.x, cam.y] = q.get('cam').split(',').map(Number); }

// ---------------------------------------------------------------- dicas: um desenho por comando, só até ela fazer uma vez
const RATO = d => `<svg viewBox="0 0 38 50" class="${d ? '' : 'mexe'}" aria-hidden="true">${d ? '<path class="aperta" d="M18 4A14 14 0 0 0 5 18v4h13z"/>' : ''}<rect x="4" y="3" width="30" height="44" rx="15"/><path d="M19 3v19M4 22h30"/></svg>`, CHAVE = 'jogos-elis:ceu-dicas';
const DICAS = [
  { rato: `${RATO(false)} Aponte para voar`, teclas: '<kbd>A</kbd><kbd>D</kbd> vira <kbd>espaço</kbd> sobe <kbd>shift</kbd> desce', feito: () => Math.abs(v.curva) > 0.25 || Math.abs(v.subida) > 0.2, precisa: 0.9 },
  { rato: `${RATO(true)} Segure o botão do mouse para soprar fogo`, teclas: '<kbd>E</kbd> Segure para soprar fogo', feito: () => c.fogo, precisa: 0.7 },
  { rato: '<kbd>W</kbd> Mais rápido', teclas: '<kbd>W</kbd> Mais rápido', feito: () => c.acelerar > 0, precisa: 0.8 },
  { rato: '<kbd>R</kbd> Pirueta', teclas: '<kbd>R</kbd> Pirueta', feito: () => v.giro > 0, precisa: 0.1 },
  { rato: `${RATO(true).replace('M18 4A14 14 0 0 0 5 18v4h13z', 'M20 4a14 14 0 0 1 13 14v4H20z')} Segure o outro botão para juntar nuvem`, teclas: '<kbd>Q</kbd> Segure para juntar nuvem', feito: () => c.junta, precisa: 1.2 },
];
let dica = (() => { try { return Number(localStorage.getItem(CHAVE)) || 0; } catch { return 0; } })(), fez = 0, espera = 1.6, escrita = '';
const fezJa = DICAS.map(() => 0);
function dicas(dt) {
  if (!jogando || dica >= DICAS.length) return; DICAS.forEach((d, i) => { if (d.feito()) fezJa[i] += dt; }); espera -= dt; if (espera > 0) return; const d = DICAS[dica], caixa = $('#dica');
  if (fezJa[dica] >= d.precisa) { caixa.classList.add('feita'); dica += 1; fez += 1; espera = 2.6; escrita = ''; try { localStorage.setItem(CHAVE, String(dica)); } catch { /* sem guardar: a dica volta na próxima vez */ } return; }
  const t = d[modo]; if (t !== escrita) { escrita = t; caixa.innerHTML = t; caixa.classList.remove('feita'); caixa.hidden = true; void caixa.offsetWidth; caixa.hidden = false; }
}

// ---------------------------------------------------------------- começo
let roteiro = false;
const foto = criarFoto({ som, async caprichar() { // para o tempo, sobe a nitidez e deixa a nuvem assentar antes de fotografar
  const [n0, m0] = [nitidez, nuvens]; nitidez = Math.min(2, Math.max(1.5, window.devicePixelRatio)); nuvens = 0.62; medir(); for (let i = 0; i < 16; i += 1) { await new Promise(r => window.requestAnimationFrame(r)); andar(1 / 4000); desenhar(); }
  const b = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.93)); [nitidez, nuvens] = [n0, m0]; medir(); return b;
} });
function comecar() { if (jogando) return; jogando = true; if (tem1) amigos.lembrar(salvo.amigos, v); marca = assinatura(); parada = 0; cam.pega = 0.5; v.curva = Math.max(-0.4, Math.min(0.4, v.curva)); document.body.classList.add('jogando'); $('#capa').classList.add('sai'); setTimeout(() => { $('#capa').hidden = true; }, 800); som.ligar(); }
$('#voar').addEventListener('click', () => { comecar(); $('#voar').blur(); }); $('#som').setAttribute('aria-pressed', String(!som.mudo())); $('#som').addEventListener('click', (e) => { $('#som').setAttribute('aria-pressed', String(!som.alternar())); e.currentTarget.blur(); });

if (tem1) { const b = $('#novo'); b.hidden = false; b.addEventListener('click', async () => { if (!b.classList.contains('certeza')) { b.classList.add('certeza'); b.textContent = 'Apagar o céu guardado? Clique de novo'; return; } esquecer = true; await apagar(); window.location.reload(); }); }

window.__cresce = crescer;
window.__ceu = {
  surpresas, amigos, raio, ninhos, turma, foto, guardar, get salvo() { return tem1; },
  abriu, v, c, cam, ceu, brincar, chuva, gotas, part, dens: densidadeEm, altura,
  get degrau() { return degrau; },
  ajustar(n, m) { nitidez = n; nuvens = m; medir(); }, partes: { palco, fundo: cena.fundo, sol, dragao }, camera,
  /** Piloto de teste: joga `seg` segundos com estes comandos e desenha os últimos quadros. */
  passar(seg, cmd = {}, quadros = 24) { roteiro = true; if (!jogando) comecar(); const n = Math.round(seg * 60); for (let i = 0; i < n; i += 1) { parada = 0; Object.assign(c, { virar: 0, subir: 0, acelerar: 0, fogo: false, junta: false, mira: false }, cmd, { pirueta: i === 0 && Boolean(cmd.pirueta) }); if (cmd.rato) { [rato.x, rato.y] = cmd.rato; c.mira = true; } andar(1 / 60); if (i >= n - quadros) desenhar(); } return [v.x, v.y, v.z, v.vel].map(Math.round).join(' '); },
  custo(n = 40) { const gl = renderer.getContext(), b = new Uint8Array(4), l = []; for (let i = 0; i < n; i += 1) { const t = performance.now(); andar(1 / 60); desenhar(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); l.push(performance.now() - t); } l.sort((x, y) => x - y); return `mediana ${l[n >> 1].toFixed(1)} ms, 90% ${l[Math.floor(n * 0.9)].toFixed(1)} ms, ${renderer.info.render.triangles} triângulos, tela ${renderer.domElement.width}×${renderer.domElement.height}`; },
};
if (q.has('foto')) { await turma.carregar(cena.aquecer); capa.t -= 2 * PASSEIO / VOLTA; v.fase -= 2 * 4.4; for (let i = 0; i < 100; i += 1) andar(0.02); for (let i = 0; i < 26; i += 1) { andar(1 / 960); desenhar(); } canvas.classList.add('pronto'); canvas.style.transition = 'none'; $('#abrindo').hidden = true; window.pronto = true; } else {
  let antes = 0; const quadro = (agora) => { window.requestAnimationFrame(quadro); conferirRitmo(agora - antes); const dt = Math.min(0.05, (agora - antes) / 1000); antes = agora; if (foto.tirando) return; andar(dt); desenhar(); dicas(dt); passou += dt; if (passou > 12 || (guardarLogo && passou > 2)) { passou = 0; guardarLogo = false; guardar(false); } };
  window.requestAnimationFrame((t) => { antes = t; quadro(t); canvas.classList.add('pronto'); $('#capa').hidden = false; window.pronto = true; turma.carregar(cena.aquecer); });
}

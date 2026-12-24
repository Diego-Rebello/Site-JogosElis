// tela.js — junta tudo: setas e mouse → escavadeira → areia → água → foto.
import * as THREE from 'three';
import { LARGURA, PROFUNDIDADE, alturaEm, criarAreia, escorrer, limitar, secar, volumeTotal } from './areia.js';
import { correr, criarAgua, nivelar } from './agua.js';
import { criarMaquina, mover } from './maquina.js';
import { centroDaCacamba, criarCaminhao, moverCaminhao } from './caminhao.js';
import { desfazerNova, esquecerAntes, guardar, recuperar, temAntes, trocarPorNova } from './guardar.js';
import { criarCoisas, moverCoisas } from './coisas.js';
import { comuns, criarLuz } from './cena/luz.js';
import { criarChao } from './cena/chao.js';
import { criarEscavadeira } from './cena/escavadeira-3d.js';
import { criarCaminhao3d } from './cena/caminhao-3d.js';
import { criarAchados } from './cena/achados-3d.js';
import { criarBrinquedos, criarQuintal } from './cena/quintal.js';
import { criarGraos } from './cena/graos.js';
import { criarLente } from './cena/lente.js';
import { criarSom } from './som.js';

const canvas = document.getElementById('caixa');
const PASSO = 1 / 60;
const parametros = new URLSearchParams(location.search);

function abrir() {
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
  if (!gl || !gl.getExtension('OES_texture_float_linear') || !gl.getExtension('EXT_color_buffer_float')) {
    document.getElementById('sem-3d').hidden = false;
    return;
  }
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const cena = new THREE.Scene();
  cena.background = new THREE.Color(0x3a4f1c);
  // Duas vistas: atrás da escavadeira (a de sempre) e a caixa inteira de cima. A escolha fica guardada.
  const CHAVE_VISTA = 'jogos-elis:escavadeira:vista';
  let atras = true;
  try { atras = localStorage.getItem(CHAVE_VISTA) !== 'cima'; } catch { /* sem gaveta */ }
  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 60);
  const areia = criarAreia(), agua = criarAgua(areia), m = criarMaquina(), coisas = criarCoisas(), caminhao = criarCaminhao(), som = criarSom();
  criarLuz(renderer, cena, 2048);
  const chao = criarChao(cena, areia, agua);
  const quintal = criarQuintal(cena, { tufos: 26000 });
  const brinquedos = criarBrinquedos(cena, coisas);
  const achados = criarAchados(cena, coisas);
  const escavadeira = criarEscavadeira(cena), caminhao3d = criarCaminhao3d(cena);
  const graos = criarGraos(cena, areia, agua, caminhao);
  const lente = criarLente(renderer, { amostras: 4, desfoque: true });

  // ------------------------------------------------------------------ tamanho e qualidade automática
  let nitidez = Math.min(window.devicePixelRatio || 1, 1.6);
  function medir() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(nitidez);
    renderer.setSize(w, h, false);
    const [pw, ph] = [Math.floor(w * nitidez), Math.floor(h * nitidez)];
    lente.tamanho(pw, ph);
    camera.aspect = w / h;
    camera.fov = atras ? 40 : 26;
    lente.fundo(atras ? 0.065 : 0.075);
    camera.updateProjectionMatrix();
    graos.escala(ph / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))));
  }
  window.addEventListener('resize', medir);
  medir();
  // Degraus de qualidade: desce se engasga; sobe de novo depois de um tempo liso, a não ser que o degrau já tenha falhado.
  const topo = nitidez;
  let lento = 0, liso = 0, media = 16, degrau = 0, piorDegrau = 0;
  function aplicar(novo) {
    degrau = novo; lento = 0; liso = 0; media = 16;
    lente.ligarDesfoque(degrau < 4);
    nitidez = Math.max(0.7, topo * [1, 0.8, 0.65, 0.5, 0.5][degrau]);
    medir();
  }
  function vigiar(ms) {
    if (ms > 250) return; // voltou de outra aba
    media += (ms - media) * 0.05;
    lento = media > 22 ? lento + ms : Math.max(0, lento - ms);
    liso = media < 18.5 ? liso + ms : 0;
    if (lento > 1800 && degrau < 4) { piorDegrau += 1; aplicar(degrau + 1); } else if (degrau > 0 && liso > 10000 * piorDegrau) aplicar(degrau - 1);
  }

  // ------------------------------------------------------------------ setas: andar. Mouse: o braço. Esquerdo cava, direito solta.
  const mando = { x: 0, z: 0, mira: false, cava: false, solta: false, anda: 0, gira: 0 };
  const rato = new THREE.Vector2(0, 0), raio = new THREE.Raycaster(), p = new THREE.Vector3(), lataria = new THREE.Box3();
  let toque = null; // um toque rapidinho pode acabar antes do próximo passo: fica guardado até alguém usar
  let piso = null; // apertado, o alvo fica na altura em que começou: o buraco afunda e a concha não foge atrás dele
  // Andando, o braço vai junto e larga o mouse. Quando o mouse mexe de novo, o braço continua de onde está
  // e volta aos poucos para debaixo dele, sem pular.
  const desvio = { x: 0, z: 0 };
  let ancora = null, xAntes = 0, yAntes = 0;

  // Atrás da máquina, o mouse mira por esta câmera, que nunca se atrasa: senão, a cada curva, o braço ficaria para trás.
  const olho = camera.clone();
  const base = { x: 0, y: 0.8, z: 0, rumo: 0 };
  let preso = null; // o alvo do mouse em relação à máquina { a, r }: andando, vai junto

  function noRaio() {
    raio.setFromCamera(rato, atras ? olho : camera);
    const { origin: o, direction: d } = raio.ray;
    // Anda pelo raio até entrar na areia. Fora da caixa, vale o plano dela.
    let t = (o.y - 1.6) / -d.y;
    for (let i = 0; i < 200; i += 1, t += 0.02) {
      p.copy(d).multiplyScalar(t).add(o);
      const fora = Math.abs(p.x) > LARGURA / 2 || Math.abs(p.z) > PROFUNDIDADE / 2;
      if (p.y <= (piso ?? (fora ? 0.75 : alturaEm(areia, p.x, p.z)))) break;
    }
  }
  function achar() {
    // Apontou para o caminhão, em qualquer parte: a concha vai ao meio da caçamba.
    if (piso === null && Math.hypot(desvio.x, desvio.z) < 0.3) {
      raio.setFromCamera(rato, atras ? olho : camera);
      lataria.min.set(caminhao.x - 0.62, caminhao.y, caminhao.z - 0.27); lataria.max.set(caminhao.x + 0.63, caminhao.y + 0.56, caminhao.z + 0.27);
      if (raio.ray.intersectBox(lataria, p)) { preso = null; Object.assign(mando, centroDaCacamba(caminhao)); return; }
    }
    noRaio();
    if (atras) {
      // De lado a lado, mas não para trás: o braço nunca vem para cima da câmera.
      const dx = p.x - m.x, dz = p.z - m.z, a = Math.atan2(Math.sin(Math.atan2(dx, dz) - m.frente), Math.cos(Math.atan2(dx, dz) - m.frente));
      const lado = Math.abs(a) > 2.6 ? Math.sign(m.mira?.a || a) : Math.sign(a);
      preso = { a: Math.min(Math.abs(a), 2) * lado, r: Math.hypot(dx, dz) };
      soltarNoMundo();
      return;
    }
    mando.x = limitar(p.x + desvio.x, -LARGURA / 2, LARGURA / 2);
    mando.z = limitar(p.z + desvio.z, -PROFUNDIDADE / 2, PROFUNDIDADE / 2);
  }
  function soltarNoMundo() {
    mando.x = limitar(m.x + Math.sin(m.frente + preso.a) * preso.r, -LARGURA / 2, LARGURA / 2);
    mando.z = limitar(m.z + Math.cos(m.frente + preso.a) * preso.r, -PROFUNDIDADE / 2, PROFUNDIDADE / 2);
  }
  const andando = () => mando.anda !== 0 || mando.gira !== 0;
  function seguir(e) {
    const anda = Math.hypot(e.clientX - xAntes, e.clientY - yAntes);
    xAntes = e.clientX; yAntes = e.clientY;
    rato.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2);
    if (atras) { mando.mira = true; return; }
    if (mando.mira) { const f = Math.exp(-anda / 220); desvio.x *= f; desvio.z *= f; return; }
    ancora ??= { x: e.clientX, y: e.clientY };
    if (Math.hypot(e.clientX - ancora.x, e.clientY - ancora.y) < 6) return; // a mão só tremeu
    noRaio();
    desvio.x = m.alvo.x - p.x; desvio.z = m.alvo.z - p.z;
    mando.mira = true;
  }
  /** Com a seta apertada, o braço fica preso à cabine até o mouse mexer de verdade. */
  function largarMouse() { if (mando.mira && !atras) { mando.mira = false; ancora = { x: xAntes, y: yAntes }; } }

  let bitSolta = 2, cavouEm = -9999;
  window.addEventListener('mousemove', (e) => { conferirBotoes(e); seguir(e); });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 1) return;
    e.preventDefault();
    som.ligar();
    seguir(e);
    // No Mac, Control + clique também é o botão direito.
    const cava = e.button === 0 && !e.ctrlKey;
    if (!cava) bitSolta = e.button === 2 ? 2 : 1;
    if (mando.mira) achar();
    piso = mando.mira && !(mando.x === centroDaCacamba(caminhao).x && mando.z === caminhao.z) ? p.y : alturaEm(areia, m.alvo.x, m.alvo.z);
    mando[cava ? 'cava' : 'solta'] = true;
    toque = { cava: mando.cava, solta: mando.solta };
  });
  function conferirBotoes(e) {
    if (mando.cava) cavouEm = performance.now();
    if (mando.cava && !(e.buttons & 1)) mando.cava = false;
    if (mando.solta && !(e.buttons & bitSolta)) mando.solta = false;
    if (!mando.cava && !mando.solta) piso = null;
  }
  window.addEventListener('mouseup', conferirBotoes);
  window.addEventListener('contextmenu', e => e.preventDefault());

  const teclas = new Set(), SETAS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  function lerSetas() {
    const t = nome => (teclas.has(nome) ? 1 : 0);
    mando.anda = t('ArrowUp') - t('ArrowDown');
    mando.gira = t('ArrowLeft') - t('ArrowRight');
  }
  window.addEventListener('keydown', (e) => { if (SETAS.includes(e.key)) { e.preventDefault(); som.ligar(); teclas.add(e.key); lerSetas(); } });
  window.addEventListener('keyup', (e) => { teclas.delete(e.key); lerSetas(); });
  const soltar = () => { teclas.clear(); lerSetas(); mando.cava = false; mando.solta = false; piso = null; };
  window.addEventListener('blur', soltar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { soltar(); som.parar(); } else som.ligar(); });
  const botaoSom = document.getElementById('som');
  botaoSom.setAttribute('aria-pressed', String(!som.mudo()));
  botaoSom.addEventListener('click', () => { som.ligar(); botaoSom.setAttribute('aria-pressed', String(!som.alternar())); botaoSom.blur(); });

  // ------------------------------------------------------------------ câmera: presa atrás da escavadeira, ou a caixa inteira. O mouse não mexe nela.
  const botaoVista = document.getElementById('vista');
  function trocarVista(nova) {
    atras = nova;
    Object.assign(mando, { mira: false }); preso = null; ancora = null; desvio.x = 0; desvio.z = 0;
    botaoVista.setAttribute('aria-pressed', String(atras));
    try { localStorage.setItem(CHAVE_VISTA, atras ? 'atras' : 'cima'); } catch { /* sem gaveta */ }
    medir(); filmar(0);
  }
  botaoVista.setAttribute('aria-pressed', String(atras));
  botaoVista.addEventListener('click', () => { trocarVista(!atras); botaoVista.blur(); });
  const DE_LADO = 0.24; // um tiquinho para o lado do motor: a cabine e o braço não tapam a concha
  /** Atrás e no alto: dá para ver a concha por cima da cabine. */
  function porAtras(cam, x, z, rumo) {
    const s = Math.sin(rumo), c = Math.cos(rumo), sl = Math.sin(rumo - DE_LADO), cl = Math.cos(rumo - DE_LADO), longe = Math.max(1, 1.45 / camera.aspect);
    cam.position.set(x - sl * 3.35 * longe, base.y + 3.35 * longe, z - cl * 3.35 * longe);
    cam.lookAt(x + s * 1.15, base.y, z + c * 1.15);
    cam.updateMatrixWorld();
  }
  const olha = new THREE.Vector3(0, 0.78, 0.2);
  function filmar(dt) {
    if (atras) {
      const ja = dt === 0, volta = Math.atan2(Math.sin(m.frente - base.rumo), Math.cos(m.frente - base.rumo));
      base.rumo += volta * (ja ? 1 : Math.min(1, dt * 7));
      base.x += (m.x - base.x) * (ja ? 1 : Math.min(1, dt * 12));
      base.z += (m.z - base.z) * (ja ? 1 : Math.min(1, dt * 12));
      base.y += (limitar(alturaEm(areia, m.x, m.z), 0.6, 1.6) + 0.05 - base.y) * (ja ? 1 : Math.min(1, dt * 1.6));
      porAtras(camera, base.x, base.z, base.rumo);
      olho.projectionMatrix.copy(camera.projectionMatrix); olho.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      porAtras(olho, m.x, m.z, m.frente);
      return;
    }
    const f = dt ? Math.min(1, dt * 2.2) : 1;
    olha.x += (m.x * 0.42 - olha.x) * f;
    olha.z += (0.33 + m.z * 0.24 - olha.z) * f;
    const distancia = 11.4 * Math.max(1, 1.5 / camera.aspect);
    camera.position.set(olha.x + 0.9 - olha.x * 0.12, olha.y + distancia * 0.62, olha.z + distancia * 0.78);
    camera.lookAt(olha);
    camera.updateMatrixWorld();
  }

  // ------------------------------------------------------------------ os desenhos que ensinam, um de cada vez: setas, mouse, botão que cava, botão que solta
  const naFoto = (c) => { p.set(c.x, 1, c.z).project(camera); return Math.abs(p.x) < 0.9 && Math.abs(p.y) < 0.9 && p.z < 1; };
  const mostra = document.getElementById('mostra');
  let ligouEm = 0, mexeu = 0;
  window.addEventListener('mousemove', (e) => { mexeu += Math.abs(e.movementX) + Math.abs(e.movementY); });
  function ensinar(tempo) {
    const licao = m.cavadas === 0 ? (m.rodou < 0.7 ? 'setas' : mexeu < 250 ? 'mexe' : 'cava') : m.despejadas === 0 && m.carga > 0 ? 'solta' : '';
    const mostrando = licao && tempo > 1.5 && (m.modo === 'passeia' || licao === 'cava');
    mostra.classList.toggle('atras', atras);
    mostra.hidden = !mostrando;
    if (!mostrando) return;
    if (mostra.dataset.licao !== licao) { mostra.dataset.licao = licao; ligouEm = tempo; }
    if (licao === 'setas') p.set(m.x + (atras ? Math.cos(base.rumo) * 0.75 : -0.75), 0.9, m.z + (atras ? -Math.sin(base.rumo) * 0.75 : 0.55)).project(camera);
    // Cheia e com o caminhão ao alcance: o mousezinho mostra o caminhão.
    else if (licao === 'solta' && caminhao.chamando && Math.hypot(caminhao.x - 0.2 - m.x, caminhao.z - m.z) < 1.75 && naFoto(caminhao)) p.set(caminhao.x - 0.35, caminhao.y + 0.55, caminhao.z).project(camera);
    else p.set(m.concha.x, m.alto, m.concha.z).project(camera);
    mostra.style.opacity = String(Math.min(1, (tempo - ligouEm) * 4));
    mostra.style.transform = `translate(${((p.x + 1) / 2) * window.innerWidth}px, ${((1 - p.y) / 2) * window.innerHeight}px)`;
  }

  // ------------------------------------------------------------------ guardar a caixa
  const estado = { areia, agua, m, caminhao, coisas };
  let guardando = true, aGuardar = 0;
  function guardarJa() {
    if (!guardando) return;
    graos.pousarTodos();
    guardar(estado);
    aGuardar = 0;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardarJa(); });
  window.addEventListener('pagehide', guardarJa);

  // Sair e recomeçar pedem segurar 1 s: um clique sem querer não apaga a brincadeira.
  function segurar(botao, fazer) {
    let espera = 0;
    botao.addEventListener('pointerdown', (e) => { if (e.button !== 0 || e.ctrlKey || performance.now() - cavouEm < 1200) return; botao.classList.add('enchendo'); espera = setTimeout(fazer, 900); });
    for (const nome of ['pointerup', 'pointerleave', 'pointercancel']) botao.addEventListener(nome, () => { clearTimeout(espera); botao.classList.remove('enchendo'); botao.blur(); });
    botao.addEventListener('click', (e) => { if (e.detail > 0) e.preventDefault(); else fazer(); }); // com o teclado, Enter faz direto
    botao.addEventListener('mouseup', () => botao.blur()); // senão a barra de espaço, depois, apagaria tudo
    botao.addEventListener('dragstart', e => e.preventDefault());
  }
  const casa = document.getElementById('casa');
  segurar(casa, () => { location.href = casa.href; });
  segurar(document.getElementById('nova'), () => { guardarJa(); guardando = false; trocarPorNova(); location.reload(); });
  // Trocou sem querer? A seta traz a caixa de antes, até ele começar a brincar na nova.
  const desfaz = document.getElementById('desfaz');
  desfaz.hidden = !temAntes();
  desfaz.addEventListener('click', () => { guardando = false; desfazerNova(); location.reload(); });

  // ------------------------------------------------------------------ laço
  let tempo = 0, sobra = 0, antes = performance.now(), noAr = 0, foco = 9, quadros = 0;
  const topoDoCastelo = quintal.haste.position.y - alturaEm(areia, quintal.haste.position.x, quintal.haste.position.z);
  recuperar(estado); // depois da linha de cima: a altura da bandeira é medida no castelo inteiro
  function passo() {
    tempo += PASSO;
    if (andando()) largarMouse();
    if (atras && mando.mira && preso) soltarNoMundo();
    mover(m, areia, toque ? { ...mando, ...toque } : mando, PASSO, v => graos.despejar({ ...m.boca, rumo: m.giro, largura: 0.27, umidade: m.umidade, joga: 0 }, v), caminhao);
    toque = null;
    if (m.carga > 0 && m.sobre) caminhao.umidade = m.umidade;
    for (const que of moverCaminhao(caminhao, areia, m, PASSO, (v, onde) => graos.despejar({ ...onde, rumo: -Math.PI / 2, largura: 0.4, umidade: caminhao.umidade, joga: 0.35 }, v))) som.acontecer(que);
    if (m.cavou > 0) graos.rasgar(m, m.esforco);
    escorrer(areia);
    secar(areia, PASSO);
    correr(agua, areia, PASSO);
    noAr = graos.mover(PASSO);
    for (const que of moverCoisas(coisas, areia, agua, m, PASSO, tempo, caminhao)) som.acontecer(que);
    aGuardar += PASSO;
    if (aGuardar > 8 && noAr === 0 && m.modo === 'passeia' && !andando()) guardarJa();
  }
  function desenhar(dt) {
    comuns.uTempo.value = tempo;
    filmar(dt);
    if (mando.mira) achar();
    canvas.classList.toggle('longe', m.longe);
    escavadeira.mover(m, areia, dt || PASSO, tempo);
    caminhao3d.mover(caminhao, areia, dt || PASSO, tempo);
    const h = quintal.haste.position;
    h.y += (alturaEm(areia, h.x, h.z) + topoDoCastelo - h.y) * 0.2;
    quintal.mover(tempo, agua.mangueira);
    brinquedos();
    achados.mover(areia, dt || PASSO, tempo);
    nivelar(agua);
    chao.atualizar();
    chao.mira.set(m.anel.x, m.anel.z, 0.2, limitar(chao.mira.w + (m.modo === 'passeia' ? 0.04 : -0.08), 0, 1));
    ensinar(tempo);
    if (!desfaz.hidden && m.cavadas >= 3) { desfaz.hidden = true; esquecerAntes(); }
    // O caminhão chamou, ou está virando: a lente vai até ele e volta.
    const nele = (caminhao.chamando > 0 && caminhao.chamando < 1.6) || caminhao.estado === 'vira';
    if (nele && m.modo === 'passeia' && naFoto(caminhao)) p.set(caminhao.x, 0.9, caminhao.z); else p.set((m.x + m.concha.x) / 2, 0.9, (m.z + m.concha.z) / 2);
    const alvoFoco = camera.position.distanceTo(p);
    foco += (alvoFoco - foco) * (dt ? Math.min(1, dt * 3) : 1);
    renderer.info.autoReset = false;
    renderer.info.reset();
    lente.desenhar(cena, camera, foco, tempo);
    som.mover({ anda: Math.max(Math.abs(m.velocidade), Math.abs(m.guinada) * 0.45, Math.abs(caminhao.velocidade) * 0.8, caminhao.estado === 'vira' ? 0.5 : 0), gira: Math.abs(m.giroV) + Math.abs(m.rV), esforco: m.esforco, cai: Math.min(1, noAr / 250), correnteza: agua.mangueira });
  }
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const ms = agora - antes;
    antes = agora;
    if (document.hidden) return;
    if (parametros.has('controlado')) return;
    vigiar(ms);
    const dt = limitar(ms / 1000, 0, 0.05);
    sobra += dt;
    while (sobra >= PASSO) { passo(); sobra -= PASSO; }
    desenhar(dt);
    quadros += 1;
    if (quadros === 2) canvas.classList.add('pronta');
  }
  for (let i = 0; i < 40; i += 1) passo(); // assenta tudo antes da primeira foto
  filmar(0);
  requestAnimationFrame(quadro);

  if (import.meta.env.DEV) {
    window.__caixa = {
      m, caminhao, areia, agua, coisas, camera, guardarJa, renderer, cena, mando,
      volume: () => volumeTotal(areia) + m.carga + caminhao.carga + graos.volumeNoAr(),
      /** Custo de um quadro em ms: a conta (areia, água) e o desenho, esperando a placa terminar. */
      custo(n = 40) {
        const px = new Uint8Array(4), fim = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), contas = [], desenhos = [];
        for (let i = 0; i < n; i += 1) { const a = performance.now(); passo(); const b = performance.now(); desenhar(PASSO); fim(); contas.push(b - a); desenhos.push(performance.now() - b); }
        const meio = v => +v.sort((a, b) => a - b)[n >> 1].toFixed(1);
        return { contas: meio(contas), desenho: meio(desenhos) };
      },
      vista: trocarVista, aplicar, nitidez: () => nitidez, media: () => media,
      /** Com ?controlado: avança o jogo na mão. `botao`: '', 'cava' ou 'solta'; x nulo deixa o braço como está. */
      avancar(segundos, x = null, z = null, botao = '', anda = 0, gira = 0) {
        preso = null;
        Object.assign(mando, { mira: x !== null, x, z, cava: botao === 'cava', solta: botao === 'solta', anda, gira });
        for (let t = 0; t < segundos; t += PASSO) { passo(); filmar(PASSO); }
        mando.mira = false;
        desenhar(PASSO); foco = camera.position.distanceTo(p.set((m.x + m.concha.x) / 2, 0.9, (m.z + m.concha.z) / 2)); desenhar(PASSO);
        canvas.classList.add('pronta');
      },
    };
  }
}

abrir();

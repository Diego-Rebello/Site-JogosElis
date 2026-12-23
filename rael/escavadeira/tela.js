// tela.js — junta tudo: mouse → escavadeira → areia → água → foto.
import * as THREE from 'three';
import { LARGURA, PROFUNDIDADE, alturaEm, criarAreia, escorrer, limitar, secar, volumeTotal } from './areia.js';
import { correr, criarAgua } from './agua.js';
import { criarMaquina, mover } from './maquina.js';
import { centroDaCacamba, criarCaminhao, moverCaminhao } from './caminhao.js';
import { desfazerNova, esquecerAntes, guardar, recuperar, temAntes, trocarPorNova } from './guardar.js';
import { criarCoisas, moverCoisas } from './coisas.js';
import { comuns, criarLuz } from './cena/luz.js';
import { criarChao } from './cena/chao.js';
import { criarEscavadeira } from './cena/escavadeira-3d.js';
import { criarCaminhao3d } from './cena/caminhao-3d.js';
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
  const camera = new THREE.PerspectiveCamera(26, 1, 0.5, 40);
  const areia = criarAreia(), agua = criarAgua(areia), m = criarMaquina(), coisas = criarCoisas(), caminhao = criarCaminhao(), som = criarSom();
  criarLuz(renderer, cena, 2048);
  const chao = criarChao(cena, areia, agua);
  const quintal = criarQuintal(cena, { tufos: 15000 });
  const brinquedos = criarBrinquedos(cena, coisas);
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

  // ------------------------------------------------------------------ o mouse, levado para a areia
  const ponta = { x: 0.8, z: 0.7, apertado: false };
  const rato = new THREE.Vector2(0.15, -0.1), raio = new THREE.Raycaster(), p = new THREE.Vector3();
  let mexeu = false;
  const lataria = new THREE.Box3();
  let toque = null; // um toque rapidinho pode acabar antes do próximo passo: fica guardado até alguém usar
  let piso = null; // apertado, o alvo fica na altura em que começou: o buraco afunda e a concha não foge atrás dele
  function achar() {
    raio.setFromCamera(rato, camera);
    // Apontou para o caminhão, em qualquer parte: a concha vai ao meio da caçamba.
    if (piso === null) {
      lataria.min.set(caminhao.x - 0.62, caminhao.y, caminhao.z - 0.27); lataria.max.set(caminhao.x + 0.63, caminhao.y + 0.56, caminhao.z + 0.27);
      if (raio.ray.intersectBox(lataria, p)) { Object.assign(ponta, centroDaCacamba(caminhao)); return; }
    }
    const { origin: o, direction: d } = raio.ray;
    // Anda pelo raio até entrar na areia. Fora da caixa, vale o plano dela.
    let t = (o.y - 1.6) / -d.y;
    for (let i = 0; i < 200; i += 1, t += 0.02) {
      p.copy(d).multiplyScalar(t).add(o);
      const fora = Math.abs(p.x) > LARGURA / 2 || Math.abs(p.z) > PROFUNDIDADE / 2;
      if (p.y <= (piso ?? (fora ? 0.75 : alturaEm(areia, p.x, p.z)))) break;
    }
    ponta.x = limitar(p.x, -LARGURA / 2, LARGURA / 2);
    ponta.z = limitar(p.z, -PROFUNDIDADE / 2, PROFUNDIDADE / 2);
  }
  const seguir = (e) => { rato.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2); mexeu = true; };
  canvas.addEventListener('pointermove', seguir);
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    seguir(e); som.ligar();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* o ponteiro já saiu */ }
    achar();
    piso = p.y;
    ponta.apertado = true;
    toque = { x: ponta.x, z: ponta.z, apertado: true };
  });
  const soltar = () => { ponta.apertado = false; piso = null; };
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);
  window.addEventListener('blur', soltar);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { soltar(); som.parar(); } else som.ligar(); });
  const botaoSom = document.getElementById('som');
  botaoSom.setAttribute('aria-pressed', String(!som.mudo()));
  botaoSom.addEventListener('click', () => { som.ligar(); botaoSom.setAttribute('aria-pressed', String(!som.alternar())); botaoSom.blur(); });

  // ------------------------------------------------------------------ câmera
  // Quem move a câmera é só o mouse perto da borda. Ela não segue a máquina: senão o chão anda debaixo do mouse
  // parado e a concha cava onde ele não pediu. Apertado, só anda se ele encostar bem na borda.
  const olha = new THREE.Vector3(0, 0.78, 0.2);
  function filmar(dt) {
    if (mexeu && dt) {
      const borda = ponta.apertado ? 0.88 : 0.62;
      const puxa = v => Math.sign(v) * limitar((Math.abs(v) - borda) / (1 - borda), 0, 1);
      olha.x = limitar(olha.x + puxa(rato.x) * dt * 1.5, -1.5, 1.5);
      olha.z = limitar(olha.z - puxa(rato.y) * dt * 1.2, -0.75, 0.75);
    }
    const distancia = 9.4 * Math.max(1, 1.5 / camera.aspect);
    camera.position.set(olha.x + 0.9 - olha.x * 0.12, olha.y + distancia * 0.62, olha.z + distancia * 0.78);
    camera.lookAt(olha);
    camera.updateMatrixWorld();
  }

  // ------------------------------------------------------------------ o mouse desenhado que ensina: a 1.ª cavada e a 1.ª vez de despejar
  const mostra = document.getElementById('mostra');
  function ensinar(tempo) {
    const falta = m.cavadas === 0 || (m.despejadas === 0 && m.modo === 'passeia');
    mostra.hidden = !falta || tempo < 1.5;
    if (!falta) return;
    // Cheia pela primeira vez: o mousezinho mostra o caminhão.
    if (caminhao.chamando) p.set(caminhao.x - 0.35, caminhao.y + 0.55, caminhao.z).project(camera);
    else p.set(m.concha.x, m.alto, m.concha.z).project(camera);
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
    botao.addEventListener('pointerdown', () => { botao.classList.add('enchendo'); espera = setTimeout(fazer, 900); });
    for (const nome of ['pointerup', 'pointerleave', 'pointercancel']) botao.addEventListener(nome, () => { clearTimeout(espera); botao.classList.remove('enchendo'); });
    botao.addEventListener('click', (e) => { if (e.detail > 0) e.preventDefault(); else fazer(); }); // com o teclado, Enter faz direto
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
    mover(m, areia, toque ?? ponta, PASSO, v => graos.despejar({ ...m.boca, rumo: m.giro, largura: 0.27, umidade: m.umidade, joga: 0 }, v), caminhao);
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
    if (aGuardar > 8 && noAr === 0 && m.modo === 'passeia' && !ponta.apertado) guardarJa();
  }
  function desenhar(dt) {
    comuns.uTempo.value = tempo;
    filmar(dt);
    if (mexeu) achar();
    escavadeira.mover(m, areia, dt || PASSO, tempo);
    caminhao3d.mover(caminhao, areia, dt || PASSO, tempo);
    const h = quintal.haste.position;
    h.y += (alturaEm(areia, h.x, h.z) + topoDoCastelo - h.y) * 0.2;
    quintal.mover(tempo, agua.mangueira);
    brinquedos();
    chao.atualizar();
    chao.mira.set(ponta.x, ponta.z, 0.2, limitar(chao.mira.w + (m.modo === 'passeia' ? 0.04 : -0.08), 0, 1));
    ensinar(tempo);
    if (!desfaz.hidden && m.cavadas >= 3) { desfaz.hidden = true; esquecerAntes(); }
    // O caminhão chamou, ou está virando: a lente vai até ele e volta.
    const nele = (caminhao.chamando > 0 && caminhao.chamando < 1.6) || caminhao.estado === 'vira';
    if (nele && m.modo === 'passeia') p.set(caminhao.x, 0.9, caminhao.z); else p.set((m.x + m.concha.x) / 2, 0.9, (m.z + m.concha.z) / 2);
    const alvoFoco = camera.position.distanceTo(p);
    foco += (alvoFoco - foco) * (dt ? Math.min(1, dt * 3) : 1);
    renderer.info.autoReset = false;
    renderer.info.reset();
    lente.desenhar(cena, camera, foco, tempo);
    som.mover({ anda: Math.max(Math.abs(m.velocidade), Math.abs(caminhao.velocidade) * 0.8, caminhao.estado === 'vira' ? 0.5 : 0), gira: Math.abs(m.giroV) + Math.abs(m.rV), esforco: m.esforco, cai: Math.min(1, noAr / 250), correnteza: agua.mangueira });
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
      m, caminhao, areia, agua, coisas, camera, guardarJa, renderer, cena, ponta,
      volume: () => volumeTotal(areia) + m.carga + caminhao.carga + graos.volumeNoAr(),
      /** Custo de um quadro em ms: a conta (areia, água) e o desenho, esperando a placa terminar. */
      custo(n = 40) {
        const px = new Uint8Array(4), fim = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), contas = [], desenhos = [];
        for (let i = 0; i < n; i += 1) { const a = performance.now(); passo(); const b = performance.now(); desenhar(PASSO); fim(); contas.push(b - a); desenhos.push(performance.now() - b); }
        const meio = v => +v.sort((a, b) => a - b)[n >> 1].toFixed(1);
        return { contas: meio(contas), desenho: meio(desenhos) };
      },
      aplicar, nitidez: () => nitidez, media: () => media,
      /** Com ?controlado: avança o jogo na mão, com o alvo em coordenadas da areia. */
      avancar(segundos, x, z, apertado) {
        for (let t = 0; t < segundos; t += PASSO) { ponta.x = x; ponta.z = z; ponta.apertado = apertado; passo(); p.set(x, alturaEm(areia, x, z), z).project(camera); rato.set(p.x, p.y); mexeu = true; filmar(PASSO); }
        mexeu = false;
        desenhar(PASSO); foco = camera.position.distanceTo(p.set((m.x + m.concha.x) / 2, 0.9, (m.z + m.concha.z) / 2)); desenhar(PASSO);
        canvas.classList.add('pronta');
      },
    };
  }
}

abrir();

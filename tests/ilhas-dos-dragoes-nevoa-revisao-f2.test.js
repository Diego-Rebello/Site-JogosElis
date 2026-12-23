// Revisão da Fase 2: a ilha inteira pela CENA (`criarCenaDoAlem` + `passo`), que é por onde o jogo passa.
// Os robôs da N2A–N2F chamavam só as funções puras, com o filhote posto à mão ao lado da manada: não viram que a
// cena o refazia a cada quadro e que a fase não terminava.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { criarCamera, giroParaLivrar } from '../Games/ilhas-dos-dragoes/cena/camera.js';
import { acaoPerto, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras, inclinacao } from '../Games/ilhas-dos-dragoes/mundo.js';
import { circuloNaFaixa, obstaculosPerto } from '../Games/ilhas-dos-dragoes/obstaculos.js';
import { textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  LUGARES_PEGADAS: L, LUGAR_NA_MANADA, PECAS_DO_ACAMPAMENTO: A, FALAS_FASE2,
  acenderFarolPegadas, atualizarBichosPegadas, conversarComFolhaNoVale, criarBichosPegadas, criarCenaDoAlem,
  criarFilhotePegadas, atualizarFilhotePegadas, ilhaDasPegadas, iniciarSeguimentoFilhote, passoAtualRegua,
  pegarRamoPegadas, soltarFujaoPegadas, tentarPassoRegua, trilhasDoNivel, opcoesDono, pistaDaFase2, dicaDaRegua,
} = pedacoAlem;

const DT = 0.1;
const pegadas = estado => estado.alem.ilhas.pegadas;
const naEtapa = (etapa, extra = {}, resto = {}) => {
  const estado = criarFixtureAlem({
    alem: criarAlem('pegadas', { ilhas: { pegadas: { etapa, feitos: [], dados: {}, ...extra } } }),
    posicao: { x: L.filhote.x, y: 6, z: L.filhote.z, modo: 'chao' },
    ...resto,
  });
  definirIlhasExtras([ilhaDasPegadas()]);
  return estado;
};
/** Um quadro como o do tela.js: `passo` (com a tecla W, se ela anda) e depois a cena, que devolve o estado. */
function criarMundo(inicial) {
  const cena = new THREE.Scene();
  const alem = criarCenaDoAlem(cena, { folha: 2 });
  const mundo = { estado: inicial, alem, cena, t: 0, eventos: [] };
  mundo.quadro = (alvo = null) => {
    if (alvo) {
      const p = mundo.estado.posicao;
      const direcao = ((Math.atan2(alvo.x - p.x, -(alvo.z - p.z)) * 180) / Math.PI + 360) % 360;
      mundo.estado = { ...mundo.estado, posicao: { ...p, direcao } };
    }
    mundo.t += DT;
    mundo.estado = passo(mundo.estado, alvo ? { frente: true } : {}, DT).estado;
    alem.atualizar(mundo.t, mundo.estado, {
      dt: DT,
      posCam: mundo.estado.posicao,
      aoAtualizarEstado: (novo, evs) => { mundo.estado = novo; mundo.eventos.push(...evs); },
    });
  };
  return mundo;
}

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('a ilha inteira pela cena', () => {
  it.each(['passeio', 'aventura', 'desafio'])('do dragão-folha à última conversa, com o filhote andando de verdade (%s)', (nivel) => {
    const m = criarMundo(naEtapa('amigo', {}, { nivel, posicao: { x: A.pouso.x, y: 3, z: A.pouso.z, modo: 'chao' } }));
    m.quadro();
    const filhote = m.cena.getObjectByName('alem-filhote-pescocudinho');
    const amigo = m.cena.getObjectByName('alem-dragao-folha');
    expect(filhote.visible).toBe(false);

    m.estado = conversarComFolhaNoVale(m.estado).estado;
    for (let i = 0; i < 30; i += 1) m.quadro();
    expect(amigo.position.y).toBeGreaterThan(8); // no meio do voo, e não sumido na frente dela
    for (let i = 0; i < 60; i += 1) m.quadro();
    expect(Math.hypot(amigo.position.x - L.posto.x, amigo.position.z - L.posto.z)).toBeLessThan(0.1);

    for (const t of trilhasDoNivel(nivel)) {
      for (const [p, r] of [['ler', t.pegadaCm], ['conta', t.pernaCm], ['dono', t.donoId]]) {
        if (passoAtualRegua(m.estado, t.id) === p) m.estado = tentarPassoRegua(m.estado, t.id, p, r).estado;
      }
    }
    expect(pegadas(m.estado).etapa).toBe('filhote');

    m.estado = { ...m.estado, posicao: { ...m.estado.posicao, x: L.filhote.x - 4, z: L.filhote.z + 3 } };
    m.quadro();
    expect(filhote.visible).toBe(true);
    expect(acaoPerto(m.estado)?.tipo).toBe('alem-filhote');
    m.estado = iniciarSeguimentoFilhote(m.estado).estado;

    let antes = filhote.position.clone();
    const andou = (metros) => {
      const d = Math.hypot(filhote.position.x - antes.x, filhote.position.z - antes.z);
      expect(d).toBeLessThanOrEqual(metros);
      antes = filhote.position.clone();
    };
    for (const [x, z] of [[1256, 66], [1267, 79], [1274, 86], [1297, 85], [1318, 81], [1320, 66], [1328, 56]]) {
      for (let i = 0; i < 400 && pegadas(m.estado).etapa === 'filhote'; i += 1) {
        const p = m.estado.posicao;
        if (Math.hypot(x - p.x, z - p.z) < 3) break;
        // ela espera quando ele fica para trás, como uma criança faz
        const longe = Math.hypot(filhote.position.x - p.x, filhote.position.z - p.z) > 14;
        m.quadro(longe ? null : { x, z });
        andou(0.75); // no máximo 7 m/s: nada de teletransporte
      }
    }
    for (let i = 0; i < 100 && pegadas(m.estado).etapa === 'filhote'; i += 1) { m.quadro(); andou(0.75); }
    expect(pegadas(m.estado).etapa).toBe('fujao');
    expect(m.eventos.some(e => e.tipo === 'chamadoManada' && e.pos)).toBe(true);
    for (let i = 0; i < 80; i += 1) { m.quadro(); andou(0.75); }
    expect(Math.hypot(filhote.position.x - LUGAR_NA_MANADA.x, filhote.position.z - LUGAR_NA_MANADA.z)).toBeLessThan(1);

    m.estado = soltarFujaoPegadas(m.estado).estado;
    m.quadro();
    expect(m.cena.getObjectByName('alem-fujao-brasa').visible).toBe(true);
    m.estado = acenderFarolPegadas(m.estado).estado;
    m.estado = pegarRamoPegadas(m.estado).estado;
    for (const [p, r] of [['ler', 4], ['conta', 16], ['dono', 'nenhum']]) {
      if (passoAtualRegua(m.estado, 'pegadona') === p) m.estado = tentarPassoRegua(m.estado, 'pegadona', p, r).estado;
    }
    m.estado = conversarComFolhaNoVale(m.estado).estado;
    m.quadro();
    expect(pegadas(m.estado).etapa).toBe('fim');
    expect(m.estado.alem.etapa).toBe('duas-ilhas');
    expect(m.cena.getObjectByName('alem-fujao-brasa').visible).toBe(true); // ele não some quando a ilha acaba
  }, 20000);

  it('sem quem receba o estado (a travessia), a cena não anda a história', () => {
    const m = criarMundo(naEtapa('filhote', { dados: { filhote: { x: L.manada.x - 12, z: L.manada.z, seguindo: true } } }));
    const antes = m.estado;
    m.alem.atualizar(1, m.estado, { dt: DT });
    expect(m.estado).toBe(antes);
    expect(m.eventos).toEqual([]);
  });
});

describe('a história não trava', () => {
  it('trocar para o Passeio com a fina e a redonda medidas segue para o filhote', () => {
    const estado = naEtapa('trilhas', { feitos: ['fina', 'redonda'] }, { nivel: 'passeio' });
    const r = passo(estado, {}, DT);
    expect(pegadas(r.estado).etapa).toBe('filhote');
  });

  it('medir as trilhas antes de falar com o dragão-folha também não trava', () => {
    let estado = naEtapa('amigo', {}, { nivel: 'aventura' });
    for (const t of trilhasDoNivel('aventura')) {
      for (const [p, r] of [['ler', t.pegadaCm], ['conta', t.pernaCm], ['dono', t.donoId]]) estado = tentarPassoRegua(estado, t.id, p, r).estado;
    }
    estado = conversarComFolhaNoVale(estado).estado;
    expect(pegadas(passo(estado, {}, DT).estado).etapa).toBe('filhote');
  });

  it('no Passeio, a pegada de 4 m também vai direto para o dono', () => {
    expect(passoAtualRegua(naEtapa('pegadona', {}, { nivel: 'passeio' }), 'pegadona')).toBe('dono');
    expect(opcoesDono('pegadona', 'passeio')).toHaveLength(1);
  });

  it('com a pegada de 4 m medida, o E ao lado dela pega o ramo', () => {
    const posicao = { x: L.pegadona.x + 2, y: 7.2, z: L.pegadona.z + 1, modo: 'chao' };
    const em = feitos => naEtapa('pegadona', { feitos }, { posicao });
    const comFarol = e => ({ ...e, alem: { ...e.alem, farois: ['pegadas'] } });
    expect(acaoPerto(comFarol(em([])))?.tipo).toBe('alem-pegadona');
    expect(acaoPerto(comFarol(em(['pegadona'])))?.tipo).toBe('alem-ramo');
  });

  it('com a história já no fujão, o filhote salvo sem lugar aparece com a manada', () => {
    const f = criarFilhotePegadas(naEtapa('fujao'));
    expect([f.x, f.z]).toEqual([LUGAR_NA_MANADA.x, LUGAR_NA_MANADA.z]);
  });
});

describe('o filhote perdido', () => {
  it('na margem do rio fundo ele para, avisa e volta andando ao último lugar bom', () => {
    // ela voa baixo por cima do rio, em linha reta para a manada
    let estado = naEtapa('filhote', { dados: { filhote: { x: L.filhote.x, z: L.filhote.z, seguindo: true } } });
    const f = criarFilhotePegadas(estado);
    const eventos = [];
    let antes = { x: f.x, z: f.z };
    for (let i = 0; i < 400; i += 1) {
      const x = Math.min(1290, L.filhote.x + i * 0.4);
      estado = { ...estado, posicao: { ...estado.posicao, x, z: 46, y: 9, modo: 'voo' } };
      const r = atualizarFilhotePegadas(f, estado, DT);
      estado = r.estado;
      eventos.push(...r.eventos);
      expect(alturaDoTerreno(f.x, f.z)).toBeGreaterThanOrEqual(-1.2);
      expect(Math.hypot(f.x - antes.x, f.z - antes.z)).toBeLessThanOrEqual(0.55);
      antes = { x: f.x, z: f.z };
    }
    expect(pegadas(estado).etapa).toBe('filhote');
    expect(eventos.filter(e => e.texto === FALAS_FASE2.rioFundo || e.texto === FALAS_FASE2.filhoteEsperando).length).toBeGreaterThan(0);
  });

  it('recarregar no meio do caminho devolve o filhote onde ele estava', () => {
    const estado = naEtapa('filhote', { dados: { filhote: { x: 1290, z: 86, seguindo: true } } });
    const f = criarFilhotePegadas(carregar(serializar(estado)).estado);
    expect([f.x, f.z]).toEqual([1290, 86]);
  });
});

describe('os bichos do vale', () => {
  it.each([
    ['longe', { x: 1100, z: 20 }],
    ['no meio dos três-dedos', { x: L.trilhaGordinha.donoX - 4, z: L.trilhaGordinha.donoZ - 6 }],
    ['ao lado do caçador', { x: L.trilhaFina.donoX + 6, z: L.trilhaFina.donoZ + 4 }],
  ])('2.000 passos conferidos um a um: nada de encosta, rio, árvore ou outro bicho (ela %s)', (_nome, onde) => {
    const bichos = criarBichosPegadas();
    const estado = naEtapa('trilhas', {}, { posicao: { ...onde, y: 7, modo: 'chao' } });
    const doChao = bichos.filter(b => b.tipo !== 'pterossauro');
    const problemas = [];
    let andaram = 0;
    for (let i = 0; i < 2000; i += 1) {
      const antes = doChao.map(b => [b.x, b.z]);
      atualizarBichosPegadas(bichos, estado, 0.05);
      doChao.forEach((b, k) => {
        const d = Math.hypot(b.x - antes[k][0], b.z - antes[k][1]);
        andaram += d;
        const h = alturaDoTerreno(b.x, b.z);
        if (d > 0.4) problemas.push(`${b.id} pulou ${d.toFixed(2)} m`);
        if (h < -0.95 || inclinacao(b.x, b.z) > 0.56) problemas.push(`${b.id} em lugar ruim, passo ${i}`);
        if (Math.abs(b.y - Math.max(b.y < 0 ? -1 : 0, h)) > 0.05) problemas.push(`${b.id} fora do chão, passo ${i}`);
        for (const o of obstaculosPerto(b.x, b.z)) {
          const c = circuloNaFaixa(o, h, h + 2);
          if (c && Math.hypot(b.x - c.x, b.z - c.z) < c.raio + b.raio - 0.01) problemas.push(`${b.id} dentro de obstáculo, passo ${i}`);
        }
        for (const o of doChao) {
          if (o !== b && Math.hypot(b.x - o.x, b.z - o.z) < b.raio + o.raio - 0.01) problemas.push(`${b.id} em cima de ${o.id}, passo ${i}`);
        }
      });
      const p = bichos.find(b => b.tipo === 'pterossauro');
      if (p.y < alturaDoTerreno(p.x, p.z) + 5) problemas.push(`pterossauro dentro do vulcão, passo ${i}`);
    }
    expect(problemas.slice(0, 5)).toEqual([]);
    expect(andaram).toBeGreaterThan(20); // e não ficam de estátua
  }, 20000);

  it('o caçador só pega a régua depois que ela tem uma, e devolve em 5 s', () => {
    const posicao = { x: L.trilhaFina.donoX + 2, y: 7, z: L.trilhaFina.donoZ, modo: 'chao' };
    const cacador = bs => bs.find(b => b.tipo === 'cacador');
    const semRegua = criarBichosPegadas();
    for (let i = 0; i < 50; i += 1) atualizarBichosPegadas(semRegua, naEtapa('amigo', {}, { posicao }), DT);
    expect(cacador(semRegua).estadoRegua).toBe('quieto');

    const bichos = criarBichosPegadas();
    const estado = naEtapa('trilhas', {}, { posicao });
    let comEle = 0;
    for (let i = 0; i < 100; i += 1) {
      atualizarBichosPegadas(bichos, estado, DT);
      if (cacador(bichos).temRegua || cacador(bichos).reguaNoChao) comEle += DT;
    }
    expect(comEle).toBeGreaterThan(1);
    expect(comEle).toBeLessThanOrEqual(5.2);
  });
});

describe('as falas e as dicas', () => {
  const todosOsEventos = (estado) => {
    const aceso = { ...estado, alem: { ...estado.alem, farois: ['pegadas'] } };
    const em = etapa => ({ ...estado, alem: { ...estado.alem, ilhas: { pegadas: { ...pegadas(estado), etapa } } } });
    return [
      conversarComFolhaNoVale(em('amigo')), conversarComFolhaNoVale(em('trilhas')), conversarComFolhaNoVale(em('fim')),
      iniciarSeguimentoFilhote(em('filhote')), soltarFujaoPegadas(em('fujao')), acenderFarolPegadas(em('farol')), pegarRamoPegadas(aceso),
    ].flatMap(r => r.eventos);
  };

  it('quem fala tem nome e figura (com um texto solto, a caixa dizia “undefined:”)', () => {
    const falas = todosOsEventos(naEtapa('amigo')).filter(e => e.falante !== undefined);
    expect(falas.length).toBeGreaterThan(5);
    for (const { falante } of falas) {
      expect(falante.nome.length).toBeGreaterThan(0);
      expect(falante.figura.length).toBeGreaterThan(0);
    }
  });

  it('as pistas dizem o rumo por extenso, e não a letra da bússola', () => {
    for (const etapa of ['trilhas', 'filhote']) {
      const { onde } = textoDaPista('alem', { ...naEtapa(etapa), posicao: { x: 1094, y: 3, z: 20, modo: 'chao' } }, 'aventura');
      expect(onde).toMatch(/^Vá para o (norte|sul|leste|oeste|nordeste|noroeste|sudeste|sudoeste): \d+ metros, quadrado \w\d\.$/);
    }
  });

  it('a redonda e a de 4 m não têm dedo do meio', () => {
    for (const id of ['redonda', 'pegadona']) {
      for (let i = 1; i <= 6; i += 1) expect(dicaDaRegua(id, 'ler', i)).not.toMatch(/dedo do meio/);
    }
  });

  it('no meio do caminho, o dragão-folha repete a pista da vez', () => {
    const estado = naEtapa('fujao');
    expect(conversarComFolhaNoVale(estado).fala).toBe(pistaDaFase2(estado).texto);
  });
});

describe('a câmera e o farol', () => {
  const torre = { x: 0, z: 0, raio: 5.4, topo: 27 };

  it('gira o mínimo em volta dela até a torre sair da frente, e não mexe quando já está livre', () => {
    const dragao = { x: 12, y: 7, z: 0 };
    expect(giroParaLivrar(dragao, { x: 20, y: 10, z: 0 }, torre)).toBe(0);
    const giro = giroParaLivrar(dragao, { x: 4, y: 10, z: 0 }, torre);
    expect(giro).not.toBe(0);
    expect(Math.abs(giro)).toBeLessThan(Math.PI / 2);
    expect(giroParaLivrar(dragao, { x: 4, y: 40, z: 0 }, { ...torre, topo: 5 })).toBe(0); // por cima, tudo bem
  });

  it('dando a volta no farol a pé, a câmera nunca entra na torre', () => {
    const estado = naEtapa('pegadona');
    const { colunasDaCamera } = criarCenaDoAlem(new THREE.Scene(), { folha: 2 });
    expect(colunasDaCamera).toHaveLength(3);
    const [c] = colunasDaCamera;
    const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 3000);
    const controle = criarCamera(camera, null);
    controle.definirColunas(colunasDaCamera);
    for (const raio of [7, 9, 13]) {
      for (const olhar of [0, 90, 180, 270]) { // de costas, de lado e de frente para a torre
        for (let i = 0; i < 240; i += 1) {
          const a = (i / 240) * Math.PI * 2;
          const p = { x: c.x + Math.cos(a) * raio, z: c.z + Math.sin(a) * raio, y: 7.4, modo: 'chao', velocidade: 5, direcao: (i * 1.5 + olhar) % 360 };
          const agora = { ...estado, posicao: { ...estado.posicao, ...p } };
          if (i === 0) controle.posicionarImediato(agora);
          else controle.atualizar(agora, 0.05);
          expect(Math.hypot(camera.position.x - c.x, camera.position.z - c.z)).toBeGreaterThan(5);
        }
      }
    }
  });
});

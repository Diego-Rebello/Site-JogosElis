// Fixture e robôs da Parte 3 (etapas 3C a 3G): voam e andam com o passo() de verdade, como a Elis.
import { AMIGOS_IDS } from '../../Games/ilhas-dos-dragoes/amigos.js';
import { ESTRELAS_DO_MUNDO } from '../../Games/ilhas-dos-dragoes/estrelas.js';
import { ENTRADAS_ORIGINAIS, PODERES_IDS } from '../../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { criarEstado, passo } from '../../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../../Games/ilhas-dos-dragoes/mundo.js';
import { SEGREDOS_DADOS } from '../../Games/ilhas-dos-dragoes/segredos.js';
import {
  PRAIA_DO_BERCARIO, calcularCirculosDeTerra, criarEstadoParte2, criarEstadoParte3,
  escolherCirculoDePouso, ilhaDaParte2,
} from '../../Games/ilhas-dos-dragoes/expansao.js';

const RAD_PARA_GRAUS = 180 / Math.PI;

export function criarFixtureParte3({ nivel = 'desafio', etapa = 'abertura', licao = 1, companhia = null } = {}) {
  const marcas = ['recife', 'cadeia', 'casinha', 'tartarugas'];
  definirIlhasExtras([ilhaDaParte2(marcas)]);
  const circulo = escolherCirculoDePouso([], nivel);
  const base = criarEstado({
    etapa: 'jogando',
    idade: 'adulto',
    poderes: [...PODERES_IDS],
    nivel,
    x: circulo.x,
    z: circulo.z,
    modo: 'chao',
  });
  const circs = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
  return {
    ...base,
    companhia,
    relogio: { dia: 50, hora: 9 },
    estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
    caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D6' }])),
    descobertas: ENTRADAS_ORIGINAIS.map(e => e.id),
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    segredos: SEGREDOS_DADOS.map(s => s.id),
    relogioFeito: true,
    festival: true,
    ilhaNova: {
      ...base.ilhaNova,
      aberta: true,
      dia: 20,
      fase: 3,
      capitulo: 4,
      etapa: 'esperar',
      dados: {},
      bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      filhotes: {
        brasa: { nome: 'Fagulha', dia: 20 },
        nuvem: { nome: 'Garoa', dia: 20 },
        folha: { nome: 'Broto', dia: 21 },
        agua: { nome: 'Marola', dia: 21 },
        cristal: { nome: 'Quartzo', dia: 22 },
        gelo: { nome: 'Geada', dia: 23 },
        lua: { nome: 'Luar', dia: 25 },
      },
      terra: circs,
      mudas: [],
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      parte2: {
        ...criarEstadoParte2(),
        capitulo: null,
        etapa: null,
        feitos: [4, 5, 6, 7],
        marcas,
        recife: [0, 2, 4, 5, 7],
        ninho: { dia: 16 },
      },
      parte3: {
        ...criarEstadoParte3(),
        etapa,
        diaAbre: 50,
        licao,
        anel: 0,
        emAula: false,
        circulo: { x: circulo.x, z: circulo.z },
      },
    },
  };
}

export function rumoPara(de, para) {
  return ((Math.atan2(para.x - de.x, -(para.z - de.z)) * RAD_PARA_GRAUS) + 360) % 360;
}

export function voarAtePonto(estadoInicial, alvo, {
  alcance = 3.2,
  maxPassos = 1200,
  dt = 1 / 20,
  pararNoAnel = null,
  rapido = false,
} = {}) {
  let est = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    const dist = Math.hypot(p.x - alvo.x, (p.y ?? 0) - alvo.y, p.z - alvo.z);
    if (dist <= alcance) {
      return { estado: est, eventos, chegou: true };
    }
    if (pararNoAnel !== null && est.ilhaNova?.parte3?.anel !== pararNoAnel) {
      return { estado: est, eventos, chegou: true };
    }
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const entrada = {
      frente: rapido && Math.abs(dif) < 55 && dist > 10,
      esquerda: dif < -4,
      direita: dif > 4,
      subir: p.modo !== 'voo' || p.y < alvo.y - 1.0,
      descer: p.modo === 'voo' && p.y > alvo.y + 1.0,
    };
    const r = passo(est, entrada, dt, { temposMira: new Map() });
    est = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado: est, eventos, chegou: false };
}

export function pousarNoAlvoComShift(estadoInicial, alvo, { maxPassos = 1400, dt = 1 / 20 } = {}) {
  const chaoAlvo = Math.max(0, alturaDoTerreno(alvo.x, alvo.z));
  let est = voarAtePonto(estadoInicial, { x: alvo.x, y: chaoAlvo + 8, z: alvo.z }, { alcance: 10, maxPassos: 800, dt }).estado;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    const dHoriz = Math.hypot(p.x - alvo.x, p.z - alvo.z);
    if (p.modo === 'chao') {
      return { estado: est, eventos, pousou: true, dist: dHoriz };
    }
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const emCima = dHoriz <= 2.5;
    const entrada = {
      frente: false,
      freio: emCima || (dHoriz <= 6 && (p.velocidade ?? 0) > 4.5),
      esquerda: !emCima && dif < -4,
      direita: !emCima && dif > 4,
      subir: p.modo !== 'voo',
      descer: p.modo === 'voo',
    };
    const r = passo(est, entrada, dt, { temposMira: new Map() });
    est = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado: est, eventos, pousou: false, dist: Infinity };
}

export function andarAtePonto(estadoInicial, alvo, { alcance = 3.5, maxPassos = 600, dt = 1 / 20 } = {}) {
  let est = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    const dHoriz = Math.hypot(p.x - alvo.x, p.z - alvo.z);
    if (dHoriz <= alcance) {
      return { estado: est, eventos, chegou: true };
    }
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const r = passo(est, {
      frente: Math.abs(dif) < 50,
      esquerda: dif < -4,
      direita: dif > 4,
    }, dt, { temposMira: new Map() });
    est = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado: est, eventos, chegou: false };
}

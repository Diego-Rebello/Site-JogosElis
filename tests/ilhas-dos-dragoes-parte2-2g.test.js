import { afterEach, describe, expect, it } from 'vitest';
import { AMIGOS_IDS, BLOCOS_GELEIRA } from '../Games/ilhas-dos-dragoes/amigos.js';
import { contagens } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ENTRADAS, ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import {
  BLOCOS_DA_CASINHA,
  CAPIM_SECO,
  CAPINZAL,
  CASINHA,
  ENTRADAS_ORIGINAIS,
  FALAS_PARTE_2,
  ILHA_MISTERIOSA,
  LUGARES_DO_FRIO,
  MARCAS_DA_PARTE_2,
  MUDAS_DE_CORAL,
  NINHO_TARTARUGA,
  ORDEM_DOS_OVOS,
  OVOS_INFO,
  PISCINA,
  PONTO_DO_FRIO,
  PRAIA_DO_BERCARIO,
  TARTARUGA_DA_LAGOA,
  VIVEIRO,
  aplicarSonoParte2,
  calcularCirculosDeTerra,
  casaDoBichoParte2,
  confirmarNomeFilhote,
  criarEstadoParte2,
  diaDaProximaLuaCheia,
  dormirAteLuaCheia,
  escolherAmigoParte2,
  fecharCenaParte2,
  ilhaDaParte2,
  marcarQuemComeQuemVisto,
  parte2Completa,
  pedraBoa,
  pedrasDoRecife,
  profundidade,
  responderPerguntaFrio,
  responderPerguntaLua,
  responderPerguntaSol,
  textoDaPistaParte2,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import {
  acaoPerto,
  criarEstado,
  dormirNoNinho,
  executarAcaoE,
  passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const RAD_PARA_GRAUS = 180 / Math.PI;
const rumoPara = (p, alvo) => (((Math.atan2(alvo.x - p.x, -(alvo.z - p.z)) * RAD_PARA_GRAUS) % 360) + 360) % 360;

const ENTRADAS_MISTERIOSA_PARTE_1 = [
  'erupcao-no-mar', 'areia-preta', 'ilha-misteriosa', 'fumarola',
  'bercario', 'lago-da-cratera', 'riacho', 'filhote-brasa',
  'filhote-nuvem', 'filhote-folha', 'minhoca', 'coco-viajante',
  'ciclo-da-agua',
];

const ENTRADAS_MISTERIOSA_PARTE_2 = [
  { id: 'viveiro-de-corais', nome: 'Berçário de corais', texto: 'As mudinhas crescem em mesas de cano até ficar fortes.', trechoDeVerdade: 'Porto de Galinhas' },
  { id: 'recife-novo', nome: 'Recife novo', texto: 'As mudas presas nas pedras, entre 2 e 6 m.', trechoDeVerdade: 'algas que moram dentro do coral' },
  { id: 'piscina-natural', nome: 'Piscina natural', texto: 'A onda trouxe areia, e as pedras seguraram a água.', trechoDeVerdade: 'caranguejos' },
  { id: 'filhote-agua', nome: 'Filhote d’água', texto: '{nome}, que nasceu na piscina natural.', trechoDeVerdade: 'recife' },
  { id: 'gafanhoto', nome: 'Gafanhoto', texto: 'Come capim e folhas e pula longe com as pernas de trás.', trechoDeVerdade: 'energia' },
  { id: 'quem-come-quem', nome: 'Quem come quem', texto: 'A fila do Sol até o gavião.', trechoDeVerdade: 'tudo começa no Sol' },
  { id: 'tubo-de-lava', nome: 'Tubo de lava', texto: 'Um túnel na encosta oeste.', trechoDeVerdade: 'túnel' },
  { id: 'filhote-cristal', nome: 'Filhote do cristal', texto: '{nome}, que nasceu no escuro do tubo.', trechoDeVerdade: 'capim' },
  { id: 'casinha-de-gelo', nome: 'Casinha de gelo', texto: 'Gelo da Geleira coberto de palha, na encosta da sombra.', trechoDeVerdade: 'Antes da geladeira' },
  { id: 'filhote-gelo', nome: 'Filhote do gelo', texto: '{nome}, que nasceu a 4 °C.', trechoDeVerdade: 'ar parado' },
  { id: 'ninho-de-tartaruga', nome: 'Ninho de tartaruga', texto: 'Os ovos enterrados na areia preta.', trechoDeVerdade: 'TAMAR' },
  { id: 'tartaruguinhas', nome: 'Tartaruguinhas', texto: 'Elas acharam o mar pela luz.', trechoDeVerdade: 'luzes das casas' },
  { id: 'filhote-lua', nome: 'Filhote da lua', texto: '{nome}, que nasceu numa noite de Lua cheia.', trechoDeVerdade: 'Lua cheia é a luz do Sol' },
];

function criarFixtureParte2Inicio() {
  const base = criarEstado({
    etapa: 'jogando',
    idade: 'adulto',
    poderes: [...PODERES_IDS],
    nivel: 'desafio',
    x: -18,
    z: 250,
    modo: 'chao',
  });
  const circulos = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
  const cadernoInicial = {};
  for (const e of ENTRADAS_ORIGINAIS) cadernoInicial[e.id] = { dia: 12, quadrado: 'D6' };
  for (const id of ENTRADAS_MISTERIOSA_PARTE_1) cadernoInicial[id] = { dia: 14, quadrado: 'C7' };
  const descobertasIniciais = [...ENTRADAS_ORIGINAIS, ...ENTRADAS_MISTERIOSA_PARTE_1];

  const ilBase = {
    ...base.ilhaNova,
    aberta: true,
    dia: 14,
    fase: 3,
    capitulo: 4,
    etapa: 'esperar',
    bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
    filhotes: {
      brasa: { nome: 'Fagulha', dia: 13 },
      nuvem: { nome: 'Garoa', dia: 14 },
      folha: { nome: 'Broto', dia: 15 },
    },
    terra: circulos,
    ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
    parte2: criarEstadoParte2(),
  };
  definirIlhasExtras([ilhaDaParte2(ilBase.parte2.marcas)]);
  return {
    ...base,
    relogio: { dia: 12, hora: 10 },
    estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
    caderno: cadernoInicial,
    descobertas: descobertasIniciais,
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    segredos: SEGREDOS_DADOS.map(s => s.id),
    relogioFeito: true,
    festival: true,
    ilhaNova: ilBase,
  };
}

function atualizarTerrenoIlha(est) {
  definirIlhasExtras([ilhaDaParte2(est.ilhaNova?.parte2?.marcas ?? [])]);
  return est;
}

function nadarAte(est, pontos, { pararSe } = {}) {
  let cur = est;
  for (const wp of pontos) {
    for (let i = 0; i < 4000; i += 1) {
      const dif = ((rumoPara(cur.posicao, wp) - cur.posicao.direcao + 540) % 360) - 180;
      const r = passo(cur, { frente: Math.abs(dif) < 70, esquerda: dif < -4, direita: dif > 4 }, 1 / 15);
      cur = r.estado;
      if (pararSe?.(cur, r.eventos)) return cur;
      if (Math.hypot(cur.posicao.x - wp.x, cur.posicao.z - wp.z) <= 5) break;
    }
  }
  return cur;
}

function voarAte(est, alvo, { raio = 4, pousar = false } = {}) {
  let cur = est;
  const x = alvo.x;
  const z = alvo.z;
  const yChao = Math.max(0, alturaDoTerreno(x, z));
  const distIni = Math.hypot(x - cur.posicao.x, z - cur.posicao.z);
  if (cur.posicao.modo === 'chao' && distIni > 25) {
    cur = { ...cur, posicao: { ...cur.posicao, y: cur.posicao.y + 8, modo: 'voo', velocidade: 14 } };
  }
  for (let i = 0; i < 4000; i += 1) {
    const dist = Math.hypot(x - cur.posicao.x, z - cur.posicao.z);
    const perto = dist <= raio;
    if (perto && (!pousar || cur.posicao.modo === 'chao')) return cur;
    const dif = ((rumoPara(cur.posicao, alvo) - cur.posicao.direcao + 540) % 360) - 180;
    const deveVoar = dist > 20;
    const altAlvo = deveVoar ? Math.max(45, yChao + 25) : (pousar ? yChao : Math.max(2, yChao + 2));
    cur = passo(cur, {
      frente: dist > (cur.posicao.modo === 'chao' ? raio * 0.5 : 4) && (cur.posicao.modo === 'chao' || Math.abs(dif) < 60),
      esquerda: dist > 2 && dif < -5,
      direita: dist > 2 && dif > 5,
      subir: deveVoar && cur.posicao.y < altAlvo,
      descer: !deveVoar && cur.posicao.modo === 'voo' && cur.posicao.y > yChao + 0.3,
      rajada: deveVoar && dist > 60 && Math.abs(dif) < 25,
    }, 1 / 15).estado;
  }
  return cur;
}

describe('Ilha Misteriosa Parte 2 — Etapa 2G (Fechamento)', () => {
  afterEach(() => {
    definirIlhasExtras([]);
  });

  it('o caderno completo tem 29 entradas na aba Ilha Misteriosa (26 de P1+P2 + 3 da P3), textos do Apêndice B e os 7 ovos (P10)', () => {
    const misteriosa = ENTRADAS.filter(e => e.aba === 'misteriosa');
    expect(misteriosa).toHaveLength(29);
    const ids = misteriosa.map(e => e.id);
    expect(ids.slice(0, 13)).toEqual(ENTRADAS_MISTERIOSA_PARTE_1);
    expect(ids.slice(13, 26)).toEqual(ENTRADAS_MISTERIOSA_PARTE_2.map(e => e.id));

    for (const esp of ENTRADAS_MISTERIOSA_PARTE_2) {
      const e = ENTRADA_POR_ID[esp.id];
      expect(e).toBeDefined();
      expect(e.nome).toBe(esp.nome);
      expect(e.texto).toBe(esp.texto);
      expect(e.deVerdade).toContain(esp.trechoDeVerdade);
    }

    expect(ORDEM_DOS_OVOS).toEqual(['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua']);
    expect(OVOS_INFO.agua.deVerdade).toBe('Corais, peixes e algas formam um recife: cada um ajuda o outro a viver.');
    expect(OVOS_INFO.cristal.deVerdade).toBe('Sem o Sol, o capim não cresce; sem capim, não há gafanhoto; sem gafanhoto, o calango passa fome.');
    expect(OVOS_INFO.gelo.deVerdade).toBe('A palha é cheia de ar, e o ar parado segura o frio. É por isso que o gelo coberto demora a derreter.');
    expect(OVOS_INFO.lua.deVerdade).toBe('A luz da Lua cheia é a luz do Sol batendo nela. Numa praia escura, é ela que deixa o mar mais claro que a areia.');
  });

  it('completa toda a Parte 2 com passo() na ordem 7 → 5 → 4 → 6: 4 marcas, 7 filhotes, 26 entradas e salvar.js', () => {
    let est = criarFixtureParte2Inicio();

    // ==================== 1) Capítulo 7 (lua) ====================
    est = escolherAmigoParte2({ ...est, companhia: 'lua' }, 'lua');
    expect(est.ilhaNova.parte2.capitulo).toBe(7);
    est = voarAte(est, ILHA_MISTERIOSA, { raio: 120 });
    expect(est.ilhaNova.parte2.etapa).toBe('tartaruga');

    est = { ...est, posicao: { ...est.posicao, x: TARTARUGA_DA_LAGOA.x, y: 0.2, z: TARTARUGA_DA_LAGOA.z, modo: 'nadando' } };
    expect(acaoPerto(est)?.acao).toBe('chamar-tartaruga');
    est = executarAcaoE(est).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('botar');

    est = nadarAte(est, [
      { x: 275, z: 280 },
      { x: 200, z: 455 },
      { x: 60, z: 480 },
      { x: -80, z: 470 },
      { x: -180, z: 440 },
      { x: -253, z: 385 },
      { x: -256.3, z: 388.3 },
    ], { pararSe: cur => Boolean(cur.ilhaNova.parte2.dados?.botando) });
    for (let i = 0; i < 300 && !est.ilhaNova.parte2.dados?.botando; i += 1) est = passo(est, {}, 1 / 15).estado;
    expect(est.ilhaNova.parte2.dados?.botando).toBe(true);
    est = fecharCenaParte2(est, 'tartaruga-botar').estado;

    const diaLua = diaDaProximaLuaCheia(est.relogio.dia);
    est = responderPerguntaLua(est, diaLua).estado;
    est = dormirAteLuaCheia(est, dormirNoNinho);
    expect(acaoPerto(est)?.acao).toBe('acender-luz-lua');
    est = executarAcaoE(est).estado;
    const angMar = (NINHO_TARTARUGA.rumoDoMar * Math.PI) / 180;
    est = {
      ...est,
      posicao: {
        ...est.posicao,
        x: NINHO_TARTARUGA.x + Math.cos(angMar) * 20,
        y: 0.2,
        z: NINHO_TARTARUGA.z + Math.sin(angMar) * 20,
        velocidade: 0,
        modo: 'nadando',
      },
    };
    for (let i = 0; i < 200 && !est.ilhaNova.parte2.dados?.todasNoMar; i += 1) {
      est = passo(est, {}, 0.2).estado;
    }
    expect(est.ilhaNova.parte2.dados?.todasNoMar).toBe(true);
    est = fecharCenaParte2(est, 'ovo-lua').estado;
    est = confirmarNomeFilhote(est, 'lua', 'Luar').estado;
    atualizarTerrenoIlha(est);
    expect(est.ilhaNova.parte2.feitos).toEqual([7]);

    // ==================== 2) Capítulo 5 (cristal) ====================
    est = escolherAmigoParte2({ ...est, companhia: 'cristal' }, 'cristal');
    est = voarAte(est, ILHA_MISTERIOSA, { raio: 120 });
    expect(est.ilhaNova.parte2.etapa).toBe('pergunta');
    est = responderPerguntaSol(est, 'sol').estado;
    expect(est.ilhaNova.parte2.etapa).toBe('cadeia');
    est = marcarQuemComeQuemVisto(est).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('cantar');

    // Traz o tubo-de-lava + os 4 bichos no Desafio via Canto e passo() real
    for (const bicho of ['gafanhoto', 'calango', 'gaviao', 'beija-flor']) {
      const casa = casaDoBichoParte2(bicho);
      const yBicho = bicho === 'gaviao' ? Math.max(30, alturaDoTerreno(casa.x, casa.z) + 12) : Math.max(0, alturaDoTerreno(casa.x, casa.z)) + 1;
      est = {
        ...est,
        posicao: { ...est.posicao, x: casa.x, y: yBicho, z: casa.z, modo: bicho === 'gaviao' ? 'voo' : 'chao' },
      };
      expect(acaoPerto(est)?.acao).toBe('chamar-bicho');
      est = executarAcaoE(est).estado;
      est = voarAte(est, CAPINZAL, { raio: 8, pousar: true });
      for (let i = 0; i < 120 && !(est.ilhaNova.parte2.dados?.bichosNaIlha ?? []).includes(bicho); i += 1) {
        est = passo(est, { freio: true }, 0.1).estado;
      }
      expect(est.ilhaNova.parte2.dados.bichosNaIlha).toContain(bicho);
    }
    expect(est.ilhaNova.parte2.etapa).toBe('ovo');
    est = fecharCenaParte2(est, 'ovo-cristal').estado;
    est = confirmarNomeFilhote(est, 'cristal', 'Quartzo').estado;
    expect(est.ilhaNova.parte2.feitos).toEqual([7, 5]);

    // ==================== 3) Capítulo 4 (agua) ====================
    est = escolherAmigoParte2({ ...est, companhia: 'agua' }, 'agua');
    est = voarAte(est, ILHA_MISTERIOSA, { raio: 60 });
    est = passo(est, {}, 0.1).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('viveiro');

    const pedrasBoas = pedrasDoRecife().filter(p => pedraBoa(profundidade(p.x, p.z), 'desafio'));
    expect(pedrasBoas.length).toBeGreaterThanOrEqual(MUDAS_DE_CORAL.desafio);
    for (let m = 0; m < MUDAS_DE_CORAL.desafio; m += 1) {
      est = {
        ...est,
        posicao: { ...est.posicao, x: VIVEIRO.x, y: 0.2, z: VIVEIRO.z, modo: 'nadando' },
      };
      expect(acaoPerto(est)?.acao).toBe('pegar-muda-coral');
      est = executarAcaoE(est).estado;

      const pb = pedrasBoas[m];
      est = {
        ...est,
        posicao: { ...est.posicao, x: pb.x, y: Math.max(-6, alturaDoTerreno(pb.x, pb.z) + 1), z: pb.z, modo: 'mergulho' },
      };
      expect(acaoPerto(est)?.acao).toBe('prender-muda-coral');
      est = executarAcaoE(est).estado;
    }
    expect(est.ilhaNova.parte2.etapa).toBe('dormir');
    est = aplicarSonoParte2({ ...est, relogio: { dia: est.relogio.dia + 1, hora: 6 } });
    atualizarTerrenoIlha(est);
    expect(est.ilhaNova.parte2.etapa).toBe('ver');

    est = { ...est, posicao: { ...est.posicao, x: PISCINA.x, y: 4, z: PISCINA.z, modo: 'voo' } };
    est = passo(est, {}, 0.1).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('ovo');
    est = fecharCenaParte2(est, 'ovo-agua').estado;
    est = confirmarNomeFilhote(est, 'agua', 'Marola').estado;
    expect(est.ilhaNova.parte2.feitos).toEqual([7, 5, 4]);

    // ==================== 4) Capítulo 6 (gelo) ====================
    est = escolherAmigoParte2({ ...est, companhia: 'gelo' }, 'gelo');
    est = voarAte(est, ILHA_MISTERIOSA, { raio: 60 });
    est = passo(est, {}, 0.1).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('medir');

    for (const hora of [11, 22]) {
      est = { ...est, relogio: { ...est.relogio, hora } };
      for (const l of LUGARES_DO_FRIO) {
        const pt = PONTO_DO_FRIO[l.id];
        est = {
          ...est,
          posicao: { ...est.posicao, x: pt.x, y: Math.max(0, alturaDoTerreno(pt.x, pt.z)), z: pt.z, modo: 'chao' },
        };
        expect(acaoPerto(est)?.acao).toBe('anotar-frio');
        est = executarAcaoE(est).estado;
      }
    }
    est = responderPerguntaFrio(est, 'sul').estado;
    expect(est.ilhaNova.parte2.etapa).toBe('palha');

    for (let i = 0; i < 2; i += 1) {
      est = voarAte(est, CAPIM_SECO, { raio: 4, pousar: true });
      expect(acaoPerto(est)?.acao).toBe('pegar-palha');
      est = executarAcaoE(est).estado;
      est = voarAte(est, CASINHA, { raio: 4, pousar: true });
      expect(acaoPerto(est)?.acao).toBe('deixar-palha');
      est = executarAcaoE(est).estado;
    }
    expect(est.ilhaNova.parte2.etapa).toBe('gelo');

    const viagensGelo = Math.ceil(BLOCOS_DA_CASINHA.desafio / 2);
    for (let v = 0; v < viagensGelo; v += 1) {
      est = voarAte(est, BLOCOS_GELEIRA[0], { raio: 4, pousar: true });
      expect(acaoPerto(est)?.acao).toBe('pegar-gelo');
      est = executarAcaoE(est).estado;
      est = voarAte(est, CASINHA, { raio: 4, pousar: true });
      expect(acaoPerto(est)?.acao).toBe('deixar-gelo');
      est = executarAcaoE(est).estado;
    }
    expect(est.ilhaNova.parte2.etapa).toBe('montar');
    expect(acaoPerto(est)?.acao).toBe('montar-casinha');
    est = executarAcaoE(est).estado;
    est = fecharCenaParte2(est, 'ovo-gelo').estado;
    est = confirmarNomeFilhote(est, 'gelo', 'Geada').estado;

    // ==================== Asserções Finais da Parte 2 ====================
    expect(est.ilhaNova.parte2.feitos).toEqual([7, 5, 4, 6]);
    expect(est.ilhaNova.parte2.capitulo).toBeNull();
    expect(est.ilhaNova.parte2.etapa).toBeNull();
    expect(new Set(est.ilhaNova.parte2.marcas)).toEqual(new Set(MARCAS_DA_PARTE_2));
    expect(Object.keys(est.ilhaNova.filhotes)).toHaveLength(7);
    expect(est.ilhaNova.filhotes).toMatchObject({
      brasa: { nome: 'Fagulha' },
      nuvem: { nome: 'Garoa' },
      folha: { nome: 'Broto' },
      lua: { nome: 'Luar' },
      cristal: { nome: 'Quartzo' },
      agua: { nome: 'Marola' },
      gelo: { nome: 'Geada' },
    });
    expect(parte2Completa(est.ilhaNova)).toBe(true);
    expect(contagens(est).porAba.misteriosa).toEqual({ tem: 26, total: 29 });
    expect(textoDaPistaParte2(est, 'desafio').texto).toBe(FALAS_PARTE_2.p2Fim ?? 'Os 7 filhotes nasceram! A ilha está cheia de vida.');

    const salvo = carregar(serializar(est));
    expect(salvo.ok).toBe(true);
    expect(salvo.estado.ilhaNova.parte2.feitos).toEqual([7, 5, 4, 6]);
    expect(new Set(salvo.estado.ilhaNova.parte2.marcas)).toEqual(new Set(MARCAS_DA_PARTE_2));
    expect(Object.keys(salvo.estado.ilhaNova.filhotes)).toHaveLength(7);
    expect(contagens(salvo.estado).porAba.misteriosa).toEqual({ tem: 26, total: 29 });
  });
});

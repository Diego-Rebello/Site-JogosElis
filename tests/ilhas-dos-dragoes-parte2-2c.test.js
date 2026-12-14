import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ENTRADAS_ORIGINAIS,
  FALAS_PARTE_2,
  ILHA_MISTERIOSA,
  MUDAS_DE_CORAL,
  PISCINA,
  PRAIA_DO_BERCARIO,
  VIVEIRO,
  aplicarSonoParte2,
  calcularCirculosDeTerra,
  confirmarNomeFilhote,
  criarEstadoParte2,
  escolherAmigoParte2,
  ilhaDaParte2,
  leituraProfundimetro,
  pedraBoa,
  pedrasDoRecife,
  profundidade,
  sonoMudaChaoParte2,
  sonoMudaHistoriaParte2,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import {
  acaoPerto,
  criarEstado,
  executarAcaoE,
  passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const RAIZ = path.resolve(__dirname, '..');
const RAD_PARA_GRAUS = 180 / Math.PI;

function criarFixtureCap4({ nivel = 'desafio', x = -18, z = 250, y, modo = 'chao' } = {}) {
  const base = criarEstado({
    etapa: 'jogando',
    idade: 'adulto',
    poderes: [...PODERES_IDS],
    nivel,
    x,
    z,
    y,
    modo,
  });
  const circs = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
  return {
    ...base,
    relogio: { dia: 25, hora: 11 },
    estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
    caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D6' }])),
    descobertas: ENTRADAS_ORIGINAIS.map(e => e.id),
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    segredos: SEGREDOS_DADOS.map(s => s.id),
    relogioFeito: true,
    festival: true,
    ilhaNova: {
      aberta: true,
      dia: 20,
      fase: 3,
      capitulo: 4,
      etapa: 'esperar',
      dados: {},
      bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      filhotes: {
        brasa: { nome: 'Fagulha', dia: 21 },
        nuvem: { nome: 'Garoa', dia: 22 },
        folha: { nome: 'Broto', dia: 23 },
      },
      terra: circs,
      mudas: [],
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      parte2: criarEstadoParte2(),
    },
  };
}

function rumoPara(de, para) {
  return ((Math.atan2(para.x - de.x, -(para.z - de.z)) * RAD_PARA_GRAUS) + 360) % 360;
}

function navegarComPasso(estadoInicial, alvo, {
  maxPassos = 1200,
  dt = 1 / 20,
  alcance = 3.2,
  voar = false,
  mergulhar = false,
} = {}) {
  let est = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    if (Math.hypot(p.x - alvo.x, p.z - alvo.z) <= alcance && (!mergulhar || p.modo === 'mergulho')) {
      return { estado: est, eventos, chegou: true };
    }
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const entrada = {
      frente: true,
      esquerda: dif < -4,
      direita: dif > 4,
      rajada: voar && Math.hypot(p.x - alvo.x, p.z - alvo.z) > 45,
      subir: voar && p.y < 14,
      descer: (mergulhar && p.y > -1.2) || (voar && Math.hypot(p.x - alvo.x, p.z - alvo.z) < 40 && p.y > 4),
    };
    const res = passo(est, entrada, dt, { temposMira: new Map() });
    est = res.estado;
    eventos.push(...res.eventos);
  }
  return { estado: est, eventos, chegou: false };
}

describe('Ilhas dos Dragões — Etapa 2C: Capítulo 4 (O recife novo)', () => {
  afterEach(() => {
    definirIlhasExtras([]);
  });

  it('altura impede E no viveiro e nas pedras quando voando alto', () => {
    definirIlhasExtras([ilhaDaParte2([])]);
    let st = criarFixtureCap4({ nivel: 'desafio', x: VIVEIRO.x, z: VIVEIRO.z, y: 12, modo: 'voo' });
    st = { ...st, companhia: 'agua' };
    st = escolherAmigoParte2(st, 'agua');
    st = {
      ...st,
      ilhaNova: { ...st.ilhaNova, parte2: { ...st.ilhaNova.parte2, etapa: 'viveiro' } },
    };
    expect(acaoPerto(st)).toBeNull();

    // Descendo para a água perto das boias oferece E
    st = { ...st, posicao: { ...st.posicao, y: 0.2, modo: 'nadando' } };
    expect(acaoPerto(st)?.acao).toBe('pegar-muda-coral');

    // Com coral nas patas, voando sobre uma pedra (modo voo) não oferece prender
    const pedra = pedrasDoRecife().find(p => pedraBoa(profundidade(p.x, p.z), 'desafio'));
    st = {
      ...st,
      posicao: { ...st.posicao, x: pedra.x, y: 6, z: pedra.z, modo: 'voo' },
      ilhaNova: {
        ...st.ilhaNova,
        parte2: { ...st.ilhaNova.parte2, etapa: 'recife', dados: { carregando: 'coral', faltam: 5 } },
      },
    };
    expect(acaoPerto(st)).toBeNull();
  });

  it('profundímetro lê profundidade(x, z) com chave e duracao 0, e pedra ruim mantém a muda com fala certa', () => {
    definirIlhasExtras([ilhaDaParte2([])]);
    const pedras = pedrasDoRecife();
    const rasa = pedras.find(p => profundidade(p.x, p.z) < 2);
    const funda = pedras.find(p => profundidade(p.x, p.z) > 6);
    const media = pedras.find(p => profundidade(p.x, p.z) >= 2 && profundidade(p.x, p.z) < 3);
    expect(rasa).toBeTruthy();
    expect(funda).toBeTruthy();
    expect(media).toBeTruthy();

    let st = criarFixtureCap4({ nivel: 'desafio', x: rasa.x, z: rasa.z, y: 0.2, modo: 'nadando' });
    st = { ...st, companhia: 'agua' };
    st = escolherAmigoParte2(st, 'agua');
    st = {
      ...st,
      ilhaNova: {
        ...st.ilhaNova,
        parte2: { ...st.ilhaNova.parte2, etapa: 'recife', dados: { carregando: 'coral', faltam: 5 } },
      },
    };

    const leit = leituraProfundimetro(st);
    expect(leit.ativo).toBe(true);
    expect(leit.profundidade).toBeCloseTo(profundidade(rasa.x, rasa.z), 1);

    const resPasso = passo(st, {}, 1 / 30, { temposMira: new Map() });
    st = resPasso.estado;
    const falaProf = resPasso.eventos.find(ev => ev.tipo === 'falaIlha' && ev.chave === 'profundimetro');
    expect(falaProf).toBeTruthy();
    expect(falaProf.duracao).toBe(0);

    // Pedra rasa: muda fica, fala exata
    const resRasa = executarAcaoE(st, {});
    expect(resRasa.estado.ilhaNova.parte2.dados.carregando).toBe('coral');
    expect(resRasa.estado.ilhaNova.parte2.recife).toEqual([]);
    const fRasa = resRasa.eventos.find(ev => ev.tipo === 'falaIlha');
    expect(fRasa.texto).toBe(FALAS_PARTE_2.cap4Rasa);
    expect(fRasa.chave).toBe('profundimetro');
    expect(fRasa.duracao).toBe(0);

    // No Desafio, pedra de ~2,4 m também é rasa demais
    st = { ...st, posicao: { ...st.posicao, x: media.x, z: media.z, y: -1.0, modo: 'mergulho' } };
    const resMedia = executarAcaoE(st, {});
    expect(resMedia.estado.ilhaNova.parte2.dados.carregando).toBe('coral');
    expect(resMedia.eventos.find(ev => ev.tipo === 'falaIlha')?.texto).toBe(FALAS_PARTE_2.cap4Rasa);

    // Pedra funda: muda fica, fala exata
    st = { ...st, posicao: { ...st.posicao, x: funda.x, z: funda.z, y: -2.5, modo: 'mergulho' } };
    const resFunda = executarAcaoE(st, {});
    expect(resFunda.estado.ilhaNova.parte2.dados.carregando).toBe('coral');
    expect(resFunda.eventos.find(ev => ev.tipo === 'falaIlha')?.texto).toBe(FALAS_PARTE_2.cap4Funda);
  });

  it('nada e voa com passo() do viveiro às pedras boas nos 3 níveis até dormir', () => {
    definirIlhasExtras([ilhaDaParte2([])]);
    const pedras = pedrasDoRecife();

    for (const nivel of ['passeio', 'aventura', 'desafio']) {
      const boasIdx = pedras
        .map((p, i) => ({ p, i }))
        .filter(({ p }) => pedraBoa(profundidade(p.x, p.z), nivel))
        .slice(0, MUDAS_DE_CORAL[nivel]);
      expect(boasIdx).toHaveLength(MUDAS_DE_CORAL[nivel]);

      let st = criarFixtureCap4({
        nivel,
        x: VIVEIRO.x - 14,
        z: VIVEIRO.z + 10,
        y: 0.2,
        modo: 'nadando',
      });
      st = { ...st, companhia: 'agua' };
      st = escolherAmigoParte2(st, 'agua');
      // Chega na ilha para sair de voar -> viveiro, e volta nadando ao viveiro
      st = {
        ...st,
        ilhaNova: { ...st.ilhaNova, parte2: { ...st.ilhaNova.parte2, etapa: 'viveiro' } },
      };

      for (let k = 0; k < boasIdx.length; k += 1) {
        // Navega com passo() até o viveiro
        const navViv = navegarComPasso(st, VIVEIRO, {
          maxPassos: 450,
          alcance: 3.4,
          voar: Math.hypot(st.posicao.x - VIVEIRO.x, st.posicao.z - VIVEIRO.z) > 40,
        });
        expect(navViv.chegou, `${nivel} ida ao viveiro #${k}`).toBe(true);
        st = { ...navViv.estado, posicao: { ...navViv.estado.posicao, y: 0.2, modo: 'nadando' } };

        const pega = executarAcaoE(st, {});
        expect(pega.acao?.acao).toBe('pegar-muda-coral');
        st = pega.estado;
        expect(st.ilhaNova.parte2.dados.carregando).toBe('coral');

        const { p: alvoPedra, i: idxPedra } = boasIdx[k];
        // Voa do viveiro (Lagoa) até perto da pedra do recife, depois nada/mergulha até ela
        if (Math.hypot(st.posicao.x - alvoPedra.x, st.posicao.z - alvoPedra.z) > 25) {
          const navIlha = navegarComPasso(st, alvoPedra, { maxPassos: 1200, alcance: 18, voar: true });
          expect(navIlha.chegou, `${nivel} voo até recife #${k}`).toBe(true);
          st = { ...navIlha.estado, posicao: { ...navIlha.estado.posicao, y: 0.2, modo: 'nadando' } };
        }
        const navPedra = navegarComPasso(st, alvoPedra, { maxPassos: 600, alcance: 3.4, mergulhar: true });
        expect(navPedra.chegou, `${nivel} nado até pedra ${idxPedra}`).toBe(true);
        st = navPedra.estado;

        const prende = executarAcaoE(st, {});
        expect(prende.acao?.acao).toBe('prender-muda-coral');
        st = prende.estado;
        expect(st.ilhaNova.parte2.dados.carregando).toBeNull();
        expect(st.ilhaNova.parte2.recife).toContain(idxPedra);
      }

      expect(st.ilhaNova.parte2.etapa).toBe('dormir');
      expect(st.caderno['viveiro-de-corais']).toBeTruthy();
      expect(st.caderno['recife-novo']).toBeTruthy();
    }
  });

  it('dormir acende marca recife, recarrega com lajedo, dispara cena do ovo e fecha cap. 4 ao nomear', () => {
    definirIlhasExtras([ilhaDaParte2([])]);
    let st = criarFixtureCap4({ nivel: 'desafio' });
    st = { ...st, companhia: 'agua' };
    st = escolherAmigoParte2(st, 'agua');
    st = {
      ...st,
      ilhaNova: {
        ...st.ilhaNova,
        parte2: {
          ...st.ilhaNova.parte2,
          etapa: 'dormir',
          recife: [0, 2, 4, 7, 11],
        },
      },
      caderno: {
        ...st.caderno,
        'viveiro-de-corais': { dia: 25, quadrado: 'F6' },
        'recife-novo': { dia: 25, quadrado: 'B6' },
      },
    };

    expect(sonoMudaHistoriaParte2(st.ilhaNova)).toBe(true);
    expect(sonoMudaChaoParte2(st.ilhaNova)).toBe(true);

    st = aplicarSonoParte2(st);
    expect(st.ilhaNova.parte2.marcas).toContain('recife');
    expect(st.ilhaNova.parte2.etapa).toBe('ver');

    // Simula recarga do jogo (salvar -> carregar)
    const salvo = serializar(st);
    const recarregado = carregar(salvo);
    expect(recarregado.ok).toBe(true);
    st = recarregado.estado;

    // Lajedo da piscina agora está em ~ -1 m
    expect(alturaDoTerreno(PISCINA.x, PISCINA.z)).toBeLessThan(-0.6);
    expect(alturaDoTerreno(PISCINA.x, PISCINA.z)).toBeGreaterThan(-1.4);

    // Chega perto da piscina (<= 15 m): abre cena do ovo e descobre piscina-natural
    st = { ...st, companhia: null, posicao: { ...st.posicao, x: PISCINA.x + 8, y: 2, z: PISCINA.z + 8, modo: 'voo' } };
    const resVer = passo(st, {}, 0.016, { temposMira: new Map() });
    st = resVer.estado;
    expect(st.ilhaNova.parte2.etapa).toBe('ovo');
    expect(st.ilhaNova.dados.ovosProntos).toContain('agua');
    expect(st.caderno['piscina-natural']).toBeTruthy();
    expect(resVer.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovo-agua')).toBe(true);

    // Nomear filhote d'água conclui o cap. 4
    const resNome = confirmarNomeFilhote(st, 'agua', 'Marola');
    st = resNome.estado;
    expect(st.ilhaNova.filhotes.agua?.nome).toBe('Marola');
    expect(st.ilhaNova.parte2.feitos).toContain(4);
    expect(st.ilhaNova.parte2.capitulo).toBeNull();
    expect(st.ilhaNova.parte2.etapa).toBeNull();
    expect(st.caderno['filhote-agua']).toBeTruthy();
    expect(st.ilhaNova.dados.ovosProntos).not.toContain('agua');
  });
});

import { afterEach, describe, expect, it } from 'vitest';
import {
  AMIGOS_IDS,
  BLOCOS_GELEIRA,
} from '../Games/ilhas-dos-dragoes/amigos.js';
import {
  BLOCOS_DA_CASINHA,
  CAPIM_SECO,
  CASINHA,
  ENTRADAS_ORIGINAIS,
  FALAS_PARTE_2,
  ILHA_MISTERIOSA,
  LUGARES_DO_FRIO,
  PONTO_DO_FRIO,
  PRAIA_DO_BERCARIO,
  TEMPERATURA_DA_CASINHA,
  TUBO,
  calcularCirculosDeTerra,
  confirmarNomeFilhote,
  criarEstadoParte2,
  escolherAmigoParte2,
  fecharCenaParte2,
  ilhaDaParte2,
  leituraTermometroFrio,
  responderPerguntaFrio,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import {
  acaoPerto,
  criarEstado,
  executarAcaoE,
  passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { LIMITE_DO_MUNDO, alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

const RAD_PARA_GRAUS = 180 / Math.PI;

function criarFixtureCap6({ nivel = 'desafio', hora = 11, x = -18, z = 250, y, modo = 'chao' } = {}) {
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
    companhia: 'gelo',
    relogio: { dia: 27, hora },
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
      parte2: { ...criarEstadoParte2(), marcas: ['recife', 'cadeia'] },
    },
  };
}

function rumoPara(de, para) {
  return ((Math.atan2(para.x - de.x, -(para.z - de.z)) * RAD_PARA_GRAUS) + 360) % 360;
}

function navegarComPasso(estadoInicial, alvo, {
  maxPassos = 1600,
  dt = 1 / 20,
  alcance = 4.2,
  voar = true,
  rastrearDistMundo = false,
} = {}) {
  let est = estadoInicial;
  let maxDistMundo = Math.hypot(est.posicao.x, est.posicao.z);
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const p = est.posicao;
    const chaoAlvo = Math.max(0, alturaDoTerreno(alvo.x, alvo.z));
    if (Math.hypot(p.x - alvo.x, p.z - alvo.z) <= alcance && p.y <= chaoAlvo + 3.5) {
      return { estado: est, eventos, chegou: true, maxDistMundo };
    }
    const dAlvo = Math.hypot(p.x - alvo.x, p.z - alvo.z);
    const dirAlvo = rumoPara(p, alvo);
    const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
    const chaoAqui = Math.max(0, alturaDoTerreno(p.x, p.z));
    const yDesejado = dAlvo > 35
      ? Math.max(95, chaoAqui + 12, chaoAlvo + 12)
      : chaoAlvo + 0.5;
    const entrada = {
      frente: true,
      esquerda: dif < -4,
      direita: dif > 4,
      rajada: voar && dAlvo > 60,
      subir: voar && ((p.modo !== 'voo' && dAlvo > 10) || p.y < yDesejado - 1),
      descer: p.y > yDesejado + 1,
    };
    const res = passo(est, entrada, dt, { temposMira: new Map() });
    est = res.estado;
    eventos.push(...res.eventos);
    if (rastrearDistMundo) {
      maxDistMundo = Math.max(maxDistMundo, Math.hypot(est.posicao.x, est.posicao.z));
    }
  }
  return { estado: est, eventos, chegou: false, maxDistMundo };
}

describe('Ilhas dos Dragões — Etapa 2E: Capítulo 6 (A casinha de gelo)', () => {
  afterEach(() => {
    definirIlhasExtras([]);
  });

  it('lê o termômetro do frio nos 4 lugares de dia e de noite e mostra "—" fora ou alto', () => {
    definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia'])]);
    let st = criarFixtureCap6({ nivel: 'desafio', x: ILHA_MISTERIOSA.x, z: ILHA_MISTERIOSA.z, y: 26, modo: 'voo' });
    st = escolherAmigoParte2(st, 'gelo');
    st = passo(st, {}, 0.05, { temposMira: new Map() }).estado;
    expect(st.ilhaNova.parte2.etapa).toBe('medir');

    // Fora dos 4 lugares: "—"
    const fora = leituraTermometroFrio({
      ...st,
      posicao: { ...st.posicao, x: ILHA_MISTERIOSA.x, y: 20, z: ILHA_MISTERIOSA.z, modo: 'chao' },
    });
    expect(fora.ativo).toBe(true);
    expect(fora.temperatura).toBeNull();
    expect(fora.onde).toBe('vá a um dos lugares');

    // Alto demais sobre a casinha (> 8 m acima do chão): não lê
    const chaoCas = Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z));
    const alto = leituraTermometroFrio({
      ...st,
      posicao: { ...st.posicao, x: CASINHA.x, y: chaoCas + 14, z: CASINHA.z, modo: 'voo' },
    });
    expect(alto.temperatura).toBeNull();

    // Todos os 4 lugares × dia e noite
    for (const l of LUGARES_DO_FRIO) {
      const pt = PONTO_DO_FRIO[l.id];
      const yPt = Math.max(0, alturaDoTerreno(pt.x, pt.z));
      const leitDia = leituraTermometroFrio({
        ...st,
        relogio: { dia: 27, hora: 11 },
        posicao: { ...st.posicao, x: pt.x, y: yPt, z: pt.z, modo: 'chao' },
      });
      expect(leitDia.temperatura).toBe(l.dia);
      expect(leitDia.onde).toBe(l.nome);

      const leitNoite = leituraTermometroFrio({
        ...st,
        relogio: { dia: 27, hora: 22 },
        posicao: { ...st.posicao, x: pt.x, y: yPt, z: pt.z, modo: 'chao' },
      });
      expect(leitNoite.temperatura).toBe(l.noite);
    }

    // Tubo é morno de dia e de noite (29 / 28) e a encosta da sombra é a mais fria (19 / 14)
    expect(TUBO.x).toBe(PONTO_DO_FRIO.tubo.x);
    expect(LUGARES_DO_FRIO.find(l => l.id === 'tubo').noite).toBe(28);
    expect(LUGARES_DO_FRIO.find(l => l.id === 'sul').noite).toBe(14);
  });

  it('Desafio: anota 8 medidas, errar a pergunta do lugar mais frio dá fala sem avançar e acertar abre palha', () => {
    definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia'])]);
    let st = criarFixtureCap6({ nivel: 'desafio', x: ILHA_MISTERIOSA.x, z: ILHA_MISTERIOSA.z, y: 26, modo: 'voo' });
    st = escolherAmigoParte2(st, 'gelo');
    st = passo(st, {}, 0.05, { temposMira: new Map() }).estado;

    for (const horaNum of [11, 22]) {
      st = { ...st, relogio: { dia: 27, hora: horaNum } };
      for (const l of LUGARES_DO_FRIO) {
        const pt = PONTO_DO_FRIO[l.id];
        const yPt = Math.max(0, alturaDoTerreno(pt.x, pt.z));
        st = { ...st, posicao: { ...st.posicao, x: pt.x, y: yPt, z: pt.z, modo: 'chao' } };
        const ac = acaoPerto(st);
        expect(ac?.acao).toBe('anotar-frio');
        const res = executarAcaoE(st, {});
        st = res.estado;
      }
    }

    expect(st.ilhaNova.parte2.medidas).toHaveLength(8);
    expect(st.ilhaNova.parte2.etapa).toBe('medir');
    expect(st.ilhaNova.parte2.dados.perguntaFrio).toBe(true);

    // Errar não avança
    for (const errada of ['praia', 'norte', 'tubo']) {
      const rErr = responderPerguntaFrio(st, errada);
      st = rErr.estado;
      expect(st.ilhaNova.parte2.etapa).toBe('medir');
      expect(rErr.eventos.some(e => e.texto === FALAS_PARTE_2.cap6MaisFrioErrado)).toBe(true);
    }

    // Acertar ('sul') avança para palha
    const rOk = responderPerguntaFrio(st, 'sul');
    st = rOk.estado;
    expect(st.ilhaNova.parte2.etapa).toBe('palha');
    expect(st.ilhaNova.parte2.dados.faltam).toBe(2);
    expect(rOk.eventos.some(e => e.texto === FALAS_PARTE_2.cap6MaisFrioCerto)).toBe(true);
  });

  it('carrega palha e gelo com passo() real (Geleira -> Casinha sem cruzar limite do mundo) e fecha viagens por nível', () => {
    definirIlhasExtras([ilhaDaParte2(['recife', 'cadeia'])]);
    // 1. Fluxo real com passo() no Desafio (2 fardos de palha + 3 viagens da Geleira para 6 blocos)
    let st = criarFixtureCap6({ nivel: 'desafio', x: CAPIM_SECO.x, z: CAPIM_SECO.z, y: alturaDoTerreno(CAPIM_SECO.x, CAPIM_SECO.z), modo: 'chao' });
    st = escolherAmigoParte2(st, 'gelo');
    st = {
      ...st,
      ilhaNova: {
        ...st.ilhaNova,
        parte2: { ...st.ilhaNova.parte2, etapa: 'palha', dados: { palha: 0, faltam: 2 } },
      },
    };

    for (let fardo = 0; fardo < 2; fardo += 1) {
      const ateCapim = navegarComPasso(st, CAPIM_SECO, { alcance: 5 });
      expect(ateCapim.chegou).toBe(true);
      st = ateCapim.estado;
      st = executarAcaoE(st, {}).estado;
      expect(st.ilhaNova.parte2.dados.carregando).toBe('palha');

      const ateCasinha = navegarComPasso(st, CASINHA, { alcance: 5 });
      expect(ateCasinha.chegou).toBe(true);
      st = ateCasinha.estado;
      st = executarAcaoE(st, {}).estado;
      expect(st.ilhaNova.parte2.dados.carregando).toBeNull();
    }
    expect(st.ilhaNova.parte2.etapa).toBe('gelo');
    expect(st.ilhaNova.parte2.dados.faltam).toBe(6);

    // 3 viagens Geleira -> Casinha com passo() real (1,1 km; gelo leva 1 junto → 2 por viagem)
    const g0 = BLOCOS_GELEIRA[0];
    for (let v = 0; v < 3; v += 1) {
      const ateGeleira = navegarComPasso(st, g0, { maxPassos: 2400, alcance: 5, rastrearDistMundo: true });
      expect(ateGeleira.chegou).toBe(true);
      expect(ateGeleira.maxDistMundo).toBeLessThan(LIMITE_DO_MUNDO);
      st = ateGeleira.estado;
      expect(acaoPerto(st)?.acao).toBe('pegar-gelo');
      st = executarAcaoE(st, {}).estado;
      expect(st.ilhaNova.parte2.dados.carregando).toBe('gelo');

      const ateCasinha = navegarComPasso(st, CASINHA, { maxPassos: 2400, alcance: 5, rastrearDistMundo: true });
      expect(ateCasinha.chegou).toBe(true);
      expect(ateCasinha.maxDistMundo).toBeLessThan(LIMITE_DO_MUNDO);
      st = ateCasinha.estado;
      expect(acaoPerto(st)?.acao).toBe('deixar-gelo');
      st = executarAcaoE(st, {}).estado;
      expect(st.ilhaNova.parte2.dados.carregando).toBeNull();
      expect(st.ilhaNova.parte2.dados.ovoNaCasinha).toBe(true);
    }
    expect(st.ilhaNova.parte2.etapa).toBe('montar');

    // Montar casinha → marca casinha, entrada no caderno, termômetro a 4 °C, cena ovo-gelo -> nome
    const rMontar = executarAcaoE(st, {});
    st = rMontar.estado;
    expect(st.ilhaNova.parte2.marcas).toContain('casinha');
    expect(st.caderno['casinha-de-gelo']).toBeDefined();
    expect(rMontar.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovo-gelo')).toBe(true);
    const leitMont = leituraTermometroFrio(st);
    expect(leitMont.ativo).toBe(true);
    expect(leitMont.temperatura).toBe(TEMPERATURA_DA_CASINHA);
    expect(leitMont.onde).toBe('dentro da casinha');

    const rCena = fecharCenaParte2(st, 'ovo-gelo');
    st = rCena.estado;
    expect(rCena.nome).toBe('gelo');
    expect(st.ilhaNova.parte2.etapa).toBe('nome');

    const rNome = confirmarNomeFilhote(st, 'gelo', 'Geada');
    st = rNome.estado;
    expect(st.ilhaNova.filhotes.gelo.nome).toBe('Geada');
    expect(st.ilhaNova.parte2.feitos).toContain(6);
    expect(st.caderno['filhote-gelo']).toBeDefined();

    // Ida e volta no salvar.js
    const salvo = carregar(serializar(st));
    expect(salvo.ok).toBe(true);
    expect(salvo.estado.ilhaNova.parte2.feitos).toContain(6);
    expect(salvo.estado.ilhaNova.parte2.marcas).toContain('casinha');
    expect(salvo.estado.ilhaNova.filhotes.gelo.nome).toBe('Geada');

    // 2. Conferência de viagens = Math.ceil(BLOCOS_DA_CASINHA[nivel] / 2) nos 3 níveis
    for (const [niv, esperadoViagens] of [['passeio', 2], ['aventura', 2], ['desafio', 3]]) {
      expect(Math.ceil(BLOCOS_DA_CASINHA[niv] / 2)).toBe(esperadoViagens);
      let sN = criarFixtureCap6({ nivel: niv, x: g0.x, z: g0.z, y: Math.max(0, alturaDoTerreno(g0.x, g0.z)), modo: 'chao' });
      sN = escolherAmigoParte2(sN, 'gelo');
      sN = {
        ...sN,
        ilhaNova: {
          ...sN.ilhaNova,
          parte2: { ...sN.ilhaNova.parte2, etapa: 'gelo', dados: { entregues: 0, faltam: BLOCOS_DA_CASINHA[niv] } },
        },
      };
      let viagens = 0;
      while (sN.ilhaNova.parte2.etapa === 'gelo') {
        sN = { ...sN, posicao: { ...sN.posicao, x: g0.x, y: Math.max(0, alturaDoTerreno(g0.x, g0.z)), z: g0.z, modo: 'chao' } };
        sN = executarAcaoE(sN, {}).estado;
        sN = { ...sN, posicao: { ...sN.posicao, x: CASINHA.x, y: Math.max(0, alturaDoTerreno(CASINHA.x, CASINHA.z)), z: CASINHA.z, modo: 'chao' } };
        sN = executarAcaoE(sN, {}).estado;
        viagens += 1;
      }
      expect(viagens).toBe(esperadoViagens);
    }
  });
});

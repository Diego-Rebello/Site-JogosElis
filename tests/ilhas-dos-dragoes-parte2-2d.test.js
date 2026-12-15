import { afterEach, describe, expect, it } from 'vitest';
import {
  CAPINZAL,
  CASA_BEIJA_FLOR,
  CASA_DOS_BICHOS,
  ENTRADAS_ORIGINAIS,
  FALAS_PARTE_2,
  ILHA_MISTERIOSA,
  PRAIA_DO_BERCARIO,
  TUBO,
  calcularCirculosDeTerra,
  confirmarNomeFilhote,
  criarCompanhia,
  criarEstadoParte2,
  escolherAmigoParte2,
  ilhaDaParte2,
  marcarQuemComeQuemVisto,
  passoDaCompanhia,
  plantasDaIlha,
  responderPerguntaSol,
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

const RAD_PARA_GRAUS = 180 / Math.PI;

function criarFixtureCap5({ nivel = 'aventura', x = -18, z = 250, y, modo = 'chao' } = {}) {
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
    companhia: 'cristal',
    relogio: { dia: 26, hora: 10 },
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
      parte2: { ...criarEstadoParte2(), marcas: ['recife'] },
    },
  };
}

function rumoPara(de, para) {
  return ((Math.atan2(para.x - de.x, -(para.z - de.z)) * RAD_PARA_GRAUS) + 360) % 360;
}

describe('Ilhas dos Dragões — Etapa 2D: Capítulo 5 (O canto que chama)', () => {
  afterEach(() => {
    definirIlhasExtras([]);
  });

  it('pergunta da Coruja erra com chuva/terra e avança com Sol -> caderno -> cantar', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    let st = criarFixtureCap5({ nivel: 'desafio', x: ILHA_MISTERIOSA.x, z: ILHA_MISTERIOSA.z, y: 26, modo: 'voo' });
    st = escolherAmigoParte2(st, 'cristal');
    expect(st.ilhaNova.parte2.capitulo).toBe(5);
    expect(st.ilhaNova.parte2.etapa).toBe('voar');

    // Chegar na ilha abre a pergunta
    st = passo(st, {}, 0.05, { temposMira: new Map() }).estado;
    expect(st.ilhaNova.parte2.etapa).toBe('pergunta');

    // Resposta errada mantém pergunta e avisa
    const rErr = responderPerguntaSol(st, 'chuva');
    st = rErr.estado;
    expect(st.ilhaNova.parte2.etapa).toBe('pergunta');
    expect(st.ilhaNova.parte2.dados.erroPergunta).toBe(true);
    expect(rErr.eventos.some(e => e.texto === FALAS_PARTE_2.cap5PerguntaErrada)).toBe(true);

    const rTerra = responderPerguntaSol(st, 'terra');
    expect(rTerra.estado.ilhaNova.parte2.etapa).toBe('pergunta');

    // Resposta certa avança para cadeia e abre o caderno
    const rSol = responderPerguntaSol(st, 'sol');
    st = rSol.estado;
    expect(st.ilhaNova.parte2.etapa).toBe('cadeia');
    expect(st.ilhaNova.parte2.dados.cadeia).toEqual(['sol', 'capim']);
    expect(st.ilhaNova.parte2.dados.cadeiaDesafio).toEqual(['sol', 'flor']);
    expect(rSol.eventos.some(e => e.tipo === 'abrirCadeia')).toBe(true);
    expect(rSol.eventos.some(e => e.texto === FALAS_PARTE_2.cap5PerguntaCerta)).toBe(true);

    // Fechar/ver caderno libera cantar
    const rVisto = marcarQuemComeQuemVisto(st);
    st = rVisto.estado;
    expect(st.ilhaNova.parte2.etapa).toBe('cantar');
  });

  it('o Canto longe da casa (> 12 m) não chama; a <= 12 m chama', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    const gaf = CASA_DOS_BICHOS.gafanhoto;
    const yChao = Math.max(0, alturaDoTerreno(gaf.x, gaf.z));

    let st = criarFixtureCap5({ nivel: 'aventura', x: gaf.x + 14.5, y: yChao + 2, z: gaf.z, modo: 'voo' });
    st = escolherAmigoParte2(st, 'cristal');
    st = responderPerguntaSol(passo(st, {}, 0.05).estado, 'sol').estado; // só chega em pergunta se na ilha; set direto:
    st = {
      ...st,
      posicao: { ...st.posicao, x: gaf.x + 14.5, y: yChao + 2, z: gaf.z },
      ilhaNova: { ...st.ilhaNova, parte2: { ...st.ilhaNova.parte2, etapa: 'cantar', dados: { cadeia: ['sol', 'capim'], bichosNaIlha: [] } } },
    };

    expect(acaoPerto(st)).toBeNull();
    const resLonge = executarAcaoE(st, {});
    expect(resLonge.estado.ilhaNova.parte2.dados.seguindo).toBeUndefined();

    // Aposto a 11 m chama
    st = { ...st, posicao: { ...st.posicao, x: gaf.x + 11, y: yChao + 2, z: gaf.z } };
    const acao = acaoPerto(st);
    expect(acao?.acao).toBe('chamar-bicho');
    expect(acao?.bicho).toBe('gafanhoto');
    const resPerto = executarAcaoE(st, {});
    expect(resPerto.estado.ilhaNova.parte2.dados.seguindo?.bicho).toBe('gafanhoto');
    expect(resPerto.eventos.some(e => e.tipo === 'sopro' && e.poder === 'canto')).toBe(true);
  });

  it('gafanhoto e calango seguem de verdade com passo() a 30 m/s sem ficar > 25 m atrás, com calango nas costas', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    for (const [bicho, bichosAnteriores] of [['gafanhoto', []], ['calango', ['gafanhoto']]]) {
      const casa = CASA_DOS_BICHOS[bicho];
      const yCasa = Math.max(0, alturaDoTerreno(casa.x, casa.z)) + 2;
      let st = criarFixtureCap5({
        nivel: 'aventura',
        x: casa.x,
        y: yCasa + 4,
        z: casa.z,
        direcao: rumoPara(casa, CAPINZAL),
        modo: 'voo',
      });
      st = {
        ...st,
        posicao: { ...st.posicao, velocidade: 30, direcao: rumoPara(casa, CAPINZAL), modo: 'voo' },
        ilhaNova: {
          ...st.ilhaNova,
          parte2: {
            ...st.ilhaNova.parte2,
            capitulo: 5,
            etapa: 'cantar',
            dados: {
              cadeia: ['sol', 'capim', ...bichosAnteriores],
              bichosNaIlha: [...bichosAnteriores],
              seguindo: null,
              ultimoBicho: bichosAnteriores.at(-1) ?? 'capim',
            },
          },
        },
      };

      const resCham = executarAcaoE(st, {});
      st = resCham.estado;
      expect(st.ilhaNova.parte2.dados.seguindo?.bicho).toBe(bicho);
      if (bicho === 'calango') {
        expect(st.ilhaNova.parte2.dados.seguindo.nasCostas).toBe(true);
      }

      let comp = criarCompanhia('cristal', st.posicao);
      let chegou = false;
      for (let i = 0; i < 1200; i += 1) {
        const p = st.posicao;
        const pc = passoDaCompanhia(comp, p, 1 / 20);
        comp = pc.companhia;

        const dirAlvo = rumoPara(p, CAPINZAL);
        const dif = ((dirAlvo - p.direcao + 540) % 360) - 180;
        const distCap = Math.hypot(p.x - CAPINZAL.x, p.z - CAPINZAL.z);
        const res = passo(st, {
          frente: true,
          esquerda: dif < -4,
          direita: dif > 4,
          subir: p.y < 32,
          descer: distCap < 40 && p.y > 26,
        }, 1 / 20, {
          temposMira: new Map(),
          posCompanhia: { x: comp.x, y: comp.y, z: comp.z },
        });
        st = res.estado;

        const seg = st.ilhaNova.parte2.dados.seguindo;
        if (!seg) {
          expect(st.ilhaNova.parte2.dados.bichosNaIlha).toContain(bicho);
          chegou = true;
          break;
        }
        if (bicho === 'calango') {
          expect(seg.nasCostas).toBe(true);
        }
        const atraso = Math.hypot(seg.x - st.posicao.x, seg.z - st.posicao.z);
        expect(atraso, `${bicho} passo ${i}`).toBeLessThanOrEqual(25);
      }
      expect(chegou, `${bicho} chegou ao capinzal`).toBe(true);
    }
  });

  it('ordem errada faz o bicho ir embora e mantém a cadeia sem mudanças', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    const casaCalango = CASA_DOS_BICHOS.calango;
    let st = criarFixtureCap5({
      nivel: 'aventura',
      x: casaCalango.x,
      y: Math.max(0, alturaDoTerreno(casaCalango.x, casaCalango.z)) + 4,
      z: casaCalango.z,
      modo: 'voo',
    });
    st = {
      ...st,
      ilhaNova: {
        ...st.ilhaNova,
        parte2: {
          ...st.ilhaNova.parte2,
          capitulo: 5,
          etapa: 'cantar',
          dados: {
            cadeia: ['sol', 'capim'],
            bichosNaIlha: [],
            seguindo: null,
            ultimoBicho: 'capim',
          },
        },
      },
    };

    st = executarAcaoE(st, {}).estado;
    expect(st.ilhaNova.parte2.dados.seguindo?.bicho).toBe('calango');

    // Chega no capinzal antes do gafanhoto
    st = { ...st, posicao: { ...st.posicao, x: CAPINZAL.x + 5, y: 24, z: CAPINZAL.z + 5 } };
    const res = passo(st, {}, 0.05, { temposMira: new Map() });
    st = res.estado;
    expect(st.ilhaNova.parte2.dados.bichosNaIlha).toEqual([]);
    expect(st.ilhaNova.parte2.dados.cadeia).toEqual(['sol', 'capim']);
    expect(st.ilhaNova.parte2.dados.seguindo?.indoEmbora).toBe(true);
    expect(res.eventos.some(e => e.tipo === 'falaIlha' && e.texto.includes('calango') && e.texto.includes('O que ele come?'))).toBe(true);

    // Após ~4 s indo embora, seguindo limpa sem adicionar na cadeia
    for (let i = 0; i < 45; i += 1) {
      st = passo(st, {}, 0.1, { temposMira: new Map() }).estado;
    }
    expect(st.ilhaNova.parte2.dados.seguindo).toBeNull();
    expect(st.ilhaNova.parte2.dados.bichosNaIlha).toEqual([]);
  });

  it('conclui cadeia no Aventura (3 bichos) e no Desafio (4 bichos com flor->beija-flor), acendendo marca cadeia na hora', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    const trazer = (estadoInicial, bicho, destino = CAPINZAL) => {
      const casa = bicho === 'beija-flor' ? CASA_BEIJA_FLOR : CASA_DOS_BICHOS[bicho];
      const yCasa = bicho === 'gaviao' ? 108 : Math.max(0, alturaDoTerreno(casa.x, casa.z)) + 2;
      let st = { ...estadoInicial, posicao: { ...estadoInicial.posicao, x: casa.x, y: yCasa, z: casa.z, modo: 'voo' } };
      st = executarAcaoE(st, {}).estado;
      expect(st.ilhaNova.parte2.dados.seguindo?.bicho).toBe(bicho);
      const yDest = Math.max(0, alturaDoTerreno(destino.x, destino.z)) + 3;
      st = { ...st, posicao: { ...st.posicao, x: destino.x + 4, y: yDest, z: destino.z + 4, modo: 'voo' } };
      return passo(st, {}, 0.05, { temposMira: new Map() });
    };

    // Aventura: gafanhoto -> calango -> gaviao já acende marca 'cadeia'
    let av = criarFixtureCap5({ nivel: 'aventura' });
    av = {
      ...av,
      ilhaNova: {
        ...av.ilhaNova,
        parte2: {
          ...av.ilhaNova.parte2,
          capitulo: 5,
          etapa: 'cantar',
          dados: { cadeia: ['sol', 'capim'], cadeiaDesafio: ['sol', 'flor'], bichosNaIlha: [], seguindo: null, ultimoBicho: 'capim' },
        },
      },
    };
    av = trazer(av, 'gafanhoto').estado;
    expect(av.caderno.gafanhoto).toBeTruthy();
    av = trazer(av, 'calango').estado;
    const fimAv = trazer(av, 'gaviao');
    expect(fimAv.estado.ilhaNova.parte2.marcas).toContain('cadeia');
    expect(fimAv.estado.ilhaNova.parte2.etapa).toBe('ovo');
    expect(fimAv.eventos.some(e => e.tipo === 'ilhaCanta')).toBe(true);
    expect(fimAv.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovo-cristal')).toBe(true);

    // Desafio: precisa também da 2ª fila (beija-flor até uma flor/arbusto da ilha)
    let df = criarFixtureCap5({ nivel: 'desafio' });
    df = {
      ...df,
      ilhaNova: {
        ...df.ilhaNova,
        parte2: {
          ...df.ilhaNova.parte2,
          capitulo: 5,
          etapa: 'cantar',
          dados: { cadeia: ['sol', 'capim'], cadeiaDesafio: ['sol', 'flor'], bichosNaIlha: [], seguindo: null, ultimoBicho: 'capim' },
        },
      },
    };
    df = trazer(df, 'gafanhoto').estado;
    df = trazer(df, 'calango').estado;
    df = trazer(df, 'gaviao').estado;
    expect(df.ilhaNova.parte2.etapa).toBe('cantar');
    expect(df.ilhaNova.parte2.marcas).not.toContain('cadeia');

    // Chegar perto do tubo descobre tubo-de-lava
    df = { ...df, posicao: { ...df.posicao, x: TUBO.x + 5, y: TUBO.y + 1, z: TUBO.z + 5 } };
    df = passo(df, {}, 0.05, { temposMira: new Map() }).estado;
    expect(df.caderno['tubo-de-lava']).toBeTruthy();

    const arbusto = plantasDaIlha(3).find(pl => pl.tipo === 'arbusto');
    expect(arbusto).toBeTruthy();
    const resBeija = trazer(df, 'beija-flor', arbusto);
    df = resBeija.estado;
    expect(df.ilhaNova.parte2.etapa).toBe('ovo');
    expect(df.ilhaNova.parte2.marcas).toContain('cadeia');
    expect(df.ilhaNova.parte2.dados.cadeiaDesafio).toEqual(['sol', 'flor', 'beija-flor']);
    expect(df.caderno['quem-come-quem']).toBeTruthy();
    expect(df.ilhaNova.dados.ovosProntos).toContain('cristal');
    expect(resBeija.eventos.some(e => e.tipo === 'ilhaCanta')).toBe(true);

    const resNome = confirmarNomeFilhote(df, 'cristal', 'Prisma');
    df = resNome.estado;
    expect(df.ilhaNova.filhotes.cristal?.nome).toBe('Prisma');
    expect(df.ilhaNova.parte2.feitos).toContain(5);
    expect(df.ilhaNova.parte2.capitulo).toBeNull();
    expect(df.caderno['filhote-cristal']).toBeTruthy();
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  AMIGO_DA_PARTE_2,
  CAPITULO_DO_AMIGO,
  CAPITULOS_PARTE_2,
  FUMAROLAS,
  ILHA_MISTERIOSA,
  PISTAS_PARTE_2,
  PRAIA_DO_BERCARIO,
  PRIMEIRA_ETAPA_NA_ILHA,
  PROFUNDIDADES_DAS_PEDRAS,
  alvoDaParte2,
  atualizarIlhaNova,
  atualizarParte2,
  calcularCirculosDeTerra,
  criarEstadoParte2,
  escolherAmigoParte2,
  ilhaDaParte2,
  ilhaMisteriosa,
  normalizarParte2,
  parte1Completa,
  parte2Completa,
  pedraBoa,
  pedrasDoRecife,
  posicaoHomeFilhote,
  precisaConfirmarTrocaParte2,
  serveParaOBercario,
  temPistaParte2,
  textoDaPistaParte2,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { alturaDoTerreno, definirIlhasExtras, ilhasExtras, quadradoDe } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarEstado as criarEstadoJogo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { carregar as carregarSalvo, serializar as serializarSalvo } from '../Games/ilhas-dos-dragoes/salvar.js';

// Garante que estamos testando os módulos reais carregados pelo jogo.
void [atualizarIlhaNova];

const RAIZ = path.resolve(__dirname, '..');

function semImports(conteudo) {
  return conteudo.replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?\r?\n?/gm, '');
}

function criarFixtureParte1Completa({ nivel = 'desafio' } = {}) {
  const base = criarEstadoJogo({
    etapa: 'jogando',
    idade: 'adulto',
    nivel,
    x: -18,
    z: 250,
  });
  const circs = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
  return {
    ...base,
    relogio: { dia: 25, hora: 10 },
    companhia: null,
    ilhaNova: {
      aberta: true,
      dia: 20,
      fase: 3,
      capitulo: 4,
      etapa: 'esperar',
      dados: { ovosProntos: ['agua', 'cristal', 'gelo', 'lua'] },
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

describe('Ilhas dos Dragões — Etapa 2B: base da Parte 2', () => {
  afterEach(() => {
    definirIlhasExtras([]);
  });

  it('copia ilha-parte2.js e cena/pecas-parte2.js da R2 alterando apenas os imports', () => {
    const refIlha = fs.readFileSync(path.join(RAIZ, 'docs/planos/j16-expansao-r2/ilha-parte2.js'), 'utf8');
    const jogoIlha = fs.readFileSync(path.join(RAIZ, 'Games/ilhas-dos-dragoes/ilha-parte2.js'), 'utf8');
    expect(semImports(jogoIlha)).toBe(semImports(refIlha));

    const refPecas = fs.readFileSync(path.join(RAIZ, 'docs/planos/j16-expansao-r2/pecas-parte2.js'), 'utf8');
    const jogoPecas = fs.readFileSync(path.join(RAIZ, 'Games/ilhas-dos-dragoes/cena/pecas-parte2.js'), 'utf8');
    expect(semImports(jogoPecas)).toBe(semImports(refPecas));
  });

  it('migra salvo v2 sem parte2, normaliza campos invalidos e preserva parte2 em ida e volta', () => {
    const antigo = JSON.parse(serializarSalvo(criarFixtureParte1Completa()));
    delete antigo.ilhaNova.parte2;

    const carregadoAntigo = carregarSalvo(JSON.stringify(antigo));
    expect(carregadoAntigo.ok).toBe(true);
    expect(carregadoAntigo.estado.ilhaNova.parte2).toEqual(criarEstadoParte2());

    const normalizado = normalizarParte2({
      capitulo: 5,
      etapa: 'etapa-invalida',
      feitos: [6, 6, 99, 1],
      marcas: ['recife', 'recife', 'inventada'],
      recife: [0, 3, 3, -1, 99, 11],
      medidas: [
        { lugar: 'sul', hora: 'dia', c: 19.2 },
        { lugar: 'sul', hora: 'dia', c: 99 },
        { lugar: 'falso', hora: 'dia', c: 10 },
        { lugar: 'tubo', hora: 'tarde', c: 20 },
      ],
      ninho: { dia: 31 },
      dados: {
        carregando: 'muda',
        pausados: {
          4: { etapa: 'recife', dados: { faltam: 3 } },
          6: { etapa: 'gelo', dados: { entregues: 2 } },
          9: { etapa: 'voar', dados: {} },
        },
      },
    });

    expect(normalizado).toEqual({
      capitulo: 5,
      etapa: 'voar',
      feitos: [6],
      marcas: ['recife'],
      recife: [0, 3, 11],
      medidas: [{ lugar: 'sul', hora: 'dia', c: 19 }],
      ninho: { dia: 31 },
      dados: {
        carregando: 'muda',
        pausados: {
          4: { etapa: 'recife', dados: { faltam: 3 } },
        },
      },
    });

    const completo = JSON.parse(serializarSalvo({
      ...criarFixtureParte1Completa(),
      companhia: 'cristal',
      ilhaNova: {
        ...criarFixtureParte1Completa().ilhaNova,
        parte2: {
          capitulo: 5,
          etapa: 'cadeia',
          feitos: [4],
          marcas: ['recife'],
          recife: [1, 2, 5],
          medidas: [{ lugar: 'sul', hora: 'noite', c: 14 }],
          ninho: { dia: 40 },
          dados: {
            ultimoBicho: 'gafanhoto',
            pausados: {
              6: { etapa: 'gelo', dados: { entregues: 2 } },
            },
          },
        },
      },
    }));

    const ida = carregarSalvo(JSON.stringify(completo));
    expect(ida.ok).toBe(true);
    const volta = JSON.parse(serializarSalvo(ida.estado));
    expect(volta.ilhaNova.parte2).toEqual(completo.ilhaNova.parte2);
  });

  it('carregar() ativa ilhaDaParte2(marcas) em 4/esperar e devolve 12 pedras conforme nivel', () => {
    const salvo = JSON.parse(serializarSalvo(criarFixtureParte1Completa()));
    salvo.ilhaNova.parte2.marcas = ['recife'];
    const carregado = carregarSalvo(JSON.stringify(salvo));
    expect(carregado.ok).toBe(true);
    expect(parte1Completa(carregado.estado.ilhaNova)).toBe(true);

    const extras = ilhasExtras();
    expect(extras).toHaveLength(1);
    expect(extras[0].id).toBe('misteriosa');
    expect(extras[0].marcas).toEqual(['recife']);

    const pedras = pedrasDoRecife();
    expect(pedras).toHaveLength(12);
    expect(PROFUNDIDADES_DAS_PEDRAS).toHaveLength(12);

    const boasPasseio = PROFUNDIDADES_DAS_PEDRAS.filter(p => pedraBoa(p, 'passeio'));
    const boasAventura = PROFUNDIDADES_DAS_PEDRAS.filter(p => pedraBoa(p, 'aventura'));
    const boasDesafio = PROFUNDIDADES_DAS_PEDRAS.filter(p => pedraBoa(p, 'desafio'));
    expect(boasPasseio).toHaveLength(7);
    expect(boasAventura).toHaveLength(7);
    expect(boasDesafio).toHaveLength(6);
  });

  it('nao desloca nenhuma altura da Parte 1 em mais de 0,05 m (sem e com recife)', () => {
    const circulos = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
    const ilBase = {
      ...criarFixtureParte1Completa().ilhaNova,
      terra: circulos,
    };
    const pontos = [
      { nome: 'praia-bercario', x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      ...FUMAROLAS.map((f, i) => ({ nome: `fumarola-${i}`, x: f.x, z: f.z })),
      ...circulos.map((c, i) => ({ nome: `circulo-${i}`, x: c.x, z: c.z })),
      ...['brasa', 'nuvem', 'folha'].map((e) => {
        const h = posicaoHomeFilhote(e, ilBase);
        return { nome: `home-${e}`, x: h.x, z: h.z };
      }),
    ];

    for (let dx = -12; dx <= 12; dx += 4) {
      for (let dz = -12; dz <= 12; dz += 4) {
        const px = PRAIA_DO_BERCARIO.x + dx;
        const pz = PRAIA_DO_BERCARIO.z + dz;
        if (serveParaOBercario(px, pz, 12, 'desafio')) {
          pontos.push({ nome: `bercario-${dx},${dz}`, x: px, z: pz });
        }
      }
    }

    // Amostra de pontos de mudas na ilha (solo seco e praia)
    definirIlhasExtras([ilhaMisteriosa(3)]);
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
      for (const r of [25, 42, 60]) {
        const x = ILHA_MISTERIOSA.x + Math.cos(a) * r;
        const z = ILHA_MISTERIOSA.z + Math.sin(a) * r;
        if (alturaDoTerreno(x, z) > 0.5) {
          pontos.push({ nome: `muda-${Math.round(r)}-${a.toFixed(2)}`, x, z });
        }
      }
    }

    const alturasParte1 = pontos.map((p) => {
      definirIlhasExtras([ilhaMisteriosa(3)]);
      return alturaDoTerreno(p.x, p.z);
    });

    for (const marcas of [[], ['recife']]) {
      definirIlhasExtras([ilhaDaParte2(marcas)]);
      pontos.forEach((p, idx) => {
        const diff = Math.abs(alturaDoTerreno(p.x, p.z) - alturasParte1[idx]);
        expect(diff, `${p.nome} com marcas=${JSON.stringify(marcas)}`).toBeLessThanOrEqual(0.05);
      });
    }
  });

  it('gerencia o hub da Parte 2 em ordem livre, pausa ao trocar e gera as 26 pistas', () => {
    let st = criarFixtureParte1Completa({ nivel: 'aventura' });
    expect(parte1Completa(st.ilhaNova)).toBe(true);
    expect(parte2Completa(st.ilhaNova)).toBe(false);
    expect(temPistaParte2(st)).toBe(true);

    // Ordem livre: começa pelo cap. 6 (gelo)
    expect(precisaConfirmarTrocaParte2(st, 'gelo')).toBeNull();
    st = { ...st, companhia: 'gelo' };
    st = escolherAmigoParte2(st, 'gelo');
    expect(st.ilhaNova.parte2.capitulo).toBe(6);
    expect(st.ilhaNova.parte2.etapa).toBe('voar');

    // Chegar na ilha avança de voar para a 1.ª etapa do capítulo
    st = { ...st, posicao: { ...st.posicao, x: ILHA_MISTERIOSA.x, z: ILHA_MISTERIOSA.z } };
    st = atualizarParte2(st, {}, 0.016).estado;
    expect(st.ilhaNova.parte2.etapa).toBe('medir');

    // Simula progresso parcial e verifica pausa ao trocar para agua (cap. 4)
    st = {
      ...st,
      ilhaNova: {
        ...st.ilhaNova,
        parte2: {
          ...st.ilhaNova.parte2,
          etapa: 'gelo',
          dados: { entregues: 2, faltam: 4 },
        },
      },
    };
    const troca = precisaConfirmarTrocaParte2(st, 'agua');
    expect(troca).toEqual({
      capituloAtual: 6,
      novoCapitulo: 4,
      pergunta: 'Quer deixar a casinha de gelo para depois?',
    });

    st = { ...st, companhia: 'agua', posicao: { ...st.posicao, x: -18, z: 250 } };
    st = escolherAmigoParte2(st, 'agua');
    expect(st.ilhaNova.parte2.capitulo).toBe(4);
    expect(st.ilhaNova.parte2.etapa).toBe('voar');
    expect(st.ilhaNova.parte2.dados.pausados[6]).toEqual({
      etapa: 'gelo',
      dados: { entregues: 2, faltam: 4 },
    });

    // Amigo da Parte 1 não altera o capítulo aberto nem pede confirmação
    expect(precisaConfirmarTrocaParte2(st, 'brasa')).toBeNull();
    const antesBrasa = st;
    expect(escolherAmigoParte2(st, 'brasa')).toBe(antesBrasa);

    // Chamar o gelo de volta retoma etapa e dados pausados
    expect(precisaConfirmarTrocaParte2(st, 'gelo')?.capituloAtual).toBe(4);
    st = { ...st, companhia: 'gelo' };
    st = escolherAmigoParte2(st, 'gelo');
    expect(st.ilhaNova.parte2.capitulo).toBe(6);
    expect(st.ilhaNova.parte2.etapa).toBe('gelo');
    expect(st.ilhaNova.parte2.dados.entregues).toBe(2);

    // Amigo de capítulo concluído não reabre nem pede confirmação
    st = {
      ...st,
      ilhaNova: {
        ...st.ilhaNova,
        parte2: { ...st.ilhaNova.parte2, feitos: [4] },
      },
    };
    expect(precisaConfirmarTrocaParte2(st, 'agua')).toBeNull();
    expect(escolherAmigoParte2(st, 'agua')).toBe(st);

    // Cada amigo da Parte 2 abre o respectivo capítulo e transição voar -> 1.ª etapa na ilha
    for (const cap of CAPITULOS_PARTE_2) {
      const amigo = AMIGO_DA_PARTE_2[cap];
      expect(CAPITULO_DO_AMIGO[amigo]).toBe(cap);
      let sCap = criarFixtureParte1Completa();
      sCap = { ...sCap, companhia: amigo };
      sCap = escolherAmigoParte2(sCap, amigo);
      expect(sCap.ilhaNova.parte2.capitulo).toBe(cap);
      expect(sCap.ilhaNova.parte2.etapa).toBe('voar');
      sCap = { ...sCap, posicao: { ...sCap.posicao, x: ILHA_MISTERIOSA.x, z: ILHA_MISTERIOSA.z } };
      sCap = atualizarParte2(sCap, {}, 0.016).estado;
      expect(sCap.ilhaNova.parte2.etapa).toBe(PRIMEIRA_ETAPA_NA_ILHA[cap]);
    }

    // Todas as 26 chaves de PISTAS_PARTE_2 e formatação nos 3 níveis
    const chavesEsperadas = [
      'p2.hub',
      '4.voar', '4.viveiro', '4.recife', '4.dormir', '4.ver', '4.nome',
      '5.voar', '5.pergunta', '5.cadeia', '5.cantar', '5.nome',
      '6.voar', '6.medir', '6.palha', '6.gelo', '6.montar', '6.nome',
      '7.voar', '7.tartaruga', '7.botar', '7.pergunta', '7.dormir', '7.noite', '7.nome',
      'p2.fim',
    ];
    expect(Object.keys(PISTAS_PARTE_2)).toEqual(chavesEsperadas);

    const rumoEntre = () => 0;
    for (const chave of chavesEsperadas) {
      for (const nivel of ['passeio', 'aventura', 'desafio']) {
        let est = criarFixtureParte1Completa({ nivel });
        if (chave === 'p2.fim') {
          est.ilhaNova.parte2.feitos = [4, 5, 6, 7];
        } else if (chave !== 'p2.hub') {
          const [capStr, et] = chave.split('.');
          const cap = Number(capStr);
          est.companhia = AMIGO_DA_PARTE_2[cap];
          est.ilhaNova.parte2.capitulo = cap;
          est.ilhaNova.parte2.etapa = et;
          est.ilhaNova.parte2.dados = { ultimoBicho: 'gafanhoto', faltam: 2 };
        }
        const alvo = alvoDaParte2(est);
        const pista = textoDaPistaParte2(est, nivel, { pos: est.posicao, alvo, rumoEntre });
        expect(pista.texto).toBeTypeOf('string');
        expect(pista.texto.length).toBeGreaterThan(5);
        expect(pista.texto).not.toContain('{');
        if (chave === 'p2.fim') {
          expect(alvo).toBeNull();
          expect(pista.quadrado).toBeNull();
          expect(pista.guia).toBeNull();
          expect(pista.marco).toBeNull();
        } else {
          expect(alvo).not.toBeNull();
          const quad = quadradoDe(alvo.x, alvo.z);
          if (nivel === 'passeio') {
            expect(pista.guia).not.toBeNull();
            expect(pista.quadrado).toBe(quad);
            expect(pista.marco).not.toBeNull();
          } else if (nivel === 'aventura') {
            expect(pista.guia).toBeNull();
            expect(pista.quadrado).toBe(quad);
            expect(pista.texto).toContain(quad);
          } else {
            expect(pista.guia).toBeNull();
            expect(pista.quadrado).toBeNull();
            expect(pista.marco).toBeNull();
          }
        }
      }
    }
  });
});

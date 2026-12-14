// Revisão do Claude das Etapas 2C e 2D (2026-12-14): o que a revisão achou e corrigiu.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CAPINZAL,
  CASA_BEIJA_FLOR,
  CASA_DOS_BICHOS,
  ENTRADAS_ORIGINAIS,
  LADOS,
  PISCINA,
  PRAIA_DO_BERCARIO,
  calcularCirculosDeTerra,
  criarEstadoParte2,
  fecharCenaParte2,
  ilhaDaParte2,
  nomePendenteParte2,
  plantasDaIlha,
  retomarAoCarregar,
  TUBO,
  criarIlhaParte2Cena,
  textoDaPistaParte2,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import { criarEstado, executarAcaoE, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

function fixtureParte2({ nivel = 'desafio', companhia = 'cristal', parte2 = {} } = {}) {
  const base = criarEstado({ etapa: 'jogando', idade: 'adulto', poderes: [...PODERES_IDS], nivel, x: -18, z: 250 });
  return {
    ...base,
    companhia,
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
      terra: calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3),
      mudas: [],
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      parte2: { ...criarEstadoParte2(), ...parte2 },
    },
  };
}

/** Chama o bicho na casa dele e chega com ele ao destino (o capinzal ou um arbusto). */
function trazer(estado, bicho, destino = CAPINZAL) {
  const casa = bicho === 'beija-flor' ? CASA_BEIJA_FLOR : CASA_DOS_BICHOS[bicho];
  const yCasa = bicho === 'gaviao' ? 108 : Math.max(0, alturaDoTerreno(casa.x, casa.z)) + 2;
  let st = { ...estado, posicao: { ...estado.posicao, x: casa.x, y: yCasa, z: casa.z, modo: 'voo' } };
  st = executarAcaoE(st, {}).estado;
  expect(st.ilhaNova.parte2.dados.seguindo?.bicho).toBe(bicho);
  const yDest = Math.max(0, alturaDoTerreno(destino.x, destino.z)) + 3;
  st = { ...st, posicao: { ...st.posicao, x: destino.x + 4, y: yDest, z: destino.z + 4, modo: 'voo' } };
  return passo(st, {}, 0.05, { temposMira: new Map() });
}

const CANTAR = {
  capitulo: 5,
  etapa: 'cantar',
  marcas: ['recife'],
  dados: { cadeia: ['sol', 'capim'], cadeiaDesafio: ['sol', 'flor'], bichosNaIlha: [], seguindo: null, ultimoBicho: 'capim' },
};

describe('Ilhas dos Dragões — revisão das Etapas 2C e 2D', () => {
  afterEach(() => {
    definirIlhasExtras([]);
  });

  it('no Desafio, o beija-flor vale antes da fila principal (a comida dele, a flor, sempre está lá)', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    const arbusto = plantasDaIlha(3).find(pl => pl.tipo === 'arbusto');
    let st = fixtureParte2({ parte2: CANTAR });

    const resBeija = trazer(st, 'beija-flor', arbusto);
    st = resBeija.estado;
    expect(st.ilhaNova.parte2.dados.bichosNaIlha).toEqual(['beija-flor']);
    expect(st.ilhaNova.parte2.dados.cadeiaDesafio).toEqual(['sol', 'flor', 'beija-flor']);
    expect(st.ilhaNova.parte2.etapa).toBe('cantar');
    expect(resBeija.eventos.some(e => e.tipo === 'falaIlha' && e.texto.includes('O que ele come?'))).toBe(false);

    // A pista volta para a fila principal: quem come capim, e não “quem come beija-flor”.
    const pista = textoDaPistaParte2(st, 'passeio').texto;
    expect(pista).toContain('quem come capim');
    expect(pista).not.toContain('beija-flor');

    // A fila principal continua exigindo a ordem.
    const resGaviao = trazer(st, 'gaviao');
    expect(resGaviao.estado.ilhaNova.parte2.dados.seguindo?.indoEmbora).toBe(true);
    expect(resGaviao.estado.ilhaNova.parte2.dados.bichosNaIlha).toEqual(['beija-flor']);

    st = trazer(st, 'gafanhoto').estado;
    st = trazer(st, 'calango').estado;
    const fim = trazer(st, 'gaviao');
    expect(fim.estado.ilhaNova.parte2.etapa).toBe('ovo');
    expect(fim.estado.ilhaNova.parte2.marcas).toContain('cadeia');
    expect(fim.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovo-cristal')).toBe(true);
  });

  it('a pista do Canto fala do elo antes do próximo bicho', () => {
    const st = fixtureParte2({
      nivel: 'aventura',
      parte2: { ...CANTAR, dados: { ...CANTAR.dados, bichosNaIlha: ['gafanhoto'], ultimoBicho: 'gafanhoto' } },
    });
    const pista = textoDaPistaParte2(st, 'passeio').texto;
    expect(pista).toContain('quem come gafanhoto');
    expect(pista).toContain('Cânion Cantante');
  });

  for (const [cap, especie, cena] of [[4, 'agua', 'ovo-agua'], [5, 'cristal', 'ovo-cristal']]) {
    it(`cap. ${cap}: fechar a cena do ovo leva ao nome, e recarregar no meio dela reabre o nome`, () => {
      const st = fixtureParte2({
        companhia: null,
        parte2: { capitulo: cap, etapa: 'ovo', marcas: cap === 4 ? ['recife'] : ['recife', 'cadeia'] },
      });
      expect(nomePendenteParte2(st.ilhaNova)).toBeNull();

      // Fim normal da cena.
      const fim = fecharCenaParte2(st, cena);
      expect(fim.nome).toBe(especie);
      expect(fim.estado.ilhaNova.parte2.etapa).toBe('nome');
      expect(nomePendenteParte2(fim.estado.ilhaNova)).toBe(especie);

      // A página fechou no meio da cena: o salvo está em `ovo`.
      const recarregado = carregar(serializar(st));
      expect(recarregado.ok).toBe(true);
      const retomado = retomarAoCarregar(recarregado.estado);
      expect(retomado.ilhaNova.parte2.etapa).toBe('nome');
      expect(nomePendenteParte2(retomado.ilhaNova)).toBe(especie);

      // Com o filhote já nomeado, nada fica pendente.
      const nomeado = {
        ...retomado,
        ilhaNova: { ...retomado.ilhaNova, filhotes: { ...retomado.ilhaNova.filhotes, [especie]: { nome: 'X', dia: 26 } } },
      };
      expect(nomePendenteParte2(nomeado.ilhaNova)).toBeNull();
    });
  }

  it('cap. 4: a cena do ovo começa com ela em pé na grama, olhando a piscina (vista da R2)', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    let st = fixtureParte2({ companhia: null, parte2: { capitulo: 4, etapa: 'ver', marcas: ['recife'] } });
    st = { ...st, posicao: { ...st.posicao, x: PISCINA.x + 9, y: 12, z: PISCINA.z - 6, modo: 'voo', velocidade: 20 } };
    const res = passo(st, {}, 0.05, { temposMira: new Map() });
    expect(res.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovo-agua')).toBe(true);
    const p = res.estado.posicao;
    expect(p.modo).toBe('chao');
    expect(p.velocidade).toBe(0);
    expect(alturaDoTerreno(p.x, p.z)).toBeGreaterThan(0.2);
    expect(p.y).toBeCloseTo(alturaDoTerreno(p.x, p.z), 6);
    const dist = Math.hypot(p.x - PISCINA.x, p.z - PISCINA.z);
    expect(dist).toBeCloseTo(PISCINA.raio + 8, 6);
    const rumo = ((Math.atan2(PISCINA.x - p.x, -(PISCINA.z - p.z)) * 180) / Math.PI + 360) % 360;
    expect(Math.abs(((p.direcao - rumo + 540) % 360) - 180)).toBeLessThan(0.01);
  });

  it('cenas que não são da Parte 2 não mexem no estado', () => {
    const st = fixtureParte2({ parte2: { capitulo: 4, etapa: 'ovo' } });
    const res = fecharCenaParte2(st, 'choca');
    expect(res.nome).toBeNull();
    expect(res.estado).toBe(st);
  });

  it('as cenas dos ovos moram no pedaço: câmera, peças e a hora da casca', () => {
    definirIlhasExtras([ilhaDaParte2(['recife'])]);
    const cena = new THREE.Scene();
    const c = criarIlhaParte2Cena(cena);
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1000);
    expect(c.quadroDaCena('choca', 0, 1, {}, cam)).toBeNull();
    expect(c.duracaoDaCena('choca')).toBeNull();
    expect(c.duracaoDaCena('ovo-agua')).toBe(10);
    expect(c.duracaoDaCena('ovo-cristal')).toBe(12);

    // Ovo-d’água: a câmera fica do lado da terra e olha a piscina; a casca solta aos 8,2 s.
    expect(c.quadroDaCena('ovo-agua', 1, 3, {}, cam).casca).toBeNull();
    const alvo = new THREE.Vector3();
    cam.getWorldDirection(alvo);
    const paraPiscina = new THREE.Vector3(PISCINA.x, -0.4, PISCINA.z).sub(cam.position).normalize();
    expect(alvo.dot(paraPiscina)).toBeGreaterThan(0.999);
    expect(cena.getObjectByName('cena-ovo-agua').visible).toBe(true);
    const casca = c.quadroDaCena('ovo-agua', 1, 8.3, {}, cam).casca;
    const ang = (LADOS.piscina + 150) * (Math.PI / 180);
    expect(casca.x).toBeCloseTo(PISCINA.x + Math.cos(ang) * 2.2, 6);
    expect(casca.z).toBeCloseTo(PISCINA.z + Math.sin(ang) * 2.2, 6);

    // Ovo-cristal: começa no capinzal e termina olhando o tubo; a casca solta aos 10,7 s.
    expect(c.quadroDaCena('ovo-cristal', 1, 5, {}, cam).casca).toBeNull();
    cam.getWorldDirection(alvo);
    const paraTubo = new THREE.Vector3(TUBO.x, TUBO.y + 2, TUBO.z).sub(cam.position).normalize();
    expect(alvo.dot(paraTubo)).toBeGreaterThan(0.999);
    expect(c.quadroDaCena('ovo-cristal', 1, 11, {}, cam).casca).toEqual({ x: TUBO.x, y: TUBO.y + 0.5, z: TUBO.z });

    c.encerrarCenas();
    expect(cena.getObjectByName('cena-ovo-agua').visible).toBe(false);
    expect(cena.getObjectByName('cena-ovo-cristal').visible).toBe(false);
    c.descartar();
  });
});

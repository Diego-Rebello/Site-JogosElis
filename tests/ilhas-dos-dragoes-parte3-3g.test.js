import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { estaNoSantuario, AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { ENTRADAS } from '../Games/ilhas-dos-dragoes/dados.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import * as expansaoMod from '../Games/ilhas-dos-dragoes/expansao.js';
import { acaoPerto, dormirNoNinho, executarAcaoE, passo } from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import {
  ORDEM_DOS_FILHOTES, SANTUARIO, aneisDaLicao, criarEstadoParte3, dadosDoCartaoFinal, estadoFilhotesEscola,
  fecharCenaParte3, indiceAnelMaisAlto, lugarDoFilhote, lugarNoSantuario, ordemDaFila, posicoesNaPraiaParte3,
  textoDaPistaParte3, topoPalmeiraCochilo,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import {
  andarAtePonto, criarFixtureParte3, pousarNoAlvoComShift, rumoPara, voarAtePonto,
} from './apoio/ilhas-parte3.js';

const DT = 1 / 20;
const DA_PARTE_3 = ['primeiro-voo', 'voo-em-v', 'festa-dos-filhotes'];
const DA_ILHA = ENTRADAS.filter(e => e.aba === 'misteriosa').map(e => e.id);
const naAba = estado => DA_ILHA.filter(id => estado.caderno[id]).length;
const parte3 = estado => estado.ilhaNova.parte3;

/** A Parte 2 acabou: os 7 têm nome, 26 de 29 no caderno, e a ilha chama no dia seguinte. */
function fimDaParte2(nivel) {
  const base = criarFixtureParte3({ nivel, etapa: 'esperar' });
  const caderno = { ...base.caderno };
  for (const id of DA_ILHA) if (!DA_PARTE_3.includes(id)) caderno[id] = { dia: 30, quadrado: 'C7' };
  return {
    ...base,
    relogio: { dia: 49, hora: 23 },
    caderno,
    ilhaNova: { ...base.ilhaNova, parte3: { ...criarEstadoParte3(), etapa: 'esperar', diaAbre: 50 } },
  };
}

/** Uma partida que guarda os eventos e, se pedido, salva e carrega de verdade no meio do caminho. */
function partida(inicial) {
  const p = { estado: inicial, eventos: [] };
  p.recebe = (r) => { p.estado = r.estado; p.eventos.push(...(r.eventos ?? [])); return r; };
  p.espera = (ate, maximo = 1200) => {
    for (let i = 0; i < maximo && !ate(p.estado); i += 1) p.recebe(passo(p.estado, {}, DT, { temposMira: new Map() }));
    expect(ate(p.estado)).toBe(true);
  };
  p.recarrega = () => {
    const r = carregar(serializar(p.estado));
    expect(r.ok).toBe(true);
    p.estado = { ...r.estado, etapa: 'jogando' };
  };
  return p;
}

/**
 * Voa até um ponto. O robô não freia: se ficar dando voltas em torno dele, toma distância e tenta de novo,
 * como uma pessoa faria.
 */
function voar(p, alvo, opcoes = {}) {
  for (let vez = 0; vez < 6; vez += 1) {
    const r = p.recebe(voarAtePonto(p.estado, alvo, { alcance: 4.5, maxPassos: 300, ...opcoes }));
    if (r.chegou) return;
    const rumo = vez * (Math.PI / 3);
    p.recebe(voarAtePonto(
      p.estado,
      { x: alvo.x + Math.sin(rumo) * 45, y: alvo.y + 4, z: alvo.z + Math.cos(rumo) * 45 },
      { ...opcoes, alcance: 12, maxPassos: 160 },
    ));
  }
  throw new Error(`o robô não chegou a ${JSON.stringify(alvo)}`);
}

function fazerLicao(p, licao, nivel, { noMeio = null } = {}) {
  const { circulo } = parte3(p.estado);
  const primeiro = ordemDaFila(p.estado.ilhaNova)[0];
  const naPraia = posicoesNaPraiaParte3(circulo, ordemDaFila(p.estado.ilhaNova))[primeiro];
  p.recebe(andarAtePonto(p.estado, naPraia, { alcance: 3.5 }));
  expect(acaoPerto(p.estado)?.acao).toBe('comecar-licao');
  p.recebe(executarAcaoE(p.estado));
  const aneis = aneisDaLicao(licao, nivel, alturaDoTerreno, circulo);
  const alto = indiceAnelMaisAlto(aneis);
  aneis.forEach((a, i) => {
    voar(p, a, { pararNoAnel: i });
    if (licao === 2 && i === alto) {
      expect(parte3(p.estado).dados.geloRecusou).toBe(true);
      voar(p, { x: a.x - Math.sin(a.giro) * 16, y: a.y, z: a.z - Math.cos(a.giro) * 16 }, { alcance: 8 });
      voar(p, a, { pararNoAnel: i });
    }
    expect(parte3(p.estado).anel).toBe(i + 1);
  });
  if (licao === 3) {
    const topo = topoPalmeiraCochilo();
    voar(p, { x: topo.x - 60, y: 34, z: topo.z - 40 }, { alcance: 15 }); // por fora do morro do Ninho
    voar(p, { x: topo.x, y: topo.y + 1, z: topo.z });
    expect(acaoPerto(p.estado)?.acao).toBe('acordar-lua');
    p.recebe(executarAcaoE(p.estado));
  }
  noMeio?.();
  if (licao === 3) voar(p, { x: circulo.x - 60, y: 30, z: circulo.z + 20 }, { alcance: 15 });
  p.recebe(pousarNoAlvoComShift(p.estado, circulo));
  p.espera(e => parte3(e).licao !== licao || parte3(e).etapa !== 'escola');
}

function voarAoSantuario(p, parar = () => false) {
  for (let i = 0; i < 3000 && parte3(p.estado).etapa === 'grande-voo' && !parar(p.estado); i += 1) {
    const q = p.estado.posicao;
    const dif = ((rumoPara(q, SANTUARIO) - q.direcao + 540) % 360) - 180;
    p.recebe(passo(p.estado, {
      frente: Math.abs(dif) < 60,
      esquerda: dif < -4,
      direita: dif > 4,
      subir: q.modo !== 'voo' || q.y < 45,
      descer: q.modo === 'voo' && q.y > 50,
    }, DT, { temposMira: new Map() }));
  }
}

function jogarTudo(nivel, { recarregando = false } = {}) {
  const p = partida(fimDaParte2(nivel));
  const salvar = () => { if (recarregando) p.recarrega(); };
  expect(naAba(p.estado)).toBe(26);
  salvar();

  // Dormir no Ninho: às 6h do dia 50 a ilha chama, e ela voa do Ninho até lá.
  p.recebe(dormirNoNinho(p.estado));
  expect(p.estado.relogio).toEqual({ dia: 50, hora: 6 });
  expect(parte3(p.estado).etapa).toBe('abertura');
  salvar();
  const { circulo } = parte3(p.estado);
  const abriu = () => p.eventos.some(e => e.cena === 'p3-abertura');
  for (let i = 0; i < 400 && !abriu(); i += 1) {
    p.recebe(voarAtePonto(p.estado, { x: circulo.x, y: 25, z: circulo.z }, { alcance: 6, maxPassos: 20, rapido: true }));
  }
  expect(abriu()).toBe(true);
  p.recebe(fecharCenaParte3(p.estado, 'p3-abertura'));
  p.recebe(pousarNoAlvoComShift(p.estado, circulo));

  for (const licao of [1, 2, 3]) {
    expect(parte3(p.estado)).toMatchObject({ etapa: 'escola', licao, emAula: false });
    salvar();
    fazerLicao(p, licao, nivel);
  }
  expect(parte3(p.estado).etapa).toBe('grande-voo');
  salvar();

  voarAoSantuario(p);
  expect(parte3(p.estado).etapa).toBe('chegada');
  salvar();
  p.recebe(fecharCenaParte3(p.estado, 'p3-chegada'));
  expect(parte3(p.estado).etapa).toBe('esperar-noite');
  expect(naAba(p.estado)).toBe(28);
  salvar();

  p.recebe(pousarNoAlvoComShift(p.estado, SANTUARIO));
  if (p.estado.relogio.hora >= 6 && p.estado.relogio.hora < 19) p.recebe(dormirNoNinho(p.estado));
  p.espera(e => parte3(e).etapa === 'festa');
  salvar();
  p.espera(e => parte3(e).etapa === 'fim');
  return p;
}

beforeEach(() => definirExpansao(expansaoMod));
afterEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 3G: a Parte 3 de ponta a ponta', () => {
  it.each([
    ['passeio', false], ['aventura', false], ['desafio', false], ['desafio', true],
  ])('do fim da Parte 2 ao cartão final (%s, recarregando em cada etapa: %s)', (nivel, recarregando) => {
    const p = jogarTudo(nivel, { recarregando });

    expect(parte3(p.estado).etapa).toBe('fim');
    expect(p.eventos.filter(e => e.tipo === 'cartaoFinalParte3')).toHaveLength(1);
    for (const id of DA_PARTE_3) {
      expect(p.eventos.filter(e => e.tipo === 'descoberta' && e.id === id), id).toHaveLength(1);
    }
    expect(naAba(p.estado)).toBe(29);
    const cartao = dadosDoCartaoFinal(p.estado, 'Elis');
    expect(cartao.noCaderno).toBe('29 de 29');
    expect(cartao.filhotes.map(f => f.nome)).toEqual(['Fagulha', 'Garoa', 'Broto', 'Marola', 'Quartzo', 'Geada', 'Luar']);

    // Os 7 moram no Santuário, cada um no seu lugar, com os 7 adultos.
    const deNoite = { ...p.estado, relogio: { ...p.estado.relogio, hora: 22 } };
    for (const esp of ORDEM_DOS_FILHOTES) {
      expect(lugarDoFilhote(deNoite, esp)).toMatchObject({ visita: false, x: lugarNoSantuario(esp).x, z: lugarNoSantuario(esp).z });
    }
    expect(AMIGOS_IDS.filter(id => estaNoSantuario(deNoite, id)).length).toBeGreaterThan(0);

    // Ida e volta limpa: nada muda ao salvar de novo, e nada de passageiro vai junto.
    const texto = serializar(p.estado);
    for (const chave of ['bandoParte3', 'tempoFestaParte3', 'passeioParte3']) expect(texto).not.toContain(chave);
    const volta = carregar(texto);
    expect(volta.ok).toBe(true);
    expect(volta.estado.ilhaNova).toEqual(p.estado.ilhaNova);
    expect(volta.estado.caderno).toEqual(p.estado.caderno);
  }, 60000);
});

describe('Ilhas dos Dragões — Etapa 3G: recarregar em cada etapa', () => {
  const recarregado = (estado) => {
    const p = partida(estado);
    p.recarrega();
    expect(Object.keys(p.estado.ilhaNova.filhotes).sort()).toEqual([...ORDEM_DOS_FILHOTES].sort());
    expect(p.estado.ilhaNova.filhotes).toEqual(estado.ilhaNova.filhotes);
    return p;
  };

  it.each(['esperar', 'abertura', 'escola', 'grande-voo', 'chegada', 'esperar-noite', 'festa', 'fim'])(
    'um salvo em “%s” volta na mesma etapa, com os 7 e com a mesma pista',
    (etapa) => {
      const antes = criarFixtureParte3({ etapa });
      const p = recarregado(antes);
      expect(parte3(p.estado)).toEqual(parte3(antes));
      expect(textoDaPistaParte3(p.estado, 'desafio')).toEqual(textoDaPistaParte3(antes, 'desafio'));
      // E o primeiro segundo depois de carregar não perde nem repete filhote.
      for (let i = 0; i < 20; i += 1) p.recebe(passo(p.estado, {}, DT, { temposMira: new Map() }));
      expect(Object.keys(p.estado.ilhaNova.filhotes)).toHaveLength(7);
      const { bandoParte3 } = p.estado;
      if (bandoParte3) expect(Object.keys(bandoParte3.filhotes).sort()).toEqual([...ORDEM_DOS_FILHOTES].sort());
    },
  );

  it.each([1, 2, 3])('recarregar no meio da lição %i não perde filhote, e a lição termina', (licao) => {
    const p = partida(criarFixtureParte3({ etapa: 'escola', licao }));
    let meio = null;
    fazerLicao(p, licao, 'desafio', { noMeio: () => { meio = p.estado; } });
    expect(parte3(meio).emAula).toBe(true);

    const q = recarregado(meio);
    for (let i = 0; i < 5; i += 1) q.recebe(passo(q.estado, {}, DT, { temposMira: new Map() }));
    expect(parte3(q.estado)).toMatchObject({ etapa: 'escola', licao });
    expect(estadoFilhotesEscola(q.estado).map(f => f.especie)).toEqual(ordemDaFila(q.estado.ilhaNova));
    // Do ponto em que voltou, pousar ainda termina a lição.
    const { circulo } = parte3(q.estado);
    q.recebe(pousarNoAlvoComShift(q.estado, circulo));
    q.espera(e => parte3(e).licao !== licao || parte3(e).etapa !== 'escola');
  });

  it('recarregar no meio do voo: os 7 voltam ao V e o voo chega', () => {
    const p = partida(criarFixtureParte3({ etapa: 'grande-voo' }));
    const falta = e => Math.hypot(e.posicao.x - SANTUARIO.x, e.posicao.z - SANTUARIO.z);
    const caminho = falta(p.estado);
    voarAoSantuario(p, e => falta(e) < caminho / 2);
    expect(parte3(p.estado).etapa).toBe('grande-voo');
    const q = recarregado(p.estado);
    voarAoSantuario(q);
    expect(parte3(q.estado).etapa).toBe('chegada');
    expect(Object.keys(q.estado.bandoParte3.filhotes)).toHaveLength(7);
  });
});

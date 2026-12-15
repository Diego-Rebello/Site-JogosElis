// Revisão do Claude das Etapas 2E, 2F e 2G: o que os testes do executor não pegavam, jogando com passo().
import { afterEach, describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import {
  ALTURA_VOO_BAIXO_TARTARUGA,
  LUGARES_DO_FRIO,
  NINHO_TARTARUGA,
  PISTAS_PARTE_2,
  PISTAS_VARIANTES_PARTE_2,
  PONTO_DO_FRIO,
  PRAIA_DO_BERCARIO,
  ROTA_DA_TARTARUGA,
  TARTARUGA_DA_LAGOA,
  alvoDaParte2,
  calcularCirculosDeTerra,
  criarEstadoParte2,
  dormirAteLuaCheia,
  escolherAmigoParte2,
  ilhaDaParte2,
  proximaLuaCheia,
  textoDaPistaParte2,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import { PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { ESTRELAS_DO_MUNDO } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import {
  acaoPerto, criarEstado, dormirNoNinho, executarAcaoE, passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { faseDaLua } from '../Games/ilhas-dos-dragoes/tempo.js';

const N = NINHO_TARTARUGA;

function fixture({ nivel = 'aventura', dia = 12, hora = 11, x = -18, z = 250, modo = 'chao', companhia = 'lua' } = {}) {
  const base = criarEstado({ etapa: 'jogando', idade: 'adulto', poderes: [...PODERES_IDS], nivel, x, z, modo });
  definirIlhasExtras([ilhaDaParte2([])]);
  return {
    ...base,
    relogio: { dia, hora },
    posicao: { ...base.posicao, x, z, y: modo === 'nadando' ? 0.2 : Math.max(0, alturaDoTerreno(x, z)), modo },
    estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    companhia,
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
      bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
      filhotes: { brasa: { nome: 'F', dia: 20 }, nuvem: { nome: 'G', dia: 20 }, folha: { nome: 'B', dia: 21 } },
      terra: calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3),
      ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
      parte2: criarEstadoParte2(),
    },
  };
}

const rumoPara = (p, a) => (((Math.atan2(a.x - p.x, -(a.z - p.z)) * 180) / Math.PI) % 360 + 360) % 360;

/** Fica de noite no dia da Lua cheia, com a Luz acesa, como depois do “Dormir até a noite da Lua cheia”. */
function noiteComLuz() {
  let est = fixture({ dia: 12, hora: 21 });
  est = escolherAmigoParte2(est, 'lua');
  est.ilhaNova.parte2 = { ...est.ilhaNova.parte2, etapa: 'dormir', dados: { diaLuaCheia: 17 } };
  est = dormirAteLuaCheia(est, dormirNoNinho);
  expect(acaoPerto(est)?.acao).toBe('acender-luz-lua');
  return executarAcaoE(est).estado;
}

describe('J16 Parte 2 — revisão das Etapas 2E a 2G', () => {
  afterEach(() => definirIlhasExtras([]));

  it('cap. 7: seguindo a seta da pista, ela leva a tartaruga pelo mar sem pisar em terra (a reta cruza a Ilha do Ninho)', () => {
    // A reta da Lagoa ao ninho passa por terra: é isso que a seta precisa contornar.
    definirIlhasExtras([ilhaDaParte2([])]);
    const terraNaReta = Array.from({ length: 100 }, (_, i) => i / 100).some((u) => alturaDoTerreno(
      TARTARUGA_DA_LAGOA.x + (N.x - TARTARUGA_DA_LAGOA.x) * u,
      TARTARUGA_DA_LAGOA.z + (N.z - TARTARUGA_DA_LAGOA.z) * u,
    ) > 0);
    expect(terraNaReta).toBe(true);
    for (let i = 0; i < ROTA_DA_TARTARUGA.length - 1; i += 1) {
      const a = ROTA_DA_TARTARUGA[i];
      const b = ROTA_DA_TARTARUGA[i + 1];
      for (let u = 0; u <= 1; u += 0.02) expect(alturaDoTerreno(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u)).toBeLessThan(-0.3);
    }

    let est = fixture({ x: TARTARUGA_DA_LAGOA.x + 2, z: TARTARUGA_DA_LAGOA.z + 2, modo: 'nadando' });
    est = escolherAmigoParte2(est, 'lua');
    est.ilhaNova.parte2 = { ...est.ilhaNova.parte2, etapa: 'tartaruga' };
    est = executarAcaoE(est).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('botar');
    expect(textoDaPistaParte2(est, 'aventura').texto).toContain(PISTAS_VARIANTES_PARTE_2['7.botar-rota']);

    let tempo = 0;
    for (let i = 0; i < 15 * 400 && !est.ilhaNova.parte2.dados?.botando; i += 1) {
      const alvo = alvoDaParte2(est);
      const dif = ((rumoPara(est.posicao, alvo) - est.posicao.direcao + 540) % 360) - 180;
      est = passo(est, { frente: Math.abs(dif) < 70, esquerda: dif < -4, direita: dif > 4 }, 1 / 15).estado;
      tempo += 1 / 15;
      expect(est.posicao.modo).toBe('nadando');
      expect(est.ilhaNova.parte2.dados?.tartaruga?.esperando ?? false).toBe(false);
    }
    expect(est.ilhaNova.parte2.dados?.botando).toBe(true);
    expect(tempo).toBeLessThan(260);
  });

  it('cap. 7: voando baixo, rente ao mar, ela também guia a tartaruga, que acompanha a velocidade dela', () => {
    let est = fixture({ x: TARTARUGA_DA_LAGOA.x + 2, z: TARTARUGA_DA_LAGOA.z + 2, modo: 'nadando' });
    est = escolherAmigoParte2(est, 'lua');
    est.ilhaNova.parte2 = { ...est.ilhaNova.parte2, etapa: 'tartaruga' };
    est = executarAcaoE(est).estado;
    est = { ...est, posicao: { ...est.posicao, modo: 'voo', y: 2.5, velocidade: 10, vy: 0 } };
    let tempo = 0;
    let maior = 0;
    for (let i = 0; i < 15 * 120 && !est.ilhaNova.parte2.dados?.botando; i += 1) {
      const alvo = alvoDaParte2(est);
      const dif = ((rumoPara(est.posicao, alvo) - est.posicao.direcao + 540) % 360) - 180;
      const y = est.posicao.y;
      est = passo(est, {
        frente: true, esquerda: dif < -4, direita: dif > 4, subir: est.posicao.modo !== 'voo' || y < 1.8, descer: y > 3,
      }, 1 / 15).estado;
      tempo += 1 / 15;
      expect(est.posicao.y).toBeLessThanOrEqual(ALTURA_VOO_BAIXO_TARTARUGA);
      const tp = est.ilhaNova.parte2.dados?.tartaruga;
      if (tp) {
        expect(tp.esperando).toBe(false);
        expect(alturaDoTerreno(tp.x, tp.z)).toBeLessThan(-0.15);
        maior = Math.max(maior, Math.hypot(tp.x - est.posicao.x, tp.z - est.posicao.z));
      }
    }
    expect(est.ilhaNova.parte2.dados?.botando).toBe(true);
    expect(maior).toBeLessThan(10);
    expect(tempo).toBeLessThan(60);

    // Voando alto, ela espera, e a pista diz como voltar.
    let alto = fixture({ x: TARTARUGA_DA_LAGOA.x + 2, z: TARTARUGA_DA_LAGOA.z + 2, modo: 'nadando' });
    alto = escolherAmigoParte2(alto, 'lua');
    alto.ilhaNova.parte2 = { ...alto.ilhaNova.parte2, etapa: 'tartaruga' };
    alto = executarAcaoE(alto).estado;
    alto = { ...alto, posicao: { ...alto.posicao, modo: 'voo', y: ALTURA_VOO_BAIXO_TARTARUGA + 4, velocidade: 10, vy: 0 } };
    alto = passo(alto, {}, 0.1).estado;
    expect(alto.ilhaNova.parte2.dados.tartaruga.esperando).toBe(true);
    expect(textoDaPistaParte2(alto, 'aventura').texto).toContain('voando baixo');
  });

  it('cap. 7: com a Luz acesa e ela passando voando baixo por cima do mar, as 10 chegam ao mar em ≤ 40 s', () => {
    let est = noiteComLuz();
    const a = (N.rumoDoMar * Math.PI) / 180;
    const P = { x: N.x + Math.cos(a) * 15, z: N.z + Math.sin(a) * 15 };
    // Voando sem freio ela não para: passa por cima do ponto e dá a volta.
    est = { ...est, posicao: { ...est.posicao, y: 4, modo: 'voo', velocidade: 8 } };
    let tempo = 0;
    let saiu = false;
    let cena = false;
    for (let i = 0; i < 15 * 40 && !cena; i += 1) {
      const dif = ((rumoPara(est.posicao, P) - est.posicao.direcao + 540) % 360) - 180;
      const r = passo(est, { frente: true, esquerda: dif < -4, direita: dif > 4, subir: est.posicao.y < 4 }, 1 / 15);
      est = r.estado;
      tempo += 1 / 15;
      expect(Number.isFinite(est.posicao.y)).toBe(true);
      if (Math.hypot(est.posicao.x - N.x, est.posicao.z - N.z) > 25) saiu = true;
      cena = r.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovo-lua');
    }
    expect(saiu).toBe(true);
    expect(cena).toBe(true);
    expect(tempo).toBeLessThanOrEqual(40);
  });

  it('cap. 7: com a Luz acesa mas ela na areia, elas esperam perto do ninho', () => {
    let est = noiteComLuz();
    for (let i = 0; i < 100; i += 1) est = passo(est, {}, 0.2).estado;
    for (const t of est.ilhaNova.parte2.dados.tartaruguinhas) {
      expect(Math.hypot(t.x - N.x, t.z - N.z)).toBeLessThanOrEqual(3);
      expect(t.noMar).toBe(false);
    }
  });

  it('cap. 7: se o dia respondido já passou, o sono vai à próxima Lua cheia e nunca volta o relógio', () => {
    let est = fixture({ dia: 19, hora: 10 });
    est = escolherAmigoParte2(est, 'lua');
    est.ilhaNova.parte2 = { ...est.ilhaNova.parte2, etapa: 'dormir', dados: { diaLuaCheia: 17 } };
    const depois = dormirAteLuaCheia(est, dormirNoNinho);
    expect(depois.relogio).toEqual({ dia: proximaLuaCheia(19), hora: 19.5 });
    expect(faseDaLua(depois.relogio.dia)).toBe(2);
    expect(depois.ilhaNova.parte2.dados.diaLuaCheia).toBe(depois.relogio.dia);

    let tarde = fixture({ dia: 17, hora: 22 });
    tarde = escolherAmigoParte2(tarde, 'lua');
    tarde.ilhaNova.parte2 = { ...tarde.ilhaNova.parte2, etapa: 'dormir', dados: { diaLuaCheia: 17 } };
    expect(dormirAteLuaCheia(tarde, dormirNoNinho).relogio).toEqual({ dia: 17, hora: 22 });
  });

  it('cap. 6: acabadas as medidas desta hora, a pista manda dormir até a outra; no Passeio só pede a praia e a sombra', () => {
    let est = fixture({ companhia: 'gelo', hora: 10 });
    est = escolherAmigoParte2(est, 'gelo');
    est.ilhaNova.parte2 = { ...est.ilhaNova.parte2, etapa: 'medir', dados: {} };
    expect(textoDaPistaParte2(est, 'aventura').texto).toContain(PISTAS_PARTE_2['6.medir']);
    for (const l of LUGARES_DO_FRIO) {
      const pt = PONTO_DO_FRIO[l.id];
      est = { ...est, posicao: { ...est.posicao, x: pt.x, y: Math.max(0, alturaDoTerreno(pt.x, pt.z)), z: pt.z, modo: 'chao' } };
      expect(acaoPerto(est)?.acao).toBe('anotar-frio');
      est = executarAcaoE(est).estado;
    }
    expect(textoDaPistaParte2(est, 'aventura').texto).toContain(PISTAS_VARIANTES_PARTE_2['6.medir-noite']);
    expect(alvoDaParte2(est).nome).toContain('Ninho');
    est = dormirNoNinho(est).estado;
    expect(est.relogio.hora).toBe(19);
    expect(textoDaPistaParte2(est, 'aventura').texto).toContain(PISTAS_PARTE_2['6.medir']);

    const passeio = { ...est, nivel: 'passeio', relogio: { dia: 12, hora: 10 }, ilhaNova: { ...est.ilhaNova, parte2: { ...est.ilhaNova.parte2, medidas: [] } } };
    expect(textoDaPistaParte2(passeio, 'passeio').texto).toBe(PISTAS_VARIANTES_PARTE_2['6.medir-passeio']);
  });
});

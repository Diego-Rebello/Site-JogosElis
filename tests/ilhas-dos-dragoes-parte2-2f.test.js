import { afterEach, describe, expect, it } from 'vitest';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import {
  ENTRADAS_ORIGINAIS,
  FALAS_PARTE_2,
  ILHA_MISTERIOSA,
  NINHO_TARTARUGA,
  PRAIA_DO_BERCARIO,
  TARTARUGA_DA_LAGOA,
  calcularCirculosDeTerra,
  confirmarNomeFilhote,
  criarEstadoParte2,
  diaDaProximaLuaCheia,
  dormirAteLuaCheia,
  ehDormirLuaCheia,
  escolherAmigoParte2,
  fecharCenaParte2,
  ilhaDaParte2,
  opcoesLuaCheia,
  proximaLuaCheia,
  responderPerguntaLua,
  rotuloDormirParte2,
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
import { faseDaLua } from '../Games/ilhas-dos-dragoes/tempo.js';

const RAD_PARA_GRAUS = 180 / Math.PI;

function criarFixtureCap7({ nivel = 'desafio', dia = 12, hora = 11, x = -18, z = 250, y, modo = 'chao' } = {}) {
  const base = criarEstado({
    etapa: 'jogando',
    idade: 'adulto',
    poderes: [...PODERES_IDS],
    nivel,
    x,
    z,
    modo,
  });
  const circulos = calcularCirculosDeTerra(PRAIA_DO_BERCARIO, 3);
  const ilBase = {
    ...base.ilhaNova,
    aberta: true,
    dia: 20,
    fase: 3,
    capitulo: 4,
    etapa: 'esperar',
    bercario: { x: PRAIA_DO_BERCARIO.x, z: PRAIA_DO_BERCARIO.z },
    filhotes: {
      brasa: { nome: 'Fagulha', dia: 20 },
      nuvem: { nome: 'Garoa', dia: 20 },
      folha: { nome: 'Broto', dia: 21 },
    },
    terra: circulos,
    ciclo: ['evaporacao', 'nuvem', 'chuva', 'rio'],
    parte2: criarEstadoParte2(),
  };
  definirIlhasExtras([ilhaDaParte2([])]);
  const yFinal = y ?? (modo === 'nadando' ? 0.2 : Math.max(0, alturaDoTerreno(x, z)));
  return {
    ...base,
    relogio: { dia, hora },
    posicao: { ...base.posicao, x, z, y: yFinal, modo },
    estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
    caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D6' }])),
    descobertas: [...ENTRADAS_ORIGINAIS],
    amigos: Object.fromEntries(AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }])),
    companhia: 'lua',
    segredos: SEGREDOS_DADOS.map(s => s.id),
    relogioFeito: true,
    festival: true,
    ilhaNova: ilBase,
  };
}

function rumoPara(p, alvo) {
  return (((Math.atan2(alvo.x - p.x, -(alvo.z - p.z)) * RAD_PARA_GRAUS) % 360) + 360) % 360;
}

const ROTA_MAR_LAGOA_AO_NINHO = [
  { x: 275, z: 280 },
  { x: 200, z: 455 },
  { x: 60, z: 480 },
  { x: -80, z: 470 },
  { x: -180, z: 440 },
  { x: -253, z: 385 },
  { x: -256.3, z: 388.3 },
];

describe('Ilha Misteriosa Parte 2 — Etapa 2F (Capítulo 7: a noite das tartarugas)', () => {
  afterEach(() => {
    definirIlhasExtras([]);
  });

  it('existe caminho contínuo pelo mar de TARTARUGA_DA_LAGOA até ≤ 12 m de NINHO_TARTARUGA sem cruzar ilhas', () => {
    definirIlhasExtras([ilhaDaParte2([])]);
    expect(alturaDoTerreno(TARTARUGA_DA_LAGOA.x, TARTARUGA_DA_LAGOA.z)).toBeLessThan(-0.5);

    const pontos = [TARTARUGA_DA_LAGOA, ...ROTA_MAR_LAGOA_AO_NINHO];
    for (let i = 0; i < pontos.length - 1; i += 1) {
      const a = pontos[i];
      const b = pontos[i + 1];
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const passos = Math.max(4, Math.ceil(dist / 2));
      for (let s = 0; s <= passos; s += 1) {
        const u = s / passos;
        const x = a.x + (b.x - a.x) * u;
        const z = a.z + (b.z - a.z) * u;
        expect(alturaDoTerreno(x, z)).toBeLessThan(-0.3);
      }
    }
    const fim = ROTA_MAR_LAGOA_AO_NINHO[ROTA_MAR_LAGOA_AO_NINHO.length - 1];
    expect(Math.hypot(fim.x - NINHO_TARTARUGA.x, fim.z - NINHO_TARTARUGA.z)).toBeLessThanOrEqual(13);
  });

  it('seguir nadando com passo(): tartaruga acompanha sem cruzar terra, pausa no voo e chega a ≤ 12 m do ninho', () => {
    let est = criarFixtureCap7({ x: -18, z: 250, modo: 'chao' });
    est = escolherAmigoParte2(est, 'lua');
    expect(est.ilhaNova.parte2.etapa).toBe('voar');

    // Chegar perto da ilha muda para 7.tartaruga
    est = {
      ...est,
      posicao: { ...est.posicao, x: ILHA_MISTERIOSA.x, y: 18, z: ILHA_MISTERIOSA.z, modo: 'voo' },
    };
    est = passo(est, {}, 0.1).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('tartaruga');

    // Nadando perto de TARTARUGA_DA_LAGOA chama a tartaruga com E
    est = {
      ...est,
      posicao: { ...est.posicao, x: TARTARUGA_DA_LAGOA.x + 2, y: 0.2, z: TARTARUGA_DA_LAGOA.z + 2, modo: 'nadando' },
    };
    const ac = acaoPerto(est);
    expect(ac?.acao).toBe('chamar-tartaruga');
    est = executarAcaoE(est).estado;
    expect(est.ilhaNova.parte2.etapa).toBe('botar');

    // Se a Elis subir voando, a tartaruga pausa onde está
    est = {
      ...est,
      posicao: { ...est.posicao, y: 12, modo: 'voo' },
    };
    const tartAntesVoo = { ...est.ilhaNova.parte2.dados.tartaruga };
    for (let i = 0; i < 10; i += 1) est = passo(est, {}, 0.1).estado;
    expect(est.ilhaNova.parte2.dados.tartaruga.esperando).toBe(true);
    expect(Math.hypot(
      est.ilhaNova.parte2.dados.tartaruga.x - tartAntesVoo.x,
      est.ilhaNova.parte2.dados.tartaruga.z - tartAntesVoo.z,
    )).toBe(0);

    // Volta a nadar pela rota de mar usando passo() real em 30 passos/s
    est = {
      ...est,
      posicao: { ...est.posicao, x: TARTARUGA_DA_LAGOA.x, y: 0.2, z: TARTARUGA_DA_LAGOA.z, modo: 'nadando' },
    };
    let botou = false;
    for (const wp of ROTA_MAR_LAGOA_AO_NINHO) {
      for (let i = 0; i < 3600; i += 1) {
        const dif = ((rumoPara(est.posicao, wp) - est.posicao.direcao + 540) % 360) - 180;
        const res = passo(est, { frente: Math.abs(dif) < 70, esquerda: dif < -4, direita: dif > 4 }, 1 / 15);
        est = res.estado;
        const tart = est.ilhaNova.parte2.dados?.tartaruga;
        if (tart) expect(alturaDoTerreno(tart.x, tart.z)).toBeLessThan(-0.15);
        if (est.ilhaNova.parte2.dados?.botando) {
          botou = true;
          break;
        }
        if (Math.hypot(est.posicao.x - wp.x, est.posicao.z - wp.z) <= 5) break;
      }
      if (botou) break;
    }
    // Se a tartaruga ainda estiver nos últimos metros fora da Lagoa, aguarda ela encostar até <= 12 m
    for (let i = 0; i < 300 && !botou; i += 1) {
      est = passo(est, {}, 1 / 15).estado;
      if (est.ilhaNova.parte2.dados?.botando) botou = true;
    }

    expect(botou).toBe(true);
    expect(est.ilhaNova.parte2.ninho).toEqual({ dia: 12 });
    expect(Boolean(est.caderno['ninho-de-tartaruga'])).toBe(true);
    est = fecharCenaParte2(est, 'tartaruga-botar').estado;
    expect(est.ilhaNova.parte2.etapa).toBe('pergunta');
  });

  it('diaDaProximaLuaCheia cobre 16 dias seguidos (inclusive dias que já são Lua cheia) e erro não avança', () => {
    const esperados = new Set();
    for (let hoje = 1; hoje <= 16; hoje += 1) {
      const prox = diaDaProximaLuaCheia(hoje);
      expect(prox).toBeGreaterThan(hoje);
      expect(prox).toBe(proximaLuaCheia(hoje + 1));
      expect(faseDaLua(prox)).toBe(2);
      // Todos os dias estritamente entre hoje e prox não podem ser Lua cheia
      for (let d = hoje + 1; d < prox; d += 1) {
        expect(faseDaLua(d)).not.toBe(2);
      }
      esperados.add(prox);
      const opts = opcoesLuaCheia(hoje);
      expect(opts).toContain(prox);
      expect(opts.every(o => o > hoje)).toBe(true);
    }
    // Em dias de Lua cheia (1, 2, 9, 10) avança para proximaLuaCheia(hoje + 1): (2, 9, 10, 17)
    expect(diaDaProximaLuaCheia(1)).toBe(2);
    expect(diaDaProximaLuaCheia(2)).toBe(9);
    expect(diaDaProximaLuaCheia(9)).toBe(10);
    expect(diaDaProximaLuaCheia(10)).toBe(17);
    expect(esperados).toEqual(new Set([2, 9, 10, 17]));

    let est = criarFixtureCap7({ dia: 12 });
    est.ilhaNova.parte2 = { ...est.ilhaNova.parte2, capitulo: 7, etapa: 'pergunta' };
    const errado = responderPerguntaLua(est, 14);
    expect(errado.estado.ilhaNova.parte2.etapa).toBe('pergunta');
    expect(errado.estado.ilhaNova.parte2.dados.erroLua).toBe(true);
    expect(errado.eventos.some(e => e.texto === FALAS_PARTE_2.cap7PerguntaErrada)).toBe(true);

    const certo = responderPerguntaLua(errado.estado, 17);
    expect(certo.estado.ilhaNova.parte2.etapa).toBe('dormir');
    expect(certo.estado.ilhaNova.parte2.dados.diaLuaCheia).toBe(17);
    expect(ehDormirLuaCheia(certo.estado.ilhaNova)).toBe(true);
    expect(rotuloDormirParte2(certo.estado.ilhaNova)).toBe('Dormir até a noite da Lua cheia');
  });

  it('dormirAteLuaCheia usa dormirNoNinho N vezes, para às 19h30 do dia certo, testa sem/com Luz e conclui em Luar', () => {
    let est = criarFixtureCap7({ dia: 12, hora: 10 });
    est.ilhaNova.parte2 = { ...est.ilhaNova.parte2, capitulo: 7, etapa: 'pergunta' };
    est = responderPerguntaLua(est, 17).estado;

    let chamadosSono = 0;
    const contarSono = (cur) => {
      chamadosSono += 1;
      return dormirNoNinho(cur);
    };
    est = dormirAteLuaCheia(est, contarSono);
    expect(chamadosSono).toBeGreaterThanOrEqual(9);
    expect(est.relogio).toEqual({ dia: 17, hora: 19.5 });
    expect(faseDaLua(est.relogio.dia)).toBe(2);
    expect(est.ilhaNova.parte2.etapa).toBe('noite');
    expect(est.ilhaNova.parte2.dados.tartaruguinhas).toHaveLength(10);

    // Sem a Luz da lua por 12 s: aviso após 6 s e nenhuma tartaruguinha passa de 3 m do ninho
    let avisouSemLuz = false;
    for (let i = 0; i < 60; i += 1) {
      const r = passo(est, {}, 0.2);
      est = r.estado;
      if (r.eventos.some(e => e.texto === FALAS_PARTE_2.cap7SemLuz)) avisouSemLuz = true;
      for (const t of est.ilhaNova.parte2.dados.tartaruguinhas) {
        const dNinho = Math.hypot(t.x - NINHO_TARTARUGA.x, t.z - NINHO_TARTARUGA.z);
        expect(dNinho).toBeLessThanOrEqual(3);
        expect(t.noMar).toBe(false);
      }
    }
    expect(avisouSemLuz).toBe(true);

    // Acender a Luz da lua com E e posicionar no mar a 20 m do ninho -> todas chegam em ≤ 40 s
    const acLuz = acaoPerto(est);
    expect(acLuz?.acao).toBe('acender-luz-lua');
    est = executarAcaoE(est).estado;
    expect(est.ilhaNova.parte2.dados.luzAcesa).toBe(true);

    const angMar = (NINHO_TARTARUGA.rumoDoMar * Math.PI) / 180;
    const xMar20 = NINHO_TARTARUGA.x + Math.cos(angMar) * 20;
    const zMar20 = NINHO_TARTARUGA.z + Math.sin(angMar) * 20;
    expect(alturaDoTerreno(xMar20, zMar20)).toBeLessThan(-1);
    est = {
      ...est,
      posicao: { ...est.posicao, x: xMar20, y: 2.5, z: zMar20, modo: 'voo' },
    };

    let tempoComLuz = 0;
    let abriuCenaLua = false;
    for (let i = 0; i < 200; i += 1) {
      const r = passo(est, { freio: true, frente: false }, 0.2);
      est = r.estado;
      tempoComLuz += 0.2;
      if (r.eventos.some(e => e.tipo === 'cenaIlha' && e.cena === 'ovo-lua')) {
        abriuCenaLua = true;
        break;
      }
    }
    expect(abriuCenaLua).toBe(true);
    expect(tempoComLuz).toBeLessThanOrEqual(40);
    expect(est.ilhaNova.parte2.marcas).toContain('tartarugas');
    expect(Boolean(est.caderno.tartaruguinhas)).toBe(true);

    est = fecharCenaParte2(est, 'ovo-lua').estado;
    expect(est.ilhaNova.parte2.etapa).toBe('nome');
    est = confirmarNomeFilhote(est, 'lua', 'Luar').estado;

    expect(est.ilhaNova.filhotes.lua).toEqual({ nome: 'Luar', dia: 17 });
    expect(est.ilhaNova.parte2.feitos).toContain(7);
    expect(Boolean(est.caderno['filhote-lua'])).toBe(true);

    const salvo = carregar(serializar(est));
    expect(salvo.ok).toBe(true);
    expect(salvo.estado.ilhaNova.parte2.marcas).toContain('tartarugas');
    expect(salvo.estado.ilhaNova.parte2.feitos).toContain(7);
    expect(salvo.estado.ilhaNova.filhotes.lua.nome).toBe('Luar');
  });
});

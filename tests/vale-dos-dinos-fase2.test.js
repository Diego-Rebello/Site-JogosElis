import { describe, expect, it } from 'vitest';
import { criarSorteio } from '../Games/ilhas-dos-dragoes/mundo.js';
import {
  DADOS_ANDAR,
  DISTANCIA_CABECADA,
  PROFUNDIDADE_LIMITE,
  criarEstadoAndar,
  iniciarCabecada,
  obstaculosDoVale,
  passoAndar,
} from '../rael/vale-dos-dinos/andar.js';
import { CAPITULOS_PRONTOS, estrelasDisponiveis } from '../rael/vale-dos-dinos/dados.js';
import {
  criarEstadoEstrelas,
  passoEstrelas,
  podePegarEstrela,
  quebrarEstrelaCabecada,
} from '../rael/vale-dos-dinos/estrelas.js';
import { escolherAlvoAjuda } from '../rael/vale-dos-dinos/ajuda.js';
import { fraseDaAjuda } from '../rael/vale-dos-dinos/falas.js';
import { amostrarPegadas, calcularCaminho, calcularRastrosSemCruzar, criarGradeCaminho, rastrosSeCruzam, suavizarCaminho } from '../rael/vale-dos-dinos/caminho.js';
import { escolherLadoDaViagem } from '../rael/vale-dos-dinos/cena/camera.js';
import { LUGAR_ENTREGUE_M5, OBSTACULOS_MISSOES } from '../rael/vale-dos-dinos/cena/missoes-3d.js';
import {
  configuracaoM6,
  criarEstadoMissoes,
  criarEstadoRisadinhaEsconde,
  passoMissoes,
  passoRisadinhaEsconde,
  posicaoDoFilhoteEscondido,
  quebrarItemDaMissao,
  sincronizarSalvoMissoes,
} from '../rael/vale-dos-dinos/missoes.js';
import { criarSalvoPadrao, normalizar } from '../rael/vale-dos-dinos/salvar.js';
import { criarAmigoSusto, dispararSusto, passoSusto } from '../rael/vale-dos-dinos/susto.js';
import * as V from '../rael/vale-dos-dinos/vale.js';

const RACHADAS = [...V.ESTRELAS.filter(e => e.como === 'cabecada'), ...['m4-pedra-1', 'm4-pedra-2', 'm4-pedra-3'].map(id => V.PONTO_POR_ID[id])]
  .map(p => ({ id: p.id, x: p.x, z: p.z, raio: 1.45, tipo: 'pedraRachada' }));

describe('Vale dos Dinos — Etapa 2A: cabeçada, pedras rachadas e 6 estrelas cabecada', () => {
  it('CAPITULOS_PRONTOS é >= 2 e estrelasDisponiveis(2) inclui as 6 estrelas cabecada', () => {
    expect(CAPITULOS_PRONTOS).toBeGreaterThanOrEqual(2);
    const disp = estrelasDisponiveis(2);
    const cab = disp.filter(e => e.como === 'cabecada');
    expect(cab).toHaveLength(6);
    expect(disp).toHaveLength(48);
  });

  it('só o Tricerátops dá cabeçada e percorre cerca de 3 m em chão livre', () => {
    const rex = criarEstadoAndar({ especie: 'rex', x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });
    expect(iniciarCabecada(rex)).toBe(false);

    const tri = criarEstadoAndar({ especie: 'tri', x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });
    expect(iniciarCabecada(tri)).toBe(true);
    expect(iniciarCabecada(tri)).toBe(false); // já em cabeçada

    let total = 0;
    for (let i = 0; i < 60; i += 1) {
      const r = passoAndar(tri, {}, 0.02);
      total += r.andou;
    }
    expect(tri.cabecada).toBeNull();
    expect(total).toBeCloseTo(DISTANCIA_CABECADA, 1);
  });

  it('cabeçada quebra pedra rachada, solta estrela cabecada e permite coleta no ímã', () => {
    const est = criarEstadoEstrelas(criarSalvoPadrao(), { capitulos: 2 });
    const eCab = V.ESTRELAS.find(e => e.como === 'cabecada');
    expect(podePegarEstrela(eCab, { quebrada: false })).toBe(false);

    // Antes de quebrar, não coleta
    expect(passoEstrelas(est, { x: eCab.x, z: eCab.z, especie: 'tri', capitulos: 2 }, 0.05).coletadas).toHaveLength(0);

    // Rex perto gera aviso de dino necessário
    const aviso = passoEstrelas(est, { x: eCab.x, z: eCab.z + 2.4, especie: 'rex', nascidos: ['rex', 'tri'], capitulos: 2 }, 0.05).avisoDino;
    expect(aviso).toEqual({ estrelaId: eCab.id, especieNecessaria: 'tri', nascido: true });

    // Tricerátops dá cabeçada na pedra rachada
    const pedra = { id: eCab.id, origem: 'estrela', x: eCab.x, z: eCab.z, raio: 1.45, tipo: 'pedraRachada' };
    const tri = criarEstadoAndar({ especie: 'tri', x: eCab.x, z: eCab.z + 3.2, rumo: 0 });
    expect(iniciarCabecada(tri)).toBe(true);

    let quebrou = null;
    for (let i = 0; i < 40; i += 1) {
      const r = passoAndar(tri, {}, 0.02, { obstaculos: [pedra] });
      if (r.impacto?.tipo === 'quebrou') quebrou = r.impacto.obstaculo;
    }
    expect(quebrou?.id).toBe(eCab.id);
    // Nunca fica dentro da pedra
    expect(Math.hypot(tri.x - pedra.x, tri.z - pedra.z)).toBeGreaterThanOrEqual(pedra.raio + DADOS_ANDAR.tri.raio);

    expect(quebrarEstrelaCabecada(est, eCab.id, { capitulos: 2 })?.id).toBe(eCab.id);
    expect(est.quebradas.has(eCab.id)).toBe(true);
    expect(quebrarEstrelaCabecada(est, eCab.id, { capitulos: 2 })).toBeNull();

    // Avança a queda curta da estrela
    for (let i = 0; i < 30; i += 1) {
      passoEstrelas(est, { x: tri.x, z: tri.z, especie: 'tri', capitulos: 2 }, 0.03);
    }
    const coletada = passoEstrelas(est, { x: eCab.x, z: eCab.z, especie: 'tri', capitulos: 2 }, 0.03).coletadas;
    expect(coletada.map(e => e.id)).toEqual([eCab.id]);
  });

  it('cabeçada em pedra normal dá boing, não quebra e não atravessa', () => {
    const pedra = { x: 0, z: 24, raio: 1.4, tipo: 'pedra' };
    const tri = criarEstadoAndar({ especie: 'tri', x: 0, z: 27.2, rumo: 0, alturaDoChao: () => 2 });
    iniciarCabecada(tri);
    let deuBoing = false;
    for (let i = 0; i < 50; i += 1) {
      const r = passoAndar(tri, {}, 0.02, { obstaculos: [pedra], alturaDoChao: () => 2 });
      if (r.impacto?.tipo === 'boing') deuBoing = true;
      expect(tri.z).toBeGreaterThan(pedra.z + pedra.raio + DADOS_ANDAR.tri.raio - 0.05);
    }
    expect(deuBoing).toBe(true);
    expect(tri.cabecada).toBeNull();
  });

  it('na beirada da cratera ele só para: não há em que bater', () => {
    const obstaculos = obstaculosDoVale();
    const tri = criarEstadoAndar({ especie: 'tri', x: V.CRATERA.x, z: V.CRATERA.z + V.CRATERA.segura + 1.6, rumo: 0 });
    iniciarCabecada(tri);
    for (let i = 0; i < 40; i += 1) expect(passoAndar(tri, {}, 0.02, { obstaculos }).impacto).toBeNull();
    expect(Math.hypot(tri.x - V.CRATERA.x, tri.z - V.CRATERA.z)).toBeGreaterThanOrEqual(V.CRATERA.segura);
  });

  it('trocar de dino no meio da cabeçada não lança o outro para a frente', () => {
    const e = criarEstadoAndar({ especie: 'tri', x: 0, z: 34, rumo: 0, alturaDoChao: () => 2 });
    iniciarCabecada(e);
    passoAndar(e, {}, 0.05);
    e.especie = 'rex';
    expect(passoAndar(e, {}, 0.05).andou).toBeLessThan(0.05);
  });

  it('5.000 cabeçadas ao acaso: nunca entra em obstáculo > 0,2 s, nunca sai do vale nem afunda', () => {
    const obstaculos = [...obstaculosDoVale(), ...OBSTACULOS_MISSOES, ...RACHADAS];
    const sorteio = criarSorteio(20262026);
    const tri = criarEstadoAndar({ especie: 'tri', x: -46, z: 66, rumo: 0 });
    const dados = DADOS_ANDAR.tri;
    const dt = 0.03;

    for (let c = 0; c < 5000; c += 1) {
      if (c % 25 === 0) {
        tri.rumo = sorteio() * 360;
      }
      iniciarCabecada(tri);
      let tempoDentro = 0;
      for (let s = 0; s < 12; s += 1) {
        passoAndar(tri, {}, dt, { obstaculos });
        expect(Number.isFinite(tri.x) && Number.isFinite(tri.z)).toBe(true);
        expect(Math.hypot(tri.x, tri.z)).toBeLessThanOrEqual(V.RAIO_DO_VALE + 1e-3);
        expect(tri.y).toBeGreaterThanOrEqual(PROFUNDIDADE_LIMITE - 1e-3);
        const dentro = obstaculos.some(o => Math.hypot(tri.x - o.x, tri.z - o.z) < o.raio + dados.raio - 0.02);
        tempoDentro = dentro ? tempoDentro + dt : 0;
        expect(tempoDentro).toBeLessThanOrEqual(0.2);
      }
    }
  });
});

describe('Vale dos Dinos — Etapa 2B: Missões 4 e 5 (pedras e esconde-esconde)', () => {
  it('M4: quebrar 1 pedra persiste ao recarregar; quebrar as 3 conclui M4', () => {
    const salvo = { ...criarSalvoPadrao(), nascidos: ['rex', 'tri'] };
    const est = criarEstadoMissoes(salvo);

    const r1 = quebrarItemDaMissao(est, { missaoId: 'm4', indice: 0, nascidos: ['rex', 'tri'] });
    expect(r1.iniciou).toBe('m4');
    expect(r1.entregou).toHaveLength(1);
    expect(r1.concluiu).toBeNull();

    // Salvar e recarregar: pedra 0 continua quebrada
    sincronizarSalvoMissoes(est, salvo);
    const est2 = criarEstadoMissoes(normalizar(JSON.stringify(salvo)));
    expect(est2.atual).toEqual({ id: 'm4', itens: [true, false, false] });

    // Quebrar de novo a 0 não duplica
    expect(quebrarItemDaMissao(est2, { missaoId: 'm4', indice: 0, nascidos: ['rex', 'tri'] }).entregou).toHaveLength(0);

    quebrarItemDaMissao(est2, { missaoId: 'm4', indice: 1, nascidos: ['rex', 'tri'] });
    const r3 = quebrarItemDaMissao(est2, { missaoId: 'm4', indice: 2, nascidos: ['rex', 'tri'] });
    expect(r3.concluiu?.id).toBe('m4');
    expect(est2.concluidas.m4?.feita).toBe(true);
  });

  it('jogo novo: sem Tricerátops, a Missão 4 espera e a primeira ajuda leva à mamãe dos ovos', () => {
    const salvo = criarSalvoPadrao();
    const est = criarEstadoMissoes(salvo);
    const ajuda = (dino, nascidos, p) => escolherAlvoAjuda({ salvo: { ...salvo, nascidos }, dino, ...p, estadoMissoes: est });
    expect(ajuda('rex', ['rex'], V.LARGADA).missaoId).toBe('m1');

    const pedra = V.PONTO_POR_ID['m4-pedra-1'];
    const r = passoMissoes(est, { x: pedra.x, z: pedra.z + 2.4, especie: 'rex', nascidos: ['rex'] });
    expect(r.iniciou).toBeNull();
    expect(r.avisoDino).toEqual({ especieNecessaria: 'tri', nascido: false });
    expect(criarEstadoMissoes({ ...salvo, atual: { id: 'm4', itens: [false, false, false] } }).atual).toBeNull();

    // Com ele nascido, a ajuda fala das pedras (não há amigo chamando) e diz qual dino chamar
    const alvo = ajuda('rex', ['rex', 'tri'], pedra);
    expect(alvo).toMatchObject({ tipo: 'missao', missaoId: 'm4', trocarPara: 'tri' });
    expect(fraseDaAjuda(alvo, 1)).toBe('Três pedras fecharam a trilha.');
    expect(fraseDaAjuda(alvo, 2)).toBe('Chame o tricerátops. Aperte o número dois.');
    expect(fraseDaAjuda(ajuda('tri', ['rex', 'tri'], pedra), 2)).toContain('Fique de frente');
  });

  it('terminar outra missão com o ovo na cabeça devolve a missão do ovo ao alto da tela', () => {
    const est = criarEstadoMissoes(criarSalvoPadrao());
    passoMissoes(est, V.PONTO_POR_ID['m1-ovo-1']);
    expect(est.carregando?.missaoId).toBe('m1');
    for (const p of V.PEDRAS_ESCONDERIJO) passoMissoes(est, posicaoDoFilhoteEscondido(p.id));
    expect(est.concluidas.m5?.feita).toBe(true);
    expect(est.atual?.id).toBe('m1');
    const alvo = escolherAlvoAjuda({ salvo: { nascidos: ['rex'] }, x: 0, z: 40, estadoMissoes: est });
    expect(alvo.chave).toBe('m:m1:entrega');
  });

  it('M5: o filhote achado volta para a mamãe sem atravessar pedra nem tronco', () => {
    const obs = [...obstaculosDoVale(), ...OBSTACULOS_MISSOES, ...RACHADAS];
    const grade = criarGradeCaminho(obs, { podeAgua: false });
    V.PEDRAS_ESCONDERIJO.forEach((p, i) => {
      const de = posicaoDoFilhoteEscondido(p.id);
      const rota = suavizarCaminho(calcularCaminho(grade, de, LUGAR_ENTREGUE_M5[i]), obs);
      expect(rota.at(-1)).toMatchObject({ x: LUGAR_ENTREGUE_M5[i].x, z: LUGAR_ENTREGUE_M5[i].z });
      for (let k = 1; k < rota.length; k += 1) {
        for (let u = 0; u <= 1; u += 0.02) {
          const x = rota[k - 1].x + (rota[k].x - rota[k - 1].x) * u;
          const z = rota[k - 1].z + (rota[k].z - rota[k - 1].z) * u;
          for (const o of obs) expect(Math.hypot(o.x - x, o.z - z), `${p.id} em ${o.tipo}`).toBeGreaterThan(o.raio + 0.25);
        }
      }
    });
  });

  it('M5: risadinha só toca <= 12 m (e ao rugir perto); achar os 3 filhotes conclui M5', () => {
    const est = criarEstadoMissoes(criarSalvoPadrao());
    const riso = criarEstadoRisadinhaEsconde();
    const p0 = posicaoDoFilhoteEscondido('m5-esconde-1');

    // Longe (> 12 m): nunca ri
    for (let i = 0; i < 60; i += 1) {
      expect(passoRisadinhaEsconde(est, riso, { x: p0.x + 15, z: p0.z, dt: 0.1 }).riu).toBe(false);
    }

    // Perto (<= 12 m): ri rapidamente
    let riu = false;
    for (let i = 0; i < 15; i += 1) {
      if (passoRisadinhaEsconde(est, riso, { x: p0.x + 8, z: p0.z, dt: 0.1 }).riu) riu = true;
    }
    expect(riu).toBe(true);

    // Rugir perto do escondido também dispara risadinha com atraso curto via susto.js
    const esc = criarAmigoSusto({ id: 'm5-esconde-1', x: p0.x, z: p0.z, escondido: true });
    expect(dispararSusto([esc], { x: p0.x + 6, z: p0.z }).riu).toBe(true);
    let riuSusto = false;
    for (let i = 0; i < 40; i += 1) {
      if (passoSusto([esc], 0.05, {}).comecouARir) riuSusto = true;
    }
    expect(riuSusto).toBe(true);

    // Achar os 3 filhotes conclui M5
    for (const id of ['m5-esconde-1', 'm5-esconde-2', 'm5-esconde-3']) {
      passoMissoes(est, posicaoDoFilhoteEscondido(id));
    }
    expect(est.concluidas.m5?.feita).toBe(true);
  });

  it('M5: de 12 ângulos a 10 m, pelo menos o topo ou o rabinho do filhote aparece fora da pedra', () => {
    expect(V.PEDRAS_ESCONDERIJO).toHaveLength(3);
    for (const pedra of V.PEDRAS_ESCONDERIJO) {
      const chao = V.alturaDoChao(pedra.x, pedra.z);
      const rad = (pedra.filhoteRumo * Math.PI) / 180;
      // Pontos do filhote: cabeça/dorso e ponta do rabinho que balança
      const rabo = [pedra.filhoteX - Math.sin(rad) * 1.15, chao + 0.55, pedra.filhoteZ + Math.cos(rad) * 1.15];
      const cabeca = [pedra.filhoteX + Math.sin(rad) * 0.45, chao + 1.05, pedra.filhoteZ - Math.cos(rad) * 0.45];

      for (let k = 0; k < 12; k += 1) {
        const a = (k / 12) * Math.PI * 2;
        const cam = [pedra.x + Math.cos(a) * 10, chao + 4.2, pedra.z + Math.sin(a) * 10];
        const visivel = [rabo, cabeca].some((alvo) => {
          const dx = alvo[0] - cam[0];
          const dy = alvo[1] - cam[1];
          const dz = alvo[2] - cam[2];
          const len2 = dx * dx + dy * dy + dz * dz;
          const t = Math.max(0, Math.min(1, ((pedra.x - cam[0]) * dx + ((chao + 0.7) - cam[1]) * dy + (pedra.z - cam[2]) * dz) / len2));
          const px = cam[0] + dx * t - pedra.x;
          const py = cam[1] + dy * t - (chao + 0.7);
          const pz = cam[2] + dz * t - pedra.z;
          return Math.hypot(px, py * 1.25, pz) > 1.05;
        });
        expect(visivel, `${pedra.id} ângulo ${k * 30}°`).toBe(true);
      }
    }
  });
});

describe('Vale dos Dinos — Etapa 2C: Missão 6 (pegadas) e nascimento do Braquiossauro', () => {
  it('os 3 rastros de m6-amigo nunca se cruzam em todas as permutações', () => {
    const obs = [...obstaculosDoVale(), ...OBSTACULOS_MISSOES, ...RACHADAS];
    const grade = criarGradeCaminho(obs, { podeAgua: false });
    const inicio = V.PONTO_POR_ID['m6-amigo'];
    for (let v = 0; v < 3; v += 1) {
      const cfg = configuracaoM6(v);
      const fins = cfg.rastros.map(r => V.PONTO_POR_ID[r.fimId]);
      const caminhos = calcularRastrosSemCruzar(grade, inicio, fins, { margem: 3.0, raioInicio: 5.0 });
      expect(caminhos).toHaveLength(3);
      expect(rastrosSeCruzam(caminhos, { raioInicio: 4.5, distMin: 1.4 }), `vezes=${v}`).toBe(false);
      for (const pg of caminhos.flatMap(c => amostrarPegadas(c, { espaco: 2.3, maximo: 22 }))) {
        for (const o of obs) expect(Math.hypot(o.x - pg.x, o.z - pg.z)).toBeGreaterThan(o.raio);
      }
    }
  });

  it('fim errado emite tchau sem falhar; fim certo conclui M6, nasce Braquiossauro na 6ª missão e repetir troca pegada/fim sem chocar de novo', () => {
    const est = criarEstadoMissoes({
      ...criarSalvoPadrao(),
      missoes: {
        m1: { feita: true, vezes: 1 },
        m2: { feita: true, vezes: 1 },
        m3: { feita: true, vezes: 1 },
        m4: { feita: true, vezes: 1 },
        m5: { feita: true, vezes: 1 },
      },
    });
    const amigo = V.PONTO_POR_ID['m6-amigo'];
    const cfg0 = configuracaoM6(0);

    // Perto do amigo inicia M6
    expect(passoMissoes(est, { x: amigo.x, z: amigo.z + 4, nascidos: ['rex', 'tri'] }).iniciou).toBe('m6');

    // Ajuda aponta para o fim certo
    const alvo = escolherAlvoAjuda({ salvo: { nascidos: ['rex', 'tri'] }, dino: 'tri', x: amigo.x, z: amigo.z, estadoMissoes: est, capitulos: 2 });
    const pfCerto = V.PONTO_POR_ID[cfg0.fimCerto];
    expect(alvo.x).toBe(pfCerto.x);
    expect(alvo.z).toBe(pfCerto.z);

    // Fim errado dá tchau sem encerrar
    const errado = cfg0.rastros.find(r => !r.certo);
    const pErr = V.PONTO_POR_ID[errado.fimId];
    const rErr = passoMissoes(est, { x: pErr.x, z: pErr.z, nascidos: ['rex', 'tri'], dt: 0.1 });
    expect(rErr.tchau).toEqual({ missaoId: 'm6', fimId: errado.fimId });
    expect(rErr.concluiu).toBeNull();
    expect(est.atual?.id).toBe('m6');
    // Um tchau por visita: parado ali ele não repete; voltando depois, sim
    for (let i = 0; i < 60; i += 1) expect(passoMissoes(est, { ...pErr, nascidos: ['rex', 'tri'], dt: 0.1 }).tchau).toBeNull();
    passoMissoes(est, { x: pErr.x + 15, z: pErr.z, nascidos: ['rex', 'tri'], dt: 0.1 });
    expect(passoMissoes(est, { ...pErr, nascidos: ['rex', 'tri'], dt: 0.1 }).tchau?.fimId).toBe(errado.fimId);

    // Fim certo conclui M6 e nasce o Braquiossauro
    const rOk = passoMissoes(est, { x: pfCerto.x, z: pfCerto.z, nascidos: ['rex', 'tri'], dt: 0.1 });
    expect(rOk.concluiu).toEqual({ id: 'm6', totalFeitas: 6, chocar: 'braq' });

    // Repetição: voltar perto do amigo inicia rodada 2 com outra pegada e outro destino, sem chocar de novo
    expect(passoMissoes(est, { x: amigo.x, z: amigo.z + 3, nascidos: ['rex', 'tri', 'braq'] }).iniciou).toBe('m6');
    const cfg1 = configuracaoM6(est.concluidas.m6.vezes);
    expect(cfg1.tipoCerto).not.toBe(cfg0.tipoCerto);
    expect(cfg1.fimCerto).not.toBe(cfg0.fimCerto);
    const pfCerto1 = V.PONTO_POR_ID[cfg1.fimCerto];
    const rRep = passoMissoes(est, { x: pfCerto1.x, z: pfCerto1.z, nascidos: ['rex', 'tri', 'braq'] });
    expect(rRep.concluiu?.chocar).toBeNull();
    expect(est.concluidas.m6.vezes).toBe(2);
  });

  it('câmera do “Olha ali!” acha lado livre para todos os pontos da Fase 2', () => {
    const obs = [...obstaculosDoVale(), ...OBSTACULOS_MISSOES];
    const pontos = [
      'm4-pedra-1', 'm4-pedra-2', 'm4-pedra-3',
      'm5-mae', 'm6-amigo', 'm6-fim-certo', 'm6-fim-2', 'm6-fim-3',
    ].map(id => V.PONTO_POR_ID[id]);
    const tapados = pontos.filter(a => escolherLadoDaViagem(a, V.LARGADA, obs).tapa > 0.35);
    expect(tapados.map(a => a.id)).toEqual([]);
  });
});

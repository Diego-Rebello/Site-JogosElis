import { describe, expect, it } from 'vitest';
import { DIRECOES_DA_TELA, MAPA, obterNo, saidasDoNo } from '../rael/passeio-na-cidade/mapa.js';
import {
  VETOR_POR_DIRECAO,
  curvaDoTrecho,
  ladoDireito,
  poseDoCarro,
} from '../rael/passeio-na-cidade/animacoes.js';
import { VELOCIDADE_POR_NIVEL, avancarPasseio, criarEstadoInicial } from '../rael/passeio-na-cidade/jogo.js';

const SETA_POR_DIRECAO = Object.freeze({
  sul: 'cima',
  norte: 'baixo',
  leste: 'esquerda',
  oeste: 'direita',
});

function diferencaAngularComSinal(de, para) {
  let d = (para - de) % (2 * Math.PI);
  if (d > Math.PI) d -= 2 * Math.PI;
  if (d <= -Math.PI) d += 2 * Math.PI;
  return d;
}

describe('Passeio na Cidade — curva sem S (Etapa A4)', () => {
  it('nenhuma das 8 curvas (4 direções × 2 lados) troca o sinal do desvio lateral nem da rotação', () => {
    const no = obterNo('x0z0', MAPA);
    const saidas = saidasDoNo('x0z0', MAPA);
    const direcoes = ['sul', 'norte', 'leste', 'oeste'];
    let curvasTestadas = 0;

    for (const dirEntrada of direcoes) {
      const u1 = VETOR_POR_DIRECAO[dirEntrada];
      const r1 = ladoDireito(u1.dx, u1.dz, MAPA.faixaDireita);
      for (const dirSaida of direcoes) {
        const u2 = VETOR_POR_DIRECAO[dirSaida];
        if (u1.dx * u2.dx + u1.dz * u2.dz !== 0) continue;
        curvasTestadas += 1;

        const r2 = ladoDireito(u2.dx, u2.dz, MAPA.faixaDireita);
        const setaSaida = SETA_POR_DIRECAO[dirSaida];
        const noDestino = obterNo(saidas[setaSaida].no, MAPA);
        const comprimento = Math.hypot(noDestino.x - no.x, noDestino.z - no.z);

        const carroBase = {
          no: null,
          direcao: dirSaida,
          trecho: {
            de: 'x0z0',
            para: noDestino.id,
            comprimento,
            distancia: 0,
            direcaoAnterior: dirEntrada,
            distanciaCurvaInicio: 0,
          },
        };
        const { comprimento: compCurva } = curvaDoTrecho(carroBase, MAPA);
        expect(compCurva).toBeGreaterThan(0);

        const dt = 1 / 30;
        const passoDist = VELOCIDADE_POR_NIVEL.medio * dt;
        const poses = [];
        for (let s = 0; s <= compCurva + 1e-6; s += passoDist) {
          const estado = {
            carro: {
              ...carroBase,
              trecho: { ...carroBase.trecho, distancia: Math.min(s, compCurva) },
            },
          };
          poses.push(poseDoCarro(estado, MAPA));
        }

        // Desvio lateral em relação ao eixo da faixa de entrada e ao da faixa de saída.
        const desviosEntrada = poses.map(
          p => (p.x - (no.x + r1.x)) * u2.dx + (p.z - (no.z + r1.z)) * u2.dz,
        );
        const desviosSaida = poses.map(
          p => (p.x - (no.x + r2.x)) * u1.dx + (p.z - (no.z + r2.z)) * u1.dz,
        );

        const sinaisEntrada = new Set(desviosEntrada.filter(v => Math.abs(v) > 1e-4).map(Math.sign));
        const sinaisSaida = new Set(desviosSaida.filter(v => Math.abs(v) > 1e-4).map(Math.sign));
        expect(sinaisEntrada.size, `${dirEntrada} -> ${dirSaida} entrada`).toBe(1);
        expect(sinaisSaida.size, `${dirEntrada} -> ${dirSaida} saída`).toBe(1);

        // Desvio de entrada cresce monotonicamente e desvio de saída aproxima-se de 0 monotonicamente.
        for (let i = 1; i < poses.length; i += 1) {
          expect(desviosEntrada[i]).toBeGreaterThanOrEqual(desviosEntrada[i - 1] - 1e-5);
          expect(Math.abs(desviosSaida[i])).toBeLessThanOrEqual(Math.abs(desviosSaida[i - 1]) + 1e-5);
        }

        // Rotação vira para o mesmo lado em toda a curva (sem "S").
        const sinaisGiro = new Set();
        for (let i = 1; i < poses.length; i += 1) {
          const dr = diferencaAngularComSinal(poses[i - 1].rotacaoY, poses[i].rotacaoY);
          if (Math.abs(dr) > 1e-4) sinaisGiro.add(Math.sign(dr));
        }
        expect(sinaisGiro.size, `${dirEntrada} -> ${dirSaida} giro`).toBe(1);
      }
    }

    expect(curvasTestadas).toBe(8);
  });

  it('mantém continuidade a 1/30 s com avancarPasseio em curvas à direita e à esquerda (parando ou passando direto)', () => {
    const origem = obterNo('x0z0', MAPA);
    for (const [setaEntrada, noAntes] of [
      ['cima', 'x0z-22'],
      ['baixo', 'x0z22'],
      ['esquerda', 'x-22z0'],
      ['direita', 'x22z0'],
    ]) {
      if (!obterNo(noAntes, MAPA)) continue;
      const u1 = DIRECOES_DA_TELA[setaEntrada];
      const r1 = ladoDireito(u1.dx, u1.dz, MAPA.faixaDireita);
      for (const setaSaida of ['cima', 'baixo', 'esquerda', 'direita']) {
        const u2 = DIRECOES_DA_TELA[setaSaida];
        if (u1.dx * u2.dx + u1.dz * u2.dz !== 0) continue;
        const r2 = ladoDireito(u2.dx, u2.dz, MAPA.faixaDireita);

        for (const pararAntes of [false, true]) {
          let estado = criarEstadoInicial({ noInicial: noAntes });
          estado = avancarPasseio(estado, 1 / 30, { seta: setaEntrada, segurando: false }, MAPA).estado;
          const poses = [poseDoCarro(estado, MAPA)];
          if (pararAntes) {
            while (!estado.carro.no) {
              estado = avancarPasseio(estado, 1 / 30, {}, MAPA).estado;
              poses.push(poseDoCarro(estado, MAPA));
            }
            estado = avancarPasseio(estado, 1 / 30, { seta: setaSaida, segurando: false }, MAPA).estado;
            poses.push(poseDoCarro(estado, MAPA));
          } else {
            for (let i = 0; i < 40 && !estado.carro.no; i += 1) {
              estado = avancarPasseio(estado, 1 / 30, {}, MAPA).estado;
              poses.push(poseDoCarro(estado, MAPA));
            }
            estado = avancarPasseio(estado, 1 / 30, { seta: setaSaida, segurando: false }, MAPA).estado;
            poses.push(poseDoCarro(estado, MAPA));
          }

          const posesCurva = [];
          while (!estado.carro.no) {
            estado = avancarPasseio(estado, 1 / 30, {}, MAPA).estado;
            const pose = poseDoCarro(estado, MAPA);
            poses.push(pose);
            if (estado.carro.trecho?.de === 'x0z0' && estado.carro.trecho.distancia < 4.4) {
              posesCurva.push(pose);
            }
          }

          for (let i = 1; i < poses.length; i += 1) {
            const dist = Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z);
            expect(dist).toBeLessThan(0.3);
            expect(Math.abs(diferencaAngularComSinal(poses[i - 1].rotacaoY, poses[i].rotacaoY))).toBeLessThan(0.28);
          }
          expect(posesCurva.length).toBeGreaterThan(5);
          const desviosSaida = posesCurva.map(
            p => (p.x - (origem.x + r2.x)) * u1.dx + (p.z - (origem.z + r2.z)) * u1.dz,
          );
          const sinais = new Set(desviosSaida.filter(v => Math.abs(v) > 1e-4).map(Math.sign));
          expect(sinais.size).toBe(1);
        }
      }
    }
  });
  // Revisão da Fase A: a correção do “S” não pode fazer o carro frear e acelerar de supetão
  // em todo cruzamento quando ele só segue reto (plano, Etapa A4: “só a curva muda”).
  it('seguindo reto por um cruzamento, a velocidade na tela muda devagar (sem saltos) e fica entre 0,55× e 1,45×', () => {
    for (const [direcao, de, para] of [['leste', 'x-22z0', 'x0z0'], ['sul', 'x0z-22', 'x0z0']]) {
      const u = VETOR_POR_DIRECAO[direcao];
      const a = obterNo(de, MAPA);
      const b = obterNo(para, MAPA);
      const comprimento = Math.hypot(b.x - a.x, b.z - a.z);
      const passo = 0.05;
      const posicoes = [];
      // Dois trechos seguidos na mesma direção: chegando ao cruzamento e saindo dele.
      for (let s = 0; s <= 2 * comprimento + 1e-9; s += passo) {
        const noTrecho = s < comprimento;
        const distancia = noTrecho ? s : s - comprimento;
        const origemTrecho = noTrecho ? a : b;
        const pose = poseDoCarro({
          carro: {
            no: null,
            direcao,
            trecho: {
              de: noTrecho ? de : para,
              para: noTrecho ? para : `${direcao === 'leste' ? 'x22z0' : 'ponteNorte'}`,
              comprimento: noTrecho ? comprimento : Math.hypot(
                obterNo(direcao === 'leste' ? 'x22z0' : 'ponteNorte', MAPA).x - origemTrecho.x,
                obterNo(direcao === 'leste' ? 'x22z0' : 'ponteNorte', MAPA).z - origemTrecho.z,
              ),
              distancia,
              direcaoAnterior: direcao,
            },
          },
        }, MAPA);
        posicoes.push(pose.x * u.dx + pose.z * u.dz);
      }
      const velocidades = [];
      for (let i = 1; i < posicoes.length; i += 1) velocidades.push((posicoes[i] - posicoes[i - 1]) / passo);
      for (let i = 0; i < velocidades.length; i += 1) {
        expect(velocidades[i]).toBeGreaterThan(0.55);
        expect(velocidades[i]).toBeLessThan(1.45);
        if (i > 0) expect(Math.abs(velocidades[i] - velocidades[i - 1])).toBeLessThan(0.05);
      }
    }
  });

  it('o recuo dos cruzamentos tira cada alvo do lugar em no máximo 0,6 m', () => {
    for (const alvo of MAPA.alvos) {
      if (!alvo.aresta || !alvo.parada) continue;
      const [de, para] = alvo.aresta;
      const a = obterNo(de, MAPA);
      const b = obterNo(para, MAPA);
      const comprimento = Math.hypot(b.x - a.x, b.z - a.z);
      const distancia = Math.hypot(alvo.parada.x - a.x, alvo.parada.z - a.z);
      const dx = (b.x - a.x) / comprimento;
      const dz = (b.z - a.z) / comprimento;
      const direcao = Object.keys(VETOR_POR_DIRECAO)
        .find(d => VETOR_POR_DIRECAO[d].dx === Math.round(dx) && VETOR_POR_DIRECAO[d].dz === Math.round(dz));
      const pose = poseDoCarro({
        carro: { no: null, direcao, trecho: { de, para, comprimento, distancia, direcaoAnterior: direcao } },
      }, MAPA);
      const r = ladoDireito(dx, dz, MAPA.faixaDireita);
      const esperado = { x: a.x + dx * distancia + r.x, z: a.z + dz * distancia + r.z };
      expect(Math.hypot(pose.x - esperado.x, pose.z - esperado.z), alvo.id).toBeLessThanOrEqual(0.6);
    }
  });
});

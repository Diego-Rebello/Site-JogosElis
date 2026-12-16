import { describe, expect, it } from 'vitest';
import { PASSOS_ACAO, avancarAcao, criarAcao, passosDaAcao } from '../rael/passeio-na-cidade/acao.js';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import { aneisDaMissao, poseCanonicoDoAlvo } from '../rael/passeio-na-cidade/chegada.js';
import {
  avancarPasseio, criarEstadoInicial, criarPasseio, pularParaMissao, rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import { diferencaAngular } from '../rael/passeio-na-cidade/direcao.js';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { montarDiaDaFamilia, tipoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { sacolasPorExtenso } from '../rael/passeio-na-cidade/missoes/mercado.js';
import { MISSOES_DO_DIA_POR_NIVEL } from '../rael/passeio-na-cidade/missoes/familia.js';
import { figuraDaVaga, lugaresDaFamilia } from '../rael/passeio-na-cidade/missoes/familia-lugares.js';
import { calcularRotaLivre } from '../rael/passeio-na-cidade/navegacao.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import {
  CHAVE_COR_DA_FAMILIA,
  CORES_DA_FAMILIA,
  FALAS_VEICULOS,
  VEICULOS,
  ehCarroDePasseio,
  ehVeiculoDeTrabalho,
  frenteDoVeiculo,
  lerCorDaFamilia,
  miniaturaDoVeiculo,
  obterCorDaFamilia,
  salvarCorDaFamilia,
  veiculoDisponivel,
} from '../rael/passeio-na-cidade/veiculos.js';

/** Ponto a `dist` metros ao longo da rota (para o piloto mirar). */
function pontoAFrente(pontos, dist) {
  let acc = 0;
  for (let i = 0; i < pontos.length - 1; i += 1) {
    const a = pontos[i];
    const b = pontos[i + 1];
    const c = Math.hypot(b.x - a.x, b.z - a.z);
    if (c < 1e-6) continue;
    if (acc + c >= dist) {
      const f = (dist - acc) / c;
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, fx: (b.x - a.x) / c, fz: (b.z - a.z) / c };
    }
    acc += c;
  }
  const b = pontos.at(-1);
  return { x: b.x, z: b.z, fim: true };
}

/**
 * Piloto do teste: dirige só com teclas seguindo a rota da seta-guia, toca o botão da ação quando
 * ela aparece e responde as escolhas com `escolher(estado)`. Para quando a missão `indice` acaba.
 */
function jogarAteMissaoAcabar(inicial, mapa, { maxSegundos = 180, escolher = null, ate = null } = {}) {
  const DT = 1 / 30;
  const faixa = mapa.faixaDireita ?? 1.1;
  let est = inicial;
  const indice = est.indiceMissao;
  const eventos = [];
  let t = 0;
  let tocouEm = -9;
  let reAte = -1;
  while (t < maxSegundos && est.indiceMissao === indice && !est.concluido && !ate?.(est)) {
    const entrada = { direcaoLivre: { frente: false, tras: false, esquerda: false, direita: false } };
    // Escolha (sorvete): uma por segundo, como uma criança apertando.
    const escolha = escolher && t - tocouEm > 1 ? escolher(est) : null;
    if (escolha) {
      Object.assign(entrada, escolha);
      tocouEm = t;
    } else if (est.acao) {
      if ((est.acao.animando ?? 0) <= 0 && t - tocouEm > 0.4) {
        entrada.acaoToque = true;
        tocouEm = t;
      }
    } else {
      const rota = rotaAteAlvo(est, mapa);
      if (rota?.pontos?.length >= 2) {
        const p = pontoAFrente(rota.pontos, 4.5);
        const tx = p.fim ? p.x : p.x - p.fz * faixa;
        const tz = p.fim ? p.z : p.z + p.fx * faixa;
        const dx = tx - est.carro.x;
        const dz = tz - est.carro.z;
        const diff = diferencaAngular(est.carro.rumo, Math.atan2(-dx, -dz));
        const v = est.carro.velocidade || 0;
        if (t < reAte) {
          entrada.direcaoLivre.tras = true;
        } else if (Math.abs(diff) > 1.9 && Math.hypot(dx, dz) < 8 && v < 1) {
          reAte = t + 1.2;
          entrada.direcaoLivre.tras = true;
        } else {
          entrada.direcaoLivre.frente = !(Math.abs(diff) > 0.45 && v > 2.5);
          entrada.direcaoLivre.esquerda = diff > 0.06;
          entrada.direcaoLivre.direita = diff < -0.06;
        }
      }
    }
    const r = avancarPasseio(est, DT, entrada, mapa);
    eventos.push(...r.eventos);
    est = r.estado;
    t += DT;
  }
  return { estado: est, eventos, segundos: t };
}

/** Dia da família na Cidade Grande já na missão `tipo`. */
function diaNaMissao(tipo, { nivel = 'medio', semente = 11 } = {}) {
  const mapa = obterMapaGrande();
  const estado = criarPasseio({
    nivel, veiculo: 'familia', direcao: 'livre', mapa, sortear: geradorComSemente(semente),
  });
  return { mapa, estado: pularParaMissao(estado, tipo, mapa) };
}

function armazenamento() {
  const dados = new Map();
  return {
    getItem: k => (dados.has(k) ? dados.get(k) : null),
    setItem: (k, v) => dados.set(k, String(v)),
  };
}

describe('Passeio na Cidade — P20 D1: carro da família', () => {
  it('é o 7.º veículo: de passeio, não de trabalho, só na direção livre', () => {
    // Depois dele vem o helicóptero (8.º, Fase E).
    expect(VEICULOS).toHaveLength(8);
    expect(VEICULOS[6].id).toBe('familia');
    expect(ehVeiculoDeTrabalho('familia')).toBe(false);
    expect(ehCarroDePasseio('familia')).toBe(true);
    expect(ehCarroDePasseio('carro')).toBe(true);
    expect(ehCarroDePasseio('policia')).toBe(false);
    for (const id of ['bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia']) {
      expect(ehVeiculoDeTrabalho(id)).toBe(true);
    }
    expect(ehVeiculoDeTrabalho('carro')).toBe(false);
    expect(veiculoDisponivel('familia', 'livre')).toBe(true);
    expect(veiculoDisponivel('familia', 'trilho')).toBe(false);
    expect(veiculoDisponivel('carro', 'trilho')).toBe(true);
    expect(frenteDoVeiculo('familia')).toBe(1.86);
    expect(FALAS_VEICULOS.cartao.familia).toBe('Carro da família! Escolha a cor!');
  });

  it('cinco cores, cada uma com miniatura; a escolha fica guardada', () => {
    expect(CORES_DA_FAMILIA.map(c => c.id)).toEqual(['vermelho', 'prata', 'preto', 'branco', 'azul']);
    for (const cor of CORES_DA_FAMILIA) {
      expect(cor.miniatura).toBe(`/figuras/cidade/veiculos/familia-${cor.id}.png`);
      expect(miniaturaDoVeiculo('familia', cor.id)).toBe(cor.miniatura);
    }
    expect(obterCorDaFamilia('xyz').id).toBe('vermelho');
    expect(miniaturaDoVeiculo('carro', 'azul')).toBe('/figuras/cidade/veiculos/carro.png');

    const storage = armazenamento();
    expect(lerCorDaFamilia(storage)).toBe('vermelho');
    salvarCorDaFamilia('azul', storage);
    expect(storage.getItem(CHAVE_COR_DA_FAMILIA)).toBe('azul');
    expect(lerCorDaFamilia(storage)).toBe('azul');
    salvarCorDaFamilia('roxo', storage);
    expect(lerCorDaFamilia(storage)).toBe('vermelho');
  });

  it('só o estado do carro da família ganha a cor (os outros ficam iguais aos de antes)', () => {
    expect(criarEstadoInicial({ veiculo: 'carro' })).not.toHaveProperty('corDaFamilia');
    expect(criarEstadoInicial({ veiculo: 'familia' }).corDaFamilia).toBe('vermelho');
    expect(criarEstadoInicial({ veiculo: 'familia', corDaFamilia: 'prata' }).corDaFamilia).toBe('prata');
  });

  it('o Dia da família tem cartas sem repetir e termina na garagem', () => {
    const mapa = obterMapaGrande();
    for (const nivel of ['curto', 'medio', 'longo']) {
      for (let semente = 1; semente <= 20; semente += 1) {
        const plano = montarDiaDaFamilia(nivel, geradorComSemente(semente), { mapa });
        expect(plano.missoes.at(-1)).toEqual({ tipo: 'garagem' });
        expect(plano.missoes.length).toBeGreaterThanOrEqual(MISSOES_DO_DIA_POR_NIVEL[nivel] + 1);
        expect(plano.missoes.filter(m => m.tipo === 'garagem')).toHaveLength(1);
      }
    }
    expect(montarDiaDaFamilia('livre', geradorComSemente(1), { mapa }).missoes).toEqual([]);
  });

  it('criarPasseio com o carro da família monta o Dia da família na Cidade Grande', () => {
    const mapa = obterMapaGrande();
    const estado = criarPasseio({
      nivel: 'medio', veiculo: 'familia', corDaFamilia: 'branco', direcao: 'livre', mapa,
      sortear: geradorComSemente(7),
    });
    expect(estado.veiculo).toBe('familia');
    expect(estado.corDaFamilia).toBe('branco');
    expect(estado.missoes.at(-1).tipo).toBe('garagem');
    expect(estado.missoes.every(m => m.tipo !== 'passeio')).toBe(true);
  });
});

describe('Passeio na Cidade — P20 D1: peças novas da chegada e da ação', () => {
  it('criarAcao com 3 passos fica igual ao de antes; com outro total, conta até ele', () => {
    expect(criarAcao('agua')).not.toHaveProperty('total');
    expect(passosDaAcao(criarAcao('agua'))).toBe(PASSOS_ACAO);
    let acao = criarAcao('sacolas', { total: 5 });
    expect(acao.total).toBe(5);
    const passos = [];
    for (let i = 0; i < 200 && acao; i += 1) {
      const r = avancarAcao(acao, 0.1, { acaoToque: i % 8 === 0 });
      for (const e of r.eventos) if (e.tipo === 'acaoPasso') passos.push(`${e.passo}/${e.total}`);
      acao = r.acao;
    }
    expect(acao).toBeNull();
    expect(passos).toEqual(['1/5', '2/5', '3/5', '4/5', '5/5']);
  });

  it('lugares da família existem na Cidade Grande e não no mapa de hoje', () => {
    const grande = lugaresDaFamilia(obterMapaGrande());
    expect(grande.posto?.parada).toBeTruthy();
    expect(grande.vagasDoMercado).toHaveLength(8);
    expect(grande.vagasDoMercado.map(v => v.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(grande.escola?.parada).toBeTruthy();
    expect(grande.terminal?.parada).toBeTruthy();
    expect(grande.sorveteria?.anel).toBeTruthy();
    const hoje = lugaresDaFamilia(MAPA);
    expect(hoje.posto).toBeNull();
    expect(hoje.vagasDoMercado).toEqual([]);
    expect(figuraDaVaga('estrela').artigo).toBe('da');
  });

  it('alvo com poses: o encaixe escolhe a pose de rumo mais perto do carro', () => {
    const alvo = {
      id: 'teste', parada: { x: 0, z: 0 },
      poses: [{ x: 1, z: 2, rumo: 0 }, { x: -1, z: -2, rumo: Math.PI }],
    };
    const indoNorte = poseCanonicoDoAlvo(alvo, null, { carro: { rumo: 0.2 } });
    expect(indoNorte).toMatchObject({ x: 1, z: 2 });
    const indoSul = poseCanonicoDoAlvo(alvo, null, { carro: { rumo: 3 } });
    expect(indoSul).toMatchObject({ x: -1, z: -2 });
  });

  it('a rota livre termina no meio do anel quando o alvo sai da rua', () => {
    const mapa = obterMapaGrande();
    const vaga = lugaresDaFamilia(mapa).vagasDoMercado[0];
    const estado = criarPasseio({ nivel: 'livre', direcao: 'livre', mapa });
    const rota = calcularRotaLivre(estado, vaga, mapa);
    const fim = rota.pontos.at(-1);
    expect(fim.x).toBeCloseTo(vaga.anel.x, 6);
    expect(fim.z).toBeCloseTo(vaga.anel.z, 6);
  });

  it('missão sem tipo que trave o carro continua com anéis (aneisDaMissao segue igual)', () => {
    const estado = criarEstadoInicial({ veiculo: 'carro', missoes: [{ tipo: 'casa', numero: 1 }] });
    expect(Array.isArray(aneisDaMissao(estado, MAPA))).toBe(true);
  });
});

describe('Passeio na Cidade — P20 D2: posto de gasolina', () => {
  it('o Dia da família começa no posto (o tanque está quase vazio)', () => {
    const mapa = obterMapaGrande();
    for (let semente = 1; semente <= 10; semente += 1) {
      const plano = montarDiaDaFamilia('curto', geradorComSemente(semente), { mapa });
      if (plano.missoes.some(m => m.tipo === 'posto')) expect(plano.missoes[0].tipo).toBe('posto');
    }
  });

  it('dirige até a bomba, enche o tanque em 3 toques e segue o dia', () => {
    const { mapa, estado } = diaNaMissao('posto');
    expect(estado.missoes[estado.indiceMissao].lugar.id).toBe('posto');
    const { estado: fim, eventos } = jogarAteMissaoAcabar(estado, mapa);
    expect(fim.indiceMissao).toBe(estado.indiceMissao + 1);
    expect(eventos.filter(e => e.tipo === 'acaoPedida').map(e => e.acao)).toEqual(['gasolina']);
    expect(eventos.filter(e => e.tipo === 'acaoPasso').map(e => e.passo)).toEqual([1, 2, 3]);
    expect(fim.feitos?.tanquesCheios).toBe(1);
    expect(fim.acao).toBeNull();
    // O carro termina parado do lado de uma das bombas, debaixo da cobertura.
    const posto = lugaresDaFamilia(mapa).posto;
    expect(Math.abs(fim.carro.z - posto.z)).toBeCloseTo(2.1, 1);
  });

  it('a rota vai direto para o anel quando o carro já saiu da rua na direção dele', () => {
    const { mapa, estado } = diaNaMissao('posto');
    const posto = lugaresDaFamilia(mapa).posto;
    const perto = { ...estado, carro: { ...estado.carro, x: posto.x - 0.5, z: 2.3, rumo: Math.PI } };
    const rota = calcularRotaLivre(perto, posto, mapa);
    expect(rota.pontos).toHaveLength(2);
    expect(rota.pontos[1]).toMatchObject({ x: posto.anel.x, z: posto.anel.z });
  });
});

describe('Passeio na Cidade — P20 D3: supermercado e vaga com figura', () => {
  it('mercado: estaciona na vaga N e põe N sacolas no porta-malas, contando', () => {
    const { mapa, estado } = diaNaMissao('mercado', { nivel: 'medio', semente: 5 });
    const missao = estado.missoes[estado.indiceMissao];
    expect(missao.numero).toBeGreaterThanOrEqual(1);
    expect(missao.numero).toBeLessThanOrEqual(5);
    expect(missao.lugar.id).toBe(`vaga-mercado-${missao.numero}`);
    expect(tipoDaMissao('mercado').falaPedido(missao)).toMatch(/^Vamos ao supermercado! Estaciona na vaga número /);
    const { estado: fim, eventos } = jogarAteMissaoAcabar(estado, mapa);
    expect(fim.indiceMissao).toBe(estado.indiceMissao + 1);
    const passos = eventos.filter(e => e.tipo === 'acaoPasso' && e.acao === 'sacolas');
    expect(passos.map(e => e.passo)).toEqual(Array.from({ length: missao.numero }, (_, i) => i + 1));
    expect(passos.every(e => e.total === missao.numero)).toBe(true);
    expect(fim.feitos?.sacolas).toBe(missao.numero);
  });

  it('mercado: no curto a vaga vai de 1 a 3; a voz conta as sacolas no feminino', () => {
    const mapa = obterMapaGrande();
    const vistos = new Set();
    for (let semente = 1; semente <= 40; semente += 1) {
      const estado = criarPasseio({ nivel: 'curto', veiculo: 'familia', direcao: 'livre', mapa, sortear: geradorComSemente(semente) });
      const m = pularParaMissao(estado, 'mercado', mapa).missoes.find(x => x.tipo === 'mercado');
      vistos.add(m.numero);
    }
    expect([...vistos].every(n => n >= 1 && n <= 3)).toBe(true);
    expect(sacolasPorExtenso(1)).toBe('Uma sacola');
    expect(sacolasPorExtenso(3)).toBe('Três sacolas');
    const def = tipoDaMissao('mercado');
    const vagas = lugaresDaFamilia(mapa).vagasDoMercado;
    expect(def.falaErro({ numero: 3 }, vagas[1])).toBe('Essa é a vaga número dois. Procura a vaga número três!');
    expect(def.falaAcerto({ numero: 2 })).toBe('Duas sacolas no porta-malas! Compras feitas!');
  });

  it('estacionar: vaga da figura pedida no pátio do estádio', () => {
    const { mapa, estado } = diaNaMissao('estacionar', { semente: 3 });
    const missao = estado.missoes[estado.indiceMissao];
    const vagas = lugaresDaFamilia(mapa).vagasComFigura;
    expect(vagas.map(v => v.figura)).toEqual(['circulo', 'triangulo', 'quadrado', 'estrela', 'coracao']);
    expect(missao.lugar.figura).toBe(missao.figura);
    const { estado: fim } = jogarAteMissaoAcabar(estado, mapa);
    expect(fim.indiceMissao).toBe(estado.indiceMissao + 1);
    expect(fim.feitos?.vagas).toEqual([missao.figura]);
    // Parado com o carro dentro da vaga (bico para o fundo).
    expect(Math.abs(fim.carro.x - missao.lugar.x)).toBeLessThan(0.3);
    const def = tipoDaMissao('estacionar');
    expect(def.falaPedido({ figura: 'estrela' })).toBe('Vamos ver o jogo no estádio! Estaciona na vaga da estrela!');
    expect(def.falaErro({ figura: 'estrela' }, vagas[0])).toBe('Essa é a vaga do círculo. Procura a vaga da estrela!');
  });

  it('parar na vaga errada fala o número dela e não cumpre a missão', () => {
    const { mapa, estado } = diaNaMissao('mercado', { semente: 5 });
    const missao = estado.missoes[estado.indiceMissao];
    const errada = lugaresDaFamilia(mapa).vagasDoMercado.find(v => v.numero !== missao.numero);
    // Para devagar dentro do anel da vaga errada.
    let est = { ...estado, carro: { ...estado.carro, x: errada.anel.x, z: errada.anel.z + 1.5, rumo: 0, velocidade: 0 } };
    const eventos = [];
    for (let i = 0; i < 60; i += 1) {
      const r = avancarPasseio(est, 1 / 30, {}, mapa);
      eventos.push(...r.eventos);
      est = r.estado;
    }
    expect(eventos.some(e => e.tipo === 'alvoErrado' && e.alvo?.id === errada.id)).toBe(true);
    expect(est.indiceMissao).toBe(estado.indiceMissao);
    expect(est.acao ?? null).toBeNull();
  });
});

describe('Passeio na Cidade — P20 D4: escola, vovó e sorveteria', () => {
  it('escola: busca os amiguinhos em ordem (1, 2 ou 3 pelo nível) e leva todos à escola', () => {
    for (const [nivel, quantos] of [['curto', 1], ['medio', 2], ['longo', 3]]) {
      const { mapa, estado } = diaNaMissao('escola', { nivel, semente: 21 });
      const missao = estado.missoes[estado.indiceMissao];
      expect(missao.amigos).toHaveLength(quantos);
      expect(new Set(missao.amigos.map(a => a.numero)).size).toBe(quantos);
      const { estado: fim, eventos } = jogarAteMissaoAcabar(estado, mapa, { maxSegundos: 400 });
      expect(fim.indiceMissao).toBe(estado.indiceMissao + 1);
      expect(eventos.filter(e => e.tipo === 'amiguinhoEntrou').map(e => e.numero)).toEqual(missao.amigos.map(a => a.numero));
      expect(eventos.filter(e => e.tipo === 'amiguinhosNaEscola')).toHaveLength(1);
      // Nenhuma bronca de “casa errada” parado na frente da casa de quem acabou de entrar.
      expect(eventos.some(e => e.tipo === 'alvoErrado')).toBe(false);
      expect(fim.feitos?.amiguinhos).toBe(quantos);
    }
  });

  it('escola: falas de pedido, de quem entrou e da chegada', () => {
    const def = tipoDaMissao('escola');
    const missao = { amigos: [{ numero: 3, bicho: 'gato' }, { numero: 7, bicho: 'pato' }], buscados: 0 };
    expect(def.falaPedido(missao)).toBe('Hora da escola! Vamos buscar o gatinho na casa número três!');
    expect(def.falaAcerto(missao, { tipo: 'casa', numero: 3 })).toBe('O gatinho entrou! Agora o patinho, na casa número sete!');
    expect(def.falaAcerto(missao, { tipo: 'casa', numero: 7 })).toBe('O patinho entrou! Todo mundo no carro! Vamos para a escola!');
    expect(def.falaPedido({ ...missao, buscados: 2 })).toBe('Todo mundo no carro! Vamos para a escola!');
    expect(def.falaAcerto(missao, { tipo: 'escola' })).toBe('Chegamos na escola! Tchau, amiguinhos! Boa aula!');
    expect(def.falaErro(missao, { tipo: 'casa', numero: 5 })).toBe('Essa é a casa número cinco. O gatinho está na casa número três!');
  });

  it('vovó: busca no terminal do Aeroportinho e leva até a casa N', () => {
    const { mapa, estado } = diaNaMissao('vovo', { semente: 8 });
    const missao = estado.missoes[estado.indiceMissao];
    expect(missao.lugar.id).toBe('terminal');
    const { estado: fim, eventos } = jogarAteMissaoAcabar(estado, mapa, { maxSegundos: 300 });
    expect(fim.indiceMissao).toBe(estado.indiceMissao + 1);
    expect(eventos.map(e => e.tipo).filter(t => t === 'vovoEntrou' || t === 'vovoEmCasa')).toEqual(['vovoEntrou', 'vovoEmCasa']);
    const def = tipoDaMissao('vovo');
    expect(def.falaPedido({ aBordo: false })).toBe('A vovó chegou de avião! Vamos buscar a vovó no aeroporto!');
    expect(def.falaPedido({ aBordo: true, numero: 4 })).toBe('A vovó está no carro! Vamos levar a vovó para a casa número quatro!');
  });

  it('sorveteria: no guichê o carro trava; errar fala a cor, o 2.º erro mostra a dica e o certo cumpre', () => {
    const { mapa, estado } = diaNaMissao('sorveteria', { semente: 4 });
    const missao = estado.missoes[estado.indiceMissao];
    expect(missao.opcoes).toHaveLength(3);
    expect(missao.opcoes).toContain(missao.pedido);
    const errados = missao.opcoes.filter(o => o !== missao.pedido);
    let tentativa = 0;
    const { estado: fim, eventos } = jogarAteMissaoAcabar(estado, mapa, {
      escolher: est => {
        const m = est.missoes[est.indiceMissao];
        if (m?.tipo !== 'sorveteria' || m.fase !== 'escolhendo') return null;
        tentativa += 1;
        return { sorvete: tentativa <= 2 ? errados[tentativa - 1] : m.pedido };
      },
    });
    expect(fim.indiceMissao).toBe(estado.indiceMissao + 1);
    const tipos = eventos.map(e => e.tipo).filter(t => t.startsWith('sorvete'));
    expect(tipos).toEqual(['sorvetePedido', 'sorveteErrado', 'sorveteErrado', 'sorveteDica', 'sorveteCerto']);
    expect(fim.feitos?.sorvetes).toBe(1);
  });

  it('sorveteria: parado na escolha, o carro não anda; a voz repete aos 10 s e mostra a dica aos 20 s', () => {
    const { mapa, estado } = diaNaMissao('sorveteria', { semente: 4 });
    const { estado: noGuiche } = jogarAteMissaoAcabar(estado, mapa, {
      ate: est => est.missoes[est.indiceMissao]?.fase === 'escolhendo',
      maxSegundos: 60,
    });
    expect(noGuiche.missoes[noGuiche.indiceMissao].fase).toBe('escolhendo');
    // A escolha abriu: agora só acelera e espera, sem escolher.
    let est = noGuiche;
    const x0 = est.carro.x;
    const z0 = est.carro.z;
    const eventos = [];
    for (let i = 0; i < 21 * 30; i += 1) {
      const r = avancarPasseio(est, 1 / 30, { direcaoLivre: { frente: true } }, mapa);
      eventos.push(...r.eventos);
      est = r.estado;
    }
    expect(Math.hypot(est.carro.x - x0, est.carro.z - z0)).toBeLessThan(0.05);
    expect(eventos.filter(e => e.tipo === 'sorvetePedido' && e.repetida)).toHaveLength(1);
    expect(eventos.filter(e => e.tipo === 'sorveteDica')).toHaveLength(1);
    expect(est.missoes[est.indiceMissao].fase).toBe('escolhendo');
  });

  it('o Dia da família tem as 7 cartas (sem repetir) na Cidade Grande', () => {
    const mapa = obterMapaGrande();
    const tipos = new Set();
    for (let semente = 1; semente <= 60; semente += 1) {
      const plano = montarDiaDaFamilia('longo', geradorComSemente(semente), { mapa });
      for (const m of plano.missoes) tipos.add(m.tipo);
      const semGaragem = plano.missoes.filter(m => m.tipo !== 'garagem' && m.tipo !== 'lavaRapido');
      expect(new Set(semGaragem.map(m => m.tipo)).size).toBe(semGaragem.length);
    }
    for (const t of ['posto', 'mercado', 'estacionar', 'escola', 'vovo', 'sorveteria', 'lama', 'lavaRapido']) {
      expect(tipos.has(t)).toBe(true);
    }
  });
});

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import {
  alavancaAtiva,
  aoChegarNoAlvo,
  avancarPasseio,
  blocosTocaveis,
  criarEstadoInicial,
  criarPasseio,
  rotaAteAlvo,
} from '../rael/passeio-na-cidade/jogo.js';
import {
  FALAS_SEMAFORO,
  falaDaMissao,
  falaDeAcerto,
  falaDeErro,
  falaDePuloErrado,
  falaDoPulo,
  textoDaMissao,
} from '../rael/passeio-na-cidade/missoes.js';
import { DODOIS } from '../rael/passeio-na-cidade/missoes/socorro.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

const CAMINHO_FIXTURE = path.resolve('tests/fixtures/passeio-na-cidade-p20-ouro.json');
const NIVEIS = ['curto', 'medio', 'longo'];
const SEMENTES_CARRO = [11, 7930, 15849, 23768, 31687];
const SEMENTES_ERRO_CARRO = [5, 6];
const VEICULOS_TRABALHO = ['bombeiros', 'policia', 'betoneira', 'tanque', 'ambulancia'];
const SETAS = ['cima', 'baixo', 'esquerda', 'direita'];
const CUIDADOS = ['curativo', 'gelo', 'remedio'];
const TODOS_OS_19_TIPOS = [
  'casa', 'balao', 'levar', 'loja', 'passageiro', 'lama', 'lavaRapido',
  'estrelas', 'chave', 'portao', 'ponte', 'pulos', 'garagem',
  'incendio', 'bandido', 'obra', 'buraco', 'combustivel', 'socorro',
];

const arredondar2 = valor => Math.round(valor * 100) / 100;

function limparValor(valor) {
  if (typeof valor === 'number') {
    return Number.isInteger(valor) ? valor : arredondar2(valor);
  }
  if (Array.isArray(valor)) return valor.map(limparValor);
  if (valor && typeof valor === 'object') {
    const copia = {};
    for (const [chave, v] of Object.entries(valor)) {
      if (v !== undefined) copia[chave] = limparValor(v);
    }
    return copia;
  }
  return valor;
}

function normalizarEvento(evento, veiculo = 'carro') {
  const ctx = { veiculo };
  switch (evento.tipo) {
    case 'partiu':
      return {
        tipo: evento.tipo,
        de: evento.de,
        para: evento.para,
        direcao: evento.direcao,
        ...(evento.meiaVolta ? { meiaVolta: true } : {}),
      };
    case 'chegouNoCruzamento':
      return { tipo: evento.tipo, no: evento.no };
    case 'paradaNoAlvo':
      return {
        tipo: evento.tipo,
        alvo: evento.alvo?.id ?? null,
        alvoTipo: evento.alvo?.tipo ?? null,
      };
    case 'alvoErrado':
      return {
        tipo: evento.tipo,
        alvo: evento.alvo?.id ?? null,
        tentativas: evento.tentativas,
        texto: textoDaMissao(evento.missao),
        fala: falaDeErro(evento.missao, evento.alvo),
      };
    case 'puloErrado':
      return {
        tipo: evento.tipo,
        numero: evento.numero,
        esperado: evento.esperado,
        tentativas: evento.tentativas,
        fala: falaDePuloErrado(evento.numero, evento.esperado),
      };
    case 'alvoCerto':
      return {
        tipo: evento.tipo,
        alvo: evento.alvo?.id ?? null,
        ...(evento.parcial ? { parcial: true } : {}),
        texto: textoDaMissao(evento.missao),
        fala: falaDeAcerto(evento.missao, evento.alvo, ctx),
      };
    case 'missaoCumprida':
      return {
        tipo: evento.tipo,
        indice: evento.indice,
        missaoTipo: evento.missao?.tipo ?? null,
        texto: textoDaMissao(evento.missao),
      };
    case 'chegouNoParque':
      return {
        tipo: evento.tipo,
        texto: textoDaMissao(evento.missao),
        fala: falaDaMissao(evento.missao, { proximoBloco: 1 }),
      };
    case 'puloComecou':
      return { tipo: evento.tipo, numero: evento.numero };
    case 'puloCerto':
      return {
        tipo: evento.tipo,
        numero: evento.numero,
        fala: falaDoPulo(evento.numero),
      };
    case 'pulosCompletos':
      return { tipo: evento.tipo, quantidade: evento.quantidade };
    case 'contagemSinal':
      return {
        tipo: evento.tipo,
        numero: evento.numero,
        fala: FALAS_SEMAFORO.contagem[evento.numero - 1],
      };
    case 'esperandoSinal':
      return { tipo: evento.tipo, fala: FALAS_SEMAFORO.espera };
    case 'sinalVerde':
      return { tipo: evento.tipo, fala: FALAS_SEMAFORO.verde };
    case 'passeioConcluido':
      return {
        tipo: evento.tipo,
        nivel: evento.nivel,
        ...(evento.modo ? { modo: evento.modo } : {}),
        fala: falaDeAcerto({ tipo: 'garagem' }, null, ctx),
      };
    default: {
      const { missao, alvo, ...resto } = evento;
      const saida = { ...limparValor(resto) };
      if (missao) {
        saida.missaoTipo = missao.tipo;
        saida.texto = textoDaMissao(missao);
      }
      if (alvo) saida.alvo = alvo.id ?? null;
      return saida;
    }
  }
}

function escolherToqueParque(estado, controleErro) {
  const br = estado.brincadeira || estado.blocos;
  if (!br) return null;

  if (br.nome === 'lanche' && br.ativo && !br.animacao) {
    const precisa = br.pedido.find(p => (br.restante?.[p.tipo] || 0) > 0);
    if (controleErro.erra && !controleErro.errouLanche && precisa) {
      const errada = br.frutas.find(f => !f.pega && f.tipo !== precisa.tipo);
      if (errada) {
        controleErro.errouLanche = true;
        return errada.id;
      }
    }
    const fruta = precisa ? br.frutas.find(f => !f.pega && f.tipo === precisa.tipo) : null;
    return fruta ? fruta.id : null;
  }

  if (br.nome === 'esconde' && br.ativo && br.fase === 'procurando') {
    if (controleErro.erra && !controleErro.errouEsconde.has(br.rodada)) {
      const outro = br.esconderijos?.find(e => e.id !== br.esconderijoId);
      if (outro) {
        controleErro.errouEsconde.add(br.rodada);
        return outro.id;
      }
    }
    return br.esconderijoId;
  }

  if (br.nome === 'ninho' && br.ativo && br.fase === 'escolhendo') {
    if (controleErro.erra && !controleErro.errouNinho.has(br.ovoAtual)) {
      const outro = br.ninhos?.find(n => n.cor !== br.ovoAtual);
      if (outro) {
        controleErro.errouNinho.add(br.ovoAtual);
        return outro.id;
      }
    }
    return `ninho-${br.ovoAtual}`;
  }

  if (br.nome === 'musica' && br.ativo && br.fase === 'repetindo' && !br.pulo && !br.posPulo) {
    const esperado = br.sequencia[br.indiceResposta];
    const chave = `${br.rodada}-${br.indiceResposta}`;
    if (controleErro.erra && !controleErro.errouMusica.has(chave)) {
      controleErro.errouMusica.add(chave);
      return `bloco-${esperado >= 5 ? 1 : esperado + 1}`;
    }
    return `bloco-${esperado}`;
  }

  if (!br.pulo) {
    const proximo = br.proximo || 1;
    if (controleErro.erra && !controleErro.errouBloco.has(proximo)) {
      controleErro.errouBloco.add(proximo);
      return `bloco-${proximo >= 5 ? 1 : proximo + 1}`;
    }
    return `bloco-${proximo}`;
  }
  return null;
}

function executarRodada({
  nivel = 'curto',
  modo = 'passeio',
  veiculo = 'carro',
  semente,
  segundosAEsmo = 0,
  errarParque = false,
  errarConsulta = false,
}) {
  let estado = criarPasseio({
    nivel,
    modo,
    veiculo,
    sortear: geradorComSemente(semente),
    mapa: MAPA,
  });
  const acaso = geradorComSemente(semente + 1000);
  let setaAEsmo = null;
  let errouConsultaNaMissao = -1;
  const controleErro = {
    erra: errarParque,
    errouBloco: new Set(),
    errouLanche: false,
    errouEsconde: new Set(),
    errouNinho: new Set(),
    errouMusica: new Set(),
  };
  const missoesIniciais = (estado.missoes || []).map(m => ({
    tipo: m.tipo,
    texto: textoDaMissao(m),
    pedidoInicial: falaDaMissao(m, { veiculo }),
  }));

  const eventos = [];
  let passos = 0;
  const maxPassos = 45000;
  const temErro = segundosAEsmo > 0 || errarParque || errarConsulta;

  while (!estado.concluido && passos < maxPassos) {
    const tocou = alavancaAtiva(estado, MAPA)
      ? 'alavanca'
      : (blocosTocaveis(estado, MAPA) ? escolherToqueParque(estado, controleErro) : null);

    let cuidado;
    if (estado.socorro?.fase === 'consulta') {
      const m = estado.missoes[estado.indiceMissao];
      const certo = DODOIS[m?.dodoi]?.cuidado || 'curativo';
      if (errarConsulta && errouConsultaNaMissao !== estado.indiceMissao) {
        errouConsultaNaMissao = estado.indiceMissao;
        cuidado = CUIDADOS.find(c => c !== certo) || 'gelo';
      } else {
        cuidado = certo;
      }
    }

    const acaoToque = estado.acao ? estado.acao.animando <= 0 : false;
    const aEsmo = segundosAEsmo > 0 && passos < segundosAEsmo * 30;
    if (aEsmo && passos % 30 === 0) {
      setaAEsmo = SETAS[Math.floor(acaso() * SETAS.length)];
    }
    const rota = (aEsmo || estado.modo === 'parque') ? null : rotaAteAlvo(estado, MAPA);
    const passo = avancarPasseio(
      estado,
      1 / 30,
      {
        seta: aEsmo ? setaAEsmo : (rota?.proximaSeta || null),
        segurando: false,
        tocou,
        acaoToque,
        cuidado,
      },
      MAPA,
    );
    estado = passo.estado;

    for (const ev of passo.eventos) {
      const normalizado = normalizarEvento(ev, veiculo);
      const anterior = eventos.at(-1);
      if (temErro && anterior && JSON.stringify({ ...anterior, vezes: undefined }) === JSON.stringify(normalizado)) {
        anterior.vezes = (anterior.vezes || 1) + 1;
      } else {
        eventos.push(normalizado);
      }
    }
    passos += 1;
  }

  expect(estado.concluido, `Rodada ${modo}/${veiculo}/${nivel} s=${semente} não concluiu em ${maxPassos} passos`).toBe(true);

  return {
    nivel,
    modo,
    veiculo,
    semente,
    ...(temErro ? { temErro: true } : {}),
    missoes: missoesIniciais,
    eventos,
    resumoFinal: limparValor({
      concluido: estado.concluido,
      missoesFeitas: estado.indiceMissao,
      noFinal: estado.carro.no,
      baloesNoCarro: estado.baloesNoCarro,
      baloesEntregues: estado.baloesEntregues,
      itens: estado.itens,
      passageiro: estado.passageiro,
      sujo: estado.sujo,
      lavando: estado.lavando,
      obrasFeitas: estado.obrasFeitas,
      feitos: estado.feitos,
    }),
  };
}

function gerarDadosOuro() {
  const rodadas = [];
  for (const nivel of NIVEIS) {
    for (const semente of SEMENTES_CARRO) {
      rodadas.push(executarRodada({ nivel, semente }));
    }
    for (const semente of SEMENTES_ERRO_CARRO) {
      rodadas.push(executarRodada({ nivel, semente, segundosAEsmo: 35, errarParque: true }));
    }
  }
  for (const veiculo of VEICULOS_TRABALHO) {
    rodadas.push(executarRodada({ nivel: 'curto', veiculo, semente: 7930 }));
    rodadas.push(executarRodada({ nivel: 'medio', veiculo, semente: 23768 }));
  }
  rodadas.push(executarRodada({ nivel: 'curto', veiculo: 'bombeiros', semente: 15849, segundosAEsmo: 20 }));
  rodadas.push(executarRodada({ nivel: 'curto', veiculo: 'ambulancia', semente: 15849, errarConsulta: true }));
  rodadas.push(executarRodada({ nivel: 'medio', modo: 'parque', veiculo: 'carro', semente: 7930 }));

  const falasDeErro = {
    balao: falaDeErro({ tipo: 'balao', cor: 'vermelho' }, { tipo: 'balao', cor: 'azul' }),
    casa: falaDeErro({ tipo: 'casa', numero: 2 }, { tipo: 'casa', numero: 4 }),
    levarBalao: falaDeErro({ tipo: 'levar', item: 'balao', cor: 'azul', numero: 3 }, { tipo: 'balao', cor: 'verde' }),
    levarCasa: falaDeErro({ tipo: 'levar', item: 'balao', cor: 'azul', numero: 3 }, { tipo: 'casa', numero: 1 }),
    loja: falaDeErro({ tipo: 'loja', loja: 'pizzaria' }, { tipo: 'loja', loja: 'padaria' }),
    puloErrado: falaDePuloErrado(4, 3),
  };

  return { rodadas, falasDeErro };
}

function primeiraDiferenca(esperado, atual, caminho = 'raiz') {
  if (Object.is(esperado, atual)) return null;
  if (
    typeof esperado !== typeof atual
    || esperado === null
    || atual === null
    || typeof esperado !== 'object'
  ) {
    return `${caminho}: esperado ${JSON.stringify(esperado)}, recebido ${JSON.stringify(atual)}`;
  }
  if (Array.isArray(esperado) !== Array.isArray(atual)) {
    return `${caminho}: tipos diferentes (array vs objeto)`;
  }
  if (Array.isArray(esperado)) {
    const limite = Math.min(esperado.length, atual.length);
    for (let i = 0; i < limite; i += 1) {
      const dif = primeiraDiferenca(esperado[i], atual[i], `${caminho}[${i}]`);
      if (dif) return dif;
    }
    if (esperado.length !== atual.length) {
      return `${caminho}.length: esperado ${esperado.length}, recebido ${atual.length}`;
    }
    return null;
  }
  const chaves = new Set([...Object.keys(esperado), ...Object.keys(atual)]);
  for (const chave of chaves) {
    const dif = primeiraDiferenca(esperado[chave], atual[chave], `${caminho}.${chave}`);
    if (dif) return dif;
  }
  return null;
}

describe('Passeio na Cidade — teste de ouro P20 (Etapa 0A)', () => {
  it('cobre todos os 19 tipos de missão, erros de alvo/ajuda e mantém rodadas idênticas ao ouro', () => {
    const atual = gerarDadosOuro();

    const tiposCumpridos = new Set();
    let totalAlvoErrado = 0;
    let totalMostrarAjuda = 0;
    for (const r of atual.rodadas) {
      for (const m of r.missoes) tiposCumpridos.add(m.tipo);
      for (const ev of r.eventos) {
        if (ev.tipo === 'missaoCumprida' && ev.missaoTipo) tiposCumpridos.add(ev.missaoTipo);
        if (ev.tipo === 'alvoErrado') totalAlvoErrado += 1;
        if (ev.tipo === 'mostrarAjuda') totalMostrarAjuda += 1;
      }
    }
    for (const tipo of TODOS_OS_19_TIPOS) {
      expect(tiposCumpridos.has(tipo), `Tipo de missão ausente no teste de ouro P20: ${tipo}`).toBe(true);
    }
    expect(totalAlvoErrado).toBeGreaterThanOrEqual(1);
    expect(totalMostrarAjuda).toBeGreaterThanOrEqual(1);

    if (process.env.GRAVAR_OURO === '1') {
      mkdirSync(path.dirname(CAMINHO_FIXTURE), { recursive: true });
      writeFileSync(CAMINHO_FIXTURE, `${JSON.stringify(atual, null, 2)}\n`, 'utf8');
      expect(existsSync(CAMINHO_FIXTURE)).toBe(true);
      return;
    }

    expect(existsSync(CAMINHO_FIXTURE), 'Fixture do teste de ouro P20 não encontrada').toBe(true);
    const esperado = JSON.parse(readFileSync(CAMINHO_FIXTURE, 'utf8'));
    const diferenca = primeiraDiferenca(esperado, atual);
    expect(diferenca, diferenca || '').toBeNull();
  }, 60000);
});

describe('aoChegarNoAlvo — contrato unitário (Etapa 0B)', () => {
  it('cumpre missão comum em alvo certo, zera ajuda e não muta o estado recebido', () => {
    const casa2 = MAPA.alvos.find(a => a.tipo === 'casa' && a.numero === 2);
    const base = criarEstadoInicial({
      nivel: 'curto',
      missoes: [{ tipo: 'casa', numero: 2 }, { tipo: 'garagem' }],
    });
    const inicial = {
      ...base,
      tentativas: 1,
      ajudaVisivel: true,
      inativo: 15,
      inatividadeAvisada: true,
    };

    const res = aoChegarNoAlvo(inicial, casa2, MAPA);

    expect(inicial.indiceMissao).toBe(0);
    expect(inicial.feitos.casas).toEqual([]);
    expect(res.estado.indiceMissao).toBe(1);
    expect(res.estado.feitos.casas).toEqual([2]);
    expect(res.estado.tentativas).toBe(0);
    expect(res.estado.ajudaVisivel).toBe(false);
    expect(res.estado.inativo).toBe(0);
    expect(res.estado.inatividadeAvisada).toBe(false);
    expect(res.eventos.map(e => e.tipo)).toEqual(['paradaNoAlvo', 'alvoCerto', 'missaoCumprida']);
  });

  it('abre ação de 3 passos sem avançar indiceMissao quando a missão pede ação (incêndio)', () => {
    const estado = criarPasseio({
      nivel: 'curto',
      veiculo: 'bombeiros',
      sortear: geradorComSemente(7930),
      mapa: MAPA,
    });
    const missao = estado.missoes[0];
    const res = aoChegarNoAlvo({ ...estado, tentativas: 1, ajudaVisivel: true }, missao.lugar, MAPA);

    expect(res.estado.indiceMissao).toBe(0);
    expect(res.estado.acao).toMatchObject({ acao: 'agua', passo: 0 });
    expect(res.estado.tentativas).toBe(0);
    expect(res.estado.ajudaVisivel).toBe(false);
    expect(res.eventos.map(e => e.tipo)).toEqual(['paradaNoAlvo', 'acaoPedida']);
  });

  it('registra erro de alvo e dispara mostrarAjuda na segunda tentativa errada', () => {
    const casa1 = MAPA.alvos.find(a => a.tipo === 'casa' && a.numero === 1);
    const inicial = criarEstadoInicial({
      nivel: 'curto',
      missoes: [{ tipo: 'casa', numero: 2 }, { tipo: 'garagem' }],
    });

    const primeiroErro = aoChegarNoAlvo(inicial, casa1, MAPA);
    expect(primeiroErro.estado.indiceMissao).toBe(0);
    expect(primeiroErro.estado.tentativas).toBe(1);
    expect(primeiroErro.estado.ajudaVisivel).toBe(false);
    expect(primeiroErro.eventos.map(e => e.tipo)).toEqual(['paradaNoAlvo', 'alvoErrado']);

    const segundoErro = aoChegarNoAlvo(primeiroErro.estado, casa1, MAPA);
    expect(segundoErro.estado.tentativas).toBe(2);
    expect(segundoErro.estado.ajudaVisivel).toBe(true);
    expect(segundoErro.eventos.map(e => e.tipo)).toEqual(['paradaNoAlvo', 'alvoErrado', 'mostrarAjuda']);
    expect(segundoErro.eventos[2].motivo).toBe('tentativas');
  });

  it('conclui na garagem via noDeChegada sem duplicar paradaNoAlvo', () => {
    const garagem = MAPA.alvos.find(a => a.tipo === 'garagem');
    const inicial = criarEstadoInicial({
      nivel: 'curto',
      missoes: [{ tipo: 'garagem' }],
    });

    const res = aoChegarNoAlvo(inicial, garagem, MAPA);

    expect(res.estado.concluido).toBe(true);
    expect(res.estado.indiceMissao).toBe(1);
    expect(res.eventos.map(e => e.tipo)).toEqual([
      'paradaNoAlvo',
      'alvoCerto',
      'missaoCumprida',
      'passeioConcluido',
    ]);
  });

  it('devolve estado intacto e sem eventos para entrada defensiva (alvo null ou sem missão)', () => {
    const garagem = MAPA.alvos.find(a => a.tipo === 'garagem');
    const inicial = criarEstadoInicial({
      nivel: 'curto',
      missoes: [{ tipo: 'casa', numero: 1 }],
    });

    expect(aoChegarNoAlvo(inicial, null, MAPA)).toEqual({ estado: inicial, eventos: [] });

    const semMissao = { ...inicial, missoes: [], indiceMissao: 0 };
    expect(aoChegarNoAlvo(semMissao, garagem, MAPA)).toEqual({ estado: semMissao, eventos: [] });
  });
});

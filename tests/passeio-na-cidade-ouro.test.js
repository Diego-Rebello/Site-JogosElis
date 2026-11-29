import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import {
  alavancaAtiva,
  avancarPasseio,
  blocosTocaveis,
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

const CAMINHO_FIXTURE = path.resolve('tests/fixtures/passeio-na-cidade-ouro.json');
const NIVEIS = ['curto', 'medio', 'longo'];
const SEMENTES = [1, 2, 3];

/** Gerador determinístico mulberry32 (seção 1.2). */
function geradorComSemente(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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

function normalizarEvento(evento) {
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
    case 'alvoCerto':
      return {
        tipo: evento.tipo,
        alvo: evento.alvo?.id ?? null,
        ...(evento.parcial ? { parcial: true } : {}),
        texto: textoDaMissao(evento.missao),
        fala: falaDeAcerto(evento.missao, evento.alvo),
      };
    case 'missaoCumprida':
      return {
        tipo: evento.tipo,
        indice: evento.indice,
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
        fala: falaDeAcerto({ tipo: 'garagem' }),
      };
    default: {
      const { missao, alvo, ...resto } = evento;
      const saida = { ...limparValor(resto) };
      if (missao) saida.texto = textoDaMissao(missao);
      if (alvo) saida.alvo = alvo.id ?? null;
      return saida;
    }
  }
}

function executarRodada(nivel, semente) {
  let estado = criarPasseio({ nivel, sortear: geradorComSemente(semente) });
  const missoesIniciais = (estado.missoes || []).map(m => ({
    texto: textoDaMissao(m),
    pedidoInicial: falaDaMissao(m),
  }));

  const eventos = [];
  let passos = 0;
  const maxPassos = 10000;
  while (!estado.concluido && passos < maxPassos) {
    let tocou = alavancaAtiva(estado, MAPA) ? 'alavanca' : null;
    const blocos = estado.brincadeira || estado.blocos;
    if (blocosTocaveis(estado, MAPA) && !blocos?.pulo) {
      tocou = `bloco-${blocos?.proximo || 1}`;
    }
    const rota = rotaAteAlvo(estado, MAPA);
    const passo = avancarPasseio(
      estado,
      1 / 30,
      { seta: rota?.proximaSeta || null, segurando: false, tocou },
      MAPA,
    );
    estado = passo.estado;
    for (const ev of passo.eventos) {
      eventos.push(normalizarEvento(ev));
    }
    passos += 1;
  }

  expect(estado.concluido, `Rodada ${nivel} semente ${semente} não concluiu em ${maxPassos} passos`).toBe(true);

  return {
    nivel,
    semente,
    missoes: missoesIniciais,
    eventos,
    resumoFinal: {
      concluido: estado.concluido,
      missoesFeitas: estado.indiceMissao,
      noFinal: estado.carro.no,
      baloesNoCarro: estado.baloesNoCarro,
      baloesEntregues: estado.baloesEntregues,
      feitos: {
        baloes: estado.feitos.baloes,
        casas: estado.feitos.casas,
        ponte: estado.feitos.ponte,
        portao: estado.feitos.portao,
        pulos: estado.feitos.pulos,
      },
    },
  };
}

function gerarDadosOuro() {
  const rodadas = [];
  for (const nivel of NIVEIS) {
    for (const semente of SEMENTES) {
      rodadas.push(executarRodada(nivel, semente));
    }
  }
  const falasDeErro = {
    balao: falaDeErro({ tipo: 'balao', cor: 'vermelho' }, { tipo: 'balao', cor: 'azul' }),
    casa: falaDeErro({ tipo: 'casa', numero: 2 }, { tipo: 'casa', numero: 4 }),
    balaoParaCasaBalao: falaDeErro(
      { tipo: 'balaoParaCasa', cor: 'azul', numero: 3 },
      { tipo: 'balao', cor: 'verde' },
    ),
    balaoParaCasaCasa: falaDeErro(
      { tipo: 'balaoParaCasa', cor: 'azul', numero: 3 },
      { tipo: 'casa', numero: 1 },
    ),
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

describe('Passeio na Cidade — teste de ouro (Etapa A1)', () => {
  it('mantém idênticas as 9 rodadas (curto/médio/longo × sementes 1, 2, 3) e as falas', () => {
    const atual = gerarDadosOuro();
    expect(atual.rodadas).toHaveLength(9);

    if (process.env.GRAVAR_OURO === '1') {
      mkdirSync(path.dirname(CAMINHO_FIXTURE), { recursive: true });
      writeFileSync(CAMINHO_FIXTURE, `${JSON.stringify(atual, null, 2)}\n`, 'utf8');
      expect(existsSync(CAMINHO_FIXTURE)).toBe(true);
      return;
    }

    expect(existsSync(CAMINHO_FIXTURE), 'Fixture do teste de ouro não encontrada').toBe(true);
    const esperado = JSON.parse(readFileSync(CAMINHO_FIXTURE, 'utf8'));
    const diferenca = primeiraDiferenca(esperado, atual);
    expect(diferenca, diferenca || '').toBeNull();
  });
});

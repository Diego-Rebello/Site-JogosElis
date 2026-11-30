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
// Revisão da Fase A: as sementes 1, 2 e 3 dão primeiros números quase iguais no mulberry32
// (0,63 / 0,73 / 0,80), e 8 das 9 rodadas sorteavam “Balão amarelo”. Estas são espalhadas.
const SEMENTES_ESPALHADAS = [11, 7930, 15849, 23768, 31687, 39606];
// Rodadas em que o robô erra de propósito (seção 3, item 8: o teste segue o plano, e o plano
// do P17 diz o que acontece no erro): passeia a esmo antes de seguir a rota (alvo errado,
// “por aí não tem rua”, ponte, portão e semáforo) e toca um bloco errado antes de cada pulo.
const SEMENTES_COM_ERRO = [5, 6, 7];
const SETAS = ['cima', 'baixo', 'esquerda', 'direita'];
const SEGUNDOS_A_ESMO = 45;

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
        fala: falaDaMissao(evento.missao, { proximoBloco: 1, brincadeira: evento.brincadeira }),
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

function executarRodada(nivel, semente, { erra = false } = {}) {
  let estado = criarPasseio({ nivel, sortear: geradorComSemente(semente) });
  const acaso = geradorComSemente(semente + 1000);
  let setaAEsmo = null;
  let errouEsteBloco = 0;
  const errosMusica = new Set();
  const missoesIniciais = (estado.missoes || []).map(m => ({
    texto: textoDaMissao(m),
    pedidoInicial: falaDaMissao(m),
  }));

  const eventos = [];
  let passos = 0;
  const maxPassos = 20000;
  while (!estado.concluido && passos < maxPassos) {
    let tocou = alavancaAtiva(estado, MAPA) ? 'alavanca' : null;
    if (blocosTocaveis(estado, MAPA)) {
      const br = estado.brincadeira || estado.blocos;
      if (br?.nome === 'lanche' && br.ativo && !br.animacao) {
        const precisa = br.pedido.find(p => (br.restante?.[p.tipo] || 0) > 0);
        const fruta = precisa ? br.frutas.find(f => !f.pega && f.tipo === precisa.tipo) : null;
        if (fruta) {
          if (erra && errouEsteBloco !== br.comidas + 1) {
            const errada = br.frutas.find(f => !f.pega && (br.restante?.[f.tipo] || 0) === 0);
            if (errada) {
              errouEsteBloco = br.comidas + 1;
              tocou = errada.id;
            } else {
              tocou = fruta.id;
            }
          } else {
            tocou = fruta.id;
          }
        }
      } else if (br?.nome === 'esconde' && br.ativo) {
        if (br.fase === 'procurando') {
          if (erra && errouEsteBloco !== br.rodada + 1) {
            errouEsteBloco = br.rodada + 1;
            const errado = br.esconderijos.find(e => e.id !== br.esconderijoId);
            tocou = errado ? errado.id : br.esconderijoId;
          } else {
            tocou = br.esconderijoId;
          }
        }
      } else if (br?.nome === 'ninho' && br.ativo) {
        if (br.fase === 'escolhendo') {
          if (erra && errouEsteBloco !== br.indice + 1) {
            errouEsteBloco = br.indice + 1;
            const errado = br.ninhos.find(n => n.cor !== br.ovoAtual);
            tocou = errado ? errado.id : `ninho-${br.ovoAtual}`;
          } else {
            tocou = `ninho-${br.ovoAtual}`;
          }
        }
      } else if (br?.nome === 'musica' && br.ativo) {
        if (br.fase === 'repetindo' && !br.pulo && !br.posPulo) {
          const esp = br.sequencia[br.indiceResposta];
          const chaveErro = `${br.rodada + 1}-${br.indiceResposta + 1}`;
          if (erra && !errosMusica.has(chaveErro)) {
            errosMusica.add(chaveErro);
            tocou = `bloco-${esp >= 5 ? 1 : esp + 1}`;
          } else {
            tocou = `bloco-${esp}`;
          }
        }
      } else if (!br?.pulo) {
        const proximo = br?.proximo || 1;
        if (erra && errouEsteBloco !== proximo) {
          // Um toque errado antes de cada pulo (o bloco seguinte ao certo, ou o 1 no último).
          errouEsteBloco = proximo;
          tocou = `bloco-${proximo >= 5 ? 1 : proximo + 1}`;
        } else {
          tocou = `bloco-${proximo}`;
        }
      }
    }
    const aEsmo = erra && passos < SEGUNDOS_A_ESMO * 30;
    if (aEsmo && passos % 30 === 0) setaAEsmo = SETAS[Math.floor(acaso() * SETAS.length)];
    const rota = aEsmo ? null : rotaAteAlvo(estado, MAPA);
    const passo = avancarPasseio(
      estado,
      1 / 30,
      { seta: aEsmo ? setaAEsmo : (rota?.proximaSeta || null), segurando: false, tocou },
      MAPA,
    );
    estado = passo.estado;
    for (const ev of passo.eventos) {
      const normalizado = normalizarEvento(ev);
      const anterior = eventos.at(-1);
      // Repetições seguidas iguais (ex.: “semRua” a cada quadro com a seta errada) viram uma
      // entrada com `vezes`, para o JSON não crescer sem dizer nada a mais.
      if (erra && anterior && JSON.stringify({ ...anterior, vezes: undefined }) === JSON.stringify(normalizado)) {
        anterior.vezes = (anterior.vezes || 1) + 1;
      } else {
        eventos.push(normalizado);
      }
    }
    passos += 1;
  }

  expect(estado.concluido, `Rodada ${nivel} semente ${semente} não concluiu em ${maxPassos} passos`).toBe(true);

  return {
    nivel,
    semente,
    ...(erra ? { erra: true } : {}),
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
  for (const nivel of NIVEIS) {
    for (const semente of SEMENTES_ESPALHADAS) {
      rodadas.push(executarRodada(nivel, semente));
    }
    for (const semente of SEMENTES_COM_ERRO) {
      rodadas.push(executarRodada(nivel, semente, { erra: true }));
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
  it('mantém idênticas as 36 rodadas (9 do A1, 18 com sementes espalhadas, 9 com erros) e as falas', () => {
    const atual = gerarDadosOuro();
    expect(atual.rodadas).toHaveLength(36);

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

// Linha de base da folha 1 do mapa (Etapa N0A do PLANO-J16-ALEM-DA-NEVOA-FASE-0-E-1.md).
// Refaz, com o código de hoje, os números guardados em tests/fixtures/ilhas-folha-1-ouro.json.
import { criarEstado, passo } from '../../Games/ilhas-dos-dragoes/jogo.js';
import { PODERES_IDS } from '../../Games/ilhas-dos-dragoes/ilha-nova-base.js';
import { alturaDoTerreno, definirIlhasExtras, quadradoDe } from '../../Games/ilhas-dos-dragoes/mundo.js';
import { ilhaDaParte2 } from '../../Games/ilhas-dos-dragoes/expansao.js';

export const MARCAS_DA_PARTE_2 = Object.freeze(['recife', 'cadeia', 'casinha', 'tartarugas']);
/** As teclas de cada passo viram um número (um bit por tecla), escrito em 2 letras hexadecimais. */
export const TECLAS = Object.freeze(['frente', 'freio', 'esquerda', 'direita', 'subir', 'descer', 'rajada']);
export const DT = 1 / 20;
const CADA = 50;

const arred = v => Math.round(v * 1000) / 1000 + 0; // milímetros; o "+ 0" troca −0 por 0

/** Liga o mundo sem a Ilha Misteriosa ('sem') ou com ela pronta, como no fim da Parte 3 ('com'). */
export function ligarMundo(qual) {
  definirIlhasExtras(qual === 'com' ? [ilhaDaParte2(MARCAS_DA_PARTE_2)] : []);
}

export function codificar(entradas) {
  return entradas.map(e => TECLAS.reduce((n, t, i) => n | (e[t] ? 1 << i : 0), 0).toString(16).padStart(2, '0')).join('');
}

export function decodificar(texto) {
  return texto.match(/../g).map((par) => {
    const n = parseInt(par, 16);
    return Object.fromEntries(TECLAS.map((t, i) => [t, Boolean(n & (1 << i))]));
  });
}

export function estadoParaVoar(inicio) {
  return {
    ...criarEstado({ etapa: 'jogando', idade: 'adulto', nivel: 'desafio', poderes: [...PODERES_IDS], ...inicio }),
    relogio: { dia: 5, hora: 9 },
  };
}

const fotografar = p => [arred(p.x), arred(p.y), arred(p.z), arred(p.direcao), arred(p.velocidade), p.modo];

/** Repete as teclas gravadas com o passo() de verdade: a posição a cada 50 passos e o vento do limite. */
export function repetirVoo({ inicio, teclas }) {
  let estado = estadoParaVoar(inicio);
  const posicoes = [fotografar(estado.posicao)];
  let passosNoVento = 0;
  decodificar(teclas).forEach((entrada, i) => {
    const r = passo(estado, entrada, DT, { temposMira: new Map() });
    estado = r.estado;
    if (r.eventos.some(e => e.tipo === 'limite' && e.motivo === 'mundo')) passosNoVento += 1;
    if ((i + 1) % CADA === 0) posicoes.push(fotografar(estado.posicao));
  });
  return { posicoes, passosNoVento };
}

export const medirPonto = ([x, z]) => ({ altura: arred(alturaDoTerreno(x, z)), quadrado: quadradoDe(x, z) });

// travessia.js — a passagem, o acampamento e a Mesa do Mapa em números (PURO).
//
// Referência R4 do “Além da névoa”. O jogo copia este arquivo para Games/ilhas-dos-dragoes/travessia.js
// (Etapas N1B a N1D) trocando só os imports.
// Direções em graus de bússola, como no voo.js: 0 = norte, 90 = leste, 180 = sul, 270 = oeste.

import { TAMANHO_DO_QUADRADO, folhaDe, metrosEntre, quadradoDasFolhas, quadradosEntre } from './folhas.js';
import { ACAMPAMENTO, ILHAS_DO_ALEM } from './ilha-das-pegadas.js';

// ---------------------------------------------------------------------------------------------
// A passagem
// ---------------------------------------------------------------------------------------------

/**
 * A faixa de mar por onde se atravessa, de um lado e do outro. `x` é onde a travessia começa: a 700 m do
 * centro de cada folha, dentro dos 720 m em que o vento da borda ainda não sopra (canto da faixa: 718 m).
 * `sai` é onde ela aparece do outro lado, 15 m para dentro, já indo embora da névoa.
 */
export const PASSAGEM = Object.freeze({
  meiaLargura: 160,
  ida: Object.freeze({ folha: 1, x: 700, rumo: 90, sai: Object.freeze({ x: 915, direcao: 90 }) }),
  volta: Object.freeze({ folha: 2, x: 900, rumo: 270, sai: Object.freeze({ x: 685, direcao: 270 }) }),
  alturaDeSaida: Object.freeze([14, 60]), // ela sai na altura em que entrou, dentro deste intervalo
});

/** Tempos da travessia (s). O jogo recarrega no fim de `fechar`; a cortina branca cobre o que demorar. */
export const TEMPOS = Object.freeze({ fechar: 2.2, minimoNoBranco: 1.6, abrir: 2.2 });

const diferenca = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/**
 * 'ida', 'volta' ou null. Precisa estar voando, dentro da faixa, e indo para a névoa (até 80° para os
 * lados): passar raspando ou sair dela de costas não atravessa.
 */
export function vaiAtravessar({ x, z, direcao, modo }, aberta = true) {
  if (!aberta || modo !== 'voo' || Math.abs(z) > PASSAGEM.meiaLargura) return null;
  const lado = folhaDe(x) === 1 ? 'ida' : 'volta';
  const p = PASSAGEM[lado];
  const passou = lado === 'ida' ? x >= p.x : x <= p.x;
  return passou && diferenca(direcao, p.rumo) <= 80 ? lado : null;
}

/** Onde ela aparece do outro lado: mesma latitude (z), altura presa no intervalo, rumo para fora da névoa. */
export function saidaDaPassagem(lado, { z, y }) {
  const p = PASSAGEM[lado];
  const [min, max] = PASSAGEM.alturaDeSaida;
  return {
    x: p.sai.x,
    z: Math.max(-PASSAGEM.meiaLargura, Math.min(PASSAGEM.meiaLargura, z)),
    y: Math.max(min, Math.min(max, y)),
    direcao: p.sai.direcao,
    modo: 'voo',
  };
}

// ---------------------------------------------------------------------------------------------
// O acampamento: posições a partir do centro do terraço (dx leste, dz sul), giro em radianos
// ---------------------------------------------------------------------------------------------

const A = ACAMPAMENTO;
const noAcampamento = (dx, dz, giro = 0) => Object.freeze({ x: A.x + dx, z: A.z + dz, giro });

export const PECAS_DO_ACAMPAMENTO = Object.freeze({
  fogueira: noAcampamento(0, 0),
  barraca: noAcampamento(9.5, -6, -1.15),  // a boca olha para a fogueira e para o mar
  mesa: noAcampamento(-1.5, -10.5, 0.12),
  amigo: noAcampamento(8, 8, -2.1),        // onde o dragão-folha espera
  amigoNuvem: noAcampamento(12, 3, -2.5),  // onde o dragão-nuvem espera (Fase 3)
  amigoAgua: noAcampamento(11, -3, -2.3),  // onde o dragão-d’água espera (Fase 4)
  pouso: noAcampamento(-5, 7, -1.57),      // onde ela acorda e onde o “Voltar” a põe
  bandeira: noAcampamento(-8, -11),
});
export const RAIO_DO_E = Object.freeze({ mesa: 6, fogueira: 6, amigo: 8 });

// ---------------------------------------------------------------------------------------------
// A Mesa do Mapa
// ---------------------------------------------------------------------------------------------

/**
 * O que ela põe no mapa em branco, nesta ordem. Cada fase acrescenta os lugares dela no fim da lista.
 * O quadrado é sempre calculado do lugar de verdade: se uma ilha mudar de lugar, a resposta muda junto.
 */
export const LUGARES_DA_MESA = Object.freeze([
  Object.freeze({ id: 'passagem', nome: 'A passagem', artigo: 'a', figura: 'nevoa', x: 900, z: 20 }),
  Object.freeze({ id: 'acampamento', nome: 'O acampamento', artigo: 'o', figura: 'barraca', x: A.x, z: A.z, de: 'passagem' }),
  Object.freeze({ id: 'pegadas', nome: 'Ilha das Pegadas', artigo: 'a', figura: 'pegada', x: ILHAS_DO_ALEM.pegadas.x, z: ILHAS_DO_ALEM.pegadas.z, de: 'passagem', meio: true }),
  Object.freeze({ id: 'jardim', nome: 'Jardim Gigante', artigo: 'o', figura: 'flor-gigante', x: ILHAS_DO_ALEM.jardim.x, z: ILHAS_DO_ALEM.jardim.z, de: 'pegadas', meio: true, etapaMesa: 'duas-ilhas' }),
  Object.freeze({ id: 'azul', nome: 'Buraco Azul', artigo: 'o', figura: 'anel-de-coral', x: ILHAS_DO_ALEM.buracoAzul.x, z: ILHAS_DO_ALEM.buracoAzul.z, de: 'acampamento', meio: true, etapaMesa: 'duas-ilhas' }),
  Object.freeze({ id: 'nevoa', nome: 'A ilha escondida', artigo: 'a', figura: 'morro', x: ILHAS_DO_ALEM.nevoa.x, z: ILHAS_DO_ALEM.nevoa.z, meio: true, etapaMesa: 'tres-rumos' }),
]);

/** Lugares disponíveis na Mesa conforme a etapa geral do `alem` e as ilhas prontas. */
export function lugaresDaMesaPara(etapaAlem = 'mesa', prontas = ['pegadas', 'jardim', 'azul']) {
  const iniciais = LUGARES_DA_MESA.filter(l => !l.etapaMesa);
  if (!etapaAlem || etapaAlem === 'chamado' || etapaAlem === 'passagem' || etapaAlem === 'acampamento' || etapaAlem === 'mesa' || etapaAlem === 'pegadas') {
    return iniciais;
  }
  const set = new Set(Array.isArray(prontas) ? prontas : []);
  if (etapaAlem === 'duas-ilhas') {
    return LUGARES_DA_MESA.filter(l => !l.etapaMesa || (l.etapaMesa === 'duas-ilhas' && set.has(l.id)));
  }
  return LUGARES_DA_MESA.filter(l => !l.etapaMesa || set.has(l.id));
}

const POR_ID = Object.freeze(Object.fromEntries(LUGARES_DA_MESA.map(l => [l.id, l])));
export const quadradoDoLugar = id => quadradoDasFolhas(POR_ID[id].x, POR_ID[id].z);

/** A conta do Desafio: quantos metros de um lugar a outro, andando pelos quadrados. Null se não tem conta. */
export function contaDoLugar(id) {
  const l = POR_ID[id];
  if (!l?.de) return null;
  const a = quadradoDoLugar(l.de);
  const b = quadradoDoLugar(id);
  return { de: l.de, quadradoDe: a, quadradoAte: b, quadrados: quadradosEntre(a, b), metros: metrosEntre(a, b) };
}

/** As 3 respostas da conta: a certa, a de quem esqueceu a escala e a de quem contou um quadrado a mais. */
export function respostasDaConta(id) {
  const c = contaDoLugar(id);
  if (!c) return [];
  return [c.quadrados * 100, c.metros, c.metros + TAMANHO_DO_QUADRADO];
}

const curto = l => l.nome.replace(/^[AO] /, ''); // “A passagem” → “passagem”, no meio da frase
const COLUNA = q => q[0];
const LINHA = q => q[1];

const PARA_ONDE = Object.freeze({ leste: 'para a direita', oeste: 'para a esquerda', norte: 'para cima', sul: 'para baixo' });

/**
 * A dica quando ela clica no quadrado errado. Nunca diz “errado” nem marca o mapa: diz o que ela clicou e
 * o que olhar em seguida. No Desafio, a 1.ª dica manda contar de novo a partir do lugar conhecido; da 2.ª em
 * diante (e nos outros níveis), ajuda a ler a letra e o número.
 */
export function dicaDoQuadrado(clicado, id, { nivel = 'aventura', tentativa = 1 } = {}) {
  const certo = quadradoDoLugar(id);
  if (clicado === certo) return '';
  const l = POR_ID[id];
  if (nivel === 'desafio' && l.de && tentativa === 1) {
    const caminho = caminhoPorExtenso(quadradoDoLugar(l.de), certo);
    const lados = Object.keys(PARA_ONDE).filter(r => caminho.includes(r)).map(r => `${r} é ${PARA_ONDE[r]}`).join(', ');
    return `Aí é o ${clicado}. Lembre: ${lados}. Conte de novo a partir d${POR_ID[l.de].artigo} ${curto(POR_ID[l.de])}.`;
  }
  if (COLUNA(clicado) === COLUNA(certo)) return `Aí é o ${clicado}. A letra está certa! Agora procure o número ${LINHA(certo)} do lado.`;
  if (LINHA(clicado) === LINHA(certo)) return `Aí é o ${clicado}. O número está certo! Agora procure a letra ${COLUNA(certo)} em cima.`;
  return `Aí é o ${clicado}. Procure a letra ${COLUNA(certo)} em cima e o número ${LINHA(certo)} do lado.`;
}

const quantos = n => (n === 1 ? '1 quadrado' : `${n} quadrados`);
/** “2 quadrados a leste”, “1 quadrado ao norte e 2 quadrados a leste”: o caminho na malha, por extenso. */
export function caminhoPorExtenso(deQuadrado, ateQuadrado) {
  const colunas = 'ABCDEFGHIJKLMNOP';
  const dx = colunas.indexOf(ateQuadrado[0]) - colunas.indexOf(deQuadrado[0]);
  const dz = Number(ateQuadrado[1]) - Number(deQuadrado[1]);
  const partes = [];
  if (dz) partes.push(`${quantos(Math.abs(dz))} ao ${dz < 0 ? 'norte' : 'sul'}`);
  if (dx) partes.push(`${quantos(Math.abs(dx))} a ${dx > 0 ? 'leste' : 'oeste'}`);
  return partes.join(' e ');
}

/** O pedido da Mesa, por nível. No Desafio ela parte de um lugar que já está no mapa e conta os quadrados. */
export function pedidoDaMesa(id, nivel = 'aventura') {
  const l = POR_ID[id];
  const q = quadradoDoLugar(id);
  if (nivel === 'passeio') return 'Clique no quadrado que está piscando.';
  const quem = l.meio ? 'O meio dela fica' : 'Fica'; // uma ilha ocupa vários quadrados
  if (nivel === 'aventura') return `${quem} no quadrado ${q}. Clique nesse quadrado do mapa.`;
  if (!l.de) return `${quem} na primeira coluna desta folha, na linha ${LINHA(q)}. Clique nesse quadrado do mapa.`;
  const de = POR_ID[l.de];
  return `${quem} ${caminhoPorExtenso(quadradoDoLugar(l.de), q)} d${de.artigo} ${curto(de)}. Clique nesse quadrado do mapa.`;
}

/** A conta por extenso: a pergunta do Desafio e o resumo que os outros níveis só leem. */
export function textoDaConta(id) {
  const c = contaDoLugar(id);
  if (!c || c.quadrados < 2) return null; // com 1 quadrado não há conta: a escala já é a resposta
  const n = `São ${c.quadrados} quadrados`;
  return {
    pergunta: `Do ${c.quadradoDe} até o ${c.quadradoAte} ${n.toLowerCase()}. Cada um mede 200 metros. Quantos metros ao todo?`,
    dica: `${n} de 200 metros: ${Array(c.quadrados).fill('200').join(' + ')}. Quanto dá?`,
    resumo: `Do ${c.quadradoDe} até o ${c.quadradoAte}: ${c.quadrados} × 200 m = ${c.metros} m`,
  };
}

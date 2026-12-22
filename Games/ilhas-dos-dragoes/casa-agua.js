// casa-agua.js — a casa da água, “O que o mar trouxe” (PURO: sem three, sem DOM).
//
// Conteúdo do 4.º ano (seção 8 do plano):
//   - Cores dos latões do Brasil (CONAMA 275/2001): vermelho = plástico, amarelo = metal, azul = papel, verde = vidro.
//   - EF04MA27 / EF04MA28: juntar dados, montar e ler gráfico de colunas.
//   - EF04MA09: metade (10), quarta parte (5) e décima parte (2) de 20 objetos.
//   - EF04GE11: cuidar da praia e reaproveitar materiais na casa (sem culpar ninguém e sem bicho ferido).

export const TOTAL_OBJETOS_PRAIA = 20;

export const LATOES = Object.freeze([
  Object.freeze({ id: 'plastico', nome: 'Plástico', cor: '#d93829', hex: 0xd93829, simbolo: 'garrafa', tecla: '1', total: 10 }),
  Object.freeze({ id: 'metal', nome: 'Metal', cor: '#e8b61f', hex: 0xe8b61f, simbolo: 'lata', tecla: '2', total: 5 }),
  Object.freeze({ id: 'papel', nome: 'Papel', cor: '#2874c5', hex: 0x2874c5, simbolo: 'caixa', tecla: '3', total: 3 }),
  Object.freeze({ id: 'vidro', nome: 'Vidro', cor: '#2d9950', hex: 0x2d9950, simbolo: 'pote', tecla: '4', total: 2 }),
]);

export const LATAO_POR_ID = Object.freeze(Object.fromEntries(LATOES.map(l => [l.id, l])));

export const OPCOES_PARTE = Object.freeze([
  Object.freeze({ id: 'metade', texto: 'A metade' }),
  Object.freeze({ id: 'quarta', texto: 'A quarta parte' }),
  Object.freeze({ id: 'decima', texto: 'A décima parte' }),
]);

/**
 * Os 20 objetos encontrados na areia (12) e na água rasa (8) perto de (349, 169).
 * Proporções: 10 plástico, 5 metal, 3 papel, 2 vidro.
 */
export const OBJETOS_PRAIA = Object.freeze([
  Object.freeze({ id: 0, nome: 'Garrafa de plástico', material: 'plastico', onde: 'areia', x: 337.0, z: 172.0 }),
  Object.freeze({ id: 1, nome: 'Latão de suco', material: 'metal', onde: 'agua', x: 355.2, z: 195.4 }),
  Object.freeze({ id: 2, nome: 'Tampinha de plástico', material: 'plastico', onde: 'areia', x: 337.0, z: 192.8 }),
  Object.freeze({ id: 3, nome: 'Caixa de papelão', material: 'papel', onde: 'areia', x: 339.6, z: 190.2 }),
  Object.freeze({ id: 4, nome: 'Pote de vidro', material: 'vidro', onde: 'agua', x: 357.8, z: 192.8 }),
  Object.freeze({ id: 5, nome: 'Boia furada de plástico', material: 'plastico', onde: 'agua', x: 360.4, z: 190.2 }),
  Object.freeze({ id: 6, nome: 'Lata amassada', material: 'metal', onde: 'areia', x: 339.6, z: 195.4 }),
  Object.freeze({ id: 7, nome: 'Balde de plástico', material: 'plastico', onde: 'areia', x: 342.2, z: 187.6 }),
  Object.freeze({ id: 8, nome: 'Copo de plástico', material: 'plastico', onde: 'agua', x: 363.0, z: 187.6 }),
  Object.freeze({ id: 9, nome: 'Papel de embrulho', material: 'papel', onde: 'areia', x: 342.2, z: 192.8 }),
  Object.freeze({ id: 10, nome: 'Colher de metal', material: 'metal', onde: 'areia', x: 344.8, z: 185.0 }),
  Object.freeze({ id: 11, nome: 'Garrafinha de plástico', material: 'plastico', onde: 'agua', x: 365.6, z: 182.4 }),
  Object.freeze({ id: 12, nome: 'Vidro arredondado', material: 'vidro', onde: 'agua', x: 368.2, z: 179.8 }),
  Object.freeze({ id: 13, nome: 'Pente de plástico', material: 'plastico', onde: 'areia', x: 344.8, z: 190.2 }),
  Object.freeze({ id: 14, nome: 'Anel de lata', material: 'metal', onde: 'agua', x: 370.8, z: 177.2 }),
  Object.freeze({ id: 15, nome: 'Pedaço de papelão', material: 'papel', onde: 'areia', x: 344.8, z: 195.4 }),
  Object.freeze({ id: 16, nome: 'Canudo de plástico', material: 'plastico', onde: 'areia', x: 347.4, z: 182.4 }),
  Object.freeze({ id: 17, nome: 'Tampa de metal', material: 'metal', onde: 'areia', x: 347.4, z: 187.6 }),
  Object.freeze({ id: 18, nome: 'Frasco de plástico', material: 'plastico', onde: 'agua', x: 373.4, z: 174.6 }),
  Object.freeze({ id: 19, nome: 'Cesto de plástico', material: 'plastico', onde: 'areia', x: 347.4, z: 192.8 }),
]);

export const PERGUNTAS_AGUA = Object.freeze({
  passeio: Object.freeze([
    Object.freeze({ id: 'mais', tipo: 'material', texto: 'Olhando o gráfico, qual material apareceu mais?', opcoes: Object.freeze(['plastico', 'metal', 'papel', 'vidro']), resposta: 'plastico' }),
  ]),
  aventura: Object.freeze([
    Object.freeze({ id: 'mais-que', tipo: 'opcoes', texto: 'Quantos plásticos apareceram a mais que metais?', opcoes: Object.freeze([3, 5, 10]), resposta: 5 }),
    Object.freeze({ id: 'metade', tipo: 'material', texto: 'No total juntamos 20 objetos. Qual material é a metade de 20?', opcoes: Object.freeze(['plastico', 'metal', 'vidro']), resposta: 'plastico' }),
  ]),
  desafio: Object.freeze([
    Object.freeze({ id: 'parte-plastico', tipo: 'parte', texto: 'Dos 20 objetos, que parte é o plástico (10)?', resposta: 'metade', quantos: 10 }),
    Object.freeze({ id: 'parte-metal', tipo: 'parte', texto: 'E que parte dos 20 é o metal (5)?', resposta: 'quarta', quantos: 5 }),
    Object.freeze({ id: 'parte-vidro', tipo: 'parte', texto: 'E que parte dos 20 é o vidro (2)?', resposta: 'decima', quantos: 2 }),
    Object.freeze({ id: 'diferenca', tipo: 'numero', texto: 'Quantos plásticos apareceram a mais que papelão (3)?', resposta: 7 }),
  ]),
});

export const FALAS_AGUA = Object.freeze({
  problema: 'A maré trouxe um monte de coisas de longe para a nossa praia! Vamos separar tudo e aproveitar o que servir na minha casa?',
  separar: 'Eu busco os que estão flutuando na água rasa! Escolha o latão certo para cada objeto.',
  grafico: 'A praia está limpinha! Olha o gráfico que se montou enquanto a gente separava.',
  reaproveitar: 'Com o que juntamos, dá para deixar a casa bem forte e colorida!',
  pedido: 'Agora pede para mim: lavar a casa! Chega perto do anel laranja e aperta E.',
  depois: 'Brilhando! Agora a Lagoa de Cristal tem a praia limpa e a minha casa pronta.',
  luz: 'Ficou tudo limpinho! Vamos acender a luz azul juntos?',
  pai: 'A praia voltou a ficar linda, e cada pedaço virou abrigo novo!',
  cresceu: 'Cresci! E olha que casa mais caprichada a gente fez reaproveitando tudo!',
});

export const DICAS_LATAO_AGUA = Object.freeze([
  'Olhe o desenho e a cor do latão: vermelho é plástico, amarelo é metal, azul é papel e verde é vidro.',
  'Esse objeto volta para a sua mão para você tentar outro latão!',
  'Confira o nome do objeto acima: ele combina com qual dos quatro latões?',
]);

export const DICAS_GRAFICO_AGUA = Object.freeze({
  mais: Object.freeze([
    'Procure a coluna mais alta do gráfico!',
    'Compare os números ao lado das quatro colunas.',
  ]),
  'mais-que': Object.freeze([
    'Plástico tem 10 e metal tem 5. Quanto falta de 5 para chegar em 10?',
    'Tire 5 de 10 e veja quanto sobra.',
  ]),
  metade: Object.freeze([
    'A metade de 20 é o número que somado com ele mesmo dá 20.',
    'Procure a coluna com 10 objetos.',
  ]),
  'parte-plastico': Object.freeze([
    'Quantos montinhos de 10 cabem dentro de 20?',
    '10 mais 10 dá 20: são 2 partes iguais!',
  ]),
  'parte-metal': Object.freeze([
    'Quantos montinhos de 5 cabem dentro de 20?',
    'Conte de 5 em 5 até 20: 5, 10, 15, 20.',
  ]),
  'parte-vidro': Object.freeze([
    'Quantos montinhos de 2 cabem dentro de 20?',
    'Conte de 2 em 2 até 20 para descobrir em quantas partes iguais ele se divide.',
  ]),
  diferenca: Object.freeze([
    'Plástico tem 10 e papelão tem 3. Quanto falta de 3 para chegar em 10?',
    'Conte nos dedos: 4, 5, 6, 7, 8, 9, 10.',
  ]),
});

const MASCARA_COMPLETA = (1 << TOTAL_OBJETOS_PRAIA) - 1;
const FASES = Object.freeze(['separar', 'grafico', 'fim']);
const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

/** Contagem real do gráfico, sempre calculada a partir da máscara de 20 bits. */
export function contagemDoGrafico(mascara) {
  const m = (Number.isInteger(mascara) ? mascara : 0) & MASCARA_COMPLETA;
  const c = { plastico: 0, metal: 0, papel: 0, vidro: 0, total: 0 };
  for (const obj of OBJETOS_PRAIA) {
    if ((m >>> obj.id) & 1) {
      c[obj.material] += 1;
      c.total += 1;
    }
  }
  return c;
}

/** O próximo objeto ainda não separado, ou `null` se todos os 20 já foram. */
export function proximoObjeto(mascara) {
  const m = (Number.isInteger(mascara) ? mascara : 0) & MASCARA_COMPLETA;
  return OBJETOS_PRAIA.find(o => !((m >>> o.id) & 1)) ?? null;
}

export const perguntasDaAgua = nivel => PERGUNTAS_AGUA[nivel] ?? PERGUNTAS_AGUA.desafio;
export const perguntaAtualAgua = (b, nivel) => {
  const lista = perguntasDaAgua(nivel);
  return lista[Math.min(Math.max(0, b.passo), lista.length - 1)];
};

/** Restaura o andamento salvo (recarregar com 7 separados volta exatamente com 7). */
export function lerBrinquedoAgua(dados, nivel = 'desafio') {
  const base = { fase: 'separar', mascara: 0, passo: 0, enganos: 0, ultimoTrocado: null };
  if (!dados || typeof dados !== 'object') return base;
  const mascara = Number.isInteger(dados.m) ? dados.m & MASCARA_COMPLETA : 0;
  const lista = perguntasDaAgua(nivel);
  const passo = Number.isInteger(dados.p) ? limitar(dados.p, 0, lista.length - 1) : 0;
  const enganos = Number.isInteger(dados.g) ? Math.max(0, dados.g) : 0;
  const todosSeparados = mascara === MASCARA_COMPLETA;
  let fase = FASES.includes(dados.f) ? dados.f : 'separar';
  if (fase === 'separar' && todosSeparados) fase = 'grafico';
  if (fase !== 'separar' && !todosSeparados) fase = 'separar';
  return { fase, mascara, passo, enganos, ultimoTrocado: null };
}

/** Formato compacto (<= 180 bytes) para o jogo salvo. */
export function guardarBrinquedoAgua(b) {
  return {
    f: b.fase,
    m: (b.mascara ?? 0) & MASCARA_COMPLETA,
    p: b.passo ?? 0,
    g: b.enganos ?? 0,
  };
}

/**
 * Escolhe um latão para o objeto atual.
 * Se o latão estiver trocado, devolve o objeto (a contagem não muda) e registra dica.
 */
export function escolherLatao(b, lataoId) {
  if (b.fase !== 'separar') return b;
  const obj = proximoObjeto(b.mascara);
  if (!obj) return { ...b, fase: 'grafico', enganos: 0, ultimoTrocado: null };
  if (!LATAO_POR_ID[lataoId]) return b;
  if (lataoId !== obj.material) {
    return { ...b, enganos: b.enganos + 1, ultimoTrocado: lataoId };
  }
  const mascara = (b.mascara | (1 << obj.id)) & MASCARA_COMPLETA;
  const acabou = mascara === MASCARA_COMPLETA;
  return {
    ...b,
    mascara,
    fase: acabou ? 'grafico' : 'separar',
    passo: acabou ? 0 : b.passo,
    enganos: 0,
    ultimoTrocado: null,
  };
}

/** Responde a pergunta atual sobre o gráfico. */
export function responderGraficoAgua(b, resposta, nivel = 'desafio') {
  if (b.fase !== 'grafico') return b;
  const lista = perguntasDaAgua(nivel);
  const q = perguntaAtualAgua(b, nivel);
  let certa = false;
  if (q.tipo === 'numero') {
    const limpo = String(resposta ?? '').trim();
    if (!/^\d{1,2}$/.test(limpo)) return b;
    certa = Number(limpo) === q.resposta;
  } else if (q.tipo === 'opcoes') {
    certa = Number(resposta) === q.resposta;
  } else {
    certa = String(resposta) === String(q.resposta);
  }
  if (!certa) return { ...b, enganos: b.enganos + 1 };
  if (b.passo + 1 >= lista.length) return { ...b, fase: 'fim', enganos: 0 };
  return { ...b, passo: b.passo + 1, enganos: 0 };
}

/** Dica atual, sem repetir a mesma duas vezes seguidas e sem dizer "errado". */
export function dicaDaAgua(b, nivel = 'desafio') {
  if (!b.enganos) return '';
  if (b.fase === 'separar') {
    return DICAS_LATAO_AGUA[(b.enganos - 1) % DICAS_LATAO_AGUA.length];
  }
  if (b.fase === 'grafico') {
    const q = perguntaAtualAgua(b, nivel);
    const lista = DICAS_GRAFICO_AGUA[q.id] ?? DICAS_LATAO_AGUA;
    return lista[(b.enganos - 1) % lista.length];
  }
  return '';
}

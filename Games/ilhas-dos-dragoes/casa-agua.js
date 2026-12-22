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
 * Os 20 objetos na areia (12, entre 0,5 e 2,3 m de altura) e na água rasa (8), na frente da casa.
 * São 10 de plástico, 5 de metal, 3 de papel e 2 de vidro. `forma`: a peça que a cena desenha (`pecas-casas-b.js`).
 */
export const OBJETOS_PRAIA = Object.freeze([
  Object.freeze({ id: 0, nome: 'Garrafa de plástico', material: 'plastico', onde: 'areia', forma: 'garrafa', x: 353.7, z: 187.8 }),
  Object.freeze({ id: 1, nome: 'Lata de suco', material: 'metal', onde: 'agua', forma: 'lata', x: 365.3, z: 187.6 }),
  Object.freeze({ id: 2, nome: 'Tampinha de plástico', material: 'plastico', onde: 'areia', forma: 'tampa', x: 364.4, z: 180.8 }),
  Object.freeze({ id: 3, nome: 'Caixa de papelão', material: 'papel', onde: 'areia', forma: 'caixa', x: 359.4, z: 186.0 }),
  Object.freeze({ id: 4, nome: 'Pote de vidro', material: 'vidro', onde: 'agua', forma: 'pote', x: 358.6, z: 191.3 }),
  Object.freeze({ id: 5, nome: 'Boia furada de plástico', material: 'plastico', onde: 'agua', forma: 'boia', x: 368.5, z: 180.0 }),
  Object.freeze({ id: 6, nome: 'Lata amassada', material: 'metal', onde: 'areia', forma: 'amassada', x: 366.3, z: 174.9 }),
  Object.freeze({ id: 7, nome: 'Balde de plástico', material: 'plastico', onde: 'areia', forma: 'balde', x: 362.3, z: 183.9 }),
  Object.freeze({ id: 8, nome: 'Copo de plástico', material: 'plastico', onde: 'agua', forma: 'copo', x: 361.2, z: 190.6 }),
  Object.freeze({ id: 9, nome: 'Papel de embrulho', material: 'papel', onde: 'areia', forma: 'papel', x: 357.1, z: 188.9 }),
  Object.freeze({ id: 10, nome: 'Colher de metal', material: 'metal', onde: 'areia', forma: 'colher', x: 364.0, z: 177.8 }),
  Object.freeze({ id: 11, nome: 'Garrafinha de plástico', material: 'plastico', onde: 'agua', forma: 'garrafa', x: 367.8, z: 183.0 }),
  Object.freeze({ id: 12, nome: 'Garrafa de vidro', material: 'vidro', onde: 'agua', forma: 'vidro', x: 362.1, z: 187.8 }),
  Object.freeze({ id: 13, nome: 'Pente de plástico', material: 'plastico', onde: 'areia', forma: 'pente', x: 359.3, z: 183.2 }),
  Object.freeze({ id: 14, nome: 'Lata de tinta vazia', material: 'metal', onde: 'agua', forma: 'tinta', x: 371.3, z: 179.4 }),
  Object.freeze({ id: 15, nome: 'Pedaço de papelão', material: 'papel', onde: 'areia', forma: 'papelao', x: 369.0, z: 175.3 }),
  Object.freeze({ id: 16, nome: 'Canudo de plástico', material: 'plastico', onde: 'areia', forma: 'canudo', x: 356.5, z: 185.5 }),
  Object.freeze({ id: 17, nome: 'Tampa de metal', material: 'metal', onde: 'areia', forma: 'tampa', x: 366.9, z: 178.3 }),
  Object.freeze({ id: 18, nome: 'Frasco de plástico', material: 'plastico', onde: 'agua', forma: 'frasco', x: 365.2, z: 183.8 }),
  Object.freeze({ id: 19, nome: 'Cesto de plástico', material: 'plastico', onde: 'areia', forma: 'cesto', x: 361.5, z: 180.4 }),
]);

export const PERGUNTAS_AGUA = Object.freeze({
  passeio: Object.freeze([
    Object.freeze({ id: 'mais', tipo: 'material', texto: 'Olhando o gráfico, qual material apareceu mais?', opcoes: Object.freeze(['plastico', 'metal', 'papel', 'vidro']), resposta: 'plastico' }),
  ]),
  aventura: Object.freeze([
    Object.freeze({ id: 'mais-que', tipo: 'opcoes', texto: 'Quantos objetos de plástico há a mais que os de metal?', opcoes: Object.freeze([3, 5, 10]), resposta: 5 }),
    Object.freeze({ id: 'metade', tipo: 'material', texto: 'Juntamos 20 objetos. Que material é a metade deles?', opcoes: Object.freeze(['plastico', 'metal', 'vidro']), resposta: 'plastico' }),
  ]),
  desafio: Object.freeze([
    Object.freeze({ id: 'parte-plastico', tipo: 'parte', texto: 'Olhe o gráfico: dos 20 objetos, que parte é de plástico?', resposta: 'metade', quantos: 10 }),
    Object.freeze({ id: 'parte-metal', tipo: 'parte', texto: 'E que parte dos 20 é de metal?', resposta: 'quarta', quantos: 5 }),
    Object.freeze({ id: 'parte-vidro', tipo: 'parte', texto: 'E que parte dos 20 é de vidro?', resposta: 'decima', quantos: 2 }),
    Object.freeze({ id: 'diferenca', tipo: 'numero', texto: 'Quantos objetos de plástico há a mais que os de papel?', resposta: 7 }),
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
  'Leia o nome do objeto outra vez: de que ele é feito?',
]);

export const DICAS_GRAFICO_AGUA = Object.freeze({
  mais: Object.freeze([
    'Procure a coluna mais alta do gráfico!',
    'Compare os números em cima das quatro colunas.',
  ]),
  'mais-que': Object.freeze([
    'Leia o número em cima das colunas do plástico e do metal.',
    'Plástico tem 10 e metal tem 5. Quanto falta de 5 para chegar em 10?',
  ]),
  metade: Object.freeze([
    'A metade de 20 é o número que somado com ele mesmo dá 20.',
    'Procure a coluna com 10 objetos.',
  ]),
  'parte-plastico': Object.freeze([
    'Leia o número em cima da coluna do plástico. Quantos montinhos desse tamanho cabem em 20?',
    'São 10 de plástico, e 10 mais 10 dá 20: quantas partes iguais?',
  ]),
  'parte-metal': Object.freeze([
    'Leia o número em cima da coluna do metal. Quantos montinhos desse tamanho cabem em 20?',
    'Conte de 5 em 5 até 20: 5, 10, 15, 20.',
  ]),
  'parte-vidro': Object.freeze([
    'Leia o número em cima da coluna do vidro. Quantos montinhos desse tamanho cabem em 20?',
    'Conte de 2 em 2 até 20 para descobrir em quantas partes iguais ele se divide.',
  ]),
  diferenca: Object.freeze([
    'Leia o número em cima das colunas do plástico e do papel.',
    'Plástico tem 10 e papel tem 3. Quanto falta de 3 para chegar em 10?',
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

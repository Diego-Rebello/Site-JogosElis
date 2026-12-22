// casa-gelo.js — a pilha de blocos, a conta e a construção livre (sem DOM e sem three.js).

export const LADO = 8;
export const ALTO = 4;
export const LUGARES_DE_BLOCO = LADO * LADO * ALTO;
/** Índice 0 é vazio. Cada cor tem também um desenho, para não depender só da cor. */
export const CORES_DE_BLOCO = Object.freeze([
  null,
  Object.freeze({ id: 'neve', nome: 'Neve', cor: 0xffffff, desenho: 'liso' }),
  Object.freeze({ id: 'gelo', nome: 'Gelo azul', cor: 0x8fd4ff, desenho: 'riscos' }),
  Object.freeze({ id: 'aurora', nome: 'Aurora', cor: 0xc9a8ff, desenho: 'pontos' }),
]);

/** A pilha de cada nível: largura × fundo × altura, menos `falta` blocos tirados do canto de cima. */
export const PILHAS = Object.freeze({
  passeio: Object.freeze({ x: 2, z: 2, y: 2, falta: 0 }),
  aventura: Object.freeze({ x: 3, z: 3, y: 2, falta: 0 }),
  desafio: Object.freeze({ x: 4, z: 3, y: 3, falta: 2 }),
});
/** Os blocos da pilha: `{ x, y, z }`, já no meio do chão. Os que faltam saem da frente, em cima, à direita. */
export function blocosDaPilha(nivel) {
  const p = PILHAS[nivel] ?? PILHAS.desafio;
  const dx = Math.floor((LADO - p.x) / 2);
  const dz = Math.floor((LADO - p.z) / 2);
  const lista = [];
  for (let y = 0; y < p.y; y += 1) {
    for (let z = 0; z < p.z; z += 1) {
      for (let x = 0; x < p.x; x += 1) {
        const falta = y === p.y - 1 && z === p.z - 1 && x >= p.x - p.falta;
        if (!falta) lista.push({ x: x + dx, y, z: z + dz });
      }
    }
  }
  return lista;
}
/** Blocos de uma camada cheia: é o primeiro passo da conta. */
export const camadaCheia = nivel => { const p = PILHAS[nivel] ?? PILHAS.desafio; return p.x * p.z; };
export const totalDaPilha = nivel => blocosDaPilha(nivel).length;
/** Quantos blocos aparecem para quem olha do canto da frente, à direita e de cima. */
export function blocosQueAparecem(nivel) {
  const lista = blocosDaPilha(nivel);
  const tem = new Set(lista.map(b => `${b.x},${b.y},${b.z}`));
  return lista.filter(b => !tem.has(`${b.x + 1},${b.y},${b.z}`) || !tem.has(`${b.x},${b.y + 1},${b.z}`) || !tem.has(`${b.x},${b.y},${b.z + 1}`)).length;
}

// ---- A construção livre: 256 lugares, 2 bits cada um, 88 letras no jogo salvo ----
export const obraVazia = () => new Uint8Array(LUGARES_DE_BLOCO);
export const indice = (x, y, z) => y * LADO * LADO + z * LADO + x;
export const alturaDaColuna = (obra, x, z) => { let y = 0; while (y < ALTO && obra[indice(x, y, z)]) y += 1; return y; };
/** Põe em cima do que já existe (bloco não flutua). Devolve a obra nova, ou a mesma se a coluna está cheia. */
export function porBloco(obra, x, z, cor) {
  const y = alturaDaColuna(obra, x, z);
  if (y >= ALTO || !CORES_DE_BLOCO[cor]) return obra;
  const nova = obra.slice();
  nova[indice(x, y, z)] = cor;
  return nova;
}
/** Tira o de cima da coluna, ou o da altura `y`: os de cima descem um lugar. */
export function tirarBloco(obra, x, z, y = alturaDaColuna(obra, x, z) - 1) {
  if (y < 0 || !obra[indice(x, y, z)]) return obra;
  const nova = obra.slice();
  for (let k = y; k < ALTO; k += 1) nova[indice(x, k, z)] = k + 1 < ALTO ? nova[indice(x, k + 1, z)] : 0;
  return nova;
}
export const quantosBlocos = obra => obra.reduce((n, c) => n + (c ? 1 : 0), 0);
export function guardarObra(obra) {
  const bytes = new Uint8Array(LUGARES_DE_BLOCO / 4);
  obra.forEach((c, i) => { bytes[i >> 2] |= (c & 3) << ((i & 3) * 2); });
  return btoa(String.fromCharCode(...bytes));
}
export function lerObra(texto) {
  const obra = obraVazia();
  try {
    const s = atob(texto);
    if (s.length !== LUGARES_DE_BLOCO / 4) return obra;
    for (let i = 0; i < obra.length; i += 1) obra[i] = (s.charCodeAt(i >> 2) >> ((i & 3) * 2)) & 3;
  } catch { return obraVazia(); }
  return obra;
}

/** A obra como lista `{ x, y, z, cor }`, para a cena desenhar. */
export function listaDeBlocos(obra) {
  const lista = [];
  obra.forEach((cor, i) => { if (cor) lista.push({ x: i % LADO, y: Math.floor(i / (LADO * LADO)), z: Math.floor(i / LADO) % LADO, cor }); });
  return lista;
}

export const FALAS_GELO = Object.freeze({
  problema: 'Cortei os blocos, mas o vento entra por todo lado. Falta fechar o meu iglu!',
  conta: 'Esta é a pilha que falta. Quantos blocos tem aqui? Conte também os que não aparecem!',
  conta_camada: 'Esta é a pilha que falta. Primeiro: quantos blocos tem uma camada cheia, como a de baixo?',
  conta_pilha: 'Agora, a pilha inteira. Conte também os blocos que não aparecem!',
  pedido: 'Pronto, no lugar! Agora me peça um sopro, para grudar tudo.',
  luz: 'O vento ficou do lado de fora! Acende a luz comigo?',
  pai: 'Que casa firme. O vento vai ter de dar a volta.',
  cresceu: 'Cresci! E sobrou gelo. Quer construir o que quiser aqui do lado?',
});
/** Cada lista tem duas ou mais dicas, e nenhuma dica está em duas listas: assim, nunca vem a mesma duas vezes seguidas. */
export const DICAS_CONTA = Object.freeze({
  camada: Object.freeze([
    'Conte uma fileira. Depois, conte quantas fileiras a camada tem.',
    'A camada de baixo é um retângulo cheio. Gire a pilha para ver os dois lados.',
  ]),
  poucos: Object.freeze([
    'Tem bloco escondido atrás. Quantas camadas a pilha tem?',
    'Conte uma camada cheia. Depois, conte quantas camadas a pilha tem.',
  ]),
  muitos: Object.freeze([
    'Veja a camada de cima: ela está completa?',
    'Pense na pilha toda cheia. Quantos blocos faltam no canto de cima?',
  ]),
});

// ---- O brinquedo, passo a passo. Só o Desafio tem 2 passos: a camada e, depois, a pilha. ----
export const RESPOSTAS_DA_AVENTURA = Object.freeze([14, 18, 9]);
const PASSOS_DA_CONTA = nivel => (nivel === 'desafio' ? 2 : 1);
/** A resposta certa do passo em que ela está. */
export const contaCerta = (b, nivel) => (nivel === 'desafio' && b.passo === 1 ? camadaCheia(nivel) : totalDaPilha(nivel));

/** Lê o andamento guardado. Valor estranho volta para o começo. */
export function lerBrinquedoGelo(dados, nivel) {
  const { p, r, e } = dados ?? {};
  const passo = p === 2 && PASSOS_DA_CONTA(nivel) === 2 ? 2 : 1;
  const enganos = Number.isInteger(e) && e > 0 && Number.isInteger(r) ? e : 0;
  return { passo, enganos, resposta: enganos ? r : null, pronto: false };
}
export const guardarBrinquedoGelo = b => ({ p: b.passo, r: b.resposta, e: b.enganos });

export function responderConta(b, texto, nivel) {
  if (b.pronto || !/^\d{1,3}$/.test(String(texto).trim())) return b;
  const n = Number(texto);
  if (n !== contaCerta(b, nivel)) return { ...b, enganos: b.enganos + 1, resposta: n };
  if (b.passo < PASSOS_DA_CONTA(nivel)) return { passo: b.passo + 1, enganos: 0, resposta: null, pronto: false };
  return { ...b, enganos: 0, resposta: null, pronto: true };
}
/** Quem contou só o que aparece ganha a dica do escondido. */
export function dicaDoGelo(b, nivel) {
  if (!b.enganos) return '';
  const lista = nivel === 'desafio' && b.passo === 1 ? DICAS_CONTA.camada : DICAS_CONTA[b.resposta < totalDaPilha(nivel) ? 'poucos' : 'muitos'];
  return lista[(b.enganos - 1) % lista.length];
}

// ---- A construção livre: o cursor anda pelo chão, e o bloco cai em cima da coluna. ----
export const criarConstrucao = texto => ({ obra: lerObra(texto), x: 3, z: 6, cor: 2, giro: 0 });
/** A seta, vista de quem olha: `lado` e `frente` valem −1, 0 ou 1, e o giro da câmera entra na conta. */
export function andarNaObra(c, lado, frente) {
  const [s, k] = [[0, 1], [1, 0], [0, -1], [-1, 0]][c.giro];
  const preso = v => Math.max(0, Math.min(LADO - 1, v));
  return { ...c, x: preso(c.x + lado * k - frente * s), z: preso(c.z - lado * s - frente * k) };
}
export const girarObra = c => ({ ...c, giro: (c.giro + 1) % 4 });
export const escolherCor = (c, cor) => (CORES_DE_BLOCO[cor] ? { ...c, cor } : c);
export const porNaObra = c => ({ ...c, obra: porBloco(c.obra, c.x, c.z, c.cor) });
export const tirarDaObra = c => ({ ...c, obra: tirarBloco(c.obra, c.x, c.z) });
/** Onde o próximo bloco cai; com a coluna cheia, o de cima dela. */
export const cursorDaObra = c => ({ x: c.x, z: c.z, y: Math.min(ALTO - 1, alturaDaColuna(c.obra, c.x, c.z)) });

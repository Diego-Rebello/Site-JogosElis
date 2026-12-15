/**
 * minimapa.js — minimapa redondo da cidade grande (P20, Etapa C7; D9).
 *
 * O veículo do Rael fica no meio, sempre apontando para cima (o mapa gira com ele, como a
 * câmera de trás). Mostra os bairros com a cor de cada um, o rio, o lago, o parque, as ruas,
 * o caminho até o alvo e o alvo piscando; se o alvo estiver fora do círculo, ele fica na borda,
 * na direção certa. Os balões dos chamados da cidade aberta (Fase D) entram depois.
 *
 * As contas (de onde cada ponto cai) são puras e testadas; o desenho usa um canvas 2D.
 */

/** Quantos metros da cidade cabem do meio até a borda do minimapa. */
export const RAIO_DO_MINIMAPA_EM_METROS = 55;

/**
 * Leva um ponto do mundo `(x, z)` para o minimapa: `{ x, y }` em pixels a partir do meio, com a
 * frente do veículo para cima. `carro`: `{ x, z, rumo }` (frente = (−sen, −cos)).
 */
export function pontoNoMinimapa(x, z, carro, raioPx, raioMetros = RAIO_DO_MINIMAPA_EM_METROS) {
  const escala = raioPx / raioMetros;
  const rumo = carro.rumo ?? Math.PI;
  const fx = -Math.sin(rumo);
  const fz = -Math.cos(rumo);
  const dx = x - carro.x;
  const dz = z - carro.z;
  const frente = dx * fx + dz * fz;
  const direita = dx * -fz + dz * fx;
  return { x: direita * escala, y: -frente * escala };
}

/** Prende um ponto do minimapa dentro do círculo (com uma margem); diz se teve de prender. */
export function prenderNoCirculo(ponto, raioPx, margem = 10) {
  const d = Math.hypot(ponto.x, ponto.y);
  const limite = raioPx - margem;
  if (d <= limite) return { ...ponto, naBorda: false };
  return { x: (ponto.x / d) * limite, y: (ponto.y / d) * limite, naBorda: true };
}

/** O minimapa aparece só na direção livre da cidade grande, durante o passeio. */
export function minimapaVisivel({ mapa, direcao, fase }) {
  return Boolean(mapa?.areas?.length) && direcao === 'livre' && fase === 'passeio';
}

const COR_RUA = '#8a929c';
const COR_TERRA = '#c49a6c';
const COR_AGUA = '#4fb3ea';
const COR_PARQUE = '#9fe07a';

/**
 * Desenha o minimapa no `ctx` (canvas quadrado de `lado` px). `alvo`: `{ x, z }` ou `null`;
 * `rota`: lista de pontos `{ x, z }` do caminho; `tempo` em segundos (o alvo pisca).
 */
export function desenharMinimapa(ctx, {
  lado, mapa, carro, alvo = null, rota = null, marcos = [], tempo = 0,
}) {
  const r = lado / 2;
  // Tamanhos pensados para 150 px; `k` acompanha o canvas (300 px de verdade em tela comum).
  const k = lado / 150;
  ctx.save();
  ctx.clearRect(0, 0, lado, lado);
  ctx.beginPath();
  ctx.arc(r, r, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#bfe8a6';
  ctx.fillRect(0, 0, lado, lado);

  // Transformação do mundo para o minimapa: carro no meio, frente para cima.
  const escala = r / RAIO_DO_MINIMAPA_EM_METROS;
  const rumo = carro.rumo ?? Math.PI;
  const fx = -Math.sin(rumo);
  const fz = -Math.cos(rumo);
  // Linhas da matriz: tela.x = direita·d, tela.y = −frente·d (d = ponto − carro).
  const a = -fz * escala;
  const b = -fx * escala;
  const c = fx * escala;
  const d = -fz * escala;
  ctx.setTransform(a, b, c, d, r - (a * carro.x + c * carro.z), r - (b * carro.x + d * carro.z));

  for (const area of mapa.areas || []) {
    ctx.fillStyle = area.cor;
    ctx.globalAlpha = 0.32;
    ctx.fillRect(area.ret.x0, area.ret.z0, area.ret.x1 - area.ret.x0, area.ret.z1 - area.ret.z0);
  }
  ctx.globalAlpha = 1;
  if (mapa.parque) {
    const p = mapa.parque;
    ctx.fillStyle = COR_PARQUE;
    ctx.fillRect(p.x0, p.z0, p.x1 - p.x0, p.z1 - p.z0);
  }
  ctx.fillStyle = COR_AGUA;
  const lim = mapa.limites || { xMin: -200, xMax: 200 };
  ctx.fillRect(lim.xMin - 20, mapa.rio.norte, lim.xMax - lim.xMin + 40, mapa.rio.sul - mapa.rio.norte);
  for (const lago of mapa.lagos || []) ctx.fillRect(lago.x0, lago.z0, lago.x1 - lago.x0, lago.z1 - lago.z0);

  // Ruas: as arestas do grafo (e as do sul do rio), largas como a rua de verdade.
  const terra = mapa.trechosDeTerra || [];
  const naTerra = (x, z) => terra.some(t => x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1);
  ctx.lineCap = 'round';
  ctx.lineWidth = (mapa.meiaRua || 2.2) * 2;
  for (const aresta of mapa.arestas || []) {
    if (aresta.portao) continue;
    const de = mapa.nos[aresta.de];
    const para = mapa.nos[aresta.para];
    if (!de || !para) continue;
    ctx.strokeStyle = naTerra((de.x + para.x) / 2, (de.z + para.z) / 2) ? COR_TERRA : COR_RUA;
    ctx.beginPath();
    ctx.moveTo(de.x, de.z);
    ctx.lineTo(para.x, para.z);
    ctx.stroke();
  }

  // O caminho até o alvo, em amarelo.
  if (rota?.length > 1) {
    ctx.strokeStyle = '#ff7a00';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rota[0].x, rota[0].z);
    for (const p of rota.slice(1)) ctx.lineTo(p.x, p.z);
    ctx.stroke();
  }

  // Marcos dos bairros (`{ x, z, cor }`): bolinhas da cor do bairro.
  for (const marco of marcos) {
    ctx.fillStyle = marco.cor;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(marco.x, marco.z, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // O alvo, piscando (na borda, se estiver longe).
  if (alvo) {
    const p = prenderNoCirculo(pontoNoMinimapa(alvo.x, alvo.z, carro, r), r, 14 * k);
    const pulso = 0.5 + 0.5 * Math.sin(tempo * 6);
    ctx.beginPath();
    ctx.arc(r + p.x, r + p.y, (9 + pulso * 5) * k, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 80, 60, ${0.35 + pulso * 0.3})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r + p.x, r + p.y, 7 * k, 0, Math.PI * 2);
    ctx.fillStyle = '#ff3b2f';
    ctx.fill();
    ctx.lineWidth = 2.5 * k;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  // O veículo do Rael: seta no meio, sempre para cima.
  ctx.beginPath();
  ctx.moveTo(r, r - 12 * k);
  ctx.lineTo(r + 9 * k, r + 10 * k);
  ctx.lineTo(r, r + 5 * k);
  ctx.lineTo(r - 9 * k, r + 10 * k);
  ctx.closePath();
  ctx.fillStyle = '#1d6fe0';
  ctx.fill();
  ctx.lineWidth = 3 * k;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
}

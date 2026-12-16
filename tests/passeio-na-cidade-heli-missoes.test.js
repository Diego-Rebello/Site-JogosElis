import { describe, expect, it } from 'vitest';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import { ALTURA_DO_GUINCHO, alturaDoChaoEm, helipontosDoMapa, obterHeliponto } from '../rael/passeio-na-cidade/helicoptero.js';
import { avancarPasseio, criarPasseio, pularParaMissao } from '../rael/passeio-na-cidade/jogo.js';
import { tipoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { alturaDoTelhado, prediosAltosDoMapa } from '../rael/passeio-na-cidade/missoes/helicoptero-comum.js';
import { FALAS_RESGATE } from '../rael/passeio-na-cidade/missoes/resgate.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import { CHAMADOS_DO_HELICOPTERO, montarPlantao } from '../rael/passeio-na-cidade/veiculos.js';

const mapa = obterMapaGrande();
const DT = 1 / 30;

/** Plantão do helicóptero já na missão `tipo`. */
function plantaoNaMissao(tipo, { nivel = 'curto', semente = 7, lugarForcado = null } = {}) {
  const estado = criarPasseio({
    nivel, veiculo: 'helicoptero', direcao: 'livre', mapa, sortear: geradorComSemente(semente),
  });
  const est = pularParaMissao(estado, tipo, mapa);
  if (!lugarForcado) return est;
  const forcada = tipoDaMissao(tipo).prepararMissao({ mapa, lugarForcado });
  return { ...est, missoes: est.missoes.map((m, i) => (i === est.indiceMissao ? forcada : m)) };
}

/** Nunca dentro de uma construção (fora o H de onde decola ou onde pousa). */
function conferirNuncaDentro(c) {
  if (c.fase === 'pousado' || c.fase === 'pousando') return;
  if (helipontosDoMapa(mapa).some(p => Math.hypot(c.x - p.x, c.z - p.z) < 0.5 && c.y >= p.y - 1e-6)) return;
  expect(c.y).toBeGreaterThanOrEqual(alturaDoChaoEm(c.x, c.z, mapa, 1.0) - 1e-6);
}

/**
 * Piloto de teste com as setas (como o Rael): vira para o ponto, segue com ↑ e solta perto para
 * parar no ar. `pousar` aperta Espaço quando o H do ponto fica disponível; `tocar` aperta o
 * botão da ação a cada 0,5 s.
 */
function pilotar(estado, ponto, { segundos = 90, ate, pousar = false, tocar = true } = {}) {
  let est = estado;
  const eventos = [];
  let t = 0;
  for (let i = 0; i < segundos / DT; i += 1) {
    const c = est.carro;
    const dx = ponto.x - c.x;
    const dz = ponto.z - c.z;
    const d = Math.hypot(dx, dz);
    let diff = Math.atan2(-dx, -dz) - c.rumo;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff <= -Math.PI) diff += 2 * Math.PI;
    const direcaoLivre = { frente: false, tras: false, esquerda: false, direita: false };
    if (c.fase === 'pousado') {
      direcaoLivre.frente = true;
    } else if (d > 1.2) {
      direcaoLivre.esquerda = diff > 0.08;
      direcaoLivre.direita = diff < -0.08;
      direcaoLivre.frente = Math.abs(diff) < 0.6 && d > 1.2 + Math.abs(c.velocidade) * 0.75;
    }
    const entrada = { direcaoLivre };
    if (pousar && c.fase === 'voando' && c.pousoPossivel && d < 3) entrada.pousar = true;
    if (tocar && est.acao && i % 15 === 0) entrada.acaoToque = true;
    const r = avancarPasseio(est, DT, entrada, mapa);
    est = r.estado;
    t += DT;
    eventos.push(...r.eventos);
    conferirNuncaDentro(est.carro);
    if (ate?.(est, r.eventos)) break;
  }
  return { estado: est, eventos, segundos: t };
}

const tipos = evs => evs.map(e => e.tipo);

describe('P20 E3 — resgate no telhado', () => {
  it('entra no plantão do helicóptero, que sempre termina no heliporto', () => {
    expect(CHAMADOS_DO_HELICOPTERO).toContain('resgate');
    for (const nivel of ['curto', 'medio', 'longo']) {
      const p = montarPlantao('helicoptero', nivel, geradorComSemente(3));
      expect(p.missoes.at(-1)).toEqual({ tipo: 'heliporto' });
      expect(p.missoes.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('o gatinho fica no telhado de um prédio alto sem H, no canto livre da laje', () => {
    const predios = prediosAltosDoMapa(mapa);
    expect(predios.length).toBeGreaterThanOrEqual(8);
    for (const p of predios) {
      // O lugar fica em cima do próprio prédio, na altura da laje.
      expect(Math.abs(p.x - p.predio.x)).toBeLessThan(p.predio.largura / 2 - 0.8);
      expect(Math.abs(p.z - p.predio.z)).toBeLessThan(p.predio.profundidade / 2 - 0.8);
      expect(p.y).toBeCloseTo(alturaDoTelhado(p.predio), 5);
      expect(alturaDoChaoEm(p.x, p.z, mapa, 0.2)).toBeGreaterThan(p.y - 0.01);
    }
    const est = plantaoNaMissao('resgate');
    const m = est.missoes[est.indiceMissao];
    expect(m).toMatchObject({ tipo: 'resgate', fase: 'ir', preparada: true });
    expect(predios.map(p => p.id)).toContain(m.lugar.id);
  });

  it('sorteios seguidos não repetem o prédio dos últimos resgates', () => {
    const def = tipoDaMissao('resgate');
    const sortear = geradorComSemente(5);
    let historico = {};
    const vistos = [];
    for (let i = 0; i < 6; i += 1) {
      const m = def.prepararMissao({ mapa, sortear, historico });
      expect(historico.resgate || []).not.toContain(m.lugar.id);
      vistos.push(m.lugar.id);
      historico = { resgate: [...(historico.resgate || []), m.lugar.id].slice(-3) };
    }
    expect(new Set(vistos).size).toBeGreaterThanOrEqual(4);
  });

  it('do heliporto ao telhado, cesta em 3 toques, H do hospital e de volta ao heliporto', () => {
    let est = plantaoNaMissao('resgate');
    const lugar = est.missoes[est.indiceMissao].lugar;
    expect(tipoDaMissao('resgate').falaPedido(est.missoes[est.indiceMissao])).toBe(FALAS_RESGATE.pedido);

    // 1) Voa até o gatinho e para em cima: a cesta é pedida, ele desce perto do telhado.
    let r = pilotar(est, lugar, { tocar: false, ate: e => Boolean(e.acao) });
    est = r.estado;
    expect(est.acao).toMatchObject({ acao: 'cesta', passo: 0 });
    expect(r.eventos).toContainEqual(expect.objectContaining({ tipo: 'acaoPedida', acao: 'cesta' }));
    expect(est.carro.y - lugar.y).toBeLessThanOrEqual(7);
    expect(est.carro.y - lugar.y).toBeGreaterThan(2);
    expect(Math.hypot(est.carro.x - lugar.x, est.carro.z - lugar.z)).toBeLessThanOrEqual(4.5);

    // 2) Parado no ar durante a ação: as setas não mexem nele.
    const antes = { x: est.carro.x, z: est.carro.z };
    const preso = avancarPasseio(est, 0.5, { direcaoLivre: { frente: true } }, mapa).estado;
    expect(Math.hypot(preso.carro.x - antes.x, preso.carro.z - antes.z)).toBeLessThan(0.05);

    // 3) A cesta desce até o telhado no 1.º toque.
    const v1 = avancarPasseio(est, DT, { acaoToque: true }, mapa).estado;
    const def = tipoDaMissao('resgate');
    let v = v1;
    for (let i = 0; i < 30; i += 1) v = avancarPasseio(v, DT, {}, mapa).estado;
    const vis = def.visualDoHelicoptero(v.missoes[v.indiceMissao], v, mapa);
    expect(vis.cesta).toBeCloseTo(v.carro.y - lugar.y + ALTURA_DO_GUINCHO, 5);
    expect(vis.desenhos[0]).toMatchObject({ tipo: 'gatinho', naCesta: 0 });

    // 4) Três toques: gatinho na cesta; o alvo vira o H do hospital.
    r = pilotar(est, est.carro, { segundos: 10, ate: e => e.missoes[e.indiceMissao]?.fase === 'levar' });
    est = r.estado;
    expect(tipos(r.eventos).filter(t => t === 'acaoPasso')).toHaveLength(3);
    expect(tipos(r.eventos)).toContain('gatinhoNaCesta');
    expect(est.acao).toBe(null);
    const hospital = obterHeliponto('hospital', mapa);
    expect(def.alvoAtual(est.missoes[est.indiceMissao], est, mapa)).toMatchObject({ heliponto: 'hospital', x: hospital.x, z: hospital.z });
    expect(def.helipontoAlvo(est.missoes[est.indiceMissao], est)).toBe('hospital');
    expect(def.visualDoHelicoptero(est.missoes[est.indiceMissao], est, mapa).desenhos[0].naCesta).toBe(1);

    // 5) Pousa no hospital: missão cumprida, marca de resgate.
    r = pilotar(est, hospital, { pousar: true, ate: e => e.indiceMissao > 0 });
    est = r.estado;
    expect(tipos(r.eventos)).toContain('missaoCumprida');
    expect(est.feitos.resgates).toBe(1);
    expect(est.missoes[est.indiceMissao].tipo).toBe('heliporto');

    // 6) Volta ao heliporto e pousa: plantão concluído.
    r = pilotar(est, obterHeliponto('heliporto', mapa), { pousar: true, ate: e => e.concluido });
    expect(r.estado.concluido).toBe(true);
    expect(tipos(r.eventos)).toContain('passeioConcluido');
  });

  it('em todos os prédios: chega por cima sem entrar em nada e a cesta é pedida', () => {
    for (const predio of prediosAltosDoMapa(mapa)) {
      const est = plantaoNaMissao('resgate', { lugarForcado: predio.id });
      expect(est.missoes[est.indiceMissao].lugar.id).toBe(predio.id);
      const r = pilotar(est, predio, { tocar: false, ate: e => Boolean(e.acao) });
      expect(r.estado.acao?.acao, predio.id).toBe('cesta');
      expect(r.segundos, predio.id).toBeLessThan(60);
    }
  });

  it('chegando rápido perto do gatinho a voz pede para parar, uma vez só', () => {
    const est = plantaoNaMissao('resgate');
    const lugar = est.missoes[est.indiceMissao].lugar;
    const r = pilotar(est, lugar, { tocar: false, ate: e => Boolean(e.acao) });
    expect(tipos(r.eventos).filter(t => t === 'pareAquiNoAr').length).toBeLessThanOrEqual(1);
  });
});

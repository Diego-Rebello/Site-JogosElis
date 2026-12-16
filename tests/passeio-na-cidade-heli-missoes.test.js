import { afterAll, describe, expect, it } from 'vitest';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import { ALTURA_DO_GUINCHO, alturaDoChaoEm, helipontosDoMapa, obterHeliponto } from '../rael/passeio-na-cidade/helicoptero.js';
import { alvoAtualDe, avancarPasseio, criarPasseio, pularParaMissao } from '../rael/passeio-na-cidade/jogo.js';
import { tipoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { alturaDoTelhado, prediosAltosDoMapa } from '../rael/passeio-na-cidade/missoes/helicoptero-comum.js';
import { FALAS_RESGATE } from '../rael/passeio-na-cidade/missoes/resgate.js';
import { aguaMaisPerto, lugaresDoFogo, pontosDeAgua } from '../rael/passeio-na-cidade/missoes/balde.js';
import { destinosDaEntrega, lugarDaCaixa } from '../rael/passeio-na-cidade/missoes/entrega.js';
import { aguaEmbaixo } from '../rael/passeio-na-cidade/helicoptero.js';
import { AREAS_DO_ESCONDE, RAIO_DA_LUZ, moitasDaArea } from '../rael/passeio-na-cidade/missoes/holofote.js';
import { ARGOLAS_POR_NIVEL, CIRCUITOS, argolasDoCircuito } from '../rael/passeio-na-cidade/missoes/argolas.js';
import { marcosDaCidade, posicaoParaAFoto } from '../rael/passeio-na-cidade/missoes/foto.js';
import { superficieNoPonto } from '../rael/passeio-na-cidade/direcao.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';
import { CHAMADOS_DO_HELICOPTERO, montarPlantao } from '../rael/passeio-na-cidade/veiculos.js';

const mapa = obterMapaGrande();
const DT = 1 / 30;

/** Plantão do helicóptero já na missão `tipo`. */
function plantaoNaMissao(tipo, { nivel = 'curto', semente = 7, lugarForcado = null, certa = null } = {}) {
  const estado = criarPasseio({
    nivel, veiculo: 'helicoptero', direcao: 'livre', mapa, sortear: geradorComSemente(semente),
  });
  const est = pularParaMissao(estado, tipo, mapa);
  let missao = lugarForcado
    ? tipoDaMissao(tipo).prepararMissao({ estado: est, mapa, lugarForcado })
    : est.missoes[est.indiceMissao];
  if (certa !== null) missao = { ...missao, certa };
  // Só esta missão e a volta ao heliporto (o plantão sorteia a ordem dos chamados).
  return { ...est, missoes: [missao, { tipo: 'heliporto' }], indiceMissao: 0 };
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
function pilotar(estado, pontoOuFuncao, { segundos = 90, ate, pousar = false, tocar = true } = {}) {
  let est = estado;
  const eventos = [];
  let t = 0;
  for (let i = 0; i < segundos / DT; i += 1) {
    const c = est.carro;
    const ponto = typeof pontoOuFuncao === 'function' ? pontoOuFuncao(est) : pontoOuFuncao;
    const querPousar = typeof pousar === 'function' ? pousar(est) : pousar;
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
    if (querPousar && c.fase === 'voando' && c.pousoPossivel && d < 3) entrada.pousar = true;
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
    const comSeta = avancarPasseio(est, 0.5, { direcaoLivre: { frente: true, esquerda: true } }, mapa).estado;
    const semSeta = avancarPasseio(est, 0.5, {}, mapa).estado;
    expect(comSeta.carro).toMatchObject({ x: semSeta.carro.x, z: semSeta.carro.z, rumo: semSeta.carro.rumo });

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
    const i0 = est.indiceMissao;
    r = pilotar(est, hospital, { pousar: true, ate: e => e.indiceMissao > i0 });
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

describe('P20 E4 — balde no incêndio', () => {
  it('o fogo fica num telhado alto ou no Sítio; há água livre no rio, no lago e no laguinho', () => {
    const lugares = lugaresDoFogo(mapa);
    expect(lugares.some(l => l.onde === 'celeiro')).toBe(true);
    expect(lugares.filter(l => l.onde === 'predio').length).toBeGreaterThanOrEqual(8);
    const aguas = new Set(pontosDeAgua(mapa).map(p => p.agua));
    expect([...aguas].sort()).toEqual(['lago-da-praia', 'laguinho', 'rio']);
    for (const p of pontosDeAgua(mapa)) {
      expect(aguaEmbaixo(p.x, p.z, mapa)).toBeTruthy();
      expect(alturaDoChaoEm(p.x, p.z, mapa, 3.2)).toBeLessThanOrEqual(2);
    }
  });

  it('balde vazio: a seta mostra a água mais perto; passando baixinho em cima dela, enche', () => {
    let est = plantaoNaMissao('balde');
    const def = tipoDaMissao('balde');
    let m = est.missoes[est.indiceMissao];
    expect(m.fase).toBe('agua');
    const agua = def.alvoAtual(m, est, mapa);
    expect(agua).toMatchObject({ tipo: 'agua' });
    expect(agua).toEqual(aguaMaisPerto(est.carro, mapa));
    const r = pilotar(est, agua, { tocar: false, ate: e => e.missoes[e.indiceMissao].fase === 'fogo' });
    est = r.estado;
    m = est.missoes[est.indiceMissao];
    expect(m.fase).toBe('fogo');
    expect(tipos(r.eventos)).toContain('baldeCheio');
    expect(est.carro.y).toBeLessThanOrEqual(6);
    expect(def.alvoAtual(m, est, mapa)).toEqual(m.lugar);
    expect(def.visualDoHelicoptero(m, est, mapa).balde.cheio).toBe(true);
  });

  it('cheio, voa até o fogo, para em cima e apaga em 3 toques', () => {
    for (const lugar of lugaresDoFogo(mapa)) {
      let est = plantaoNaMissao('balde', { lugarForcado: lugar.id });
      const agua = aguaMaisPerto(est.carro, mapa);
      est = pilotar(est, agua, { tocar: false, ate: e => e.missoes[e.indiceMissao].fase === 'fogo' }).estado;
      let r = pilotar(est, lugar, { tocar: false, ate: e => Boolean(e.acao) });
      expect(r.estado.acao?.acao, lugar.id).toBe('balde');
      expect(r.estado.carro.y - lugar.y, lugar.id).toBeGreaterThan(4);
      const i0 = r.estado.indiceMissao;
      r = pilotar(r.estado, r.estado.carro, { segundos: 10, ate: e => e.indiceMissao > i0 });
      expect(tipos(r.eventos).filter(t => t === 'acaoPasso'), lugar.id).toHaveLength(3);
      expect(tipos(r.eventos), lugar.id).toContain('missaoCumprida');
      expect(r.estado.feitos.incendiosDoAlto, lugar.id).toBe(1);
    }
  });
});

describe('P20 E4 — entrega pendurada', () => {
  it('a caixa fica em cima dos contêineres fora do guindaste; destinos no Sítio e no Centro Alto', () => {
    const caixa = lugarDaCaixa(mapa);
    expect(caixa).toMatchObject({ x: 66, z: 7.2 });
    expect(caixa.y).toBeGreaterThan(5);
    const destinos = destinosDaEntrega(mapa);
    for (const d of destinos.filter(x => x.id.startsWith('sitio'))) {
      expect(d.y).toBeLessThanOrEqual(0.5);
      expect(alturaDoChaoEm(d.x, d.z, mapa, 3)).toBeLessThanOrEqual(0.5);
      expect(aguaEmbaixo(d.x, d.z, mapa)).toBe(null);
    }
    expect(destinos.filter(x => !x.id.startsWith('sitio')).length).toBeGreaterThanOrEqual(8);
    // Sorteios: os dois grupos aparecem.
    const def = tipoDaMissao('entrega');
    const sortear = geradorComSemente(9);
    const ids = Array.from({ length: 12 }, () => def.prepararMissao({ mapa, sortear }).lugar.id);
    expect(ids.some(id => id.startsWith('sitio'))).toBe(true);
    expect(ids.some(id => id.startsWith('predio'))).toBe(true);
  });

  for (const destinoId of ['sitio-celeiro', 'sitio-casa', null]) {
    it(`gancho em 3 toques, leva pendurada e solta com 1 toque (${destinoId || 'telhado'})`, () => {
      const destino = destinoId
        ? destinosDaEntrega(mapa).find(d => d.id === destinoId)
        : destinosDaEntrega(mapa).find(d => d.id.startsWith('predio'));
      let est = plantaoNaMissao('entrega', { lugarForcado: destino.id });
      const def = tipoDaMissao('entrega');
      const caixa = est.missoes[est.indiceMissao].caixa;
      let r = pilotar(est, caixa, { tocar: false, ate: e => Boolean(e.acao) });
      expect(r.estado.acao?.acao).toBe('gancho');
      // Com o gancho descendo, a seta e a câmera continuam na caixa (não no destino).
      const mg = r.estado.missoes[r.estado.indiceMissao];
      expect(def.alvoAtual(mg, r.estado, mapa)).toEqual(caixa);
      expect(def.enquadramentoDaAcao(mg, r.estado, mapa).pontoAlvo).toEqual(caixa);
      expect(def.pontosBaixos(mg, r.estado, mapa)[0]).toMatchObject({ x: caixa.x, z: caixa.z });
      r = pilotar(r.estado, r.estado.carro, { segundos: 10, ate: e => e.missoes[e.indiceMissao].fase === 'levar' });
      expect(tipos(r.eventos)).toContain('caixaNoGancho');
      est = r.estado;
      const m = est.missoes[est.indiceMissao];
      expect(def.alvoAtual(m, est, mapa)).toEqual(destino);
      expect(def.visualDoHelicoptero(m, est, mapa)).toMatchObject({ semCesta: true });
      r = pilotar(est, destino, { tocar: false, ate: e => Boolean(e.acao) });
      expect(r.estado.acao).toMatchObject({ acao: 'soltar', total: 1 });
      const i0 = r.estado.indiceMissao;
      r = pilotar(r.estado, r.estado.carro, { segundos: 5, ate: e => e.indiceMissao > i0 });
      expect(tipos(r.eventos).filter(t => t === 'acaoPasso')).toHaveLength(1);
      expect(tipos(r.eventos)).toContain('missaoCumprida');
      expect(r.estado.feitos.entregasNoAr).toBe(1);
    });
  }
});

describe('P20 E5 — ajudar a polícia com o holofote', () => {
  it('cada área tem três moitas na grama, longe uma da outra, com caminho livre para a polícia', () => {
    for (const area of AREAS_DO_ESCONDE) {
      const moitas = moitasDaArea(area, mapa);
      expect(moitas, area.id).toHaveLength(3);
      for (const m of moitas) {
        expect(alturaDoChaoEm(m.x, m.z, mapa, 1.6), area.id).toBeLessThanOrEqual(0.3);
        expect(superficieNoPonto(m.x, m.z, mapa), area.id).toBe('grama');
        expect(Math.hypot(m.policia.x1 - m.x, m.policia.z1 - m.z)).toBeCloseTo(2.5, 5);
        for (let t = 0; t <= 1; t += 0.05) {
          const x = m.policia.x0 + (m.policia.x1 - m.policia.x0) * t;
          const z = m.policia.z0 + (m.policia.z1 - m.policia.z0) * t;
          expect(alturaDoChaoEm(x, z, mapa, 1.3), area.id).toBeLessThanOrEqual(0.3);
        }
      }
      for (let i = 0; i < 3; i += 1) {
        const a = moitas[i];
        const b = moitas[(i + 1) % 3];
        expect(Math.hypot(a.x - b.x, a.z - b.z), area.id).toBeGreaterThan(2 * RAIO_DA_LUZ + 2);
      }
    }
  });

  it('procura nas moitas: a vazia avisa uma vez; na certa o guaxinim aparece e a polícia chega', () => {
    for (const area of AREAS_DO_ESCONDE) {
      // O guaxinim na moita mais longe do heliporto; primeiro ele vai na mais perto (vazia).
      const inicio = plantaoNaMissao('holofote', { lugarForcado: area.id });
      const dist = m => Math.hypot(m.x - inicio.carro.x, m.z - inicio.carro.z);
      const ordem = [0, 1, 2].sort((a, b) => dist(inicio.missoes[0].moitas[a]) - dist(inicio.missoes[0].moitas[b]));
      const [vazia, , certa] = ordem;
      let est = plantaoNaMissao('holofote', { lugarForcado: area.id, certa });
      const def = tipoDaMissao('holofote');
      const moitas = est.missoes[0].moitas;
      let r = pilotar(est, moitas[vazia], { tocar: false, segundos: 60, ate: e => (e.missoes[0].vistas || []).includes(vazia) });
      expect(tipos(r.eventos), area.id).toContain('moitaVazia');
      r = pilotar(r.estado, moitas[certa], { tocar: false, segundos: 60, ate: e => e.missoes[0].fase === 'segurar' });
      expect(tipos(r.eventos).filter(t => t === 'moitaVazia').length, area.id).toBeLessThanOrEqual(2);
      expect(tipos(r.eventos), area.id).toContain('guaxinimAchado');
      est = r.estado;
      expect(def.alvoAtual(est.missoes[0], est, mapa)).toMatchObject({ x: moitas[certa].x, z: moitas[certa].z });
      // Parado perto dele com a luz: em ~5 s a polícia chega.
      r = pilotar(est, moitas[certa], { tocar: false, segundos: 12, ate: e => e.indiceMissao > 0 });
      expect(tipos(r.eventos), area.id).toContain('policiaVindo');
      expect(tipos(r.eventos), area.id).toContain('missaoCumprida');
      expect(r.segundos, area.id).toBeLessThan(9);
      expect(r.estado.feitos.holofotes).toBe(1);
    }
  });

  it('saindo de perto, a polícia espera e a voz pede para voltar', () => {
    const est = plantaoNaMissao('holofote', { lugarForcado: 'parque', certa: 0 });
    const m0 = est.missoes[0].moitas[0];
    let r = pilotar(est, m0, { tocar: false, segundos: 60, ate: e => e.missoes[0].fase === 'segurar' });
    r = pilotar(r.estado, { x: m0.x + 40, z: m0.z }, { tocar: false, segundos: 8 });
    expect(tipos(r.eventos)).toContain('voltaComALuz');
    expect(r.estado.indiceMissao).toBe(0);
    expect(r.estado.missoes[0].policia).toBeLessThan(1);
  });

  it('achando o guaxinim em velocidade, não pede para voltar enquanto freia por cima da moita', () => {
    const est = plantaoNaMissao('holofote', { lugarForcado: 'parque', certa: 0 });
    const m0 = est.missoes[0].moitas[0];
    // Passa reto por cima da moita (sem frear) e só então volta para ela.
    const longe = { x: m0.x + (m0.x - est.carro.x) * 3, z: m0.z + (m0.z - est.carro.z) * 3 };
    let r = pilotar(est, longe, { tocar: false, segundos: 60, ate: e => e.missoes[0].fase === 'segurar' });
    expect(Math.abs(r.estado.carro.velocidade)).toBeGreaterThan(2.5);
    r = pilotar(r.estado, m0, { tocar: false, segundos: 12, ate: e => e.indiceMissao > 0 });
    expect(tipos(r.eventos)).not.toContain('voltaComALuz');
    expect(tipos(r.eventos)).toContain('missaoCumprida');

    // Já segurando, se afasta: aí sim a voz pede para voltar, na hora.
    let s = pilotar(est, m0, { tocar: false, segundos: 60, ate: e => e.missoes[0].fase === 'segurar' });
    s = pilotar(s.estado, m0, { tocar: false, segundos: 6, ate: e => e.missoes[0].policia > 0.3 });
    s = pilotar(s.estado, { x: m0.x + 40, z: m0.z }, { tocar: false, segundos: 3, ate: (_e, evs) => evs.some(ev => ev.tipo === 'voltaComALuz') });
    expect(tipos(s.eventos)).toContain('voltaComALuz');
    expect(s.segundos).toBeLessThan(2.5);
  });
});

describe('P20 E5 — argolas no céu', () => {
  it('5, 6 e 8 argolas (curto, médio, longo); circuitos sobre lugares abertos', () => {
    expect([ARGOLAS_POR_NIVEL.curto, ARGOLAS_POR_NIVEL.medio, ARGOLAS_POR_NIVEL.longo]).toEqual([5, 6, 8]);
    for (const nivel of ['curto', 'medio', 'longo']) {
      const est = plantaoNaMissao('argolas', { nivel, lugarForcado: 'praia' });
      expect(est.missoes[0].argolas).toHaveLength(ARGOLAS_POR_NIVEL[nivel]);
    }
    for (const c of CIRCUITOS) {
      for (const a of argolasDoCircuito(c, 8, mapa)) {
        // Na altura de voo dali e com o aro acima do que houver embaixo.
        expect(a.y - 3.6, c.id).toBeGreaterThan(alturaDoChaoEm(a.x, a.z, mapa, 3.6));
      }
    }
  });

  for (const circuito of CIRCUITOS) {
    it(`passa pelas argolas em ordem, contando (${circuito.id})`, () => {
      let est = plantaoNaMissao('argolas', { nivel: 'longo', lugarForcado: circuito.id });
      const def = tipoDaMissao('argolas');
      const eventos = [];
      for (let k = 0; k < 8; k += 1) {
        const alvo = def.alvoAtual(est.missoes[0], est, mapa);
        const r = pilotar(est, alvo, { tocar: false, segundos: 60, ate: (e, ev) => ev.some(x => x.tipo === 'argolaPassou') });
        eventos.push(...r.eventos);
        est = r.estado;
      }
      const passou = eventos.filter(e => e.tipo === 'argolaPassou').map(e => e.numero);
      expect(passou).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(tipos(eventos)).toContain('missaoCumprida');
      expect(est.feitos.argolas).toBe(1);
    });
  }
});

describe('P20 E5 — foto da cidade', () => {
  it('os 7 marcos; perto, parado e olhando para ele, a foto é pedida e vai para as marcas', () => {
    const marcos = marcosDaCidade(mapa);
    expect(marcos).toHaveLength(7);
    for (const marco of marcos) {
      let est = plantaoNaMissao('foto', { lugarForcado: marco.id });
      expect(est.missoes[0].lugar.id).toBe(marco.id);
      // Para a 25 m do marco, vindo de onde estiver (o piloto chega de frente para ele).
      const d = Math.hypot(marco.x - est.carro.x, marco.z - est.carro.z);
      const ponto = { x: marco.x - ((marco.x - est.carro.x) / d) * 25, z: marco.z - ((marco.z - est.carro.z) / d) * 25 };
      let r = pilotar(est, ponto, { tocar: false, segundos: 90, ate: e => Boolean(e.acao) });
      expect(r.estado.acao, marco.id).toMatchObject({ acao: 'foto', total: 1 });
      expect(posicaoParaAFoto(r.estado.carro, marco).olhando, marco.id).toBe(true);
      r = pilotar(r.estado, r.estado.carro, { segundos: 4, ate: e => e.indiceMissao > 0 });
      expect(tipos(r.eventos), marco.id).toContain('missaoCumprida');
      expect(r.estado.feitos.fotos, marco.id).toEqual([marco.tipo]);
    }
  });

  it('o marco sorteado fica longe do helicóptero (a torre de controle não sai saindo do heliporto)', () => {
    const def = tipoDaMissao('foto');
    const h = obterHeliponto('heliporto', mapa);
    const inicio = plantaoNaMissao('foto');
    const est = { ...inicio, carro: { ...inicio.carro, x: h.x, z: h.z } };
    const vistos = new Set();
    for (let k = 0; k < 60; k += 1) {
      const m = def.prepararMissao({ estado: est, mapa, sortear: geradorComSemente(k + 1) });
      vistos.add(m.lugar.tipo);
      expect(Math.hypot(m.lugar.x - est.carro.x, m.lugar.z - est.carro.z)).toBeGreaterThan(45);
    }
    expect(vistos.has('torreDeControle')).toBe(false);
    expect(vistos.size).toBe(6);
  });

  it('perto mas de costas: a voz pede para virar (uma vez) e a foto espera', () => {
    const marco = marcosDaCidade(mapa).find(m => m.tipo === 'farol');
    let est = plantaoNaMissao('foto', { lugarForcado: marco.id });
    // Coloca o helicóptero parado a 20 m, de costas para o farol.
    const rumoDeCostas = Math.atan2(-(est.carro.x - marco.x), -(est.carro.z - marco.z));
    est = { ...est, carro: { ...est.carro, fase: 'voando', heliponto: null, helice: 1, x: marco.x - 20, z: marco.z, y: 20, velocidade: 0, rumo: Math.atan2(1, 0) } };
    void rumoDeCostas;
    let eventos = [];
    for (let i = 0; i < 30; i += 1) {
      const r = avancarPasseio(est, DT, {}, mapa);
      est = r.estado;
      eventos.push(...r.eventos);
    }
    expect(tipos(eventos).filter(t => t === 'viraParaOMarco')).toHaveLength(1);
    expect(est.acao).toBe(null);
  });
});

describe('P20 E6 — plantão do helicóptero inteiro', () => {
  /**
   * Piloto que joga o plantão como sai do convite (sem pular missão nem teleporte): segue o
   * alvo da missão atual; no holofote olha as moitas em ordem; na foto para a 25 m do marco,
   * de frente; pousa quando a missão pede um H.
   */
  function jogarPlantao(nivel, semente) {
    let est = criarPasseio({ nivel, veiculo: 'helicoptero', direcao: 'livre', mapa, sortear: geradorComSemente(semente) });
    const pedidos = est.missoes.map(m => tipoDaMissao(m.tipo).falaPedido(m));
    const paradasDaFoto = new Map();
    const alvo = e => {
      const m = e.missoes[e.indiceMissao];
      if (m?.tipo === 'holofote') {
        if (m.fase === 'segurar') return m.moitas[m.certa];
        return m.moitas[m.moitas.findIndex((_, i) => !(m.vistas || []).includes(i))] || m.moitas[m.certa];
      }
      if (m?.tipo === 'foto') {
        if (!paradasDaFoto.has(e.indiceMissao)) {
          const d = Math.hypot(m.lugar.x - e.carro.x, m.lugar.z - e.carro.z);
          const k = Math.min(25, d - 1) / d;
          paradasDaFoto.set(e.indiceMissao, { x: m.lugar.x - (m.lugar.x - e.carro.x) * k, z: m.lugar.z - (m.lugar.z - e.carro.z) * k });
        }
        return paradasDaFoto.get(e.indiceMissao);
      }
      return alvoAtualDe(e, mapa) || e.carro;
    };
    const pousar = e => {
      const m = e.missoes[e.indiceMissao];
      return Boolean(m && tipoDaMissao(m.tipo).helipontoAlvo?.(m, e));
    };
    const r = pilotar(est, alvo, { segundos: 1200, pousar, ate: e => e.concluido });
    return { ...r, pedidos, tiposDoPlantao: est.missoes.map(m => m.tipo) };
  }

  const NIVEIS = { curto: 2, medio: 3, longo: 4 };
  const tempos = [];
  afterAll(() => { if (process.env.TEMPOS_DO_PLANTAO) console.log(tempos.join('\n')); });
  for (const [nivel, n] of Object.entries(NIVEIS)) {
    it(`${nivel}: ${n} chamados e o heliporto, jogados do começo ao fim em várias sementes`, () => {
      for (const semente of [1, 2, 3, 4, 5, 6]) {
        const r = jogarPlantao(nivel, semente);
        const quem = `${nivel}/${semente}: ${r.tiposDoPlantao.join(',')}`;
        expect(r.tiposDoPlantao, quem).toHaveLength(n + 1);
        expect(r.tiposDoPlantao.at(-1), quem).toBe('heliporto');
        expect(new Set(r.tiposDoPlantao.slice(0, -1)).size, quem).toBe(n);
        for (const t of r.tiposDoPlantao.slice(0, -1)) expect(CHAMADOS_DO_HELICOPTERO, quem).toContain(t);
        for (const fala of r.pedidos) expect(typeof fala === 'string' && fala.length > 10, quem).toBe(true);
        expect(r.estado.concluido, quem).toBe(true);
        expect(tipos(r.eventos).filter(t => t === 'missaoCumprida'), quem).toHaveLength(n + 1);
        expect(tipos(r.eventos), quem).toContain('passeioConcluido');
        // As marcas do helicóptero batem com os chamados do plantão.
        const f = r.estado.feitos;
        const conta = t => r.tiposDoPlantao.filter(x => x === t).length;
        expect(f.resgates || 0, quem).toBe(conta('resgate'));
        expect(f.incendiosDoAlto || 0, quem).toBe(conta('balde'));
        expect(f.entregasNoAr || 0, quem).toBe(conta('entrega'));
        expect(f.holofotes || 0, quem).toBe(conta('holofote'));
        expect(f.argolas || 0, quem).toBe(conta('argolas'));
        expect((f.fotos || []).length, quem).toBe(conta('foto'));
        expect(r.segundos, quem).toBeLessThan(60 * (n + 2));
        tempos.push(`${quem} → ${Math.round(r.segundos)} s`);
      }
    });
  }
});

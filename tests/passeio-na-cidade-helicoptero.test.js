import { describe, expect, it } from 'vitest';
import { obterMapaGrande } from '../rael/passeio-na-cidade/bairros.js';
import {
  ALTURAS_DO_VOO,
  FOLGA_DO_VOO,
  RAIO_POUSO_DISPONIVEL,
  aguaEmbaixo,
  alturaDoChaoEm,
  criarEstadoHelicoptero,
  helipontosDoMapa,
  obterHeliponto,
  pairandoSobre,
  passoDoHelicoptero,
  pousadoEm,
} from '../rael/passeio-na-cidade/helicoptero.js';
import { geradorComSemente } from '../rael/passeio-na-cidade/sorteio.js';

const mapa = obterMapaGrande();
const DT = 1 / 60;

function voar(estado, entrada, segundos, contexto = {}, aoPasso = null) {
  let s = estado;
  const eventos = [];
  const n = Math.round(segundos / DT);
  for (let i = 0; i < n; i += 1) {
    const ent = typeof entrada === 'function' ? entrada(s, i) : entrada;
    const r = passoDoHelicoptero(s, ent, DT, { mapa, nivel: 'curto', ...contexto });
    s = r.estado;
    eventos.push(...r.eventos);
    aoPasso?.(s, r.eventos);
  }
  return { estado: s, eventos };
}

/** Piloto de teste: vira para o ponto e segue com ↑ (como o Rael faria com a seta). */
function pilotoAte(ponto, { raio = 2 } = {}) {
  return s => {
    const dx = ponto.x - s.x;
    const dz = ponto.z - s.z;
    const d = Math.hypot(dx, dz);
    if (s.fase === 'pousado') return { frente: true };
    const rumoDesejado = Math.atan2(-dx, -dz);
    let diff = rumoDesejado - s.rumo;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff <= -Math.PI) diff += 2 * Math.PI;
    if (d <= raio) return {};
    return {
      esquerda: diff > 0.08,
      direita: diff < -0.08,
      frente: Math.abs(diff) < 0.6 && d > raio,
    };
  };
}

/** Nunca dentro de uma construção: a altura dele é sempre maior que a do que está embaixo. */
function conferirNuncaDentro(s) {
  if (s.fase === 'pousado' || s.fase === 'pousando') return;
  // Em cima de um H de telhado (decolando dele), o H fica abaixo da caixa do prédio inteiro.
  if (helipontosDoMapa(mapa).some(p => Math.hypot(s.x - p.x, s.z - p.z) < 0.5 && s.y >= p.y - 1e-6)) return;
  expect(s.y).toBeGreaterThanOrEqual(alturaDoChaoEm(s.x, s.z, mapa, 1.0) - 1e-6);
}

describe('P20 E1 — helicóptero: decolar, voar e parar', () => {
  it('começa pousado no heliporto, com a hélice parada', () => {
    const s = criarEstadoHelicoptero(mapa);
    const h = obterHeliponto('heliporto', mapa);
    expect(s).toMatchObject({ fase: 'pousado', heliponto: 'heliporto', x: h.x, z: h.z, y: h.y, helice: 0 });
  });

  it('um toque em ↑ decola: sobe reto até 3 m antes de andar e chega aos 16 m da banda do meio', () => {
    let s = criarEstadoHelicoptero(mapa);
    const x0 = s.x;
    const z0 = s.z;
    let r = passoDoHelicoptero(s, { toqueFrente: true, frente: true }, DT, { mapa });
    expect(r.eventos.map(e => e.tipo)).toContain('decolou');
    s = r.estado;
    let andouAntesDe3m = false;
    ({ estado: s } = voar(s, { frente: true }, 6, {}, e => {
      if (e.y < 0.32 + 2.9 && Math.hypot(e.x - x0, e.z - z0) > 0.01) andouAntesDe3m = true;
    }));
    expect(andouAntesDe3m).toBe(false);
    expect(s.fase).toBe('voando');
    expect(s.helice).toBeCloseTo(1, 5);
    // Pode estar mais alto por causa do que houver à frente, nunca mais baixo.
    expect(s.y).toBeGreaterThanOrEqual(ALTURAS_DO_VOO.medio - 1e-6);
  });

  it('soltando ↑ ele para no ar em menos de 1,6 s, sem perder altura', () => {
    let { estado: s } = voar(criarEstadoHelicoptero(mapa), { frente: true }, 8);
    expect(s.velocidade).toBeGreaterThan(8);
    const y = s.y;
    let t = 0;
    while (Math.abs(s.velocidade) > 0.05 && t < 5) {
      s = passoDoHelicoptero(s, {}, DT, { mapa }).estado;
      t += DT;
    }
    expect(t).toBeLessThan(1.6);
    expect(s.y).toBeGreaterThan(y - 4.6); // só desce se a altura segura embaixo for menor
    expect(s.fase).toBe('voando');
  });

  it('← e → giram parado no ar; ↓ freia e anda de ré devagar', () => {
    let { estado: s } = voar(criarEstadoHelicoptero(mapa), { frente: true }, 3);
    ({ estado: s } = voar(s, {}, 2));
    const rumo = s.rumo;
    ({ estado: s } = voar(s, { esquerda: true }, 1));
    expect(s.rumo - rumo).toBeGreaterThan(0.9);
    ({ estado: s } = voar(s, { tras: true }, 3));
    expect(s.velocidade).toBeCloseTo(-3, 5);
  });

  it('Q e E mudam a altura só no nível longo', () => {
    let { estado: s } = voar(criarEstadoHelicoptero(mapa), { frente: true }, 4, { nivel: 'longo' });
    let r = passoDoHelicoptero(s, { subir: true }, DT, { mapa, nivel: 'longo' });
    expect(r.estado.banda).toBe('alto');
    expect(r.eventos).toContainEqual({ tipo: 'alturaDoVoo', banda: 'alto' });
    r = passoDoHelicoptero(s, { subir: true }, DT, { mapa, nivel: 'curto' });
    expect(r.estado.banda).toBe('medio');
    ({ estado: s } = voar(r.estado, { descer: true }, DT, { nivel: 'longo' }));
    expect(s.banda).toBe('baixo');
  });
});

describe('P20 E1 — altura automática: passa por cima de tudo sem bater', () => {
  it('voando baixo na direção do prédio mais alto, sobe antes e passa por cima', () => {
    const alto = obterHeliponto('predioAlto', mapa);
    let s = { ...criarEstadoHelicoptero(mapa), x: alto.x, z: alto.z + 54, y: 10.5, fase: 'voando', banda: 'baixo', helice: 1, heliponto: null, rumo: 0 };
    let maiorY = 0;
    ({ estado: s } = voar(s, { frente: true }, 14, { nivel: 'longo' }, e => {
      conferirNuncaDentro(e);
      maiorY = Math.max(maiorY, e.y);
    }));
    expect(s.z).toBeLessThan(alto.z - 20); // passou do outro lado
    expect(maiorY).toBeGreaterThanOrEqual(27.8 + FOLGA_DO_VOO - 0.5);
  });

  it('estresse: 40 voos com teclas a esmo nunca entram numa construção nem saem da cidade', () => {
    const lim = mapa.limites;
    for (let semente = 1; semente <= 40; semente += 1) {
      const sortear = geradorComSemente(semente * 7919);
      const pads = helipontosDoMapa(mapa);
      let s = criarEstadoHelicoptero(mapa, { heliponto: pads[semente % pads.length].id });
      let ent = { frente: true };
      ({ estado: s } = voar(s, (_e, i) => {
        if (i % 30 === 0) {
          ent = {
            frente: sortear() < 0.7,
            tras: sortear() < 0.1,
            esquerda: sortear() < 0.3,
            direita: sortear() < 0.3,
            subir: sortear() < 0.05,
            descer: sortear() < 0.08,
            pousar: sortear() < 0.05,
          };
        }
        return ent;
      }, 40, { nivel: semente % 2 ? 'longo' : 'curto' }, e => {
        conferirNuncaDentro(e);
        expect(Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.z)).toBe(true);
        expect(e.x).toBeGreaterThanOrEqual(lim.xMin);
        expect(e.x).toBeLessThanOrEqual(lim.xMax);
        expect(e.z).toBeGreaterThanOrEqual(lim.zMin);
        expect(e.z).toBeLessThanOrEqual(lim.zMax);
      }));
    }
  });

  it('na borda da cidade ele para e avisa uma vez', () => {
    let s = { ...criarEstadoHelicoptero(mapa), x: 0, z: -110, y: 16, fase: 'voando', helice: 1, heliponto: null, rumo: 0 };
    const { estado, eventos } = voar(s, { frente: true }, 6);
    expect(estado.z).toBeGreaterThanOrEqual(mapa.limites.zMin + 5.9);
    expect(eventos.filter(e => e.tipo === 'bordaDaCidade')).toHaveLength(1);
  });

  it('num ponto baixo da missão ele desce sozinho; sobre a água, até 3 m', () => {
    const agua = aguaEmbaixo(0, 14.5, mapa);
    expect(agua?.id).toBe('rio');
    let s = { ...criarEstadoHelicoptero(mapa), x: 0, z: 14.5, y: 16, fase: 'voando', helice: 1, heliponto: null };
    ({ estado: s } = voar(s, {}, 4, { pontosBaixos: [{ x: 0, z: 14.5, raio: 6, altura: 3 }] }));
    expect(s.y).toBeCloseTo(3, 3);
    expect(pairandoSobre(s, { x: 0, z: 14.5 }, 1)).toBe(true);
    // Saiu do ponto baixo: volta para a altura de cruzeiro.
    ({ estado: s } = voar(s, { frente: true }, 4));
    expect(s.y).toBeGreaterThan(10);
  });

  it('missão segurando (parado): paira no lugar e não obedece às setas', () => {
    let { estado: s } = voar(criarEstadoHelicoptero(mapa), { frente: true }, 6);
    ({ estado: s } = voar(s, {}, 2));
    const antes = { x: s.x, z: s.z, rumo: s.rumo };
    ({ estado: s } = voar(s, { frente: true, esquerda: true }, 2, { parado: true }));
    expect(s.x).toBeCloseTo(antes.x, 3);
    expect(s.z).toBeCloseTo(antes.z, 3);
    expect(s.rumo).toBeCloseTo(antes.rumo, 3);
  });
});

describe('P20 E1 — helipontos e pouso no H com Espaço', () => {
  it('são 5 helipontos (D8): heliporto, hospital, prédio alto, quartel e Parque do Dino', () => {
    const ids = helipontosDoMapa(mapa).map(p => p.id).sort();
    expect(ids).toEqual(['heliporto', 'hospital', 'parque', 'predioAlto', 'quartel']);
  });

  it('o pouso só fica disponível perto de um H; longe, Espaço não faz nada', () => {
    let { estado: s } = voar(criarEstadoHelicoptero(mapa), { frente: true }, 10);
    expect(s.pousoPossivel).toBe(null);
    const r = passoDoHelicoptero(s, { pousar: true }, DT, { mapa });
    expect(r.estado.fase).toBe('voando');
    expect(r.eventos).toContainEqual({ tipo: 'semHelipontoPerto' });
  });

  for (const destino of ['hospital', 'quartel', 'predioAlto', 'parque', 'heliporto']) {
    it(`voa até o H do ${destino}, a voz pode pedir “Espaço” e ele pousa sozinho em cima do H`, () => {
      const h = obterHeliponto(destino, mapa);
      const origem = destino === 'heliporto' ? 'hospital' : 'heliporto';
      let s = criarEstadoHelicoptero(mapa, { heliponto: origem });
      const eventos = [];
      ({ estado: s } = voar(s, pilotoAte(h, { raio: 3 }), 60, {}, (e, ev) => {
        conferirNuncaDentro(e);
        eventos.push(...ev);
      }));
      expect(Math.hypot(s.x - h.x, s.z - h.z)).toBeLessThanOrEqual(RAIO_POUSO_DISPONIVEL);
      expect(s.pousoPossivel).toBe(destino);
      expect(eventos).toContainEqual({ tipo: 'pousoDisponivel', heliponto: destino });
      const fim = voar(s, (_e, i) => (i === 0 ? { pousar: true } : { frente: i < 30 }), 12);
      expect(fim.eventos).toContainEqual({ tipo: 'pousando', heliponto: destino });
      expect(fim.eventos).toContainEqual({ tipo: 'pousou', heliponto: destino });
      expect(pousadoEm(fim.estado, destino)).toBe(true);
      expect(fim.estado.x).toBeCloseTo(h.x, 5);
      expect(fim.estado.z).toBeCloseTo(h.z, 5);
      expect(fim.estado.y).toBeCloseTo(h.y, 5);
    });
  }

  it('logo depois de decolar, o H de onde saiu não se anuncia (só depois de sair e voltar)', () => {
    const h = obterHeliponto('heliporto', mapa);
    let s = criarEstadoHelicoptero(mapa);
    // Decola e para no ar em cima do próprio H.
    const subida = voar(s, (_e, i) => (i === 0 ? { frente: true } : {}), 6);
    s = subida.estado;
    expect(s.fase).toBe('voando');
    expect(s.pousoPossivel).toBe('heliporto');
    expect(subida.eventos.filter(e => e.tipo === 'pousoDisponivel')).toEqual([]);
    // Sai do raio e volta: agora anuncia.
    const ida = voar(s, { frente: true }, 3);
    expect(Math.hypot(ida.estado.x - h.x, ida.estado.z - h.z)).toBeGreaterThan(RAIO_POUSO_DISPONIVEL);
    const volta = voar(ida.estado, pilotoAte(h, { raio: 2 }), 30);
    expect(volta.eventos).toContainEqual({ tipo: 'pousoDisponivel', heliponto: 'heliporto' });
  });

  it('pousado num telhado, ↑ decola de novo sem atravessar o prédio', () => {
    const h = obterHeliponto('quartel', mapa);
    let s = criarEstadoHelicoptero(mapa, { heliponto: 'quartel' });
    expect(s.y).toBeCloseTo(h.y, 5);
    ({ estado: s } = voar(s, { frente: true }, 8, {}, conferirNuncaDentro));
    expect(s.fase).toBe('voando');
    expect(Math.hypot(s.x - h.x, s.z - h.z)).toBeGreaterThan(10);
  });
});

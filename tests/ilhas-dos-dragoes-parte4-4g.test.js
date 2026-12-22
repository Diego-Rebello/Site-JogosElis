// Parte 4, Etapa 4G: a casa da nuvem — “Carona no vento”.
import { afterEach, describe, expect, it } from 'vitest';
import {
  ALTURA_MAX_NUVEM, ALTURA_MIN_NUVEM, FAIXAS_DE_VENTO, FALAS_NUVEM, ILHAS_ALVO, LIMITES_CEU, criarCaronaNuvem,
  faixaDoVento, ilhaDoCeuMaisPerto, ilhaSobANuvem, lerBrinquedoNuvem, passoDaCarona, podePousarNaNuvem,
  quantasRegadas, regarIlha, todasRegadas,
} from '../Games/ilhas-dos-dragoes/casa-nuvem.js';
import { CASAS, CASAS_PRONTAS } from '../Games/ilhas-dos-dragoes/casas-lugares.js';
import {
  choverDaNuvem, passoDaNuvem, soltarPenaDaNuvem, subirNaNuvem,
} from '../Games/ilhas-dos-dragoes/casas-passos.js';
import { ILHAS_DO_CEU, definirIlhasExtras, topoDaIlhaDoCeu } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureCasa } from './apoio/ilhas-parte4.js';

afterEach(() => definirIlhasExtras([]));

/** Guia a nuvem só com W/S (mudando de altura) até ficar sobre a ilha alvo. */
function guiarSoComAltura(nuvemInicial, ilhaId, maxSegundos = 240) {
  const alvo = ILHAS_DO_CEU.find(ic => ic.id === ilhaId);
  let n = nuvemInicial;
  const alturaDaFaixa = { norte: 227, leste: 212, sul: 197, oeste: 182 };
  let eixo = 'x';
  for (let t = 0; t < maxSegundos; t += 0.1) {
    if (ilhaSobANuvem(n.x, n.z, 6)?.id === ilhaId) return { ok: true, nuvem: n, t };
    const dx = alvo.x - n.x;
    const dz = alvo.z - n.z;
    if (eixo === 'x' && Math.abs(dx) <= 4) eixo = 'z';
    else if (eixo === 'z' && Math.abs(dx) > 22) eixo = 'x';
    const faixaAlvo = eixo === 'x'
      ? (dx > 0 ? 'leste' : 'oeste')
      : (dz > 0 ? 'sul' : 'norte');
    const yAlvo = alturaDaFaixa[faixaAlvo];
    const entrada = n.y < yAlvo - 1 ? { frente: true } : (n.y > yAlvo + 1 ? { freio: true } : {});
    n = passoDaCarona(n, entrada, 0.1).nuvem;
  }
  return { ok: false, nuvem: n, t: maxSegundos };
}

describe('4G — carona no vento', () => {
  it('cada faixa de altura sopra para o rumo certo e nunca encosta nas ilhas', () => {
    expect(CASAS_PRONTAS).toContain('nuvem');
    expect(FAIXAS_DE_VENTO.map(f => f.id)).toEqual(['norte', 'leste', 'sul', 'oeste']);
    expect(faixaDoVento(225).id).toBe('norte');
    expect(faixaDoVento(210).id).toBe('leste');
    expect(faixaDoVento(195).id).toBe('sul');
    expect(faixaDoVento(180).id).toBe('oeste');
    const maiorTopo = Math.max(...ILHAS_DO_CEU.map(ic => topoDaIlhaDoCeu(ic, ic.x, ic.z)));
    expect(ALTURA_MIN_NUVEM).toBeGreaterThan(maiorTopo + 10);
    expect(ALTURA_MAX_NUVEM).toBeLessThan(260);
  });

  it('robô rega 2 (Passeio), 3 (Aventura) e 5 ilhas (Desafio) só mudando de altura, em qualquer ordem', () => {
    const ordens = [
      ILHAS_ALVO.passeio,
      ILHAS_ALVO.aventura,
      ILHAS_ALVO.desafio,
      ['ceu-5', 'ceu-3', 'ceu-1', 'ceu-4', 'ceu-2'],
    ];
    for (const ordem of ordens) {
      let n = criarCaronaNuvem({ x: CASAS.nuvem.x, y: 197, z: CASAS.nuvem.z });
      let b = lerBrinquedoNuvem({});
      for (const id of ordem) {
        const res = guiarSoComAltura(n, id);
        expect(res.ok, `não alcançou ${id}`).toBe(true);
        n = res.nuvem;
        b = regarIlha(b, id);
      }
      expect(ordem.length === 5 ? todasRegadas(b, 'desafio') : quantasRegadas(b, 'desafio') === ordem.length).toBe(true);
    }
  });

  it('2.000 passos com teclas sorteadas: nunca entra em ilha, passa do teto nem se perde', () => {
    let semente = 42;
    const rand = () => { semente = (semente * 1664525 + 1013904223) % 4294967296; return semente / 4294967296; };
    let n = criarCaronaNuvem({ x: CASAS.nuvem.x, y: 197, z: CASAS.nuvem.z });
    for (let i = 0; i < 2000; i += 1) {
      const r = rand();
      const entrada = r < 0.35 ? { frente: true } : (r < 0.7 ? { freio: true } : {});
      n = passoDaCarona(n, entrada, 0.05).nuvem;
      expect(n.y).toBeGreaterThanOrEqual(ALTURA_MIN_NUVEM);
      expect(n.y).toBeLessThanOrEqual(ALTURA_MAX_NUVEM);
      expect(n.x).toBeGreaterThanOrEqual(LIMITES_CEU.minX);
      expect(n.x).toBeLessThanOrEqual(LIMITES_CEU.maxX);
      expect(n.z).toBeGreaterThanOrEqual(LIMITES_CEU.minZ);
      expect(n.z).toBeLessThanOrEqual(LIMITES_CEU.maxZ);
    }
  });

  it('decolar e pousar de volta na nuvem 20 vezes seguidas', () => {
    let s = subirNaNuvem(criarFixtureCasa('nuvem', 'problema', { nivel: 'desafio' })).estado;
    for (let i = 0; i < 20; i += 1) {
      expect(s.casaNuvem.emCima).toBe(true);
      s = passoDaNuvem(s, { subir: true }, 0.05).estado;
      expect(s.casaNuvem.emCima).toBe(false);
      expect(s.posicao.modo).toBe('voo');
      // Passa 0.7 s no ar (7 passos de 0.1 s)
      let nEspera = s.casaNuvem;
      for (let k = 0; k < 7; k += 1) nEspera = passoDaCarona(nEspera, {}, 0.1).nuvem;
      const posVolta = { ...s.posicao, x: nEspera.x, y: nEspera.y + 1.5, z: nEspera.z, vy: -1, modo: 'voo' };
      expect(podePousarNaNuvem(nEspera, posVolta, { descer: true })).toBe(true);
      s = {
        ...s,
        casaNuvem: { ...nEspera, emCima: true, saiuHa: 0 },
        posicao: { ...posVolta, y: nEspera.y + 0.55, modo: 'chao', vy: 0 },
      };
    }
  });

  it('recarregar em cima da nuvem acorda na ilha do céu mais perto, mantendo o progresso', () => {
    let s = subirNaNuvem(criarFixtureCasa('nuvem', 'problema', { nivel: 'desafio' })).estado;
    s = soltarPenaDaNuvem(s).estado;
    s = {
      ...s,
      casaNuvem: { ...s.casaNuvem, x: -95, z: -95, y: 212 },
      posicao: { ...s.posicao, x: -95, z: -95, y: 212.55 },
    };
    s = choverDaNuvem(s).estado; // rega ceu-1
    const volta = carregar(serializar(s)).estado;
    const perto = ilhaDoCeuMaisPerto(-95, -95);
    expect(volta.posicao.modo).toBe('chao');
    expect(volta.posicao.x).toBeCloseTo(perto.x, 1);
    expect(volta.posicao.z).toBeCloseTo(perto.z, 1);
    expect(volta.posicao.y).toBeCloseTo(perto.y, 1);
    expect(volta.casas.casa.nuvem.dados.r).toBe(1);
    expect(volta.casas.casa.nuvem.dados.p).toBeGreaterThan(0);
  });

  it('textos do 4.º ano sem palavras proibidas', () => {
    for (const t of Object.values(FALAS_NUVEM)) {
      expect(t).not.toMatch(/%|por cento|volume|45\s*°|\berrad|\berrou|não é/i);
    }
  });
});

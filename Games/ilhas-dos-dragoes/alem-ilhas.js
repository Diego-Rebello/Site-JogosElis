// alem-ilhas.js — o que as 3 ilhas da folha 2 têm em comum (PURO).
//
// Centraliza:
// - `ILHAS_PRONTAS` (decisão W18): quais ilhas já estão prontas para montar e aparecer na Mesa;
// - `FAROIS_ALEM` e `rumoDoFarol(id)`: rumos sempre calculados até a ilha do Dragão-Névoa (2110, 20);
// - helpers de etapa e `feitos` em `alem.ilhas[id]`;
// - corte da névoa (3.4, W16) e alcance alvo da névoa da folha 2.

import { ILHAS_DO_ALEM, ilhaDasPegadas } from './ilha-das-pegadas.js';
import { jardimGigante } from './jardim-gigante.js';
import { buracoAzul } from './buraco-azul.js';
import { ilhaDaNevoa } from './ilha-da-nevoa.js';

/** W18: ilhas prontas nesta versão. Cada fase acrescenta a sua. */
export const ILHAS_PRONTAS = Object.freeze(['pegadas', 'jardim', 'azul', 'nevoa']);

export function ilhaPronta(id) {
  return ILHAS_PRONTAS.includes(id);
}

/** Devolve as definições de relevo/cor das ilhas prontas da folha 2. */
export function ilhasDoAlemProntas() {
  const mapa = {
    pegadas: ilhaDasPegadas,
    jardim: jardimGigante,
    azul: buracoAzul,
    nevoa: ilhaDaNevoa,
  };
  return ILHAS_PRONTAS.map(id => mapa[id]?.()).filter(Boolean);
}

/** Posição de cada farol da folha 2. O Buraco Azul fica no centro (1700, 430); o buraco é que sai do centro. */
export const FAROIS_ALEM = Object.freeze({
  pegadas: Object.freeze({ id: 'pegadas', nome: 'Ilha das Pegadas', x: ILHAS_DO_ALEM.pegadas.x, z: ILHAS_DO_ALEM.pegadas.z }),
  jardim: Object.freeze({ id: 'jardim', nome: 'Jardim Gigante', x: ILHAS_DO_ALEM.jardim.x, z: ILHAS_DO_ALEM.jardim.z }),
  azul: Object.freeze({ id: 'azul', nome: 'Buraco Azul', x: ILHAS_DO_ALEM.buracoAzul.x, z: ILHAS_DO_ALEM.buracoAzul.z }),
});

/**
 * O E vale do pé do farol (`chao`) até um pouco acima da lanterna, que fica a 19 m: o natural é voar até a luz e
 * soprar nela, e lá em cima o E só soltava fogo no ar.
 */
export const noAlcanceDoFarol = (y, chao) => y >= chao - 14 && y <= chao + 30;

/** Rumo de bússola (0 = N, 90 = L, 180 = S, 270 = O) de um farol até a Ilha do Dragão-Névoa. */
export function rumoDoFarol(id) {
  const f = FAROIS_ALEM[id];
  if (!f) return null;
  const alvo = ILHAS_DO_ALEM.nevoa;
  return ((Math.atan2(alvo.x - f.x, -(alvo.z - f.z)) * 180) / Math.PI + 360) % 360;
}

/** Estado padrão de uma ilha em `alem.ilhas[id]`. Etapa desconhecida é tratada como a inicial sem salvar por cima. */
export function estadoDaIlha(estado, id, etapaInicial = 'amigo') {
  const bruto = estado?.alem?.ilhas?.[id];
  if (!bruto || typeof bruto !== 'object') {
    return { etapa: etapaInicial, feitos: [], dados: {} };
  }
  return {
    etapa: typeof bruto.etapa === 'string' && bruto.etapa.length > 0 ? bruto.etapa : etapaInicial,
    feitos: Array.isArray(bruto.feitos) ? [...bruto.feitos] : [],
    dados: bruto.dados && typeof bruto.dados === 'object' ? { ...bruto.dados } : {},
  };
}

/** Atualiza os campos de `alem.ilhas[id]` e opcionalmente `daVez`. */
export function atualizarEstadoIlha(estado, id, patch = {}, { etapaInicial = 'amigo', daVez = undefined } = {}) {
  const atual = estadoDaIlha(estado, id, etapaInicial);
  const proxIlha = {
    ...atual,
    ...patch,
    feitos: patch.feitos ? [...new Set(patch.feitos)] : atual.feitos,
    dados: patch.dados ? { ...patch.dados } : atual.dados,
  };
  return {
    ...estado,
    alem: {
      ...estado.alem,
      ilhas: {
        ...(estado.alem?.ilhas ?? {}),
        [id]: proxIlha,
      },
      ...(daVez === undefined ? {} : { daVez }),
    },
  };
}

/** Marca um item como concluído em `alem.ilhas[id].feitos`. */
export function marcarFeitoIlha(estado, id, feito, etapaInicial = 'amigo') {
  const atual = estadoDaIlha(estado, id, etapaInicial);
  if (atual.feitos.includes(feito)) return estado;
  return atualizarEstadoIlha(estado, id, { feitos: [...atual.feitos, feito] }, { etapaInicial });
}

/**
 * Corte da névoa (3.4, W16): some de vista apenas se a borda mais próxima da ilha estiver além de
 * `fimNevoa + folga` (padrão: 60 m de folga).
 */
export function ilhaVisivelNaNevoa(ilha, posCam, fimNevoa, folga = 60) {
  if (!ilha || !posCam) return true;
  const distBorda = Math.hypot(ilha.x - posCam.x, ilha.z - posCam.z) - (ilha.raio ?? 0);
  return distBorda <= fimNevoa + folga;
}

/**
 * Fim alvo da névoa da folha 2 conforme onde ela está e quais faróis já acenderam (3.4):
 * - 430 m (dia) / 380 m (noite) no mar e perto de ilha apagada;
 * - 650 m (dia) / 600 m (noite) perto de ilha com farol aceso;
 * - 1.100 m depois do `fim`.
 */
export function nevoaAlvoFolha2(estado, pos, fatorNoite = 0) {
  const n = Math.max(0, Math.min(1, fatorNoite));
  const lerp = (a, b) => a + (b - a) * n;
  if (estado?.alem?.etapa === 'morro' && (estado?.alem?.dados?.sustoT ?? 0) > 0) {
    return [12, 48];
  }
  // Na cena final (`festa`), ele puxa a névoa para dentro e o horizonte aparece: a névoa já anda para a do `fim`.
  if (estado?.alem?.etapa === 'fim' || estado?.alem?.etapa === 'festa') {
    return [lerp(90, 80), 1100];
  }
  const farois = Array.isArray(estado?.alem?.farois) ? estado.alem.farois : [];
  if (pos) {
    const mapas = [
      ['pegadas', ILHAS_DO_ALEM.pegadas],
      ['jardim', ILHAS_DO_ALEM.jardim],
      ['azul', ILHAS_DO_ALEM.buracoAzul],
    ];
    for (const [id, ilha] of mapas) {
      if (!farois.includes(id)) continue;
      if (Math.hypot(pos.x - ilha.x, pos.z - ilha.z) <= ilha.raio + 220) {
        return [lerp(90, 75), lerp(650, 600)];
      }
    }
  }
  return [lerp(70, 60), lerp(430, 380)];
}

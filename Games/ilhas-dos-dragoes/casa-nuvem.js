// casa-nuvem.js — a casa da nuvem, “Carona no vento” (PURO: sem three, sem DOM).
//
// Conteúdo do 4.º ano (seção 8 do plano):
//   - EF04GE09: pontos cardeais (norte, leste, sul, oeste) — cada altura tem um vento.
//   - Inspirado no voo real de balões (Smithsonian): mudar de altura para pegar o vento certo.

import { ILHAS_DO_CEU, limitar, topoDaIlhaDoCeu } from './mundo.js';

export const ALTURA_MIN_NUVEM = 175;
export const ALTURA_MAX_NUVEM = 235;
export const VELOCIDADE_VENTO = 10; // m/s
export const VELOCIDADE_SUBIDA_NUVEM = 14; // m/s
export const DURACAO_CHUVA_NUVEM = 2.2;
export const DURACAO_PENA = 3.5;

/** As 4 faixas de vento (de cima para baixo, seção 4.5 do plano). */
export const FAIXAS_DE_VENTO = Object.freeze([
  Object.freeze({ id: 'norte', bit: 0, min: 220, max: 235, dx: 0, dz: -1, nome: 'Norte', seta: '↑', cor: 0x5aa8ff, css: '#5aa8ff' }),
  Object.freeze({ id: 'leste', bit: 1, min: 205, max: 220, dx: 1, dz: 0, nome: 'Leste', seta: '→', cor: 0xf4a83a, css: '#f4a83a' }),
  Object.freeze({ id: 'sul', bit: 2, min: 190, max: 205, dx: 0, dz: 1, nome: 'Sul', seta: '↓', cor: 0x52c47a, css: '#52c47a' }),
  Object.freeze({ id: 'oeste', bit: 3, min: 175, max: 190, dx: -1, dz: 0, nome: 'Oeste', seta: '←', cor: 0xb97cf5, css: '#b97cf5' }),
]);

/** Caixa das ilhas do céu com folga: na borda, a nuvem para, e o dono avisa que é hora de trocar de altura. */
export const LIMITES_CEU = Object.freeze({ minX: -200, maxX: 25, minZ: -200, maxZ: 5 });

export const ILHAS_ALVO = Object.freeze({
  passeio: Object.freeze(['ceu-1', 'ceu-2']),
  aventura: Object.freeze(['ceu-1', 'ceu-2', 'ceu-5']),
  desafio: Object.freeze(['ceu-1', 'ceu-2', 'ceu-3', 'ceu-4', 'ceu-5']),
});

export const FALAS_NUVEM = Object.freeze({
  problema: 'As plantinhas das ilhas do céu estão com sede! Eu tenho uma nuvem para levar chuva, mas ela não tem volante…',
  carona: 'W sobe e S desce. Cada altura tem um vento! Em cima de uma ilha, aperte E que eu faço chover.',
  pena: 'Cada altura tem um vento. Para onde será que vai cada um? W sobe, S desce, e a pena mostra o caminho!',
  borda: 'Daqui o vento não passa! Suba ou desça para pegar outro.',
  choveu: 'Que chuva boa! Olha as plantinhas ficando verdes.',
  semSede: 'Aqui as plantinhas já estão bem. Vamos procurar uma ilha com sede!',
  todas: 'Pronto, ninguém mais está com sede! Vamos voltar para a minha casa e acender a luz!',
  luz: 'As ilhas do céu estão floridas! Vamos acender a luz branca juntos?',
  pai: 'Você soube ler os ventos como um piloto de balão de verdade!',
  cresceu: 'Cresci! A minha nuvem fica aqui do lado da casa. Pode pegar carona quando quiser!',
});

export const ilhasAlvoDoNivel = nivel => ILHAS_ALVO[nivel] ?? ILHAS_ALVO.desafio;

/** Retorna a faixa de vento para a altitude `y`. */
export function faixaDoVento(y) {
  const alt = limitar(Number.isFinite(y) ? y : 197, ALTURA_MIN_NUVEM, ALTURA_MAX_NUVEM);
  if (alt >= 220) return FAIXAS_DE_VENTO[0];
  if (alt >= 205) return FAIXAS_DE_VENTO[1];
  if (alt >= 190) return FAIXAS_DE_VENTO[2];
  return FAIXAS_DE_VENTO[3];
}

/** A ilha do céu embaixo de `(x, z)` com `folga` metros, ou `null`. */
export function ilhaSobANuvem(x, z, folga = 10) {
  let melhor = null;
  let menorD = Infinity;
  for (const ic of ILHAS_DO_CEU) {
    const d = Math.hypot(x - ic.x, z - ic.z);
    if (d <= ic.raio + folga && d < menorD) {
      menorD = d;
      melhor = ic;
    }
  }
  return melhor;
}

/** Ilha do céu mais próxima de `(x, z)`, com altura segura na grama. */
export function ilhaDoCeuMaisPerto(x, z) {
  let melhor = ILHAS_DO_CEU[0];
  let menorD = Infinity;
  for (const ic of ILHAS_DO_CEU) {
    const d = Math.hypot(x - ic.x, z - ic.z);
    if (d < menorD) {
      menorD = d;
      melhor = ic;
    }
  }
  return { ic: melhor, x: melhor.x, y: topoDaIlhaDoCeu(melhor, melhor.x, melhor.z), z: melhor.z };
}

/** Índice (0..4) de uma ilha do céu para a máscara de rega. */
export const indiceDaIlhaDoCeu = id => ILHAS_DO_CEU.findIndex(ic => ic.id === id);

/** Restaura o progresso salvo (5 bits de ilhas regadas + 4 bits de ventos descobertos). */
export function lerBrinquedoNuvem(dados) {
  if (!dados || typeof dados !== 'object') return { regadas: 0, penas: 0 };
  return {
    regadas: Number.isInteger(dados.r) ? dados.r & 31 : 0,
    penas: Number.isInteger(dados.p) ? dados.p & 15 : 0,
  };
}

export function guardarBrinquedoNuvem(b) {
  return { r: (b.regadas ?? 0) & 31, p: (b.penas ?? 0) & 15 };
}

export function ilhaRegada(b, idIlha) {
  const idx = indiceDaIlhaDoCeu(idIlha);
  if (idx < 0) return false;
  return Boolean(((b?.regadas ?? 0) >>> idx) & 1);
}

export function regarIlha(b, idIlha) {
  const idx = indiceDaIlhaDoCeu(idIlha);
  if (idx < 0) return b;
  const regadas = ((b?.regadas ?? 0) | (1 << idx)) & 31;
  return { ...b, regadas };
}

export function descobrirVentoComPena(b, faixaId) {
  const f = FAIXAS_DE_VENTO.find(x => x.id === faixaId);
  if (!f) return b;
  return { ...b, penas: ((b?.penas ?? 0) | (1 << f.bit)) & 15 };
}

export function ventoDescoberto(b, faixaId) {
  const f = FAIXAS_DE_VENTO.find(x => x.id === faixaId);
  if (!f) return false;
  return Boolean(((b?.penas ?? 0) >>> f.bit) & 1);
}

export function quantasRegadas(b, nivel = 'desafio') {
  return ilhasAlvoDoNivel(nivel).filter(id => ilhaRegada(b, id)).length;
}

export function todasRegadas(b, nivel = 'desafio') {
  return quantasRegadas(b, nivel) >= ilhasAlvoDoNivel(nivel).length;
}

/** A altura em que a nuvem chega sozinha quando sai do lado da casa: no meio do vento sul. */
export const ALTURA_DA_SAIDA = 197;

/**
 * Cria o estado temporário da carona em cima da nuvem. Com `saindo`, ela começa em `y` (parada ao lado da casa) e
 * sobe reto até a altura dos ventos.
 */
export function criarCaronaNuvem({ x = -45, y = ALTURA_DA_SAIDA, z = -165, livre = false, saindo = false, direcao = 0 } = {}) {
  return {
    emCima: true,
    saindo,
    direcao,
    naBorda: false,
    x: limitar(x, LIMITES_CEU.minX, LIMITES_CEU.maxX),
    y: saindo ? y : limitar(y, ALTURA_MIN_NUVEM, ALTURA_MAX_NUVEM),
    z: limitar(z, LIMITES_CEU.minZ, LIMITES_CEU.maxZ),
    vy: 0,
    saiuHa: 0,
    chovendo: null,
    pena: null,
    livre: Boolean(livre),
  };
}

/**
 * Avança um passo da nuvem: `W`/`frente` sobe, `S`/`freio` desce, o vento leva na direção da faixa.
 * `Espaço`/`subir` devolve `{ decolar: true }`.
 */
export function passoDaCarona(nuvem, entrada = {}, dt = 1 / 60) {
  if (!nuvem) return { nuvem: null, decolar: false };
  const h = Math.max(0, Math.min(0.1, dt));
  let chovendo = nuvem.chovendo;
  if (chovendo) {
    const resta = chovendo.resta - h;
    chovendo = resta > 0 ? { ...chovendo, resta } : null;
  }
  let pena = nuvem.pena;
  if (pena) {
    const resta = pena.resta - h;
    if (resta > 0) {
      const f = FAIXAS_DE_VENTO.find(v => v.id === pena.faixa) ?? FAIXAS_DE_VENTO[0];
      pena = {
        ...pena,
        x: pena.x + f.dx * 16 * h,
        z: pena.z + f.dz * 16 * h,
        resta,
      };
    } else {
      pena = null;
    }
  }

  if (!nuvem.emCima) {
    return {
      nuvem: { ...nuvem, saiuHa: (nuvem.saiuHa ?? 0) + h, chovendo, pena },
      decolar: false,
    };
  }

  if (entrada.subir) {
    return {
      nuvem: { ...nuvem, emCima: false, vy: 0, saiuHa: 0, chovendo, pena },
      decolar: true,
    };
  }

  // Saindo do lado da casa: sobe reto, e o vento só pega lá em cima.
  if (nuvem.saindo) {
    const y = Math.min(ALTURA_DA_SAIDA, nuvem.y + VELOCIDADE_SUBIDA_NUVEM * h);
    return {
      nuvem: { ...nuvem, y, vy: VELOCIDADE_SUBIDA_NUVEM, saindo: y < ALTURA_DA_SAIDA, chovendo, pena },
      decolar: false,
    };
  }

  const querSubir = Boolean(entrada.frente);
  const querDescer = Boolean(entrada.freio || entrada.descer);
  const vy = querSubir ? VELOCIDADE_SUBIDA_NUVEM : (querDescer ? -VELOCIDADE_SUBIDA_NUVEM : 0);
  const y = limitar(nuvem.y + vy * h, ALTURA_MIN_NUVEM, ALTURA_MAX_NUVEM);
  const faixa = faixaDoVento(y);

  // Move na direção do vento e para na borda da caixa: ela nunca se perde.
  const xLivre = nuvem.x + faixa.dx * VELOCIDADE_VENTO * h;
  const zLivre = nuvem.z + faixa.dz * VELOCIDADE_VENTO * h;
  const x = limitar(xLivre, LIMITES_CEU.minX, LIMITES_CEU.maxX);
  const z = limitar(zLivre, LIMITES_CEU.minZ, LIMITES_CEU.maxZ);

  return {
    nuvem: { ...nuvem, x, y, z, vy, chovendo, pena, naBorda: x !== xLivre || z !== zLivre },
    decolar: false,
  };
}

/**
 * Ela pousa de volta na nuvem que espera? Só descendo (Shift) em cima dela: quem acabou de decolar ou passa voando
 * reto não é puxada.
 */
export function podePousarNaNuvem(nuvem, pos) {
  if (!nuvem || nuvem.emCima || (nuvem.saiuHa ?? 0) < 0.6 || !pos) return false;
  if (pos.modo !== 'voo') return false;
  const distH = Math.hypot(pos.x - nuvem.x, pos.z - nuvem.z);
  const dy = pos.y - nuvem.y;
  return distH <= 8 && dy >= -2 && dy <= 7 && (pos.vy ?? 0) < -0.5;
}

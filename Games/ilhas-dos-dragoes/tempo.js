// tempo.js — relógio do jogo, posição do Sol e da Lua, fases da Lua e dormir (PURO).

export const HORA_INICIAL = 9;
export const DURACAO_HORA_DIA = 60;    // 6h às 18h (12 h * 60 s = 720 s)
export const DURACAO_HORA_NOITE = 30;  // 18h às 6h (12 h * 30 s = 360 s)
export const DURACAO_DIA_COMPLETO = 12 * DURACAO_HORA_DIA + 12 * DURACAO_HORA_NOITE; // 1080 s = 18 min

export const NOMES_FASES_LUA = Object.freeze([
  'nova',
  'quarto crescente',
  'cheia',
  'quarto minguante',
]);

const RAD_62 = (62 * Math.PI) / 180;
const SIN_62 = Math.sin(RAD_62);
const COS_62 = Math.cos(RAD_62);

function segundosPorHora(hora) {
  return hora >= 6 && hora < 18 ? DURACAO_HORA_DIA : DURACAO_HORA_NOITE;
}

/**
 * Avança o relógio do jogo (`{ dia, hora }`) dado `dtReal` em segundos.
 * Um dia completo dura exatos 1.080 s (18 minutos).
 */
export function avancar(relogio, dtReal) {
  let dia = Math.max(1, Math.floor(relogio?.dia ?? 1));
  let hora = Number.isFinite(relogio?.hora) ? ((relogio.hora % 24) + 24) % 24 : HORA_INICIAL;
  let restante = Math.max(0, dtReal);

  if (restante >= DURACAO_DIA_COMPLETO) {
    const diasInteiros = Math.floor(restante / DURACAO_DIA_COMPLETO);
    dia += diasInteiros;
    restante -= diasInteiros * DURACAO_DIA_COMPLETO;
  }

  let seg = 0;
  while (restante > 1e-9 && seg < 8) {
    seg += 1;
    const proxMarco = hora < 6 ? 6 : (hora < 18 ? 18 : 24);
    const sph = segundosPorHora(hora);
    const segsAteMarco = (proxMarco - hora) * sph;
    if (restante >= segsAteMarco - 1e-9) {
      restante = Math.max(0, restante - segsAteMarco);
      if (proxMarco === 24) {
        hora = 0;
        dia += 1;
      } else {
        hora = proxMarco;
      }
    } else {
      hora += restante / sph;
      restante = 0;
    }
  }

  return { dia, hora };
}

/** Faixa principal do dia em uma hora `[0, 24)`. */
export function faixa(hora) {
  const h = ((hora % 24) + 24) % 24;
  if (h >= 5 && h < 7) return 'amanhecer';
  if (h >= 7 && h < 16.5) return 'dia';
  if (h >= 16.5 && h < 18.75) return 'tarde';
  return 'noite';
}

function misturaSuave(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Pesos das paletas `{ amanhecer, dia, tarde, noite }` com transições suaves de 0,5 h. */
export function pesosDoCeu(hora) {
  const h = ((hora % 24) + 24) % 24;
  const p = { amanhecer: 0, dia: 0, tarde: 0, noite: 0 };

  if (h >= 4.75 && h < 5.25) {
    const t = misturaSuave(4.75, 5.25, h);
    p.noite = 1 - t;
    p.amanhecer = t;
  } else if (h >= 5.25 && h < 6.75) {
    p.amanhecer = 1;
  } else if (h >= 6.75 && h < 7.25) {
    const t = misturaSuave(6.75, 7.25, h);
    p.amanhecer = 1 - t;
    p.dia = t;
  } else if (h >= 7.25 && h < 16.25) {
    p.dia = 1;
  } else if (h >= 16.25 && h < 16.75) {
    const t = misturaSuave(16.25, 16.75, h);
    p.dia = 1 - t;
    p.tarde = t;
  } else if (h >= 16.75 && h < 18.5) {
    p.tarde = 1;
  } else if (h >= 18.5 && h < 19.0) {
    const t = misturaSuave(18.5, 19.0, h);
    p.tarde = 1 - t;
    p.noite = t;
  } else {
    p.noite = 1;
  }
  return p;
}

/**
 * Direção normalizada do Sol segundo a seção 1.13:
 * θ = (h − 6) / 12 · π, vetor = (cos θ, sen θ · sen 62°, −sen θ · cos 62°).
 * Ao meio-dia (12h): norte (−z) e alto (+y). Às 6h: leste (+x). Às 18h: oeste (−x).
 */
export function direcaoDoSol(hora) {
  const h = ((hora % 24) + 24) % 24;
  const theta = ((h - 6) / 12) * Math.PI;
  const x = Math.cos(theta);
  const y = Math.sin(theta) * SIN_62;
  const z = -Math.sin(theta) * COS_62;
  const mag = Math.hypot(x, y, z) || 1;
  return { x: x / mag, y: y / mag, z: z / mag };
}

/** Direção normalizada da Lua (mesma fórmula defasada em 12 h, θ = (h − 18) / 12 · π). */
export function direcaoDaLua(hora) {
  const h = ((hora % 24) + 24) % 24;
  const hRel = h >= 18 ? h - 18 : h + 6;
  const theta = (hRel / 12) * Math.PI;
  const x = Math.cos(theta);
  const y = Math.sin(theta) * SIN_62;
  const z = -Math.sin(theta) * COS_62;
  const mag = Math.hypot(x, y, z) || 1;
  return { x: x / mag, y: y / mag, z: z / mag };
}

/**
 * Fase da Lua no dia (0 = nova, 1 = quarto crescente, 2 = cheia, 3 = quarto minguante).
 * Fórmula exata de 1.13: `((floor((dia - 1) / 2)) + 2) % 4`.
 */
export function faseDaLua(dia) {
  const d = Math.max(1, Math.floor(dia));
  return (Math.floor((d - 1) / 2) + 2) % 4;
}

/**
 * Dormir no Ninho (seção 1.13):
 * - de dia (5h <= h < 19h): pula para as 19h do mesmo dia;
 * - de noite (h >= 19h): pula para as 6h do dia seguinte;
 * - madrugada (h < 5h): pula para as 6h do mesmo dia.
 */
export function dormir(relogio) {
  const diaAtual = Math.max(1, Math.floor(relogio?.dia ?? 1));
  const horaAtual = Number.isFinite(relogio?.hora) ? ((relogio.hora % 24) + 24) % 24 : HORA_INICIAL;
  if (horaAtual >= 5 && horaAtual < 19) {
    return { dia: diaAtual, hora: 19, ate: 'noite' };
  }
  return {
    dia: horaAtual >= 19 ? diaAtual + 1 : diaAtual,
    hora: 6,
    ate: 'manha',
  };
}

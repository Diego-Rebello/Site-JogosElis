// companhia.js — voo junto com um amigo dragão do Santuário e comentários do passeio (PURO).
// Segue a seção 3.5 e o Apêndice A.3 do PLANO-J16-EXPANSAO.md.

import { alturaDoTerreno, ilhaMaisProxima } from './mundo.js';
import { distanciaAteIlhasDoCeu } from './caderno.js';
import { ehNoite } from './amigos.js';
import { pisoExtraEm } from './pisos.js';
import { CAPINZAL, CASINHA, NINHO_TARTARUGA, PISCINA } from './ilha-parte2.js';

const GRAUS_PARA_RAD = Math.PI / 180;
export const DISTANCIA_TELEPORTE = 150;
export const INTERVALO_COMENTARIO = 45;

export const ILHA_DE_CASA = Object.freeze({
  folha: 'floresta',
  brasa: 'vulcao',
  gelo: 'gelo',
  agua: 'lagoa',
  cristal: 'canion',
  nuvem: 'ceu',
  lua: 'ninho',
});

export const COMENTARIOS_COMPANHIA = Object.freeze({
  folha: Object.freeze({
    decolar: 'Vamos! Eu conheço cada árvore daqui.',
    casa: 'Minha floresta! Sente o cheiro de terra molhada?',
    mar: 'Tanta água e nenhuma árvore…',
    noite: 'De noite os vaga-lumes acendem lá na floresta.',
    misteriosa: 'Um dia esta ilha vai ser verde, você vai ver.',
  }),
  brasa: Object.freeze({
    decolar: 'Partiu! Eu vou logo atrás de você.',
    casa: 'O Monte Brasa! Quentinho do jeito que eu gosto.',
    mar: 'Brr, voar sobre o mar me dá frio.',
    noite: 'De noite a lava brilha mais.',
    misteriosa: 'Esta ilha é quentinha como a minha casa!',
  }),
  gelo: Object.freeze({
    decolar: 'Vamos! Mas nada de vulcão, tá?',
    casa: 'Os Picos Gelados! Que friozinho bom.',
    mar: 'O vento do mar é fresquinho.',
    noite: 'De noite tudo congela mais rápido.',
    misteriosa: 'Calor demais aqui… meus pés estão derretendo!',
    vulcao: 'Ufa, que calor aqui no vulcão!',
    casinha: 'Fresquinho aqui. O meu filhote adora.',
  }),
  agua: Object.freeze({
    decolar: 'Se você cair no mar, eu mergulho junto!',
    casa: 'A Lagoa de Cristal! Dá para ver os peixes lá do alto.',
    mar: 'Olha o mar! Quer mergulhar?',
    noite: 'De noite o mar fica escuro e calmo.',
    misteriosa: 'O mar aqui está morninho!',
    recife: 'Os peixinhos já acharam os corais!',
  }),
  cristal: Object.freeze({
    decolar: 'Escuta o vento nas minhas asas!',
    casa: 'O Cânion! Escuta o eco: ôôô!',
    mar: 'O mar faz um chiado bem baixinho.',
    noite: 'De noite dá para ouvir as ondas de longe.',
    misteriosa: 'Escuta: a pedra nova estala quando esfria.',
    cadeia: 'Ouviu? É a ilha cantando.',
  }),
  nuvem: Object.freeze({
    decolar: 'Mais alto! Lá em cima é o meu lugar.',
    casa: 'As Ilhas do Céu! Minha casa flutuante.',
    mar: 'Viu aquelas nuvens? Elas nasceram da água do mar.',
    noite: 'De noite as nuvens escondem as estrelas.',
    misteriosa: 'Daqui de cima a ilha parece um bolo de chocolate!',
  }),
  lua: Object.freeze({
    decolar: 'Vamos voar até a Lua? Brincadeira!',
    casa: 'O Ninho! Daqui dá para ver as estrelas melhor.',
    mar: 'A Lua puxa a água do mar. Por isso a maré sobe e desce.',
    noite: 'Agora é a minha hora! Olha a Lua.',
    misteriosa: 'Que lugar misterioso. Eu gosto!',
    tartarugas: 'Foi aqui que as tartaruguinhas acharam o mar.',
  }),
});

function pisoSeguro(x, z, folgaNormal = 1.2) {
  const chao = Math.max(0, alturaDoTerreno(x, z));
  const prox = ilhaMaisProxima(x, z);
  const folga = prox.ilha?.id === 'floresta' && prox.d <= 1.05 ? 6 : folgaNormal;
  return chao + folga;
}

/** Onde ele pisa: o relevo ou, se ela está em cima, a base de uma casa (Parte 4). */
const pisoDele = (x, z, yDela) => Math.max(0, alturaDoTerreno(x, z), pisoExtraEm(x, z, yDela));

export function criarCompanhia(amigoId, dragao, { origem = null } = {}) {
  const dirRad = ((dragao?.direcao ?? 0) * GRAUS_PARA_RAD);
  const fx = Math.sin(dirRad);
  const fz = -Math.cos(dirRad);
  const x = origem?.x ?? ((dragao?.x ?? 0) - fx * 8);
  const z = origem?.z ?? ((dragao?.z ?? 250) - fz * 8);
  const yBase = dragao?.modo === 'chao'
    ? Math.max(0, alturaDoTerreno(x, z))
    : Math.max((dragao?.y ?? 10) + 1.5, pisoSeguro(x, z));
  const y = origem?.y ?? yBase;

  return {
    amigoId,
    x,
    y,
    z,
    giro: Math.atan2(fx, fz),
    pose: dragao?.modo === 'chao' ? 'parado' : 'voando',
    estado: 'seguindo',
    destino: null,
    lado: 1,
    tempoOutroLado: 0,
    tempoParado: 0,
    cooldownFala: 3,
    ultimoGatilho: '',
    tempoNoMar: 0,
    jaDecolar: false,
    jaNoite: false,
    ultimaIlhaComentario: '',
    estavaNoAr: dragao?.modo === 'voo',
  };
}

export function mandarCompanhiaParaCasa(companhia, destino) {
  if (!companhia) return null;
  return {
    ...companhia,
    estado: 'voltando',
    destino: destino ?? { x: -18, y: Math.max(0, alturaDoTerreno(-18, 262)), z: 262 },
  };
}

/**
 * Atualiza a posição, giro e pose do amigo que voa junto (seção 3.5).
 * Devolve `{ companhia, x, y, z, giro, pose, chegouEmCasa }`.
 */
export function passoDaCompanhia(companhia, dragao, dt, _contexto = {}) {
  if (!companhia || !dragao) return { companhia, chegouEmCasa: false };
  const dtLimpo = Math.max(0, Math.min(0.1, dt || 0));

  if (companhia.estado === 'voltando' && companhia.destino) {
    const dest = companhia.destino;
    const dx = dest.x - companhia.x;
    const dy = (dest.y + 0.5) - companhia.y;
    const dz = dest.z - companhia.z;
    const distDest = Math.hypot(dx, dy, dz);
    const distDragao = Math.hypot(dragao.x - companhia.x, dragao.z - companhia.z);
    if (distDest <= 2.5 || distDragao > 180) {
      return {
        companhia,
        x: dest.x,
        y: dest.y,
        z: dest.z,
        giro: companhia.giro,
        pose: 'sentado',
        chegouEmCasa: true,
      };
    }
    const velVolta = 36;
    const passo = Math.min(distDest, velVolta * dtLimpo);
    const nx = companhia.x + (dx / distDest) * passo;
    const nz = companhia.z + (dz / distDest) * passo;
    const nyRaw = companhia.y + (dy / distDest) * passo;
    const ny = distDest < 8 ? Math.max(Math.max(0, alturaDoTerreno(nx, nz)), nyRaw) : Math.max(nyRaw, pisoSeguro(nx, nz));
    const giro = Math.hypot(dx, dz) > 0.2 ? Math.atan2(dx, dz) : companhia.giro;
    const atual = {
      ...companhia,
      x: nx,
      y: ny,
      z: nz,
      giro,
      pose: 'voando',
    };
    return { companhia: atual, x: nx, y: ny, z: nz, giro, pose: 'voando', chegouEmCasa: false };
  }

  const rad = (dragao.direcao ?? 0) * GRAUS_PARA_RAD;
  const fx = Math.sin(rad);
  const fz = -Math.cos(rad);
  const rx = Math.cos(rad);
  const rz = Math.sin(rad);

  const dist = Math.hypot(dragao.x - companhia.x, dragao.y - companhia.y, dragao.z - companhia.z);
  if (dist > DISTANCIA_TELEPORTE) {
    const nx = dragao.x - fx * 20;
    const nz = dragao.z - fz * 20;
    const ny = dragao.modo === 'chao'
      ? Math.max(0, alturaDoTerreno(nx, nz))
      : Math.max((dragao.y ?? 10) + 1.5, pisoSeguro(nx, nz));
    const giro = Math.atan2(fx, fz);
    const pose = dragao.modo === 'chao' ? 'parado' : 'voando';
    const atual = { ...companhia, x: nx, y: ny, z: nz, giro, pose, tempoParado: 0 };
    return { companhia: atual, x: nx, y: ny, z: nz, giro, pose, chegouEmCasa: false };
  }

  // Escolhe o lado com o chão mais baixo a 6 m dela, trocando só após 3 s contínuos.
  let lado = companhia.lado ?? 1;
  let tempoOutroLado = companhia.tempoOutroLado ?? 0;
  const hAtual = alturaDoTerreno(dragao.x + rx * lado * 6, dragao.z + rz * lado * 6);
  const hOutro = alturaDoTerreno(dragao.x - rx * lado * 6, dragao.z - rz * lado * 6);
  if (hOutro < hAtual - 0.1) {
    tempoOutroLado += dtLimpo;
    if (tempoOutroLado >= 3) {
      lado = -lado;
      tempoOutroLado = 0;
    }
  } else {
    tempoOutroLado = 0;
  }

  let tx;
  let ty;
  let tz;
  const naAgua = dragao.modo === 'nadando' || dragao.modo === 'mergulho';
  if (dragao.modo === 'chao') {
    tx = dragao.x + rx * lado * 5;
    tz = dragao.z + rz * lado * 5;
    ty = pisoDele(tx, tz, dragao.y);
  } else if (naAgua) {
    tx = dragao.x + rx * lado * 2.5;
    tz = dragao.z + rz * lado * 2.5;
    if (companhia.amigoId === 'agua') {
      ty = dragao.modo === 'mergulho'
        ? Math.max(alturaDoTerreno(tx, tz) + 1.2, dragao.y)
        : 0.2;
    } else {
      ty = Math.max(2, pisoSeguro(tx, tz));
    }
  } else {
    tx = dragao.x - fx * 4 + rx * lado * 6;
    tz = dragao.z - fz * 4 + rz * lado * 6;
    ty = Math.max(dragao.y + 1.5, pisoSeguro(tx, tz));
  }

  const dx = tx - companhia.x;
  const dy = ty - companhia.y;
  const dz = tz - companhia.z;
  const distAlvo = Math.hypot(dx, dy, dz);

  const velDragao = Math.abs(dragao.velocidade ?? 0);
  const velBase = dragao.modo === 'chao'
    ? Math.max(16, velDragao * 1.2)
    : Math.max(22, velDragao * 1.2);
  const velMax = velBase + (dist > 40 ? 8 : 0);
  const passo = distAlvo > 1e-4 ? Math.min(distAlvo, velMax * dtLimpo) : 0;
  const razao = distAlvo > 1e-4 ? passo / distAlvo : 0;

  const nx = companhia.x + dx * razao;
  let ny = companhia.y + dy * razao;
  const nz = companhia.z + dz * razao;

  const distHorizAlvo = Math.hypot(tx - nx, tz - nz);
  let pose = 'voando';
  let tempoParado = companhia.tempoParado ?? 0;

  if (dragao.modo === 'chao' && distHorizAlvo <= 6 && Math.abs(ny - ty) <= 2) {
    ny = pisoDele(nx, nz, dragao.y);
    if (velDragao < 0.3 && passo <= 0.05) {
      tempoParado += dtLimpo;
      pose = tempoParado >= 8 ? 'sentado' : 'parado';
    } else {
      tempoParado = 0;
      pose = passo > 0.05 ? 'andando' : 'parado';
    }
  } else if (naAgua && companhia.amigoId === 'agua') {
    tempoParado = 0;
    const fundo = alturaDoTerreno(nx, nz) + 1.2;
    ny = dragao.modo === 'mergulho' ? Math.max(fundo, ny) : 0.2;
    pose = 'planando';
  } else {
    tempoParado = 0;
    ny = Math.max(ny, pisoSeguro(nx, nz));
    if (naAgua) {
      ny = Math.max(2, ny);
      pose = 'voando';
    } else {
      pose = velDragao >= 24 && distAlvo < 8 ? 'planando' : 'voando';
    }
  }

  let giro;
  if (pose === 'parado' || pose === 'sentado') {
    giro = Math.atan2(dragao.x - nx, dragao.z - nz);
  } else if (distAlvo > 14 && Math.hypot(dx, dz) > 0.5) {
    giro = Math.atan2(dx, dz);
  } else {
    giro = Math.atan2(fx, fz);
  }

  const atual = {
    ...companhia,
    x: nx,
    y: ny,
    z: nz,
    giro,
    pose,
    lado,
    tempoOutroLado,
    tempoParado,
  };
  return { companhia: atual, x: nx, y: ny, z: nz, giro, pose, chegouEmCasa: false };
}

/**
 * Verifica se o amigo que voa junto deve soltar um comentário do Apêndice A.3.
 * Regras: no máximo 1 a cada 45 s, nunca o mesmo 2x seguidas e nunca durante uma cena curta.
 */
export function verificarComentarioCompanhia(companhia, estado, dt, { emCena = false } = {}) {
  if (!companhia || companhia.estado !== 'seguindo') {
    return { companhia, fala: null };
  }
  const dtLimpo = Math.max(0, dt || 0);
  const pos = estado?.posicao;
  if (!pos) return { companhia, fala: null };

  const cooldown = Math.max(0, (companhia.cooldownFala ?? 0) - dtLimpo);
  const prox = ilhaMaisProxima(pos.x, pos.z);
  const sobreMar = prox.d > 1.15 && distanciaAteIlhasDoCeu(pos) > 8 && pos.modo === 'voo';
  const tempoNoMar = sobreMar ? (companhia.tempoNoMar ?? 0) + dtLimpo : 0;

  // A decolagem fica “guardada” por 8 s: ela costuma decolar logo depois do “Voar comigo”, ainda
  // dentro dos 3 s iniciais sem fala, e o primeiro comentário se perdia.
  const decolouAgora = pos.modo === 'voo' && !companhia.estavaNoAr;
  let desdeDecolar = null;
  if (decolouAgora) desdeDecolar = 0;
  else if (pos.modo === 'voo' && Number.isFinite(companhia.desdeDecolar)) desdeDecolar = companhia.desdeDecolar + dtLimpo;

  let gatilho = null;
  if (!companhia.jaDecolar && desdeDecolar !== null && desdeDecolar <= 8) {
    gatilho = 'decolar';
  } else if (companhia.amigoId === 'nuvem' && distanciaAteIlhasDoCeu(pos) <= 12 && companhia.ultimaIlhaComentario !== 'ceu') {
    gatilho = 'casa';
  } else if (prox.d <= 1.1) {
    const ilhaId = prox.ilha?.id;
    const casa = ILHA_DE_CASA[companhia.amigoId];
    if (companhia.amigoId === 'agua' && estado?.ilhaNova?.parte2?.marcas?.includes?.('recife')
      && Math.hypot(pos.x - PISCINA.x, pos.z - PISCINA.z) <= 45
      && companhia.ultimaIlhaComentario !== 'recife') {
      gatilho = 'recife';
    } else if (companhia.amigoId === 'cristal' && estado?.ilhaNova?.parte2?.marcas?.includes?.('cadeia')
      && Math.hypot(pos.x - CAPINZAL.x, pos.z - CAPINZAL.z) <= 45
      && companhia.ultimaIlhaComentario !== 'cadeia') {
      gatilho = 'cadeia';
    } else if (companhia.amigoId === 'gelo' && estado?.ilhaNova?.parte2?.marcas?.includes?.('casinha')
      && Math.hypot(pos.x - CASINHA.x, pos.z - CASINHA.z) <= 45
      && companhia.ultimaIlhaComentario !== 'casinha') {
      gatilho = 'casinha';
    } else if (companhia.amigoId === 'lua' && estado?.ilhaNova?.parte2?.marcas?.includes?.('tartarugas')
      && ehNoite(estado?.relogio?.hora ?? 12)
      && Math.hypot(pos.x - NINHO_TARTARUGA.x, pos.z - NINHO_TARTARUGA.z) <= 45
      && companhia.ultimaIlhaComentario !== 'tartarugas') {
      gatilho = 'tartarugas';
    } else if (ilhaId === 'misteriosa' && companhia.ultimaIlhaComentario !== 'misteriosa') {
      gatilho = 'misteriosa';
    } else if (companhia.amigoId === 'gelo' && ilhaId === 'vulcao' && companhia.ultimaIlhaComentario !== 'vulcao') {
      gatilho = 'vulcao';
    } else if (ilhaId === casa && companhia.ultimaIlhaComentario !== casa) {
      gatilho = 'casa';
    }
  } else if (ehNoite(estado?.relogio?.hora ?? 9) && !companhia.jaNoite) {
    gatilho = 'noite';
  } else if (tempoNoMar >= 20) {
    gatilho = 'mar';
  }

  let atual = {
    ...companhia,
    cooldownFala: cooldown,
    tempoNoMar,
    estavaNoAr: pos.modo === 'voo',
    desdeDecolar,
  };

  if (emCena || cooldown > 0 || !gatilho || gatilho === companhia.ultimoGatilho) {
    return { companhia: atual, fala: null };
  }

  const texto = COMENTARIOS_COMPANHIA[companhia.amigoId]?.[gatilho];
  if (!texto) return { companhia: atual, fala: null };

  atual = {
    ...atual,
    cooldownFala: INTERVALO_COMENTARIO,
    ultimoGatilho: gatilho,
    jaDecolar: atual.jaDecolar || gatilho === 'decolar',
    jaNoite: atual.jaNoite || gatilho === 'noite',
    tempoNoMar: gatilho === 'mar' ? 0 : tempoNoMar,
    ultimaIlhaComentario: ['casa', 'misteriosa', 'vulcao', 'recife', 'cadeia', 'casinha'].includes(gatilho)
      ? (['misteriosa', 'recife', 'cadeia', 'casinha', 'vulcao'].includes(gatilho) ? gatilho : ILHA_DE_CASA[companhia.amigoId])
      : atual.ultimaIlhaComentario,
  };
  return { companhia: atual, fala: texto };
}

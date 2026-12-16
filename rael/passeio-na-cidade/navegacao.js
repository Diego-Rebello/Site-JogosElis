/**
 * navegacao.js — navegação pelo grafo de ruas para direção livre:
 * projeção na aresta mais perto, rota mais curta contínua, direção da seta-guia 3D
 * e pontos da trilha de luzinhas (até 30 m à frente).
 *
 * Módulo puro: não importa three nem toca no DOM.
 */
import { MAPA, caminhoMaisCurto, obterNo } from './mapa.js';

export const ANTECEDENCIA_SETA_GUIA = 5.0;
export const ALCANCE_TRILHA_LIVRE = 30.0;
export const DISTANCIA_MINIMA_SETA_GUIA = 2.2;

function arestaIgual(a, b) {
  return Array.isArray(a) && Array.isArray(b)
    && ((a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]));
}

function adicionarPonto(lista, p) {
  const ult = lista.at(-1);
  if (ult && Math.hypot(p.x - ult.x, p.z - ult.z) < 1e-3) return;
  lista.push({ x: p.x, z: p.z });
}

function comprimentoEntreNos(idA, idB, mapa) {
  const a = obterNo(idA, mapa);
  const b = obterNo(idB, mapa);
  if (!a || !b) return 0;
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/**
 * Projeta `(x, z)` sobre a aresta aberta mais próxima do grafo de ruas.
 * Devolve `{ aresta, ponto, distAteAresta, distDe, distPara, noMaisPerto }` ou `null`.
 */
export function projetarNaArestaMaisPerto(
  x,
  z,
  mapa = MAPA,
  { bloquearPonte = false, bloquearPortao = false } = {},
) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !mapa?.arestas?.length) return null;

  const procurar = (ignorarBloqueios) => {
    let melhor = null;
    let melhorDist2 = Infinity;

    for (const aresta of mapa.arestas) {
      if (!ignorarBloqueios) {
        if (aresta.ponte && bloquearPonte) continue;
        if (aresta.portao && bloquearPortao) continue;
      }
      const a = obterNo(aresta.de, mapa);
      const b = obterNo(aresta.para, mapa);
      if (!a || !b) continue;

      const abx = b.x - a.x;
      const abz = b.z - a.z;
      const len2 = abx * abx + abz * abz;
      const t = len2 > 1e-8
        ? Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / len2))
        : 0;
      const px = a.x + abx * t;
      const pz = a.z + abz * t;
      const dist2 = (x - px) ** 2 + (z - pz) ** 2;
      if (dist2 < melhorDist2) {
        melhorDist2 = dist2;
        const comp = Math.sqrt(len2);
        const distDe = t * comp;
        const distPara = (1 - t) * comp;
        melhor = {
          aresta: [aresta.de, aresta.para],
          ponto: { x: px, z: pz },
          distAteAresta: Math.sqrt(dist2),
          distDe,
          distPara,
          noMaisPerto: distDe <= distPara ? aresta.de : aresta.para,
        };
      }
    }
    return melhor;
  };

  return procurar(false) || procurar(true);
}

/**
 * Calcula a rota mais curta pelo grafo de ruas a partir da posição `(carro.x, carro.z)`
 * até `alvo.parada`, respeitando ponte levantada e portão trancado.
 */
/** Distância do meio da rua a partir da qual o carro conta como fora dela (no estacionamento). */
const DIST_FORA_DA_RUA = 3.2;

export function calcularRotaLivre(estado, alvo, mapa = MAPA) {
  // Helicóptero (P20, Fase E): voa reto, sem ruas. A rota é a linha até o alvo.
  if (estado?.carro?.fase && !estado.concluido && alvo) {
    const destino = alvo.parada || alvo;
    const cxV = estado.carro.x;
    const czV = estado.carro.z;
    if (!Number.isFinite(cxV) || !Number.isFinite(czV) || !Number.isFinite(destino?.x)) return null;
    const comprimentoTotal = Math.hypot(destino.x - cxV, destino.z - czV);
    return { pontos: [{ x: cxV, z: czV }, { x: destino.x, z: destino.z }], comprimentoTotal, voo: true };
  }
  if (!estado || estado.concluido || !alvo?.parada || !alvo?.aresta) return null;
  const cx = estado.carro?.x;
  const cz = estado.carro?.z;
  if (!Number.isFinite(cx) || !Number.isFinite(cz)) return null;

  const bloquearPonte = !estado.ponte?.baixa;
  const bloquearPortao = !estado.portao?.aberto;
  const proj = projetarNaArestaMaisPerto(cx, cz, mapa, { bloquearPonte, bloquearPortao });
  if (!proj) return null;

  let pontos = null;
  if (arestaIgual(proj.aresta, alvo.aresta)) {
    pontos = [];
    adicionarPonto(pontos, { x: cx, z: cz });
    adicionarPonto(pontos, proj.ponto);
    adicionarPonto(pontos, alvo.parada);
  } else {
    const origens = [
      { no: proj.aresta[0], dist: proj.distDe + proj.distAteAresta },
      { no: proj.aresta[1], dist: proj.distPara + proj.distAteAresta },
    ];
    const destinos = alvo.aresta[0] === alvo.aresta[1]
      ? [alvo.aresta[0]]
      : [alvo.aresta[0], alvo.aresta[1]];

    let melhorTotal = Infinity;
    let melhorCaminho = null;
    for (const orig of origens) {
      for (const destId of destinos) {
        const caminho = caminhoMaisCurto(orig.no, destId, {
          mapa,
          bloquearPonte,
          bloquearPortao,
        });
        if (!caminho) continue;
        let comp = orig.dist;
        for (let i = 0; i < caminho.length - 1; i += 1) {
          comp += comprimentoEntreNos(caminho[i], caminho[i + 1], mapa);
        }
        const noDest = obterNo(destId, mapa);
        if (noDest) comp += Math.hypot(noDest.x - alvo.parada.x, noDest.z - alvo.parada.z);
        if (comp < melhorTotal) {
          melhorTotal = comp;
          melhorCaminho = caminho;
        }
      }
    }

    if (!melhorCaminho) return null;
    pontos = [];
    adicionarPonto(pontos, { x: cx, z: cz });
    if (proj.distAteAresta > 0.35) {
      adicionarPonto(pontos, proj.ponto);
    }
    for (const idNo of melhorCaminho) {
      const no = obterNo(idNo, mapa);
      if (no) adicionarPonto(pontos, no);
    }
    adicionarPonto(pontos, alvo.parada);
  }
  // Alvo fora da rua (vaga, bomba, guichê): a rota termina no meio do anel, saindo da rua. Se o
  // carro já saiu da rua na direção dele (mais perto do anel que a própria rua, ou fora da rua a
  // poucos metros, como dentro do estacionamento), vai direto, sem voltar para o meio da rua.
  if (alvo.anel) {
    const distAnel = Math.hypot(alvo.anel.x - cx, alvo.anel.z - cz);
    const ruaAteAnel = Math.hypot(alvo.anel.x - alvo.parada.x, alvo.anel.z - alvo.parada.z);
    const foraDaRua = proj.distAteAresta > DIST_FORA_DA_RUA;
    if (distAnel < ruaAteAnel + 0.3 || (foraDaRua && distAnel < 15)) {
      pontos = [];
      adicionarPonto(pontos, { x: cx, z: cz });
    }
    adicionarPonto(pontos, alvo.anel);
  }

  let comprimentoTotal = 0;
  for (let i = 0; i < pontos.length - 1; i += 1) {
    comprimentoTotal += Math.hypot(pontos[i + 1].x - pontos[i].x, pontos[i + 1].z - pontos[i].z);
  }

  return {
    pontos,
    alvo,
    comprimentoTotal,
    noMaisPerto: proj.noMaisPerto,
  };
}

function pontoNaPolilinha(pontos, distancia) {
  if (!pontos?.length) return null;
  if (pontos.length === 1) return pontos[0];
  let acumulado = 0;
  for (let i = 0; i < pontos.length - 1; i += 1) {
    const a = pontos[i];
    const b = pontos[i + 1];
    const comp = Math.hypot(b.x - a.x, b.z - a.z);
    if (comp < 1e-6) continue;
    if (acumulado + comp >= distancia) {
      const f = Math.max(0, Math.min(1, (distancia - acumulado) / comp));
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
    }
    acumulado += comp;
  }
  return pontos.at(-1);
}

/**
 * Calcula a direção da seta-guia 3D acima do veículo ao longo do próximo trecho da rua
 * (nunca em linha reta atravessando prédios).
 */
export function direcaoDaSetaGuia(estado, alvo, mapa = MAPA) {
  const faseSocorro = estado?.socorro?.fase;
  if (
    !estado
    || estado.concluido
    || estado.acao
    || estado.carro?.encaixe
    || estado.brincadeira?.ativo
    || faseSocorro === 'entregando'
    || faseSocorro === 'consulta'
    || !alvo
  ) {
    return { visivel: false, anguloMundo: 0, pontoAlvo: null, distanciaTotal: 0, rota: null };
  }

  const rota = calcularRotaLivre(estado, alvo, mapa);
  if (!rota || rota.pontos.length < 2 || rota.comprimentoTotal < DISTANCIA_MINIMA_SETA_GUIA) {
    return { visivel: false, anguloMundo: 0, pontoAlvo: null, distanciaTotal: rota?.comprimentoTotal || 0, rota };
  }

  const pontoAlvo = pontoNaPolilinha(
    rota.pontos,
    Math.min(rota.comprimentoTotal, ANTECEDENCIA_SETA_GUIA),
  ) || rota.pontos[1];

  const dx = pontoAlvo.x - estado.carro.x;
  const dz = pontoAlvo.z - estado.carro.z;
  if (Math.hypot(dx, dz) < 1e-4) {
    return { visivel: false, anguloMundo: 0, pontoAlvo: null, distanciaTotal: rota.comprimentoTotal, rota };
  }

  // Convenção de rotação Y dos modelos: frente em -z => atan2(-dx, -dz).
  const anguloMundo = Math.atan2(-dx, -dz) || 0;
  return {
    visivel: true,
    anguloMundo,
    pontoAlvo,
    distanciaTotal: rota.comprimentoTotal,
    rota,
  };
}

/**
 * Amostra pontos `{ x, z, angulo }` ao longo da rota livre para a trilha de luzinhas,
 * limitados aos próximos `alcanceMaximo` metros (padrão 30 m).
 */
export function pontosDaTrilhaDeLuzinhas(
  rota,
  { passo = 2.4, inicio = 1.6, alcanceMaximo = ALCANCE_TRILHA_LIVRE, margemFim = 1.0, maximo = 64 } = {},
) {
  if (!rota?.pontos || rota.pontos.length < 2) return [];
  const total = rota.comprimentoTotal ?? rota.pontos.reduce((soma, p, i) => (
    i === 0 ? 0 : soma + Math.hypot(p.x - rota.pontos[i - 1].x, p.z - rota.pontos[i - 1].z)
  ), 0);
  const limiteFim = Math.min(alcanceMaximo, Math.max(0, total - margemFim));
  if (limiteFim < inicio) return [];

  const pontos = [];
  let acumulado = inicio;
  let percorrido = 0;

  for (let i = 0; i < rota.pontos.length - 1 && pontos.length < maximo; i += 1) {
    const a = rota.pontos[i];
    const b = rota.pontos[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const comp = Math.hypot(dx, dz);
    if (comp < 1e-4) continue;

    // `criarTrilhaDeSetas` usa rotation.y = atan2(dx, dz).
    const angulo = Math.atan2(dx, dz);
    while (acumulado <= percorrido + comp && acumulado <= limiteFim && pontos.length < maximo) {
      const local = (acumulado - percorrido) / comp;
      pontos.push({
        x: a.x + dx * local,
        z: a.z + dz * local,
        angulo,
      });
      acumulado += passo;
    }
    percorrido += comp;
  }

  return pontos;
}

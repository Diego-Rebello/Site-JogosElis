// amigos.js — máquinas de estado puras dos 7 amigos dragões e suas atividades (PURO: sem three e sem DOM).
// Segue as seções 1.9, 1.10 e Apêndices A.4, C.4 e C.5 do plano J16.

import {
  LUGARES, RUMOS, alturaDoTerreno, criarSorteio, quadradoDe, rumoDe,
} from './mundo.js';
import { FALAS_AMIGOS, formatarFala, rumoPorExtenso } from './falas.js';
import { FASE_ATIVA, descobrir, faseAtiva } from './caderno.js';

export const AMIGOS_IDS = Object.freeze(['folha', 'brasa', 'gelo', 'agua', 'cristal', 'nuvem', 'lua']);

export const PODER_DO_AMIGO = Object.freeze({
  folha: 'faro',
  brasa: 'brasa',
  gelo: 'gelo',
  agua: 'mergulho',
  cristal: 'canto',
  nuvem: 'rajada',
  lua: 'lua',
});

export const ENTRADA_DO_AMIGO = Object.freeze({
  folha: 'dragao-folha',
  brasa: 'dragao-brasa',
  gelo: 'dragao-gelo',
  agua: 'dragao-agua',
  cristal: 'dragao-cristal',
  nuvem: 'dragao-nuvem',
  lua: 'dragao-lua',
});

/** Os 6 esconderijos do dragão-folha na Floresta (Apêndice C.5). */
export const ESCONDERIJOS_FOLHA = Object.freeze([
  Object.freeze({ x: -355, z: 145 }),
  Object.freeze({ x: -430, z: 115 }),
  Object.freeze({ x: -445, z: 55 }),
  Object.freeze({ x: -380, z: 15 }),
  Object.freeze({ x: -325, z: 85 }),
  Object.freeze({ x: -410, z: 160 }),
]);

const MARCOS_FLORESTA = Object.freeze([
  { id: 'circulo-de-cogumelos', nome: 'Círculo de Cogumelos', x: -355, z: 145 },
  { id: 'arvore-oca', nome: 'Árvore Oca', x: -435, z: 45 },
  { id: 'mirante-floresta', nome: 'Mirante da Floresta', x: -360, z: 40 },
]);

/** Os 8 braseiros em volta do Círculo dos Braseiros (1.10.2, C2). */
const CENTRO_BRASEIROS = LUGARES.find(l => l.id === 'braseiros');
export const BRASEIROS_ALVOS = Object.freeze(
  Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.round((CENTRO_BRASEIROS.x + Math.sin(a) * 10) * 100) / 100;
    const z = Math.round((CENTRO_BRASEIROS.z - Math.cos(a) * 10) * 100) / 100;
    return Object.freeze({
      indice: i,
      rumo: RUMOS[i],
      x,
      y: Math.max(0, alturaDoTerreno(x, z)),
      z,
    });
  }),
);

/** Índice do rumo oposto na rosa de 8 rumos (C2). */
export function rumoOposto(indice) {
  return ((indice % 8) + 8 + 4) % 8;
}

const COS_MIRA_AMIGO = Math.cos((30 * Math.PI) / 180);
const DURACAO_VOO_FOLHA = 2.6;

function sementeDoEstado(estado, sal = 1901) {
  const base = String(estado?.criadoEm || 'ilhas-dos-dragoes');
  let h = sal >>> 0;
  for (let i = 0; i < base.length; i += 1) {
    h = (Math.imul(h, 31) + base.charCodeAt(i)) >>> 0;
  }
  return h || sal;
}

function rumoEntrePontos(de, para) {
  const ang = (Math.atan2(para.x - de.x, -(para.z - de.z)) * 180) / Math.PI;
  return rumoDe(ang);
}

function lugarPorId(id) {
  return LUGARES.find(l => l.id === id);
}

function noChaoPonto(x, z) {
  return { x, y: Math.max(0, alturaDoTerreno(x, z)), z };
}

function normalizarEstadoAmigo(raw) {
  const etapa = ['escondido', 'encontrado', 'atividade', 'amigo'].includes(raw?.etapa)
    ? raw.etapa
    : 'escondido';
  return {
    etapa,
    passo: Number.isFinite(raw?.passo) ? raw.passo : 0,
    dados: raw?.dados && typeof raw.dados === 'object' ? { ...raw.dados } : {},
  };
}

export function obterEstadoAmigo(estado, id) {
  return normalizarEstadoAmigo(estado?.amigos?.[id]);
}

function atualizarRegistroAmigo(estado, id, info) {
  return {
    ...estado,
    amigos: {
      ...(estado?.amigos ?? {}),
      [id]: {
        etapa: info.etapa,
        passo: info.passo ?? 0,
        dados: info.dados ?? {},
      },
    },
  };
}

function concederAmizade(estado, amigoId, eventos) {
  const poder = PODER_DO_AMIGO[amigoId];
  const poderesAtuais = estado?.poderes ?? [];
  const novosPoderes = poder && !poderesAtuais.includes(poder)
    ? [...poderesAtuais, poder]
    : [...poderesAtuais];
  const escolherAuto = ['brasa', 'gelo', 'canto'].includes(poder) && !estado?.poderEscolhido
    ? poder
    : estado?.poderEscolhido ?? null;

  let proximo = {
    ...estado,
    poderes: novosPoderes,
    poderEscolhido: escolherAuto,
  };

  const pos = proximo.posicao ?? { x: 0, z: 250 };
  const rDesc = descobrir(proximo, ENTRADA_DO_AMIGO[amigoId], {
    dia: proximo.relogio?.dia ?? 1,
    quadrado: quadradoDe(pos.x, pos.z),
  });
  if (rDesc.nova) {
    proximo = rDesc.estado;
    eventos.push({ tipo: 'descoberta', id: rDesc.entrada.id, entrada: rDesc.entrada });
  }
  eventos.push({ tipo: 'amigo', amigo: amigoId });
  if (poder && !poderesAtuais.includes(poder)) {
    eventos.push({ tipo: 'poder', poder, amigo: amigoId });
  }
  eventos.push({ tipo: 'salvar' });
  return proximo;
}

/** Posição 3D atual de um amigo dragão no mundo. */
export function posicaoDoAmigo(estado, amigoId) {
  const info = obterEstadoAmigo(estado, amigoId);
  switch (amigoId) {
    case 'folha': {
      const idx = Math.max(0, Math.min(ESCONDERIJOS_FOLHA.length - 1, info.dados?.esconderijoAtual ?? 0));
      const p = ESCONDERIJOS_FOLHA[idx];
      return noChaoPonto(p.x, p.z);
    }
    case 'brasa': {
      const l = lugarPorId('braseiros');
      return noChaoPonto(l.x + 1, l.z + 2);
    }
    case 'gelo': {
      const l = lugarPorId('lago-congelado');
      return noChaoPonto(l.x + 4, l.z + 4);
    }
    case 'agua': {
      const l = lugarPorId('ilhota');
      return noChaoPonto(l.x + 2, l.z + 3);
    }
    case 'cristal': {
      const l = lugarPorId('cristais-cantantes');
      return noChaoPonto(l.x + 5, l.z + 7);
    }
    case 'nuvem':
      return { x: -85, y: 122 + 3.6, z: -81 };
    case 'lua': {
      const n = lugarPorId('ninho');
      const baseY = Math.max(0, alturaDoTerreno(n.x, n.z));
      return { x: n.x + 9, y: baseY + 15, z: n.z + 26 };
    }
    default:
      return noChaoPonto(0, 250);
  }
}

function escolherMarcoFolha(ponto) {
  const ordenados = [...MARCOS_FLORESTA]
    .map(m => ({ ...m, d: Math.hypot(ponto.x - m.x, ponto.z - m.z) }))
    .filter(m => m.d >= 20)
    .sort((a, b) => a.d - b.d);
  return ordenados[0] ?? MARCOS_FLORESTA[0];
}

function sortearProximoEsconderijoFolha(estado, atualIdx, passo) {
  const sorteio = criarSorteio(sementeDoEstado(estado, 5171 + passo * 97));
  const candidatos = ESCONDERIJOS_FOLHA
    .map((_, i) => i)
    .filter(i => i !== atualIdx);
  return candidatos[Math.floor(sorteio() * candidatos.length)] ?? (atualIdx + 1) % ESCONDERIJOS_FOLHA.length;
}

function textoNovaRodadaFolha(esconderijoIdx, nivel) {
  const alvo = ESCONDERIJOS_FOLHA[esconderijoIdx];
  const marco = escolherMarcoFolha(alvo);
  const rumo = rumoPorExtenso(rumoEntrePontos(marco, alvo));
  const quadrado = quadradoDe(alvo.x, alvo.z);
  const nv = ['passeio', 'aventura', 'desafio'].includes(nivel) ? nivel : 'aventura';
  return formatarFala(FALAS_AMIGOS.folha.novaRodada[nv], {
    rumo,
    marco: marco.nome,
    quadrado,
  });
}

function estaNaMiraAmigo(posJogador, posCamera, dirCamera, posAlvo, direcaoDragao = 0) {
  const origem = posCamera ?? posJogador;
  const dx = posAlvo.x - origem.x;
  const dy = (posAlvo.y ?? 0) + 1.0 - origem.y;
  const dz = posAlvo.z - origem.z;
  const magA = Math.hypot(dx, dy, dz);
  if (magA < 1e-4) return true;

  let fx;
  let fy;
  let fz;
  if (dirCamera && Math.hypot(dirCamera.x, dirCamera.y, dirCamera.z) > 1e-4) {
    const magC = Math.hypot(dirCamera.x, dirCamera.y, dirCamera.z);
    fx = dirCamera.x / magC;
    fy = dirCamera.y / magC;
    fz = dirCamera.z / magC;
  } else {
    const rad = (direcaoDragao * Math.PI) / 180;
    fx = Math.sin(rad);
    fy = 0;
    fz = -Math.cos(rad);
  }
  const dot = (dx / magA) * fx + (dy / magA) * fy + (dz / magA) * fz;
  return dot >= COS_MIRA_AMIGO;
}

function pedidoBrasaTexto(dados, passo) {
  const ordem = dados?.ordem ?? [0, 2, 4, 6];
  const alvoIdx = ordem[passo] ?? 0;
  const opostos = dados?.opostos ?? [];
  if (opostos.includes(passo)) {
    const opostoIdx = rumoOposto(alvoIdx);
    return formatarFala(FALAS_AMIGOS.brasa.pedidoOposto, {
      rumo: rumoPorExtenso(RUMOS[opostoIdx]),
    });
  }
  return formatarFala(FALAS_AMIGOS.brasa.pedido, {
    RUMO: rumoPorExtenso(RUMOS[alvoIdx]).toUpperCase(),
  });
}

function embaralharDeterministico(lista, semente) {
  const arr = [...lista];
  const sorteio = criarSorteio(semente);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(sorteio() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Verifica se há um amigo disponível para conversar com E a até 8 m (prioridade 1 do E). */
export function amigoPertoParaFalar(estado, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('C', faseAtual) || estado?.etapa !== 'jogando') return null;
  if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') return null;
  const p = estado.posicao;

  const brasa = obterEstadoAmigo(estado, 'brasa');
  if (brasa.etapa === 'escondido' || brasa.etapa === 'atividade') {
    const posB = posicaoDoAmigo(estado, 'brasa');
    const pertoBraseiro = brasa.etapa === 'atividade'
      && BRASEIROS_ALVOS.some(b => Math.hypot(p.x - b.x, p.z - b.z) <= 6 && Math.abs(p.y - b.y) <= 7);
    if (!pertoBraseiro && Math.hypot(p.x - posB.x, p.z - posB.z) <= 8 && Math.abs(p.y - posB.y) <= 7) {
      return { tipo: 'amigo', amigo: 'brasa', rotulo: 'E: conversar com o dragão-brasa' };
    }
  }
  return null;
}

/** Verifica se há uma ação de atividade de amizade perto do dragão (prioridade 3 do E). */
export function acaoAtividadePerto(estado, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('C', faseAtual) || estado?.etapa !== 'jogando') return null;
  if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') return null;
  const p = estado.posicao;

  const brasa = obterEstadoAmigo(estado, 'brasa');
  if (brasa.etapa === 'atividade') {
    let maisPerto = null;
    let menorDist = 6;
    for (const b of BRASEIROS_ALVOS) {
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      if (d <= menorDist && Math.abs(p.y - b.y) <= 7) {
        menorDist = d;
        maisPerto = b;
      }
    }
    if (maisPerto) {
      return {
        tipo: 'atividade',
        amigo: 'brasa',
        alvoIdx: maisPerto.indice,
        rotulo: 'E: acender este braseiro',
      };
    }
  }

  return null;
}

/** Inicia ou avança uma ação do botão E ligada a um amigo ou atividade. */
export function acaoAmigo(estado, contexto = {}) {
  const acao = contexto.acao;
  if (!acao) return { estado, eventos: [] };

  if (acao.amigo === 'brasa') {
    const brasa = obterEstadoAmigo(estado, 'brasa');
    if (acao.tipo === 'amigo') {
      if (brasa.etapa === 'escondido') {
        const semente = sementeDoEstado(estado, 3101);
        const nivel = estado.nivel ?? 'aventura';
        const base = nivel === 'desafio' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 2, 4, 6];
        const ordem = nivel === 'passeio' ? base : embaralharDeterministico(base, semente);
        const opostos = nivel === 'desafio' ? [2, 5] : [];
        const dados = {
          ordem,
          opostos,
          acesos: [],
          brasaEmprestada: true,
          errosPasso: 0,
          brilharBraseiro: -1,
        };
        const proximo = atualizarRegistroAmigo(estado, 'brasa', {
          etapa: 'atividade',
          passo: 0,
          dados,
        });
        const fala = `${FALAS_AMIGOS.brasa.encontro} ${FALAS_AMIGOS.brasa.brasaEmprestada} ${pedidoBrasaTexto(dados, 0)}`;
        return {
          estado: proximo,
          eventos: [
            { tipo: 'amigoPasso', amigo: 'brasa', passo: 0 },
            { tipo: 'amigoFala', amigo: 'brasa', texto: fala },
            { tipo: 'salvar' },
          ],
        };
      }
      if (brasa.etapa === 'atividade') {
        const fala = `${FALAS_AMIGOS.brasa.brasaEmprestada} ${pedidoBrasaTexto(brasa.dados, brasa.passo)}`;
        return {
          estado,
          eventos: [{ tipo: 'amigoFala', amigo: 'brasa', texto: fala }],
        };
      }
    }

    if (acao.tipo === 'atividade' && brasa.etapa === 'atividade') {
      const dados = { ...(brasa.dados ?? {}) };
      const ordem = dados.ordem ?? [0, 2, 4, 6];
      const passo = brasa.passo ?? 0;
      const esperado = ordem[passo] ?? 0;
      const escolhido = acao.alvoIdx;
      const braseiro = BRASEIROS_ALVOS[escolhido];

      if (escolhido === esperado) {
        const acesos = [...new Set([...(dados.acesos ?? []), esperado])];
        const novoPasso = passo + 1;
        const eventos = [{ tipo: 'sopro', poder: 'brasa', alvo: braseiro }];

        if (novoPasso >= ordem.length) {
          let proximo = atualizarRegistroAmigo(estado, 'brasa', {
            etapa: 'amigo',
            passo: ordem.length,
            dados: {
              ...dados,
              acesos: [0, 1, 2, 3, 4, 5, 6, 7],
              brasaEmprestada: false,
              errosPasso: 0,
              brilharBraseiro: -1,
            },
          });
          proximo = concederAmizade(proximo, 'brasa', eventos);
          eventos.push({ tipo: 'amigoFala', amigo: 'brasa', texto: FALAS_AMIGOS.brasa.fim });
          return { estado: proximo, eventos };
        }

        const novosDados = {
          ...dados,
          acesos,
          errosPasso: 0,
          brilharBraseiro: -1,
        };
        const proximo = atualizarRegistroAmigo(estado, 'brasa', {
          etapa: 'atividade',
          passo: novoPasso,
          dados: novosDados,
        });
        eventos.push(
          { tipo: 'amigoPasso', amigo: 'brasa', passo: novoPasso },
          {
            tipo: 'amigoFala',
            amigo: 'brasa',
            texto: `${FALAS_AMIGOS.brasa.acerto} ${pedidoBrasaTexto(novosDados, novoPasso)}`,
          },
          { tipo: 'salvar' },
        );
        return { estado: proximo, eventos };
      }

      // Braseiro errado: nunca acende e nunca volta passo
      const errosPasso = (dados.errosPasso ?? 0) + 1;
      const brilharBraseiro = estado.nivel === 'passeio' && errosPasso >= 2 ? esperado : -1;
      const proximo = atualizarRegistroAmigo(estado, 'brasa', {
        etapa: 'atividade',
        passo,
        dados: { ...dados, errosPasso, brilharBraseiro },
      });
      const rumoEle = rumoPorExtenso(RUMOS[escolhido]);
      const rumoPedido = RUMOS[esperado];
      const falaErro = formatarFala(FALAS_AMIGOS.brasa.erro, {
        rumoEle,
        pedido: rumoPorExtenso(rumoPedido),
        dica: FALAS_AMIGOS.dicasRumoBrasa[rumoPedido] ?? 'na direção da bússola',
      });
      return {
        estado: proximo,
        eventos: [{ tipo: 'amigoFala', amigo: 'brasa', texto: falaErro }],
      };
    }
  }

  return { estado, eventos: [] };
}

/** Atualiza as máquinas de estado dos amigos a cada quadro (`dt` em segundos). */
export function atualizarAmigos(estado, dt = 0, contexto = {}) {
  const faseAtual = contexto.faseAtual ?? FASE_ATIVA;
  if (!faseAtiva('C', faseAtual) || estado?.etapa !== 'jogando') {
    return { estado, eventos: [] };
  }
  if ((estado?.dragao?.idade ?? 'filhote') === 'filhote') {
    return { estado, eventos: [] };
  }

  let proximo = estado;
  const eventos = [];
  const dtLimpo = Math.max(0, dt);

  // ---------------- Dragão-folha: esconde-esconde (1.10.1) ----------------
  const folha = obterEstadoAmigo(proximo, 'folha');
  if (folha.etapa === 'escondido' || folha.etapa === 'atividade') {
    const dados = { ...folha.dados };
    let mudou = false;

    if ((dados.tempoVoo ?? 0) > 0) {
      dados.tempoVoo = Math.max(0, dados.tempoVoo - dtLimpo);
      mudou = true;
    } else {
      if (folha.etapa === 'atividade' && proximo.nivel === 'passeio') {
        dados.tempoProcurando = (dados.tempoProcurando ?? 0) + dtLimpo;
        if (dados.tempoProcurando >= 60 && !dados.brilharDica) {
          dados.brilharDica = true;
        }
        mudou = true;
      }

      const posDragao = proximo.posicao;
      const idxAtual = Math.max(0, Math.min(ESCONDERIJOS_FOLHA.length - 1, dados.esconderijoAtual ?? 0));
      const posFolha = noChaoPonto(ESCONDERIJOS_FOLHA[idxAtual].x, ESCONDERIJOS_FOLHA[idxAtual].z);
      const distHoriz = Math.hypot(posDragao.x - posFolha.x, posDragao.z - posFolha.z);
      const distVert = Math.abs(posDragao.y - posFolha.y);

      if (
        distHoriz <= 8
        && distVert <= 7
        && estaNaMiraAmigo(posDragao, contexto.posCamera, contexto.dirCamera, posFolha, posDragao.direcao)
      ) {
        const rodadasTotal = proximo.nivel === 'passeio' ? 2 : 3;
        if (folha.etapa === 'escondido') {
          const proxIdx = sortearProximoEsconderijoFolha(proximo, idxAtual, 0);
          const posDestino = noChaoPonto(ESCONDERIJOS_FOLHA[proxIdx].x, ESCONDERIJOS_FOLHA[proxIdx].z);
          const textoRodada = textoNovaRodadaFolha(proxIdx, proximo.nivel);
          proximo = atualizarRegistroAmigo(proximo, 'folha', {
            etapa: 'atividade',
            passo: 0,
            dados: {
              esconderijoAtual: proxIdx,
              rodadasTotal,
              tempoVoo: DURACAO_VOO_FOLHA,
              vooDe: posFolha,
              vooPara: posDestino,
              tempoProcurando: 0,
              brilharDica: false,
            },
          });
          eventos.push(
            { tipo: 'amigoPasso', amigo: 'folha', passo: 0 },
            { tipo: 'amigoVoar', amigo: 'folha', de: posFolha, para: posDestino },
            { tipo: 'amigoFala', amigo: 'folha', texto: `${FALAS_AMIGOS.folha.encontro} ${textoRodada}` },
            { tipo: 'salvar' },
          );
          mudou = false;
        } else {
          const novoPasso = (folha.passo ?? 0) + 1;
          const total = dados.rodadasTotal ?? rodadasTotal;
          if (novoPasso >= total) {
            proximo = atualizarRegistroAmigo(proximo, 'folha', {
              etapa: 'amigo',
              passo: total,
              dados: {
                ...dados,
                tempoVoo: 0,
                tempoProcurando: 0,
                brilharDica: false,
              },
            });
            proximo = concederAmizade(proximo, 'folha', eventos);
            eventos.push({
              tipo: 'amigoFala',
              amigo: 'folha',
              texto: FALAS_AMIGOS.folha.fim,
            });
            mudou = false;
          } else {
            const proxIdx = sortearProximoEsconderijoFolha(proximo, idxAtual, novoPasso);
            const posDestino = noChaoPonto(ESCONDERIJOS_FOLHA[proxIdx].x, ESCONDERIJOS_FOLHA[proxIdx].z);
            const textoRodada = textoNovaRodadaFolha(proxIdx, proximo.nivel);
            proximo = atualizarRegistroAmigo(proximo, 'folha', {
              etapa: 'atividade',
              passo: novoPasso,
              dados: {
                esconderijoAtual: proxIdx,
                rodadasTotal: total,
                tempoVoo: DURACAO_VOO_FOLHA,
                vooDe: posFolha,
                vooPara: posDestino,
                tempoProcurando: 0,
                brilharDica: false,
              },
            });
            eventos.push(
              { tipo: 'amigoPasso', amigo: 'folha', passo: novoPasso },
              { tipo: 'amigoVoar', amigo: 'folha', de: posFolha, para: posDestino },
              { tipo: 'amigoFala', amigo: 'folha', texto: `${FALAS_AMIGOS.folha.achadoDeNovo} ${textoRodada}` },
              { tipo: 'salvar' },
            );
            mudou = false;
          }
        }
      }
    }

    if (mudou) {
      proximo = atualizarRegistroAmigo(proximo, 'folha', {
        etapa: folha.etapa,
        passo: folha.passo,
        dados,
      });
    }
  }

  return { estado: proximo, eventos };
}

/** Se houver uma atividade de amizade em curso, devolve a pista ativa para o HUD e o mapa. */
export function pistaDaAtividade(estado, nivel = estado?.nivel ?? 'aventura') {
  const nv = ['passeio', 'aventura', 'desafio'].includes(nivel) ? nivel : 'aventura';
  const folha = obterEstadoAmigo(estado, 'folha');
  if (folha.etapa === 'atividade') {
    const idx = Math.max(0, Math.min(ESCONDERIJOS_FOLHA.length - 1, folha.dados?.esconderijoAtual ?? 0));
    const alvo = noChaoPonto(ESCONDERIJOS_FOLHA[idx].x, ESCONDERIJOS_FOLHA[idx].z);
    const quad = quadradoDe(alvo.x, alvo.z);
    const marco = escolherMarcoFolha(alvo);
    const rumo = rumoPorExtenso(rumoEntrePontos(marco, alvo));
    return {
      id: 'atividade-folha',
      texto: textoNovaRodadaFolha(idx, nv),
      guia: nv === 'passeio' ? { x: alvo.x, y: alvo.y + 4, z: alvo.z } : null,
      quadrado: nv === 'desafio' ? null : quad,
      rumo,
      marco: nv === 'desafio' ? null : { x: alvo.x, z: alvo.z, figura: 'dragao', rotulo: `${quad} ?` },
    };
  }
  const brasa = obterEstadoAmigo(estado, 'brasa');
  if (brasa.etapa === 'atividade') {
    const idx = brasa.dados?.ordem?.[brasa.passo ?? 0] ?? 0;
    const alvo = BRASEIROS_ALVOS[idx] ?? BRASEIROS_ALVOS[0];
    return {
      id: 'atividade-brasa',
      texto: pedidoBrasaTexto(brasa.dados, brasa.passo ?? 0),
      guia: nv === 'passeio' ? { x: alvo.x, y: alvo.y + 3, z: alvo.z } : null,
      quadrado: nv === 'desafio' ? null : 'D3',
      rumo: rumoPorExtenso(RUMOS[idx]),
      marco: nv === 'desafio' ? null : { x: CENTRO_BRASEIROS.x, z: CENTRO_BRASEIROS.z, figura: 'fogo', rotulo: 'D3 ?' },
    };
  }
  return null;
}

/** Retorna verdadeiro quando o dragão está segurando um bloco de gelo (Etapa C3). */
export function estaCarregandoBloco(_estado) {
  return false;
}

export { RUMOS };

// alem-passos.js — os `?passo=n1.*` de teste (PURO; só entra no `npm run dev`, nunca no site publicado).

import { alem } from './alem-ponte.js';
import { criarEstadoAlem } from './alem-base.js';
import { folhaDe } from './folhas.js';
import { LUGARES, alturaDoTerreno, definirIlhasExtras, ilhasExtras } from './mundo.js';
import { acordarNoNinho } from './salvar.js';

const rumo = (de, para) => ((Math.atan2(para.x - de.x, -(para.z - de.z)) * 180) / Math.PI + 360) % 360;
const CORUJA = LUGARES.find(l => l.id === 'casa-da-coruja');

/** Onde ela está e em que etapa a história está. Sem `y`, é no chão. */
const PASSOS = {
  chamado: () => {
    const p = { x: CORUJA.x - 5.5, z: CORUJA.z - 15 };
    return { etapa: 'chamado', ...p, direcao: rumo(p, CORUJA) };
  },
  passagem: () => ({ etapa: 'passagem', x: 548, z: 40, y: 30, direcao: 92 }),
  chegada: () => ({ etapa: 'acampamento', x: 950, z: -22, y: 27, direcao: 84 }),
  acampamento: ({ PECAS_DO_ACAMPAMENTO: L }) => ({
    etapa: 'acampamento', x: L.pouso.x, z: L.pouso.z, direcao: rumo(L.pouso, L.fogueira),
  }),
  mesa: ({ PECAS_DO_ACAMPAMENTO: L }) => ({ etapa: 'mesa', x: L.mesa.x - 0.6, z: L.mesa.z + 4.4, direcao: 0 }),
  pegadas: ({ LUGARES_DA_MESA }) => ({
    etapa: 'pegadas', x: 1104, z: 20, y: 30, direcao: 90, mesa: LUGARES_DA_MESA.map(l => l.id),
  }),
  'n2.amigo': ({ LUGARES_DA_MESA, PECAS_DO_ACAMPAMENTO: A }) => ({
    etapa: 'pegadas', x: A.pouso.x, z: A.pouso.z, direcao: 90, mesa: LUGARES_DA_MESA.map(l => l.id),
    ilhas: { pegadas: { etapa: 'amigo', feitos: [], dados: {} } },
  }),
  'n2.trilhas': ({ LUGARES_DA_MESA, LUGARES_PEGADAS: P }) => ({
    etapa: 'pegadas', x: P.trilhaFina.x - 4, z: P.trilhaFina.z + 4, direcao: 45, mesa: LUGARES_DA_MESA.map(l => l.id),
    ilhas: { pegadas: { etapa: 'trilhas', feitos: [], dados: {} } },
  }),
  'n2.filhote': ({ LUGARES_DA_MESA, LUGARES_PEGADAS: P }) => ({
    etapa: 'pegadas', x: P.filhote.x - 5, z: P.filhote.z + 4, direcao: 65, mesa: LUGARES_DA_MESA.map(l => l.id),
    ilhas: { pegadas: { etapa: 'filhote', feitos: ['fina', 'gordinha', 'redonda'], dados: {} } },
  }),
  'n2.fujao': ({ LUGARES_DA_MESA, LUGARES_PEGADAS: P }) => ({
    etapa: 'pegadas', x: P.moita.x - 5, z: P.moita.z + 4, direcao: 60, mesa: LUGARES_DA_MESA.map(l => l.id),
    ilhas: { pegadas: { etapa: 'fujao', feitos: ['fina', 'gordinha', 'redonda', 'filhote'], dados: {} } },
  }),
  'n2.farol': ({ LUGARES_DA_MESA, LUGARES_PEGADAS: P }) => ({
    etapa: 'pegadas', x: P.farol.x - 9, z: P.farol.z + 5, direcao: 65, mesa: LUGARES_DA_MESA.map(l => l.id),
    ilhas: { pegadas: { etapa: 'farol', feitos: ['fina', 'gordinha', 'redonda', 'filhote'], dados: {} } },
  }),
  'n2.pegadona': ({ LUGARES_DA_MESA, LUGARES_PEGADAS: P }) => ({
    etapa: 'pegadas', x: P.pegadona.x - 5, z: P.pegadona.z + 5, direcao: 45, mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: { pegadas: { etapa: 'pegadona', feitos: ['fina', 'gordinha', 'redonda', 'filhote'], dados: {} } },
  }),
  'n2.fim': ({ LUGARES_DA_MESA, LUGARES_PEGADAS: P }) => ({
    etapa: 'duas-ilhas', x: P.farol.x - 20, z: P.farol.z + 30, y: 36, direcao: 45, mesa: LUGARES_DA_MESA.filter(l => !l.etapaMesa).map(l => l.id),
    farois: ['pegadas'],
    ilhas: { pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} } },
  }),
  'n3.mapa': ({ LUGARES_DA_MESA, PECAS_DO_ACAMPAMENTO: A }) => ({
    etapa: 'duas-ilhas', x: A.mesa.x - 0.6, z: A.mesa.z + 4.4, direcao: 0,
    mesa: LUGARES_DA_MESA.filter(l => !l.etapaMesa).map(l => l.id),
    farois: ['pegadas'],
    ilhas: { pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} } },
  }),
  'n3.amigo': ({ LUGARES_DA_MESA, PECAS_DO_ACAMPAMENTO: A }) => ({
    etapa: 'duas-ilhas', x: A.amigoNuvem.x - 4, z: A.amigoNuvem.z + 3, direcao: 65,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'amigo', feitos: [], dados: {} },
    },
    daVez: 'jardim',
  }),
  'n3.danca': ({ LUGARES_DA_MESA, LUGARES_JARDIM: J }) => ({
    etapa: 'duas-ilhas', x: J.colmeia.x - 6, z: J.colmeia.z + 5, direcao: 45,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'danca', feitos: [], dados: {} },
    },
    daVez: 'jardim',
  }),
  'n3.polen': ({ LUGARES_DA_MESA, LUGARES_JARDIM: J }) => ({
    etapa: 'duas-ilhas', x: J.posto.x + 8, z: J.posto.z + 6, direcao: 315,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'polen', feitos: ['flor-1', 'flor-2', 'flor-3'], dados: { polen: 'rosa' } },
    },
    daVez: 'jardim',
  }),
  'n3.noite': ({ LUGARES_DA_MESA, LUGARES_JARDIM: J }) => ({
    etapa: 'duas-ilhas', x: J.florDaNoite.x - 6, z: J.florDaNoite.z + 6, direcao: 45,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'noite', feitos: ['flor-1', 'flor-2', 'flor-3', 'botao-1', 'botao-2', 'botao-3', 'botao-4'], dados: {} },
    },
    daVez: 'jardim',
  }),
  'n3.frutos': ({ LUGARES_DA_MESA, PECAS_DO_ACAMPAMENTO: A }) => ({
    etapa: 'duas-ilhas', x: A.pouso.x, z: A.pouso.z, direcao: 45,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'frutos', feitos: ['flor-1', 'flor-2', 'flor-3', 'flor-da-noite'], dados: {} },
    },
    daVez: 'jardim',
  }),
  'n3.fujao': ({ LUGARES_DA_MESA, LUGARES_JARDIM: J }) => ({
    etapa: 'duas-ilhas', x: J.moita.x - 4, z: J.moita.z + 4, direcao: 45,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'fujao', feitos: ['flor-1', 'flor-2', 'flor-3', 'flor-da-noite', 'frutos'], dados: { jardimAberto: true } },
    },
    daVez: 'jardim',
  }),
  'n3.farol': ({ LUGARES_DA_MESA, LUGARES_JARDIM: J }) => ({
    etapa: 'duas-ilhas', x: J.farol.x - 8, z: J.farol.z + 5, direcao: 65,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'farol', feitos: ['flor-1', 'flor-2', 'flor-3', 'flor-da-noite', 'frutos'], dados: { jardimAberto: true } },
    },
    daVez: 'jardim',
  }),
  'n3.rabo': ({ LUGARES_DA_MESA, LUGARES_JARDIM: J }) => ({
    etapa: 'duas-ilhas', x: J.rabo.x - 10, z: J.rabo.z + 25, y: 42, direcao: 25,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas', 'jardim'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'rabo', feitos: ['flor-1', 'flor-2', 'flor-3', 'flor-da-noite', 'frutos'], dados: { jardimAberto: true } },
    },
    daVez: 'jardim',
  }),
  'n3.fim': ({ LUGARES_DA_MESA, LUGARES_JARDIM: J }) => ({
    etapa: 'duas-ilhas', x: J.farol.x - 24, z: J.farol.z + 34, y: 38, direcao: 45,
    mesa: LUGARES_DA_MESA.map(l => l.id),
    farois: ['pegadas', 'jardim'],
    ilhas: {
      pegadas: { etapa: 'fim', feitos: ['fina', 'gordinha', 'redonda', 'filhote', 'pegadona'], dados: {} },
      jardim: { etapa: 'fim', feitos: ['flor-1', 'flor-2', 'flor-3', 'flor-da-noite', 'frutos', 'rabo'], dados: { jardimAberto: true } },
    },
    daVez: 'jardim',
  }),
};

/**
 * Põe `estado` (o mundo do fim da Parte 3) no passo pedido, com as ilhas prontas da folha 2 na lista quando o passo é
 * lá. Sem o pedaço novo, ela abre no Ninho (V13). `em` troca só a posição.
 */
export function aplicarPassoDoAlem(estado, nome, { em = null, direcao = null } = {}) {
  const pedaco = alem();
  if (!pedaco?.ilhaDasPegadas) return acordarNoNinho(estado);
  const { etapa, mesa = [], farois = [], ilhas = {}, daVez = null, ...lugar } = (PASSOS[nome] ?? PASSOS.chegada)(pedaco);
  const p = { ...lugar, ...(em ? { x: em.x, z: em.z, y: em.y } : {}), ...(direcao === null ? {} : { direcao }) };
  if (folhaDe(p.x) === 2) {
    const prontas = pedaco.ilhasDoAlemProntas?.() ?? [pedaco.ilhaDasPegadas()];
    definirIlhasExtras([...ilhasExtras().filter(i => i.id !== 'pegadas' && i.id !== 'jardim'), ...prontas]);
  }
  const voando = p.y !== undefined;
  const dia = estado.relogio.dia;
  return {
    ...estado,
    companhia: null,
    posicao: {
      ...estado.posicao,
      ...p,
      y: p.y ?? Math.max(0, alturaDoTerreno(p.x, p.z)),
      direcao: p.direcao,
      modo: voando ? 'voo' : 'chao',
    },
    alem: {
      ...criarEstadoAlem(),
      aberta: true,
      diaAbre: dia,
      dia,
      etapa,
      mesa,
      farois,
      ilhas,
      daVez: daVez ?? Object.keys(ilhas)[0] ?? null,
    },
  };
}

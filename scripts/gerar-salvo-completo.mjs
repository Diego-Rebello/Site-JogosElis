// Gera fixtures determinísticas de mundo v1 completo (100 estrelas) e com 91 estrelas (sem as 9 da Elis).
// Uso: node scripts/gerar-salvo-completo.mjs

import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LUGARES, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { ENTRADAS_ORIGINAIS, MIRANTES_IDS, PODERES_IDS } from '../Games/ilhas-dos-dragoes/ilha-nova.js';
import { ENFEITES, ESTRELAS_DO_MUNDO, enfeitesDesbloqueados } from '../Games/ilhas-dos-dragoes/estrelas.js';
import { SEGREDOS_DADOS } from '../Games/ilhas-dos-dragoes/segredos.js';
import { AMIGOS_IDS } from '../Games/ilhas-dos-dragoes/amigos.js';
import { BYTES_NEVOA, paraBase64 } from '../Games/ilhas-dos-dragoes/mapa.js';
import { CORES_PADRAO } from '../Games/ilhas-dos-dragoes/jogo.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FALTAM_ELIS = new Set([13, 82, 83, 84, 85, 86, 96, 97, 99]);

const campo = LUGARES.find(l => l.id === 'campo-de-pouso');
const yCampo = Math.round(Math.max(0, alturaDoTerreno(campo.x, campo.z)) * 100) / 100;

const completo = {
  versao: 1,
  criadoEm: '2026-12-01T12:00:00.000Z',
  nivel: 'desafio',
  dragao: {
    nome: 'TESTE',
    cores: { ...CORES_PADRAO },
    idade: 'adulto',
    enfeites: ENFEITES.map(e => e.id),
    enfeiteUsado: 'coroa-estrelas',
  },
  posicao: {
    x: campo.x,
    y: yCampo,
    z: campo.z,
    direcao: 0,
    modo: 'chao',
  },
  relogio: {
    dia: 20,
    hora: 10,
  },
  caderno: Object.fromEntries(ENTRADAS_ORIGINAIS.map(e => [e.id, { dia: 12, quadrado: 'D6' }])),
  estrelas: ESTRELAS_DO_MUNDO.map(e => e.indice),
  mapa: paraBase64(new Uint8Array(BYTES_NEVOA).fill(255)),
  mirantes: [...MIRANTES_IDS],
  alfinete: null,
  amigos: Object.fromEntries(
    AMIGOS_IDS.map(id => [id, { etapa: 'amigo', passo: 3, dados: {} }]),
  ),
  poderes: [...PODERES_IDS],
  poderEscolhido: 'brasa',
  lua: { fasesAnotadas: [0, 1, 2, 3] },
  segredos: SEGREDOS_DADOS.map(s => s.id),
  festival: true,
  relogioFeito: true,
  progressoTutorial: {
    andou: true,
    decolou: true,
    voou: true,
    pousouNoCampo: true,
    falouCoruja: true,
  },
  tempoDeJogo: 18000,
  estrelasDoPassaporte: 3,
  opcoes: {
    qualidade: 'auto',
    movimentoReduzido: false,
    mostrarTeclas: true,
    som: true,
  },
};

const estrelas91 = completo.estrelas.filter(idx => !FALTAM_ELIS.has(idx));
const com91 = {
  ...completo,
  dragao: {
    ...completo.dragao,
    enfeites: enfeitesDesbloqueados(estrelas91.length),
    enfeiteUsado: 'asas-arco-iris',
  },
  estrelas: estrelas91,
};

const arqCompleto = resolve(RAIZ, 'tests/fixtures/ilhas-salvo-completo-v1.json');
const arq91 = resolve(RAIZ, 'tests/fixtures/ilhas-salvo-91-estrelas-v1.json');
writeFileSync(arqCompleto, `${JSON.stringify(completo, null, 2)}\n`, 'utf8');
writeFileSync(arq91, `${JSON.stringify(com91, null, 2)}\n`, 'utf8');
console.log('Fixtures geradas:', {
  completo: { estrelas: completo.estrelas.length, bytes: Buffer.byteLength(JSON.stringify(completo), 'utf8') },
  noventaEUm: { estrelas: com91.estrelas.length, bytes: Buffer.byteLength(JSON.stringify(com91), 'utf8') },
});

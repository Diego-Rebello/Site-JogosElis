// espalhamento.js — posições determinísticas de árvores, pedras, plantas e corais (PURO).

import {
  ILHAS, LUGARES, RIOS, alturaDoTerreno, criarSorteio, ilhasDaFolha, inclinacao, ruido,
} from './mundo.js';
import { alem } from './alem-ponte.js';
import { expansao } from './expansao-ponte.js';

export const REGRAS = Object.freeze({
  campo: {
    tentativas: 420,
    itens: [
      ['arvore', 0.3],
      ['arvore2', 0.12],
      ['arbusto', 0.18],
      ['arbusto2', 0.1],
      ['rocha', 0.08],
    ],
  },
  floresta: {
    tentativas: 1300,
    itens: [
      ['arvoreF', 0.42],
      ['arvoreF2', 0.2],
      ['pinheiro', 0.12],
      ['cogumelo1', 0.04],
      ['cogumelo2', 0.035],
      ['cogumelo3', 0.03],
      ['arbusto3', 0.08],
    ],
  },
  vulcao: {
    tentativas: 520,
    itens: [
      ['seca', 0.12],
      ['basalto', 0.22],
      ['arvoreV', 0.1],
    ],
  },
  gelo: {
    tentativas: 800,
    itens: [
      ['pinheiroN', 0.38],
      ['espinhos', 0.08],
      ['rochaF', 0.1],
    ],
  },
  recife: {
    tentativas: 500,
    itens: [
      ['palmeira', 0.34],
      ['arbustoR', 0.12],
    ],
  },
  canion: {
    tentativas: 650,
    itens: [
      ['cristalR', 0.035],
      ['cristalL', 0.03],
      ['rochaC', 0.18],
      ['secaC', 0.06],
      ['arvoreC', 0.06],
    ],
  },
});

export const REGRAS_PLANTAS_NOVAS = Object.freeze({
  campo: {
    tentativas: 140,
    itens: [['denteLeao', 0.4]],
  },
  floresta: {
    tentativas: 160,
    itens: [['samambaia', 0.45]],
  },
  vulcao: {
    tentativas: 650,
    itens: [
      ['liquen', 0.36],
      ['musgo', 0.36],
    ],
  },
  gelo: {
    tentativas: 750,
    itens: [
      ['araucaria', 0.35],
      ['edelvais', 0.42],
    ],
  },
  canion: {
    tentativas: 160,
    itens: [['mandacaru', 0.3]],
  },
});

export function pertoDeLugar(x, z, raio = 12) {
  return LUGARES.some(l => Math.hypot(l.x - x, l.z - z) < raio);
}

/** Gera as plantas novas da Etapa B2 com semente própria para não mexer nas posições antigas. */
export function espalharPlantasNovas(ilha) {
  const regra = REGRAS_PLANTAS_NOVAS[ilha.bioma];
  if (!regra) return [];
  const sorteio = criarSorteio(ilha.semente * 13 + 733);
  const lista = [];

  for (let k = 0; k < regra.tentativas; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.96;
    const x = ilha.x + Math.cos(ang) * r;
    const z = ilha.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    const s = inclinacao(x, z);
    let escolha = sorteio();
    if (y < 2.6 || s > 0.75 || pertoDeLugar(x, z, 12)) continue;
    if (ilha.bioma === 'vulcao' && y > 70) continue;

    for (const [tipo, chance] of regra.itens) {
      if (escolha < chance) {
        if (tipo === 'araucaria' && y > 45) break;
        if (tipo === 'edelvais' && (y < 32 || y > 105)) break;
        if (tipo === 'musgo' && y > 32) break;
        lista.push({
          tipo,
          x,
          y: y - 0.15,
          z,
          giro: sorteio() * Math.PI * 2,
          escala: 0.85 + sorteio() * 0.4,
        });
        break;
      }
      escolha -= chance;
    }
  }
  if (ilha.bioma === 'vulcao') lista.push(...musgoDoRiacho());
  return lista;
}

/** Um tapetinho de musgo de cada lado do riacho (B.4: “Monte Brasa, no riacho”). */
function musgoDoRiacho() {
  const { pontos, larguras } = RIOS.riacho;
  const lista = [];
  for (let i = 1; i < pontos.length - 1; i += 1) {
    const [x0, z0] = pontos[i - 1];
    const [x1, z1] = pontos[i + 1];
    const comp = Math.hypot(x1 - x0, z1 - z0);
    const lado = i % 2 === 0 ? 1 : -1;
    const afasta = lado * (larguras[i] + 1);
    const x = pontos[i][0] + (-(z1 - z0) / comp) * afasta;
    const z = pontos[i][1] + ((x1 - x0) / comp) * afasta;
    const y = alturaDoTerreno(x, z);
    if (y < 1) continue;
    lista.push({ tipo: 'musgo', x, y: y - 0.1, z, giro: i * 1.7, escala: 1 + (i % 3) * 0.2 });
  }
  return lista;
}

/** Gera a lista determinística `{ tipo, x, y, z, giro, escala }` para uma ilha. */
export function espalharIlha(ilha) {
  const regra = REGRAS[ilha.bioma];
  if (!regra) return [];
  const sorteio = criarSorteio(ilha.semente * 7 + 101);
  const lista = [];

  for (let k = 0; k < regra.tentativas; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * ilha.raio * 0.98;
    const x = ilha.x + Math.cos(ang) * r;
    const z = ilha.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    const s = inclinacao(x, z);
    let escolha = sorteio();
    if (y < 2.6 || s > 0.75 || pertoDeLugar(x, z, 12)) continue;
    if (ilha.bioma === 'gelo' && y > 75) continue;
    if (ilha.bioma === 'vulcao' && y > 70) continue;
    if (ruido(x / 45, z / 45, ilha.semente) < -0.25 && ilha.bioma !== 'floresta') continue;
    for (const [tipo, chance] of regra.itens) {
      if (escolha < chance) {
        lista.push({
          tipo,
          x,
          y: y - 0.25,
          z,
          giro: sorteio() * Math.PI * 2,
          escala: 0.8 + sorteio() * 0.6,
        });
        break;
      }
      escolha -= chance;
    }
  }
  return [...lista, ...espalharPlantasNovas(ilha)];
}

/** Gera a lista determinística de corais na Lagoa de Cristal (debaixo d'água). */
export function espalharCorais() {
  const lagoa = ILHAS.find(i => i.id === 'lagoa');
  const sorteio = criarSorteio(90001);
  const lista = [];
  for (let k = 0; k < 600; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * lagoa.raio * 1.1;
    const x = lagoa.x + Math.cos(ang) * r;
    const z = lagoa.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    if (y > -0.9 || y < -7) continue;
    const c = Math.floor(sorteio() * 3);
    const tipo = Math.floor(sorteio() * 3);
    lista.push({
      tipo: `coral${c}-${tipo}`,
      x,
      y,
      z,
      giro: sorteio() * 6.28,
      escala: 0.8 + sorteio() * 0.8,
    });
  }
  return lista;
}

/** Gera a lista determinística de algas submersas na Lagoa de Cristal (Etapa B2). */
export function espalharAlgas() {
  const lagoa = ILHAS.find(i => i.id === 'lagoa');
  const sorteio = criarSorteio(90017);
  const lista = [];
  for (let k = 0; k < 220; k += 1) {
    const ang = sorteio() * Math.PI * 2;
    const r = Math.sqrt(sorteio()) * lagoa.raio * 1.05;
    const x = lagoa.x + Math.cos(ang) * r;
    const z = lagoa.z + Math.sin(ang) * r;
    const y = alturaDoTerreno(x, z);
    if (y > -1.5 || y < -6.5) continue;
    lista.push({
      tipo: 'alga',
      x,
      y,
      z,
      giro: sorteio() * 6.28,
      escala: 0.8 + sorteio() * 0.6,
    });
  }
  return lista;
}

const TIPO_PLANTA_ILHA = {
  arbusto: i => ['arbusto', 'arbusto2', 'arbusto3'][i % 3],
  arvore: i => ['arvore', 'arvore2', 'arvoreV'][i % 3],
};

const TIPO_MUDA_ILHA = {
  coqueiro: 'palmeira',
  arvore: 'arvore2',
  samambaia: 'samambaia',
};

function espalharIlhaMisteriosa(ilha, mudas = []) {
  const plantas = Array.isArray(ilha.plantas)
    ? ilha.plantas
    : (expansao()?.plantasDaIlha?.(ilha.fase) ?? []);
  const lista = plantas.map((p, i) => ({
    tipo: TIPO_PLANTA_ILHA[p.tipo]?.(i) ?? p.tipo,
    x: p.x,
    y: alturaDoTerreno(p.x, p.z) - 0.1,
    z: p.z,
    giro: i * 1.7,
    escala: p.tipo === 'arvore' ? 0.8 : 1,
  }));
  if (ilha.fase >= 3 && Array.isArray(mudas)) {
    mudas.forEach((m, i) => {
      const tipo = TIPO_MUDA_ILHA[m?.tipo];
      if (!tipo) return;
      lista.push({
        tipo,
        x: m.x,
        y: alturaDoTerreno(m.x, m.z) - 0.1,
        z: m.z,
        giro: i * 2.1,
        escala: tipo === 'arvore2' ? 0.8 : 1,
      });
    });
  }
  return lista;
}

/**
 * A vegetação da Ilha das Pegadas (calibrada para o orçamento de 280 mil triângulos na Folha 2).
 * Mantém livres a praia do acampamento, o rio, as 3 trilhas e todos os lugares de missão.
 */
const RECEITA_DAS_PEGADAS = Object.freeze([
  ['samambaia', 1.7, 260, (y, s) => y > 4.6 && s < 0.55],
  ['arvoreF2', 1.5, 65, (y, s) => y > 5.5 && y < 34 && s < 0.4],
  ['arvore', 1.8, 45, (y, s) => y > 5.5 && y < 34 && s < 0.4],
  ['palmeira', 1.25, 24, (y, s) => y > 1.4 && y < 4.4 && s < 0.4],
  ['rochaP', 1.6, 42, (y, s) => y > 1 && s > 0.2],
]);

function espalharPegadas(ilha) {
  const mod = alem();
  const A = mod?.ACAMPAMENTO ?? { x: ilha.x, z: ilha.z, plano: 0 };
  const lugares = mod?.LUGARES_PEGADAS ? Object.values(mod.LUGARES_PEGADAS) : [];
  const trilhas = mod?.TRILHAS_PEGADAS ?? [];
  const estaNoRio = mod?.estaNoRio ?? (() => false);
  const sorteio = criarSorteio(60413);
  const lista = [];
  for (const [tipo, tamanho, quantos, serve] of RECEITA_DAS_PEGADAS) {
    let postos = 0;
    for (let k = 0; k < 9000 && postos < quantos; k += 1) {
      const ang = sorteio() * Math.PI * 2;
      const r = Math.sqrt(sorteio()) * (ilha.raio - 1);
      const x = ilha.x + Math.cos(ang) * r;
      const z = ilha.z + Math.sin(ang) * r;
      // Praia do acampamento, centro do farol, rio e todos os lugares de missão ficam livres
      if (Math.hypot(x - A.x, z - A.z) < A.plano + 5 || (x < A.x && Math.abs(z - A.z) < 30)) continue;
      if (Math.hypot(x - ilha.x, z - ilha.z) < 12) continue;
      if (estaNoRio(x, z, 4)) continue;
      const pertoMissao = lugares.some(l => Math.hypot(x - l.x, z - l.z) < Math.max(8, (l.raio ?? 6) + 2));
      if (pertoMissao) continue;
      const pertoTrilha = trilhas.some(t => Math.hypot(x - t.fim.x, z - t.fim.z) < 8 || Math.hypot(x - t.dono.x, z - t.dono.z) < 8);
      if (pertoTrilha) continue;
      const y = alturaDoTerreno(x, z);
      if (y < 1.2 || !serve(y, inclinacao(x, z))) continue;
      const escala = tamanho * (0.75 + sorteio() * 0.6);
      lista.push({ tipo, x, y: y - 0.15, z, giro: sorteio() * 6.28, escala });
      postos += 1;
    }
  }
  return lista;
}

function espalharJardim(ilha) {
  const mod = alem();
  const flores = mod?.FLORES_DO_JARDIM ?? [];
  const lugares = mod?.LUGARES_JARDIM ? Object.values(mod.LUGARES_JARDIM) : [];
  const distRabo = mod?.distanciaAoRabo ?? (() => Infinity);
  const sorteio = criarSorteio(92477);
  const lista = [];
  const receita = [
    ['samambaia', 1.4, 50, (y, s) => y > 3.2 && s < 0.45],
    ['rochaP', 1.35, 16, (y, s) => y > 1.8 && y < 12 && s > 0.12],
  ];
  for (const [tipo, tamanho, quantos, serve] of receita) {
    let postos = 0;
    for (let k = 0; k < 2500 && postos < quantos; k += 1) {
      const ang = sorteio() * Math.PI * 2;
      const r = Math.sqrt(sorteio()) * (ilha.raio - 2);
      const x = ilha.x + Math.cos(ang) * r;
      const z = ilha.z + Math.sin(ang) * r;
      if (lugares.some(l => Math.hypot(x - l.x, z - l.z) < Math.max(10, (l.raio ?? 6) + 2))) continue;
      if (flores.some(f => Math.hypot(x - f.x, z - f.z) < 6.5)) continue;
      if (distRabo(x, z) < 10) continue;
      const y = alturaDoTerreno(x, z);
      if (y < 1.2 || !serve(y, inclinacao(x, z))) continue;
      lista.push({ tipo, x, y: y - 0.15, z, giro: sorteio() * 6.28, escala: tamanho * (0.75 + sorteio() * 0.5) });
      postos += 1;
    }
  }
  return lista;
}

function espalharAzul(ilha) {
  const mod = alem();
  const lugares = mod?.LUGARES_AZUL ? Object.values(mod.LUGARES_AZUL) : [];
  const poco = mod?.POCO_AZUL ?? { x: ilha.x + 30, z: ilha.z + 48, raio: 45 };
  const sorteio = criarSorteio(77351);
  const lista = [];
  const receita = [
    ['palmeira', 1.1, 14, (y, s) => y > 1.8 && s < 0.35],
    ['rochaP', 1.2, 10, (y, s) => y > 1.4 && s > 0.12],
  ];
  for (const [tipo, tamanho, quantos, serve] of receita) {
    let postos = 0;
    for (let k = 0; k < 1800 && postos < quantos; k += 1) {
      const ang = sorteio() * Math.PI * 2;
      const r = 105 + sorteio() * 52;
      const x = ilha.x + Math.cos(ang) * r;
      const z = ilha.z + Math.sin(ang) * r;
      if (Math.hypot(x - poco.x, z - poco.z) < poco.raio + 14) continue;
      if (lugares.some(l => Math.hypot(x - l.x, z - l.z) < Math.max(10, (l.raio ?? 6) + 2))) continue;
      const y = alturaDoTerreno(x, z);
      if (y < 1.2 || !serve(y, inclinacao(x, z))) continue;
      lista.push({ tipo, x, y: y - 0.15, z, giro: sorteio() * 6.28, escala: tamanho * (0.8 + sorteio() * 0.4) });
      postos += 1;
    }
  }
  return lista;
}

const ESPALHAR_PROPRIO = {
  misteriosa: espalharIlhaMisteriosa,
  pegadas: espalharPegadas,
  jardim: espalharJardim,
  azul: espalharAzul,
};

/** Espalhamento completo de uma folha: `{ porIlha, corais, algas }`. */
export function espalharMundo(mudas = [], folha = 1) {
  const porIlha = {};
  for (const ilha of ilhasDaFolha(folha)) {
    porIlha[ilha.id] = (ESPALHAR_PROPRIO[ilha.id] ?? espalharIlha)(ilha, mudas);
  }
  if (folha !== 1) return { porIlha, corais: [], algas: [] };
  return { porIlha, corais: espalharCorais(), algas: espalharAlgas() };
}

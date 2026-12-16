import { describe, expect, it } from 'vitest';
import {
  MAPA,
  NO_GARAGEM,
  NO_LARGADA,
  caminhoMaisCurto,
  obterNo,
  retanguloDaConstrucao,
} from '../rael/passeio-na-cidade/mapa.js';
import {
  AREAS,
  DEFINICAO_CIDADE_GRANDE,
  areaNoPonto,
  obterMapaGrande,
} from '../rael/passeio-na-cidade/bairros.js';
import { RAIO_CARRO, criarMundoDeColisao, resolverColisao } from '../rael/passeio-na-cidade/colisao.js';
import { criarEstadoDirecao, passoDaDirecao, superficieNoPonto } from '../rael/passeio-na-cidade/direcao.js';
import { montarPasseio, numerosDeCasa } from '../rael/passeio-na-cidade/missoes.js';
import { numeroPorExtenso } from '../rael/passeio-na-cidade/missoes/registro.js';
import { distanciaPelaRota, geradorComSemente, sortearLugar } from '../rael/passeio-na-cidade/sorteio.js';
import { CASAS_DOS_VEICULOS, MARCOS } from '../rael/passeio-na-cidade/bairros-conteudo.js';

const GRANDE = obterMapaGrande();
const semAresta = lista => lista.map(({ aresta: _a, quadra: _q, ...resto }) => resto);

function sobrepoe(a, b, folga = 0) {
  return a.x0 < b.x1 - folga && a.x1 > b.x0 + folga && a.z0 < b.z1 - folga && a.z1 > b.z0 + folga;
}

/** Faixas de asfalto (eixo ± meia rua) ao norte do rio e as ruas do sul. */
function faixasDeRua(mapa) {
  const m = mapa.meiaRua;
  const lim = mapa.limites;
  return [
    ...mapa.ruasX.map(x => ({ x0: x - m, x1: x + m, z0: lim.zMin, z1: mapa.rio.norte })),
    ...mapa.ruasZ.map(z => ({ x0: lim.xMin, x1: lim.xMax, z0: z - m, z1: z + m })),
    ...mapa.ruasSul.map(r => (r.x !== undefined
      ? { x0: r.x - m, x1: r.x + m, z0: r.z0, z1: r.z1 + 3.6 }
      : { x0: r.x0 - 3.6, x1: r.x1 + 3.6, z0: r.z - m, z1: r.z + m })),
  ];
}

function dirigir(mapa, inicio, entrada, segundos, contexto = {}) {
  let est = criarEstadoDirecao(mapa, inicio);
  let bateu = false;
  for (let i = 0; i < Math.round(segundos / 0.05); i += 1) {
    const res = passoDaDirecao(est, entrada, 0.05, { mapa, nivel: 'longo', ...contexto });
    est = res.estado;
    if (res.eventos.some(e => e.tipo === 'batida' || e === 'batida' || e?.tipo === 'boing')) bateu = true;
  }
  return { estado: est, bateu };
}

describe('Cidade Grande — mapa 3 × 3 (P20, Etapa C1)', () => {
  it('tem as 9 áreas sem buraco nem sobreposição, cobrindo o mapa inteiro', () => {
    expect(AREAS.map(a => a.id)).toEqual([
      'centro', 'vila', 'porto', 'centroAlto', 'feira', 'sitio', 'aeroporto', 'parque', 'praia',
    ]);
    const lim = GRANDE.limites;
    expect([lim.xMin, lim.xMax, lim.zMin, lim.zMax]).toEqual([-132, 132, -132, 70]);
    for (let x = lim.xMin + 1.5; x < lim.xMax; x += 7) {
      for (let z = lim.zMin + 1.5; z < lim.zMax; z += 7) {
        if (z > GRANDE.rio.norte && z < GRANDE.rio.sul) continue;
        const dentro = AREAS.filter(a => x >= a.ret.x0 && x <= a.ret.x1 && z >= a.ret.z0 && z <= a.ret.z1);
        expect(dentro.length, `(${x}, ${z})`).toBe(1);
      }
    }
    expect(areaNoPonto(0, -7.5)?.id).toBe('centro');
    expect(areaNoPonto(-100, -100)?.id).toBe('feira');
    expect(areaNoPonto(100, 50)?.id).toBe('praia');
  });

  it('mantém o Centro de hoje sem mudar nenhuma coordenada', () => {
    const doCentro = GRANDE.construcoes.filter(c => c.x > -44.5 && c.x < 44.5 && c.z > -44.5 && c.z < 12);
    expect(doCentro).toEqual(MAPA.construcoes);
    for (const campo of ['lojas', 'pontos', 'pocas', 'estrelas']) {
      expect(semAresta(GRANDE[campo]), campo).toEqual(semAresta(MAPA[campo]));
    }
    // Os alvos de hoje continuam iguais; a cidade grande só acrescenta as casas 6–10 (C2).
    const deHoje = new Set(MAPA.alvos.map(a => a.id));
    expect(semAresta(GRANDE.alvos.filter(a => deHoje.has(a.id)))).toEqual(semAresta(MAPA.alvos));
    expect(GRANDE.alvos.filter(a => !deHoje.has(a.id)).map(a => a.id))
      .toEqual(['casa-6', 'casa-7', 'casa-8', 'casa-9', 'casa-10']);
    expect(GRANDE.hospital.x).toBe(MAPA.hospital.x);
    expect(GRANDE.lavaRapido).toEqual(MAPA.lavaRapido);
    for (const chave of ['carroInicial', 'semaforo', 'ponte', 'alavanca', 'portao', 'chave', 'garagem', 'rio']) {
      expect(GRANDE[chave], chave).toEqual(MAPA[chave]);
    }
    expect(GRANDE.parque).toEqual(MAPA.parque);
    // Os nós do Centro continuam com o mesmo nome e lugar (os de ponta viraram cruzamento).
    for (const id of ['x-22z-22', 'x0z0', 'x22z0', NO_LARGADA, 'ponteNorte', 'ponteSul', 'parque', NO_GARAGEM]) {
      expect(obterNo(id, GRANDE), id).toEqual(obterNo(id, MAPA));
    }
  });

  it('tem grafo conexo e ortogonal, com as duas pontes fixas e a levadiça', () => {
    const ids = Object.keys(GRANDE.nos);
    for (const aresta of GRANDE.arestas) {
      const a = obterNo(aresta.de, GRANDE);
      const b = obterNo(aresta.para, GRANDE);
      expect((a.x === b.x) !== (a.z === b.z), `${aresta.de}-${aresta.para}`).toBe(true);
    }
    for (const id of ids) expect(caminhoMaisCurto(NO_LARGADA, id, { mapa: GRANDE }), id).not.toBeNull();
    const pontesFixas = GRANDE.arestas.filter(a => a.ponteFixa).map(a => `${a.de}|${a.para}`);
    expect(pontesFixas).toEqual(['x-90z0|x-90z30', 'x90z0|x90z30']);
    // Aeroportinho e praia ficam do outro lado do rio, mas sem passar pela levadiça.
    expect(caminhoMaisCurto(NO_LARGADA, 'x-126z30', { mapa: GRANDE, bloquearPonte: true })).not.toBeNull();
    expect(caminhoMaisCurto(NO_LARGADA, 'x126z30', { mapa: GRANDE, bloquearPonte: true })).not.toBeNull();
    // O Parque do Dino continua com uma entrada só: ponte levadiça e portão.
    expect(caminhoMaisCurto(NO_LARGADA, NO_GARAGEM, { mapa: GRANDE, bloquearPonte: true })).toBeNull();
    expect(caminhoMaisCurto(NO_LARGADA, NO_GARAGEM, { mapa: GRANDE, bloquearPortao: true })).toBeNull();
  });

  it('põe cavalete em toda ponta sem saída e os esconderijos do bandido em pontas que existem', () => {
    const vizinhos = id => GRANDE.arestas.filter(a => a.de === id || a.para === id).length;
    const pontas = Object.keys(GRANDE.nos).filter(id => id !== NO_GARAGEM && vizinhos(id) === 1).sort();
    expect(GRANDE.interdicoes.map(i => i.no).sort()).toEqual(pontas);
    for (const id of GRANDE.esconderijosDoBandido) expect(pontas, id).toContain(id);
    // O cavalete fica no asfalto: depois do nó e antes da beira do mapa ou do rio.
    for (const i of GRANDE.interdicoes) {
      expect(superficieNoPonto(i.x, i.z, GRANDE), i.id).toBe('rua');
    }
  });

  it('não deixa construção nenhuma em cima de rua, rio ou lago, nem fora do mapa', () => {
    const ruas = faixasDeRua(GRANDE);
    const lim = GRANDE.limites;
    const rio = { x0: lim.xMin, x1: lim.xMax, z0: GRANDE.rio.norte, z1: GRANDE.rio.sul };
    for (const c of GRANDE.construcoes) {
      const r = retanguloDaConstrucao(c);
      const nome = `${c.tipo} (${c.x}, ${c.z})`;
      expect(r.x0, nome).toBeGreaterThanOrEqual(lim.xMin);
      expect(r.x1, nome).toBeLessThanOrEqual(lim.xMax);
      expect(r.z0, nome).toBeGreaterThanOrEqual(lim.zMin);
      expect(r.z1, nome).toBeLessThanOrEqual(lim.zMax);
      for (const rua of ruas) expect(sobrepoe(r, rua, 0.05), `${nome} na rua`).toBe(false);
      // E nada sólido na calçada larga do cais nem fora do lote da quadra (com folga de 1,4 m).
      // Só barcos e o píer ficam na água: inteiros dentro do rio, ou em cima do lago.
      if (c.naAgua) {
        const noRio = r.z0 > GRANDE.rio.norte && r.z1 < GRANDE.rio.sul;
        const noLago = GRANDE.lagos.some(lago => sobrepoe(r, lago));
        expect(noRio || noLago, `${nome} fora da água`).toBe(true);
        expect(c.semColisao, `${nome} na água é sem colisão`).toBe(true);
        continue;
      }
      expect(sobrepoe(r, rio), `${nome} no rio`).toBe(false);
      for (const lago of GRANDE.lagos) expect(sobrepoe(r, lago), `${nome} no lago`).toBe(false);
    }
  });

  it('as pontes fixas são rua e deixam o carro atravessar; fora delas o rio segura', () => {
    const mundo = criarMundoDeColisao(GRANDE);
    for (const x of [-90, 90]) {
      expect(superficieNoPonto(x, 14.5, GRANDE)).toBe('rua');
      // No meio da ponte nada encosta; com a calçadinha, nem no meio de cada faixa.
      expect(resolverColisao(mundo, x, 14.5, RAIO_CARRO).bateu).toBe(false);
      for (const faixa of [-1.1, 1.1]) {
        expect(resolverColisao(mundo, x + faixa, 14.5, RAIO_CARRO).bateu).toBe(false);
        expect(resolverColisao(mundo, x + faixa * 1.25, 14.5, RAIO_CARRO).bateu).toBe(false);
      }
      expect(superficieNoPonto(x + 2.6, 14.5, GRANDE)).toBe('calcada');
      expect(resolverColisao(mundo, x + 8, 12, RAIO_CARRO).bateu).toBe(true);
      // Dirige do cruzamento z = 0 até o cruzamento do sul (z = 30) pela faixa da direita.
      const { estado } = dirigir(GRANDE, { x: x - 1.1, z: 0, rumo: Math.PI }, { frente: true }, 5);
      expect(estado.z).toBeGreaterThan(30);
      expect(Math.abs(estado.x - (x - 1.1))).toBeLessThan(0.6);
    }
    expect(superficieNoPonto(-110, 30, GRANDE)).toBe('rua');
    expect(superficieNoPonto(110, 30, GRANDE)).toBe('rua');
    expect(superficieNoPonto(-110, 40, GRANDE)).toBe('grama');
  });

  it('cerca o Parque do Dino: do aeroportinho ou da praia não se entra nele', () => {
    const mundo = criarMundoDeColisao(GRANDE);
    for (const [x, z] of [[-44, 30], [44, 30], [0, 44]]) {
      expect(resolverColisao(mundo, x, z, RAIO_CARRO).bateu, `(${x}, ${z})`).toBe(true);
    }
    // Dirigindo do aeroportinho para o leste, o carro para na cerca.
    const { estado } = dirigir(GRANDE, { x: -54, z: 36, rumo: -Math.PI / 2 }, { frente: true }, 6);
    expect(estado.x).toBeLessThan(-44 - RAIO_CARRO + 0.05);
    // O lago é sólido.
    expect(resolverColisao(mundo, 100, 60, RAIO_CARRO).bateu).toBe(true);
  });

  it('as estradas do Sítio do Vovô são de terra e contam como rua', () => {
    expect(GRANDE.trechosDeTerra).toHaveLength(1);
    expect(superficieNoPonto(90, -110, GRANDE)).toBe('rua');
    expect(superficieNoPonto(110, -90, GRANDE)).toBe('rua');
  });

  it('a definição é congelada e o mapa é montado uma vez só', () => {
    expect(Object.isFrozen(DEFINICAO_CIDADE_GRANDE)).toBe(true);
    expect(obterMapaGrande()).toBe(GRANDE);
  });
});

describe('Cidade Grande — Vila das Flores e casas 6–10 (P20, Etapa C2)', () => {
  it('põe as casas 6–10 em fila depois da 5, viradas para a rua z = 0, na Vila das Flores', () => {
    const casas = GRANDE.alvos.filter(a => a.tipo === 'casa');
    expect(casas.map(c => c.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const novas = casas.filter(c => c.numero > 5);
    for (const c of novas) {
      expect(areaNoPonto(c.x, c.z)?.id).toBe('vila');
      expect(c.parada).toEqual({ x: c.x, z: 0 });
      expect(obterNo(c.aresta[0], GRANDE)).not.toBeNull();
    }
    // Cada número mais para o oeste que o anterior, como as casas 1–5.
    const xs = casas.map(c => c.x);
    for (let k = 1; k < xs.length; k += 1) expect(xs[k]).toBeLessThan(xs[k - 1]);
  });

  it('pede casas até 5 no curto e até 10 no médio e no longo; na cidade de hoje, como antes', () => {
    expect(numerosDeCasa('curto', GRANDE)).toEqual([1, 2, 3, 4, 5]);
    expect(numerosDeCasa('medio', GRANDE)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(numerosDeCasa('longo', GRANDE)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(numerosDeCasa('curto', MAPA)).toEqual([1, 2, 3]);
    expect(numerosDeCasa('longo', MAPA)).toEqual([1, 2, 3, 4, 5]);
    expect(['seis', 'sete', 'oito', 'nove', 'dez']).toEqual([6, 7, 8, 9, 10].map(numeroPorExtenso));
    const passeios = Array.from({ length: 60 }, (_, k) => montarPasseio('longo', geradorComSemente(k + 1), { mapa: GRANDE }));
    const pedidas = new Set(passeios.flatMap(p => p.missoes.filter(m => m.numero).map(m => m.numero)));
    expect([...pedidas].some(n => n > 5)).toBe(true);
  });

  it('tem escola, posto, mercado e o cata-vento (marco), sem nada sólido na frente das casas', () => {
    const tipos = new Set(GRANDE.construcoes.filter(c => areaNoPonto(c.x, c.z)?.id === 'vila').map(c => c.tipo));
    for (const t of ['escola', 'mercado', 'lojaDoPosto', 'coberturaDoPosto', 'cataVento', 'parquinho']) {
      expect(tipos.has(t), t).toBe(true);
    }
    const mundo = criarMundoDeColisao(GRANDE);
    for (const c of GRANDE.alvos.filter(a => a.tipo === 'casa' && a.numero > 5)) {
      // Faixa da casa (rua z = 0, lado sul) e a calçada na frente dela ficam livres.
      expect(resolverColisao(mundo, c.x, 1.1, RAIO_CARRO).bateu, `casa ${c.numero}`).toBe(false);
    }
    // A cobertura do posto não segura o carro; a lojinha segura.
    expect(resolverColisao(mundo, -101, 7.2, RAIO_CARRO).bateu).toBe(false);
    expect(resolverColisao(mundo, -112, 7.4, RAIO_CARRO).bateu).toBe(true);
  });
});

describe('Cidade Grande — Porto e Fábricas e Centro Alto (P20, Etapa C3)', () => {
  const tiposDaArea = id => new Set(GRANDE.construcoes.filter(c => areaNoPonto(c.x, c.z)?.id === id).map(c => c.tipo));

  it('o Porto tem a usina, o depósito de combustível, a fábrica, os galpões e o cais com guindaste', () => {
    const tipos = tiposDaArea('porto');
    for (const t of ['siloDeConcreto', 'tanqueDeCombustivel', 'fabrica', 'galpao', 'conteineres', 'guindaste']) {
      expect(tipos.has(t), t).toBe(true);
    }
    expect(GRANDE.construcoes.filter(c => c.tipo === 'barco')).toHaveLength(1);
  });

  it('o Centro Alto tem a praça da torre do relógio, quartel, delegacia e o prédio do H', () => {
    const tipos = tiposDaArea('centroAlto');
    for (const t of ['torreDoRelogio', 'chafariz', 'quartel', 'delegacia', 'predioAlto']) {
      expect(tipos.has(t), t).toBe(true);
    }
    // O prédio do H e, desde a E2, o telhado do quartel (os 5 helipontos da D8).
    const comH = GRANDE.construcoes.filter(c => c.heliponto && c.tipo === 'predioAlto');
    expect(comH).toHaveLength(1);
    expect(GRANDE.construcoes.filter(c => c.heliponto).map(c => c.tipo).sort()).toEqual(['predioAlto', 'quartel']);
    expect(areaNoPonto(comH[0].x, comH[0].z)?.id).toBe('centroAlto');
    // É o mais alto da cidade (o helicóptero da Fase E pousa lá).
    const maisAlto = Math.max(...GRANDE.construcoes.filter(c => c.tipo === 'predioAlto').map(c => c.altura));
    expect(comH[0].altura).toBe(maisAlto);
  });

  it('cada marco fica no seu bairro e é a peça mais alta de lá', () => {
    for (const [area, marco] of Object.entries(MARCOS)) {
      expect(areaNoPonto(marco.x, marco.z)?.id, area).toBe(area);
      const peca = GRANDE.construcoes.find(c => c.tipo === marco.tipo && areaNoPonto(c.x, c.z)?.id === area);
      expect(peca, area).toBeTruthy();
      if (area !== 'centroAlto') {
        const outras = GRANDE.construcoes.filter(c => areaNoPonto(c.x, c.z)?.id === area && c !== peca && !c.semOclusao);
        for (const o of outras) expect((o.altura ?? 4.3) <= peca.altura, `${area}: ${o.tipo}`).toBe(true);
      }
    }
  });

  it('a casa de cada veículo tem a frente livre até a rua', () => {
    const mundo = criarMundoDeColisao(GRANDE);
    for (const [veiculo, casa] of Object.entries(CASAS_DOS_VEICULOS)) {
      expect(superficieNoPonto(casa.rua.x, casa.rua.z, GRANDE), veiculo).toBe('rua');
      const passos = 8;
      for (let k = 0; k <= passos; k += 1) {
        const z = casa.z + ((casa.rua.z - casa.z) * k) / passos;
        expect(resolverColisao(mundo, casa.x, z, RAIO_CARRO).bateu, `${veiculo} (${casa.x}, ${z})`).toBe(false);
      }
    }
  });
});

describe('Cidade Grande — Feira, Sítio, Praia e Aeroportinho (P20, Etapa C4)', () => {
  const tipos = area => new Set(GRANDE.construcoes.filter(c => areaNoPonto(c.x, c.z)?.id === area).map(c => c.tipo));

  it('a Feira tem estádio, roda-gigante, barracas e a sorveteria drive-thru', () => {
    const t = tipos('feira');
    for (const tipo of ['estadio', 'rodaGigante', 'barraca', 'sorveteria']) expect(t.has(tipo), tipo).toBe(true);
    // A pista do drive-thru (lado leste da sorveteria) fica livre até a rua z = −90.
    const mundo = criarMundoDeColisao(GRANDE);
    const sorveteria = GRANDE.construcoes.find(c => c.tipo === 'sorveteria');
    const xPista = sorveteria.x + sorveteria.largura / 2 + 2;
    for (let z = sorveteria.z - 4; z <= -90; z += 1) {
      expect(resolverColisao(mundo, xPista, z, RAIO_CARRO).bateu, `pista (${xPista}, ${z})`).toBe(false);
    }
  });

  it('o Sítio tem celeiro, vacas no pasto, plantação, trator, laguinho e galinheiro, sem calçada e com estrada de terra', () => {
    const t = tipos('sitio');
    for (const tipo of ['celeiro', 'vaca', 'cercaDeMadeira', 'plantacao', 'trator', 'laguinho', 'galinheiro', 'casa']) {
      expect(t.has(tipo), tipo).toBe(true);
    }
    const quadrasDoSitio = GRANDE.quadras.filter(q => areaNoPonto((q.lote.x0 + q.lote.x1) / 2, (q.lote.z0 + q.lote.z1) / 2)?.id === 'sitio');
    expect(quadrasDoSitio).toHaveLength(4);
    for (const q of quadrasDoSitio) expect(q.semCalcada, q.chave).toBe(true);
    // As vacas ficam dentro da cerca do pasto.
    const pasto = GRANDE.construcoes.find(c => c.tipo === 'cercaDeMadeira');
    const r = retanguloDaConstrucao(pasto);
    for (const vaca of GRANDE.construcoes.filter(c => c.tipo === 'vaca')) {
      expect(vaca.x > r.x0 + 1 && vaca.x < r.x1 - 1 && vaca.z > r.z0 + 1 && vaca.z < r.z1 - 1).toBe(true);
    }
    // As ruas do Sítio são de terra (e continuam sendo rua para dirigir).
    const [terra] = GRANDE.trechosDeTerra;
    expect(terra.x0 < 90 && terra.z1 > -90).toBe(true);
    expect(superficieNoPonto(90, -110, GRANDE)).toBe('rua');
  });

  it('o Aeroportinho tem pista, torre de controle, terminal, hangar, aviõezinhos e heliponto no chão', () => {
    const t = tipos('aeroporto');
    for (const tipo of ['pista', 'torreDeControle', 'terminal', 'galpao', 'aviao', 'helipontoNoChao', 'biruta']) {
      expect(t.has(tipo), tipo).toBe(true);
    }
    // A pista dá para atravessar dirigindo (é chão), e o terminal fica de frente para a rua z = 30.
    const pista = GRANDE.construcoes.find(c => c.tipo === 'pista');
    expect(pista.semColisao).toBe(true);
    const terminal = GRANDE.construcoes.find(c => c.tipo === 'terminal');
    expect(terminal.rotacaoY).toBeCloseTo(Math.PI);
    expect(retanguloDaConstrucao(terminal).z0 - 30).toBeLessThan(5);
    // Dois H de pouso no chão (E2): o do Aeroportinho e o do gramado do Parque do Dino.
    const noChao = GRANDE.construcoes.filter(c => c.tipo === 'helipontoNoChao');
    expect(noChao.map(c => c.idHeliponto).sort()).toEqual(['heliporto', 'parque']);
    expect(areaNoPonto(noChao.find(c => c.idHeliponto === 'heliporto').x, 40)?.id).toBe('aeroporto');
  });

  it('a Praia do Lago tem areia, farol, píer, quiosque, guarda-sóis, coqueiros e barquinhos no lago', () => {
    const t = tipos('praia');
    for (const tipo of ['farol', 'pier', 'quiosque', 'guardaSol', 'coqueiro', 'barcoAVela']) expect(t.has(tipo), tipo).toBe(true);
    const [lago] = GRANDE.lagos;
    for (const barco of GRANDE.construcoes.filter(c => c.tipo === 'barcoAVela')) {
      expect(barco.x > lago.x0 && barco.x < Math.min(lago.x1, GRANDE.limites.xMax) && barco.z > lago.z0, 'barco no lago').toBe(true);
    }
    // O píer sai da areia e entra no lago.
    const pier = retanguloDaConstrucao(GRANDE.construcoes.find(c => c.tipo === 'pier'));
    expect(pier.z0).toBeLessThan(lago.z0);
    expect(pier.z1).toBeGreaterThan(lago.z0 + 8);
    // A faixa de areia fica entre a rua z = 30 e o lago, sem nada sólido no caminho da beira.
    const mundo = criarMundoDeColisao(GRANDE);
    expect(resolverColisao(mundo, 80, 35.5, RAIO_CARRO).bateu).toBe(false);
  });

  it('cada área ao sul do rio é alcançável pela rua z = 30 e o carro anda pela grama até a beira', () => {
    const mundo = criarMundoDeColisao(GRANDE);
    // Da rua até perto do terminal, do hangar e do quiosque: nada sólido no meio.
    for (const [x, z] of [[-110, 33], [-76, 33], [66, 33], [84, 33]]) {
      expect(resolverColisao(mundo, x, z, RAIO_CARRO).bateu, `(${x}, ${z})`).toBe(false);
    }
  });
});

describe('Cidade Grande — sorteio na cidade toda (P20, Etapa C7)', () => {
  const sorteios = (tipo, vezes, semente = 5) => {
    const sortear = geradorComSemente(semente);
    const lista = [];
    for (let i = 0; i < vezes; i += 1) {
      const lugar = sortearLugar(tipo, { mapa: GRANDE, sortear, origem: GRANDE.carroInicial });
      if (lugar) lista.push(lugar);
    }
    return lista;
  };

  it('balões, buracos, carros sem combustível e incêndios saem em vários bairros', () => {
    for (const tipo of ['balao', 'buraco', 'combustivel', 'incendio']) {
      const lugares = sorteios(tipo, 120);
      expect(lugares.length, tipo).toBeGreaterThan(100);
      const areas = new Set(lugares.map(l => areaNoPonto((l.parada || l).x, (l.parada || l).z)?.id));
      expect(areas.size, `${tipo}: ${[...areas]}`).toBeGreaterThanOrEqual(3);
      const longe = lugares.filter(l => distanciaPelaRota(GRANDE.carroInicial, l, { mapa: GRANDE }) > 70);
      expect(longe.length, `${tipo} longe do Centro`).toBeGreaterThan(20);
    }
  });

  it('nunca sorteia longe demais (no máximo 260 m pela rua)', () => {
    for (const tipo of ['balao', 'buraco', 'combustivel', 'incendio', 'socorro', 'bandido']) {
      for (const l of sorteios(tipo, 60, 9)) {
        expect(distanciaPelaRota(GRANDE.carroInicial, l, { mapa: GRANDE }), `${tipo} ${l.id}`).toBeLessThanOrEqual(260);
      }
    }
  });

  it('o socorro também vai às casas 6–10 da Vila das Flores', () => {
    const numeros = new Set(sorteios('socorro', 150).map(l => l.numero));
    expect([...numeros].some(n => n >= 6), [...numeros].join(',')).toBe(true);
    // Na cidade de hoje, só as casas 1–5 (como antes).
    const sortear = geradorComSemente(3);
    for (let i = 0; i < 40; i += 1) expect(sortearLugar('socorro', { sortear })?.numero ?? 0).toBeLessThanOrEqual(5);
  });
});

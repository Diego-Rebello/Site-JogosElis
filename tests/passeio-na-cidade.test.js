import { describe, expect, it } from 'vitest';
import {
  DEFINICAO_DA_CIDADE,
  DEFINICAO_GRANDE,
  DIRECOES_DA_TELA,
  MAPA,
  NO_GARAGEM,
  NO_LARGADA,
  NO_PARQUE,
  calcularQuadras,
  caminhoMaisCurto,
  criarMapa,
  limitesDoMapa,
  obterAresta,
  obterNo,
  retanguloDaConstrucao,
  saidasDoNo,
} from '../rael/passeio-na-cidade/mapa.js';
import {
  FOV_PADRAO,
  VISTAS_VALIDAS,
  calcularDistanciaCamera,
  calcularPoseCamera,
  calcularPoseGeral,
} from '../rael/passeio-na-cidade/cena/camera.js';
import {
  INCLINACAO_MAXIMA,
  ladoDireito,
  moleDeChegada,
  poseDoCarro,
  puloFofinho,
  rotacaoParaDirecao,
  suavizar,
} from '../rael/passeio-na-cidade/animacoes.js';
import {
  VELOCIDADE_POR_NIVEL,
  avancarPasseio,
  criarEstadoInicial,
  saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';

const MAPA_GRANDE = criarMapa(DEFINICAO_GRANDE);

function retangulosSobrepoem(a, b, folga = 0.01) {
  return (
    a.x0 < b.x1 - folga &&
    a.x1 > b.x0 + folga &&
    a.z0 < b.z1 - folga &&
    a.z1 > b.z0 + folga
  );
}

function pontoNoSegmento(ponto, a, b, tolerancia = 1e-6) {
  const minX = Math.min(a.x, b.x) - tolerancia;
  const maxX = Math.max(a.x, b.x) + tolerancia;
  const minZ = Math.min(a.z, b.z) - tolerancia;
  const maxZ = Math.max(a.z, b.z) + tolerancia;
  if (ponto.x < minX || ponto.x > maxX || ponto.z < minZ || ponto.z > maxZ) return false;
  return Math.abs(a.x - b.x) < tolerancia
    ? Math.abs(ponto.x - a.x) <= tolerancia
    : Math.abs(ponto.z - a.z) <= tolerancia;
}

describe('Passeio na Cidade — direções da tela', () => {
  it('mapeia as quatro setas conforme a tabela 2.3 (câmera olhando para o sul)', () => {
    expect(DIRECOES_DA_TELA).toEqual({
      cima: { direcao: 'sul', dx: 0, dz: 1 },
      baixo: { direcao: 'norte', dx: 0, dz: -1 },
      esquerda: { direcao: 'leste', dx: 1, dz: 0 },
      direita: { direcao: 'oeste', dx: -1, dz: 0 },
    });
  });
});

describe.each([
  ['cidade padrão (4×3)', MAPA, DEFINICAO_DA_CIDADE, 12],
  ['cidade grande (8×6)', MAPA_GRANDE, DEFINICAO_GRANDE, 48],
])('Passeio na Cidade — invariantes de mapa (%s)', (_rotulo, mapa, definicao, totalQuadras) => {
  it('calcula exatamente a quantidade esperada de quadras e lotes dentro dos limites', () => {
    const quadrasCalculadas = calcularQuadras(definicao);
    expect(quadrasCalculadas).toHaveLength(totalQuadras);
    expect(mapa.quadras).toHaveLength(totalQuadras);

    const lim = limitesDoMapa(mapa);
    for (const q of mapa.quadras) {
      expect(q.calcada.x0).toBeGreaterThanOrEqual(lim.xMin);
      expect(q.calcada.x1).toBeLessThanOrEqual(lim.xMax);
      expect(q.calcada.z0).toBeGreaterThanOrEqual(lim.zMin);
      expect(q.calcada.z1).toBeLessThanOrEqual(mapa.rio.norte);
      expect(q.lote.x0).toBeGreaterThanOrEqual(q.calcada.x0);
      expect(q.lote.x1).toBeLessThanOrEqual(q.calcada.x1);
      expect(q.lote.z0).toBeGreaterThanOrEqual(q.calcada.z0);
      expect(q.lote.z1).toBeLessThanOrEqual(q.calcada.z1);
    }
  });

  it('tem grafo de ruas conexo com arestas ortogonais', () => {
    const ids = Object.keys(mapa.nos);
    expect(ids.length).toBeGreaterThan(0);

    for (const aresta of mapa.arestas) {
      const a = obterNo(aresta.de, mapa);
      const b = obterNo(aresta.para, mapa);
      expect(a).not.toBeNull();
      expect(b).not.toBeNull();
      const ortogonal = (a.x === b.x && a.z !== b.z) || (a.z === b.z && a.x !== b.x);
      expect(ortogonal).toBe(true);
    }

    for (const origem of ids) {
      for (const destino of ids) {
        const caminho = caminhoMaisCurto(origem, destino, { mapa });
        expect(caminho).not.toBeNull();
        expect(caminho[0]).toBe(origem);
        expect(caminho.at(-1)).toBe(destino);
      }
    }
  });

  it('mantém saídas coerentes a partir do nó central x0z0', () => {
    const saidas = saidasDoNo('x0z0', mapa);
    expect(saidas.cima?.no).toBe('ponteNorte');
    expect(saidas.baixo?.no).toBe(NO_LARGADA);
    expect(saidas.esquerda?.no).toBe('x22z0');
    expect(saidas.direita?.no).toBe('x-22z0');
  });

  it('acha caminho da largada até a garagem pela ponte e bloqueia quando levantada', () => {
    const caminho = caminhoMaisCurto(NO_LARGADA, NO_GARAGEM, { mapa });
    expect(caminho).not.toBeNull();
    expect(caminho[0]).toBe(NO_LARGADA);
    expect(caminho.at(-1)).toBe(NO_GARAGEM);
    expect(caminho).toContain('ponteNorte');
    expect(caminho).toContain('ponteSul');
    expect(caminho).toContain(NO_PARQUE);

    expect(caminhoMaisCurto(NO_LARGADA, NO_GARAGEM, { mapa, bloquearPonte: true })).toBeNull();
    expect(caminhoMaisCurto(NO_LARGADA, NO_GARAGEM, { mapa, bloquearPortao: true })).toBeNull();
  });

  it('coloca todo alvo em aresta existente, alcançável da largada e fora do asfalto quando lateral', () => {
    for (const alvo of mapa.alvos) {
      const [de, para] = alvo.aresta;
      const aresta = obterAresta(de, para, mapa);
      expect(aresta).not.toBeNull();

      const noA = obterNo(de, mapa);
      const noB = obterNo(para, mapa);
      expect(pontoNoSegmento(alvo.parada, noA, noB)).toBe(true);
      expect(caminhoMaisCurto(NO_LARGADA, de, { mapa })).not.toBeNull();

      if (alvo.tipo !== 'portao' && alvo.tipo !== 'garagem') {
        const naRuaX = mapa.ruasX.some(rx => Math.abs(alvo.x - rx) < mapa.meiaRua);
        const naRuaZ = mapa.ruasZ.some(rz => Math.abs(alvo.z - rz) < mapa.meiaRua);
        expect(naRuaX && naRuaZ).toBe(false);
        if (alvo.tipo === 'balao' || alvo.tipo === 'casa' || alvo.tipo === 'chave') {
          expect(naRuaZ).toBe(false);
        }
      }
    }
  });

  it('impede construções de invadir ruas, calçadas, rio ou se sobrepor, e limita lado sul a casas', () => {
    const retangulos = mapa.construcoes.map(c => ({ c, rect: retanguloDaConstrucao(c) }));

    for (const { c, rect } of retangulos) {
      expect(rect.z1).toBeLessThanOrEqual(mapa.rio.norte - 0.4);
      if (c.rotacaoY === 0) {
        expect(c.tipo).toBe('casa');
      }

      for (const rx of mapa.ruasX) {
        const ruaRect = {
          x0: rx - mapa.meiaRua - mapa.calcada,
          x1: rx + mapa.meiaRua + mapa.calcada,
          z0: -Infinity,
          z1: Infinity,
        };
        expect(retangulosSobrepoem(rect, ruaRect)).toBe(false);
      }

      for (const rz of mapa.ruasZ) {
        const ruaRect = {
          x0: -Infinity,
          x1: Infinity,
          z0: rz - mapa.meiaRua - mapa.calcada,
          z1: rz + mapa.meiaRua + mapa.calcada,
        };
        expect(retangulosSobrepoem(rect, ruaRect)).toBe(false);
      }
    }

    for (let i = 0; i < retangulos.length; i += 1) {
      for (let j = i + 1; j < retangulos.length; j += 1) {
        expect(retangulosSobrepoem(retangulos[i].rect, retangulos[j].rect)).toBe(false);
      }
    }
  });

  it('posiciona as casas 1 a 5 de frente para a câmera em ordem crescente na tela (x decrescente)', () => {
    const numeradas = mapa.construcoes
      .filter(c => c.numero)
      .sort((a, b) => a.numero - b.numero);

    expect(numeradas.map(c => c.numero)).toEqual([1, 2, 3, 4, 5]);
    for (let i = 0; i < numeradas.length; i += 1) {
      const casa = numeradas[i];
      expect(casa.rotacaoY).toBeCloseTo(Math.PI, 6);
      expect(casa.z).toBeGreaterThan(0);
      expect(casa.z).toBeLessThan(mapa.rio.norte);
      if (i > 0) {
        expect(casa.x).toBeLessThan(numeradas[i - 1].x);
      }
    }
  });

  it('mantém todo obstáculo alto a pelo menos 2,5 m de qualquer alvo de missão (regra 0.3)', () => {
    const obstaculos = [
      ...mapa.arvores.filter(a => !a.pequena),
      ...mapa.postes,
      ...mapa.arvores.filter(a => a.pequena),
    ];
    const alvosDeMissao = mapa.alvos.filter(a => a.tipo !== 'garagem' && a.tipo !== 'portao');

    for (const alvo of alvosDeMissao) {
      for (const obs of obstaculos) {
        const distancia = Math.hypot(obs.x - alvo.x, obs.z - alvo.z);
        expect(distancia).toBeGreaterThanOrEqual(2.5);
      }
    }
  });

  it('limitesDoMapa contém todas as ruas, nós, quadras, rio, parque e garagem', () => {
    const lim = limitesDoMapa(mapa);
    for (const rx of mapa.ruasX) {
      expect(rx).toBeGreaterThan(lim.xMin);
      expect(rx).toBeLessThan(lim.xMax);
    }
    for (const rz of mapa.ruasZ) {
      expect(rz).toBeGreaterThan(lim.zMin);
      expect(rz).toBeLessThan(lim.zMax);
    }
    for (const no of Object.values(mapa.nos)) {
      expect(no.x).toBeGreaterThanOrEqual(lim.xMin);
      expect(no.x).toBeLessThanOrEqual(lim.xMax);
      expect(no.z).toBeGreaterThanOrEqual(lim.zMin);
      expect(no.z).toBeLessThanOrEqual(lim.zMax);
    }
    expect(mapa.rio.norte).toBeGreaterThan(lim.zMin);
    expect(mapa.rio.sul).toBeLessThan(lim.zMax);
    expect(mapa.garagem.z).toBeLessThan(lim.zMax);
    expect(mapa.parque.x0).toBeGreaterThanOrEqual(lim.xMin);
    expect(mapa.parque.x1).toBeLessThanOrEqual(lim.xMax);
  });
});

describe('Passeio na Cidade — câmera', () => {
  it('calcula distância da câmera corretamente para 16:9, 4:3 e retrato', () => {
    const d1366 = calcularDistanciaCamera(1366, 768, FOV_PADRAO);
    const d1920 = calcularDistanciaCamera(1920, 1080, FOV_PADRAO);
    const d43 = calcularDistanciaCamera(1024, 768, FOV_PADRAO);
    const dRetrato = calcularDistanciaCamera(400, 760, FOV_PADRAO);

    // Em 16:9, os 19 m de altura governam (≈ 35.45 m) para não cortar placas e ponte.
    expect(d1366).toBeCloseTo(35.45, 1);
    expect(d1920).toBeCloseTo(d1366, 4);
    // Em 4:3, a largura de 27 m exige mais afastamento (≈ 37.79 m).
    expect(d43).toBeGreaterThan(d1366);
    expect(d43).toBeCloseTo(37.79, 1);
    // Em retrato, a largura de 17 m com aspect ~0.526 exige bem mais afastamento (≈ 60.27 m).
    expect(dRetrato).toBeGreaterThan(d43);
    expect(dRetrato).toBeCloseTo(60.27, 1);
  });

  it('calcula vista geral a partir dos limites do mapa e afasta no mapa grande', () => {
    const geralPadrao = calcularPoseGeral(limitesDoMapa(MAPA), 1180, 820, FOV_PADRAO);
    const geralGrande = calcularPoseGeral(limitesDoMapa(MAPA_GRANDE), 1180, 820, FOV_PADRAO);

    expect(geralPadrao.foco.x).toBe(0);
    expect(geralPadrao.foco.z).toBeCloseTo(4.25, 2);
    expect(geralPadrao.distancia).toBeCloseTo(65.6, 0);

    expect(geralGrande.foco.z).toBeLessThan(geralPadrao.foco.z);
    expect(geralGrande.distancia).toBeGreaterThan(geralPadrao.distancia * 2);
  });

  it('suporta todas as cinco vistas válidas sem posições fixas', () => {
    expect(VISTAS_VALIDAS).toEqual(['jogo', 'geral', 'perto', 'ponte', 'parque']);
    for (const vista of VISTAS_VALIDAS) {
      const pose = calcularPoseCamera({
        vista,
        mapa: MAPA,
        carro: MAPA.carroInicial,
        larguraTela: 1366,
        alturaTela: 768,
      });
      expect(Number.isFinite(pose.distancia)).toBe(true);
      expect(pose.distancia).toBeGreaterThan(0);
      expect(Number.isFinite(pose.posicao.y)).toBe(true);
    }
  });
});

function diferencaAngular(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

function rodarAteParar(estadoInicial, mapa = MAPA, dt = 1 / 60, maxPassos = 1000) {
  let estado = estadoInicial;
  const eventos = [];
  for (let i = 0; i < maxPassos; i += 1) {
    const passo = avancarPasseio(estado, dt, {}, mapa);
    estado = passo.estado;
    eventos.push(...passo.eventos);
    if (estado.carro.no) break;
  }
  return { estado, eventos };
}

describe('Passeio na Cidade — animações puras', () => {
  it('calcula o lado direito (frente × cima) e a rotação do carro nas 4 direções', () => {
    expect(ladoDireito(0, 1, 1.1)).toEqual({ x: -1.1, z: 0 });
    expect(ladoDireito(0, -1, 1.1)).toEqual({ x: 1.1, z: 0 });
    expect(ladoDireito(1, 0, 1.1)).toEqual({ x: 0, z: 1.1 });
    expect(ladoDireito(-1, 0, 1.1)).toEqual({ x: 0, z: -1.1 });

    expect(rotacaoParaDirecao(0, 1)).toBeCloseTo(Math.PI, 6);
    expect(rotacaoParaDirecao(0, -1)).toBeCloseTo(0, 6);
    expect(rotacaoParaDirecao(1, 0)).toBeCloseTo(-Math.PI / 2, 6);
    expect(rotacaoParaDirecao(-1, 0)).toBeCloseTo(Math.PI / 2, 6);
  });

  it('puloFofinho agacha, sobe até a altura máxima, estica e pousa', () => {
    expect(puloFofinho(0, 1.4)).toEqual({ altura: 0, escalaY: 1 });
    expect(puloFofinho(1, 1.4)).toEqual({ altura: 0, escalaY: 1 });

    const agachar = puloFofinho(0.08, 1.4);
    expect(agachar.altura).toBe(0);
    expect(agachar.escalaY).toBeLessThan(1);

    const pico = puloFofinho(0.45, 1.4);
    expect(pico.altura).toBeCloseTo(1.4, 2);
    expect(pico.escalaY).toBeGreaterThan(1);

    const pouso = puloFofinho(0.8, 1.4);
    expect(pouso.altura).toBe(0);
  });

  it('moleDeChegada vai de 0 a 1 com quique e suavizar é invariante ao passo', () => {
    expect(moleDeChegada(0)).toBe(0);
    expect(moleDeChegada(1)).toBe(1);
    expect(moleDeChegada(0.45)).toBeGreaterThan(1);

    const umPasso = suavizar(0, 10, 0.1, 4);
    const doisPassos = suavizar(suavizar(0, 10, 0.05, 4), 10, 0.05, 4);
    expect(doisPassos).toBeCloseTo(umPasso, 6);
  });
});

describe('Passeio na Cidade — movimento do carrinho (jogo.js)', () => {
  it('inicia na largada na faixa da direita com a mesma pose inicial da referência', () => {
    const estado = criarEstadoInicial({ nivel: 'curto' });
    expect(estado.carro.no).toBe(NO_LARGADA);
    expect(estado.carro.direcao).toBe('sul');

    const pose = poseDoCarro(estado, MAPA);
    expect(pose.x).toBeCloseTo(MAPA.carroInicial.x, 5);
    expect(pose.z).toBeCloseTo(MAPA.carroInicial.z, 5);
    expect(diferencaAngular(pose.rotacaoY, MAPA.carroInicial.rotacaoY)).toBeLessThan(1e-6);
  });

  it('não move ao apertar seta sem rua e só emite semRua no toque (não ao segurar)', () => {
    const estado = criarEstadoInicial();
    const toque = avancarPasseio(estado, 1 / 60, { seta: 'esquerda', segurando: false }, MAPA);
    expect(toque.estado.carro.no).toBe(NO_LARGADA);
    expect(toque.eventos).toEqual([{ tipo: 'semRua', seta: 'esquerda' }]);

    const segurar = avancarPasseio(estado, 1 / 60, { seta: 'esquerda', segurando: true }, MAPA);
    expect(segurar.estado.carro.no).toBe(NO_LARGADA);
    expect(segurar.eventos).toEqual([]);
  });

  it('parte com um toque, acelera, freia e para sozinho no próximo cruzamento', () => {
    let { estado, eventos } = avancarPasseio(criarEstadoInicial(), 1 / 60, { seta: 'cima', segurando: false }, MAPA);
    expect(estado.carro.no).toBeNull();
    expect(estado.carro.trecho?.para).toBe('x0z0');
    expect(eventos.some(e => e.tipo === 'partiu')).toBe(true);

    const fim = rodarAteParar(estado, MAPA);
    expect(fim.estado.carro.no).toBe('x0z0');
    expect(fim.estado.carro.velocidade).toBe(0);
    expect(fim.eventos.some(e => e.tipo === 'chegouNoCruzamento' && e.no === 'x0z0')).toBe(true);
  });

  it('segue reto pelo cruzamento quando a seta da mesma direção permanece segurada', () => {
    let estado = criarEstadoInicial();
    let passouPorX0Z0 = false;
    let entrouPonteNorte = false;

    for (let i = 0; i < 300; i += 1) {
      const passo = avancarPasseio(estado, 1 / 60, { seta: 'cima', segurando: true }, MAPA);
      estado = passo.estado;
      if (passo.eventos.some(e => e.tipo === 'chegouNoCruzamento' && e.no === 'x0z0')) {
        passouPorX0Z0 = true;
      }
      if (estado.carro.trecho?.de === 'x0z0' && estado.carro.trecho?.para === 'ponteNorte') {
        entrouPonteNorte = true;
        break;
      }
    }

    expect(passouPorX0Z0).toBe(true);
    expect(entrouPonteNorte).toBe(true);
    expect(estado.carro.no).toBeNull();
  });

  it('guarda seta lateral no meio do trecho e vira automaticamente no próximo cruzamento', () => {
    for (const [setaLateral, destinoEsperado, dirEsperada] of [
      ['esquerda', 'x22z0', 'leste'],
      ['direita', 'x-22z0', 'oeste'],
    ]) {
      let estado = avancarPasseio(criarEstadoInicial(), 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado;
      for (let i = 0; i < 20; i += 1) {
        estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
      }
      estado = avancarPasseio(estado, 1 / 60, { seta: setaLateral, segurando: false }, MAPA).estado;
      expect(estado.carro.pedido).toBe(setaLateral);

      let virou = false;
      for (let i = 0; i < 600; i += 1) {
        estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
        if (estado.carro.trecho?.de === 'x0z0' && estado.carro.trecho?.para === destinoEsperado) {
          virou = true;
        }
        if (virou && estado.carro.no === destinoEsperado) break;
      }

      expect(virou).toBe(true);
      expect(estado.carro.direcao).toBe(dirEsperada);
      expect(estado.carro.no).toBe(destinoEsperado);
    }
  });

  it('permite meia-volta no meio do trecho sem salto de posição e volta ao nó de origem', () => {
    let estado = avancarPasseio(criarEstadoInicial(), 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado;
    for (let i = 0; i < 45; i += 1) {
      estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
    }

    const poseAntes = poseDoCarro(estado, MAPA);
    const rev = avancarPasseio(estado, 0, { seta: 'baixo', segurando: false }, MAPA);
    estado = rev.estado;
    const poseDepois = poseDoCarro(estado, MAPA);

    expect(rev.eventos[0]?.meiaVolta).toBe(true);
    expect(estado.carro.trecho?.para).toBe(NO_LARGADA);
    expect(Math.hypot(poseDepois.x - poseAntes.x, poseDepois.z - poseAntes.z)).toBeLessThan(1e-6);

    const fim = rodarAteParar(estado, MAPA);
    expect(fim.estado.carro.no).toBe(NO_LARGADA);
  });

  it('informa saídas disponíveis corretas em nós e trechos e chega até a garagem só com as setas', () => {
    const inicial = criarEstadoInicial({ nivel: 'longo' });
    expect(VELOCIDADE_POR_NIVEL.longo).toBe(5);
    expect(saidasDisponiveis(inicial, MAPA)).toEqual({
      cima: true,
      baixo: true,
      esquerda: false,
      direita: false,
    });

    let estado = inicial;
    while (estado.carro.no !== NO_GARAGEM) {
      const passo = avancarPasseio(estado, 1 / 60, { seta: 'cima', segurando: true }, MAPA);
      estado = passo.estado;
      if (estado.carro.no === NO_GARAGEM) break;
      if (passo.eventos.some(e => e.tipo === 'chegouNoCruzamento' && e.no === NO_GARAGEM)) break;
    }
    expect(estado.carro.no).toBe(NO_GARAGEM);
    expect(saidasDisponiveis(estado, MAPA)).toEqual({
      cima: false,
      baixo: true,
      esquerda: false,
      direita: false,
    });
  });

  it('mantém poseDoCarro contínua (posição, rotação e inclinação ≤ 6°) ao passar por esquinas e meia-volta', () => {
    const simularTrajeto = (setaNaEsquina, pararAntes) => {
      let estado = criarEstadoInicial();
      const poses = [poseDoCarro(estado, MAPA)];

      if (pararAntes) {
        estado = avancarPasseio(estado, 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado;
        while (!estado.carro.no) {
          estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
          poses.push(poseDoCarro(estado, MAPA));
        }
        estado = avancarPasseio(estado, 1 / 60, { seta: setaNaEsquina, segurando: false }, MAPA).estado;
        poses.push(poseDoCarro(estado, MAPA));
      } else {
        estado = avancarPasseio(estado, 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado;
        poses.push(poseDoCarro(estado, MAPA));
        for (let i = 0; i < 15; i += 1) {
          estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
          poses.push(poseDoCarro(estado, MAPA));
        }
        estado = avancarPasseio(estado, 1 / 60, { seta: setaNaEsquina, segurando: false }, MAPA).estado;
        poses.push(poseDoCarro(estado, MAPA));
      }

      while (!estado.carro.no) {
        estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
        poses.push(poseDoCarro(estado, MAPA));
      }
      return { estado, poses };
    };

    for (const seta of ['esquerda', 'direita']) {
      for (const pararAntes of [false, true]) {
        const { estado, poses } = simularTrajeto(seta, pararAntes);
        let maxInc = 0;
        for (let i = 1; i < poses.length; i += 1) {
          const passoDist = Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z);
          expect(passoDist).toBeLessThan(0.18);
          expect(diferencaAngular(poses[i].rotacaoY, poses[i - 1].rotacaoY)).toBeLessThan(0.25);
          maxInc = Math.max(maxInc, Math.abs(poses[i].inclinacao));
        }
        expect(maxInc).toBeGreaterThan(0.01);
        expect(maxInc).toBeLessThanOrEqual(INCLINACAO_MAXIMA + 1e-6);
        expect(poses.at(-1).inclinacao).toBe(0);
        expect(poses.at(-1).z).toBeCloseTo(seta === 'esquerda' ? 1.1 : -1.1, 4);
        expect(estado.carro.no).toBe(seta === 'esquerda' ? 'x22z0' : 'x-22z0');
      }
    }

    // Meia-volta contínua a 60 qps.
    let estado = avancarPasseio(criarEstadoInicial(), 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado;
    const poses = [poseDoCarro(estado, MAPA)];
    for (let i = 0; i < 45; i += 1) {
      estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
      poses.push(poseDoCarro(estado, MAPA));
    }
    estado = avancarPasseio(estado, 1 / 60, { seta: 'baixo', segurando: false }, MAPA).estado;
    poses.push(poseDoCarro(estado, MAPA));
    while (!estado.carro.no) {
      estado = avancarPasseio(estado, 1 / 60, {}, MAPA).estado;
      poses.push(poseDoCarro(estado, MAPA));
    }
    for (let i = 1; i < poses.length; i += 1) {
      const passoDist = Math.hypot(poses[i].x - poses[i - 1].x, poses[i].z - poses[i - 1].z);
      expect(passoDist).toBeLessThan(0.18);
      expect(diferencaAngular(poses[i].rotacaoY, poses[i - 1].rotacaoY)).toBeLessThan(0.25);
      expect(Math.abs(poses[i].inclinacao)).toBeLessThanOrEqual(INCLINACAO_MAXIMA + 1e-6);
    }
    expect(poses.at(-1).x).toBeCloseTo(1.1, 4);
  });
});

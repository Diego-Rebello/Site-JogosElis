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
  ehNoDePassagem,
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
  TEMPO_INATIVIDADE_AJUDA,
  TEMPO_INATIVIDADE_FALA,
  VELOCIDADE_POR_NIVEL,
  avancarPasseio,
  criarEstadoInicial,
  criarPasseio,
  missaoAtualDe,
  rotaAteAlvo,
  saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import {
  CASAS_COMPLETO,
  CASAS_CURTO,
  CORES_BALAO,
  FALAS_FIXAS,
  alvoDaMissao,
  falaDaMissao,
  falaDeAcerto,
  falaDeErro,
  montarPasseio,
  numeroPorExtenso,
  textoDaMissao,
} from '../rael/passeio-na-cidade/missoes.js';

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

  it('permite meia-volta no meio do trecho sem salto de posição e volta pelo mesmo caminho', () => {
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

    // A largada é nó de passagem: o carro passa por ela e só para no cruzamento de trás.
    const fim = rodarAteParar(estado, MAPA);
    expect(fim.estado.carro.no).toBe('x0z-22');
  });

  it('não para sozinho em nó de passagem (largada, cabeceiras da ponte, parque)', () => {
    expect(ehNoDePassagem(NO_LARGADA, MAPA)).toBe(true);
    expect(ehNoDePassagem('ponteNorte', MAPA)).toBe(true);
    expect(ehNoDePassagem('ponteSul', MAPA)).toBe(true);
    expect(ehNoDePassagem(NO_PARQUE, MAPA)).toBe(true);
    expect(ehNoDePassagem('x0z0', MAPA)).toBe(false);
    expect(ehNoDePassagem(NO_GARAGEM, MAPA)).toBe(false);

    // Um toque no cruzamento leva o carro por cima da ponte até a garagem, sem paradas no caminho.
    let estado = rodarAteParar(
      avancarPasseio(criarEstadoInicial(), 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado,
      MAPA,
    ).estado;
    expect(estado.carro.no).toBe('x0z0');
    estado = avancarPasseio(estado, 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado;
    const fim = rodarAteParar(estado, MAPA, 1 / 60, 3000);
    expect(fim.estado.carro.no).toBe(NO_GARAGEM);
    for (const no of ['ponteNorte', 'ponteSul', NO_PARQUE]) {
      expect(fim.eventos.some(e => e.tipo === 'chegouNoCruzamento' && e.no === no)).toBe(true);
    }
  });

  it('mudar de ideia no meio de uma curva (▼ e logo ▲) não faz o carro pular', () => {
    for (const quadrosAteMudar of [1, 4, 10, 20, 49, 85]) {
      let estado = criarEstadoInicial();
      let anterior = poseDoCarro(estado, MAPA);
      const mudancas = { 0: 'baixo', [quadrosAteMudar]: 'cima', [quadrosAteMudar * 3]: 'baixo' };
      for (let f = 0; f < 900; f += 1) {
        const seta = mudancas[f];
        estado = avancarPasseio(estado, 1 / 60, seta ? { seta, segurando: false } : {}, MAPA).estado;
        const pose = poseDoCarro(estado, MAPA);
        expect(Math.hypot(pose.x - anterior.x, pose.z - anterior.z)).toBeLessThan(0.18);
        expect(diferencaAngular(pose.rotacaoY, anterior.rotacaoY)).toBeLessThan(0.25);
        anterior = pose;
      }
    }
  });

  it('guarda o "vire no próximo" através de um nó de passagem e vira no cruzamento de verdade', () => {
    // Do cruzamento de trás (x0z-22), seguir para o sul passa pela largada antes do x0z0.
    let estado = avancarPasseio(criarEstadoInicial(), 1 / 60, { seta: 'baixo', segurando: false }, MAPA).estado;
    estado = rodarAteParar(estado, MAPA).estado;
    expect(estado.carro.no).toBe('x0z-22');

    estado = avancarPasseio(estado, 1 / 60, { seta: 'cima', segurando: false }, MAPA).estado;
    expect(estado.carro.trecho?.para).toBe(NO_LARGADA);
    // As setas mostram as saídas do próximo cruzamento, não as da largada.
    expect(saidasDisponiveis(estado, MAPA)).toEqual({ cima: true, baixo: true, esquerda: true, direita: true });

    const pedido = avancarPasseio(estado, 1 / 60, { seta: 'esquerda', segurando: false }, MAPA);
    expect(pedido.eventos.some(e => e.tipo === 'semRua')).toBe(false);
    expect(pedido.estado.carro.pedido).toBe('esquerda');

    const fim = rodarAteParar(pedido.estado, MAPA, 1 / 60, 3000);
    expect(fim.estado.carro.no).toBe('x22z0');
    expect(fim.estado.carro.direcao).toBe('leste');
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

function geradorDeterministico(semente) {
  let s = semente >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('Passeio na Cidade — missões e falas (Etapa 4)', () => {
  it('montarPasseio gera passeio curto, médio, longo e livre conforme a Etapa 4', () => {
    const curto = montarPasseio('curto', geradorDeterministico(1));
    expect(curto.ponteBaixa).toBe(true);
    expect(curto.portaoAberto).toBe(true);
    expect(curto.missoes).toHaveLength(3);
    expect(curto.missoes[0].tipo).toBe('balao');
    expect(CORES_BALAO).toContain(curto.missoes[0].cor);
    expect(curto.missoes[1].tipo).toBe('casa');
    expect(CASAS_CURTO).toContain(curto.missoes[1].numero);
    expect(curto.missoes[2]).toEqual({ tipo: 'garagem' });
    expect(curto.baloesVisiveis).toEqual([curto.missoes[0].cor]);

    const medio = montarPasseio('medio', geradorDeterministico(2));
    expect(medio.baloesVisiveis).toHaveLength(2);
    expect(new Set(medio.baloesVisiveis).size).toBe(2);
    expect(medio.baloesVisiveis[0]).toBe(medio.missoes[0].cor);
    expect(CASAS_COMPLETO).toContain(medio.missoes[1].numero);

    const longo = montarPasseio('longo', geradorDeterministico(3));
    expect(longo.baloesVisiveis).toHaveLength(3);
    expect(new Set(longo.baloesVisiveis).size).toBe(3);

    const livre = montarPasseio('livre');
    expect(livre.missoes).toEqual([]);
    expect(livre.baloesVisiveis).toEqual([...CORES_BALAO]);
  });

  it('produz as falas exatas do Apêndice A sem trocar palavras', () => {
    expect(FALAS_FIXAS).toEqual({
      convite: 'Vamos passear na cidade! Escolha o passeio.',
      largada: 'Bi-bi! Vamos passear! Use as setas para dirigir.',
      ajuda: 'Siga as setinhas verdes!',
      semRua: 'Por aí não tem rua.',
    });

    const mBalao = { tipo: 'balao', cor: 'vermelho' };
    expect(falaDaMissao(mBalao)).toBe('Pega o balão vermelho!');
    expect(falaDeAcerto(mBalao)).toBe('Pegou o balão vermelho! Ele vai passear com você.');
    expect(falaDeErro(mBalao, { cor: 'azul' })).toBe('Esse balão é azul. Procura o balão vermelho!');
    expect(textoDaMissao(mBalao)).toBe('Balão vermelho');

    for (const [n, extenso] of [[1, 'um'], [2, 'dois'], [3, 'três'], [4, 'quatro'], [5, 'cinco']]) {
      expect(numeroPorExtenso(n)).toBe(extenso);
    }
    const mCasa = { tipo: 'casa', numero: 3 };
    expect(falaDaMissao(mCasa)).toBe('Vai até a casa número três!');
    expect(falaDeAcerto(mCasa)).toBe('Chegou na casa número três! Toc, toc!');
    expect(falaDeErro(mCasa, { numero: 1 })).toBe('Essa é a casa número um. Procura a casa número três!');
    expect(textoDaMissao(mCasa)).toBe('Casa 3');

    const mGaragem = { tipo: 'garagem' };
    expect(falaDaMissao(mGaragem)).toBe('Agora leve o carrinho para a garagem!');
    expect(falaDeAcerto(mGaragem)).toBe('Chegou em casa! Que passeio legal!');
    expect(textoDaMissao(mGaragem)).toBe('Garagem');
    expect(textoDaMissao(null)).toBe('Passeio livre');
  });

  it('robô seguindo rotaAteAlvo completa todos os passeios curtos e médios sem nenhuma parada errada', () => {
    const combinacoes = [];
    for (const cor of CORES_BALAO) {
      for (const numero of CASAS_CURTO) combinacoes.push({ nivel: 'curto', cor, numero, visiveis: [cor] });
      for (const numero of CASAS_COMPLETO) {
        for (const outra of CORES_BALAO.filter(c => c !== cor)) {
          combinacoes.push({ nivel: 'medio', cor, numero, visiveis: [cor, outra] });
        }
      }
    }

    for (const { nivel, cor, numero, visiveis } of combinacoes) {
      let estado = criarEstadoInicial({
        nivel,
        missoes: [
          { tipo: 'balao', cor },
          { tipo: 'casa', numero },
          { tipo: 'garagem' },
        ],
        baloesVisiveis: visiveis,
      });

      const eventosTotais = [];
      let passos = 0;
      while (!estado.concluido && passos < 2000) {
        const rota = rotaAteAlvo(estado, MAPA);
        expect(rota).not.toBeNull();
        expect(rota.proximaSeta).not.toBeNull();
        const passo = avancarPasseio(estado, 1 / 30, { seta: rota.proximaSeta, segurando: false }, MAPA);
        estado = passo.estado;
        eventosTotais.push(...passo.eventos);
        passos += 1;
      }

      expect(passos).toBeLessThanOrEqual(2000);
      expect(estado.concluido).toBe(true);
      expect(estado.baloesNoCarro).toEqual([cor]);
      expect(estado.feitos.baloes).toBe(1);
      expect(estado.feitos.casas).toEqual([numero]);
      // Quem segue o caminho certo passa pelas outras casas e balões sem parar nem ouvir "erro".
      expect(eventosTotais.filter(e => e.tipo === 'alvoErrado')).toHaveLength(0);
      expect(eventosTotais.filter(e => e.tipo === 'mostrarAjuda')).toHaveLength(0);
      expect(eventosTotais.filter(e => e.tipo === 'alvoCerto')).toHaveLength(3);
      expect(eventosTotais.filter(e => e.tipo === 'missaoCumprida')).toHaveLength(3);
      expect(eventosTotais.filter(e => e.tipo === 'passeioConcluido')).toHaveLength(1);
    }
  });

  /** Toca uma seta e anda até o carro parar (num alvo ou num cruzamento). */
  function tocarEAndar(estado, seta) {
    let atual = avancarPasseio(estado, 1 / 30, { seta, segurando: false }, MAPA).estado;
    const eventos = [];
    for (let i = 0; i < 600 && !atual.carro.paradoNoAlvo && !atual.carro.no; i += 1) {
      const passo = avancarPasseio(atual, 1 / 30, {}, MAPA);
      atual = passo.estado;
      eventos.push(...passo.eventos);
    }
    return { estado: atual, eventos };
  }

  it('passa sem parar pelas casas do caminho certo até a casa pedida', () => {
    // Casa 1 (x = 15,5): indo para o leste, as casas 3 e 2 ficam no caminho.
    let estado = criarEstadoInicial({
      nivel: 'curto',
      missoes: [{ tipo: 'casa', numero: 1 }, { tipo: 'garagem' }],
      baloesVisiveis: [],
    });
    estado = tocarEAndar(estado, 'cima').estado;
    expect(estado.carro.no).toBe('x0z0');
    const ida = tocarEAndar(estado, 'esquerda');
    expect(ida.estado.carro.paradoNoAlvo).toBe('casa-1');
    expect(ida.eventos.some(e => e.tipo === 'alvoErrado')).toBe(false);
    expect(ida.estado.tentativas).toBe(0);
  });

  it('alvo errado (indo para o lado contrário) conta tentativa, liga ajuda na segunda e zera ao acertar', () => {
    let estado = criarEstadoInicial({
      nivel: 'curto',
      missoes: [{ tipo: 'casa', numero: 1 }, { tipo: 'garagem' }],
      baloesVisiveis: [],
    });
    estado = tocarEAndar(estado, 'cima').estado;
    expect(estado.carro.no).toBe('x0z0');

    // A casa 1 fica a leste; indo para o oeste o carro para na casa 4: erro de verdade.
    const erro1 = tocarEAndar(estado, 'direita');
    estado = erro1.estado;
    expect(estado.carro.paradoNoAlvo).toBe('casa-4');
    expect(erro1.eventos.some(e => e.tipo === 'alvoErrado' && e.alvo.numero === 4)).toBe(true);
    expect(estado.tentativas).toBe(1);
    expect(estado.ajudaVisivel).toBe(false);

    // Continua para o oeste: casa 5, segunda tentativa, a ajuda aparece.
    const erro2 = tocarEAndar(estado, 'direita');
    estado = erro2.estado;
    expect(estado.carro.paradoNoAlvo).toBe('casa-5');
    expect(erro2.eventos.some(e => e.tipo === 'alvoErrado' && e.alvo.numero === 5)).toBe(true);
    expect(erro2.eventos.some(e => e.tipo === 'mostrarAjuda' && e.motivo === 'tentativas')).toBe(true);
    expect(estado.tentativas).toBe(2);
    expect(estado.ajudaVisivel).toBe(true);
    expect(rotaAteAlvo(estado, MAPA).proximaSeta).toBe('esquerda');

    // Meia-volta: agora no caminho certo, passa pela casa 4 e para só no cruzamento.
    const volta = tocarEAndar(estado, 'esquerda');
    estado = volta.estado;
    expect(estado.carro.no).toBe('x0z0');
    expect(volta.eventos.some(e => e.tipo === 'alvoErrado')).toBe(false);

    // Segue para o leste até a casa 1 (certa): tentativas zera e ajuda desliga.
    const acerto = tocarEAndar(estado, 'esquerda');
    estado = acerto.estado;
    expect(estado.carro.paradoNoAlvo).toBe('casa-1');
    expect(acerto.eventos.some(e => e.tipo === 'alvoCerto')).toBe(true);
    expect(acerto.eventos.some(e => e.tipo === 'alvoErrado')).toBe(false);
    expect(estado.tentativas).toBe(0);
    expect(estado.ajudaVisivel).toBe(false);
    expect(missaoAtualDe(estado)).toEqual({ tipo: 'garagem' });

    // Balão errado num passeio médio: o amarelo fica a oeste; indo para o leste, para no azul.
    let estadoBalao = criarEstadoInicial({
      nivel: 'medio',
      missoes: [{ tipo: 'balao', cor: 'amarelo' }, { tipo: 'garagem' }],
      baloesVisiveis: ['amarelo', 'azul'],
    });
    estadoBalao = tocarEAndar(estadoBalao, 'cima').estado;
    const erroBalao = tocarEAndar(estadoBalao, 'esquerda');
    expect(erroBalao.estado.carro.paradoNoAlvo).toBe('balao-azul');
    expect(erroBalao.eventos.some(e => e.tipo === 'alvoErrado' && e.alvo.cor === 'azul')).toBe(true);
    expect(erroBalao.estado.tentativas).toBe(1);
  });

  it('inatividade repete a fala aos 12 s e mostra ajuda aos 24 s sem contar tentativa', () => {
    let estado = criarPasseio({ nivel: 'curto', sortear: geradorDeterministico(4) });
    const eventos = [];

    // 120 passos de 0.1 s = 12 s exatamente.
    for (let i = 0; i < Math.round(TEMPO_INATIVIDADE_FALA / 0.1); i += 1) {
      const p = avancarPasseio(estado, 0.1, {}, MAPA);
      estado = p.estado;
      eventos.push(...p.eventos);
    }
    expect(eventos.filter(e => e.tipo === 'inatividade')).toHaveLength(1);
    expect(estado.tentativas).toBe(0);
    expect(estado.ajudaVisivel).toBe(false);

    // Mais 12 s (total 24 s) -> mostrarAjuda com motivo 'inatividade'.
    for (let i = 0; i < Math.round((TEMPO_INATIVIDADE_AJUDA - TEMPO_INATIVIDADE_FALA) / 0.1); i += 1) {
      const p = avancarPasseio(estado, 0.1, {}, MAPA);
      estado = p.estado;
      eventos.push(...p.eventos);
    }
    expect(eventos.filter(e => e.tipo === 'inatividade')).toHaveLength(1);
    expect(eventos.some(e => e.tipo === 'mostrarAjuda' && e.motivo === 'inatividade')).toBe(true);
    expect(estado.tentativas).toBe(0);
    expect(estado.ajudaVisivel).toBe(true);

    // Qualquer movimento ou entrada zera a inatividade.
    const aposToque = avancarPasseio(estado, 0.1, { seta: 'cima', segurando: false }, MAPA);
    expect(aposToque.estado.inativo).toBe(0);
    expect(aposToque.estado.inatividadeAvisada).toBe(false);
  });

  it('nunca deixa o jogador num beco sem saída (sempre há ao menos uma seta disponível)', () => {
    for (const noId of Object.keys(MAPA.nos)) {
      const estadoNo = criarEstadoInicial({ noInicial: noId });
      const disp = saidasDisponiveis(estadoNo, MAPA);
      expect(Object.values(disp).some(Boolean)).toBe(true);
    }

    for (const alvo of MAPA.alvos) {
      if (alvo.tipo !== 'balao' && alvo.tipo !== 'casa') continue;
      const estadoParado = {
        ...criarEstadoInicial(),
        carro: {
          ...criarEstadoInicial().carro,
          no: null,
          trecho: {
            de: alvo.aresta[0],
            para: alvo.aresta[1],
            comprimento: 22,
            distancia: 5,
            direcaoAnterior: 'leste',
            distanciaCurvaInicio: 0,
          },
          direcao: 'leste',
          paradoNoAlvo: alvo.id,
        },
      };
      const disp = saidasDisponiveis(estadoParado, MAPA);
      expect(disp.esquerda).toBe(true);
      expect(disp.direita).toBe(true);
      expect(Object.values(disp).some(Boolean)).toBe(true);
    }
  });
});

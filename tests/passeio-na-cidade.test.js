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
  calcularPosePulos,
  RECUO_CAMERA_NORTE,
  recuoNasPontasDoNorte,
} from '../rael/passeio-na-cidade/cena/camera.js';
import {
  INTERVALO_DE_PAUSA_MS,
  JANELA_QUALIDADE_S,
  LIMITE_QUADRO_MS,
  QUADROS_DE_AQUECIMENTO,
  criarAvaliadorDeQualidade,
  criarMedidorDeQuadros,
} from '../rael/passeio-na-cidade/cena/desempenho.js';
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
  CICLO_SEMAFORO,
  DURACAO_PONTE,
  DURACAO_PORTAO,
  ESPERA_NO_SINAL,
  FRENTE_DO_CARRO,
  TEMPO_INATIVIDADE_AJUDA,
  TEMPO_INATIVIDADE_FALA,
  VELOCIDADE_POR_NIVEL,
  DURACAO_FESTA_DINO,
  DURACAO_PULO_DINO,
  alavancaAtiva,
  alvoAtualDe,
  avancarPasseio,
  blocosTocaveis,
  carroNoParque,
  carroNaCabeceiraDaPonte,
  criarEstadoInicial,
  criarPasseio,
  linhaDoSemaforo,
  missaoAtualDe,
  pularParaMissao,
  rotaAteAlvo,
  saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import {
  BLOCOS_POR_NIVEL,
  CASAS_COMPLETO,
  CASAS_CURTO,
  CORES_BALAO,
  FALAS_FIXAS,
  FALAS_SEMAFORO,
  alvoDaMissao,
  falaDaMissao,
  falaDeAcerto,
  falaDeErro,
  falaDePuloErrado,
  falaDoPulo,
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

  it('põe uma interdição em cada rua sem saída (menos a garagem), além do bico do carro parado', () => {
    const pontas = Object.keys(mapa.nos).filter(
      id => Object.values(saidasDoNo(id, mapa)).filter(Boolean).length === 1,
    );
    const esperadas = pontas.filter(id => id !== NO_GARAGEM).sort();
    expect(mapa.interdicoes.map(i => i.no).sort()).toEqual(esperadas);
    expect(esperadas.length).toBeGreaterThan(0);

    const lim = limitesDoMapa(mapa);
    const bicoDoCarro = 2.35 * 1.2 / 2;
    for (const item of mapa.interdicoes) {
      const no = obterNo(item.no, mapa);
      const distancia = Math.hypot(item.x - no.x, item.z - no.z);
      expect(distancia).toBeGreaterThan(bicoDoCarro + 0.3);
      // Na mesma rua do nó, ainda no asfalto (antes da beira do mapa e do rio).
      expect(item.x === no.x || item.z === no.z).toBe(true);
      expect(item.x).toBeGreaterThan(lim.xMin);
      expect(item.x).toBeLessThan(lim.xMax);
      expect(item.z).toBeGreaterThan(lim.zMin);
      expect(item.z).toBeLessThan(mapa.rio.norte);
      // O +z local (sin, cos do giro) aponta de volta para o nó.
      expect(Math.sin(item.giroY) * (no.x - item.x) + Math.cos(item.giroY) * (no.z - item.z))
        .toBeCloseTo(distancia, 6);
      for (const alvo of mapa.alvos) {
        expect(Math.hypot(alvo.x - item.x, alvo.z - item.z)).toBeGreaterThanOrEqual(2.5);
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

  it.each([
    ['cidade padrão', MAPA],
    ['cidade grande', MAPA_GRANDE],
  ])('recua o foco para o norte só perto das ruas sem saída do norte (%s)', (_rotulo, mapa) => {
    const pontasNorte = mapa.interdicoes.filter(i => i.z < mapa.nos[i.no].z).map(i => mapa.nos[i.no]);
    expect(pontasNorte.length).toBe(mapa.ruasX.length);
    for (const no of pontasNorte) {
      const carro = { x: no.x + mapa.faixaDireita, z: no.z };
      expect(recuoNasPontasDoNorte(carro, mapa)).toBeCloseTo(RECUO_CAMERA_NORTE, 6);
      const semRecuo = calcularPoseCamera({ vista: 'jogo', mapa: { ...mapa, interdicoes: [] }, carro });
      const comRecuo = calcularPoseCamera({ vista: 'jogo', mapa, carro });
      expect(semRecuo.foco.z - comRecuo.foco.z).toBeCloseTo(RECUO_CAMERA_NORTE, 6);
      // Cresce sem saltos enquanto o carro sobe pela rua até a ponta.
      let anterior = 0;
      for (let z = Math.min(...mapa.ruasZ); z >= no.z; z -= 0.5) {
        const r = recuoNasPontasDoNorte({ x: carro.x, z }, mapa);
        expect(r).toBeGreaterThanOrEqual(anterior);
        expect(r - anterior).toBeLessThan(0.8);
        anterior = r;
      }
    }
    // Nos cruzamentos, nas outras pontas e na largada, nada muda.
    const outras = mapa.interdicoes.filter(i => i.z >= mapa.nos[i.no].z).map(i => mapa.nos[i.no]);
    for (const no of [...Object.values(mapa.nos).filter(n => !pontasNorte.includes(n)), ...outras]) {
      expect(recuoNasPontasDoNorte(no, mapa)).toBe(0);
    }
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
  it('montarPasseio gera passeio curto, médio, longo e livre (Etapa 5: com ponte, chave e portão)', () => {
    const curto = montarPasseio('curto', geradorDeterministico(1));
    expect(curto.ponteBaixa).toBe(true);
    expect(curto.portaoAberto).toBe(true);
    expect(curto.missoes).toHaveLength(5);
    expect(curto.missoes[0].tipo).toBe('balao');
    expect(CORES_BALAO).toContain(curto.missoes[0].cor);
    expect(curto.missoes[1]).toEqual({ tipo: 'loja' });
    expect(curto.missoes[2]).toEqual({ tipo: 'levar', origem: 'loja' });
    expect(curto.missoes[3]).toEqual({ tipo: 'pulos', quantidade: 3 });
    expect(curto.missoes[4]).toEqual({ tipo: 'garagem' });
    expect(curto.baloesVisiveis).toEqual([curto.missoes[0].cor]);

    const medio = montarPasseio('medio', geradorDeterministico(2));
    expect(medio.baloesVisiveis).toHaveLength(2);
    expect(new Set(medio.baloesVisiveis).size).toBe(2);
    expect(medio.baloesVisiveis[0]).toBe(medio.missoes[0].cor);
    expect(medio.missoes.map(m => m.tipo)).toEqual([
      'balao', 'loja', 'levar', 'estrelas', 'ponte', 'pulos', 'garagem',
    ]);
    expect(medio.missoes[5]).toEqual({ tipo: 'pulos', quantidade: 5 });
    expect(medio.ponteBaixa).toBe(false);
    expect(medio.portaoAberto).toBe(true);

    const longo = montarPasseio('longo', geradorDeterministico(3));
    expect(longo.baloesVisiveis).toHaveLength(4);
    expect(new Set(longo.baloesVisiveis).size).toBe(4);
    expect(longo.ponteBaixa).toBe(false);
    expect(longo.portaoAberto).toBe(false);
    expect(longo.missoes.at(-2)).toEqual({ tipo: 'pulos', quantidade: 5 });

    const livre = montarPasseio('livre');
    expect(livre.missoes).toEqual([]);
    expect(livre.baloesVisiveis).toEqual([...CORES_BALAO]);
  });

  it('produz as falas exatas do Apêndice A sem trocar palavras', () => {
    expect(FALAS_FIXAS).toEqual({
      convite: 'Vamos passear na cidade! Escolha o veículo e o passeio.',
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

/** Anda com a entrada fixa até `parar(estado, eventos)` ou até o limite de passos. */
function rodar(estadoInicial, entrada = {}, { dt = 1 / 30, passos = 600, parar = null } = {}) {
  let estado = estadoInicial;
  const eventos = [];
  for (let i = 0; i < passos; i += 1) {
    const passo = avancarPasseio(estado, dt, entrada, MAPA);
    estado = passo.estado;
    eventos.push(...passo.eventos);
    if (parar && parar(estado, passo.eventos)) break;
  }
  return { estado, eventos };
}

/**
 * Robô: segue a rota até o alvo, na missão da ponte toca na alavanca e, estacionado no
 * parque, toca os blocos em ordem (esperando cada pulo terminar).
 */
function roboCompleta(estadoInicial, maxPassos = 6000, dt = 1 / 30) {
  let estado = estadoInicial;
  const eventos = [];
  let passos = 0;
  while (!estado.concluido && passos < maxPassos) {
    let tocar = alavancaAtiva(estado) ? 'alavanca' : null;
    if (blocosTocaveis(estado, MAPA)) {
      const br = estado.brincadeira;
      if (br?.nome === 'lanche' && br.ativo && !br.animacao) {
        const precisa = br.pedido.find(p => (br.restante?.[p.tipo] || 0) > 0);
        const fruta = precisa ? br.frutas.find(f => !f.pega && f.tipo === precisa.tipo) : null;
        if (fruta) tocar = fruta.id;
      } else if (br?.nome === 'esconde' && br.ativo) {
        if (br.fase === 'procurando') tocar = br.esconderijoId;
      } else if (br?.nome === 'ninho' && br.ativo) {
        if (br.fase === 'escolhendo') tocar = `ninho-${br.ovoAtual}`;
      } else if (br?.nome === 'musica' && br.ativo) {
        if (br.fase === 'repetindo' && !br.pulo && !br.posPulo) {
          tocar = `bloco-${br.sequencia[br.indiceResposta]}`;
        }
      } else if (!estado.blocos.pulo) {
        tocar = `bloco-${estado.blocos.proximo}`;
      }
    }
    const rota = rotaAteAlvo(estado, MAPA);
    const passo = avancarPasseio(estado, dt, { seta: rota?.proximaSeta || null, segurando: false, tocou: tocar }, MAPA);
    estado = passo.estado;
    eventos.push(...passo.eventos);
    passos += 1;
  }
  return { estado, eventos, passos };
}

/** Estado no meio do caminho para o sul em x = 0, com o semáforo numa fase escolhida. */
function estadoNoSemaforo(cor, tempo) {
  const base = criarEstadoInicial({ nivel: 'medio', noInicial: 'x0z-22' });
  return { ...base, semaforo: { ...base.semaforo, cor, tempo } };
}

describe('Passeio na Cidade — semáforo, ponte, chave e portão (Etapa 5)', () => {
  it('ciclo do semáforo: verde 6 s, amarelo 1 s, vermelho 3 s, sem carro por perto', () => {
    expect(CICLO_SEMAFORO).toEqual({ verde: 6, amarelo: 1, vermelho: 3 });
    // Carro parado longe (na garagem), o ciclo corre livre.
    let estado = criarEstadoInicial({ noInicial: NO_GARAGEM });
    expect(estado.semaforo.cor).toBe('verde');
    const cores = [];
    for (let i = 0; i < 200; i += 1) {
      estado = avancarPasseio(estado, 0.1, {}, MAPA).estado;
      cores.push(estado.semaforo.cor);
    }
    // 0,1 s por passo: troca para amarelo no 60º, vermelho no 70º e volta ao verde no 100º.
    expect(cores[58]).toBe('verde');
    expect(cores[60]).toBe('amarelo');
    expect(cores[68]).toBe('amarelo');
    expect(cores[70]).toBe('vermelho');
    expect(cores[98]).toBe('vermelho');
    expect(cores[100]).toBe('verde');
  });

  it('a linha de pare fica no trecho largada → cruzamento, para quem vai para o sul', () => {
    const linha = linhaDoSemaforo(MAPA);
    expect(linha).toMatchObject({ de: NO_LARGADA, para: 'x0z0', direcao: 'sul' });
    expect(linha.ponto).toEqual({ x: 0, z: MAPA.semaforo.linhaDePare.z });
    // O carro para com o para-choque na linha, não com o meio dele.
    expect(linha.distancia).toBeCloseTo(MAPA.semaforo.linhaDePare.z - MAPA.nos[NO_LARGADA].z - FRENTE_DO_CARRO, 6);
    expect(linha.distancia).toBeGreaterThan(0);
    expect(linhaDoSemaforo(MAPA_GRANDE)).toMatchObject({ de: NO_LARGADA, para: 'x0z0', direcao: 'sul' });
  });

  it('nunca passa no vermelho, espera no máximo 3 s e conta um, dois, três até o verde', () => {
    const linha = linhaDoSemaforo(MAPA);
    let esperas = 0;
    const fases = [];
    for (let t = 0; t < 10; t += 0.25) {
      if (t < 6) fases.push(['verde', t]);
      else if (t < 7) fases.push(['amarelo', t - 6]);
      else fases.push(['vermelho', t - 7]);
    }
    for (const [cor, tempo] of fases) {
      // Segurando ▲: o carro segue reto e só o sinal pode fazê-lo parar.
      let estado = estadoNoSemaforo(cor, tempo);
      estado = avancarPasseio(estado, 1 / 30, { seta: 'cima', segurando: false }, MAPA).estado;
      let parado = 0;
      let maiorEspera = 0;
      const eventos = [];
      for (let i = 0; i < 900 && !(estado.carro.trecho?.de === 'x0z0'); i += 1) {
        const antes = estado;
        const passo = avancarPasseio(estado, 1 / 30, { seta: 'cima', segurando: true }, MAPA);
        estado = passo.estado;
        eventos.push(...passo.eventos);
        const noTrechoDaLinha = t => t?.de === linha.de && t?.para === linha.para;
        const dAntes = noTrechoDaLinha(antes.carro.trecho) ? antes.carro.trecho.distancia : -Infinity;
        const dDepois = noTrechoDaLinha(estado.carro.trecho) ? estado.carro.trecho.distancia
          : (estado.carro.trecho?.de === 'x0z0' || estado.carro.no === 'x0z0' ? Infinity : -Infinity);
        if (dAntes <= linha.distancia + 1e-6 && dDepois > linha.distancia + 1e-6) {
          // Cruzou a linha neste passo: o sinal (já atualizado antes do movimento) estava verde.
          expect(estado.semaforo.cor).toBe('verde');
        }
        if (estado.carro.paradoNoSinal) {
          parado += 1 / 30;
          maiorEspera = Math.max(maiorEspera, parado);
          // Nada pode ser “furado”: apertar setas não move o carro.
          expect(saidasDisponiveis(estado, MAPA)).toEqual({ cima: false, baixo: false, esquerda: false, direita: false });
        } else {
          parado = 0;
        }
      }
      expect(estado.carro.trecho?.de === 'x0z0' || estado.carro.no === 'x0z0').toBe(true);
      expect(maiorEspera).toBeLessThanOrEqual(ESPERA_NO_SINAL + 1e-6);
      if (eventos.some(e => e.tipo === 'paradaNoSinal')) {
        esperas += 1;
        const tipos = eventos
          .filter(e => ['esperandoSinal', 'contagemSinal', 'sinalVerde'].includes(e.tipo))
          .map(e => (e.tipo === 'contagemSinal' ? `conta${e.numero}` : e.tipo));
        expect(tipos).toEqual(['esperandoSinal', 'conta1', 'conta2', 'conta3', 'sinalVerde']);
      }
    }
    // Algumas fases chegam no verde e outras no vermelho: as duas situações foram testadas.
    expect(esperas).toBeGreaterThan(0);
    expect(esperas).toBeLessThan(fases.length);
  });

  it('no verde o carro retoma sozinho o trajeto, inclusive o “vire no próximo”', () => {
    let estado = estadoNoSemaforo('vermelho', 0);
    estado = avancarPasseio(estado, 1 / 30, { seta: 'cima', segurando: false }, MAPA).estado;
    estado = rodar(estado, {}, { parar: e => e.carro.paradoNoSinal }).estado;
    expect(estado.carro.paradoNoSinal).toBe(true);
    // Durante a espera, a seta é ignorada (não vira pedido, não move).
    const ignorada = avancarPasseio(estado, 1 / 30, { seta: 'esquerda', segurando: false }, MAPA);
    expect(ignorada.estado.carro.trecho.distancia).toBe(estado.carro.trecho.distancia);
    expect(ignorada.eventos.some(e => e.tipo === 'semRua')).toBe(false);

    const comPedido = { ...estado, carro: { ...estado.carro, pedido: 'esquerda' } };
    const fim = rodar(comPedido, {}, { passos: 900, parar: e => Boolean(e.carro.no) });
    expect(fim.eventos.some(e => e.tipo === 'sinalVerde')).toBe(true);
    expect(fim.estado.carro.no).toBe('x22z0');
  });

  it('o carro nunca entra na ponte levantada e a alavanca só funciona na missão da ponte', () => {
    let estado = criarPasseio({ nivel: 'medio', sortear: geradorDeterministico(5) });
    expect(estado.ponte.baixa).toBe(false);
    estado = { ...estado, carro: { ...estado.carro, no: 'x0z0' } };

    // Tocar na alavanca antes da missão da ponte não faz nada.
    expect(alavancaAtiva(estado)).toBe(false);
    const cedo = avancarPasseio(estado, 1 / 30, { tocou: 'alavanca' }, MAPA);
    expect(cedo.eventos).toContainEqual({ tipo: 'toqueSemEfeito', alvo: 'alavanca' });
    expect(cedo.estado.ponte.descendo).toBe(false);

    // Segurando ▲ para o sul: para na cabeceira, sem entrar no trecho da ponte.
    estado = avancarPasseio(estado, 1 / 30, { seta: 'cima', segurando: false }, MAPA).estado;
    const ida = rodar(estado, { seta: 'cima', segurando: true }, { parar: e => Boolean(e.carro.no) });
    estado = ida.estado;
    expect(estado.carro.no).toBe('ponteNorte');
    expect(ida.eventos).toContainEqual({ tipo: 'ponteLevantada', motivo: 'parada', no: 'ponteNorte' });
    expect(carroNaCabeceiraDaPonte(estado, MAPA)).toBe(true);
    expect(saidasDisponiveis(estado, MAPA).cima).toBe(false);
    const insistir = avancarPasseio(estado, 1 / 30, { seta: 'cima', segurando: false }, MAPA);
    expect(insistir.estado.carro.no).toBe('ponteNorte');
    expect(insistir.eventos).toContainEqual({ tipo: 'ponteLevantada', motivo: 'seta', no: 'ponteNorte' });
    expect(caminhoMaisCurto('ponteNorte', NO_GARAGEM, { bloquearPonte: true })).toBeNull();

    // Na missão da ponte: alavanca → desce em 1,2 s → missão cumprida → pode passar.
    estado = pularParaMissao(estado, 'ponte');
    estado = { ...estado, carro: { ...estado.carro, no: 'ponteNorte' } };
    expect(alavancaAtiva(estado)).toBe(true);
    expect(alvoAtualDe(estado, MAPA)?.tipo).toBe('alavanca');
    const toque = avancarPasseio(estado, 1 / 30, { tocou: 'alavanca' }, MAPA);
    expect(toque.eventos).toContainEqual({ tipo: 'ponteBaixando' });
    expect(toque.estado.ponte.baixa).toBe(false);
    expect(saidasDisponiveis(toque.estado, MAPA).cima).toBe(false);
    expect(carroNaCabeceiraDaPonte(toque.estado, MAPA)).toBe(false);
    // Enquanto desce, nem segurando ▲ o carro sai do lugar.
    const descendo = rodar(toque.estado, { seta: 'cima', segurando: true }, { passos: 30 });
    expect(descendo.estado.ponte.baixa).toBe(false);
    expect(descendo.estado.carro.no).toBe('ponteNorte');
    const desceu = rodar(descendo.estado, {}, { parar: e => e.ponte.baixa });
    expect(desceu.estado.ponte.baixa).toBe(true);
    expect(desceu.estado.carro.no).toBe('ponteNorte');
    expect(desceu.eventos.filter(e => e.tipo === 'ponteBaixou')).toHaveLength(1);
    expect(desceu.eventos.some(e => e.tipo === 'missaoCumprida' && e.missao.tipo === 'ponte')).toBe(true);
    expect(desceu.estado.feitos.ponte).toBe(true);
    expect(missaoAtualDe(desceu.estado)).toMatchObject({ tipo: 'pulos', quantidade: 5 });
    const passa = avancarPasseio(desceu.estado, 1 / 30, { seta: 'cima', segurando: false }, MAPA);
    expect(passa.estado.carro.trecho).toMatchObject({ de: 'ponteNorte', para: 'ponteSul' });
  });

  it('a ponte leva exatamente DURACAO_PONTE para descer', () => {
    let estado = pularParaMissao(criarPasseio({ nivel: 'medio', sortear: geradorDeterministico(6) }), 'ponte');
    estado = avancarPasseio(estado, 0, { tocou: 'alavanca' }, MAPA).estado;
    let tempo = 0;
    while (!estado.ponte.baixa && tempo < 5) {
      estado = avancarPasseio(estado, 0.05, {}, MAPA).estado;
      tempo += 0.05;
    }
    expect(tempo).toBeCloseTo(DURACAO_PONTE, 5);
    expect(estado.ponte.progresso).toBe(1);
  });

  it('o portão trancado bloqueia o parque até a chave; com a chave ele abre sozinho', () => {
    const passeio = criarPasseio({ nivel: 'longo', sortear: geradorDeterministico(7) });
    expect(passeio.portao.aberto).toBe(false);

    // Sem a chave: para no portão e só ouve o aviso.
    let semChave = { ...passeio, ponte: { baixa: true, progresso: 1, descendo: false }, carro: { ...passeio.carro, no: 'ponteNorte' } };
    semChave = avancarPasseio(semChave, 1 / 30, { seta: 'cima', segurando: false }, MAPA).estado;
    const ida = rodar(semChave, { seta: 'cima', segurando: true }, { parar: e => Boolean(e.carro.no) });
    expect(ida.estado.carro.no).toBe('ponteSul');
    expect(ida.eventos).toContainEqual({ tipo: 'portaoTrancado', motivo: 'parada' });
    expect(saidasDisponiveis(ida.estado, MAPA).cima).toBe(false);
    const espera = rodar(ida.estado, { seta: 'cima', segurando: true }, { passos: 120 });
    expect(espera.estado.carro.no).toBe('ponteSul');
    expect(espera.estado.portao.aberto).toBe(false);
    expect(caminhoMaisCurto('ponteSul', NO_GARAGEM, { bloquearPortao: true })).toBeNull();

    // Com a chave (missão do portão): encosta, o portão abre em 1,2 s e a missão termina.
    let comChave = pularParaMissao(passeio, 'portao');
    expect(comChave.portao.comChave).toBe(true);
    expect(comChave.ponte.baixa).toBe(true);
    comChave = avancarPasseio(comChave, 1 / 30, { seta: 'cima', segurando: false }, MAPA).estado;
    const chegada = rodar(comChave, {}, { parar: e => Boolean(e.carro.no) });
    expect(chegada.estado.carro.no).toBe('ponteSul');
    expect(chegada.eventos).toContainEqual({ tipo: 'portaoAbrindo' });
    const abriu = rodar(chegada.estado, {}, { parar: e => e.portao.aberto });
    expect(abriu.eventos).toContainEqual({ tipo: 'portaoAbriu' });
    expect(abriu.eventos.some(e => e.tipo === 'missaoCumprida' && e.missao.tipo === 'portao')).toBe(true);
    expect(abriu.estado.feitos.portao).toBe(true);
    let tempo = 0;
    let medir = chegada.estado;
    while (!medir.portao.aberto) {
      medir = avancarPasseio(medir, 0.05, {}, MAPA).estado;
      tempo += 0.05;
    }
    expect(tempo).toBeCloseTo(DURACAO_PORTAO, 5);
    expect(saidasDisponiveis(abriu.estado, MAPA).cima).toBe(true);
  });

  it('pega a chave na rua e entrega o balão na casa (missões do passeio longo)', () => {
    // Chave: para na chave, ela vai para o carro e a missão termina.
    let estado = criarEstadoInicial({
      nivel: 'longo',
      missoes: [{ tipo: 'chave' }, { tipo: 'garagem' }],
      baloesVisiveis: [],
      portaoAberto: false,
      ponteBaixa: false,
    });
    expect(alvoAtualDe(estado, MAPA)?.tipo).toBe('chave');
    estado = rodar(avancarPasseio(estado, 1 / 30, { seta: 'cima' }, MAPA).estado, {}, { parar: e => Boolean(e.carro.no) }).estado;
    expect(estado.carro.no).toBe('x0z0');
    const chave = rodar(avancarPasseio(estado, 1 / 30, { seta: 'direita' }, MAPA).estado, {}, { parar: e => Boolean(e.carro.paradoNoAlvo) });
    expect(chave.estado.carro.paradoNoAlvo).toBe('chave');
    expect(chave.eventos).toContainEqual({ tipo: 'pegouChave' });
    expect(chave.estado.portao.comChave).toBe(true);
    expect(missaoAtualDe(chave.estado)).toEqual({ tipo: 'garagem' });

    // Balão para a casa: primeiro o balão (parcial), depois a casa (entregou).
    let presente = criarEstadoInicial({
      nivel: 'longo',
      missoes: [{ tipo: 'balaoParaCasa', cor: 'azul', numero: 4 }, { tipo: 'garagem' }],
      baloesVisiveis: ['azul', 'vermelho'],
    });
    expect(alvoAtualDe(presente, MAPA)?.id).toBe('balao-azul');
    const robo = roboCompleta(presente, 3000);
    const certos = robo.eventos.filter(e => e.tipo === 'alvoCerto');
    expect(certos[0]).toMatchObject({ alvo: { id: 'balao-azul' }, parcial: true });
    expect(certos[1]).toMatchObject({ alvo: { id: 'casa-4' } });
    expect(certos[1].parcial).toBeUndefined();
    expect(robo.eventos.filter(e => e.tipo === 'alvoErrado')).toHaveLength(0);
    expect(robo.estado.baloesNoCarro).toEqual([]);
    expect(robo.estado.baloesEntregues).toEqual([{ cor: 'azul', numero: 4 }]);
    expect(robo.estado.feitos).toMatchObject({ baloes: 1, casas: [4] });

    // No meio (balão no carro), parar na casa errada conta tentativa com a fala da casa.
    presente = { ...presente, baloesNoCarro: ['azul'] };
    expect(alvoAtualDe(presente, MAPA)?.id).toBe('casa-4');
    expect(falaDaMissao(presente.missoes[0], { baloesNoCarro: ['azul'] }))
      .toBe('Pegou o balão azul! Agora a casa número quatro.');
    expect(falaDeErro(presente.missoes[0], { tipo: 'casa', numero: 1 }))
      .toBe('Essa é a casa número um. Procura a casa número quatro!');
    expect(falaDeErro(presente.missoes[0], { tipo: 'balao', cor: 'verde' }))
      .toBe('Esse balão é verde. Procura o balão azul!');
  });

  it('ordem das missões respeita a geografia e não repete cor nem número (1.000 sementes)', () => {
    for (const nivel of ['curto', 'medio', 'longo']) {
      for (let semente = 1; semente <= 1000; semente += 1) {
        const p = montarPasseio(nivel, geradorDeterministico(semente));
        const tipos = p.missoes.map(m => m.tipo);
        expect(tipos.at(-1)).toBe('garagem');
        for (let i = 1; i < tipos.length; i += 1) expect(tipos[i]).not.toBe(tipos[i - 1]);
        const daCidade = ['balao', 'loja', 'casa', 'levar', 'estrelas', 'passageiro', 'lama', 'lavaRapido', 'chave'];
        const ultimaDaCidade = Math.max(...tipos.map((t, i) => (daCidade.includes(t) ? i : -1)));
        const ponte = tipos.indexOf('ponte');
        const portao = tipos.indexOf('portao');
        if (nivel === 'curto') {
          expect(ponte).toBe(-1);
          expect(p.ponteBaixa).toBe(true);
        } else {
          expect(ponte).toBe(ultimaDaCidade + 1);
          expect(p.ponteBaixa).toBe(false);
        }
        if (nivel === 'longo') {
          expect(portao).toBe(ponte + 1);
          expect(tipos[ultimaDaCidade]).toBe('chave');
          expect(tipos.slice(0, 8)).toEqual([
            'balao', 'levar', 'loja', 'levar', 'estrelas', 'passageiro', 'lama', 'lavaRapido',
          ]);
          expect(p.portaoAberto).toBe(false);
        } else {
          expect(portao).toBe(-1);
          expect(p.portaoAberto).toBe(true);
        }
        const cores = p.missoes.filter(m => m.cor).map(m => m.cor);
        const numeros = p.missoes.filter(m => m.numero).map(m => m.numero);
        expect(new Set(cores).size).toBe(cores.length);
        expect(new Set(numeros).size).toBe(numeros.length);
        expect(new Set(p.baloesVisiveis).size).toBe(p.baloesVisiveis.length);
        for (const cor of cores) expect(p.baloesVisiveis).toContain(cor);
      }
    }
  });

  it('robô completa passeios médios e longos (com sinal, ponte, chave e portão) sem parada errada', () => {
    for (const nivel of ['medio', 'longo']) {
      for (let semente = 1; semente <= 60; semente += 1) {
        const inicial = criarPasseio({ nivel, sortear: geradorDeterministico(semente * 31 + 7) });
        const { estado, eventos, passos } = roboCompleta(inicial);
        expect(estado.concluido, `${nivel} semente ${semente} (${passos} passos)`).toBe(true);
        expect(eventos.filter(e => e.tipo === 'alvoErrado')).toHaveLength(0);
        expect(eventos.filter(e => e.tipo === 'passeioConcluido')).toHaveLength(1);
        expect(estado.feitos.ponte).toBe(true);
        expect(estado.feitos.portao).toBe(nivel === 'longo');
        const cumpridas = eventos.filter(e => e.tipo === 'missaoCumprida').map(e => e.missao.tipo);
        expect(cumpridas).toEqual(inicial.missoes.map(m => m.tipo));
      }
    }
  });

  it('falas do semáforo, da ponte, da chave e do portão são as do Apêndice A', () => {
    expect(FALAS_SEMAFORO).toEqual({
      espera: 'Sinal vermelho! Vamos esperar.',
      contagem: ['Um…', 'dois…', 'três…'],
      verde: 'Verde! Pode ir!',
    });
    expect(falaDaMissao({ tipo: 'ponte' })).toBe('A ponte está levantada! Toque na alavanca vermelha para baixar.');
    expect(falaDeAcerto({ tipo: 'ponte' })).toBe('A ponte baixou! Pode passar!');
    expect(falaDaMissao({ tipo: 'chave' })).toBe('O portão do parque está trancado. Vamos achar a chave!');
    expect(falaDeAcerto({ tipo: 'chave' })).toBe('Achou a chave! Agora vamos até o portão.');
    expect(falaDeAcerto({ tipo: 'portao' })).toBe('Abriu o portão!');
    const presente = { tipo: 'balaoParaCasa', cor: 'azul', numero: 2 };
    expect(falaDaMissao(presente)).toBe('Leve o balão azul para a casa número dois!');
    expect(falaDeAcerto(presente, { tipo: 'balao' })).toBe('Pegou o balão azul! Agora a casa número dois.');
    expect(falaDeAcerto(presente, { tipo: 'casa' })).toBe('Entregou o balão! Que presente bonito!');
    expect(textoDaMissao(presente)).toBe('Balão azul para a casa 2');
    expect(alvoDaMissao({ tipo: 'ponte' }, MAPA)?.tipo).toBe('alavanca');
    expect(alvoDaMissao({ tipo: 'portao' }, MAPA)?.tipo).toBe('portao');
  });
});

/** Estado da missão dos pulos com o carro já estacionado no parque (vez do dino). */
function estadoNosBlocos(quantidade = 3) {
  const base = criarEstadoInicial({
    nivel: quantidade === 3 ? 'curto' : 'medio',
    missoes: [{ tipo: 'pulos', quantidade }, { tipo: 'garagem' }],
    baloesVisiveis: [],
  });
  return pularParaMissao(base, 'pulos');
}

/** Toca um bloco e deixa o pulo (e a festa, se houver) terminar. */
function pularNoBloco(estado, numero) {
  const toque = avancarPasseio(estado, 1 / 30, { tocou: `bloco-${numero}` }, MAPA);
  const resto = rodar(toque.estado, {}, { parar: e => !e.blocos.pulo, passos: 200 });
  return { estado: resto.estado, eventos: [...toque.eventos, ...resto.eventos] };
}

describe('Passeio na Cidade — parque, dino e pulos (Etapa 6)', () => {
  it('na missão dos pulos o carro estaciona no parque, mesmo segurando ▲, e as setas esperam', () => {
    const base = criarEstadoInicial({
      nivel: 'curto',
      missoes: [{ tipo: 'pulos', quantidade: 3 }, { tipo: 'garagem' }],
      baloesVisiveis: [],
      noInicial: 'ponteNorte',
    });
    expect(alvoAtualDe(base, MAPA)).toMatchObject({ tipo: 'bloco', numero: 1 });
    // Antes de chegar, tocar num bloco não faz nada (nem conta tentativa).
    const cedo = avancarPasseio(base, 1 / 30, { tocou: 'bloco-1' }, MAPA);
    expect(cedo.eventos).toContainEqual({ tipo: 'toqueSemEfeito', alvo: 'bloco', numero: 1 });
    expect(cedo.estado.tentativas).toBe(0);
    expect(cedo.estado.blocos.pulo).toBeNull();

    const ida = rodar(base, { seta: 'cima', segurando: true }, { parar: e => e.blocos.ativo, passos: 900 });
    expect(ida.estado.carro.no).toBe(NO_PARQUE);
    expect(ida.estado.blocos.ativo).toBe(true);
    expect(ida.eventos.filter(e => e.tipo === 'chegouNoParque')).toHaveLength(1);
    expect(blocosTocaveis(ida.estado, MAPA)).toBe(true);
    expect(Object.values(saidasDisponiveis(ida.estado, MAPA)).some(Boolean)).toBe(false);
    // Segurando a seta, o carro continua estacionado.
    const insiste = rodar(ida.estado, { seta: 'cima', segurando: true }, { passos: 60 });
    expect(insiste.estado.carro.no).toBe(NO_PARQUE);
    expect(insiste.eventos.some(e => e.tipo === 'semRua' || e.tipo === 'partiu')).toBe(false);
  });

  it('pulos em ordem 1..N: cada toque certo é um pulo de DURACAO_PULO_DINO e o último tem festa', () => {
    for (const quantidade of [3, 5]) {
      let estado = estadoNosBlocos(quantidade);
      expect(estado.blocos).toMatchObject({ ativo: true, proximo: 1, emCima: 0, pulo: null });

      for (let numero = 1; numero <= quantidade; numero += 1) {
        const toque = avancarPasseio(estado, 1 / 30, { tocou: `bloco-${numero}` }, MAPA);
        expect(toque.eventos).toContainEqual({ tipo: 'puloComecou', numero });
        expect(toque.estado.blocos.pulo).toMatchObject({ de: numero - 1, para: numero, festa: false });
        // Tocar de novo no meio do pulo não vale nada (nem tentativa).
        const noAr = avancarPasseio(toque.estado, 1 / 30, { tocou: `bloco-${numero + 1}` }, MAPA);
        expect(noAr.estado.tentativas).toBe(0);
        expect(noAr.eventos.some(e => e.tipo === 'puloErrado')).toBe(false);

        // O pulo dura DURACAO_PULO_DINO: 27 quadros de 1/30 s depois do toque.
        let pouso = { estado: toque.estado, eventos: [] };
        let quadros = 0;
        while (!pouso.eventos.some(x => x.tipo === 'puloCerto') && quadros < 60) {
          pouso = avancarPasseio(pouso.estado, 1 / 30, {}, MAPA);
          quadros += 1;
        }
        expect(pouso.eventos).toContainEqual({ tipo: 'puloCerto', numero });
        expect(quadros).toBe(Math.round(DURACAO_PULO_DINO * 30));
        estado = pouso.estado;
        expect(estado.blocos.emCima).toBe(numero);
        expect(estado.blocos.proximo).toBe(numero + 1);
      }

      // No último bloco: pulo duplo de festa, depois a missão acaba e as setas voltam.
      expect(estado.blocos.pulo).toMatchObject({ festa: true, de: quantidade, para: quantidade });
      expect(estado.blocos.pulo.duracao).toBe(DURACAO_FESTA_DINO);
      const fim = rodar(estado, {}, { parar: e => !e.blocos.pulo, passos: 60 });
      expect(fim.eventos).toContainEqual({ tipo: 'pulosCompletos', quantidade });
      expect(fim.eventos.some(e => e.tipo === 'missaoCumprida' && e.missao.tipo === 'pulos')).toBe(true);
      expect(fim.estado.blocos.ativo).toBe(false);
      expect(fim.estado.feitos.pulos).toBe(true);
      expect(missaoAtualDe(fim.estado)).toEqual({ tipo: 'garagem' });
      expect(saidasDisponiveis(fim.estado, MAPA).cima).toBe(true);
      expect(blocosTocaveis(fim.estado, MAPA)).toBe(false);
    }
  });

  it('toque fora de ordem não avança, conta tentativa e liga a ajuda na segunda vez', () => {
    let estado = pularNoBloco(estadoNosBlocos(5), 1).estado;
    const erro1 = avancarPasseio(estado, 1 / 30, { tocou: 'bloco-4' }, MAPA);
    expect(erro1.eventos).toContainEqual(expect.objectContaining({
      tipo: 'puloErrado', numero: 4, esperado: 2, tentativas: 1,
    }));
    expect(erro1.estado.blocos).toMatchObject({ emCima: 1, proximo: 2, pulo: null });
    expect(erro1.estado.ajudaVisivel).toBe(false);

    // Tocar no bloco onde ele já está também é fora de ordem.
    const erro2 = avancarPasseio(erro1.estado, 1 / 30, { tocou: 'bloco-1' }, MAPA);
    expect(erro2.eventos).toContainEqual(expect.objectContaining({ tipo: 'puloErrado', numero: 1, esperado: 2 }));
    expect(erro2.eventos).toContainEqual(expect.objectContaining({ tipo: 'mostrarAjuda', motivo: 'tentativas' }));
    expect(erro2.estado.ajudaVisivel).toBe(true);
    expect(alvoAtualDe(erro2.estado, MAPA)).toMatchObject({ tipo: 'bloco', numero: 2 });

    // A ajuda não tira nada: o certo continua valendo.
    estado = pularNoBloco(erro2.estado, 2).estado;
    expect(estado.blocos.emCima).toBe(2);
    expect(estado.ajudaVisivel).toBe(true);
  });

  it('nos blocos, parado 12 s repete o pedido e 24 s liga a ajuda; o pulo no ar não conta', () => {
    let estado = estadoNosBlocos(3);
    const eventos = [];
    for (let i = 0; i < Math.round(TEMPO_INATIVIDADE_AJUDA / 0.1); i += 1) {
      const p = avancarPasseio(estado, 0.1, {}, MAPA);
      estado = p.estado;
      eventos.push(...p.eventos);
    }
    expect(eventos.filter(e => e.tipo === 'inatividade')).toHaveLength(1);
    expect(eventos.some(e => e.tipo === 'mostrarAjuda' && e.motivo === 'inatividade')).toBe(true);
    expect(estado.tentativas).toBe(0);

    const noAr = avancarPasseio(estadoNosBlocos(3), 0.1, { tocou: 'bloco-1' }, MAPA).estado;
    const durante = avancarPasseio(noAr, 0.1, {}, MAPA).estado;
    expect(durante.inativo).toBe(0);
  });

  it('falas dos pulos são as do Apêndice A', () => {
    const pulos = { tipo: 'pulos', quantidade: 3 };
    expect(falaDaMissao(pulos)).toBe('Ajude o dino a pular! Toque no bloco número um.');
    expect(falaDaMissao(pulos, { proximoBloco: 3 })).toBe('Ajude o dino a pular! Toque no bloco número três.');
    expect(falaDoPulo(1)).toBe('Um!');
    expect(falaDoPulo(3)).toBe('Três!');
    expect(falaDePuloErrado(4, 3)).toBe('Esse é o quatro. Agora é o três!');
    expect(falaDeAcerto(pulos)).toBe('Um, dois, três! O dino adorou!');
    expect(falaDeAcerto({ tipo: 'pulos', quantidade: 5 })).toBe('Um, dois, três, quatro, cinco! O dino adorou!');
    expect(textoDaMissao(pulos)).toBe('Pulos do dino: 1-2-3');
  });

  it('a câmera dos pulos olha na mesma direção da do jogo, mais perto, com os blocos e o dino', () => {
    const carro = { x: -1.1, z: MAPA.parque.ruaZ };
    for (const [l, a] of [[1366, 768], [1920, 1080], [1180, 820], [400, 760]]) {
      const pulos = calcularPosePulos({ mapa: MAPA, carro, larguraTela: l, alturaTela: a });
      const jogo = calcularPoseCamera({ vista: 'jogo', mapa: MAPA, carro: { ...carro, y: 0 }, larguraTela: l, alturaTela: a });
      const dir = pose => ['x', 'y', 'z'].map(k => (pose.posicao[k] - pose.foco[k]) / pose.distancia);
      dir(pulos).forEach((v, i) => expect(v).toBeCloseTo(dir(jogo)[i], 6));
      // Largura visível no foco cobre do bloco 4 (x = 4,8) ao dino no chão (x = 14,4).
      const meiaLargura = pulos.distancia * Math.tan((FOV_PADRAO * Math.PI) / 360) * (l / a);
      for (const p of [...MAPA.blocos, MAPA.dinoInicial]) {
        expect(Math.abs(p.x - pulos.foco.x)).toBeLessThan(meiaLargura);
      }
      if (l > a) expect(pulos.distancia).toBeLessThan(jogo.distancia);
      // Na tela larga o carrinho estacionado também aparece.
      if (l / a >= 1.2) expect(Math.abs(carro.x - pulos.foco.x)).toBeLessThan(meiaLargura);
    }
  });

  it('o dino começa no chão, perto do bloco 1, longe de obstáculos altos', () => {
    const bloco1 = MAPA.blocos.find(b => b.numero === 1);
    const d = Math.hypot(MAPA.dinoInicial.x - bloco1.x, MAPA.dinoInicial.z - bloco1.z);
    expect(d).toBeGreaterThan(1.7);
    expect(d).toBeLessThan(3.5);
    expect(MAPA.dinoInicial.rotacaoY).toBe(0);
    for (const arvore of MAPA.arvores) {
      expect(Math.hypot(arvore.x - MAPA.dinoInicial.x, arvore.z - MAPA.dinoInicial.z)).toBeGreaterThan(2);
    }
  });
});

describe('Passeio na Cidade — passeios por nível e Passeio livre (Etapa 7)', () => {
  it('1.000 sementes por nível: missões válidas, ordem geográfica e o robô conclui sempre', () => {
    for (const nivel of ['curto', 'medio', 'longo']) {
      // O passeio depende só das missões e balões sorteados: cada passeio diferente roda uma vez.
      const jaRodados = new Set();
      for (let semente = 1; semente <= 1000; semente += 1) {
        const plano = montarPasseio(nivel, geradorDeterministico(semente * 7919 + 13));
        const tipos = plano.missoes.map(m => m.tipo);
        expect(tipos.slice(-2)).toEqual(['pulos', 'garagem']);
        expect(plano.missoes.at(-2).quantidade).toBe(BLOCOS_POR_NIVEL[nivel]);
        const numerosValidos = nivel === 'curto' ? CASAS_CURTO : CASAS_COMPLETO;
        for (const m of plano.missoes) {
          if (m.cor) expect(CORES_BALAO).toContain(m.cor);
          if (m.numero) expect(numerosValidos).toContain(m.numero);
        }
        expect(plano.baloesVisiveis).toHaveLength({ curto: 1, medio: 2, longo: 4 }[nivel]);

        const chave = JSON.stringify(plano);
        if (jaRodados.has(chave)) continue;
        jaRodados.add(chave);
        const inicial = criarEstadoInicial(plano);
        const { estado, eventos, passos } = roboCompleta(inicial, 4000, 0.1);
        expect(estado.concluido, `${nivel} semente ${semente} (${passos} passos)`).toBe(true);
        let errados = 0;
        let concluidos = 0;
        const cumpridas = [];
        for (const e of eventos) {
          if (e.tipo === 'alvoErrado' || e.tipo === 'puloErrado') errados += 1;
          else if (e.tipo === 'passeioConcluido') concluidos += 1;
          else if (e.tipo === 'missaoCumprida') cumpridas.push(e.missao.tipo);
        }
        expect(errados).toBe(0);
        expect(concluidos).toBe(1);
        expect(cumpridas).toEqual(tipos);
        expect(estado.feitos.pulos).toBe(true);
      }
      // Na Fase C (até a E1), loja e entrega sorteiam o lugar na execução em vez de variar no plano estático.
      expect(jaRodados.size).toBeGreaterThan({ curto: 3, medio: 10, longo: 40 }[nivel]);
    }
  }, 60000);

  it('a velocidade do carro segue o nível do passeio', () => {
    for (const nivel of ['curto', 'medio', 'longo', 'livre']) {
      const inicial = { ...criarEstadoInicial({ nivel, noInicial: 'x22z-22' }) };
      const { estado } = rodar(inicial, { seta: 'cima', segurando: true }, { passos: 30 });
      expect(estado.carro.velocidade).toBeCloseTo(VELOCIDADE_POR_NIVEL[nivel], 6);
    }
    expect(VELOCIDADE_POR_NIVEL.curto).toBeLessThan(VELOCIDADE_POR_NIVEL.medio);
    expect(VELOCIDADE_POR_NIVEL.medio).toBeLessThan(VELOCIDADE_POR_NIVEL.longo);
  });

  it('Passeio livre: sem missões, nunca conclui (não registra rodada), nem na garagem', () => {
    const livre = criarPasseio({ nivel: 'livre' });
    expect(livre.missoes).toEqual([]);
    expect(livre.portao.aberto).toBe(true);
    expect(livre.ponte.baixa).toBe(true);
    // Dirige da largada até a garagem segurando ▲ e fica lá um tempo.
    const ida = rodar(livre, { seta: 'cima', segurando: true }, { passos: 1500 });
    expect(ida.estado.carro.no).toBe(NO_GARAGEM);
    const espera = rodar(ida.estado, {}, { passos: 600, dt: 0.1 });
    const eventos = [...ida.eventos, ...espera.eventos];
    expect(eventos.some(e => e.tipo === 'passeioConcluido' || e.tipo === 'missaoCumprida')).toBe(false);
    expect(eventos.some(e => e.tipo === 'inatividade' || e.tipo === 'mostrarAjuda')).toBe(false);
    expect(espera.estado.concluido).toBe(false);
    // As setas continuam valendo: dá para ir embora quando quiser.
    expect(saidasDisponiveis(espera.estado, MAPA).baixo).toBe(true);
  });

  it('Passeio livre: a alavanca sobe e desce a ponte, mas nunca com o carro em cima', () => {
    let estado = { ...criarPasseio({ nivel: 'livre' }), carro: { ...criarEstadoInicial().carro, no: 'ponteNorte' } };
    expect(alavancaAtiva(estado, MAPA)).toBe(true);
    let toque = avancarPasseio(estado, 1 / 30, { tocou: 'alavanca' }, MAPA);
    expect(toque.eventos).toContainEqual({ tipo: 'ponteSubindo' });
    expect(toque.estado.ponte).toMatchObject({ baixa: false, subindo: true });
    // Subindo, já não dá para entrar nela, e a alavanca espera.
    expect(saidasDisponiveis(toque.estado, MAPA).cima).toBe(false);
    expect(alavancaAtiva(toque.estado, MAPA)).toBe(false);
    const subiu = rodar(toque.estado, {}, { parar: e => !e.ponte.subindo });
    expect(subiu.eventos.filter(e => e.tipo === 'ponteSubiu')).toHaveLength(1);
    expect(subiu.estado.ponte).toMatchObject({ baixa: false, progresso: 0 });
    expect(carroNaCabeceiraDaPonte(subiu.estado, MAPA)).toBe(true);

    // Levantada: baixa de novo pela alavanca (como na missão da ponte, mas sem missão).
    toque = avancarPasseio(subiu.estado, 1 / 30, { tocou: 'alavanca' }, MAPA);
    expect(toque.eventos).toContainEqual({ tipo: 'ponteBaixando' });
    const desceu = rodar(toque.estado, {}, { parar: e => e.ponte.baixa });
    expect(desceu.estado.ponte.baixa).toBe(true);
    expect(desceu.eventos.some(e => e.tipo === 'missaoCumprida')).toBe(false);

    // Com o carro atravessando a ponte, a alavanca não faz nada.
    estado = avancarPasseio(desceu.estado, 1 / 30, { seta: 'cima', segurando: false }, MAPA).estado;
    estado = rodar(estado, {}, { passos: 10 }).estado;
    expect(estado.carro.trecho).toMatchObject({ de: 'ponteNorte', para: 'ponteSul' });
    expect(alavancaAtiva(estado, MAPA)).toBe(false);
    const naPonte = avancarPasseio(estado, 1 / 30, { tocou: 'alavanca' }, MAPA);
    expect(naPonte.eventos).toContainEqual({ tipo: 'toqueSemEfeito', alvo: 'alavanca' });
    expect(naPonte.estado.ponte.baixa).toBe(true);

    // Fora do Passeio livre, a ponte baixa nunca sobe.
    const medio = { ...criarEstadoInicial({ nivel: 'medio', ponteBaixa: true }), carro: { ...criarEstadoInicial().carro, no: 'ponteNorte' } };
    expect(alavancaAtiva(medio, MAPA)).toBe(false);
  });

  it('Passeio livre: o carro para no parque (segurando passa direto) e o dino pula para qualquer bloco', () => {
    const livre = criarPasseio({ nivel: 'livre' });
    expect(blocosTocaveis(livre, MAPA)).toBe(false);
    // Um toque em ▲ na cabeceira da ponte: atravessa e para na entrada do parque.
    const daPonte = { ...livre, carro: { ...livre.carro, no: 'ponteNorte' } };
    const toque = avancarPasseio(daPonte, 1 / 30, { seta: 'cima', segurando: false }, MAPA).estado;
    expect(rodar(toque, {}, { parar: e => Boolean(e.carro.no), passos: 900 }).estado.carro.no).toBe(NO_PARQUE);
    // Segurando ▲, passa direto até a garagem.
    const segurando = rodar(daPonte, { seta: 'cima', segurando: true }, { passos: 900 });
    expect(segurando.estado.carro.no).toBe(NO_GARAGEM);
    const noParque = { ...livre, carro: { ...livre.carro, no: NO_PARQUE } };
    expect(carroNoParque(noParque)).toBe(true);
    expect(blocosTocaveis(noParque, MAPA)).toBe(true);
    // O carro não estaciona sozinho: as setas seguem valendo.
    expect(saidasDisponiveis(noParque, MAPA).cima).toBe(true);
    let estado = pularNoBloco(noParque, 4);
    expect(estado.eventos).toContainEqual({ tipo: 'puloCerto', numero: 4 });
    expect(estado.estado.blocos.emCima).toBe(4);
    estado = pularNoBloco(estado.estado, 2);
    expect(estado.estado.blocos.emCima).toBe(2);
    expect(estado.eventos.some(e => e.tipo === 'puloErrado' || e.tipo === 'missaoCumprida')).toBe(false);
    expect(estado.estado.tentativas).toBe(0);
  });
});

describe('Passeio na Cidade — desempenho', () => {
  /** Registra quadros de `ms` até somar `segundos` (depois do aquecimento); devolve as respostas. */
  function alimentar(avaliador, ms, segundos) {
    const respostas = [];
    for (let i = 0; i < QUADROS_DE_AQUECIMENTO; i += 1) respostas.push(avaliador.registrar(200));
    const quadros = Math.ceil((segundos * 1000) / ms) + 1; // +1: a soma em ponto flutuante fica um tiquinho abaixo
    for (let i = 0; i < quadros; i += 1) respostas.push(avaliador.registrar(ms));
    return respostas;
  }

  it('passa para a econômica quando a média dos primeiros 3 s passa de 24 ms, uma vez só', () => {
    const avaliador = criarAvaliadorDeQualidade();
    const respostas = alimentar(avaliador, 30, JANELA_QUALIDADE_S);
    expect(respostas.filter(r => r === 'economica')).toHaveLength(1);
    // Decide no quadro que fecha os 3 s, nem antes nem depois.
    const indice = respostas.indexOf('economica');
    expect(indice - QUADROS_DE_AQUECIMENTO + 1).toBe(Math.ceil((JANELA_QUALIDADE_S * 1000) / 30));
    expect(avaliador.decisao).toBe('economica');
    expect(avaliador.mediaMs).toBeCloseTo(30, 6);
    // Não volta, nem decide de novo.
    expect(alimentar(avaliador, 30, 3).every(r => r === null)).toBe(true);
    expect(avaliador.decisao).toBe('economica');
  });

  it('fica na alta com 60 qps, e a decisão também não muda depois', () => {
    const avaliador = criarAvaliadorDeQualidade();
    expect(alimentar(avaliador, 1000 / 60, JANELA_QUALIDADE_S).every(r => r === null)).toBe(true);
    expect(avaliador.decisao).toBe('alta');
    expect(alimentar(avaliador, 40, 5).every(r => r === null)).toBe(true);
    expect(avaliador.decisao).toBe('alta');
  });

  it('não decide antes de 3 s e ignora o aquecimento e as pausas', () => {
    const avaliador = criarAvaliadorDeQualidade();
    // Aquecimento lento (shaders compilando) não pesa na média.
    for (let i = 0; i < QUADROS_DE_AQUECIMENTO; i += 1) avaliador.registrar(INTERVALO_DE_PAUSA_MS);
    for (let t = 0; t < 2900; t += 16) expect(avaliador.registrar(16)).toBeNull();
    // Uma pausa no meio (intervalo longo) não é quadro lento.
    expect(avaliador.registrar(5000)).toBeNull();
    expect(avaliador.decisao).toBeNull();
    for (let i = 0; i < 20; i += 1) avaliador.registrar(16);
    expect(avaliador.decisao).toBe('alta');
    expect(avaliador.mediaMs).toBeLessThan(LIMITE_QUADRO_MS);
  });

  it('o medidor dá média, pior segundo e quadro mais lento, sem contar pausas', () => {
    const medidor = criarMedidorDeQuadros({ aquecimento: 0 });
    for (let i = 0; i < 120; i += 1) medidor.registrar(1000 / 60); // 2 s a 60 qps
    for (let i = 0; i < 30; i += 1) medidor.registrar(1000 / 30); // 1 s a 30 qps
    medidor.registrar(80); // uma travadinha
    medidor.registrar(3000); // pausa: fora da conta
    const r = medidor.resumo();
    expect(r.segundos).toBeCloseTo(3.08, 2);
    expect(r.qpsMedio).toBeCloseTo(151 / 3.08, 1);
    expect(r.piorQps).toBeLessThanOrEqual(31);
    expect(r.piorQps).toBeGreaterThan(25);
    expect(r.piorQuadroMs).toBe(80);
  });
});

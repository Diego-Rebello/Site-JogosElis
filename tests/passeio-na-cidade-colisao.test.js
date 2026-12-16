import { describe, expect, it } from 'vitest';
import {
  MAPA,
  retanguloDaConstrucao,
} from '../rael/passeio-na-cidade/mapa.js';
import {
  RAIO_CARRO,
  criarMundoDeColisao,
  pontoDeRuaMaisPerto,
  resolverColisao,
} from '../rael/passeio-na-cidade/colisao.js';

describe('Passeio na Cidade — colisão macia e grade (Etapa A2)', () => {
  const mundo = criarMundoDeColisao(MAPA);

  it('deixa o carro andar livre pelas faixas das ruas, pelo lava-rápido e pela ponte baixada', () => {
    const pontosLivres = [
      [MAPA.carroInicial.x, MAPA.carroInicial.z],
      [-1.1, -12],
      [1.1, -12],
      [-23.1, -11], // faixa descendo pelo lava-rápido
      [-20.9, -11], // faixa subindo pelo lava-rápido
      [0, 14.5], // meio da ponte baixada
      [10, -20.9], // rua z = -22 faixa sul
      [-10, 1.1], // rua z = 0 faixa sul
    ];
    for (const [x, z] of pontosLivres) {
      const res = resolverColisao(mundo, x, z, RAIO_CARRO, { ponteBaixa: true, portaoAberto: true });
      expect(res.bateu, `ponto (${x}, ${z}) não deveria colidir`).toBe(false);
    }
  });

  it('empurra o carro para fora de casas, prédios, lojas, hospital e garagem', () => {
    const construcoes = [
      MAPA.construcoes[1], // casa longe da borda externa do mapa
      MAPA.lojas[0],
      MAPA.hospital,
      MAPA.garagem,
    ];
    for (const c of construcoes) {
      const ret = retanguloDaConstrucao(c);
      const cx = (ret.x0 + ret.x1) / 2;
      const cz = (ret.z0 + ret.z1) / 2;
      const res = resolverColisao(mundo, cx, cz, RAIO_CARRO);
      expect(res.bateu).toBe(true);
      const aindaDentro = res.x > ret.x0 - 0.1 && res.x < ret.x1 + 0.1
        && res.z > ret.z0 - 0.1 && res.z < ret.z1 + 0.1;
      expect(aindaDentro).toBe(false);
    }
    // Casa da beira: bloqueia quem se aproxima pela calçada/rua (x = -36.8 sem árvore na frente)
    const casaLivre = MAPA.construcoes[1];
    const retLivre = retanguloDaConstrucao(casaLivre);
    const encostado = resolverColisao(mundo, casaLivre.x, retLivre.z1 + 0.4, RAIO_CARRO);
    expect(encostado.bateu).toBe(true);
    expect(encostado.z).toBeGreaterThanOrEqual(retLivre.z1 + RAIO_CARRO - 1e-6);
  });

  it('empurra para fora de árvores, postes, semáforo, cercas, rio, interdições e bordas do mapa', () => {
    // Árvore grande: só o tronco segura (o carro encosta a ~1,25 m do centro, não a 1,42 m).
    const arvore = MAPA.arvores.find(a => !a.pequena);
    expect(resolverColisao(mundo, arvore.x, arvore.z).bateu).toBe(true);
    const encostaNaArvore = resolverColisao(mundo, arvore.x + 1.3, arvore.z);
    expect(encostaNaArvore.tipo === 'arvore' && encostaNaArvore.bateu).toBe(false);
    // Arbusto (árvore pequena): o carro passa por cima, nenhuma forma 'arvore' em volta dele.
    const arbusto = MAPA.arvores.find(a => a.pequena);
    expect(mundo.formas.some(f => f.tipo === 'arvore' && Math.hypot(f.x - arbusto.x, f.z - arbusto.z) < 0.01)).toBe(false);
    expect(mundo.formas.filter(f => f.tipo === 'arvore')).toHaveLength(MAPA.arvores.filter(a => !a.pequena).length);

    const poste = MAPA.postes[0];
    expect(resolverColisao(mundo, poste.x, poste.z).bateu).toBe(true);

    expect(resolverColisao(mundo, MAPA.semaforo.x, MAPA.semaforo.z).bateu).toBe(true);

    const cerca = MAPA.cercas[0];
    expect(resolverColisao(mundo, (cerca.x0 + cerca.x1) / 2, cerca.z).bateu).toBe(true);

    // Margem do rio fora da ponte (ex: x = 15, z = 12)
    const rio = resolverColisao(mundo, 15, MAPA.rio.norte);
    expect(rio.bateu).toBe(true);
    expect(rio.tipo).toBe('rio');

    // Corrimão lateral da ponte
    const corrimao = resolverColisao(mundo, MAPA.ponte.x + MAPA.meiaRua, 14.5);
    expect(corrimao.bateu).toBe(true);

    // Interdição na ponta de rua
    const interd = MAPA.interdicoes[0];
    expect(resolverColisao(mundo, interd.x, interd.z).bateu).toBe(true);

    // Borda externa do mapa
    const borda = resolverColisao(mundo, MAPA.limites.xMax + 5, 0);
    expect(borda.bateu).toBe(true);
    expect(borda.x).toBeLessThanOrEqual(MAPA.limites.xMax - RAIO_CARRO + 1e-6);
    expect(borda.tipo).toBe('borda');
  });

  it('bloqueia na ponte levantada e no portão trancado e libera quando abertos', () => {
    const naPonteNorte = resolverColisao(mundo, MAPA.ponte.x, MAPA.rio.norte, RAIO_CARRO, {
      ponteBaixa: false,
      portaoAberto: true,
    });
    expect(naPonteNorte.bateu).toBe(true);
    expect(naPonteNorte.tipo).toBe('ponte');

    const noPortao = resolverColisao(mundo, MAPA.portao.x, MAPA.portao.z, RAIO_CARRO, {
      ponteBaixa: true,
      portaoAberto: false,
    });
    expect(noPortao.bateu).toBe(true);
    expect(noPortao.tipo).toBe('portao');

    expect(resolverColisao(mundo, MAPA.portao.x, MAPA.portao.z, RAIO_CARRO, {
      ponteBaixa: true,
      portaoAberto: true,
    }).bateu).toBe(false);
  });

  it('pontoDeRuaMaisPerto devolve ponto livre na faixa correta a partir de qualquer lugar', () => {
    const casos = [
      [-10, -10, Math.PI],
      [35, -35, -Math.PI / 2],
      [-35, 30, 0],
      [15, 35, Math.PI / 2],
    ];
    for (const [x, z, rumo] of casos) {
      const p = pontoDeRuaMaisPerto(x, z, rumo, MAPA);
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.z)).toBe(true);
      expect(Number.isFinite(p.rumo)).toBe(true);
      expect(resolverColisao(mundo, p.x, p.z, RAIO_CARRO).bateu).toBe(false);
    }
  });

  it('pontoDeRuaMaisPerto não devolve o carro virado para a barreira da rua interditada', () => {
    // Carro preso de frente para a interdição oeste da rua z = 0 (piloto da revisão: o primeiro ↑
    // depois do botão prendia o carro de novo no mesmo lugar).
    const p = pontoDeRuaMaisPerto(-39.75, -1.1, Math.PI / 2, MAPA);
    const fx = -Math.sin(p.rumo);
    const fz = -Math.cos(p.rumo);
    expect(fx).toBeGreaterThan(0.99); // virado para o leste, para dentro da cidade
    for (const d of [2, 4, 6, 10]) {
      expect(resolverColisao(mundo, p.x + fx * d, p.z + fz * d, RAIO_CARRO).bateu).toBe(false);
    }
    // Na mão da direita de quem vai para o leste (z = +1,1).
    expect(p.z).toBeCloseTo(MAPA.faixaDireita, 5);

    // Longe de barreira, continua na mão mais alinhada com o rumo de antes.
    const meio = pontoDeRuaMaisPerto(-12, -1.6, Math.PI / 2, MAPA);
    expect(Math.abs(meio.rumo - Math.PI / 2)).toBeLessThan(1e-6);
  });
});

// N4A — O mar que desce: escavação do poço, furo no fundo, parede do mergulho, câmera e Mesa M7.
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import {
  BURACO_AZUL, CAVERNA_AZUL, LUGARES_AZUL, POCO_AZUL, buracoAzul, raioLivreNoPoco,
} from '../Games/ilhas-dos-dragoes/buraco-azul.js';
import { prenderCameraNoBuraco } from '../Games/ilhas-dos-dragoes/cena/camera.js';
import { criarTerreno } from '../Games/ilhas-dos-dragoes/cena/terreno.js';
import { contaDoLugar, quadradoDoLugar } from '../Games/ilhas-dos-dragoes/travessia.js';
import { alturaDoTerreno, criarSorteio, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { criarEstadoDoVoo, passoDoVoo } from '../Games/ilhas-dos-dragoes/voo.js';

const { ilhaDasPegadas, jardimGigante } = pedacoAlem;

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras([ilhaDasPegadas(), jardimGigante(), buracoAzul()]);
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N4A — relevo e furo do Buraco Azul', () => {
  it('o chão chega a −60 m dentro do poço e não altera alturas fora de 60 m do centro', () => {
    expect(alturaDoTerreno(POCO_AZUL.x, POCO_AZUL.z)).toBeLessThan(-59);
    // Sem o buraco azul, alturas da Ilha das Pegadas ficam intactas
    const hCom = alturaDoTerreno(1235, 20);
    definirIlhasExtras([ilhaDasPegadas(), jardimGigante()]);
    const hSem = alturaDoTerreno(1235, 20);
    expect(hCom).toBe(hSem);
  });

  it('o terreno da folha 2 cria o fundo com furo circular centrado no anel', () => {
    const t = criarTerreno(new THREE.Scene(), BURACO_AZUL, {
      folha: 2,
      corDoFundo: 0x2a5f7c,
      furoDoFundo: { x: BURACO_AZUL.x, z: BURACO_AZUL.z, raio: POCO_AZUL.raioFuroFundo },
    });
    expect(t.fundo.geometry).toBeInstanceOf(THREE.ShapeGeometry);
    expect(t.fundo.position.x).toBe(1600);
  });

  it('a Mesa marca o Buraco Azul em M7 com 1.000 m a partir do acampamento', () => {
    expect(quadradoDoLugar('azul')).toBe('M7');
    expect(contaDoLugar('azul').metros).toBe(1000);
  });
});

describe('N4A — física da parede, câmera e limite do Passeio', () => {
  const ctxMergulho = (fundoMaximo = null) => ({
    alturaDoChao: alturaDoTerreno,
    idade: 'adulto',
    poderes: ['mergulho'],
    parede: true,
    fundoMaximo,
    caverna: CAVERNA_AZUL,
    poco: { x: POCO_AZUL.x, z: POCO_AZUL.z, raio: POCO_AZUL.raio, fundoY: POCO_AZUL.fundoY, raioLivre: raioLivreNoPoco },
  });

  it('20 descidas sorteadas não têm pulo de y (> 0,12 m por quadro)', () => {
    const sorteio = criarSorteio(4041);
    for (let t = 0; t < 20; t += 1) {
      let s = criarEstadoDoVoo({ x: POCO_AZUL.x, y: -2, z: POCO_AZUL.z, direcao: sorteio() * 360, modo: 'mergulho' });
      for (let i = 0; i < 60; i += 1) {
        const antesY = s.y;
        const r = passoDoVoo(s, {
          frente: sorteio() > 0.3,
          esquerda: sorteio() > 0.6,
          direita: sorteio() > 0.6,
          descer: true,
        }, 1 / 60, ctxMergulho());
        expect(Math.abs(r.estadoDoVoo.y - antesY)).toBeLessThanOrEqual(0.1201);
        s = r.estadoDoVoo;
      }
    }
  });

  it('de frente para a parede por 20 s mantém a profundidade e distância >= 0,5 m da rocha', () => {
    let s = criarEstadoDoVoo({ x: POCO_AZUL.x, y: -32, z: POCO_AZUL.z, direcao: 0, modo: 'mergulho' });
    for (let i = 0; i < 20 * 60; i += 1) {
      s = passoDoVoo(s, { frente: true }, 1 / 60, ctxMergulho()).estadoDoVoo;
    }
    expect(Math.abs(s.y - (-32))).toBeLessThan(0.5);
    const dist = Math.hypot(s.x - POCO_AZUL.x, s.z - POCO_AZUL.z);
    expect(dist).toBeLessThanOrEqual(raioLivreNoPoco(s.y) + 0.05);
    expect(s.y - alturaDoTerreno(s.x, s.z)).toBeGreaterThanOrEqual(0.5);
  });

  it('subir com Espaço funciona do fundo e Passeio segura aos 30 m com correnteza', () => {
    let s = criarEstadoDoVoo({ x: POCO_AZUL.x, y: -56, z: POCO_AZUL.z, direcao: 90, modo: 'mergulho' });
    for (let i = 0; i < 120; i += 1) {
      s = passoDoVoo(s, { subir: true }, 1 / 60, ctxMergulho()).estadoDoVoo;
    }
    expect(s.y).toBeGreaterThan(-48);

    let sp = criarEstadoDoVoo({ x: POCO_AZUL.x, y: -25, z: POCO_AZUL.z, direcao: 0, modo: 'mergulho' });
    let emitiu = false;
    for (let i = 0; i < 300; i += 1) {
      const r = passoDoVoo(sp, { descer: true }, 1 / 60, ctxMergulho(30));
      sp = r.estadoDoVoo;
      if (r.eventos.some(e => e.tipo === 'correntezaFundo')) emitiu = true;
    }
    expect(sp.y).toBeGreaterThanOrEqual(-30.01);
    expect(emitiu).toBe(true);
  });

  it('câmera em 2.000 posições fica dentro do poço com água entre ela e a parede', () => {
    const sorteio = criarSorteio(4042);
    const buraco = {
      poco: { x: POCO_AZUL.x, z: POCO_AZUL.z, raio: POCO_AZUL.raio, fundoY: POCO_AZUL.fundoY, raioLivre: raioLivreNoPoco },
      caverna: CAVERNA_AZUL,
    };
    for (let i = 0; i < 2000; i += 1) {
      const y = -9 - sorteio() * 49;
      const a = sorteio() * Math.PI * 2;
      const rD = sorteio() * (raioLivreNoPoco(y) - 1);
      const dragao = { x: POCO_AZUL.x + Math.cos(a) * rD, y, z: POCO_AZUL.z + Math.sin(a) * rD };
      const cam = { x: dragao.x + Math.cos(a) * 14, y: y + 1.5, z: dragao.z + Math.sin(a) * 14 };
      prenderCameraNoBuraco(cam, dragao, buraco);
      const rCam = Math.hypot(cam.x - POCO_AZUL.x, cam.z - POCO_AZUL.z);
      // Com a Elis na frente da boca, a câmera pode recuar pelo corredor da caverna, que é água.
      const noCorredor = cam.x > POCO_AZUL.x && cam.x <= CAVERNA_AZUL.fundoX - 1.19
        && Math.abs(cam.z - CAVERNA_AZUL.z) <= CAVERNA_AZUL.meiaLargura - 1.19
        && cam.y >= CAVERNA_AZUL.yMin + 1.19 && cam.y <= CAVERNA_AZUL.yMax - 1.19;
      if (!noCorredor) expect(rCam).toBeLessThanOrEqual(raioLivreNoPoco(cam.y) + 0.01);
      expect(cam.y).toBeGreaterThanOrEqual(-58.81);
    }
    expect(LUGARES_AZUL.farol.x).toBe(1700);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { poseDoCarro } from '../rael/passeio-na-cidade/animacoes.js';
import { descartarObjeto3D } from '../rael/passeio-na-cidade/cena/veiculos.js';
import {
  avancarPasseio, criarEstadoInicial, prepararMissaoAtual, rotaAteAlvo, saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import { MAPA, NO_LARGADA } from '../rael/passeio-na-cidade/mapa.js';
import { falaDaMissao, falaDeAcerto, textoDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { CORES_CARRO_SEM_COMBUSTIVEL } from '../rael/passeio-na-cidade/missoes/combustivel.js';
import { geradorComSemente, sortearLugar } from '../rael/passeio-na-cidade/sorteio.js';
import { obterVeiculo } from '../rael/passeio-na-cidade/veiculos.js';

function dirigirAteParar(estadoInicial, direcao = null) {
  let estado = estadoInicial;
  let passos = 0;
  while (!estado.acao && passos < 15000) {
    const rota = rotaAteAlvo(estado, MAPA);
    const seta = direcao || rota?.proximaSeta || null;
    estado = avancarPasseio(estado, 1 / 30, { seta }, MAPA).estado;
    passos += 1;
  }
  return estado;
}

describe('Passeio na Cidade — caminhão-tanque e combustível (Etapa B5, seção 1.3)', () => {
  it('falas, textos e cores do Apêndice A.2 para combustível', () => {
    const missao = { tipo: 'combustivel', lugar: { id: 'rua-x-1.1z-10', x: -1.1, z: -10 } };
    expect(falaDaMissao(missao)).toBe('Um carro ficou sem combustível! Procure o pisca-pisca!');
    expect(falaDeAcerto(missao)).toBe('Tanque cheio! O carro agradece: bi-bi!');
    expect(textoDaMissao(missao)).toBe('Abastecer o carro');
    expect(CORES_CARRO_SEM_COMBUSTIVEL).toEqual([0xff8fc8, 0x5fd3c4, 0xb89cff]);
  });

  it('20 sorteios seguidos de combustivel nunca repetem o ponto imediatamente anterior', () => {
    const sortear = geradorComSemente(505);
    let anterior = null;
    for (let i = 0; i < 20; i += 1) {
      const lugar = sortearLugar('combustivel', {
        mapa: MAPA,
        sortear,
        historico: anterior ? { combustivel: [anterior] } : {},
      });
      expect(lugar).toBeTruthy();
      expect(lugar.id).not.toBe(anterior);
      expect(CORES_CARRO_SEM_COMBUSTIVEL.includes(CORES_CARRO_SEM_COMBUSTIVEL[i % 3])).toBe(true);
      anterior = lugar.id;
    }
  });

  it('tanque para a <= 3 m do carro parado sem atravessá-lo (vindo por trás e vindo de frente)', () => {
    const tanque = obterVeiculo('tanque');
    const comp = 22; // trecho x-22z0 <-> x0z0

    // 1) Vindo por trás na mesma faixa (leste, saindo de x-22z0)
    let atras = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'tanque',
      missoes: [{ tipo: 'combustivel' }, { tipo: 'garagem' }],
      noInicial: 'x-22z0',
      direcaoInicial: 'leste',
      semente: 7,
    });
    atras = prepararMissaoAtual(atras, MAPA, { lugarForcado: 'rua-x-10z1.1' }).estado;
    const paradoAtras = dirigirAteParar(atras);
    expect(paradoAtras.acao?.acao).toBe('combustivel');

    const lugar = paradoAtras.missoes[0].lugar;
    const poseAtras = poseDoCarro(paradoAtras, MAPA);
    const frenteTanqueX = poseAtras.x + tanque.frente; // indo para leste (+x)
    const traseiraCarroX = lugar.x - 1.56;
    expect(frenteTanqueX).toBeLessThan(traseiraCarroX);
    expect(traseiraCarroX - frenteTanqueX).toBeLessThanOrEqual(3.0);
    // Vão visível entre os dois na câmera do jogo, como em `capturas/combustivel.png` (~1 m).
    expect(traseiraCarroX - frenteTanqueX).toBeGreaterThanOrEqual(0.8);

    // 2) Vindo de frente na faixa oposta (oeste, saindo de x0z0)
    let frente = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'tanque',
      missoes: [{ tipo: 'combustivel' }, { tipo: 'garagem' }],
      noInicial: 'x0z0',
      direcaoInicial: 'oeste',
      semente: 7,
    });
    frente = prepararMissaoAtual(frente, MAPA, { lugarForcado: 'rua-x-10z1.1' }).estado;
    const paradoFrente = dirigirAteParar(frente);
    expect(paradoFrente.acao?.acao).toBe('combustivel');
    expect(paradoFrente.carro.trecho.comprimento).toBe(comp);

    const poseFrente = poseDoCarro(paradoFrente, MAPA);
    const frenteTanqueOesteX = poseFrente.x - tanque.frente; // indo para oeste (-x)
    const dist3D = Math.hypot(frenteTanqueOesteX - lugar.x, poseFrente.z - lugar.z);
    expect(dist3D).toBeLessThanOrEqual(3.0);
    // Faixa oposta: não ocupa a mesma faixa z que o carro parado.
    expect(Math.abs(poseFrente.z - lugar.z)).toBeGreaterThanOrEqual(2.0);
  });

  it('abastecimento em 3 passos emite carroAbastecido, conta feito e descarta peças 3D próprias com dispose', () => {
    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'tanque',
      missoes: [{ tipo: 'combustivel' }, { tipo: 'garagem' }],
      noInicial: NO_LARGADA,
      semente: 19,
    });
    estado = prepararMissaoAtual(estado, MAPA).estado;
    estado = dirigirAteParar(estado);
    expect(estado.acao?.acao).toBe('combustivel');
    expect(saidasDisponiveis(estado, MAPA)).toEqual({
      cima: false, baixo: false, esquerda: false, direita: false,
    });

    const eventos = [];
    for (let i = 0; i < 60 && estado.indiceMissao === 0; i += 1) {
      const res = avancarPasseio(estado, 0.2, { acaoToque: estado.acao?.animando <= 0 }, MAPA);
      estado = res.estado;
      eventos.push(...res.eventos);
    }
    expect(estado.feitos.abastecidos).toBe(1);
    expect(eventos.some(e => e.tipo === 'carroAbastecido')).toBe(true);

    // Verifica limpeza com descartarObjeto3D (geometria, material próprio e textura própria).
    const geoDispose = vi.fn();
    const matProprioDispose = vi.fn();
    const matCompartilhadoDispose = vi.fn();
    const texDispose = vi.fn();
    const falsoGrupo = {
      traverse(fn) {
        fn({
          geometry: { dispose: geoDispose },
          material: { userData: { proprio: true, texturaPropria: true }, map: { dispose: texDispose }, dispose: matProprioDispose },
        });
        fn({
          geometry: { dispose: geoDispose },
          material: { userData: {}, dispose: matCompartilhadoDispose },
        });
      },
    };
    descartarObjeto3D(falsoGrupo);
    expect(geoDispose).toHaveBeenCalledTimes(2);
    expect(matProprioDispose).toHaveBeenCalledTimes(1);
    expect(texDispose).toHaveBeenCalledTimes(1);
    expect(matCompartilhadoDispose).not.toHaveBeenCalled();
  });
});

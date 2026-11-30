import { describe, expect, it } from 'vitest';
import { MAPA } from '../rael/passeio-na-cidade/mapa.js';
import {
  ehMesmoTipoDeMissao,
  listarTiposDeMissao,
  tipoDaMissao,
} from '../rael/passeio-na-cidade/missoes.js';

describe('Passeio na Cidade — registro de missões (Etapa A2)', () => {
  it('registra todos os 8 tipos do P17 e os tipos já implementados com o contrato da seção 2.2', () => {
    const tipos = listarTiposDeMissao().map(d => d.tipo);
    for (const esperado of ['balao', 'casa', 'levar', 'ponte', 'chave', 'portao', 'pulos', 'garagem']) {
      expect(tipos).toContain(esperado);
    }
    expect(ehMesmoTipoDeMissao('levar', 'balaoParaCasa')).toBe(true);
    expect(ehMesmoTipoDeMissao('pulos', 'parque')).toBe(true);

    for (const def of listarTiposDeMissao()) {
      expect(typeof def.prepararMissao).toBe('function');
      expect(typeof def.texto).toBe('function');
      expect(typeof def.icone).toBe('function');
      expect(typeof def.falaPedido).toBe('function');
      expect(typeof def.falaAcerto).toBe('function');
      expect(typeof def.falaErro).toBe('function');
      expect(typeof def.alvoAtual).toBe('function');
      expect(typeof def.paraEm).toBe('function');
      expect(typeof def.ehCerto).toBe('function');
      expect(typeof def.aoParar).toBe('function');
    }
  });

  it('balao: pedido, acerto, erro, paraEm, ehCerto, alvoAtual', () => {
    const def = tipoDaMissao('balao');
    const missao = def.prepararMissao({ cor: 'azul' });
    const estado = { baloesVisiveis: ['azul', 'vermelho'], baloesNoCarro: [] };
    expect(def.falaPedido(missao)).toBe('Pega o balão azul!');
    expect(def.falaAcerto(missao)).toBe('Pegou o balão azul! Ele vai passear com você.');
    expect(def.falaErro(missao, { tipo: 'balao', cor: 'vermelho' }))
      .toBe('Esse balão é vermelho. Procura o balão azul!');
    expect(def.texto(missao)).toBe('Balão azul');
    expect(def.icone(missao)).toBe('cidade/balao.svg');
    expect(def.alvoAtual(missao, estado, MAPA)?.id).toBe('balao-azul');
    expect(def.paraEm(missao, { tipo: 'balao', cor: 'vermelho' }, estado)).toBe(true);
    expect(def.paraEm(missao, { tipo: 'casa', numero: 1 }, estado)).toBe(false);
    expect(def.ehCerto(missao, { tipo: 'balao', cor: 'azul' }, estado)).toBe(true);
    expect(def.ehCerto(missao, { tipo: 'balao', cor: 'vermelho' }, estado)).toBe(false);
  });

  it('casa: pedido, acerto, erro, paraEm, ehCerto, alvoAtual', () => {
    const def = tipoDaMissao('casa');
    const missao = def.prepararMissao({ numero: 3 });
    expect(def.falaPedido(missao)).toBe('Vai até a casa número três!');
    expect(def.falaAcerto(missao)).toBe('Chegou na casa número três! Toc, toc!');
    expect(def.falaErro(missao, { tipo: 'casa', numero: 1 }))
      .toBe('Essa é a casa número um. Procura a casa número três!');
    expect(def.texto(missao)).toBe('Casa 3');
    expect(def.icone(missao)).toBe('casa.svg');
    expect(def.alvoAtual(missao, {}, MAPA)?.id).toBe('casa-3');
    expect(def.paraEm(missao, { tipo: 'casa', numero: 1 }, {})).toBe(true);
    expect(def.paraEm(missao, { tipo: 'balao', cor: 'azul' }, {})).toBe(false);
    expect(def.ehCerto(missao, { tipo: 'casa', numero: 3 }, {})).toBe(true);
    expect(def.ehCerto(missao, { tipo: 'casa', numero: 2 }, {})).toBe(false);
  });

  it('levar (e apelido balaoParaCasa): duas etapas com pedido, acerto, erro, paraEm, ehCerto', () => {
    const def = tipoDaMissao('levar');
    expect(tipoDaMissao('balaoParaCasa')).toBe(def);
    const missao = def.prepararMissao({ item: 'balao', cor: 'verde', numero: 2 });
    const antes = { baloesVisiveis: ['verde', 'azul'], baloesNoCarro: [] };
    const depois = { baloesVisiveis: ['verde', 'azul'], baloesNoCarro: ['verde'] };

    expect(def.falaPedido(missao, antes)).toBe('Leve o balão verde para a casa número dois!');
    expect(def.falaPedido(missao, depois)).toBe('Pegou o balão verde! Agora a casa número dois.');
    expect(def.falaAcerto(missao, { tipo: 'balao' })).toBe('Pegou o balão verde! Agora a casa número dois.');
    expect(def.falaAcerto(missao, { tipo: 'casa' })).toBe('Entregou o balão! Que presente bonito!');
    expect(def.falaErro(missao, { tipo: 'balao', cor: 'azul' }))
      .toBe('Esse balão é azul. Procura o balão verde!');
    expect(def.falaErro(missao, { tipo: 'casa', numero: 4 }))
      .toBe('Essa é a casa número quatro. Procura a casa número dois!');
    expect(def.alvoAtual(missao, antes, MAPA)?.id).toBe('balao-verde');
    expect(def.alvoAtual(missao, depois, MAPA)?.id).toBe('casa-2');
    expect(def.paraEm(missao, { tipo: 'balao', cor: 'azul' }, antes)).toBe(true);
    expect(def.paraEm(missao, { tipo: 'casa', numero: 2 }, antes)).toBe(false);
    expect(def.paraEm(missao, { tipo: 'casa', numero: 1 }, depois)).toBe(true);
    expect(def.ehCerto(missao, { tipo: 'balao', cor: 'verde' }, antes)).toBe(true);
    expect(def.ehCerto(missao, { tipo: 'casa', numero: 2 }, depois)).toBe(true);
  });

  it('ponte, chave, portao, pulos e garagem: pedido, acerto, erro, paraEm, ehCerto, alvoAtual', () => {
    const ponte = tipoDaMissao('ponte');
    expect(ponte.falaPedido({})).toBe('A ponte está levantada! Toque na alavanca vermelha para baixar.');
    expect(ponte.falaAcerto({})).toBe('A ponte baixou! Pode passar!');
    expect(ponte.falaErro({}, { tipo: 'alavanca' })).toBeNull();
    expect(ponte.paraEm({}, { tipo: 'alavanca' }, {})).toBe(false);
    expect(ponte.ehCerto({}, { tipo: 'alavanca' }, {})).toBe(true);
    expect(ponte.alvoAtual({}, {}, MAPA)?.id).toBe('alavanca');

    const chave = tipoDaMissao('chave');
    expect(chave.falaPedido({})).toBe('O portão do parque está trancado. Vamos achar a chave!');
    expect(chave.falaAcerto({})).toBe('Achou a chave! Agora vamos até o portão.');
    expect(chave.falaErro({}, { tipo: 'chave' })).toBeNull();
    expect(chave.paraEm({}, { tipo: 'chave' }, { portao: { comChave: false, aberto: false } })).toBe(true);
    expect(chave.paraEm({}, { tipo: 'chave' }, { portao: { comChave: true, aberto: false } })).toBe(false);
    expect(chave.ehCerto({}, { tipo: 'chave' }, {})).toBe(true);
    expect(chave.alvoAtual({}, {}, MAPA)?.id).toBe('chave');

    const portao = tipoDaMissao('portao');
    expect(portao.falaPedido({})).toBe('Agora vamos até o portão.');
    expect(portao.falaAcerto({})).toBe('Abriu o portão!');
    expect(portao.falaErro({}, { tipo: 'portao' })).toBeNull();
    expect(portao.paraEm({}, { tipo: 'portao' }, {})).toBe(false);
    expect(portao.ehCerto({}, { tipo: 'portao' }, {})).toBe(true);
    expect(portao.alvoAtual({}, {}, MAPA)?.id).toBe('portao');

    const pulos = tipoDaMissao('pulos');
    expect(pulos.falaPedido({ tipo: 'pulos', quantidade: 3 }, { proximoBloco: 2 }))
      .toBe('Ajude o dino a pular! Toque no bloco número dois.');
    expect(pulos.falaAcerto({ tipo: 'pulos', quantidade: 3 })).toBe('Um, dois, três! O dino adorou!');
    expect(pulos.falaErro({ tipo: 'pulos', quantidade: 3 }, { tipo: 'bloco' })).toBeNull();
    expect(pulos.paraEm({}, { tipo: 'bloco', numero: 1 }, {})).toBe(false);
    expect(pulos.ehCerto({}, { tipo: 'bloco', numero: 1 }, {})).toBe(true);
    expect(pulos.alvoAtual({}, { blocos: { proximo: 2 } }, MAPA)?.id).toBe('bloco-2');

    const garagem = tipoDaMissao('garagem');
    expect(garagem.falaPedido({})).toBe('Agora leve o carrinho para a garagem!');
    expect(garagem.falaAcerto({})).toBe('Chegou em casa! Que passeio legal!');
    expect(garagem.falaErro({}, { tipo: 'garagem' })).toBeNull();
    expect(garagem.paraEm({}, { tipo: 'garagem' }, {})).toBe(false);
    expect(garagem.ehCerto({}, { tipo: 'garagem' }, {})).toBe(true);
    expect(garagem.alvoAtual({}, {}, MAPA)?.id).toBe('garagem');
  });
});

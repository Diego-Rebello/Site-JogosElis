import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { pontosDaEntrada } from '../Games/ilhas-dos-dragoes/caderno.js';
import { ENTRADAS, ENTRADAS_ORIGINAIS, ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { definirExpansao } from '../Games/ilhas-dos-dragoes/expansao-ponte.js';
import * as expansaoMod from '../Games/ilhas-dos-dragoes/expansao.js';
import {
  MAX_CARIMBOS_POR_FILHOTE, ORDEM_DOS_FILHOTES, SANTUARIO, comArtigo, dadosDosPasseios, darAteLogoParte3,
  desfazerPasseioParte3, iniciarPasseioParte3, listaDePedidos, lugarDaVisita, lugarDoFilhote, ordemDaFila,
  pedidoDoDia, pedidoDoFilhote, pedidoPendente, pontoDoPasseio, textoDoPedido,
} from '../Games/ilhas-dos-dragoes/expansao.js';
import {
  acaoPerto, dormirNoNinho, executarAcaoE, passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureParte3, voarAtePonto } from './apoio/ilhas-parte3.js';

const DT = 1 / 20;
const DIA_DA_FESTA = 60;
const p3de = e => e.ilhaNova.parte3;

const noFim = ({ dia = DIA_DA_FESTA, hora = 10, nivel = 'desafio' } = {}) => {
  const base = criarFixtureParte3({ etapa: 'fim', nivel });
  const z = SANTUARIO.z + 3;
  return {
    ...base,
    relogio: { dia, hora },
    progressoTutorial: { andou: true, decolou: true, voou: true, pousouNoCampo: true, falouCoruja: true },
    mirantes: ['ninho'],
    caderno: { ...base.caderno, 'festa-dos-filhotes': { dia: DIA_DA_FESTA, quadrado: 'D6' } },
    posicao: { ...base.posicao, x: SANTUARIO.x, z, y: Math.max(0, alturaDoTerreno(SANTUARIO.x, z)), modo: 'chao', velocidade: 0, vy: 0 },
  };
};
const aoLadoDoFilhote = (estado, esp) => {
  const f = lugarDoFilhote(estado, esp);
  const x = f.x + (f.x - SANTUARIO.x) * 0.08;
  const z = f.z + (f.z - SANTUARIO.z) * 0.08;
  return { ...estado, posicao: { ...estado.posicao, x, z, y: Math.max(0, alturaDoTerreno(x, z)), modo: 'chao' } };
};
const umPasso = estado => passo(estado, {}, DT, { temposMira: new Map() });

beforeEach(() => definirExpansao(expansaoMod));
afterEach(() => {
  definirExpansao(null);
  definirIlhasExtras([]);
});

describe('Ilhas dos Dragões — Etapa 3E: a lista de pedidos', () => {
  it('das 96 entradas, só 25 servem, sempre na mesma ordem', () => {
    expect(ENTRADAS_ORIGINAIS).toHaveLength(96);
    expect(listaDePedidos()).toEqual([
      'pinguim', 'ipe-amarelo', 'cratera', 'circulo-de-cogumelos', 'besouro-bombardeiro', 'salamandra',
      'tartaruga-marinha', 'coral', 'tatu-bola', 'recife', 'lago-congelado', 'foca', 'bromelia',
      'cristais-cantantes', 'arvore-oca', 'raposa-do-artico', 'maria-farinha', 'orquidea', 'geleira',
      'casa-da-coruja', 'barriguda', 'campo-de-pouso', 'ilhota', 'jequitiba', 'circulo-dos-braseiros',
    ]);
    for (const id of listaDePedidos()) {
      const e = ENTRADA_POR_ID[id];
      expect(['bichos', 'plantas', 'lugares']).toContain(e.aba);
      expect(e.requisito === null || e.requisito.tipo === 'pouso', id).toBe(true);
      expect(pontosDaEntrada(e).length, id).toBeGreaterThan(0);
      expect(e.raio).toBeGreaterThan(0);
      // Todas têm o nome com artigo: “o pinguim”, “a Geleira”.
      expect(comArtigo(id), id).toMatch(/^(a|o|os) /);
    }
    expect(listaDePedidos().filter(id => ENTRADA_POR_ID[id].aba === 'lugares')).toHaveLength(11);
    expect(listaDePedidos().filter(id => ENTRADA_POR_ID[id].aba === 'bichos')).toHaveLength(9);
    expect(ENTRADAS.length).toBeGreaterThan(96);
  });

  it('25 dias seguidos não repetem, o 26.º recomeça, e os 7 pedem 3 ou 4 vezes', () => {
    const base = noFim();
    const pedidos = Array.from({ length: 26 }, (_, n) => pedidoDoDia(base, DIA_DA_FESTA + n));
    expect(new Set(pedidos.slice(0, 25).map(p => p.entrada)).size).toBe(25);
    expect(pedidos[25].entrada).toBe(pedidos[0].entrada);
    expect(pedidos.slice(0, 7).map(p => p.especie)).toEqual(ordemDaFila(base.ilhaNova));
    for (const esp of ORDEM_DOS_FILHOTES) {
      expect([3, 4]).toContain(pedidos.slice(0, 25).filter(p => p.especie === esp).length);
    }
    expect(pedidoDoDia(base, DIA_DA_FESTA + 3)).toEqual(pedidos[3]);
    // Antes do fim não há pedido.
    expect(pedidoDoDia(criarFixtureParte3({ etapa: 'esperar-noite' }))).toBeNull();
  });

  it('cada filhote tem a lista dele para os outros passeios, sem repetir o que já viu', () => {
    const base = noFim();
    const esp = ordemDaFila(base.ilhaNova)[2];
    const vistos = [];
    let e = base;
    for (let i = 0; i < 12; i += 1) {
      const p = pedidoDoFilhote(e, esp);
      expect(p.doDia).toBe(false);
      expect(vistos).not.toContain(p.entrada);
      vistos.push(p.entrada);
      e = { ...e, ilhaNova: { ...e.ilhaNova, parte3: { ...p3de(e), carimbos: { [esp]: vistos.map(entrada => ({ entrada, dia: 60 })) } } } };
    }
  });

  it('sem acumular: pulando 3 dias, só vale o pedido de hoje', () => {
    const base = noFim();
    const depois = { ...base, relogio: { dia: DIA_DA_FESTA + 3, hora: 10 } };
    expect(pedidoPendente(depois)).toEqual(pedidoDoDia(base, DIA_DA_FESTA + 3));
    const feito = { ...depois, ilhaNova: { ...depois.ilhaNova, parte3: { ...p3de(depois), pedidoFeito: DIA_DA_FESTA + 3 } } };
    expect(pedidoPendente(feito)).toBeNull();
    expect(pedidoPendente({ ...feito, relogio: { dia: DIA_DA_FESTA + 4, hora: 7 } })).toEqual(pedidoDoDia(base, DIA_DA_FESTA + 4));
  });

  it('a fala muda com o nível, concorda com o nome, e as Ilhas do Céu são ditas', () => {
    const base = noFim();
    const fala = (entrada, nivel) => textoDoPedido(base, { entrada, doDia: true }, nivel);
    expect(fala('pinguim', 'passeio')).toBe('Quero ver o pinguim! Ele mora nos Picos Gelados. A seta mostra o caminho!');
    expect(fala('pinguim', 'aventura')).toBe('Quero ver o pinguim! Ele mora no quadrado G3, a nordeste daqui.');
    expect(fala('pinguim', 'desafio')).toBe('Quero ver o pinguim! Ele mora no quadrado G3.');
    expect(fala('cristais-cantantes', 'desafio')).toBe('Quero ver os Cristais Cantantes! Eles ficam no quadrado B3.');
    expect(fala('orquidea', 'desafio')).toBe('Quero ver a orquídea! Ela fica nas Ilhas do Céu, no quadrado D4.');
    expect(textoDoPedido(base, { entrada: 'foca', doDia: false })).toBe('Vamos passear? Eu quero ver a foca!');
    for (const id of listaDePedidos()) {
      for (const nivel of ['passeio', 'aventura', 'desafio']) expect(fala(id, nivel)).not.toMatch(/undefined|null|\{/);
    }
  });
});

describe('Ilhas dos Dragões — Etapa 3E: o passeio', () => {
  it('o E no filhote do dia brinca e abre o pedido; nos outros, “Vamos passear?”', () => {
    const base = noFim();
    const { especie, entrada } = pedidoDoDia(base);
    const dele = aoLadoDoFilhote(base, especie);
    const r = executarAcaoE(dele);
    expect(r.eventos.map(e => e.tipo)).toEqual(['brincarFilhote', 'balaoPedido']);
    expect(r.eventos[1]).toMatchObject({ especie, entrada, doDia: true });
    const outro = executarAcaoE(aoLadoDoFilhote(base, 'agua')).eventos.find(e => e.tipo === 'balaoPedido');
    expect(outro).toMatchObject({ especie: 'agua', doDia: false });
    // Na visita à ilha, só quem tem o pedido do dia chama; os outros só brincam.
    const visita = { ...base, relogio: { dia: DIA_DA_FESTA, hora: 14 } };
    expect(pedidoDoFilhote(visita, 'agua')).toBeNull();
    expect(Math.hypot(lugarDaVisita('agua').x - SANTUARIO.x, lugarDaVisita('agua').z - SANTUARIO.z)).toBeGreaterThan(200);
    const doDiaNaVisita = { ...base, relogio: { dia: DIA_DA_FESTA + 3, hora: 14 } };
    expect(pedidoDoDia(doDiaNaVisita).especie).toBe('agua');
    expect(pedidoDoFilhote(doDiaNaVisita, 'agua')).toMatchObject({ doDia: true });
  });

  it.each([
    ['um bicho', 0], ['uma planta', 1], ['um lugar', 2],
  ])('robô: leva o filhote do Santuário até %s, com ele ao lado', (_nome, n) => {
    const base = noFim({ dia: DIA_DA_FESTA + n });
    const pedido = pedidoDoDia(base);
    let { estado } = iniciarPasseioParte3(aoLadoDoFilhote(base, pedido.especie), pedido);
    expect(p3de(estado).passeio).toEqual(pedido);
    expect(estado.passeioParte3.amigoId).toBe(pedido.especie);
    expect(estado.pistaTexto).not.toBe('');

    const alvo = pontoDoPasseio(pedido.entrada, estado.posicao);
    const raio = ENTRADA_POR_ID[pedido.entrada].raio;
    estado = voarAtePonto(estado, { x: alvo.x, y: 90, z: alvo.z }, { alcance: 60, maxPassos: 3000, rapido: true }).estado;
    expect(p3de(estado).carimbos).toEqual({});
    const r = voarAtePonto(estado, { ...alvo, y: alvo.y + 5 }, { alcance: raio * 0.6, maxPassos: 3000, rapido: true });
    expect(r.chegou).toBe(true);

    const p3 = p3de(r.estado);
    expect(p3.carimbos[pedido.especie]).toEqual([{ entrada: pedido.entrada, dia: DIA_DA_FESTA + n }]);
    expect(p3.pedidoFeito).toBe(DIA_DA_FESTA + n);
    expect(p3.passeio.chegou).toBe(true);
    expect(r.eventos.filter(e => e.tipo === 'carimboParte3')).toHaveLength(1);
    expect(r.eventos.find(e => e.chave === 'p3-passeio').texto).toBe(`Olha ${comArtigo(pedido.entrada)}! Que lindo!`);
    expect(pedidoPendente(r.estado)).toBeNull();
    const f = r.estado.passeioParte3;
    const p = r.estado.posicao;
    expect(Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z)).toBeLessThan(15);
  });

  it('a pista: antes, onde está o filhote; no passeio, só o pedido, com a seta no Passeio', () => {
    const base = umPasso(noFim({ nivel: 'passeio' })).estado;
    const nome = base.ilhaNova.filhotes.brasa.nome;
    expect(base.pistaTexto).toContain(`Pedido do dia: ${nome} quer ver o pinguim. ${nome} está no Santuário.`);
    const indo = umPasso(iniciarPasseioParte3(base, pedidoDoDia(base)).estado).estado;
    expect(indo.pistaTexto).toContain(`Pedido do dia: ${nome} quer ver o pinguim.`);
    expect(indo.pistaTexto).not.toContain('está no Santuário');
    const alvo = expansaoMod.alvoDaParte3(indo);
    expect(Math.hypot(alvo.x - 576, alvo.z + 252)).toBeLessThan(1);
    expect(expansaoMod.textoDaPistaParte3(indo, 'passeio').guia).toBeTruthy();
    expect(expansaoMod.textoDaPistaParte3(indo, 'desafio').guia).toBeNull();
    // Outro filhote, fora do pedido: a pista fala do passeio, e não do “pedido do dia”.
    const outro = umPasso(iniciarPasseioParte3(base, pedidoDoFilhote(base, 'agua')).estado).estado;
    expect(outro.pistaTexto).toMatch(/^Marola quer ver/);
  });

  it('Q6: chamar um adulto desfaz o passeio, e vice-versa; a companhia nunca é um filhote', () => {
    const comAdulto = { ...noFim(), companhia: 'gelo' };
    const r = iniciarPasseioParte3(comAdulto, pedidoDoDia(comAdulto));
    expect(r.estado.companhia).toBeNull();
    expect(r.eventos[0]).toEqual({ tipo: 'dispensarCompanhia', amigo: 'gelo' });
    const passeando = umPasso(r.estado).estado;
    expect(passeando.companhia).toBeNull();
    expect(p3de(passeando).passeio).toBeTruthy();

    const chamou = umPasso({ ...passeando, companhia: 'folha' }).estado;
    expect(chamou.companhia).toBe('folha');
    expect(p3de(chamou).passeio).toBeNull();
    expect(chamou.passeioParte3 ?? null).toBeNull();
  });

  it('chamar outro filhote troca: 1 por vez', () => {
    const base = noFim();
    const um = iniciarPasseioParte3(base, pedidoDoDia(base)).estado;
    const dois = iniciarPasseioParte3(um, pedidoDoFilhote(um, 'lua')).estado;
    expect(p3de(dois).passeio.especie).toBe('lua');
    expect(umPasso(dois).estado.passeioParte3.amigoId).toBe('lua');
  });

  it('dormir desfaz o passeio, e o pedido do dia seguinte é outro', () => {
    const base = noFim();
    const passeando = umPasso(iniciarPasseioParte3(base, pedidoDoDia(base)).estado).estado;
    const { estado } = dormirNoNinho(passeando);
    expect(p3de(estado).passeio).toBeNull();
    expect(estado.passeioParte3 ?? null).toBeNull();
    expect(p3de(estado).carimbos).toEqual({});
    // O cochilo até a noite não gasta o pedido do dia.
    expect(pedidoPendente(estado)).toEqual(pedidoDoDia(base));
  });

  it('“até logo” só no chão, depois de chegar ou no Santuário, e nunca na frente do poder', () => {
    const base = noFim();
    const noChao = (x, z) => ({ x, y: Math.max(0, alturaDoTerreno(x, z)), z });
    const longe = { ...base, posicao: { ...base.posicao, ...noChao(60, 360) } };
    let e = iniciarPasseioParte3(longe, pedidoDoDia(longe), { origem: noChao(63, 360) }).estado;
    expect(expansaoMod.ateLogoPerto(e)).toBeNull();
    e = { ...e, ilhaNova: { ...e.ilhaNova, parte3: { ...p3de(e), passeio: { ...p3de(e).passeio, chegou: true } } } };
    expect(expansaoMod.ateLogoPerto(e)).toMatchObject({ acao: 'ate-logo', rotulo: 'E: até logo, Fagulha' });
    expect(acaoPerto(e)?.acao).toBe('ate-logo');
    expect(expansaoMod.ateLogoPerto({ ...e, posicao: { ...e.posicao, modo: 'voo' } })).toBeNull();
    const r = executarAcaoE(e);
    expect(p3de(r.estado).passeio).toBeNull();
    expect(r.eventos[0].texto).toBe('Até logo! Vou contar tudo para o papai!');
    expect(darAteLogoParte3(r.estado).eventos).toEqual([]);
    expect(desfazerPasseioParte3(r.estado)).toBe(r.estado);
  });

  it('o salvo guarda o passeio, os carimbos e o pedido; o filhote recomeça atrás dela', () => {
    const base = noFim();
    const indo = umPasso(iniciarPasseioParte3(base, pedidoDoDia(base)).estado).estado;
    const texto = serializar(indo);
    expect(texto).not.toContain('passeioParte3');
    const volta = carregar(texto);
    const salvo = { ...(volta.estado ?? volta), etapa: 'jogando' };
    expect(p3de(salvo).passeio).toEqual(pedidoDoDia(base));
    const depois = umPasso(salvo).estado;
    expect(depois.passeioParte3.amigoId).toBe('brasa');
    expect(Math.hypot(depois.passeioParte3.x - depois.posicao.x, depois.passeioParte3.z - depois.posicao.z)).toBeLessThan(12);
  });

  it('guarda 12 carimbos por filhote, os mais novos; a página mostra 4 e o último passeio', () => {
    const base = noFim();
    const ids = listaDePedidos().filter(id => id !== 'pinguim').slice(0, 12);
    const cheio = {
      ...base,
      ilhaNova: { ...base.ilhaNova, parte3: { ...p3de(base), carimbos: { brasa: ids.map((entrada, i) => ({ entrada, dia: 40 + i })) } } },
    };
    const pt = pontoDoPasseio('pinguim', base.posicao);
    const la = { ...cheio, posicao: { ...cheio.posicao, x: pt.x, y: pt.y + 8, z: pt.z, modo: 'voo' } };
    const r = umPasso(iniciarPasseioParte3(la, pedidoDoDia(la), { origem: { x: pt.x + 4, y: pt.y + 9, z: pt.z } }).estado);
    const lista = p3de(r.estado).carimbos.brasa;
    expect(lista).toHaveLength(MAX_CARIMBOS_POR_FILHOTE);
    expect(lista.at(-1)).toEqual({ entrada: 'pinguim', dia: DIA_DA_FESTA });
    expect(lista[0].entrada).toBe(ids[1]);

    const d = dadosDosPasseios(r.estado);
    expect(d.linhas).toHaveLength(7);
    expect(d.linhas[0].carimbos.map(c => c.entrada)).toEqual(['pinguim', ids[11], ids[10], ids[9]]);
    expect(d.ultimo.titulo).toBe('Fagulha viu o pinguim!');
    expect(d.ultimo.texto).toBe('No dia 60, vocês voaram juntos até os Picos Gelados. Fagulha soltou uma faisquinha de alegria.');
    expect(d.pedido).toBe('você já fez! Amanhã tem outro.');
    expect(dadosDosPasseios(base)).toMatchObject({ ultimo: null, pedido: 'Fagulha quer ver o pinguim.' });
  });
});

// Parte 4, Etapa 4C: a casa do brasa, “O gelo que derrete”.
import { describe, expect, it } from 'vitest';
import { TAMANHO_DOS_DADOS_DA_CASA } from '../Games/ilhas-dos-dragoes/casas-base.js';
import {
  DICAS_ORDEM, DICAS_VEZES, FALAS_BRASA, PLACAS, RITMO_DO_RELOGIO, TEMPERATURA, VEZES, apostar, derreter, dicaDoBrasa,
  geloQueResta, guardarBrinquedoBrasa, lerBrinquedoBrasa, placasDoNivel, porNaOrdem, recomecarOrdem, responderVezes,
} from '../Games/ilhas-dos-dragoes/casa-brasa.js';
import { concluirBrinquedo, guardarDados, paredePronta } from '../Games/ilhas-dos-dragoes/casas-passos.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureCasa } from './apoio/ilhas-parte4.js';

const NIVEIS = ['passeio', 'aventura', 'desafio'];
const novo = nivel => lerBrinquedoBrasa({}, nivel);
const derreterTudo = (b, nivel) => { let x = b; for (let i = 0; i < 400 && x.fase === 'derrete'; i += 1) x = derreter(x, 0.05, nivel); return x; };
const ate = (nivel, aposta = 'pomes') => derreterTudo(apostar(novo(nivel), aposta, nivel), nivel);

describe('4C — a experiência', () => {
  it('o gelo acaba sempre nesta ordem: cobre, obsidiana, pedra-pomes', () => {
    expect(PLACAS.map(p => p.id)).toEqual(['cobre', 'obsidiana', 'pomes']);
    for (let t = 0; t <= 32; t += 0.25) {
      const [cobre, obsidiana, pomes] = PLACAS.map(p => geloQueResta(p.id, t));
      expect(cobre <= obsidiana && obsidiana <= pomes).toBe(true);
    }
    expect(PLACAS.map(p => p.segundos)).toEqual([8, 16, 32]);
    expect(VEZES).toBe(4);
    expect(TEMPERATURA).toBe(31); // um número só, para as três
    expect(placasDoNivel('passeio').map(p => p.id)).toEqual(['cobre', 'pomes']);
  });

  it.each(NIVEIS)('%s: toda aposta segue em frente, em menos de 15 s de verdade', (nivel) => {
    for (const p of placasDoNivel(nivel)) {
      const b = apostar(novo(nivel), p.id, nivel);
      expect(b).toMatchObject({ fase: 'derrete', aposta: p.id, t: 0 });
      expect(derreterTudo(b, nivel).fase).toBe(nivel === 'passeio' ? 'surpresa' : 'pergunta');
    }
    expect(PLACAS[2].segundos / RITMO_DO_RELOGIO).toBeLessThan(15);
    expect(apostar(novo('passeio'), 'obsidiana', 'passeio').fase).toBe('aposta');
  });
});

describe('4C — as perguntas', () => {
  it('Desafio: 10 enganos seguidos, sempre com dica, nunca a mesma duas vezes seguidas', () => {
    let b = ate('desafio');
    let antes = '';
    for (const r of [2, 3, 5, 8, 16, 24, 32, 40, 0, 999]) {
      b = responderVezes(b, String(r));
      const dica = dicaDoBrasa(b, 'desafio');
      expect(b.fase).toBe('pergunta');
      expect(DICAS_VEZES).toContain(dica);
      expect(dica).not.toBe(antes);
      antes = dica;
    }
    expect(responderVezes(b, '')).toBe(b);
    expect(responderVezes(b, 'quatro')).toBe(b);
    expect(responderVezes(b, '4')).toMatchObject({ fase: 'surpresa', enganos: 0 });
  });

  it('Aventura: só a ordem certa termina; o engano dá dica e não tira o que já está posto', () => {
    let b = ate('aventura');
    let antes = '';
    for (let i = 0; i < 10; i += 1) {
      b = porNaOrdem(b, i % 2 ? 'pomes' : 'obsidiana');
      expect(b.postas).toBe(0);
      const dica = dicaDoBrasa(b, 'aventura');
      expect(DICAS_ORDEM).toContain(dica);
      expect(dica).not.toBe(antes);
      antes = dica;
    }
    b = porNaOrdem(b, 'cobre');
    expect(b).toMatchObject({ postas: 1, enganos: 0 });
    expect(porNaOrdem(b, 'cobre')).toBe(b);
    expect(porNaOrdem(b, 'pomes')).toMatchObject({ postas: 1, enganos: 1 });
    expect(recomecarOrdem(b).postas).toBe(0);
    expect(porNaOrdem(porNaOrdem(b, 'obsidiana'), 'pomes').fase).toBe('surpresa');
  });

  it('nenhum texto diz que ela errou, nem fala como na escola do 5.º ano', () => {
    for (const t of [...DICAS_ORDEM, ...DICAS_VEZES, ...Object.values(FALAS_BRASA)]) {
      expect(t).not.toMatch(/%|por cento|volume|45\s*°|\berrad|\berrou|não é/i);
    }
  });
});

describe('4C — fechar no meio', () => {
  it.each(NIVEIS)('%s: cada momento volta igual depois de salvar, e cabe no jogo salvo', (nivel) => {
    const comeco = apostar(novo(nivel), 'pomes', nivel);
    const momentos = [novo(nivel), comeco, derreter(comeco, 4, nivel), ate(nivel)];
    if (nivel === 'aventura') momentos.push(porNaOrdem(ate(nivel), 'cobre'), porNaOrdem(ate(nivel), 'pomes'));
    if (nivel === 'desafio') momentos.push(responderVezes(ate(nivel), '7'));
    for (const b of momentos) {
      const dados = guardarBrinquedoBrasa(b);
      expect(JSON.stringify(dados).length).toBeLessThanOrEqual(TAMANHO_DOS_DADOS_DA_CASA);
      const e = guardarDados(criarFixtureCasa('brasa', 'brinquedo', { nivel }), 'brasa', dados);
      const volta = carregar(serializar(e)).estado;
      expect(lerBrinquedoBrasa(volta.casas.casa.brasa.dados, nivel)).toEqual(b);
    }
  });

  it('dado estranho volta para a aposta, e trocar de nível no meio não trava', () => {
    for (const ruim of [null, { f: 'x' }, { f: 'pergunta' }, { f: 'derrete', a: 'ouro' }, { f: 'surpresa', a: '__proto__' }]) {
      for (const nivel of NIVEIS) expect(lerBrinquedoBrasa(ruim, nivel)).toMatchObject({ fase: 'aposta', t: 0 });
    }
    expect(lerBrinquedoBrasa({ f: 'derrete', a: 'pomes', t: -5 }, 'desafio').t).toBe(0);
    const doDesafio = guardarBrinquedoBrasa(responderVezes(ate('desafio'), '9'));
    expect(lerBrinquedoBrasa(doDesafio, 'passeio').fase).toBe('surpresa');
    expect(lerBrinquedoBrasa(doDesafio, 'aventura')).toMatchObject({ fase: 'pergunta', postas: 0 });
    // Apostou na obsidiana e foi para o Passeio, que só tem duas placas: aposta de novo.
    expect(lerBrinquedoBrasa({ f: 'surpresa', a: 'obsidiana' }, 'passeio').fase).toBe('aposta');
  });

  it('no fim a parede sobe, uma vez só, com a entrada do caderno', () => {
    const e = criarFixtureCasa('brasa', 'brinquedo');
    const r = concluirBrinquedo(e, 'brasa');
    expect(paredePronta(r.estado, 'brasa')).toBe(true);
    expect(r.estado.caderno['gelo-que-derrete']).toBeTruthy();
    expect(concluirBrinquedo(r.estado, 'brasa').eventos).toEqual([]);
  });
});

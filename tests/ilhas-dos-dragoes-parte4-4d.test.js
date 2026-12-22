// Parte 4, Etapa 4D: a casa do gelo — a pilha, a conta e a construção livre.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TAMANHO_DOS_DADOS_DA_CASA } from '../Games/ilhas-dos-dragoes/casas-base.js';
import {
  ALTO, DICAS_CONTA, LADO, LUGARES_DE_BLOCO, PILHAS, RESPOSTAS_DA_AVENTURA, alturaDaColuna, andarNaObra, blocosDaPilha,
  blocosQueAparecem, camadaCheia, contaCerta, criarConstrucao, cursorDaObra, dicaDoGelo, escolherCor, girarObra,
  guardarBrinquedoGelo, guardarObra, indice, lerBrinquedoGelo, lerObra, listaDeBlocos, obraVazia, porBloco, porNaObra,
  quantosBlocos, responderConta, tirarBloco, tirarDaObra, totalDaPilha,
} from '../Games/ilhas-dos-dragoes/casa-gelo.js';
import { LAJE, pisoEm } from '../Games/ilhas-dos-dragoes/casas-lugares.js';
import {
  HISTORIA_DAS_CASAS, acaoDasCasas, concluirBrinquedo, guardarDados, guardarObraDeGelo, lugarDoDono, paredePronta,
} from '../Games/ilhas-dos-dragoes/casas-passos.js';
import { cameraDaLaje } from '../Games/ilhas-dos-dragoes/cena/casas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarFixtureCasa } from './apoio/ilhas-parte4.js';

const NIVEIS = ['passeio', 'aventura', 'desafio'];
const semFlutuar = obra => listaDeBlocos(obra).every(b => b.y === 0 || obra[indice(b.x, b.y - 1, b.z)]);

describe('4D — a conta bate com o desenho', () => {
  it.each([['passeio', 4, 8, 7], ['aventura', 9, 18, 14], ['desafio', 12, 34, 22]])('%s: camada de %i, pilha de %i, à vista %i', (nivel, camada, total, aVista) => {
    const lista = blocosDaPilha(nivel);
    expect(lista.filter(b => b.y === 0)).toHaveLength(camada);
    expect(camadaCheia(nivel)).toBe(camada);
    expect(lista).toHaveLength(total);
    expect(new Set(lista.map(b => `${b.x},${b.y},${b.z}`)).size).toBe(total);
    expect(blocosQueAparecem(nivel)).toBe(aVista);
    expect(PILHAS[nivel].x * PILHAS[nivel].z * PILHAS[nivel].y - PILHAS[nivel].falta).toBe(total);
    expect(lista.every(b => b.x >= 0 && b.x < LADO && b.z >= 0 && b.z < LADO && b.y < ALTO)).toBe(true);
    for (const b of lista.filter(x => x.y > 0)) expect(lista.some(o => o.x === b.x && o.z === b.z && o.y === b.y - 1)).toBe(true);
  });

  it('Aventura: uma das respostas é a certa, e outra é o engano de contar só o que aparece', () => {
    expect(RESPOSTAS_DA_AVENTURA).toContain(totalDaPilha('aventura'));
    expect(RESPOSTAS_DA_AVENTURA).toContain(blocosQueAparecem('aventura'));
    expect(new Set(RESPOSTAS_DA_AVENTURA).size).toBe(3);
  });

  it('Desafio: primeiro 12 e depois 34', () => {
    let b = lerBrinquedoGelo({}, 'desafio');
    expect(contaCerta(b, 'desafio')).toBe(12);
    expect(responderConta(b, '34', 'desafio').passo).toBe(1);
    b = responderConta(b, '12', 'desafio');
    expect(b).toEqual({ passo: 2, enganos: 0, resposta: null, pronto: false });
    expect(contaCerta(b, 'desafio')).toBe(34);
    expect(responderConta(b, '12', 'desafio').pronto).toBe(false);
    expect(responderConta(b, ' 34 ', 'desafio').pronto).toBe(true);
  });

  it.each([['passeio', '8'], ['aventura', '18']])('%s: um passo só', (nivel, r) => {
    expect(responderConta(lerBrinquedoGelo({}, nivel), r, nivel).pronto).toBe(true);
  });
});

describe('4D — os enganos', () => {
  it('nenhuma dica está em duas listas, e nenhuma lista tem uma só', () => {
    const todas = Object.values(DICAS_CONTA).flat();
    expect(new Set(todas).size).toBe(todas.length);
    for (const lista of Object.values(DICAS_CONTA)) expect(lista.length).toBeGreaterThan(1);
    for (const d of todas) expect(d).not.toMatch(/errad|volume|%/i);
  });

  it.each([['aventura', 1], ['desafio', 1], ['desafio', 2]])('%s, passo %i: 60 enganos misturados, sempre com dica, nunca a mesma em seguida', (nivel, passo) => {
    let b = lerBrinquedoGelo({ p: passo }, nivel);
    const certa = contaCerta(b, nivel);
    let antes = '';
    for (let i = 0; i < 60; i += 1) {
      const chute = (i * 17 + (i % 3) * 5) % 60;
      if (chute === certa) continue;
      b = responderConta(b, String(chute), nivel);
      const dica = dicaDoGelo(b, nivel);
      expect(b).toMatchObject({ passo, pronto: false });
      expect(dica).toBeTruthy();
      expect(dica).not.toBe(antes);
      antes = dica;
    }
  });

  it('quem contou só o que aparece ouve do bloco escondido; campo vazio ou letra não conta como engano', () => {
    const b = responderConta(lerBrinquedoGelo({ p: 2 }, 'desafio'), '22', 'desafio');
    expect(dicaDoGelo(b, 'desafio')).toContain('escondido');
    for (const t of ['', ' ', 'doze', '1e1', '-3', '3,5', '9999']) expect(responderConta(b, t, 'desafio')).toBe(b);
  });
});

describe('4D — fechar no meio', () => {
  it.each(NIVEIS)('%s: o andamento volta igual, em poucas letras, e o fim abre o pedido', (nivel) => {
    let s = criarFixtureCasa('gelo', 'brinquedo', { nivel });
    let b = lerBrinquedoGelo({ p: nivel === 'desafio' ? 2 : 1 }, nivel);
    b = responderConta(b, '7', nivel);
    const dados = guardarBrinquedoGelo(b);
    expect(JSON.stringify(dados).length).toBeLessThan(TAMANHO_DOS_DADOS_DA_CASA);
    s = carregar(serializar(guardarDados(s, 'gelo', dados))).estado;
    expect(lerBrinquedoGelo(s.casas.casa.gelo.dados, nivel)).toEqual(b);
    const fim = concluirBrinquedo(s, 'gelo').estado;
    expect(paredePronta(fim, 'gelo')).toBe(true);
    expect(fim.caderno[HISTORIA_DAS_CASAS.gelo.entradaDoBrinquedo]).toBeTruthy();
  });

  it('dados estranhos voltam para o começo', () => {
    for (const d of [null, undefined, {}, { p: 9, r: 'x', e: -1 }, { p: '2' }, { e: 3 }, { r: 5, e: 0.5 }]) {
      expect(lerBrinquedoGelo(d, 'desafio')).toEqual({ passo: 1, enganos: 0, resposta: null, pronto: false });
    }
    expect(lerBrinquedoGelo({ p: 2 }, 'aventura').passo).toBe(1);
  });
});

describe('4D — a construção livre', () => {
  it('põe, troca de cor e tira nos 256 lugares; o 5.º bloco da coluna não entra', () => {
    let obra = obraVazia();
    for (let x = 0; x < LADO; x += 1) {
      for (let z = 0; z < LADO; z += 1) {
        for (let y = 0; y < ALTO; y += 1) {
          expect(alturaDaColuna(obra, x, z)).toBe(y);
          for (const cor of [1, 2, 3]) { // trocar de cor é tirar e pôr outro
            const com = porBloco(obra, x, z, cor);
            expect(com[indice(x, y, z)]).toBe(cor);
            expect(tirarBloco(com, x, z)).toEqual(obra);
          }
          obra = porBloco(obra, x, z, 1 + ((x + y + z) % 3));
        }
        expect(porBloco(obra, x, z, 1)).toBe(obra);
      }
    }
    expect(quantosBlocos(obra)).toBe(LUGARES_DE_BLOCO);
    expect(guardarObra(obra)).toHaveLength(88);
    expect(lerObra(guardarObra(obra))).toEqual(obra);
  });

  it('tirar um de baixo faz os de cima descerem', () => {
    let obra = obraVazia();
    for (const cor of [1, 2, 3]) obra = porBloco(obra, 4, 5, cor);
    obra = tirarBloco(obra, 4, 5, 0);
    expect([0, 1, 2, 3].map(y => obra[indice(4, y, 5)])).toEqual([2, 3, 0, 0]);
    expect(tirarBloco(obra, 0, 0)).toBe(obra);
  });

  it('2.000 teclas sorteadas: o cursor não sai do chão, nada flutua e a obra volta igual depois de recarregar', () => {
    let c = criarConstrucao('');
    let semente = 7;
    const sorteio = (n) => { semente = (semente * 1103515245 + 12345) % 2147483648; return Math.floor((semente / 2147483648) * n); };
    for (let i = 0; i < 2000; i += 1) {
      c = [
        () => andarNaObra(c, 1, 0), () => andarNaObra(c, -1, 0), () => andarNaObra(c, 0, 1), () => andarNaObra(c, 0, -1),
        () => porNaObra(c), () => porNaObra(c), () => tirarDaObra(c), () => girarObra(c), () => escolherCor(c, sorteio(5)),
      ][sorteio(9)]();
      const k = cursorDaObra(c);
      expect(k.x >= 0 && k.x < LADO && k.z >= 0 && k.z < LADO && k.y < ALTO && c.cor >= 1 && c.cor <= 3).toBe(true);
    }
    expect(quantosBlocos(c.obra)).toBeGreaterThan(20);
    expect(semFlutuar(c.obra)).toBe(true);
    const s = carregar(serializar(guardarObraDeGelo(criarFixtureCasa('gelo', 'pronta', { luzes: ['gelo'] }), guardarObra(c.obra)))).estado;
    expect(criarConstrucao(s.casas.blocos).obra).toEqual(c.obra);
  });

  it('texto estranho vira obra vazia', () => {
    for (const t of [null, undefined, '', 'abc', '%%%', 'A'.repeat(88)]) expect(quantosBlocos(lerObra(t))).toBe(0);
  });

  it('nos 4 giros, a seta anda para o mesmo lado que na tela', () => {
    let c = { ...criarConstrucao(''), x: 4, z: 4 };
    for (let g = 0; g < 4; g += 1) {
      const { cam, mira } = cameraDaLaje((g * Math.PI) / 2);
      const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 200);
      camera.position.set(cam.x, cam.y, cam.z);
      camera.lookAt(mira.x, mira.y, mira.z);
      camera.updateMatrixWorld();
      const naTela = (dx, dz) => new THREE.Vector3(mira.x + dx, mira.y, mira.z + dz).project(camera);
      const passo = (lado, frente) => { const n = andarNaObra(c, lado, frente); return naTela(n.x - c.x, n.z - c.z); };
      const meio = naTela(0, 0);
      expect(passo(1, 0).x).toBeGreaterThan(meio.x + 0.05);
      expect(passo(-1, 0).x).toBeLessThan(meio.x - 0.05);
      expect(passo(0, 1).y).toBeGreaterThan(meio.y + 0.05);
      expect(passo(0, -1).y).toBeLessThan(meio.y - 0.05);
      c = girarObra(c);
    }
    expect(c.giro).toBe(0);
  });

  it('em volta de toda a laje, o E constrói; ao lado do Geada, o E é dele', () => {
    const onde = (x, z, etapa = 'pronta') => acaoDasCasas(criarFixtureCasa('gelo', etapa, {
      luzes: etapa === 'pronta' ? ['brasa', 'gelo'] : ['brasa'], posicao: { x, z, y: pisoEm(x, z), modo: 'chao' },
    }))?.tipo;
    const meio = LAJE.lado / 2;
    let pontos = 0;
    for (let g = 0; g < 360; g += 15) {
      const [s, k] = [Math.sin((g * Math.PI) / 180), Math.cos((g * Math.PI) / 180)];
      const borda = meio / Math.max(Math.abs(s), Math.abs(k));
      for (const fora of [-2, 0, 2, 3]) {
        const [x, z] = [LAJE.x + s * (borda + fora), LAJE.z + k * (borda + fora)];
        if (Math.abs(pisoEm(x, z) - LAJE.topo) > 3) continue; // barranco: ela não fica de pé ali
        expect(onde(x, z)).toBe('casas-construir');
        expect(onde(x, z, 'problema')).not.toBe('casas-construir');
        pontos += 1;
      }
    }
    expect(pontos).toBeGreaterThan(40);
    const casa = lugarDoDono(criarFixtureCasa('gelo', 'pronta', { luzes: ['brasa', 'gelo'] }), 'gelo');
    expect(onde(casa.x, casa.z)).not.toBe('casas-construir');
  });
});

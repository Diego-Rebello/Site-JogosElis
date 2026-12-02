import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CORRENTE_DE_AR, ILHAS, ILHAS_DO_CEU, LUGARES, RIOS, alturaDoTerreno, topoDaIlhaDoCeu,
} from '../Games/ilhas-dos-dragoes/mundo.js';
import { BICHOS_DADOS, bichoAtivoNaHora, posicaoDoBicho } from '../Games/ilhas-dos-dragoes/bichos.js';
import {
  distanciaAteIlhasDoCeu, entradasComBrilho, podeDescobrir, requisitoCumprido,
} from '../Games/ilhas-dos-dragoes/caderno.js';
import { ENTRADAS, ENTRADA_POR_ID } from '../Games/ilhas-dos-dragoes/dados.js';
import { ENFEITES, ESTRELAS_DO_MUNDO, estrelasProximasParaColetar } from '../Games/ilhas-dos-dragoes/estrelas.js';
import {
  BAU_ARMARIO, acaoPerto, criarEstado, passo,
} from '../Games/ilhas-dos-dragoes/jogo.js';
import { textoDaPista } from '../Games/ilhas-dos-dragoes/pistas.js';
import { carregar, normalizar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import {
  avancar, climaDoDia, direcaoDaLua, direcaoDoSol, estadoClima,
} from '../Games/ilhas-dos-dragoes/tempo.js';
import { DADOS_IDADE, alturaDoSuporte } from '../Games/ilhas-dos-dragoes/voo.js';
import { espalharIlha } from '../Games/ilhas-dos-dragoes/espalhamento.js';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const jogando = extra => criarEstado({ etapa: 'jogando', ...extra });
const NORTE = { x: 0, y: 0, z: -1 };
const SUL = { x: 0, y: 0, z: 1 };

// Correções da revisão da Fase B (2026-12-02): cada teste trava um defeito achado jogando ou medindo.
describe('Ilhas dos Dragões — revisão da Fase B', () => {
  describe('Armário', () => {
    it('em cima do baú a tecla E abre o Armário (antes “descansar no Ninho” sempre ganhava)', () => {
      const y = alturaDoTerreno(BAU_ARMARIO.x, BAU_ARMARIO.z);
      expect(acaoPerto(jogando({ ...BAU_ARMARIO, y, modo: 'chao' }))?.tipo).toBe('armario');
      expect(acaoPerto(jogando({ x: BAU_ARMARIO.x + 3, z: BAU_ARMARIO.z, y, modo: 'chao' }))?.tipo).toBe('armario');
    });

    it('no meio do Ninho E continua sendo descansar, e voando alto por cima do baú não há ação', () => {
      const ninho = LUGARES.find(l => l.id === 'ninho');
      const y = alturaDoTerreno(ninho.x, ninho.z);
      expect(acaoPerto(jogando({ x: ninho.x, z: ninho.z, y, modo: 'chao' }))?.tipo).toBe('dormir');
      expect(acaoPerto(jogando({ ...BAU_ARMARIO, y: y + 20, modo: 'voo' }))).toBeNull();
    });

    it('a lista de enfeites do jogo é a mesma dos modelos da referência', () => {
      const ref = readFileSync(resolve(RAIZ, 'docs/planos/j16-dragoes-referencia/enfeites.js'), 'utf8');
      for (const e of ENFEITES) {
        expect(ref).toContain(`id: '${e.id}', nome: '${e.nome}', estrelas: ${e.estrelas}, no: '${e.no}'`);
      }
    });
  });

  it('enfeites.js e rios.js do jogo são cópias fiéis da referência', () => {
    for (const nome of ['enfeites.js', 'rios.js']) {
      const ref = readFileSync(resolve(RAIZ, 'docs/planos/j16-dragoes-referencia', nome), 'utf8');
      const jogo = readFileSync(resolve(RAIZ, 'Games/ilhas-dos-dragoes/cena', nome), 'utf8');
      expect(jogo).toBe(ref);
    }
  });

  describe('descobertas', () => {
    it('todo bicho que aparece numa hora pode ser descoberto nessa hora', () => {
      for (const b of BICHOS_DADOS) {
        const entrada = ENTRADA_POR_ID[b.id];
        for (let hora = 0; hora < 24; hora += 0.25) {
          expect(requisitoCumprido(entrada, { hora, poderes: ['faro', 'mergulho'] }), `${b.id} às ${hora}`).toBe(bichoAtivoNaHora(b, hora));
        }
      }
    });

    it('a corrente de ar só entra no caderno quando ela entra na corrente, mas o ✨ aparece antes', () => {
      const perto = { x: CORRENTE_DE_AR.x, y: 40, z: CORRENTE_DE_AR.z + 30 };
      const ent = ENTRADA_POR_ID['corrente-de-ar'];
      expect(podeDescobrir(ent, { posDragao: perto, posCamera: perto, dirCamera: NORTE }, 2)).toBe(false);
      expect(entradasComBrilho(jogando(), { hora: 10 }).map(e => e.id)).toContain('corrente-de-ar');

      const dentro = jogando({ idade: 'jovem', x: CORRENTE_DE_AR.x, y: 40, z: CORRENTE_DE_AR.z, modo: 'voo' });
      const r = passo(dentro, {}, 1 / 60, {});
      expect(r.eventos.some(e => e.tipo === 'descoberta' && e.id === 'corrente-de-ar')).toBe(true);
    });

    it('chegar a 30 m da beira de qualquer uma das 5 Ilhas do Céu descobre as Ilhas do Céu', () => {
      const ent = ENTRADA_POR_ID['ilhas-do-ceu'];
      for (const ic of ILHAS_DO_CEU) {
        const beira = { x: ic.x + ic.raio + 25, y: ic.y + 3, z: ic.z };
        expect(podeDescobrir(ent, { posDragao: beira, dirCamera: SUL }, 0), ic.id).toBe(true);
      }
      expect(distanciaAteIlhasDoCeu({ x: ILHAS_DO_CEU[0].x, y: 5, z: ILHAS_DO_CEU[0].z })).toBeGreaterThan(30);
    });

    it('a nuvem de chuva é descoberta por baixo, voando reto, em todas as ilhas', () => {
      const ent = ENTRADA_POR_ID['nuvem-de-chuva'];
      for (const ilha of ILHAS) {
        const posChuva = { x: ilha.x, y: ilha.altura + 38, z: ilha.z };
        const y = Math.min(DADOS_IDADE.jovem.teto, Math.max(0, alturaDoTerreno(ilha.x, ilha.z)) + 6);
        const dentro = { x: ilha.x + 10, y, z: ilha.z };
        expect(podeDescobrir(ent, { posDragao: dentro, dirCamera: NORTE, direcoesCeu: { posChuva } }, 0.8), ilha.id).toBe(true);
        const fora = { x: ilha.x, y, z: ilha.z + 50 };
        expect(podeDescobrir(ent, { posDragao: fora, dirCamera: NORTE, direcoesCeu: { posChuva } }, 0.8), ilha.id).toBe(true);
        expect(podeDescobrir(ent, { posDragao: fora, dirCamera: SUL, direcoesCeu: { posChuva } }, 0.8), ilha.id).toBe(false);
      }
    });

    it('a pista de explorar não manda de dia atrás de bicho da noite', () => {
      const vagalume = BICHOS_DADOS.find(b => b.id === 'vaga-lume');
      const caderno = Object.fromEntries(ENTRADAS.filter(e => e.id !== 'vaga-lume' && e.id !== 'beija-flor').map(e => [e.id, { dia: 1, quadrado: 'D6' }]));
      const base = {
        ...jogando({ idade: 'jovem', x: vagalume.x, y: 60, z: vagalume.z, modo: 'voo' }),
        nivel: 'aventura',
        caderno,
        descobertas: Object.keys(caderno),
        mirantes: ILHAS.map(i => i.id),
      };
      const alvo = hora => textoDaPista('explorar', { ...base, relogio: { dia: 1, hora } }).marco;
      expect(Math.hypot(alvo(12).x - 8, alvo(12).z - 245)).toBeLessThan(5);
      expect(Math.hypot(alvo(22).x - vagalume.x, alvo(22).z - vagalume.z)).toBeLessThan(5);
    });
  });

  it('de relógio na mão: 2 min de chuva, 1 min de espera e 1 min de arco-íris por dia (C.2)', () => {
    // Conta segundos reais andando o relógio, sem usar as constantes: a chuva durava 2 segundos.
    for (let dia = 1; dia <= 12; dia += 1) {
      let relogio = { dia, hora: 6 };
      let chuva = 0;
      let espera = 0;
      let arco = 0;
      while (relogio.hora < 18) {
        const c = estadoClima(relogio);
        if (c.chovendo) {
          chuva += 0.25;
          expect(relogio.hora).toBeGreaterThanOrEqual(10);
          expect(relogio.hora).toBeLessThanOrEqual(16);
        } else if (c.arcoIris) arco += 0.25;
        else if (chuva > 0 && arco === 0) espera += 0.25;
        relogio = avancar(relogio, 0.25);
        if (relogio.dia !== dia) break;
      }
      expect(Math.abs(chuva - 120), `chuva do dia ${dia}`).toBeLessThan(1);
      expect(Math.abs(espera - 60), `espera do dia ${dia}`).toBeLessThan(1);
      expect(Math.abs(arco - 60), `arco-íris do dia ${dia}`).toBeLessThan(1);
    }
  });

  describe('bichos', () => {
    it('gavião e morcego voam numa altura só, alcançável pelo jovem e acima do chão', () => {
      for (const id of ['gaviao', 'morcego']) {
        const b = BICHOS_DADOS.find(x => x.id === id);
        let anterior = null;
        for (let t = 0; t < 60; t += 1 / 30) {
          const p = posicaoDoBicho(b, t);
          expect(p.y).toBeLessThan(DADOS_IDADE.jovem.teto - 5);
          expect(p.y - alturaDoTerreno(p.x, p.z)).toBeGreaterThan(5);
          if (anterior) expect(Math.abs(p.y - anterior.y)).toBeLessThan(0.1);
          anterior = p;
        }
      }
    });

    it('quem nada e quem voa aponta para onde vai, sem dar meia-volta de repente', () => {
      for (const b of BICHOS_DADOS.filter(x => x.jeito === 'nadar' || x.jeito === 'voar')) {
        for (let t = 1; t < 90; t += 0.25) {
          const a = posicaoDoBicho(b, t);
          const d = posicaoDoBicho(b, t + 0.05);
          const rumo = Math.atan2(d.x - a.x, d.z - a.z);
          const erro = Math.atan2(Math.sin(rumo - a.direcao), Math.cos(rumo - a.direcao));
          expect(Math.abs(erro), `${b.id} t=${t}`).toBeLessThan(0.15);
        }
      }
    });

    it('pinguim e foca ficam na beira do mar', () => {
      for (const id of ['pinguim', 'foca']) {
        const b = BICHOS_DADOS.find(x => x.id === id);
        expect(alturaDoTerreno(b.x, b.z), id).toBeLessThan(5);
        const onde = ENTRADA_POR_ID[id].onde;
        expect([onde.x, onde.z]).toEqual([b.x, b.z]);
      }
    });
  });

  describe('estrelas', () => {
    it('as três da corrente ficam no meio dela e dá para pegar subindo', () => {
      const daCorrente = ESTRELAS_DO_MUNDO.filter(e => Math.hypot(e.x - CORRENTE_DE_AR.x, e.z - CORRENTE_DE_AR.z) < 1);
      expect(daCorrente).toHaveLength(3);
      let estado = jogando({ idade: 'jovem', x: CORRENTE_DE_AR.x, y: 30, z: CORRENTE_DE_AR.z, modo: 'voo' });
      estado = { ...estado, posicao: { ...estado.posicao, velocidade: 0 } };
      for (let i = 0; i < 60 * 10; i += 1) estado = passo(estado, { freio: true }, 1 / 60, {}).estado;
      for (const e of daCorrente) expect(estado.estrelas).toContain(e.indice);
    });

    it('há uma estrela em cima de cada mirante e nenhuma passa do teto de voo', () => {
      for (const m of LUGARES.filter(l => l.tipo === 'mirante')) {
        const doMirante = ESTRELAS_DO_MUNDO.filter(e => Math.hypot(e.x - m.x, e.z - m.z) < 2);
        expect(doMirante, m.id).toHaveLength(1);
      }
      for (const e of ESTRELAS_DO_MUNDO) {
        if (e.lugar === 'ninho') expect(e.y).toBeLessThan(DADOS_IDADE.filhote.teto);
        else if (e.lugar !== 'ceu') expect(e.y).toBeLessThan(DADOS_IDADE.jovem.teto);
      }
    });

    it('nenhuma estrela baixa fica enterrada na malha de 4 m nem dentro de uma árvore', () => {
      for (const e of ESTRELAS_DO_MUNDO.filter(x => !x.submersa && x.lugar !== 'ceu')) {
        for (let k = 0; k < 8; k += 1) {
          const a = (k / 8) * Math.PI * 2;
          const h = alturaDoTerreno(e.x + Math.cos(a) * 4, e.z + Math.sin(a) * 4);
          expect(e.y, `estrela ${e.indice}`).toBeGreaterThan(h + 0.8);
        }
        if (e.tipo !== 'chao') continue;
        const grandes = espalharIlha(ILHAS.find(i => i.id === e.lugar))
          .filter(it => /^(arvore|pinheiro|cogumelo|palmeira|araucaria|mandacaru|cristal|rocha|basalto|seca|espinhos)/.test(it.tipo));
        expect(grandes.some(o => Math.hypot(o.x - e.x, o.z - e.z) < 3), `estrela ${e.indice}`).toBe(false);
      }
      expect(estrelasProximasParaColetar(ESTRELAS_DO_MUNDO[0], [], [])).toEqual([0]);
    });
  });

  describe('Ilhas do Céu', () => {
    it('o chão da física é o morrinho que se vê, no meio e na beira', () => {
      for (const ic of ILHAS_DO_CEU) {
        for (const f of [0, 0.4, 0.8]) {
          const x = ic.x + ic.raio * f;
          const topo = topoDaIlhaDoCeu(ic, x, ic.z);
          const desenhado = ic.y + 0.1 + ic.raio * 0.12 * Math.sqrt(1 - (f / 0.99) ** 2);
          expect(topo).toBeCloseTo(desenhado, 5);
          expect(alturaDoSuporte(-14, x, ic.z, topo + 1)).toBeCloseTo(topo, 5);
        }
        expect(topoDaIlhaDoCeu(ic, ic.x + ic.raio * 1.1, ic.z)).toBe(-Infinity);
      }
    });

    it('estrelas e plantas ficam em cima da grama, não dentro dela', () => {
      const sobre = p => Math.max(...ILHAS_DO_CEU.map(ic => topoDaIlhaDoCeu(ic, p.x, p.z)));
      const baixas = ESTRELAS_DO_MUNDO.filter(e => e.lugar === 'ceu' && e.tipo === 'chao' && Number.isFinite(sobre(e)));
      expect(baixas.length).toBeGreaterThan(0);
      for (const e of baixas) expect(e.y - sobre(e), `estrela ${e.indice}`).toBeGreaterThan(1.5);
      const { orquidea, bromelia } = ENTRADA_POR_ID;
      expect(Math.abs(bromelia.onde.y - sobre(bromelia.onde))).toBeLessThan(0.3);
      // A orquídea vive presa no tronco, acima do chão
      expect(orquidea.onde.y - sobre(orquidea.onde)).toBeGreaterThan(1.5);
    });
  });

  describe('fotos do caderno', () => {
    const comCamera = ENTRADAS.filter(e => e.foto?.tipo === 'cena');

    it('nenhuma câmera fica dentro do morro (eram 9: as fotos só mostravam mar)', () => {
      for (const e of comCamera) {
        const [x, y, z] = e.foto.pos;
        expect(y - Math.max(0, alturaDoTerreno(x, z)), e.id).toBeGreaterThan(2);
      }
    });

    it('a câmera enxerga o lugar da foto sem morro na frente', () => {
      for (const e of comCamera.filter(item => item.onde.tipo === 'lugar' && !['ilha-do-ninho', 'cratera'].includes(item.id))) {
        const [x, y, z] = e.foto.pos;
        const lugar = LUGARES.find(l => l.id === e.onde.id);
        const alvo = { x: lugar.x, y: alturaDoTerreno(lugar.x, lugar.z) + 1.5, z: lugar.z };
        for (let t = 0; t < 0.95; t += 0.05) {
          const altura = y + (alvo.y - y) * t;
          const chao = alturaDoTerreno(x + (alvo.x - x) * t, z + (alvo.z - z) * t);
          expect(altura - chao, `${e.id} em ${t.toFixed(2)}`).toBeGreaterThan(0);
        }
      }
    });

    it('as fotos do Sol e da Lua apontam para eles na hora da foto', () => {
      const apontaPara = (e, dir) => {
        const d = e.foto.alvo.map((v, i) => v - e.foto.pos[i]);
        const tam = Math.hypot(...d);
        return (d[0] * dir.x + d[1] * dir.y + d[2] * dir.z) / tam;
      };
      expect(apontaPara(ENTRADA_POR_ID.sol, direcaoDoSol(ENTRADA_POR_ID.sol.foto.hora))).toBeGreaterThan(Math.cos(0.35));
      expect(apontaPara(ENTRADA_POR_ID.lua, direcaoDaLua(ENTRADA_POR_ID.lua.foto.hora))).toBeGreaterThan(Math.cos(0.12));
    });
  });

  describe('mundo salvo', () => {
    it('descarta enfeite que não existe ou ainda não foi ganho e devolve os já ganhos', () => {
      const n = normalizar({ ...JSON.parse(serializar(jogando())), estrelas: Array.from({ length: 23 }, (_, i) => i), dragao: { enfeites: ['capa-do-batman'], enfeiteUsado: 'coroa-estrelas' } });
      expect(n.dragao.enfeites).toEqual(['lenco', 'chapeu']);
      expect(n.dragao.enfeiteUsado).toBeNull();
    });

    it('quem salvou numa Ilha do Céu volta a voar lá em cima sem ser empurrado para baixo', () => {
      const ic = ILHAS_DO_CEU.find(i => i.id === 'ceu-4');
      const salvo = serializar(jogando({ idade: 'jovem', x: ic.x, y: ic.y + 0.6, z: ic.z, modo: 'chao' }));
      let { estado } = carregar(salvo);
      for (let i = 0; i < 120; i += 1) estado = passo(estado, { subir: true }, 1 / 60, {}).estado;
      expect(estado.posicao.y).toBeGreaterThan(ic.y + 5);
      // no mesmo lugar, mas baixo, o teto continua o normal
      const baixo = carregar(serializar(jogando({ idade: 'jovem', x: ic.x, y: 20, z: ic.z, modo: 'voo' }))).estado;
      expect(baixo.posicao.naZonaDoCeu).toBe(false);
    });
  });

  it('a geleira e o riacho descem a encosta, e o riacho tem musgo na margem e chega ao mar', () => {
    for (const [id, { pontos, larguras }] of Object.entries(RIOS)) {
      expect(larguras).toHaveLength(pontos.length);
      for (let i = 1; i < pontos.length; i += 1) {
        const antes = alturaDoTerreno(...pontos[i - 1]);
        expect(alturaDoTerreno(...pontos[i]), `${id} trecho ${i}`).toBeLessThan(antes + 0.5);
      }
    }
    const { pontos } = RIOS.riacho;
    expect(alturaDoTerreno(...pontos[pontos.length - 1])).toBeLessThan(0);
    const musgos = espalharIlha(ILHAS.find(i => i.id === 'vulcao')).filter(i => i.tipo === 'musgo');
    const naMargem = musgos.filter(m => pontos.some(([x, z]) => Math.hypot(m.x - x, m.z - z) < 4));
    expect(naMargem.length).toBeGreaterThanOrEqual(5);
    const salamandra = BICHOS_DADOS.find(b => b.id === 'salamandra');
    expect(Math.min(...pontos.map(([x, z]) => Math.hypot(salamandra.x - x, salamandra.z - z)))).toBeLessThan(6);
  });
});

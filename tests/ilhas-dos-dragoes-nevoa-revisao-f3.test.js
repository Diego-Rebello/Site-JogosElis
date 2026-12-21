// Revisão da Fase 3 (Jardim Gigante): o que travava, enganava ou não aparecia na tela.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { dormirNoNinho } from '../Games/ilhas-dos-dragoes/jogo.js';
import { caixasDaParedeDeNevoa, criarCenaDoAlem } from '../Games/ilhas-dos-dragoes/cena/alem.js';
import { paredeDeNevoa } from '../Games/ilhas-dos-dragoes/cena/pecas-alem.js';
import { alturaDoTerreno, definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { PASSAGEM } from '../Games/ilhas-dos-dragoes/travessia.js';
import { criarFixtureFase3 } from './apoio/ilhas-alem.js';

const {
  BOTOES_JARDIM, FLORES_DANCA, FLORES_DOADORAS, FLORES_DO_JARDIM, LUGARES_JARDIM, PECAS_DO_ACAMPAMENTO,
  abrirDancaAbelha, atualizarFase3, candidatosAcaoJardim, conversarComNuvem, criarFloresGigantes, estadoJardim,
  fracaoDoJardim, ilhasDoAlemProntas, perguntaFracaoPendente, pistaDaFase3, posicaoNaDanca, proximoDoPolen,
  tentarFlorDanca, tentarRespostaFracao,
} = pedacoAlem;

const TRES = ['flor-1', 'flor-2', 'flor-3'];
const em = (est, alvo, resto = {}) => ({ ...est, posicao: { ...est.posicao, x: alvo.x, y: 6, z: alvo.z, modo: 'chao', ...resto } });
const falas = res => res.eventos.filter(e => e.tipo === 'falaIlha').map(e => e.texto);
let relogio = 0;
/** Fixture no pólen, num instante bem depois do anterior (os avisos não se repetem em seguida). */
const noPolen = (nivel, feitos = [], dados = {}) => {
  relogio += 1000;
  return { ...criarFixtureFase3('polen', { nivel, feitos: [...TRES, ...feitos], dados }), tempoDeJogo: relogio };
};

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras(ilhasDoAlemProntas());
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('Revisão da Fase 3 — as flores na cena', () => {
  const grupo = () => criarFloresGigantes(alturaDoTerreno);

  it('toda peça tem triângulos: a flor aberta tem pétalas, e não só o miolo', () => {
    for (const malha of grupo().children) {
      expect(malha.geometry?.attributes?.position?.count ?? malha.children[0]?.geometry.attributes.position.count).toBeGreaterThan(0);
    }
  });

  it('de longe, a metade desenhada é a mesma no caule e na flor', () => {
    const g = grupo();
    g.userData.aplicarEstado({ jardimAberto: true, reduzido: true });
    const inst = g.children.filter(m => m.isInstancedMesh);
    const caules = inst.at(-2).count;
    const corolas = inst.filter((_, i) => i < 12 && i % 3 === 1).reduce((n, m) => n + m.count, 0);
    expect(corolas).toBe(caules);
    expect(caules).toBeLessThan(FLORES_DO_JARDIM.length);
  });
});

describe('Revisão da Fase 3 — a dança', () => {
  it('a abelha sobe requebrando durante o tempo certo e volta por um lado de cada vez', () => {
    expect(posicaoNaDanca(0, 2)).toMatchObject({ y: 50, requebrando: true });
    expect(posicaoNaDanca(1.99, 2).y).toBeLessThan(-52);
    expect(posicaoNaDanca(2.6, 2)).toMatchObject({ requebrando: false, segundos: 2 });
    expect(posicaoNaDanca(2.6, 2).x).toBeGreaterThan(20);
    expect(posicaoNaDanca(2.6 + 3.2, 2).x).toBeLessThan(-20);
  });

  it('flor já achada não conta como engano, e uma boa vale mesmo antes da vez dela', () => {
    let est = criarFixtureFase3('danca', { nivel: 'desafio', hora: 10 });
    est = tentarFlorDanca(est, 'flor-2').estado;
    expect(estadoJardim(est).feitos).toContain('flor-2');
    const deNovo = tentarFlorDanca(est, 'flor-2');
    expect(falas(deNovo)[0]).toMatch(/já achou/);
    expect(estadoJardim(deNovo.estado).dados.enganoDanca).toBeFalsy();
  });

  it('no Passeio, a seta leva primeiro à colmeia e só depois da dança à flor', () => {
    let est = criarFixtureFase3('danca', { nivel: 'passeio', hora: 10 });
    est = em(est, LUGARES_JARDIM.posto);
    expect(pistaDaFase3(est, 'passeio').guia).toMatchObject({ x: LUGARES_JARDIM.colmeia.x });
    est = abrirDancaAbelha(est).estado;
    expect(pistaDaFase3(est, 'passeio').guia).toMatchObject({ x: FLORES_DANCA[0].x });
  });

  it('voando alto por cima, a flor não responde ao E', () => {
    const est = criarFixtureFase3('danca', { hora: 10 });
    const tem = e => candidatosAcaoJardim(e).some(c => c.acao.tipo === 'alem-flor-danca');
    expect(tem(em(est, FLORES_DANCA[0]))).toBe(true);
    expect(tem(em(est, FLORES_DANCA[0], { y: 45, modo: 'voo' }))).toBe(false);
  });
});

describe('Revisão da Fase 3 — o pólen', () => {
  it('toda flor aberta dá pólen: as da dança e os botões que ela já abriu', () => {
    const est = noPolen('aventura', ['botao-3']);
    expect(estadoJardim(atualizarFase3(em(est, FLORES_DANCA[2]), {}, 0.1).estado).dados.polen).toBe('roxo');
    expect(estadoJardim(atualizarFase3(em(est, BOTOES_JARDIM[2]), {}, 0.1).estado).dados.polen).toBe('rosa');
  });

  it('botão sem pólen explica o que fazer, e o verdinho também', () => {
    const semPolen = atualizarFase3(em(noPolen('passeio'), BOTOES_JARDIM[0]), {}, 0.1);
    expect(falas(semPolen)).toEqual(['Este botão é amarelo. Encoste primeiro em uma flor aberta amarela!']);
    const fundo = FLORES_DO_JARDIM.find(f => f.papel === 'fundo');
    const verde = atualizarFase3(em(noPolen('passeio', [], { polen: fundo.cor }), fundo), {}, 0.1);
    expect(falas(verde)[0]).toMatch(/verdinho/);
    expect(estadoJardim(verde.estado).feitos).toEqual(TRES);
  });

  it('as falas concordam com a palavra: botão amarelo, pólen roxo', () => {
    const res = atualizarFase3(em(noPolen('aventura', [], { polen: 'roxo' }), BOTOES_JARDIM[0]), {}, 0.1);
    expect(falas(res)).toEqual(['Este botão é amarelo, e o seu pólen é roxo. Procure um da mesma cor!']);
  });

  it('passar voando a 45 m de altura não abre botão', () => {
    const est = em(noPolen('aventura', [], { polen: 'amarelo' }), BOTOES_JARDIM[0], { y: 45, modo: 'voo' });
    expect(estadoJardim(atualizarFase3(est, {}, 0.1).estado).feitos).toEqual(TRES);
  });

  it.each(['passeio', 'aventura', 'desafio'])('no nível %s, quem só segue a pista abre o jardim inteiro', (nivel) => {
    let est = em(noPolen(nivel), LUGARES_JARDIM.colmeia);
    for (let i = 0; i < 80 && estadoJardim(est).etapa === 'polen'; i += 1) {
      const passo = proximoDoPolen(est);
      const antes = JSON.stringify(estadoJardim(est));
      est = { ...em(est, passo.alvo), tempoDeJogo: (relogio += 100) };
      if (passo.tipo === 'pergunta') {
        // fechou a pergunta com Esc antes: o dragão-nuvem faz de novo
        const { pergunta } = conversarComNuvem(est).eventos.find(e => e.tipo === 'abrirFracaoJardim');
        est = tentarRespostaFracao(est, pergunta.id, pergunta.certa).estado;
      } else {
        est = atualizarFase3(est, { rajada: passo.tipo === 'rajada' }, 0.1).estado;
      }
      est = carregar(serializar(est)).estado;
      expect(JSON.stringify(estadoJardim(est)), `parou em ${passo.tipo}`).not.toBe(antes);
    }
    expect(estadoJardim(est).etapa).toBe('noite');
  });

  it('a fração da tela é sempre verdadeira: 5 de 8 não vira 1/2', () => {
    const marcos = BOTOES_JARDIM.slice(0, 8).map((_, i) => (
      fracaoDoJardim(noPolen('aventura', BOTOES_JARDIM.slice(0, i + 1).map(b => b.id))).marco));
    expect(marcos).toEqual([null, '1/4', null, '1/2', null, '3/4', null, null]);
  });

  it('com as duas perguntas guardadas, responder a primeira abre a segunda', () => {
    const est = noPolen('desafio', BOTOES_JARDIM.slice(0, 7).map(b => b.id));
    expect(perguntaFracaoPendente(est).id).toBe('fracao-3');
    const res = tentarRespostaFracao(est, 'fracao-3', '1/4');
    expect(res.eventos.find(e => e.tipo === 'abrirFracaoJardim').pergunta.id).toBe('fracao-6');
  });

  it('a Rajada convida quando a cor serve e diz a cor que falta quando não serve', () => {
    const convite = atualizarFase3(em(noPolen('desafio', [], { polen: 'coral' }), LUGARES_JARDIM.posto), {}, 0.1);
    expect(falas(convite)).toEqual(['Agora juntos: sopre com a Rajada!']);
    const est = noPolen('desafio', ['botao-9', 'botao-10', 'botao-11'], { polen: 'rosa' });
    const outra = atualizarFase3(em(est, LUGARES_JARDIM.posto), { rajada: true }, 0.1);
    expect(falas(outra)).toEqual(['Nos espinhos ainda falta pólen coral. Traga um pouco e a gente sopra junto!']);
  });
});

describe('Revisão da Fase 3 — noite e frutos', () => {
  it('de noite, a pista chama para a flor em vez de mandar voltar depois das 19 horas', () => {
    const pista = pistaDaFase3(criarFixtureFase3('noite', { hora: 21 }), 'aventura');
    expect(pista.texto).toMatch(/abriu/);
    expect(pista.marco).toMatchObject({ x: LUGARES_JARDIM.florDaNoite.x });
  });

  it('o jardim não abre na frente dela, nem de perto nem de fora da ilha', () => {
    const etapa = (pos) => estadoJardim(atualizarFase3({ ...criarFixtureFase3('frutos', { hora: 8 }), posicao: pos }, {}, 0.1).estado).etapa;
    const olhando = { x: 1500, y: 20, z: -200, modo: 'voo', velocidade: 0, vy: 0 };
    expect(etapa({ ...olhando, direcao: 45 })).toBe('frutos');
    expect(etapa({ ...olhando, direcao: 225 })).toBe('fujao');
    expect(etapa({ ...olhando, x: 1740, z: -395, direcao: 90 })).toBe('frutos');
  });

  it('dormindo no Ninho, ela acorda com o recado do jardim', () => {
    const est = criarFixtureFase3('frutos', { hora: 22 });
    const res = dormirNoNinho(em(est, PECAS_DO_ACAMPAMENTO.pouso));
    expect(res.eventosAlem.map(e => e.texto)).toContain('O jardim amanheceu diferente. Venha ver!');
  });
});

describe('Revisão da Fase 3: o desenho no acampamento', () => {
  it('as caixas cobrem a parede de névoa inteira, em qualquer momento do balanço', () => {
    for (const folha of [1, 2]) {
      const parede = paredeDeNevoa({ lado: folha === 1 ? -1 : 1 });
      parede.position.x = folha === 1 ? PASSAGEM.ida.x : PASSAGEM.volta.x;
      const caixa = caixasDaParedeDeNevoa(folha).reduce((a, b) => a.union(b), new THREE.Box3());
      for (let t = 0; t < 120; t += 7) {
        parede.userData.atualizar(t);
        parede.updateMatrixWorld(true);
        parede.traverse((o) => {
          if (!o.isMesh) return;
          if (o.isInstancedMesh) o.computeBoundingBox(); else o.geometry.computeBoundingBox();
          const b = (o.boundingBox ?? o.geometry.boundingBox).clone().applyMatrix4(o.matrixWorld);
          expect(caixa.containsBox(b), `folha ${folha}, t ${t}`).toBe(true);
        });
      }
    }
  });

  it('a parede só é desenhada quando a câmera olha para ela', () => {
    const cena = new THREE.Scene();
    const alem = criarCenaDoAlem(cena, { folha: 2 });
    const parede = cena.getObjectByName('parede-de-nevoa');
    const camera = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 3000);
    camera.position.set(1082, 8, 14);
    const olhar = (x) => {
      camera.lookAt(x, 8, 14);
      alem.atualizar(1, criarFixtureFase3('danca'), { posCam: camera.position, camera, fimNevoa: 650 });
      return parede.visible;
    };
    expect(olhar(2000)).toBe(false);
    expect(olhar(0)).toBe(true);
    // de lado para leste, a parede continua atrás dela (uma caixa só errava aqui)
    for (const rumo of [70, 115]) {
      const r = (rumo * Math.PI) / 180;
      camera.lookAt(1082 + Math.sin(r) * 100, 8, 14 - Math.cos(r) * 100);
      alem.atualizar(1, criarFixtureFase3('danca'), { posCam: camera.position, camera, fimNevoa: 650 });
      expect(parede.visible, `rumo ${rumo}`).toBe(false);
    }
  });

  it('os amigos de longe viram estátua no mesmo lugar, e voltam a ser dragão de perto', () => {
    const cena = new THREE.Scene();
    const alem = criarCenaDoAlem(cena, { folha: 2 });
    const dragao = cena.getObjectByName('alem-dragao-folha');
    alem.atualizar(0, criarFixtureFase3('danca'), { movimentoReduzido: true }); // põe cada um no lugar
    const ver = (dx) => {
      const posCam = new THREE.Vector3(dragao.position.x + dx, 8, dragao.position.z);
      alem.atualizar(1, criarFixtureFase3('danca'), { posCam, fimNevoa: 650, movimentoReduzido: true });
      return dragao.visible;
    };
    expect(ver(10)).toBe(true);
    const grupo = dragao.parent;
    const antes = grupo.children.length;
    expect(ver(100)).toBe(false);
    expect(grupo.children.length).toBe(antes + 1);
    const estatua = grupo.children.at(-1);
    expect(estatua.visible).toBe(true);
    expect(estatua.position.distanceTo(dragao.position)).toBeLessThan(0.01);
    expect(ver(10)).toBe(true);
    expect(estatua.visible).toBe(false);
  });
});

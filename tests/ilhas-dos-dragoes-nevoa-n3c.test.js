// N3C — O pólen, botões, Rajada em dupla e frações.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as pedacoAlem from '../Games/ilhas-dos-dragoes/alem.js';
import { definirAlem } from '../Games/ilhas-dos-dragoes/alem-ponte.js';
import { definirIlhasExtras } from '../Games/ilhas-dos-dragoes/mundo.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';
import { criarAlem, criarFixtureAlem } from './apoio/ilhas-alem.js';

const {
  BOTOES_JARDIM, FLORES_DOADORAS, LUGARES_JARDIM, ilhasDoAlemProntas,
  atualizarFase3, botoesDoNivel, fracaoDoJardim, perguntaFracaoPendente,
  tentarRespostaFracao, usarRajadaEmDupla,
} = pedacoAlem;

function fixturePolen(nivel = 'desafio') {
  return criarFixtureAlem({
    nivel,
    alem: criarAlem('duas-ilhas', {
      mesa: ['passagem', 'acampamento', 'pegadas', 'jardim'],
      farois: ['pegadas'],
      daVez: 'jardim',
      ilhas: {
        pegadas: { etapa: 'fim', feitos: [], dados: {} },
        jardim: { etapa: 'polen', feitos: ['flor-1', 'flor-2', 'flor-3'], dados: {} },
      },
    }),
  });
}

beforeEach(() => {
  definirAlem(pedacoAlem);
  definirIlhasExtras(ilhasDoAlemProntas());
});
afterEach(() => {
  definirIlhasExtras([]);
  definirAlem(null);
});

describe('N3C — o pólen e as frações', () => {
  it('níveis têm 4/2 cores (Passeio), 8/3 cores (Aventura) e 12/4 cores (Desafio)', () => {
    const p = botoesDoNivel('passeio');
    const a = botoesDoNivel('aventura');
    const d = botoesDoNivel('desafio');
    expect(p).toHaveLength(4);
    expect(new Set(p.map(b => b.cor)).size).toBe(2);
    expect(a).toHaveLength(8);
    expect(new Set(a.map(b => b.cor)).size).toBe(3);
    expect(a.every(b => !b.espinhos)).toBe(true);
    expect(d).toHaveLength(12);
    expect(new Set(d.map(b => b.cor)).size).toBe(4);
    expect(d.filter(b => b.espinhos)).toHaveLength(4);
  });

  it('trocar cor 20 vezes funciona; cor diferente não abre e não gasta pólen', () => {
    let est = fixturePolen('desafio');
    const doadoras = FLORES_DOADORAS.slice(0, 4);
    for (let i = 0; i < 20; i += 1) {
      const f = doadoras[i % doadoras.length];
      est = { ...est, posicao: { ...est.posicao, x: f.x, y: 6, z: f.z, modo: 'chao' } };
      est = atualizarFase3(est, {}, 0.1).estado;
      expect(est.alem.ilhas.jardim.dados.polen).toBe(f.cor);
    }
    // agora está com o pólen da 4.ª doadora; encostar em botão de outra cor não abre e não gasta
    const polenAntes = est.alem.ilhas.jardim.dados.polen;
    const outroBotao = BOTOES_JARDIM.find(b => !b.espinhos && b.cor !== polenAntes);
    est = { ...est, posicao: { ...est.posicao, x: outroBotao.x, y: 6, z: outroBotao.z, modo: 'chao' } };
    est = atualizarFase3(est, {}, 0.1).estado;
    expect(est.alem.ilhas.jardim.feitos).not.toContain(outroBotao.id);
    expect(est.alem.ilhas.jardim.dados.polen).toBe(polenAntes);
  });

  it('perguntas de fração 3/12→1/4 e 6/12→1/2 dão dicas sem "errado" nem repetição', () => {
    let est = fixturePolen('desafio');
    const tres = BOTOES_JARDIM.slice(0, 3).map(b => b.id);
    est = {
      ...est,
      alem: { ...est.alem, ilhas: { ...est.alem.ilhas, jardim: { ...est.alem.ilhas.jardim, feitos: ['flor-1', 'flor-2', 'flor-3', ...tres] } } },
    };
    expect(fracaoDoJardim(est)).toMatchObject({ abertos: 3, total: 12, simplificada: '1/4', marco: '1/4' });
    const p3 = perguntaFracaoPendente(est);
    expect(p3?.id).toBe('fracao-3');
    let ultima = '';
    for (let t = 1; t <= 4; t += 1) {
      const e = tentarRespostaFracao(est, 'fracao-3', '1/2', { tentativa: t, ultimaDica: ultima });
      expect(e.acertou).toBe(false);
      expect(e.dica.toLowerCase()).not.toContain('errado');
      expect(e.dica).not.toBe(ultima);
      ultima = e.dica;
    }
    est = tentarRespostaFracao(est, 'fracao-3', '1/4').estado;
    expect(perguntaFracaoPendente(est)).toBeNull();

    const seis = BOTOES_JARDIM.slice(0, 6).map(b => b.id);
    est = {
      ...est,
      alem: { ...est.alem, ilhas: { ...est.alem.ilhas, jardim: { ...est.alem.ilhas.jardim, feitos: ['flor-1', 'flor-2', 'flor-3', ...seis] } } },
    };
    expect(fracaoDoJardim(est)).toMatchObject({ abertos: 6, total: 12, simplificada: '1/2', marco: '1/2' });
    expect(perguntaFracaoPendente(est)?.id).toBe('fracao-6');
    est = tentarRespostaFracao(est, 'fracao-6', '1/2').estado;
    expect(perguntaFracaoPendente(est)).toBeNull();
  });

  it.each(['passeio', 'aventura', 'desafio'])('robô abre o jardim inteiro no nível %s e persiste ao salvar', (nivel) => {
    let est = fixturePolen(nivel);
    const req = botoesDoNivel(nivel);
    const porCor = new Map();
    for (const b of req) {
      if (!porCor.has(b.cor)) porCor.set(b.cor, []);
      porCor.get(b.cor).push(b);
    }
    for (const [cor, botoes] of porCor.entries()) {
      const doadora = FLORES_DOADORAS.find(f => f.cor === cor);
      est = { ...est, posicao: { ...est.posicao, x: doadora.x, y: 6, z: doadora.z, modo: 'chao' } };
      est = atualizarFase3(est, {}, 0.1).estado;
      for (const b of botoes.filter(x => !x.espinhos)) {
        est = { ...est, posicao: { ...est.posicao, x: b.x, y: 6, z: b.z, modo: 'chao' } };
        est = atualizarFase3(est, {}, 0.1).estado;
      }
      if (botoes.some(x => x.espinhos)) {
        est = { ...est, posicao: { ...est.posicao, x: LUGARES_JARDIM.posto.x, y: 8, z: LUGARES_JARDIM.posto.z, modo: 'voo' } };
        const raj = usarRajadaEmDupla(est);
        expect(raj.abriu.length).toBeGreaterThanOrEqual(1);
        est = raj.estado;
      }
      est = carregar(serializar(est)).estado;
    }
    if (nivel === 'desafio') {
      expect(est.alem.ilhas.jardim.etapa).toBe('polen'); // aguarda perguntas de fração
      est = tentarRespostaFracao(est, 'fracao-3', '1/4').estado;
      est = tentarRespostaFracao(est, 'fracao-6', '1/2').estado;
    }
    expect(est.alem.ilhas.jardim.etapa).toBe('noite');
  });
});

import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  IDADE_MAX_COMPANHIA, MAX_FILA, PRIORIDADES,
  criarFila, fecharFalaAtual, limparCompanhia, passoDaFila, pedirFala, tempoDeLeitura,
} from '../Games/ilhas-dos-dragoes/falas-fila.js';
import {
  COMENTARIOS_COMPANHIA, INTERVALO_COMENTARIO,
  criarCompanhia, mandarCompanhiaParaCasa, passoDaCompanhia, verificarComentarioCompanhia,
} from '../Games/ilhas-dos-dragoes/companhia.js';
import { ILHAS, ILHAS_DO_CEU, alturaDoTerreno } from '../Games/ilhas-dos-dragoes/mundo.js';
import { amigoPertoParaFalar, companhiaPertoParaFalar, estaNoSantuario } from '../Games/ilhas-dos-dragoes/amigos.js';
import { criarEstado, executarAcaoE } from '../Games/ilhas-dos-dragoes/jogo.js';
import { FALAS_FESTIVAL, FALAS_MIRANTE } from '../Games/ilhas-dos-dragoes/falas.js';
import { carregar, serializar } from '../Games/ilhas-dos-dragoes/salvar.js';

describe('Etapa 1B — fila de falas (falas-fila.js)', () => {
  it('calcula tempoDeLeitura mínimo e nunca fecha antes dele mesmo com história na fila', () => {
    const fila = criarFila();
    const avisoCurto = 'Cuidado com a lava quente!';
    const minEsperado = tempoDeLeitura(avisoCurto);
    expect(minEsperado).toBeGreaterThanOrEqual(4.5);

    pedirFala(fila, { texto: avisoCurto, prioridade: 'aviso', duracao: 1, chave: 'lava' });
    pedirFala(fila, { texto: 'Uma fala urgente de história.', prioridade: 'historia', duracao: 9 });

    // Antes de cumprir tempoDeLeitura, a fala atual continua
    const antes = passoDaFila(fila, minEsperado - 0.2);
    expect(antes.atual?.texto).toBe(avisoCurto);
    expect(antes.saiu).toBeNull();

    // Logo ao cumprir tempoDeLeitura, a história entra mesmo que duracao seja maior
    const depois = passoDaFila(fila, 0.3);
    expect(depois.saiu?.texto).toBe(avisoCurto);
    expect(depois.entrou?.texto).toBe('Uma fala urgente de história.');
    expect(fila.atual?.texto).toBe('Uma fala urgente de história.');
  });

  it('respeita prioridade historia > aviso > companhia e descarta aviso com chave repetida', () => {
    const fila = criarFila();
    pedirFala(fila, { texto: 'Fala sendo lida agora.', prioridade: 'companhia', duracao: 8 });
    expect(pedirFala(fila, { texto: 'Comentário do amigo.', prioridade: 'companhia' })).toBe(true);
    expect(pedirFala(fila, { texto: 'Primeiro aviso teto.', prioridade: 'aviso', chave: 'teto' })).toBe(true);
    expect(pedirFala(fila, { texto: 'Aviso duplicado teto.', prioridade: 'aviso', chave: 'teto' })).toBe(false);
    expect(pedirFala(fila, { texto: 'Fala de história importantíssima.', prioridade: 'historia' })).toBe(true);

    expect(fila.fila.map(f => f.prioridade)).toEqual([
      PRIORIDADES.historia,
      PRIORIDADES.aviso,
      PRIORIDADES.companhia,
    ]);
  });

  it('limita a fila a 4 falas e expulsa primeiro companhia, depois aviso mais velho', () => {
    const fila = criarFila();
    pedirFala(fila, { texto: 'Atual', prioridade: 'historia', duracao: 12 });
    pedirFala(fila, { texto: 'Aviso 1', prioridade: 'aviso', chave: 'a1' });
    pedirFala(fila, { texto: 'Amigo 1', prioridade: 'companhia' });
    pedirFala(fila, { texto: 'Aviso 2', prioridade: 'aviso', chave: 'a2' });
    pedirFala(fila, { texto: 'Aviso 3', prioridade: 'aviso', chave: 'a3' });
    expect(fila.fila).toHaveLength(MAX_FILA);

    // 5.ª fala chega: primeiro sai 'Amigo 1' (companhia)
    pedirFala(fila, { texto: 'Aviso 4', prioridade: 'aviso', chave: 'a4' });
    expect(fila.fila).toHaveLength(MAX_FILA);
    expect(fila.fila.some(f => f.texto === 'Amigo 1')).toBe(false);

    // Novo comentário do amigo não pode expulsar avisos
    expect(pedirFala(fila, { texto: 'Amigo tarde', prioridade: 'companhia' })).toBe(false);

    // Nova fala de história expulsa o aviso mais velho ('Aviso 1')
    expect(pedirFala(fila, { texto: 'História nova', prioridade: 'historia' })).toBe(true);
    expect(fila.fila.some(f => f.texto === 'Aviso 1')).toBe(false);
    expect(fila.fila.some(f => f.texto === 'História nova')).toBe(true);
  });

  it('remove comentário de companhia que esperou mais de 20 s', () => {
    const fila = criarFila();
    pedirFala(fila, { texto: 'História longa que segura a fila por muitos segundos.', prioridade: 'historia', duracao: 30 });
    pedirFala(fila, { texto: 'Comentário que vai envelhecer.', prioridade: 'companhia' });
    passoDaFila(fila, IDADE_MAX_COMPANHIA + 1);
    expect(fila.fila).toHaveLength(0);
  });

  it('mantém falas existentes (mirante e Festival) inteiras pelo tempo completo de leitura', () => {
    const fila = criarFila();
    pedirFala(fila, { texto: FALAS_FESTIVAL.cartaGarrafa, prioridade: 'historia', duracao: 10 });
    const min = tempoDeLeitura(FALAS_FESTIVAL.cartaGarrafa);
    expect(passoDaFila(fila, min - 0.5).atual?.texto).toBe(FALAS_FESTIVAL.cartaGarrafa);
    expect(passoDaFila(fila, 12).atual).toBeNull();

    pedirFala(fila, { texto: FALAS_MIRANTE.mapa, prioridade: 'historia', duracao: 8 });
    expect(fila.atual?.texto).toBe(FALAS_MIRANTE.mapa);
    expect(fecharFalaAtual(fila)).toBeNull();
  });

  it('limparCompanhia esvazia comentários em espera e mantém mínimo da fala atual', () => {
    const fila = criarFila();
    pedirFala(fila, { texto: 'Comentário no ar.', prioridade: 'companhia', duracao: 12 });
    pedirFala(fila, { texto: 'Outro comentário.', prioridade: 'companhia', duracao: 12 });
    pedirFala(fila, { texto: 'Aviso importante.', prioridade: 'aviso', chave: 'av', duracao: 5 });
    limparCompanhia(fila);
    expect(fila.fila.map(f => f.texto)).toEqual(['Aviso importante.']);
    expect(fila.atual?.duracao).toBe(fila.atual?.minimo);
  });
});

describe('Etapa 1B — voar junto (companhia.js)', () => {
  it('acompanha voo gravado sobre as 6 ilhas, subidas, mergulhos e Rajada dentro dos limites', () => {
    const etapasVoo = [
      ...ILHAS.map(il => ({ x: il.x, z: il.z, y: Math.max(25, alturaDoTerreno(il.x, il.z) + 18), vel: 24, modo: 'voo', dir: 45, dur: 4 })),
      { x: 0, z: 240, y: 120, vel: 48, modo: 'voo', dir: 135, dur: 6 }, // Rajada 48 m/s
      { x: 430, z: 220, y: 0, vel: 14, modo: 'nadando', dir: 90, dur: 4 },
      { x: 430, z: 220, y: -4, vel: 12, modo: 'mergulho', dir: 90, dur: 4 },
    ];

    for (const amigoId of ['brasa', 'agua']) {
      let dragao = { x: -18, y: 20, z: 250, direcao: 0, velocidade: 22, modo: 'voo' };
      let comp = criarCompanhia(amigoId, dragao);

      for (const seg of etapasVoo) {
        dragao = {
          ...dragao,
          x: seg.x,
          y: seg.y,
          z: seg.z,
          direcao: seg.dir,
          velocidade: seg.vel,
          modo: seg.modo,
        };
        const rad = (seg.dir * Math.PI) / 180;
        const dt = 0.05;
        const passos = Math.round(seg.dur / dt);
        let tempoDesdeSalto = 0;

        for (let i = 0; i < passos; i += 1) {
          dragao = {
            ...dragao,
            x: dragao.x + Math.sin(rad) * seg.vel * dt,
            z: dragao.z - Math.cos(rad) * seg.vel * dt,
          };
          const res = passoDaCompanhia(comp, dragao, dt);
          comp = res.companhia;
          tempoDesdeSalto += dt;

          const chao = Math.max(0, alturaDoTerreno(res.x, res.z));
          if (seg.modo === 'voo') {
            expect(res.y).toBeGreaterThanOrEqual(chao + 1.19);
            const dist = Math.hypot(dragao.x - res.x, dragao.y - res.y, dragao.z - res.z);
            if (tempoDesdeSalto >= 3) {
              expect(dist).toBeLessThanOrEqual(60);
            }
          } else if (seg.modo === 'mergulho') {
            if (amigoId === 'agua') {
              expect(res.y).toBeLessThan(1);
            } else {
              expect(res.y).toBeGreaterThanOrEqual(2);
            }
          }
        }
      }
    }
  });

  it('pousa quando a jogadora pousa e senta depois de 8 s parada', () => {
    const chao = alturaDoTerreno(-18, 250);
    const dragao = { x: -18, y: chao, z: 250, direcao: 0, velocidade: 0, modo: 'chao' };
    let comp = criarCompanhia('folha', dragao);

    for (let i = 0; i < 60; i += 1) {
      const r = passoDaCompanhia(comp, dragao, 0.1);
      comp = r.companhia;
    }
    expect(comp.pose).toBe('parado');

    for (let i = 0; i < 80; i += 1) {
      const r = passoDaCompanhia(comp, dragao, 0.1);
      comp = r.companhia;
    }
    expect(comp.pose).toBe('sentado');
  });

  it('reaparece 20 m atrás se ficar a mais de 150 m e volta ao poleiro ao mandar para casa', () => {
    const dragao = { x: 400, y: 30, z: -200, direcao: 0, velocidade: 20, modo: 'voo' };
    const comp = criarCompanhia('cristal', { x: 0, y: 20, z: 0, direcao: 0, modo: 'voo' });
    const res = passoDaCompanhia(comp, dragao, 0.05);
    expect(Math.hypot(res.x - 400, res.z - (-180))).toBeLessThan(1);

    let voltando = mandarCompanhiaParaCasa(res.companhia, { x: -18, y: 10, z: 262 });
    let passos = 0;
    let chegou = false;
    while (!chegou && passos < 500) {
      const pv = passoDaCompanhia(voltando, { ...dragao, x: -18, z: 262 }, 0.1);
      voltando = pv.companhia;
      chegou = pv.chegouEmCasa;
      passos += 1;
    }
    expect(chegou).toBe(true);
  });

  it('respeita 45 s entre comentários, sem repetição e mudo durante cenas', () => {
    let comp = criarCompanhia('nuvem', { x: 0, y: 10, z: 250, direcao: 0, modo: 'chao' });
    const est = criarEstado({ etapa: 'jogando', x: ILHAS_DO_CEU[0].x, y: ILHAS_DO_CEU[0].y + 4, z: ILHAS_DO_CEU[0].z, modo: 'voo' });

    const r1 = verificarComentarioCompanhia(comp, est, 4);
    expect(r1.fala).toBe(COMENTARIOS_COMPANHIA.nuvem.decolar);

    // Durante cena ou antes dos 45 s não fala
    const rCena = verificarComentarioCompanhia(r1.companhia, est, 60, { emCena: true });
    expect(rCena.fala).toBeNull();

    const rCedo = verificarComentarioCompanhia(r1.companhia, est, 20);
    expect(rCedo.fala).toBeNull();

    const rDepois = verificarComentarioCompanhia(rCedo.companhia, est, INTERVALO_COMENTARIO);
    expect(rDepois.fala).toBe(COMENTARIOS_COMPANHIA.nuvem.casa);
    expect(rDepois.fala).not.toBe(r1.fala);
  });
});

describe('Etapa 1B — Santuário, balão, teclado e jogo salvo', () => {
  it('esvazia poleiro enquanto voa junto e aciona diálogo em executarAcaoE', () => {
    const base = criarEstado({ etapa: 'jogando', idade: 'jovem', x: -18, z: 250, modo: 'chao' });
    const est = {
      ...base,
      amigos: { brasa: { etapa: 'amigo' }, folha: { etapa: 'amigo' } },
      companhia: 'brasa',
    };

    expect(estaNoSantuario(est, 'brasa', 'D')).toBe(false);
    expect(estaNoSantuario(est, 'folha', 'D')).toBe(true);

    const acao = companhiaPertoParaFalar(est, { posCompanhia: { x: -15, y: base.posicao.y, z: 250 } });
    expect(acao?.tipo).toBe('santuario');
    expect(acao?.naCompanhia).toBe(true);
    // O amigo de poleiro (folha) não é atropelado pela companhia
    expect(amigoPertoParaFalar(est, { posCompanhia: { x: -15, y: base.posicao.y, z: 250 } })?.naCompanhia).toBeFalsy();

    const r = executarAcaoE(est, { posCompanhia: { x: -15, y: base.posicao.y, z: 250 }, abrirBalaoSantuario: true });
    expect(r.acao?.tipo).toBe('santuario');
    expect(r.eventos).toHaveLength(0);
  });

  it('salva e carrega companhia, limpando amigo não conquistado', () => {
    const est = {
      ...criarEstado({ etapa: 'jogando' }),
      amigos: { brasa: { etapa: 'amigo' } },
      companhia: 'brasa',
    };
    const json = serializar(est);
    const loaded = carregar(json);
    expect(loaded.ok).toBe(true);
    expect(loaded.estado.companhia).toBe('brasa');

    const invalido = JSON.parse(json);
    invalido.companhia = 'gelo';
    const loadedInv = carregar(JSON.stringify(invalido));
    expect(loadedInv.ok).toBe(true);
    expect(loadedInv.estado.companhia).toBeNull();
  });

  it('liga teclas ← → Enter E Esc no balão sem bloquear 1..7 dos poderes', () => {
    const tela = fs.readFileSync('Games/ilhas-dos-dragoes/tela.js', 'utf8');
    const html = fs.readFileSync('Games/ilhas-dos-dragoes/index.html', 'utf8');
    expect(html).toContain('id="tela-amigo"');
    expect(html).toContain('id="pausa-linha-companhia"');
    expect(tela).toContain("e.code === 'ArrowLeft' || e.code === 'ArrowRight'");
    expect(tela).toContain("e.code === 'Enter' || e.code === 'KeyE'");
    expect(tela).toContain('/^Digit[1-7]$/.test(e.code) && !janelaAberta');
  });
});

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  avancarPasseio, criarEstadoInicial, criarPasseio, rotaAteAlvo, saidasDisponiveis,
} from '../rael/passeio-na-cidade/jogo.js';
import { BICO_ANTES_DO_PACIENTE, CASAS_DO_SOCORRO, MAPA } from '../rael/passeio-na-cidade/mapa.js';
import { frenteDoVeiculo } from '../rael/passeio-na-cidade/veiculos.js';
import { falaDaMissao } from '../rael/passeio-na-cidade/missoes.js';
import { CANDIDATOS, geradorComSemente, sortearLugar } from '../rael/passeio-na-cidade/sorteio.js';

describe('Passeio na Cidade — P19 Etapa A3: chamado e maca (seções 1.2, 1.4, 1.5 e Apêndice A.2)', () => {
  it('missoes/socorro.js é puro (sem three, sem DOM, sem localStorage)', () => {
    const bruto = readFileSync('rael/passeio-na-cidade/missoes/socorro.js', 'utf8');
    const semComentarios = bruto.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    expect(semComentarios).not.toMatch(/\bthree\b|localStorage|document\.|window\./);
  });

  it('CANDIDATOS.socorro devolve exatamente as 7 casas de lugares.js, nenhuma loja nem o hospital (seção 1.2)', () => {
    const candidatas = CANDIDATOS.socorro(MAPA);
    expect(candidatas.map(c => c.id)).toEqual(CASAS_DO_SOCORRO.map(c => c.id));
    expect(candidatas).toHaveLength(7);

    const obstaculos = [...MAPA.arvores, ...MAPA.postes];
    for (const casa of candidatas) {
      expect(casa.tipo).toBe('casaDoSocorro');
      for (const loja of MAPA.lojas) {
        expect(Math.hypot(casa.x - loja.x, casa.z - loja.z)).toBeGreaterThan(1);
      }
      expect(Math.hypot(casa.x - MAPA.hospital.x, casa.z - MAPA.hospital.z)).toBeGreaterThan(1);
      for (const noId of casa.aresta) {
        const no = MAPA.nos[noId];
        expect(Math.hypot(casa.parada.x - no.x, casa.parada.z - no.z)).toBeGreaterThanOrEqual(4.6 - 1e-6);
      }
      for (const obs of obstaculos) {
        expect(Math.hypot(casa.paciente.x - obs.x, casa.paciente.z - obs.z)).toBeGreaterThanOrEqual(2.2 - 1e-6);
      }
    }
  });

  it('200 sementes nunca devolvem null e nunca repetem a casa nem o bicho do chamado anterior (seção 1.2 / 1.3)', () => {
    let historico = {};
    for (let s = 1; s <= 200; s += 1) {
      const sortear = geradorComSemente(s * 977 + 13);
      const estado = criarPasseio({
        nivel: 'curto',
        veiculo: 'ambulancia',
        missoes: [{ tipo: 'socorro' }, { tipo: 'garagem' }],
        sortear,
        historico,
        mapa: MAPA,
      });
      const m1 = estado.missoes[0];
      expect(m1.preparada).toBe(true);
      expect(m1.lugar).toBeTruthy();
      expect(m1.bicho).toBeTruthy();
      if (historico.socorro?.length) {
        expect(m1.lugar.id).not.toBe(historico.socorro.at(-1));
      }
      if (historico.socorroBicho?.length) {
        expect(m1.bicho).not.toBe(historico.socorroBicho.at(-1));
      }
      historico = estado.historico;
    }

    // Mudando a posição do carro (nós variados), sortearLugar nunca devolve null.
    const nos = Object.keys(MAPA.nos).slice(0, 12);
    for (let s = 1; s <= 200; s += 1) {
      const origem = nos[s % nos.length];
      const lugar = sortearLugar('socorro', {
        mapa: MAPA,
        sortear: geradorComSemente(s),
        origem,
        historico: { socorro: [CASAS_DO_SOCORRO[s % CASAS_DO_SOCORRO.length].id] },
      });
      expect(lugar).not.toBeNull();
    }
  });

  it('para com o bico 1 m antes do paciente, sem passar do anel, nos dois sentidos (correção da parada)', () => {
    const casos = [
      { id: 'casa-x-9z-17.9', no: 'x-22z-22', direcao: 'leste', sinal: 1 },
      { id: 'casa-x-9z-17.9', no: 'x0z-22', direcao: 'oeste', sinal: -1 },
      { id: 'casa-x6.1z4.1', no: 'x0z0', direcao: 'leste', sinal: 1 },
      { id: 'casa-x10.8z4.1', no: 'x22z0', direcao: 'oeste', sinal: -1 },
    ];

    for (const caso of casos) {
      const lugar = CANDIDATOS.socorro(MAPA).find(c => c.id === caso.id);
      let estado = criarEstadoInicial({
        nivel: 'curto',
        veiculo: 'ambulancia',
        noInicial: caso.no,
        missoes: [{ tipo: 'socorro', lugar, bicho: 'coelho', aBordo: false, preparada: true }],
      });
      let parou = false;
      for (let i = 0; i < 1200; i += 1) {
        const rota = rotaAteAlvo(estado, MAPA);
        const res = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
        estado = res.estado;
        if (estado.socorro?.fase === 'maca') {
          parou = true;
          break;
        }
      }
      expect(parou).toBe(true);
      expect(estado.carro.direcao).toBe(caso.direcao);
      const a = MAPA.nos[estado.carro.trecho.de];
      const b = MAPA.nos[estado.carro.trecho.para];
      const f = estado.carro.trecho.distancia / estado.carro.trecho.comprimento;
      const centroX = a.x + (b.x - a.x) * f;
      // O bico para 1 m antes do paciente: ele fica à vista, na frente da ambulância.
      const bicoX = centroX + caso.sinal * frenteDoVeiculo('ambulancia');
      expect(Math.abs(lugar.paciente.x - (bicoX + caso.sinal * BICO_ANTES_DO_PACIENTE))).toBeLessThanOrEqual(0.05);
    }
  });

  it('trilha de ajuda termina onde a ambulância para, antes e depois de entrar na rua do paciente', () => {
    const casos = [
      { id: 'casa-x-9z-17.9', no: 'x-22z-22' },
      { id: 'casa-x-9z-17.9', no: 'x0z-22' },
      { id: 'casa-x6.1z4.1', no: 'x0z0' },
      { id: 'casa-x10.8z4.1', no: 'x22z0' },
    ];
    for (const caso of casos) {
      const lugar = CANDIDATOS.socorro(MAPA).find(c => c.id === caso.id);
      let estado = criarEstadoInicial({
        nivel: 'curto',
        veiculo: 'ambulancia',
        noInicial: caso.no,
        missoes: [{ tipo: 'socorro', lugar, bicho: 'coelho', aBordo: false, preparada: true }],
      });
      const fimNoNo = rotaAteAlvo(estado, MAPA).pontos.at(-1);
      let fimNaRua = null;
      for (let i = 0; i < 1200 && estado.socorro?.fase !== 'maca'; i += 1) {
        const rota = rotaAteAlvo(estado, MAPA);
        if (estado.carro.trecho && !fimNaRua) fimNaRua = rota.pontos.at(-1);
        estado = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA).estado;
      }
      expect(estado.socorro?.fase, caso.id).toBe('maca');
      expect(fimNaRua, caso.id).not.toBeNull();
      expect(Math.hypot(fimNoNo.x - fimNaRua.x, fimNoNo.z - fimNaRua.z), caso.id).toBeLessThanOrEqual(0.05);
      const a = MAPA.nos[estado.carro.trecho.de];
      const b = MAPA.nos[estado.carro.trecho.para];
      const f = estado.carro.trecho.distancia / estado.carro.trecho.comprimento;
      const parada = { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f };
      expect(Math.hypot(fimNoNo.x - parada.x, fimNoNo.z - parada.z), caso.id).toBeLessThanOrEqual(0.1);
    }
  });

  it('ação da maca: 3 toques levam a fase a-caminho e aBordo: true, setas desligadas e lembrete aos 8 s (seção 1.5)', () => {
    const lugar = CANDIDATOS.socorro(MAPA).find(c => c.id === 'casa-x6.1z4.1');
    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'ambulancia',
      noInicial: 'x0z0',
      missoes: [{ tipo: 'socorro', lugar, bicho: 'coelho', aBordo: false, preparada: true }],
    });
    for (let i = 0; i < 600 && estado.socorro?.fase !== 'maca'; i += 1) {
      const rota = rotaAteAlvo(estado, MAPA);
      estado = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA).estado;
    }
    expect(estado.socorro?.fase).toBe('maca');
    expect(saidasDisponiveis(estado, MAPA)).toEqual({ cima: false, baixo: false, esquerda: false, direita: false });

    // Lembrete aos 8 s uma vez só.
    let lembretes = 0;
    for (let i = 0; i < 300; i += 1) {
      const res = avancarPasseio(estado, 1 / 30, {}, MAPA);
      estado = res.estado;
      lembretes += res.eventos.filter(e => e.tipo === 'acaoLembrete' && e.acao === 'maca').length;
    }
    expect(lembretes).toBe(1);

    // 3 toques com animação.
    let naMaca = 0;
    let naAmb = 0;
    for (let passo = 0; passo < 3; passo += 1) {
      const rToque = avancarPasseio(estado, 1 / 30, { acaoToque: true }, MAPA);
      estado = rToque.estado;
      naMaca += rToque.eventos.filter(e => e.tipo === 'pacienteNaMaca').length;
      for (let q = 0; q < 26; q += 1) {
        const rAnim = avancarPasseio(estado, 1 / 30, {}, MAPA);
        estado = rAnim.estado;
        naAmb += rAnim.eventos.filter(e => e.tipo === 'pacienteNaAmbulancia').length;
      }
    }
    expect(naMaca).toBe(1);
    expect(naAmb).toBe(1);
    expect(estado.socorro?.fase).toBe('a-caminho');
    expect(estado.missoes[0].aBordo).toBe(true);
    expect(estado.acao).toBeNull();
  });

  it('falas exatas do chamado com e sem número (Apêndice A.2)', () => {
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'coelho', lugar: { numero: 3 }, aBordo: false }))
      .toBe('Alô, ambulância! O coelhinho precisa de ajuda na casa número três. Siga a cruz vermelha!');
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'pato', lugar: { numero: null }, aBordo: false }))
      .toBe('Alô, ambulância! O patinho precisa de ajuda. Siga a cruz vermelha!');
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'gato', lugar: { numero: 2 }, aBordo: true }))
      .toBe('Leve o gatinho para o hospital. Siga a cruz vermelha!');
  });
});

describe('Passeio na Cidade — P19 Etapa A4: entrega no hospital e paciente curado (seções 1.6 e 2.2)', () => {
  it('alvoDoHospital aponta para (14,6; −17,9) com parada na aresta x22z-22 ↔ x0z-22', async () => {
    const { alvoDoHospital } = await import('../rael/passeio-na-cidade/missoes/socorro.js');
    const alvo = alvoDoHospital(MAPA);
    expect(alvo.id).toBe('hospital');
    expect(alvo.tipo).toBe('hospital');
    expect(alvo.x).toBe(14.6);
    expect(alvo.z).toBe(-17.9);
    expect(alvo.parada).toEqual({ x: 14.6, z: -22 });
    expect(alvo.aresta).toEqual(['x22z-22', 'x0z-22']);
  });

  it('robô faz o chamado inteiro nos dois sentidos de chegada ao hospital, respeitando a parada antes da porta, trava de 5,5 s, trilha e eventos', () => {

    for (const caso of [
      // Chegada ao hospital pelo oeste (indo para o leste, sinal +1).
      { id: 'casa-x-9z-17.9', no: 'x-22z-22', dirHosp: 'leste', sinalHosp: 1 },
      // Chegada ao hospital pelo leste (indo para o oeste, sinal −1).
      { id: 'casa-x28.1z-17.9', no: 'x38z-22', dirHosp: 'oeste', sinalHosp: -1 },
    ]) {
      const lugar = CANDIDATOS.socorro(MAPA).find(c => c.id === caso.id);
      let estado = criarEstadoInicial({
        nivel: 'curto',
        veiculo: 'ambulancia',
        noInicial: caso.no,
        missoes: [
          { tipo: 'socorro', lugar, bicho: 'coelho', dodoi: null, aBordo: false, preparada: true },
          { tipo: 'garagem' },
        ],
      });

      const eventosTodos = [];
      let parouEmHospitalNaIda = false;
      let parouEmCasaNaVolta = false;
      let trilhaHospitalOk = false;
      let duracaoTravaHospital = 0;

      // 1) Vai até a casa sem parar no hospital.
      for (let i = 0; i < 1500 && estado.socorro?.fase !== 'maca'; i += 1) {
        if (estado.carro.paradoNoAlvo === 'hospital') parouEmHospitalNaIda = true;
        const rota = rotaAteAlvo(estado, MAPA);
        const res = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
        estado = res.estado;
        eventosTodos.push(...res.eventos);
      }
      expect(parouEmHospitalNaIda).toBe(false);
      expect(estado.socorro?.fase).toBe('maca');

      // 2) Faz os 3 toques da maca.
      for (let passo = 0; passo < 3; passo += 1) {
        const r1 = avancarPasseio(estado, 1 / 30, { acaoToque: true }, MAPA);
        estado = r1.estado;
        eventosTodos.push(...r1.eventos);
        for (let q = 0; q < 26 && estado.socorro?.fase === 'maca'; q += 1) {
          const r2 = avancarPasseio(estado, 1 / 30, {}, MAPA);
          estado = r2.estado;
          eventosTodos.push(...r2.eventos);
        }
      }
      expect(estado.socorro?.fase).toBe('a-caminho');
      expect(estado.missoes[0].aBordo).toBe(true);

      // Com ajuda/rota ligada em a-caminho, a trilha verde leva ao hospital.
      const rotaHospital = rotaAteAlvo(estado, MAPA);
      expect(rotaHospital?.alvo?.tipo).toBe('hospital');
      // …e termina onde a ambulância vai parar (bico 1 m antes de x = 14,6).
      const recuoDoBico = frenteDoVeiculo('ambulancia') + BICO_ANTES_DO_PACIENTE;
      const fimTrilha = rotaHospital?.pontos?.at(-1);
      expect(fimTrilha?.z).toBe(-22);
      expect(Math.abs(fimTrilha.x - (14.6 - caso.sinalHosp * recuoDoBico))).toBeLessThanOrEqual(0.05);
      trilhaHospitalOk = true;
      expect(trilhaHospitalOk).toBe(true);

      // 3) Dirige até o hospital passando pelas ruas sem parar em nenhuma casa.
      let saiuDaCasa = false;
      for (let i = 0; i < 2000 && estado.socorro?.fase !== 'entregando'; i += 1) {
        if (!estado.carro.paradoNoAlvo) saiuDaCasa = true;
        if (saiuDaCasa && estado.carro.paradoNoAlvo && estado.carro.paradoNoAlvo !== 'hospital') {
          parouEmCasaNaVolta = true;
        }
        const rota = rotaAteAlvo(estado, MAPA);
        const res = avancarPasseio(estado, 1 / 30, { seta: rota?.proximaSeta || null }, MAPA);
        estado = res.estado;
        if (res.eventos.some(e => e.tipo === 'alvoErrado')) parouEmCasaNaVolta = true;
        eventosTodos.push(...res.eventos);
      }
      expect(saiuDaCasa).toBe(true);
      expect(parouEmCasaNaVolta).toBe(false);
      expect(estado.socorro?.fase).toBe('entregando');
      expect(estado.carro.direcao).toBe(caso.dirHosp);

      // Confere o bico parado 1 m antes de x = 14,6 (porta do pronto-socorro) nos dois sentidos.
      const a = MAPA.nos[estado.carro.trecho.de];
      const b = MAPA.nos[estado.carro.trecho.para];
      const f = estado.carro.trecho.distancia / estado.carro.trecho.comprimento;
      const centroX = a.x + (b.x - a.x) * f;
      expect(Math.abs(centroX - (14.6 - caso.sinalHosp * recuoDoBico))).toBeLessThanOrEqual(0.05);

      // 4) Avança entrega (5,5 s) conferindo setas travadas e liberação no fim.
      for (let q = 0; q < 200 && estado.indiceMissao === 0; q += 1) {
        expect(saidasDisponiveis(estado, MAPA)).toEqual({
          cima: false, baixo: false, esquerda: false, direita: false,
        });
        const res = avancarPasseio(estado, 1 / 30, { seta: 'direita' }, MAPA);
        estado = res.estado;
        eventosTodos.push(...res.eventos);
        duracaoTravaHospital += 1 / 30;
      }

      expect(Math.abs(duracaoTravaHospital - 5.5)).toBeLessThanOrEqual(1 / 30 + 1e-6);
      expect(estado.socorro).toBeNull();
      expect(estado.indiceMissao).toBe(1);
      expect(estado.feitos.pacientes).toBe(1);

      const saidasDepois = saidasDisponiveis(estado, MAPA);
      expect(Object.values(saidasDepois).some(Boolean)).toBe(true);

      const curados = eventosTodos.filter(e => e.tipo === 'pacienteCurado');
      const acertos = eventosTodos.filter(e => e.tipo === 'alvoCerto');
      const acertosCasa = acertos.filter(e => e.alvo?.tipo === 'casa');
      expect(curados).toHaveLength(1);
      expect(acertos).toHaveLength(1);
      expect(acertos[0].alvo?.tipo).toBe('hospital');
      expect(acertosCasa).toHaveLength(0);
      expect(eventosTodos.filter(e => e.tipo === 'chegouNoHospital')).toHaveLength(1);
      expect(eventosTodos.filter(e => e.tipo === 'pacienteEntrou')).toHaveLength(1);
    }
  });
});

describe('Passeio na Cidade — P19 Etapa A5: luzes de emergência no plantão', () => {
  it('luzesDeEmergencia fica ligada do primeiro chamado até o fim do último socorro e apaga na garagem e no fim', async () => {
    const { luzesDeEmergencia } = await import('../rael/passeio-na-cidade/missoes/socorro.js');
    expect(luzesDeEmergencia({
      veiculo: 'ambulancia', indiceMissao: 0, concluido: false, missoes: [{ tipo: 'socorro' }, { tipo: 'garagem' }],
    })).toBe(true);
    expect(luzesDeEmergencia({
      veiculo: 'ambulancia', indiceMissao: 1, concluido: false, missoes: [{ tipo: 'socorro' }, { tipo: 'garagem' }],
    })).toBe(false);
    expect(luzesDeEmergencia({
      veiculo: 'ambulancia', indiceMissao: 0, concluido: true, missoes: [{ tipo: 'socorro' }],
    })).toBe(false);
    expect(luzesDeEmergencia({
      veiculo: 'carro', indiceMissao: 0, concluido: false, missoes: [{ tipo: 'socorro' }],
    })).toBe(false);
  });
});

describe('Passeio na Cidade — P19 Etapa B1: dodóis no paciente (seção 1.8 e Apêndice A.3)', () => {
  it('dodói sorteado nunca repete o anterior (200 sementes)', () => {
    let historico = {};
    const vistos = new Set();
    for (let s = 1; s <= 200; s += 1) {
      const estado = criarPasseio({
        nivel: 'curto',
        veiculo: 'ambulancia',
        missoes: [{ tipo: 'socorro' }, { tipo: 'garagem' }],
        sortear: geradorComSemente(s * 541 + 7),
        historico,
        mapa: MAPA,
      });
      const m1 = estado.missoes[0];
      expect(['galo', 'arranhao', 'febre']).toContain(m1.dodoi);
      vistos.add(m1.dodoi);
      if (historico.socorroDodoi?.length) {
        expect(m1.dodoi).not.toBe(historico.socorroDodoi.at(-1));
      }
      historico = estado.historico;
    }
    expect(vistos.size).toBe(3);
  });

  it('falas exatas dos 3 dodóis com e sem número (Apêndice A.3)', () => {
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'coelho', dodoi: 'galo', lugar: { numero: 4 }, aBordo: false }))
      .toBe('Alô, ambulância! O coelhinho bateu a cabeça na casa número quatro. Siga a cruz vermelha!');
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'coelho', dodoi: 'galo', lugar: { numero: null }, aBordo: false }))
      .toBe('Alô, ambulância! O coelhinho bateu a cabeça. Siga a cruz vermelha!');

    expect(falaDaMissao({ tipo: 'socorro', bicho: 'gato', dodoi: 'arranhao', lugar: { numero: 2 }, aBordo: false }))
      .toBe('Alô, ambulância! O gatinho ralou a testa na casa número dois. Siga a cruz vermelha!');
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'gato', dodoi: 'arranhao', lugar: { numero: null }, aBordo: false }))
      .toBe('Alô, ambulância! O gatinho ralou a testa. Siga a cruz vermelha!');

    expect(falaDaMissao({ tipo: 'socorro', bicho: 'pato', dodoi: 'febre', lugar: { numero: 1 }, aBordo: false }))
      .toBe('Alô, ambulância! O patinho está com febre na casa número um. Siga a cruz vermelha!');
    expect(falaDaMissao({ tipo: 'socorro', bicho: 'pato', dodoi: 'febre', lugar: { numero: null }, aBordo: false }))
      .toBe('Alô, ambulância! O patinho está com febre. Siga a cruz vermelha!');
  });

  it('pacienteCurado traz o cuidado de DODOIS[dodoi] durante a B1 (sem consultório)', async () => {
    const { DODOIS, LINHA_DO_TEMPO_DA_ENTREGA, missaoSocorro } = await import('../rael/passeio-na-cidade/missoes/socorro.js');
    const tTotal = Object.values(LINHA_DO_TEMPO_DA_ENTREGA).reduce((a, b) => a + b, 0);
    for (const dodoi of ['galo', 'arranhao', 'febre']) {
      const m = { tipo: 'socorro', bicho: 'coelho', dodoi, aBordo: true };
      let estado = criarEstadoInicial({ nivel: 'curto', veiculo: 'ambulancia', missoes: [m, { tipo: 'garagem' }] });
      estado = { ...estado, socorro: { fase: 'entregando', t: tTotal - 0.1, cuidado: null, entrouEmitido: true } };
      const res = missaoSocorro.avancar(estado, m, 0.2, {}, MAPA);
      const curado = res.eventos.find(e => e.tipo === 'pacienteCurado');
      expect(curado?.cuidado).toBe(DODOIS[dodoi].cuidado);
    }
  });
});

describe('Passeio na Cidade — P19 Etapa B2: consultório do hospital (seção 1.8 e Apêndice A.3)', () => {
  it('certo de primeira fecha o consultório, sobe feitos.consultas e termina com cuidado certo', async () => {
    const {
      DODOIS, LINHA_DO_TEMPO_DA_ENTREGA, falaAcertoConsultorio, falaPerguntaConsultorio,
    } = await import('../rael/passeio-na-cidade/missoes/socorro.js');
    const { portas, ateAPorta, entra } = LINHA_DO_TEMPO_DA_ENTREGA;
    const tEntra = portas + ateAPorta + entra;
    const lugar = CANDIDATOS.socorro(MAPA)[0];
    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'ambulancia',
      noInicial: 'x0z-22',
      missoes: [
        { tipo: 'socorro', lugar, bicho: 'cachorro', dodoi: 'galo', aBordo: true, preparada: true },
        { tipo: 'garagem' },
      ],
    });
    estado = {
      ...estado,
      carro: {
        ...estado.carro,
        no: null,
        direcao: 'leste',
        paradoNoAlvo: 'hospital',
        trecho: { de: 'x0z-22', para: 'x22z-22', comprimento: 22, distancia: 11.07, direcaoAnterior: 'leste' },
      },
      socorro: { fase: 'entregando', t: tEntra - 0.05, cuidado: null, entrouEmitido: false },
    };

    // Quando a maca entra no hospital, abre o consultório e trava as setas.
    const rAbre = avancarPasseio(estado, 0.1, {}, MAPA);
    estado = rAbre.estado;
    expect(estado.socorro?.fase).toBe('consulta');
    expect(saidasDisponiveis(estado, MAPA)).toEqual({ cima: false, baixo: false, esquerda: false, direita: false });
    expect(rAbre.eventos.some(e => e.tipo === 'consultaPedida' && !e.repetida)).toBe(true);
    expect(falaPerguntaConsultorio('cachorro', 'galo')).toBe('O cachorrinho bateu a cabeça e ficou com um galo. O que ajuda?');

    // Resposta certa: volta a entregando em t = 2,2 e sobe consultas.
    const rCerto = avancarPasseio(estado, 1 / 30, { cuidado: DODOIS.galo.cuidado }, MAPA);
    estado = rCerto.estado;
    expect(rCerto.eventos.some(e => e.tipo === 'consultaCerta' && e.cuidado === 'gelo')).toBe(true);
    expect(falaAcertoConsultorio('galo')).toBe('Isso! O gelo ajuda o galo a passar.');
    expect(estado.socorro?.fase).toBe('entregando');
    expect(estado.feitos.consultas).toBe(1);

    // Conclui os últimos 2,3 s da entrega.
    let curado = null;
    for (let i = 0; i < 100 && estado.indiceMissao === 0; i += 1) {
      const r = avancarPasseio(estado, 1 / 30, {}, MAPA);
      estado = r.estado;
      curado = curado || r.eventos.find(e => e.tipo === 'pacienteCurado');
    }
    expect(curado?.cuidado).toBe('gelo');
    expect(estado.feitos.pacientes).toBe(1);
    expect(estado.feitos.consultas).toBe(1);
  });

  it('erro fala o item tocado, não sobe consultas, e 2º erro solta consultaDica', async () => {
    const {
      falaDicaConsultorio, falaErroConsultorio,
    } = await import('../rael/passeio-na-cidade/missoes/socorro.js');
    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'ambulancia',
      missoes: [
        { tipo: 'socorro', bicho: 'gato', dodoi: 'febre', aBordo: true, preparada: true },
        { tipo: 'garagem' },
      ],
    });
    estado = {
      ...estado,
      socorro: { fase: 'consulta', t: 2.2, cuidado: null, erros: 0, parado: 0, entrouEmitido: true, dicaEmitida: false },
    };

    const r1 = avancarPasseio(estado, 1 / 30, { cuidado: 'curativo' }, MAPA);
    estado = r1.estado;
    expect(estado.socorro?.fase).toBe('consulta');
    expect(estado.feitos.consultas).toBe(0);
    expect(r1.eventos).toEqual([{ tipo: 'consultaErrada', bicho: 'gato', dodoi: 'febre', tocado: 'curativo' }]);
    expect(falaErroConsultorio('curativo')).toBe('O curativo é para quando rala. Tenta de novo!');

    const r2 = avancarPasseio(estado, 1 / 30, { cuidado: 'gelo' }, MAPA);
    estado = r2.estado;
    expect(estado.socorro?.fase).toBe('consulta');
    expect(r2.eventos.map(e => e.tipo)).toEqual(['consultaErrada', 'consultaDica']);
    expect(falaErroConsultorio('gelo')).toBe('O gelo é para o galo. Tenta de novo!');
    expect(falaDicaConsultorio('febre')).toBe('É o termômetro! Toque no termômetro.');
    expect(falaErroConsultorio('termometro')).toBe('O termômetro é para a febre. Tenta de novo!');
  });

  it('parado 10 s repete a pergunta e aos 20 s solta consultaDica uma vez só', () => {
    let estado = criarEstadoInicial({
      nivel: 'curto',
      veiculo: 'ambulancia',
      missoes: [
        { tipo: 'socorro', bicho: 'pato', dodoi: 'arranhao', aBordo: true, preparada: true },
        { tipo: 'garagem' },
      ],
    });
    estado = {
      ...estado,
      socorro: { fase: 'consulta', t: 2.2, cuidado: null, erros: 0, parado: 0, entrouEmitido: true, perguntaRepetida: false, dicaEmitida: false },
    };

    let repeticoes = 0;
    let dicas = 0;
    for (let i = 0; i < 750; i += 1) {
      const r = avancarPasseio(estado, 1 / 30, {}, MAPA);
      estado = r.estado;
      repeticoes += r.eventos.filter(e => e.tipo === 'consultaPedida' && e.repetida).length;
      dicas += r.eventos.filter(e => e.tipo === 'consultaDica').length;
    }
    expect(repeticoes).toBe(1);
    expect(dicas).toBe(1);
    expect(estado.socorro?.fase).toBe('consulta');
  });
});

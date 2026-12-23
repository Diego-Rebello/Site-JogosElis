import { textoDaPista } from './pistas.js';
import { alem } from './alem-ponte.js';
import { casas } from './casas-ponte.js';
import { contagens, distanciaAteIlhasDoCeu } from './caderno.js';
import { expansao } from './expansao-ponte.js';
import { folhaDe } from './folhas.js';
import { ilhaMaisProxima, quadradoDe, rumoDe } from './mundo.js';
import { PODERES_INFO, poderDeSoproAtual } from './poderes.js';

const NOMES_IDADE = {
  filhote: 'Filhote',
  jovem: 'Dragão jovem',
  adulto: 'Dragão adulto',
};

const SLOTS_PODERES = PODERES_INFO;

const RUMOS_EXTENSO = {
  N: 'norte',
  NE: 'nordeste',
  L: 'leste',
  SE: 'sudeste',
  S: 'sul',
  SO: 'sudoeste',
  O: 'oeste',
  NO: 'noroeste',
};

function corCssHex(num) {
  return `#${Number(num).toString(16).padStart(6, '0')}`;
}

export function criarHud({
  aoAbrirMapa,
  aoAbrirCaderno,
  aoAbrirPausa,
  aoFecharCoruja,
  aoEscolherPoder,
} = {}) {
  const raiz = document.getElementById('hud');
  const elRetrato = document.getElementById('hud-retrato');
  const elNome = document.getElementById('hud-nome');
  const elFase = document.getElementById('hud-fase');
  const elPoderes = document.getElementById('hud-poderes');
  const elEstrelas = document.getElementById('hud-estrelas');
  const elDescobertas = document.getElementById('hud-descobertas');
  const elDescobertasWrap = document.getElementById('hud-descobertas-wrap');
  const elIlhaWrap = document.getElementById('hud-ilha-wrap');
  const elIlha = document.getElementById('hud-ilha');
  const elAlemWrap = document.getElementById('hud-alem-wrap');
  const elAlem = document.getElementById('hud-alem');
  const elCasasWrap = document.getElementById('hud-casas-wrap');
  const elCasas = document.getElementById('hud-casas');
  const elBussola = document.getElementById('hud-bussola');
  const elOnde = document.getElementById('hud-onde');
  const elAcaoE = document.getElementById('hud-acao-e');
  const elCadeado = document.getElementById('hud-cadeado');
  const elPistaTexto = document.getElementById('hud-pista-texto');
  const elPista = document.getElementById('hud-pista');
  const elPistaOnde = document.getElementById('hud-pista-onde');
  const elPistaOndeTexto = document.getElementById('hud-pista-onde-texto');
  const elPistaSeta = document.getElementById('hud-pista-seta');
  const elDescoberta = document.getElementById('hud-descoberta');
  const elDescobertaImg = document.getElementById('hud-descoberta-img');
  const elDescobertaTitulo = document.getElementById('hud-descoberta-titulo');
  const elDescobertaNome = document.getElementById('hud-descoberta-nome');
  const elDescobertaConta = document.getElementById('hud-descoberta-conta');
  const elTeclas = document.getElementById('hud-teclas');
  const elCrescimento = document.getElementById('hud-crescimento');
  const elCorujaConversa = document.getElementById('hud-coruja-conversa');
  const elCorujaTexto = document.getElementById('hud-coruja-texto');
  const elCorujaFigura = document.getElementById('hud-coruja-figura');
  const elTermometro = document.getElementById('hud-termometro');
  const elTermTrilho = document.getElementById('termometro-trilho');
  const elTermFaixa = document.getElementById('termometro-faixa');
  const elTermLiquido = document.getElementById('termometro-liquido');
  const elTermBulbo = document.getElementById('termometro-bulbo');
  const elTermLeitura = document.getElementById('termometro-leitura');
  const elTermOnde = document.getElementById('termometro-onde');
  const elTermAlvo = document.getElementById('termometro-alvo');

  let tempExibida = null;
  const pctTerm = t => Math.max(0, Math.min(100, (t / 70) * 100));
  const corTerm = (t, [min, max]) => (t < min ? '#4a90d9' : (t > max ? (t > max + 15 ? '#e8504a' : '#f08a24') : '#3fae5a'));

  function atualizarTermometro(estado, dt = 0, { forcar = false, temperaturaForcada = null, noAr = false } = {}) {
    if (!elTermometro) return;
    const exp = expansao();
    if (!exp?.ILHA_MISTERIOSA || !exp?.FAIXA_DOS_OVOS || !exp?.temperaturaDaAreia) {
      elTermometro.hidden = true;
      tempExibida = null;
      return;
    }
    const { ILHA_MISTERIOSA, FAIXA_DOS_OVOS, temperaturaDaAreia } = exp;
    const il = estado?.ilhaNova;
    const p = estado?.posicao;
    const naIlha = p ? Math.hypot(p.x - ILHA_MISTERIOSA.x, p.z - ILHA_MISTERIOSA.z) <= ILHA_MISTERIOSA.raio * 1.15 : false;
    const ativo = forcar || (
      Boolean(il?.aberta)
      && il.capitulo === 1
      && il.etapa === 'medir'
      && estado?.companhia === 'brasa'
      && naIlha
    );
    elTermometro.hidden = !ativo;
    if (!ativo) {
      tempExibida = null;
      return;
    }

    const nivel = estado?.nivel ?? 'aventura';
    const faixa = FAIXA_DOS_OVOS[nivel] ?? FAIXA_DOS_OVOS.aventura;
    const noChao = !noAr && (forcar || p?.modo === 'chao');
    const alvoTemp = temperaturaForcada !== null
      ? temperaturaForcada
      : (p ? temperaturaDaAreia(p.x, p.z, estado?.relogio?.hora ?? 12) : 22);

    if (!noChao) {
      tempExibida = null;
    } else if (tempExibida === null || dt <= 0 || forcar) {
      tempExibida = alvoTemp;
    } else {
      const k = 1 - Math.exp(-dt / 0.16);
      tempExibida += (alvoTemp - tempExibida) * k;
      if (Math.abs(alvoTemp - tempExibida) < 0.05) tempExibida = alvoTemp;
    }

    const tempMostrar = noChao ? Math.round(tempExibida) : 0;
    const comCor = nivel === 'passeio';
    const cor = comCor && noChao ? corTerm(tempMostrar, faixa) : '#e8504a';
    if (elTermTrilho && elTermFaixa) {
      elTermTrilho.hidden = !comCor;
      if (comCor) {
        const b = pctTerm(faixa[0]);
        elTermFaixa.style.bottom = `${b}%`;
        elTermFaixa.style.height = `${pctTerm(faixa[1]) - b}%`;
      }
    }
    if (elTermLiquido) {
      elTermLiquido.style.height = `${noChao ? pctTerm(tempMostrar) : 4}%`;
      elTermLiquido.style.background = cor;
    }
    if (elTermBulbo) elTermBulbo.style.background = cor;
    if (elTermLeitura) {
      elTermLeitura.textContent = noChao ? `${tempMostrar} °C` : '—';
      elTermLeitura.style.color = comCor && noChao ? cor : '';
    }
    if (elTermOnde) elTermOnde.textContent = noChao ? 'na areia aqui' : 'pouse para medir';
    if (elTermAlvo) elTermAlvo.textContent = `${faixa[0]} a ${faixa[1]} °C`;
    elTermometro.setAttribute('aria-label', `Termômetro: ${noChao ? `${tempMostrar} graus` : 'pouse para medir'}`);
  }

  document.getElementById('btn-mapa')?.addEventListener('click', () => aoAbrirMapa?.());
  document.getElementById('btn-caderno')?.addEventListener('click', () => aoAbrirCaderno?.());
  document.getElementById('btn-pausa')?.addEventListener('click', () => aoAbrirPausa?.());
  document.getElementById('btn-fechar-coruja')?.addEventListener('click', () => aoFecharCoruja?.());

  const filaAvisos = [];
  let avisoAtual = null;
  let tempoRestanteAviso = 0;
  let crescimentoTexto = '';
  let tempoRestanteCrescimento = 0;

  // Uma coisa por vez (1.1): o aviso de crescer entra na mesma fila dos avisos de descoberta.
  // Ele nasce junto da 8.ª descoberta; antes os dois apareciam um por cima do outro.
  let crescimentoPendente = '';

  function puxarProximo() {
    if (avisoAtual || crescimentoTexto) return;
    if (filaAvisos.length > 0) {
      avisoAtual = filaAvisos.shift();
      tempoRestanteAviso = 4;
    } else if (crescimentoPendente) {
      crescimentoTexto = crescimentoPendente;
      crescimentoPendente = '';
      tempoRestanteCrescimento = 6;
    }
  }

  function enfileirarDescoberta(aviso) {
    if (!aviso) return;
    filaAvisos.push(aviso);
    puxarProximo();
  }

  function anunciarCrescimento(texto) {
    crescimentoPendente = texto;
    puxarProximo();
  }

  function avancarAvisos(dt) {
    if (avisoAtual) {
      tempoRestanteAviso -= dt;
      if (tempoRestanteAviso <= 0) {
        avisoAtual = null;
        tempoRestanteAviso = 0;
      }
    }
    if (tempoRestanteCrescimento > 0) {
      tempoRestanteCrescimento -= dt;
      if (tempoRestanteCrescimento <= 0) {
        crescimentoTexto = '';
        tempoRestanteCrescimento = 0;
      }
    }
    puxarProximo();
  }

  // Bússola: cria os 24 marcadores uma única vez e só reposiciona quando mudar >= 0,5°
  const faixa = elBussola?.querySelector('.bussola__faixa');
  const marcadores = [];
  let elSolBussola = null;
  if (faixa) {
    faixa.replaceChildren();
    for (let g = 0; g < 360; g += 15) {
      const span = document.createElement('span');
      if (g % 45 === 0) {
        span.className = `bussola__rumo${g === 0 ? ' bussola__rumo--norte' : ''}${g % 90 ? ' bussola__rumo--meio' : ''}`;
        span.textContent = rumoDe(g);
      } else {
        span.className = 'bussola__tique';
      }
      faixa.append(span);
      marcadores.push({ grau: g, el: span });
    }
    elSolBussola = document.createElement('span');
    elSolBussola.className = 'bussola__sol';
    elSolBussola.hidden = true;
    const imgSol = document.createElement('img');
    imgSol.src = '/figuras/dragoes/sol.svg';
    imgSol.alt = '';
    elSolBussola.append(imgSol);
    faixa.append(elSolBussola);
  }

  let ultimaDirecao = null;
  let ultimoQuadrado = '';
  let ultimaIlha = '';
  let ultimoNome = '';
  let ultimaIdade = '';
  let ultimaCor = -1;
  let ultimosPoderes = '';
  let ultimoPoderEscolhido = '';
  let ultimasEstrelas = -1;
  let ultimasDescobertas = -1;
  let ultimasIlha = -1;
  let ultimoCadernoHud = null;
  let ultimasDescobertasHud = null;
  let cntHudCache = null;
  let ultimaIlhaAberta = null;
  let ultimaFolhaHud = null;
  let ultimoAlem = -1;
  let ultimasLuzes = null;
  let ultimaPista = '';
  let ultimaFala = '';

  /** `olhando`: quem manda é a câmera de uma cena ou de um brinquedo, e não o voo dela. */
  function atualizarBussola(direcao, forcar = false, olhando = false) {
    if (!elBussola) return;
    if (ultimaDirecao !== null && !forcar) {
      const dif = Math.abs((((direcao - ultimaDirecao) + 540) % 360) - 180);
      if (dif < 0.5) return;
    }
    ultimaDirecao = direcao;

    const largura = elBussola.clientWidth || 420;
    const pxPorGrau = largura / 140;
    for (const { grau, el } of marcadores) {
      const delta = ((grau - direcao + 540) % 360) - 180;
      if (Math.abs(delta) > 70) {
        el.hidden = true;
      } else {
        el.hidden = false;
        el.style.left = `${largura / 2 + delta * pxPorGrau}px`;
      }
    }
    const rExt = RUMOS_EXTENSO[rumoDe(direcao)] ?? 'norte';
    elBussola.setAttribute('aria-label', `Bússola: ${olhando ? 'olhando' : 'voando'} para o ${rExt}`);
  }

  function atualizar(estado, {
    visivel = true,
    mostrarTeclas = true,
    acaoE = '',
    cadeado = '',
    conversaCoruja = '',
    quemFala = null,
    amigoBalaoAberto = false,
    dt = 0,
    termometroForcado = false,
    temperaturaForcada = null,
    termometroNoAr = false,
    telaDev = '',
    valorDev = null,
    bandoDev = null,
    soFala = false,
    aoAcaoParte2 = null,
    ocultarBussola = false,
  } = {}) {
    if (!raiz) return;
    raiz.hidden = !visivel;
    // Na Festa dos Filhotes, só a caixa de fala aparece por cima da cena.
    raiz.classList.toggle('hud--so-fala', soFala);
    if (!visivel) return;
    atualizarTermometro(estado, dt, {
      forcar: termometroForcado,
      temperaturaForcada,
      noAr: termometroNoAr,
    });
    const exp = expansao();
    exp?.atualizarHudParte2?.(raiz, estado, {
      telaDev,
      valorDev,
      aoAcaoParte2,
    });
    exp?.atualizarHudParte3?.(raiz, estado, {
      telaDev,
      valorDev,
      bandoDev,
    });
    alem()?.atualizarHudAlem?.(raiz, estado);
    const perguntaAberta = Boolean(exp?.perguntaParte2Aberta?.());

    const { dragao, posicao, estrelas, poderes, avisoDescoberta } = estado;
    const infoPista = estado.pistaAtual === 'alem' ? textoDaPista('alem', estado, estado.nivel) : null;
    const pistaTexto = infoPista?.texto ?? estado.pistaTexto;

    if (dragao.nome !== ultimoNome) {
      ultimoNome = dragao.nome;
      elNome.textContent = dragao.nome;
    }
    if (dragao.idade !== ultimaIdade) {
      ultimaIdade = dragao.idade;
      elFase.textContent = NOMES_IDADE[dragao.idade] ?? 'Filhote';
    }
    if (dragao.cores.corpo !== ultimaCor && elRetrato) {
      ultimaCor = dragao.cores.corpo;
      elRetrato.style.background = corCssHex(dragao.cores.corpo);
    }

    const chavePoderes = poderes.join(',');
    const escolhido = poderDeSoproAtual(estado) ?? '';
    if ((chavePoderes !== ultimosPoderes || escolhido !== ultimoPoderEscolhido) && elPoderes) {
      ultimosPoderes = chavePoderes;
      ultimoPoderEscolhido = escolhido;
      const tem = new Set(poderes);
      elPoderes.setAttribute('aria-label', `Poderes: ${tem.size} de 7`);
      elPoderes.replaceChildren(
        ...SLOTS_PODERES.map((slot) => {
          if (tem.has(slot.id)) {
            const ativo = slot.escolhivel && escolhido === slot.id;
            const el = document.createElement(slot.escolhivel ? 'button' : 'span');
            if (slot.escolhivel) {
              el.type = 'button';
              el.setAttribute('aria-pressed', ativo ? 'true' : 'false');
              el.setAttribute('aria-label', slot.nome);
              el.addEventListener('click', () => aoEscolherPoder?.(slot.id));
            }
            el.className = `poder poder--tem${slot.escolhivel ? ' poder--escolhivel' : ''}${ativo ? ' poder--escolhido' : ''}`;
            el.title = slot.nome;
            const img = document.createElement('img');
            img.src = `/figuras/dragoes/${slot.figura}.svg`;
            img.alt = slot.escolhivel ? '' : slot.nome;
            el.append(img);
            return el;
          }
          const span = document.createElement('span');
          span.className = 'poder';
          span.textContent = '?';
          return span;
        }),
      );
    }

    // contagens() percorre as 109 entradas: só refaz quando o caderno muda (o HUD roda a cada quadro).
    if (estado.caderno !== ultimoCadernoHud || estado.descobertas !== ultimasDescobertasHud) {
      ultimoCadernoHud = estado.caderno;
      ultimasDescobertasHud = estado.descobertas;
      cntHudCache = contagens(estado);
    }
    const cntHud = cntHudCache;
    if (estrelas.length !== ultimasEstrelas) {
      ultimasEstrelas = estrelas.length;
      elEstrelas.textContent = `${ultimasEstrelas} de 100`;
    }
    if (cntHud.total !== ultimasDescobertas) {
      ultimasDescobertas = cntHud.total;
      elDescobertas.textContent = `${ultimasDescobertas} de 96`;
    }
    // X14: com a ilha aberta, o contador do caderno vira o da ilha (“N de 13”); o “de 96” sai.
    // V9: na folha 2, o contador vira o da aba “Além da Névoa” (“N de 3”).
    const ilhaAberta = Boolean(estado?.ilhaNova?.aberta);
    const temIlha = cntHud.porAba?.misteriosa?.tem ?? 0;
    const folhaHud = folhaDe(posicao.x);
    const naFolha2Hud = folhaHud === 2;
    const temAlem = cntHud.porAba?.alem?.tem ?? 0;
    if (ilhaAberta !== ultimaIlhaAberta || folhaHud !== ultimaFolhaHud) {
      ultimaIlhaAberta = ilhaAberta;
      ultimaFolhaHud = folhaHud;
      if (elAlemWrap) elAlemWrap.hidden = !naFolha2Hud;
      if (elIlhaWrap) elIlhaWrap.hidden = naFolha2Hud || !ilhaAberta;
      ultimasLuzes = undefined;
      if (elDescobertasWrap) {
        elDescobertasWrap.hidden = ilhaAberta;
        if (naFolha2Hud) elDescobertasWrap.hidden = true;
      }
    }
    // Com as 7 casas no mundo, o contador da folha 1 é o das luzes (“1 de 7”).
    const luzes = !naFolha2Hud && casas()?.casasNoMundo?.(estado) ? estado.casas.luzes.length : null;
    if (luzes !== ultimasLuzes) {
      ultimasLuzes = luzes;
      if (elCasasWrap) elCasasWrap.hidden = luzes === null;
      if (elCasas && luzes !== null) elCasas.textContent = `${luzes} de 7`;
      if (elIlhaWrap) elIlhaWrap.hidden = luzes !== null || naFolha2Hud || !ilhaAberta;
    }
    if (naFolha2Hud && elAlem && temAlem !== ultimoAlem) {
      ultimoAlem = temAlem;
      elAlem.textContent = `${ultimoAlem} de ${cntHud.porAba?.alem?.total ?? 3}`;
    }
    if (!naFolha2Hud && ilhaAberta && elIlha && temIlha !== ultimasIlha) {
      ultimasIlha = temIlha;
      elIlha.textContent = `${ultimasIlha} de ${cntHud.porAba?.misteriosa?.total ?? 29}`;
    }

    if (elBussola) elBussola.hidden = Boolean(ocultarBussola);
    atualizarBussola(posicao.direcao);
    if (elSolBussola && elBussola) {
      const hora = estado.relogio?.hora ?? 9;
      const mostrarSol = Boolean(alem()?.solNaBussola?.(estado)) && hora >= 6 && hora < 18;
      if (mostrarSol) {
        const grauSol = alem().rumoDoSol(hora);
        const largura = elBussola.clientWidth || 420;
        const delta = ((grauSol - posicao.direcao + 540) % 360) - 180;
        // Fora da faixa, ele espera na beirada do lado para onde ela tem de virar.
        const naFaixa = Math.max(-64, Math.min(64, delta));
        elSolBussola.hidden = false;
        elSolBussola.classList.toggle('bussola__sol--fora', naFaixa !== delta);
        elSolBussola.style.left = `${largura / 2 + naFaixa * (largura / 140)}px`;
      } else {
        elSolBussola.hidden = true;
      }
    }

    const quad = quadradoDe(posicao.x, posicao.z);
    const prox = ilhaMaisProxima(posicao.x, posicao.z);
    let localTexto = prox.d <= 1.15 ? prox.ilha.nome : (folhaDe(posicao.x) === 1 ? 'Mar aberto' : 'Além da névoa');
    if (distanciaAteIlhasDoCeu(posicao) <= 8) localTexto = 'Ilhas do Céu';
    if (quad !== ultimoQuadrado || localTexto !== ultimaIlha) {
      ultimoQuadrado = quad;
      ultimaIlha = localTexto;
      elOnde.replaceChildren(
        'Quadrado ',
        Object.assign(document.createElement('b'), { textContent: quad }),
        ` · ${localTexto}`,
      );
    }

    // No “Além da névoa” a pista tem título (a ilha e o passo) e uma linha com a seta e a distância.
    const tituloPista = infoPista?.titulo ?? 'Pista da Coruja';
    const chavePista = `${tituloPista}|${pistaTexto}`;
    if (chavePista !== ultimaPista && elPistaTexto) {
      ultimaPista = chavePista;
      const strong = document.createElement('strong');
      strong.textContent = infoPista?.titulo ? tituloPista : `${tituloPista}: `;
      elPista?.classList.toggle('hud-pista--passo', Boolean(infoPista?.titulo));
      elPistaTexto.replaceChildren(strong, document.createTextNode(pistaTexto || 'Explore as ilhas!'));
    }

    if (elPistaOnde) {
      const onde = infoPista?.onde ?? '';
      elPistaOnde.hidden = !onde;
      if (elPistaOndeTexto && elPistaOndeTexto.textContent !== onde) elPistaOndeTexto.textContent = onde;
      const marco = onde ? infoPista?.marco : null;
      if (elPistaSeta && marco) {
        // A seta gira com ela: para cima é em frente.
        const graus = (Math.atan2(marco.x - posicao.x, -(marco.z - posicao.z)) * 180) / Math.PI;
        elPistaSeta.style.transform = `rotate(${Math.round(graus - posicao.direcao)}deg)`;
      }
    }

    const avisoVisivel = avisoAtual ?? avisoDescoberta;
    if (elDescoberta) {
      if (avisoVisivel) {
        elDescoberta.hidden = false;
        elDescobertaImg.src = `/figuras/dragoes/${avisoVisivel.figura || 'brilho'}.svg`;
        elDescobertaTitulo.textContent = avisoVisivel.titulo || 'Nova descoberta!';
        elDescobertaNome.textContent = avisoVisivel.nome || '';
        elDescobertaConta.textContent = avisoVisivel.conta || '';
      } else {
        elDescoberta.hidden = true;
      }
    }

    if (elCrescimento) {
      if (crescimentoTexto) {
        elCrescimento.hidden = false;
        elCrescimento.textContent = crescimentoTexto;
      } else {
        elCrescimento.hidden = true;
      }
    }

    if (elAcaoE) {
      if (acaoE) {
        elAcaoE.hidden = false;
        elAcaoE.textContent = acaoE;
      } else {
        elAcaoE.hidden = true;
      }
    }

    if (elCadeado) {
      elCadeado.hidden = !cadeado;
      // só mexe no texto quando muda: escrito a cada quadro, o leitor de tela não para de falar
      if (cadeado && elCadeado.textContent !== cadeado) elCadeado.textContent = cadeado;
    }

    if (elCorujaConversa && elCorujaTexto) {
      if (conversaCoruja && !amigoBalaoAberto && !perguntaAberta) {
        elCorujaConversa.hidden = false;
        // Os amigos dragões falam nesta mesma caixa, com a figura e o nome deles
        const chaveFala = `${quemFala?.nome ?? ''}|${conversaCoruja}`;
        if (chaveFala !== ultimaFala) {
          ultimaFala = chaveFala;
          if (elCorujaFigura) elCorujaFigura.src = `/figuras/dragoes/${quemFala?.figura ?? 'coruja'}.svg`;
          const partes = [document.createTextNode(conversaCoruja)];
          if (quemFala) {
            partes.unshift(Object.assign(document.createElement('strong'), { textContent: `${quemFala.nome}: ` }));
          }
          elCorujaTexto.replaceChildren(...partes);
        }
      } else {
        elCorujaConversa.hidden = true;
      }
      // A conversa e o balão do amigo ficam no lugar da pista: uma coisa por vez (1.1).
      if (elPista) elPista.hidden = Boolean(conversaCoruja) || Boolean(amigoBalaoAberto) || perguntaAberta;
    }

    // A dica do E e o aviso de cadeado ficam logo acima da caixa de baixo, sem se sobrepor.
    if ((elAcaoE && acaoE) || (elCadeado && cadeado)) {
      const caixa = (conversaCoruja && !amigoBalaoAberto) ? elCorujaConversa : elPista;
      const altura = caixa?.offsetHeight || 80;
      const baseBottom = 16 + altura + 10;
      if (elAcaoE && acaoE) {
        const bottomE = `${baseBottom}px`;
        if (elAcaoE.style.bottom !== bottomE) elAcaoE.style.bottom = bottomE;
      }
      if (elCadeado && cadeado) {
        const extraE = acaoE ? (elAcaoE?.offsetHeight || 42) + 8 : 0;
        const bottomCad = `${baseBottom + extraE}px`;
        if (elCadeado.style.bottom !== bottomCad) elCadeado.style.bottom = bottomCad;
      }
    }

    if (elTeclas) {
      elTeclas.hidden = !mostrarTeclas;
    }
  }

  return {
    atualizar,
    atualizarBussola,
    definirBussolaOculta(oculta) { if (elBussola) elBussola.hidden = Boolean(oculta); },
    enfileirarDescoberta,
    anunciarCrescimento,
    avancarAvisos,
  };
}

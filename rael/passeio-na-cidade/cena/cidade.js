/**
 * cidade.js — monta a cidade 3D exclusivamente a partir dos dados de mapa.js,
 * juntando a geometria parada por setor (quadras, faixas de rua, rio, ponte, parque)
 * para manter o orçamento por quadro abaixo de 150 chamadas mesmo em mapas grandes.
 */
import * as THREE from 'three';
import { MAPA, limitesDoMapa } from '../mapa.js';
import { COR, material } from './materiais.js';
import {
  acenderSemaforo,
  caixa,
  criarAlavanca,
  criarArvore,
  criarBalao,
  criarBlocoDePular,
  criarCasa,
  criarCerca,
  criarChave,
  criarGaragem,
  criarInterdicao,
  criarMarcador,
  criarPonte,
  criarPortao,
  criarPoste,
  criarPredio,
  criarSemaforo,
  juntarPorMaterial,
  malha,
} from './pecas.js';
import {
  COR_NOVA,
  criarHospital,
  criarLavaRapido,
  criarLoja,
  criarPocaDeLama,
  criarPontoDeOnibus,
} from './pecas-cidade.js';
import {
  criarArvoreDeFrutas,
  criarCesta,
  criarChaoDaEstacao,
  criarDinoNovo,
  criarEsconderijo,
  criarNinho,
} from './pecas-parque.js';
import { criarVeiculo, descartarObjeto3D } from './veiculos.js';

function juntarSetor(nome, grupoBruto) {
  const setor = juntarPorMaterial(grupoBruto, { ignorarDinamicos: true });
  setor.name = nome;
  return setor;
}

function adicionarCalcadaEQuintal(grupo, quadra) {
  const { calcada: c, lote: l } = quadra;
  const meio = caixa(c.x1 - c.x0, 0.16, c.z1 - c.z0, COR.meioFio);
  meio.position.set((c.x0 + c.x1) / 2, 0.08, (c.z0 + c.z1) / 2);
  meio.castShadow = false;

  const piso = caixa(c.x1 - c.x0 - 0.3, 0.02, c.z1 - c.z0 - 0.3, COR.calcada);
  piso.position.set((c.x0 + c.x1) / 2, 0.17, (c.z0 + c.z1) / 2);
  piso.castShadow = false;

  const quintal = caixa(l.x1 - l.x0, 0.04, l.z1 - l.z0, COR.quintal);
  quintal.position.set((l.x0 + l.x1) / 2, 0.19, (l.z0 + l.z1) / 2);
  quintal.castShadow = false;

  grupo.add(meio, piso, quintal);
}

function extrairDinamicosDaCasa(casaGrupo, raizDinamicos, casasMapa) {
  const { numero, placa, porta } = casaGrupo.userData;
  casaGrupo.updateMatrixWorld(true);

  if (placa) {
    const pos = new THREE.Vector3();
    placa.getWorldPosition(pos);
    casaGrupo.remove(placa);
    placa.position.copy(pos);
    raizDinamicos.add(placa);
  }

  if (porta) {
    const posPorta = new THREE.Vector3();
    const quatPorta = new THREE.Quaternion();
    porta.getWorldPosition(posPorta);
    porta.getWorldQuaternion(quatPorta);
    casaGrupo.remove(porta);
    porta.position.copy(posPorta);
    porta.quaternion.copy(quatPorta);
    porta.traverse(filho => {
      if (filho.isMesh) filho.userData.dinamico = false;
    });
    raizDinamicos.add(porta);
  }

  casasMapa.set(numero, {
    numero,
    placa,
    porta,
    posicao: casaGrupo.position.clone(),
  });
}

function extrairDinamicosDaLoja(lojaGrupo, item, raizDinamicos, lojasMapa) {
  const { placa } = lojaGrupo.userData;
  lojaGrupo.updateMatrixWorld(true);

  if (placa) {
    const pos = new THREE.Vector3();
    placa.getWorldPosition(pos);
    lojaGrupo.remove(placa);
    placa.position.copy(pos);
    raizDinamicos.add(placa);
  }

  lojasMapa.set(item.id, {
    id: item.id,
    loja: item.loja,
    placa,
    posicao: lojaGrupo.position.clone(),
    dados: item,
  });
}

function extrairDinamicosDoHospital(hospitalGrupo, item, raizDinamicos) {
  const { placa, portas, entrada } = hospitalGrupo.userData;
  hospitalGrupo.updateMatrixWorld(true);

  if (placa) {
    const pos = new THREE.Vector3();
    placa.getWorldPosition(pos);
    hospitalGrupo.remove(placa);
    placa.position.copy(pos);
    raizDinamicos.add(placa);
  }

  const portasGrupo = new THREE.Group();
  portasGrupo.position.copy(hospitalGrupo.position);
  portasGrupo.rotation.copy(hospitalGrupo.rotation);
  for (const folha of portas || []) {
    hospitalGrupo.remove(folha);
    portasGrupo.add(folha);
  }
  raizDinamicos.add(portasGrupo);

  const entradaMundo = entrada.clone().applyMatrix4(hospitalGrupo.matrixWorld);
  return {
    placa,
    portas,
    portasGrupo,
    entradaMundo,
    dados: item,
  };
}

function montarSetorQuadra(
  quadra,
  raizDinamicos,
  casasMapa,
  lotesObra,
  prediosObra,
  lojasDaCidade,
  lojasMapa,
  pontosDaCidade,
  pontosMapa,
  hospitalDaCidade,
  hospitalRef,
) {
  const bruto = new THREE.Group();
  adicionarCalcadaEQuintal(bruto, quadra);

  for (const item of quadra.construcoes) {
    const peca = item.tipo === 'predio' ? criarPredio(item) : criarCasa(item);
    peca.position.set(item.x, 0.2, item.z);
    peca.rotation.y = item.rotacaoY;
    const loteObra = item.tipo === 'predio'
      ? lotesObra.find(l => Math.hypot(l.x - item.x, l.z - item.z) < 0.35)
      : null;
    if (loteObra) {
      const predioSolto = juntarPorMaterial(peca);
      predioSolto.name = `predio-${loteObra.id}`;
      raizDinamicos.add(predioSolto);
      prediosObra.set(loteObra.id, predioSolto);
      continue;
    }
    bruto.add(peca);
    if (item.numero) {
      extrairDinamicosDaCasa(peca, raizDinamicos, casasMapa);
    }
  }

  for (const item of lojasDaCidade) {
    if (item.quadra !== quadra.chave) continue;
    const loja = criarLoja(item);
    loja.position.set(item.x, 0.18, item.z);
    loja.rotation.y = item.rotacaoY - Math.PI;
    extrairDinamicosDaLoja(loja, item, raizDinamicos, lojasMapa);
    bruto.add(loja);
  }

  if (hospitalDaCidade && hospitalDaCidade.quadra === quadra.chave) {
    const hospitalGrupo = criarHospital(hospitalDaCidade);
    hospitalGrupo.position.set(hospitalDaCidade.x, 0.2, hospitalDaCidade.z);
    hospitalGrupo.rotation.y = hospitalDaCidade.rotacaoY;
    hospitalRef.valor = extrairDinamicosDoHospital(hospitalGrupo, hospitalDaCidade, raizDinamicos);
    bruto.add(hospitalGrupo);
  }

  for (const item of pontosDaCidade) {
    const naQuadra = item.quadra
      ? item.quadra === quadra.chave
      : (item.x >= quadra.calcada.x0 - 0.5 && item.x <= quadra.calcada.x1 + 0.5
        && item.z >= quadra.calcada.z0 - 0.5 && item.z <= quadra.calcada.z1 + 0.5);
    if (!naQuadra) continue;
    const ponto = criarPontoDeOnibus();
    ponto.position.set(item.x, 0.18, item.z);
    ponto.rotation.y = item.rotacaoY - Math.PI;
    ponto.updateMatrixWorld(true);
    const assentoMundo = ponto.userData.assento.clone().applyMatrix4(ponto.matrixWorld);
    bruto.add(ponto);
    pontosMapa.set(item.id, {
      id: item.id,
      assentoMundo,
      dados: item,
    });
  }

  for (const item of quadra.arvores) {
    const a = criarArvore(item);
    a.position.set(item.x, item.y, item.z);
    bruto.add(a);
  }

  for (const item of quadra.postes) {
    const p = criarPoste();
    p.position.set(item.x, item.y, item.z);
    bruto.add(p);
  }

  return juntarSetor(quadra.id, bruto);
}

function adicionarFaixasTracejadas(grupo, { x = 0, z = 0, inicio, fim, ao, cruzamentos, meiaRua, mat }) {
  const passo = 2.4;
  for (let p = inicio + 1; p < fim - 1; p += passo) {
    const perto = cruzamentos.some(c => Math.abs(p - c) < meiaRua + 3.4);
    if (perto) continue;
    const traco = malha(
      new THREE.BoxGeometry(ao === 'z' ? 0.16 : 1.2, 0.02, ao === 'z' ? 1.2 : 0.16),
      mat,
      { sombra: false },
    );
    traco.position.set(ao === 'z' ? x : p, 0.07, ao === 'z' ? p : z);
    grupo.add(traco);
  }
}

function adicionarFaixaDePedestre(grupo, x, z, ao, mat) {
  for (let i = -3; i <= 3; i += 1) {
    const listra = malha(
      new THREE.BoxGeometry(ao === 'z' ? 0.32 : 1.3, 0.02, ao === 'z' ? 1.3 : 0.32),
      mat,
      { sombra: false },
    );
    listra.position.set(ao === 'z' ? x + i * 0.6 : x, 0.075, ao === 'z' ? z : z + i * 0.6);
    grupo.add(listra);
  }
}

function montarSetoresRuas(mapa, limites) {
  const asfalto = material(COR.asfalto, { roughness: 0.92 });
  const branco = material(COR.faixaBranca, { roughness: 0.6 });
  const amarelo = material(COR.faixaAmarela, { roughness: 0.6 });
  const meiaRua = mapa.meiaRua;
  const setores = [];

  // Um setor por faixa de latitude Z (trechos norte-sul daquela faixa + rua horizontal abaixo)
  // garante descarte por setor no eixo Z mantendo apenas 1 malha por faixa.
  const faixasZ = [limites.zMin, ...mapa.ruasZ, mapa.rio.norte];
  const zSemaforo = Math.max(...mapa.ruasZ);

  for (let j = 0; j < faixasZ.length - 1; j += 1) {
    const z0 = faixasZ[j];
    const z1 = faixasZ[j + 1];
    const bruto = new THREE.Group();

    for (const x of mapa.ruasX) {
      const rua = malha(new THREE.BoxGeometry(meiaRua * 2, 0.06, z1 - z0), asfalto, { sombra: false });
      rua.position.set(x, 0.03, (z0 + z1) / 2);
      bruto.add(rua);
      adicionarFaixasTracejadas(bruto, {
        x,
        inicio: z0,
        fim: z1,
        ao: 'z',
        cruzamentos: mapa.ruasZ,
        meiaRua,
        mat: amarelo,
      });
    }

    if (j < mapa.ruasZ.length) {
      const z = mapa.ruasZ[j];
      const ruaZ = malha(
        new THREE.BoxGeometry(limites.largura, 0.061, meiaRua * 2),
        asfalto,
        { sombra: false },
      );
      ruaZ.position.set(limites.centroX, 0.031, z);
      bruto.add(ruaZ);
      adicionarFaixasTracejadas(bruto, {
        z,
        inicio: limites.xMin,
        fim: limites.xMax,
        ao: 'x',
        cruzamentos: mapa.ruasX,
        meiaRua,
        mat: amarelo,
      });

      for (const x of mapa.ruasX) {
        const quadrado = malha(new THREE.BoxGeometry(meiaRua * 2, 0.064, meiaRua * 2), asfalto, { sombra: false });
        quadrado.position.set(x, 0.033, z);
        bruto.add(quadrado);
        adicionarFaixaDePedestre(bruto, x, z + meiaRua + 0.9, 'z', branco);
        adicionarFaixaDePedestre(bruto, x, z - meiaRua - 0.9, 'z', branco);
        adicionarFaixaDePedestre(bruto, x + meiaRua + 0.9, z, 'x', branco);
        adicionarFaixaDePedestre(bruto, x - meiaRua - 0.9, z, 'x', branco);

        if (x === mapa.ponte.x && z === zSemaforo) {
          const linhaDePare = malha(new THREE.BoxGeometry(meiaRua, 0.02, 0.3), branco, { sombra: false });
          linhaDePare.position.set(mapa.semaforo.linhaDePare.x, 0.08, mapa.semaforo.linhaDePare.z);
          bruto.add(linhaDePare);
        }
      }
    }

    setores.push(juntarSetor(`faixa-rua-${j}`, bruto));
  }

  const brutoParqueRua = new THREE.Group();
  const ruaParque = malha(
    new THREE.BoxGeometry(meiaRua * 2, 0.06, mapa.parque.ruaComprimento),
    asfalto,
    { sombra: false },
  );
  ruaParque.position.set(mapa.ponte.x, 0.03, mapa.rio.sul + mapa.parque.ruaComprimento / 2);
  brutoParqueRua.add(ruaParque);
  setores.push(juntarSetor('rua-parque', brutoParqueRua));

  return setores;
}

/** Cavalete, cones e placa em cada rua sem saída, todos num setor só (poucas chamadas). */
function montarSetorInterdicoes(mapa) {
  const bruto = new THREE.Group();
  for (const item of mapa.interdicoes) {
    const peca = criarInterdicao({ meiaRua: mapa.meiaRua, giroPlaca: Math.PI - item.giroY });
    peca.position.set(item.x, 0.06, item.z);
    peca.rotation.y = item.giroY;
    bruto.add(peca);
  }
  return juntarSetor('interdicoes', bruto);
}

function montarSetorRio(mapa, limites) {
  const bruto = new THREE.Group();
  const margem = limites.margemChao;
  const larguraTotal = limites.largura + margem * 2;
  const compNorte = mapa.rio.norte - limites.zMin + margem;
  const compSul = limites.zMax + margem - mapa.rio.sul;

  const chaoNorte = caixa(larguraTotal, 0.4, compNorte, COR.grama);
  chaoNorte.position.set(limites.centroX, -0.2, (mapa.rio.norte + limites.zMin - margem) / 2);
  chaoNorte.castShadow = false;

  const chaoSul = caixa(larguraTotal, 0.4, compSul, COR.gramaParque);
  chaoSul.position.set(limites.centroX, -0.2, (mapa.rio.sul + limites.zMax + margem) / 2);
  chaoSul.castShadow = false;

  const agua = malha(
    new THREE.BoxGeometry(larguraTotal, 0.2, mapa.rio.sul - mapa.rio.norte),
    material(COR.agua, { roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.92 }),
    { sombra: false },
  );
  agua.position.set(limites.centroX, -0.55, (mapa.rio.norte + mapa.rio.sul) / 2);

  bruto.add(chaoNorte, chaoSul, agua);

  for (const z of [mapa.rio.norte, mapa.rio.sul]) {
    const parede = caixa(larguraTotal, 0.7, 0.4, COR.pedra);
    parede.position.set(limites.centroX, -0.3, z + (z === mapa.rio.norte ? -0.2 : 0.2));
    bruto.add(parede);
  }

  return juntarSetor('rio', bruto);
}

function montarSetorParque(mapa, raizDinamicos) {
  const bruto = new THREE.Group();
  const p = mapa.parque;

  const quintalParque = caixa(p.x1 - p.x0, 0.04, p.z1 - p.z0, COR.gramaParque);
  quintalParque.position.set((p.x0 + p.x1) / 2, 0.19, (p.z0 + p.z1) / 2);
  quintalParque.castShadow = false;
  bruto.add(quintalParque);

  for (const c of mapa.cercas) {
    bruto.add(criarCerca(c.x0, c.x1, c.z));
  }

  for (const item of p.arvores) {
    const a = criarArvore(item);
    a.position.set(item.x, item.y, item.z);
    bruto.add(a);
  }

  for (const f of p.flores) {
    const flor = malha(new THREE.SphereGeometry(0.12, 8, 6), material(f.cor), { sombra: false });
    flor.position.set(f.x, 0.32, f.z);
    bruto.add(flor);
  }

  const estacoes = mapa.parqueDoDino?.estacoes;
  if (estacoes) {
    for (const nome of ['lanche', 'esconde', 'ninho']) {
      const c = estacoes[nome]?.chao;
      if (!c) continue;
      const chao = criarChaoDaEstacao(c);
      chao.position.set(c.x, 0.2, c.z);
      bruto.add(chao);
    }
    if (estacoes.lanche) {
      const arvore = criarArvoreDeFrutas();
      arvore.position.set(estacoes.lanche.arvore.x, 0.2, estacoes.lanche.arvore.z);
      const cesta = criarCesta();
      cesta.position.set(estacoes.lanche.cesta.x, 0.2, estacoes.lanche.cesta.z);
      bruto.add(arvore, cesta);
    }
    if (estacoes.esconde) {
      for (const esc of estacoes.esconde.esconderijos) {
        const peca = criarEsconderijo(esc.tipo);
        peca.position.set(esc.x, 0.2, esc.z);
        bruto.add(peca);
      }
    }
    if (estacoes.ninho) {
      for (const n of estacoes.ninho.ninhos) {
        const peca = criarNinho(COR_NOVA[n.cor] ?? COR_NOVA.azul);
        peca.position.set(n.x, 0.2, n.z);
        bruto.add(peca);
      }
    }
  }

  const garagem = criarGaragem(mapa.garagem);
  garagem.position.set(mapa.garagem.x, mapa.garagem.y, mapa.garagem.z);
  garagem.rotation.y = mapa.garagem.rotacaoY;
  bruto.add(garagem);

  const portaGaragem = garagem.userData.portaGaragem;
  portaGaragem.position.set(mapa.garagem.portaX, mapa.garagem.portaY, mapa.garagem.portaZ);
  portaGaragem.userData.dinamico = false;
  raizDinamicos.add(portaGaragem);

  return {
    setorParque: juntarSetor('parque', bruto),
    garagem: { portaGaragem },
  };
}

/** Monta toda a cidade 3D a partir do mapa e devolve `{ raiz, setores, dinamicos }`. */
export function montarCidade(mapa = MAPA, { veiculo = 'carro', economica = false } = {}) {
  const limites = limitesDoMapa(mapa);
  const raiz = new THREE.Group();
  raiz.name = `cidade-${mapa.nome}`;

  const grupoSetores = new THREE.Group();
  const grupoDinamicos = new THREE.Group();
  raiz.add(grupoSetores, grupoDinamicos);

  const casas = new Map();
  const lojas = new Map();
  const pontos = new Map();
  const lotesObra = mapa.lotesDeObra || [];
  const prediosObra = new Map();
  const hospitalRef = { valor: null };
  const setorQuadras = mapa.quadras.map(q => montarSetorQuadra(
    q,
    grupoDinamicos,
    casas,
    lotesObra,
    prediosObra,
    mapa.lojas || [],
    lojas,
    mapa.pontos || [],
    pontos,
    mapa.hospital || null,
    hospitalRef,
  ));
  const setorRuas = montarSetoresRuas(mapa, limites);
  const setorRio = montarSetorRio(mapa, limites);
  const setorInterdicoes = montarSetorInterdicoes(mapa);
  const { setorParque, garagem } = montarSetorParque(mapa, grupoDinamicos);

  let setorPocas = null;
  if (mapa.pocas?.length) {
    const brutoPocas = new THREE.Group();
    for (const poca of mapa.pocas) {
      const peca = criarPocaDeLama(poca.raio);
      peca.position.set(poca.x, 0.06, poca.z);
      brutoPocas.add(peca);
    }
    setorPocas = juntarSetor('pocas', brutoPocas);
  }

  let setorLavaRapido = null;
  let lavaRapido = null;
  if (mapa.lavaRapido) {
    const pecaLava = criarLavaRapido({ larguraRua: mapa.meiaRua * 2, economica });
    const posLava = { x: mapa.lavaRapido.x, y: 0.06, z: mapa.lavaRapido.z };
    const { estatico, escovas, bolhas, quantidadeBolhas } = pecaLava.userData;
    estatico.position.set(posLava.x, posLava.y, posLava.z);
    estatico.rotation.y = mapa.lavaRapido.rotacaoY || 0;
    setorLavaRapido = juntarSetor('lava-rapido', estatico);

    const dinamicoLava = new THREE.Group();
    dinamicoLava.position.set(posLava.x, posLava.y, posLava.z);
    dinamicoLava.rotation.y = mapa.lavaRapido.rotacaoY || 0;
    for (const escova of escovas) dinamicoLava.add(escova);
    dinamicoLava.add(bolhas);
    grupoDinamicos.add(dinamicoLava);
    lavaRapido = {
      grupo: dinamicoLava,
      escovas,
      bolhas,
      quantidadeBolhas,
    };
  }

  const ponte = criarPonte({ vao: mapa.ponte.vao, meiaRua: mapa.meiaRua });
  ponte.position.set(mapa.ponte.x, mapa.ponte.y, mapa.ponte.z);
  const setorPonte = new THREE.Group();
  setorPonte.name = 'ponte';
  const torresPonte = ponte.userData.torres;
  ponte.remove(torresPonte);
  torresPonte.position.copy(ponte.position);
  setorPonte.add(torresPonte);

  grupoSetores.add(
    ...setorQuadras,
    ...setorRuas,
    setorInterdicoes,
    setorRio,
    setorPonte,
    setorParque,
    ...(setorPocas ? [setorPocas] : []),
    ...(setorLavaRapido ? [setorLavaRapido] : []),
  );

  const carro = criarVeiculo(veiculo);
  carro.scale.setScalar(1.2);
  carro.position.set(mapa.carroInicial.x, mapa.carroInicial.y, mapa.carroInicial.z);
  carro.rotation.y = mapa.carroInicial.rotacaoY;
  grupoDinamicos.add(carro);

  const semaforo = criarSemaforo();
  semaforo.position.set(mapa.semaforo.x, mapa.semaforo.y, mapa.semaforo.z);
  semaforo.rotation.y = mapa.semaforo.rotacaoY;
  grupoDinamicos.add(semaforo);

  const alavanca = criarAlavanca();
  alavanca.position.set(mapa.alavanca.x, mapa.alavanca.y, mapa.alavanca.z);
  grupoDinamicos.add(alavanca, ponte);

  const portao = criarPortao({ meiaRua: mapa.meiaRua });
  portao.position.set(mapa.portao.x, mapa.portao.y, mapa.portao.z);
  grupoDinamicos.add(portao);

  const chave = criarChave();
  chave.position.set(mapa.chave.x, mapa.chave.y, mapa.chave.z);
  grupoDinamicos.add(chave);

  const baloes = new Map();
  for (const item of mapa.baloes) {
    const b = criarBalao(COR.baloes[item.cor]);
    b.position.set(item.x, item.y, item.z);
    b.userData = { ...b.userData, cor: item.cor, fase: item.fase };
    grupoDinamicos.add(b);
    baloes.set(item.cor, b);
  }

  const primeiroBalao = mapa.baloes[0];
  const marcador = criarMarcador();
  marcador.position.set(primeiroBalao.x, 0.2, primeiroBalao.z);
  marcador.userData.seta.position.y = 3.7;
  marcador.userData.anel.position.y = 0.02;
  grupoDinamicos.add(marcador);

  const blocos = mapa.blocos.map(item => {
    const b = criarBlocoDePular(item.numero, item.cor, item.altura);
    b.position.set(item.x, 0.2, item.z);
    grupoDinamicos.add(b);
    return b;
  });

  // Regra 1.5 (D1): Dino 2.0, parado 3/4 de frente para a câmera.
  const dino = criarDinoNovo();
  dino.position.set(mapa.dinoInicial.x, mapa.dinoInicial.y, mapa.dinoInicial.z);
  dino.rotation.y = 0.5;
  grupoDinamicos.add(dino);

  const ondaGeometria = new THREE.PlaneGeometry(1.8, 0.12);
  ondaGeometria.rotateX(-Math.PI / 2);
  const ondaMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 });
  const ondasMalha = new THREE.InstancedMesh(ondaGeometria, ondaMaterial, mapa.ondas.length);
  const matriz = new THREE.Matrix4();
  mapa.ondas.forEach((item, indice) => {
    matriz.makeTranslation(item.x, item.y, item.z);
    ondasMalha.setMatrixAt(indice, matriz);
  });
  ondasMalha.instanceMatrix.needsUpdate = true;
  grupoDinamicos.add(ondasMalha);
  const ondas = { malha: ondasMalha, posicoes: mapa.ondas };

  return {
    raiz,
    setores: {
      quadras: setorQuadras,
      ruas: setorRuas,
      rio: setorRio,
      interdicoes: setorInterdicoes,
      ponte: setorPonte,
      parque: setorParque,
      pocas: setorPocas,
      lavaRapido: setorLavaRapido,
    },
    dinamicos: {
      carro,
      grupoDinamicos,
      semaforo,
      ponte,
      alavanca,
      portao,
      chave,
      baloes,
      marcador,
      blocos,
      dino,
      ondas,
      casas,
      lojas,
      hospital: hospitalRef.valor,
      pontos,
      lavaRapido,
      prediosObra,
      garagem,
    },
  };
}

/** Esconde ou mostra o prédio original de um lote de obra (`obra-1`..`obra-4`). */
export function definirPredioDaObraVisivel(cidade, loteId, visivel) {
  const predio = cidade?.dinamicos?.prediosObra?.get(loteId);
  if (predio) predio.visible = Boolean(visivel);
}

/** Volta todos os prédios dos lotes de obra ao estado normal (visíveis). */
export function restaurarPrediosDaObra(cidade) {
  const mapa = cidade?.dinamicos?.prediosObra;
  if (!mapa) return;
  for (const predio of mapa.values()) predio.visible = true;
}

/** Troca o modelo 3D do veículo ativo na cidade descartando geometrias e materiais próprios do anterior. */
export function trocarVeiculo(cidade, tipo = 'carro') {
  const atual = cidade?.dinamicos?.carro;
  if (!atual) return null;
  if (atual.userData?.tipo === tipo) return atual;
  const novo = criarVeiculo(tipo);
  novo.scale.setScalar(1.2);
  novo.position.copy(atual.position);
  novo.rotation.copy(atual.rotation);
  const pai = atual.parent || cidade.dinamicos.grupoDinamicos;
  if (pai) {
    pai.remove(atual);
    pai.add(novo);
  }
  descartarObjeto3D(atual);
  cidade.dinamicos.carro = novo;
  return novo;
}

/**
 * Qualidade econômica: sem a luz pontual do semáforo (a mancha colorida no chão continua).
 * Ligar ou desligar a luz recompila os materiais uma vez; por isso a troca é só de ida.
 */
export function definirQualidadeDaCidade(cidade, qualidade) {
  cidade.dinamicos.semaforo.userData.pontual.visible = qualidade !== 'economica';
}

/** Aplica um estado estático de sinal, ponte, portão e qualidade nas peças da cidade. */
export function aplicarEstadoVisual(
  cidade,
  { sinal = 'vermelho', ponte = 1, portao = 0, qualidade = 'alta' } = {},
) {
  const { semaforo, ponte: aPonte, alavanca, portao: oPortao } = cidade.dinamicos;
  acenderSemaforo(semaforo, sinal);
  definirQualidadeDaCidade(cidade, qualidade);

  const tPonte = Math.min(1, Math.max(0, ponte));
  aPonte.userData.tabuleiro.rotation.x = -1.25 * (1 - tPonte);
  alavanca.userData.braco.rotation.z = 0.7 - 1.4 * tPonte;

  const tPortao = Math.min(1, Math.max(0, portao));
  for (const { dobradica, lado } of oPortao.userData.folhas) {
    dobradica.rotation.y = lado * 1.75 * tPortao;
  }
  oPortao.userData.cadeado.visible = tPortao < 0.05;
}

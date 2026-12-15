/**
 * cidade.js — monta a cidade 3D exclusivamente a partir dos dados de mapa.js,
 * juntando a geometria parada por setor (quadras, faixas de rua, rio, ponte, parque)
 * para manter o orçamento por quadro abaixo de 150 chamadas mesmo em mapas grandes.
 */
import * as THREE from 'three';
import { FOLGA_DAS_PONTES_FIXAS, MAPA, limitesDoMapa } from '../mapa.js';
import { COR, material } from './materiais.js';
import {
  acenderSemaforo,
  caixa,
  criarAlavanca,
  criarArvore,
  criarBalao,
  criarBlocoDePular,
  criarCerca,
  criarChave,
  criarGaragem,
  criarInterdicao,
  criarMarcador,
  criarPonte,
  criarPortao,
  criarPoste,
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
import { COR_BAIRRO, criarConstrucao, criarPiso, criarPonteFixa } from './pecas-bairros.js';
import {
  atualizarNiveisDeDetalhe,
  juntarVersoesSimplesNumLote,
  montarVersaoSimples,
  retanguloQueCobre,
} from './detalhe.js';
import { retanguloDaConstrucao } from '../mapa.js';

/** Cidade grande (P20): o mapa tem bairros. A cidade de hoje e o mapa 8 × 6 não têm. */
const ehCidadeGrande = mapa => Boolean(mapa.areas?.length);

const dentroDeAlgum = (x, z, regioes) => (regioes || []).some(
  r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1,
);

function juntarSetor(nome, grupoBruto) {
  const setor = juntarPorMaterial(grupoBruto, { ignorarDinamicos: true });
  setor.name = nome;
  return setor;
}

function adicionarCalcadaEQuintal(grupo, quadra) {
  const { calcada: c, lote: l } = quadra;
  if (quadra.semCalcada) {
    // Sítio do Vovô: sem meio-fio nem calçada, só grama até a estrada de terra.
    const gramado = caixa(c.x1 - c.x0, 0.04, c.z1 - c.z0, COR.quintal);
    gramado.position.set((c.x0 + c.x1) / 2, 0.19, (c.z0 + c.z1) / 2);
    gramado.castShadow = false;
    grupo.add(gramado);
    return;
  }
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
  for (const piso of quadra.pisos || []) bruto.add(criarPiso({ ...piso, y: piso.y ?? 0.21 }));

  for (const item of quadra.construcoes) {
    const peca = criarConstrucao(item);
    peca.position.set(item.x, item.y ?? 0.2, item.z);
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
  const asfaltoBase = material(COR.asfalto, { roughness: 0.92 });
  const terra = material(COR_BAIRRO.terra, { roughness: 0.95 });
  const regioesDeTerra = mapa.trechosDeTerra || [];
  const ehTerra = (x, z) => dentroDeAlgum(x, z, regioesDeTerra);
  const asfaltoEm = (x, z) => (ehTerra(x, z) ? terra : asfaltoBase);
  const asfalto = asfaltoBase;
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
      const rua = malha(new THREE.BoxGeometry(meiaRua * 2, 0.06, z1 - z0), asfaltoEm(x, (z0 + z1) / 2), { sombra: false });
      rua.position.set(x, 0.03, (z0 + z1) / 2);
      bruto.add(rua);
      if (ehTerra(x, (z0 + z1) / 2)) continue;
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
      // Com estradas de terra, a rua é cortada nos cruzamentos e cada pedaço tem o seu piso.
      const cortes = regioesDeTerra.length
        ? [limites.xMin, ...mapa.ruasX, limites.xMax]
        : [limites.xMin, limites.xMax];
      for (let k = 0; k < cortes.length - 1; k += 1) {
        const xa = cortes[k];
        const xb = cortes[k + 1];
        const meioX = (xa + xb) / 2;
        const ruaZ = malha(
          new THREE.BoxGeometry(xb - xa, 0.061, meiaRua * 2),
          asfaltoEm(meioX, z),
          { sombra: false },
        );
        ruaZ.position.set(meioX, 0.031, z);
        bruto.add(ruaZ);
        if (ehTerra(meioX, z)) continue;
        adicionarFaixasTracejadas(bruto, {
          z,
          inicio: xa,
          fim: xb,
          ao: 'x',
          cruzamentos: mapa.ruasX,
          meiaRua,
          mat: amarelo,
        });
      }

      for (const x of mapa.ruasX) {
        const quadrado = malha(new THREE.BoxGeometry(meiaRua * 2, 0.064, meiaRua * 2), asfaltoEm(x, z), { sombra: false });
        quadrado.position.set(x, 0.033, z);
        bruto.add(quadrado);
        if (ehTerra(x, z)) continue;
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

    setores.push(...juntarPorRegiao(mapa, `faixa-rua-${j}`, semSombraNaCidadeGrande(mapa, bruto)));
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

  const setorSul = montarSetorRuasSul(mapa, { asfalto, amarelo, branco });
  if (setorSul) setores.push(setorSul);

  return setores;
}

/**
 * Ruas ao sul do rio (cidade grande): cada segmento vai de ponta a ponta, mais 3,5 m depois de
 * uma ponta sem saída (onde fica o cavalete). A rua que sai de uma ponte fixa começa na margem.
 */
function montarSetorRuasSul(mapa, { asfalto, amarelo, branco }) {
  const ruas = mapa.ruasSul || [];
  if (!ruas.length) return null;
  const meiaRua = mapa.meiaRua;
  const bruto = new THREE.Group();
  const pontas = new Set((mapa.interdicoes || []).map(i => i.no));
  const extra = id => (pontas.has(id) ? 3.6 : meiaRua);

  for (const r of ruas) {
    if (r.x !== undefined) {
      const z0 = r.z0 - (r.z0 <= mapa.rio.sul + 1e-6 ? 0.4 : extra(`x${r.x}z${r.z0}`));
      const z1 = r.z1 + extra(`x${r.x}z${r.z1}`);
      const rua = malha(new THREE.BoxGeometry(meiaRua * 2, 0.06, z1 - z0), asfalto, { sombra: false });
      rua.position.set(r.x, 0.03, (z0 + z1) / 2);
      bruto.add(rua);
      adicionarFaixasTracejadas(bruto, {
        x: r.x, inicio: z0, fim: z1, ao: 'z', cruzamentos: ruas.filter(h => h.z !== undefined).map(h => h.z), meiaRua, mat: amarelo,
      });
    } else {
      const x0 = r.x0 - extra(`x${r.x0}z${r.z}`);
      const x1 = r.x1 + extra(`x${r.x1}z${r.z}`);
      const rua = malha(new THREE.BoxGeometry(x1 - x0, 0.061, meiaRua * 2), asfalto, { sombra: false });
      rua.position.set((x0 + x1) / 2, 0.031, r.z);
      bruto.add(rua);
      const cruzamentos = ruas.filter(v => v.x !== undefined && v.x > r.x0 && v.x < r.x1).map(v => v.x);
      adicionarFaixasTracejadas(bruto, {
        z: r.z, inicio: x0, fim: x1, ao: 'x', cruzamentos, meiaRua, mat: amarelo,
      });
      for (const x of cruzamentos) {
        adicionarFaixaDePedestre(bruto, x, r.z + meiaRua + 0.9, 'z', branco);
        adicionarFaixaDePedestre(bruto, x + meiaRua + 0.9, r.z, 'x', branco);
        adicionarFaixaDePedestre(bruto, x - meiaRua - 0.9, r.z, 'x', branco);
      }
    }
  }
  return juntarSetor('ruas-sul', semSombraNaCidadeGrande(mapa, bruto));
}

/** Pontes fixas da cidade grande (concreto, sem alavanca). */
function montarSetorPontesFixas(mapa) {
  if (!mapa.pontesFixas?.length) return null;
  const bruto = new THREE.Group();
  const vao = mapa.rio.sul - mapa.rio.norte;
  for (const p of mapa.pontesFixas) {
    const ponte = criarPonteFixa({ vao, meiaRua: mapa.meiaRua, folga: FOLGA_DAS_PONTES_FIXAS });
    ponte.position.set(p.x, 0.06, mapa.rio.norte);
    bruto.add(ponte);
  }
  return juntarSetor('pontes-fixas', bruto);
}

/** Lagos: água (como a do rio) e uma borda de areia de 2 m. */
function montarSetorLagos(mapa) {
  if (!mapa.lagos?.length) return null;
  const bruto = new THREE.Group();
  // Água por cima do chão (o lago não afunda o terreno), opaca para não brigar com a do rio.
  const aguaMat = material(COR.agua, { roughness: 0.12, metalness: 0.05 });
  for (const l of mapa.lagos) {
    const agua = malha(new THREE.BoxGeometry(l.x1 - l.x0, 0.08, l.z1 - l.z0), aguaMat, { sombra: false });
    agua.position.set((l.x0 + l.x1) / 2, 0.05, (l.z0 + l.z1) / 2);
    bruto.add(agua);
    if (l.areia !== false) {
      for (const [x0, x1, z0, z1] of [
        [l.x0 - 2, l.x1 + 2, l.z0 - 2, l.z0],
        [l.x0 - 2, l.x1 + 2, l.z1, l.z1 + 2],
        [l.x0 - 2, l.x0, l.z0, l.z1],
        [l.x1, l.x1 + 2, l.z0, l.z1],
      ]) {
        bruto.add(criarPiso({ x0, x1, z0, z1, cor: COR_BAIRRO.areia, y: 0.03 }));
      }
    }
  }
  return juntarSetor('lagos', bruto);
}

/** Uma área fora da grade (ao sul do rio): pisos, construções, árvores e postes num setor só. */
function montarSetorExtra(extra) {
  const bruto = new THREE.Group();
  for (const piso of extra.pisos || []) bruto.add(criarPiso(piso));
  for (const item of extra.construcoes || []) {
    const peca = criarConstrucao(item);
    peca.position.set(item.x, item.y ?? 0.2, item.z);
    peca.rotation.y = item.rotacaoY || 0;
    bruto.add(peca);
  }
  for (const item of extra.arvores || []) {
    const a = criarArvore(item);
    a.position.set(item.x, item.y, item.z);
    bruto.add(a);
  }
  for (const item of extra.postes || []) {
    const p = criarPoste();
    p.position.set(item.x, item.y, item.z);
    bruto.add(p);
  }
  return juntarSetor(`extra-${extra.id}`, bruto);
}

/** Cavalete, cones e placa em cada rua sem saída, todos num setor só (poucas chamadas). */
function montarSetorInterdicoes(mapa) {
  // Na cidade grande os cavaletes ficam espalhados pelo mapa todo: um setor por região de
  // 66 m, para o three descartar os que estão fora da tela (e fora da sombra).
  const regiao = item => (ehCidadeGrande(mapa) ? `${Math.floor((item.x + 200) / 66)}-${Math.floor((item.z + 200) / 66)}` : 'todas');
  const grupos = new Map();
  for (const item of mapa.interdicoes) {
    const chave = regiao(item);
    if (!grupos.has(chave)) grupos.set(chave, new THREE.Group());
    const peca = criarInterdicao({ meiaRua: mapa.meiaRua, giroPlaca: Math.PI - item.giroY });
    peca.position.set(item.x, 0.06, item.z);
    peca.rotation.y = item.giroY;
    grupos.get(chave).add(peca);
  }
  if (!ehCidadeGrande(mapa)) return juntarSetor('interdicoes', grupos.get('todas') || new THREE.Group());
  const setor = new THREE.Group();
  setor.name = 'interdicoes';
  for (const [chave, bruto] of grupos) setor.add(juntarSetor(`interdicoes-${chave}`, bruto));
  return setor;
}

/**
 * Cidade grande: em vez de um setor para a faixa toda (264 m de ponta a ponta), um por coluna
 * de bairros (oeste, meio, leste), para o three descartar o que fica fora da tela.
 */
function juntarPorRegiao(mapa, nome, bruto) {
  if (!ehCidadeGrande(mapa)) return [juntarSetor(nome, bruto)];
  const colunas = new Map();
  for (const filho of [...bruto.children]) {
    const coluna = filho.position.x < -48 ? 'oeste' : filho.position.x > 48 ? 'leste' : 'meio';
    if (!colunas.has(coluna)) colunas.set(coluna, new THREE.Group());
    colunas.get(coluna).add(filho);
  }
  return [...colunas].map(([coluna, grupo]) => juntarSetor(`${nome}-${coluna}`, grupo));
}

/** Cidade grande: o que é pintado no chão (faixas, tracejado) não faz sombra (nem entra no passe dela). */
function semSombraNaCidadeGrande(mapa, bruto) {
  if (ehCidadeGrande(mapa)) bruto.traverse(o => { o.castShadow = false; });
  return bruto;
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

  const chaoSul = caixa(larguraTotal, 0.4, compSul, mapa.corChaoSul ?? COR.gramaParque);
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
    if (c.x !== undefined) {
      // Cerca norte-sul: a mesma cerca, girada 90° (o x local vira o z do mundo).
      const cerca = criarCerca(c.z0, c.z1, 0);
      cerca.rotation.y = -Math.PI / 2;
      cerca.position.x = c.x;
      bruto.add(cerca);
    } else {
      bruto.add(criarCerca(c.x0, c.x1, c.z));
    }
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
export function montarCidade(mapa = MAPA, { veiculo = 'carro', corDaFamilia = null, economica = false } = {}) {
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
  const setorPontesFixas = montarSetorPontesFixas(mapa);
  const setorLagos = montarSetorLagos(mapa);
  const setoresExtras = (mapa.extras || []).map(montarSetorExtra);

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

  // Cidade grande (C5): versão simples das quadras e áreas longe da câmera.
  const niveisDeDetalhe = ehCidadeGrande(mapa) ? montarNiveisDeDetalhe(mapa, setorQuadras, setoresExtras, lotesObra) : [];
  const loteSimples = niveisDeDetalhe.length ? juntarVersoesSimplesNumLote(niveisDeDetalhe) : null;

  grupoSetores.add(
    ...setorQuadras,
    ...niveisDeDetalhe.map(n => n.simples),
    ...(loteSimples ? [loteSimples] : []),
    ...setorRuas,
    setorInterdicoes,
    setorRio,
    setorPonte,
    setorParque,
    ...(setorPocas ? [setorPocas] : []),
    ...(setorLavaRapido ? [setorLavaRapido] : []),
    ...(setorPontesFixas ? [setorPontesFixas] : []),
    ...(setorLagos ? [setorLagos] : []),
    ...setoresExtras,
  );

  const carro = criarVeiculo(veiculo, { corDaFamilia });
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
      pontesFixas: setorPontesFixas,
      lagos: setorLagos,
      extras: setoresExtras,
    },
    niveisDeDetalhe,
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

/** Uma versão simples por quadra e por área fora da grade, com o retângulo que ela ocupa. */
function montarNiveisDeDetalhe(mapa, setorQuadras, setoresExtras, lotesObra) {
  const deObra = c => c.tipo === 'predio' && lotesObra.some(l => Math.hypot(l.x - c.x, l.z - c.z) < 0.35);
  const niveis = mapa.quadras.map((q, i) => {
    const { calcada: c, lote: l } = q;
    const chao = q.semCalcada
      ? [{ ...c, y: 0.17, altura: 0.04, cor: COR.quintal }]
      : [{ ...c, y: 0, altura: 0.18, cor: COR.calcada }, { ...l, y: 0.18, altura: 0.03, cor: COR.quintal }];
    return {
      cheio: setorQuadras[i],
      simples: montarVersaoSimples(q.id, {
        chao,
        pisos: q.pisos || [],
        construcoes: q.construcoes.filter(x => !deObra(x)),
        lojas: (mapa.lojas || []).filter(x => x.quadra === q.chave),
        hospital: mapa.hospital?.quadra === q.chave ? mapa.hospital : null,
        arvores: q.arvores,
        criarCompleto: criarConstrucao,
      }),
      ret: c,
    };
  });
  (mapa.extras || []).forEach((e, i) => {
    const ret = retanguloQueCobre([
      ...e.construcoes.map(retanguloDaConstrucao),
      ...(e.pisos || []),
      ...e.arvores,
    ]);
    niveis.push({
      cheio: setoresExtras[i],
      simples: montarVersaoSimples(`extra-${e.id}`, {
        pisos: e.pisos || [], construcoes: e.construcoes, arvores: e.arvores, criarCompleto: criarConstrucao,
      }),
      ret,
    });
  });
  return niveis;
}

/**
 * Antes de cada quadro: quadras longe da câmera (no chão) mostram a versão simples. Sem efeito
 * na cidade de hoje (não tem níveis). Devolve quantas ficaram simples.
 */
export function atualizarDetalheDaCidade(cidade, camera) {
  if (!cidade?.niveisDeDetalhe?.length || !camera) return 0;
  return atualizarNiveisDeDetalhe(cidade.niveisDeDetalhe, camera.position);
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

/**
 * Troca o modelo 3D do veículo ativo na cidade descartando geometrias e materiais próprios do
 * anterior. No carro da família, trocar só a cor também troca o modelo.
 */
export function trocarVeiculo(cidade, tipo = 'carro', { corDaFamilia = null } = {}) {
  const atual = cidade?.dinamicos?.carro;
  if (!atual) return null;
  if (atual.userData?.tipo === tipo && (tipo !== 'familia' || atual.userData?.cor === (corDaFamilia || atual.userData?.cor))) {
    return atual;
  }
  const novo = criarVeiculo(tipo, { corDaFamilia });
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

import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { baseCssPrimeiro } from './scripts/base-css-primeiro.mjs';

/**
 * Projeto Vite único, com uma entrada por página (T23). Antes eram dois
 * projetos npm separados (um por jogo React) mais três jogos em HTML solto
 * que nem passavam pelo bundler.
 *
 * O que NÃO entra aqui e fica em public/, copiado sem alteração:
 * _headers, _redirects, manifest.webmanifest e os ícones. O manifest aponta
 * para os ícones por caminho fixo, então eles não podem ganhar hash.
 * shared/demo.html fica de fora do build de propósito: é página de teste,
 * aberta só no `npm run dev` (http://localhost:5173/shared/demo.html).
 * O sw.js é um modelo: quem gera o final é scripts/gerar-service-worker.mjs,
 * rodado logo depois do build (ver o script "build" do package.json).
 */
const paginas = {
  home: 'index.html',
  configuracoes: 'configuracoes.html',
  forca: 'Games/forca/index.html',
  matematica: 'Games/matematica/index.html',
  'm-ou-n': 'Games/m-ou-n/index.html',
  ortografia: 'Games/ortografia/index.html',
  tabuada: 'Games/tabuada/index.html',
  'caca-palavras': 'Games/caca-palavras/index.html',
  'forme-palavra': 'Games/forme-palavra/index.html',
  horas: 'Games/horas/index.html',
  genius: 'Games/genius/index.html',
  sudoku: 'Games/sudoku/index.html',
  dinheirinho: 'Games/dinheirinho/index.html',
  mercadinho: 'Games/mercadinho/index.html',
  quiz: 'Games/quiz/index.html',
  labirinto: 'Games/labirinto/index.html',
  memoria: 'Games/memoria/index.html',
  velha: 'Games/velha/index.html',
  'ilhas-dos-dragoes': 'Games/ilhas-dos-dragoes/index.html',
  // Jogos do Rael: o site irmão de pré-alfabetização (seção 6 do MELHORIAS).
  rael: 'rael/index.html',
  'rael-configuracoes': 'rael/configuracoes.html',
  'rael-toque-na-figura': 'rael/toque-na-figura/index.html',
  'rael-encaixe-as-figuras': 'rael/encaixe-as-figuras/index.html',
  'rael-palmas-nas-palavras': 'rael/palmas-nas-palavras/index.html',
  'rael-rimas-com-figuras': 'rael/rimas-com-figuras/index.html',
  'rael-comeca-com-o-mesmo-som': 'rael/comeca-com-o-mesmo-som/index.html',
  'rael-letras-para-explorar': 'rael/letras-para-explorar/index.html',
  'rael-meu-primeiro-labirinto': 'rael/meu-primeiro-labirinto/index.html',
  'rael-chute-a-gol': 'rael/chute-a-gol/index.html',
  'rael-corrida-do-rael': 'rael/corrida-do-rael/index.html',
  'rael-grande-premio': 'rael/grande-premio/index.html',
  'rael-corrida-3d': 'rael/corrida-3d/index.html',
  'rael-passeio-na-cidade': 'rael/passeio-na-cidade/index.html',
};

export default defineConfig({
  // Caminhos relativos: cada página referencia os assets subindo o quanto
  // for preciso, então o site funciona em qualquer subpasta.
  base: './',
  // baseCssPrimeiro: no build o base.css compartilhado vinha depois do CSS da
  // página e ganhava os empates de especificidade (ver o arquivo do plugin).
  plugins: [tailwindcss(), baseCssPrimeiro()],
  // O caminho local deste projeto contém dois-pontos ("Programas : Jogos").
  // O Vite 7 confunde esse caractere com um caminho externo ao aplicar a
  // allow list padrão. O servidor continua acessível só no host informado
  // pelo comando de desenvolvimento; esta opção não participa do build.
  server: {
    fs: { strict: false },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: Object.fromEntries(
        Object.entries(paginas).map(([nome, caminho]) => [nome, resolve(__dirname, caminho)]),
      ),
    },
  },
});

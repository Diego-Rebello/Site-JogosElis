# Validação de segurança, correções e melhorias — Jogos da Elis e do Rael

> Feito em 16 e 17/11/2026 sobre `main@5faca18`, que é a mesma versão que está no ar (o `sw.js`
> publicado traz `VERSAO = '5faca18…'`). Cada tarefa abaixo foi escrita para ser entregue a um
> modelo (Opus ou Sonnet) que a execute sozinho, no padrão do [MELHORIAS.md](../../MELHORIAS.md).
> As regras gerais da seção 2.2 do MELHORIAS.md continuam valendo para todas elas.
>
> IDs deste documento: **S** = segurança e privacidade · **C** = correção · **M** = melhoria ·
> **D** = decisão que só o Diego pode tomar.

---

## 1. Resumo

**Nenhuma falha explorável foi encontrada.** O site é estático: não tem servidor próprio,
banco de dados, cadastro, formulário que envie dados, cookie, anúncio, rastreador nem chave de
API, e nenhuma página busca nada fora do próprio site. Tudo o que é salvo fica no
`localStorage` do aparelho.

O que apareceu são pontos de **endurecimento** (o site não manda nenhum cabeçalho de
segurança), **privacidade** (o repositório no GitHub é público e tem nomes, idades e série das
crianças), **contas** (quem entrar no GitHub ou no Netlify do Diego publica o que quiser para as
crianças) e **higiene** (o projeto está dentro do iCloud, que já criou cópias " 2" até dentro
do `.git`).

| ID | O que é | Gravidade | Esforço | Quem faz |
|---|---|---|---|---|
| S01 | Contas do GitHub e do Netlify: 2FA, acessos, logs públicos, previews de forks | **Alta** (impacto) | P | Diego, no painel |
| S02 | Site sem cabeçalhos de segurança (CSP, `nosniff`, anti-iframe etc.) | Média | P | Sonnet |
| C01 | Projeto dentro do iCloud e com `:` no caminho: duplicatas, 2 testes quebrados, `.git/index 2` | **Alta** (repositório) | P | Diego + Sonnet |
| S03 | Repositório público expõe nomes, idades, série e o e-mail pessoal | Decisão **D1** | P | Diego |
| S04 | Build roda no Node 22.23.4; o 22.23.5 (11/11) traz correções de segurança | Baixa | P | Sonnet |
| S05 | Sem Dependabot; scripts de instalação rodam no build | Baixa | P | Sonnet |
| C02 | Licenças MIT/Apache não vão para o site publicado; OpenMoji sem crédito do lado da Elis | Média (licença) | P | Sonnet |
| S06 | Link para fora do site na página inicial do Rael | Baixa | P | Sonnet (junto da C02) |
| S07 | A voz do aparelho pode ser uma voz pela internet (texto vai para o Google) | Baixa | P | Sonnet |
| S08 | 51 usos de `innerHTML`: nenhum explorável hoje; falta regra e escape comum | Baixa | P | Sonnet |
| C03 | `progresso.js` aceita dados corrompidos (vira `"31"` partidas, 99 estrelas) | Baixa | P | Sonnet |
| C04 | O build do Netlify não roda o `typecheck` | Baixa | P | Sonnet |
| C05 | Meta tag obsoleta gera aviso no Chrome | Baixa | P | Sonnet |
| C06 | Descrição diz "Quinze jogos"; a página da Elis tem 16 | Baixa | P | Sonnet |
| C07 | MELHORIAS.md e README desatualizados | Baixa | P | Sonnet |
| C08 | Branches e worktrees sobrando | Baixa | P | Diego confirma, Sonnet faz |
| S09 | Tirar `'unsafe-inline'` dos estilos na CSP | Baixa | M | Opus |
| M01 | Página 404 própria | Baixa | P | Sonnet |
| M02 | Precache de 5 MB na primeira visita | Baixa | M | Opus |
| M03 | Ícones PNG pesados (o `rael-512.png` tem 234 KB) | Baixa | P | Sonnet |
| M04 | 15 arquivos de código escritos em linhas de até 1.040 caracteres | Baixa | P | Sonnet |
| D2 | Aparecer ou não em buscadores | Decisão | — | Diego |
| D3 | Trava para as configurações dos adultos | Decisão | — | Diego |

---

## 2. Como a validação foi feita

Para quem precisar refazer ou confiar nos números acima.

**Site no ar** (`https://jogosdaelis.netlify.app`)
- `curl -I` na página inicial, em páginas de jogos e em `assets/`, `figuras/`, `audio/`,
  `icones/`, `manifest.webmanifest` e `sw.js`. Só vêm `strict-transport-security` (com
  `preload`, padrão do Netlify) e `cache-control`. Nenhum CSP, `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy` ou `Permissions-Policy`.
- `http://` redireciona com 301 para `https://`.
- 24 caminhos que não deveriam estar publicados (`/package.json`, `/.git/HEAD`, `/.git/config`,
  `/.env`, `/netlify.toml`, `/README.md`, `/MELHORIAS.md`, `/docs/planos/…`, `/vite.config.ts`,
  `/shared/progresso.js`, `/Games/forca/jogo.js`, `/tests/…`, `/node_modules/…`,
  `/shared/demo.html`, `/Games/mercadinho/arte-prova.html`, `/_headers`, `/_redirects` e outros):
  **todos 404**. Só o `dist/` vai ao ar.
- Previews de branch (`j15-mercadinho--jogosdaelis…`, `corrida-do-rael--jogosdaelis…`): 404.
- `manifest.webmanifest` sai como `application/octet-stream` (deveria ser
  `application/manifest+json`).

**Código**
- 51 usos de `innerHTML`/`insertAdjacentHTML`, lidos um a um. Todos montam HTML com dados
  fixos do código (catálogos, mapas, números) ou com texto já escapado. Nenhum `eval`,
  `new Function`, `document.write` ou handler `on…=` no HTML.
- O nome da Elis (`nomeCrianca`, até 40 caracteres, livre) vai para a tela por `textContent`,
  por React (que escapa) ou por `escapar()` no M ou N. O nome do Rael é filtrado para letras,
  espaço e hífen (`shared/descobertas.js`, `limparNome`).
- O único `fetch` é o do service worker, que só atende `GET` da própria origem.
- O único link para fora é o do OpenMoji no rodapé de `rael/index.html`.

**Dependências**
- `npm audit`: 0 vulnerabilidades.
- `package-lock.json`: 145 pacotes, todos de `registry.npmjs.org`. Só `esbuild` e `fsevents`
  têm script de instalação.
- Numa cópia limpa do `HEAD` (`git archive`) com `npm ci --ignore-scripts`: 576 testes passam
  e o build sai inteiro.
- Node: o `netlify.toml` fixa 22.23.4; a nodejs.org marca o 22.23.5 (11/11/2026) como
  versão de segurança.

**Histórico do git** (122 commits, todas as branches)
- Busca por padrões de segredo (chaves AWS, tokens do GitHub, Google, Netlify, Slack, chaves
  privadas, `api_key`): nada. Nenhum `.env` jamais foi commitado; só `.DS_Store`, no passado.
- O repositório responde a `git ls-remote` sem login: é **público**.

**No navegador**
- Build servido localmente com os cabeçalhos propostos na S02 e aberto no Chrome sem janela
  pelo `scripts/conferir-paginas.mjs` (criado nesta validação, ver S02): 31 páginas, 6
  cliques automáticos em cada uma, **0 erros**, service worker ativo com 337 itens.
- Controles negativos, para provar que o verificador enxerga problemas: com
  `style-src 'self'` (sem `'unsafe-inline'`) ele acusa 20 páginas; com `media-src 'none'` ele
  acusa as gravações do Começa com o Mesmo Som. Os dois saem com código 1.

**O que não foi verificado**
- Os painéis do GitHub e do Netlify (2FA, membros, aplicativos autorizados, visibilidade dos
  logs). Por isso a S01 é uma lista de conferência.
- Cada jogo jogado até o fim, e Safari/iOS. A CSP proposta vale igual no Safari, mas o teste no
  tablet da Elis entra nos critérios de aceite da S02.

**O que já está bom e não precisa mexer**
- HTTPS obrigatório com HSTS `preload`; nada além do `dist/` publicado.
- Sem segredos no repositório; `.gitignore` cobre `.env*`.
- Testes rodam antes de todo deploy (`npm ci && npm test && npm run build`).
- Leituras do `localStorage` protegidas com `try/catch`; conquistas do Rael escapadas.
- `sw.js` com `no-cache` e versão por commit; cache antigo é apagado na ativação.

---

## 3. Segurança e privacidade

### S01 — Contas e painéis (GitHub e Netlify)

**Gravidade:** Alta · **Esforço:** P (uns 20 minutos) · **Quem faz:** Diego

**Por quê:** num site estático, o caminho real de ataque é a conta. Quem conseguir fazer push
na `main` ou mexer no Netlify publica qualquer coisa para as crianças em um minuto, sem passar
por nenhum dos cuidados do código.

**Conferir e marcar:**
- [ ] **GitHub:** autenticação em dois fatores ligada (Settings → Password and authentication).
- [ ] **Netlify:** dois fatores ligados (User settings → Security).
- [ ] **E-mail** que recupera as duas contas também com dois fatores.
- [ ] **GitHub → Settings → Applications:** em *Authorized OAuth Apps* e *GitHub Apps*, revogar
      o que não se usa mais. O Netlify precisa continuar.
- [ ] **Repositório → Settings:** *Collaborators* só com quem deve ter acesso; *Deploy keys*
      vazias ou conhecidas.
- [ ] **Netlify → membros do time:** só o Diego.
- [ ] **Netlify → Deploy log visibility:** trocar para privado. As capturas do painel de
      06/09/2026 mostravam os logs públicos.
- [ ] **Netlify → Deploy Previews:** enquanto o repositório for público, qualquer pessoa pode
      abrir um pull request de um fork, e o Netlify publica um preview com o conteúdo dela num
      endereço `deploy-preview-N--jogosdaelis.netlify.app`. Procurar a opção de exigir aprovação
      para PRs de forks (o nome no painel pode variar) ou desligar os previews de forks. Se a D1
      tornar o repositório privado, isso deixa de valer.
- [ ] **Netlify → Notifications:** e-mail a cada deploy de produção. Um deploy que o Diego não
      fez vira aviso na hora.

**Critério de aceite:** todos os itens marcados.

---

### S02 — Cabeçalhos de segurança no `public/_headers`

**Gravidade:** Média · **Esforço:** P · **Modelo:** Sonnet

**Por quê:** hoje não há falha de injeção, mas também não há rede de proteção. Com uma
*Content-Security-Policy* que só libera o próprio site, qualquer erro futuro de `innerHTML`
deixa de virar execução de script. O `frame-ancestors 'none'` impede que outro site exiba os
jogos dentro de uma moldura. O `nosniff` impede o navegador de "adivinhar" tipos de arquivo.
`Referrer-Policy` e `Permissions-Policy` garantem que nada saia do site e que câmera,
microfone e localização fiquem bloqueados.

**Arquivos:** `public/_headers`, `package.json`, `README.md` (seção "Como desenvolver, testar e
compilar"). O verificador `scripts/conferir-paginas.mjs` já está pronto.

**Passos**
1. Substituir `public/_headers` inteiro por:

   ```
   # Cabeçalhos de segurança de todas as respostas (S02 de docs/planos/PLANO-SEGURANCA-E-MELHORIAS.md).
   # A CSP só libera o próprio site: nenhum jogo carrega nada de fora.
   # style-src precisa de 'unsafe-inline' enquanto houver <style> e style="" nas páginas (S09).
   # Se um jogo futuro precisar de microfone, trocar microphone=() por microphone=(self).
   # Validar qualquer mudança aqui com: npm run build && npm run conferir
   /*
     Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
     X-Content-Type-Options: nosniff
     X-Frame-Options: DENY
     Referrer-Policy: no-referrer
     Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), bluetooth=(), midi=(), display-capture=(), browsing-topics=()
     Cross-Origin-Opener-Policy: same-origin

   /assets/*
     Cache-Control: public, max-age=31536000, immutable

   /sw.js
     Cache-Control: no-cache

   /manifest.webmanifest
     Content-Type: application/manifest+json

   /rael.webmanifest
     Content-Type: application/manifest+json
   ```

   Cada cabeçalho fica numa linha só (o Netlify não aceita quebra). O Netlify soma os
   cabeçalhos de todas as regras que casam com o endereço, então `/assets/*` recebe a CSP e o
   cache longo.
2. Em `package.json`, acrescentar o script
   `"conferir": "node scripts/conferir-paginas.mjs dist clicar"`.
3. `npm test`, `npm run build` e `npm run conferir`. O resultado precisa terminar com
   `31 páginas, 0 com erro.` e `Service worker: ativo`. O aviso de `apple-mobile-web-app-capable`
   some com a C05; ele é só aviso e não conta como erro.
4. No README, na seção "Como desenvolver, testar e compilar", explicar o `npm run conferir`: o
   que faz, que precisa do Google Chrome instalado e que ele é o teste de qualquer mudança no
   `_headers`.
5. Abrir o PR e, no preview do Netlify:
   - `curl -sI https://deploy-preview-N--jogosdaelis.netlify.app/ | grep -i -E 'content-security|x-frame|nosniff|referrer|permissions'`
     mostra os cinco cabeçalhos;
   - `curl -sI …/manifest.webmanifest` mostra `content-type: application/manifest+json`;
   - abrir no navegador, com o console aberto: página inicial da Elis, Forca até o fim,
     Memória (React), Mercadinho, página inicial do Rael, Toque na Figura com som,
     Grande Prêmio e as duas páginas de configurações. Nenhuma violação de CSP.
   - Atenção: o Netlify injeta uma barra de colaboração (*Netlify Drawer*) só nos previews.
     Se aparecer violação de CSP com endereço do próprio Netlify, é dela, não do site. Não
     liberar esse endereço na CSP; se incomodar, desligar a barra no painel.
6. Depois do merge, repetir o `curl -sI` no endereço de produção.

**Critérios de aceite**
- [ ] `npm run conferir` com 0 erros e service worker ativo.
- [ ] Os cinco cabeçalhos aparecem no preview e na produção.
- [ ] Jogos testados no preview sem violação de CSP no console.
- [ ] Testado também no tablet da Elis: abrir, jogar uma rodada, instalar/abrir como app e
      abrir com o modo avião ligado (o offline continua funcionando).

---

### S03 — Repositório público (decisão D1)

**Gravidade:** depende da decisão · **Esforço:** P · **Quem faz:** Diego

**O que está exposto:** o repositório `Diego-Rebello/Site-JogosElis` é público. Qualquer
pessoa lê o `MELHORIAS.md`, os planos e o histórico, que trazem os nomes das crianças, as
idades, a série escolar ("4.º ano", "Pré II") e capturas dos jogos. Os 122 commits têm o
e-mail pessoal do Diego como autor. O site em si mostra os primeiros nomes por escolha, mas
idade e série só aparecem no repositório.

Nada depende de o repositório ser público: o Netlify publica de repositório privado no plano
gratuito, e as licenças usadas (MIT, Apache 2.0, CC BY-SA) não exigem publicar o código.

**Opção A, recomendada: tornar privado.**
1. GitHub → repositório → Settings → General → *Danger Zone* → *Change visibility* → Private.
2. Fazer um push qualquer (pode ser o desta documentação) e conferir que o Netlify publicou.
3. A parte de forks da S01 deixa de valer.

**Opção B: manter público.**
1. Tirar idade e série dos documentos daqui para a frente (o histórico continua com elas;
   reescrever o histórico não vale o risco).
2. GitHub → Settings → Emails → marcar *Keep my email addresses private* e, neste repositório,
   `git config user.email <id>+Diego-Rebello@users.noreply.github.com` (o endereço exato
   aparece nessa mesma tela). Os commits antigos continuam com o e-mail atual.

**Critério de aceite:** decisão registrada na seção 7 e passos da opção feitos.

---

### S04 — Node do build com a correção de 11/11

**Gravidade:** Baixa (o Node só roda o build; quem serve o site é o Netlify) · **Esforço:** P ·
**Modelo:** Sonnet

**Por quê:** o próprio `netlify.toml` diz para subir a versão a cada aviso de segurança, e a
nodejs.org marca como segurança o 22.23.5 (11/11/2026), o 24.22.3 (10/11) e o 26.13.1 (10/11).

**Passos**
1. `netlify.toml`: `NODE_VERSION = "22.23.5"`, mantendo o comentário.
2. `package.json`, `engines.node`: `"^22.23.5 || ^24.22.3 || >=26.13.1"`.
3. Atualizações dentro das faixas que já estão no `package.json` (Vite 7.3.8, Tailwind 4.3.5,
   React 19.3.1, tipos do React): `npm update` e, num commit separado, o `package-lock.json`.
   **Não** subir versões maiores (TypeScript 7, Vite 8, Vitest 5, `@types/node` 26): cada uma
   é uma tarefa própria.
4. `npm test`, `npm run typecheck`, `npm run build`, `npm run conferir` (se a S02 já entrou).
5. No log do deploy preview, conferir a linha com `v22.23.5`.

**Critérios de aceite**
- [ ] Log do Netlify mostra Node 22.23.5.
- [ ] `npm audit` com 0 vulnerabilidades; testes, typecheck e build passando.
- [ ] Memória e Velha (React) abertas no preview sem erro.

---

### S05 — Dependências: Dependabot e build sem scripts de instalação

**Gravidade:** Baixa · **Esforço:** P · **Modelo:** Sonnet

**Por quê:** hoje uma vulnerabilidade nova numa dependência só é percebida quando alguém roda
`npm audit`. E o `npm ci` do build executa os scripts de instalação dos pacotes; o projeto
funciona sem eles (testado numa cópia limpa: 576 testes e build ok com `--ignore-scripts`).

**Passos**
1. Criar `.github/dependabot.yml`:

   ```yaml
   version: 2
   updates:
     - package-ecosystem: npm
       directory: /
       schedule:
         interval: monthly
       open-pull-requests-limit: 3
       groups:
         dependencias:
           patterns: ["*"]
           update-types: [minor, patch]
   ```

2. Diego, no GitHub: repositório → Settings → *Code security* → ligar *Dependabot alerts* e
   *Dependabot security updates*.
3. `netlify.toml`: comando de build passa a começar com `npm ci --ignore-scripts`. (Junto da
   C04, o comando inteiro fica como mostrado lá.)
4. Conferir no log do preview que o build e os testes passaram no Linux do Netlify. Se o
   `esbuild` reclamar de binário, voltar a tirar o `--ignore-scripts` e anotar o motivo no
   `netlify.toml`.
5. README, seção "Como publicar": explicar que PRs do Dependabot ganham preview como qualquer
   outro e só entram depois de conferidos.

**Critérios de aceite**
- [ ] Deploy preview verde com `--ignore-scripts`.
- [ ] Dependabot ligado (aparece em *Insights → Dependency graph → Dependabot*).

---

### S06 — Link para fora do site na página inicial do Rael

**Gravidade:** Baixa (segurança da criança) · **Esforço:** P · **Modelo:** Sonnet · **Fazer
junto da C02**

**Por quê:** o rodapé de `rael/index.html` tem `<a href="https://openmoji.org">`. Um toque do
Rael (5 anos) leva para a internet aberta, e no app instalado isso abre um navegador por cima
do jogo. A atribuição do OpenMoji pode ficar numa página de créditos na área dos adultos.

**Passos:** tirar o parágrafo `.creditos` (e o CSS dele) de `rael/index.html`; a atribuição
passa a ficar na página de créditos da C02.

**Critério de aceite:** nenhuma página que a criança usa tem link para outro domínio
(`grep -rn 'href="http' Games rael index.html` vazio, fora a página de créditos).

---

### S07 — Preferir a voz que fica no aparelho

**Gravidade:** Baixa (privacidade) · **Esforço:** P · **Modelo:** Sonnet

**Por quê:** `shared/fala.js` (`escolherVoz`) pega a primeira voz pt-BR da lista. No Chrome de
computador, a voz "Google português do Brasil" é uma voz pela internet
(`localService === false`): o texto falado vai para um servidor do Google. Os jogos falam
palavras e frases fixas; o único texto pessoal é o "Oi, Rael!" do botão "Testar a voz".

**Passos**
1. Em `escolherVoz`, a ordem passa a ser: pt-BR local → pt-BR qualquer → pt local → pt
   qualquer. "Local" é `voz.localService === true`.
2. Em `diagnostico()` (e no texto do `rael/configuracoes.html` após "Testar a voz"), dizer se
   a voz é do aparelho ou pela internet.
3. Testes em `tests/fala.test.js`: com `[Google pt-BR (localService false), Luciana pt-BR
   (true)]` escolhe a Luciana; só com a do Google, escolhe a do Google (continua falando).

**Critérios de aceite**
- [ ] Testes novos passando.
- [ ] No tablet da Elis, "Testar a voz" continua falando em português.

---

### S08 — Regra para `innerHTML` e escape compartilhado

**Gravidade:** Baixa · **Esforço:** P · **Modelo:** Sonnet

**Por quê:** os 51 usos estão corretos hoje, mas cada tarefa nova acrescenta mais, e há duas
cópias diferentes de `escapar` (`shared/conquistas-tela.js` e `Games/m-ou-n/index.html`).

**Passos**
1. Criar `escaparHtml(texto)` em `shared/texto.js` (escapa `& < > " '`), com teste em
   `tests/texto.test.js`.
2. Trocar as duas cópias locais por ela.
3. Acrescentar ao bloco de regras da seção 2.2 do `MELHORIAS.md`:
   > 12. Para mostrar texto, use `textContent` ou `createElement`. Se precisar montar HTML com
   > template string, todo valor que não seja literal do próprio código (nome da criança, algo
   > lido do `localStorage`, texto de catálogo) passa por `escaparHtml` de `shared/texto.js`.
   > Nada de `on…=` no HTML nem `<script>` inline: a CSP do site bloqueia.

**Critérios de aceite**
- [ ] Uma só função de escape no projeto.
- [ ] Regra 12 no MELHORIAS.md.

---

### S09 — Tirar `'unsafe-inline'` dos estilos na CSP (depois da S02)

**Gravidade:** Baixa · **Esforço:** M · **Modelo:** Opus

**Por quê:** é a única exceção da CSP. Ela não permite script, mas permite estilo injetado. É
o último passo de endurecimento e só vale depois que todo o resto estiver feito.

**Onde está o estilo inline hoje** (contado no build): blocos `<style>` em 19 páginas
(`index.html`, as duas `configuracoes.html`, `rael/index.html`, 12 jogos da Elis e 3 do Rael);
atributos `style="…"` em 12 páginas; e 5 `style="…"` montados em template string em
`rael/encaixe-as-figuras/tela.js`.

**Passos**
1. Mover cada `<style>` para um `.css` ao lado da página, importado pelo HTML (o Vite empacota).
2. Trocar `style="…"` no HTML por classes ou pelo atributo `hidden`.
3. Em `rael/encaixe-as-figuras/tela.js`, criar os elementos e aplicar as propriedades com
   `elemento.style.setProperty(…)` depois de inseridos. Estilo aplicado por JavaScript dessa
   forma não é bloqueado pela CSP (é o que o React e o confete já fazem).
4. Tirar `'unsafe-inline'` do `public/_headers` e o comentário correspondente.
5. `npm run build && npm run conferir` precisa dar 0 erros, e o Encaixe as Figuras precisa ser
   jogado até o fim no navegador (arrastar e soltar).

**Critério de aceite:** CSP sem `'unsafe-inline'` e `npm run conferir` com 0 erros.

---

## 4. Correções

### C01 — Tirar o projeto da Área de Trabalho (iCloud) e do caminho com `:`

**Gravidade:** Alta para a saúde do repositório · **Esforço:** P · **Quem faz:** Diego, com
ajuda de um modelo

**O que acontece:** a Área de Trabalho deste Mac está no iCloud Drive. O iCloud cria cópias
com sufixo " 2" quando sincroniza. Hoje há:
- 165 duplicatas no projeto e 1.102 no `node_modules`;
- **`.git/index 2` dentro do `.git`**: sincronizar um repositório git pelo iCloud é uma das
  formas conhecidas de corromper o repositório;
- 2 testes falhando só na máquina do Diego (`tests/mercadinho-figuras.test.js` acha
  `alface 2.svg` e outros); numa cópia limpa os 576 passam;
- 74 duplicatas dentro do `dist/` local. A produção não é afetada, porque o Netlify builda a
  partir do git (o endereço `…/cupcake%202.svg` dá 404 no ar).

E o `:` em `Programas : Jogos` é o que obriga os scripts a chamar o `node_modules` pelo
caminho e o `vite.config.ts` a desligar `server.fs.strict`.

**Passos**
1. Commitar e enviar tudo o que importa (inclusive este plano e
   `scripts/conferir-paginas.mjs`). `git status` limpo e `git log origin/main..main` vazio.
2. Guardar no GitHub a única branch que só existe na máquina e tem trabalho fora da `main`:
   `git push origin corrida-trafego-wip` (ver C08).
3. Fechar o VS Code e o Antigravity.
4. Clonar de novo num lugar fora do iCloud e sem `:`. Clonar em vez de mover evita levar as
   duplicatas e o `.git` contaminado:

   ```sh
   mkdir -p ~/Projetos
   git clone https://github.com/Diego-Rebello/Site-JogosElis.git ~/Projetos/Site-JogosElis
   cd ~/Projetos/Site-JogosElis
   npm ci
   npm test            # 576 de 576
   npm run build
   ```

   `~/Projetos` não pode ficar dentro de `~/Desktop` nem de `~/Documents`.
5. Em `vite.config.ts`, apagar o bloco `server: { fs: { strict: false } }` e o comentário dele.
   Rodar `npm run dev` e abrir a página inicial e um jogo. Os scripts do `package.json` podem
   continuar chamando `node ./node_modules/…`: funciona nos dois casos.
6. Atualizar a regra 10 da seção 2.2 do MELHORIAS.md e a parte do README que fala do `:`.
7. Renomear a pasta antiga para `Site-JogosElis-ANTIGA-nao-usar` e apagá-la depois de algumas
   semanas sem precisar dela.

**Critérios de aceite**
- [ ] Projeto em `~/Projetos/Site-JogosElis`, fora do iCloud.
- [ ] `find . -path ./node_modules -prune -o -name '* [0-9].*' -print` vazio.
- [ ] 576 testes passando localmente; `npm run dev` com `fs.strict` padrão.

---

### C02 — Licenças e créditos no site publicado

**Gravidade:** Média (conformidade de licença) · **Esforço:** P · **Modelo:** Sonnet

**O que acontece**
- A Corrida do Rael, o Grande Prêmio e a Corrida 3D derivam de código MIT (Pixel Racer e
  javascript-racer), e o Chute a Gol de código Apache 2.0 (Football-game-in-HTML). As duas
  licenças pedem que o aviso e a licença acompanhem as cópias distribuídas. No repositório está
  tudo certo, mas o build minifica o JavaScript e apaga os avisos do topo dos arquivos (nenhum
  sobrou em `dist/assets`), e os `LICENSE-*.txt` não vão para o `dist/`.
- O crédito do OpenMoji (CC BY-SA 4.0) só aparece na página inicial do Rael, mas o Labirinto
  de Aventuras da Elis usa 6 figuras do OpenMoji (dinossauro, carro, casa, cachorro, chave,
  estrela).
- `public/figuras/LICENCA.txt` diz que todos os SVG da pasta são do OpenMoji e não fala da
  subpasta `labirinto/` (alavanca, obras, ponte, portão e semáforos). Pelo commit `fd1c8ec` e
  pelo conteúdo, esses 6 são desenhos feitos para o projeto.

**Passos**
1. Copiar as licenças de código para `public/licencas/`: `pixel-racer.txt`,
   `javascript-racer.txt` e `football-game-in-html.txt` (Apache 2.0). Manter os originais onde
   estão.
2. Criar `creditos.html` na raiz (entrada nova em `vite.config.ts`), com o cabeçalho comum e,
   para cada item, nome, autor, licença, link para o texto da licença em `/licencas/` ou na
   pasta das figuras e link para o projeto original:
   - Pixel Racer (MIT), javascript-racer (MIT), Football-game-in-HTML (Apache 2.0);
   - OpenMoji (CC BY-SA 4.0): figuras dos Jogos do Rael, do Labirinto de Aventuras e do Grande
     Prêmio, com link para `figuras/LICENCA.txt` e `figuras/corrida/LICENCA.txt`;
   - Fluent Emoji (MIT): ícones do Mercadinho, link para `figuras/mercadinho/LICENCA.txt`;
   - fontes em `shared/fontes/` (conferir no histórico a origem e a licença de cada uma;
     Nunito, Fredoka One e Pacifico são distribuídas sob a SIL Open Font License).
3. Link "Créditos" no fim de `configuracoes.html` e de `rael/configuracoes.html` (área dos
   adultos), não nas páginas das crianças.
4. Em `public/figuras/LICENCA.txt`, um parágrafo dizendo que `labirinto/` são desenhos do
   próprio projeto e que `corrida/` e `mercadinho/` têm o seu próprio LICENCA.txt.
5. Teste novo: cada `rael/**/LICENSE-*.txt` tem uma cópia em `public/licencas/` com o mesmo
   conteúdo, e `creditos.html` cita cada arquivo de `public/licencas/`.
6. Fazer junto a S06.

**Critérios de aceite**
- [ ] `https://…/creditos.html` e os arquivos de `/licencas/` abrem no preview.
- [ ] Os dois "Configurações" levam aos créditos.
- [ ] Teste de licenças passando.

---

### C03 — `progresso.js` aceita dados corrompidos

**Gravidade:** Baixa · **Esforço:** P · **Modelo:** Sonnet

**O que acontece:** `obterProgresso` só confere se o conteúdo é um objeto, e `registrarPartida`
soma o que estiver lá. Reproduzido com o código atual:

| Salvo no aparelho | Depois de uma partida |
|---|---|
| `{"forca":{"partidas":"3","acertos":"a","melhorEstrelas":99}}` | `partidas: "31"`, `acertos: "a5"`, `estrelasDe('forca')` = 99 |
| `{"forca":"x"}` | `partidas: null`, `acertos: null` |
| `[1,2]` | a partida é descartada e o lixo continua salvo |

Só alguém com o aparelho na mão (ou um bug futuro) escreve isso; a página inicial já limita as
estrelas a 3 na hora de mostrar. Mesmo assim o dado fica errado para sempre.

**Passos**
1. Em `obterProgresso`, devolver `{}` para arrays e, para cada jogo, um registro limpo:
   contadores com `Math.max(0, Math.floor(Number(x) || 0))`, `melhorEstrelas` entre 0 e 3,
   `ultimaEm` string ou `null`; ignorar entradas que não sejam objeto.
2. Em `obterConfiguracoes`, manter em `niveis` só as chaves conhecidas e com valor string.
3. Testes em `tests/progresso.test.js` com os três casos da tabela.

**Critério de aceite:** os três casos viram registros numéricos corretos; testes antigos
continuam passando.

---

### C04 — Typecheck no build do Netlify

**Gravidade:** Baixa · **Esforço:** P · **Modelo:** Sonnet

**Por quê:** o Vite não confere tipos. Um erro de tipo na Memória ou na Velha hoje vai ao ar.
O `npm run typecheck` passa sem erros, então dá para exigir.

**Passo:** no `netlify.toml`, junto com a S05:

```toml
command = "npm ci --ignore-scripts && npm test && npm run typecheck && npm run build"
```

**Critério de aceite:** o log do preview mostra o `tsc` rodando.

---

### C05 — Meta tag obsoleta

**Esforço:** P · **Modelo:** Sonnet · **Fazer junto da S02**

O Chrome avisa em `index.html` e `rael/index.html`:
`<meta name="apple-mobile-web-app-capable"> is deprecated`. Acrescentar
`<meta name="mobile-web-app-capable" content="yes">` logo antes dela, nas duas páginas, e
manter a da Apple (o iPad ainda usa).

**Critério de aceite:** `npm run conferir` sem nenhum aviso.

---

### C06 — "Quinze jogos"

**Esforço:** P · **Modelo:** Sonnet

A página da Elis tem 16 jogos. Trocar o texto de `index.html` (`meta description` e
`og:description`) e da linha 10 do `README.md` por uma frase sem número, para não desatualizar
de novo: "Jogos educativos em português para crianças, com matemática, palavras, lógica,
memória e ciências. Sem cadastro, sem anúncios e funciona no celular."

---

### C07 — Documentação desatualizada

**Esforço:** P · **Modelo:** Sonnet

- `MELHORIAS.md`, seção 1 ("Status em 2026-09-11"): J15 (Mercadinho), P14, P15 e P16 aparecem
  como "em branch, aguardando"; todas já estão na `main` e no ar (as 6 branches remotas têm 0
  commits fora da `main`). Remover também a "Nota sobre o estado do repositório" da P14.
  O que ainda vale é a validação presencial com as crianças: manter isso, sem falar de branch.
- `MELHORIAS.md`, seção 3 (inventário): caminhos errados (`Games/cacapalavras/`,
  `forme-a-palavra/`, `que-horas-sao/`; os certos são `caca-palavras/`, `forme-palavra/`,
  `horas/`) e faltam Mercadinho, Rimas com Figuras, Começa com o Mesmo Som, Letras para
  Explorar, Chute a Gol, Corrida do Rael, Grande Prêmio e Corrida 3D.
- `README.md`, "Como publicar": recomenda deixar o *Pretty URLs* desligado, mas o site no ar
  ainda responde `301` de `/Games/forca/` para `/games/forca/`. Diego confere no painel; se a
  opção já estiver desligada, o README passa a dizer que esse 301 é comportamento do Netlify.
- Acrescentar este plano à lista de documentos do README.

---

### C08 — Branches e worktrees sobrando

**Esforço:** P · **Quem faz:** Diego confirma; um modelo executa

Situação em 17/11/2026:

| Onde | Branch | Situação | Proposta |
|---|---|---|---|
| local | `j15-mercadinho-arte`, `plano_mercadinho_atualizacao`, `validacao_etapas_gemini` | já na `main` | `git branch -d` |
| local + GitHub | `j15-mercadinho` | já na `main` | apagar as duas |
| só local | `corrida-trafego-wip` | 1 commit fora da `main` (`bb77fcc`, trânsito e gasolina, "não mesclar") | `git push origin corrida-trafego-wip` para guardar; decidir depois |
| GitHub | `1.1-jogo-da-velha`, `1.2-correcaoindices`, `corrida-do-rael`, `p15-album-conquistas`, `p16-chute-a-gol` | já na `main` | `git push origin --delete …` |
| worktrees | `~/.gemini/antigravity/worktrees/Site-JogosElis/plano_mercadinho_atualizacao` e `…/validacao_etapas_gemini` | sem nada não salvo (só `node_modules`) | `git worktree remove --force <caminho>` |

Apagar branch no GitHub não tem volta pelo terminal: **só com o "pode apagar" do Diego**. Se a
C01 for feita com clone novo, as worktrees e as branches locais ficam na pasta antiga e somem
com ela; ainda assim, o push da `corrida-trafego-wip` vem antes.

---

## 5. Melhorias

### M01 — Página 404 própria

**Esforço:** P · **Modelo:** Sonnet

Hoje um endereço errado mostra a página padrão do Netlify, em inglês. Criar
`public/404.html` + `public/404.css` (o Netlify serve o `404.html` sozinho). Como a página
aparece em qualquer profundidade de endereço, todos os caminhos dela são absolutos
(`/404.css`, `/icones/icone.svg`) e ela não usa `<style>` nem `style=""` (para não atrapalhar
a S09). Conteúdo: "Ops! Essa página não existe." e dois botões grandes, "✨ Jogos da Elis" →
`/` e "🚀 Jogos do Rael" → `/rael/`.

**Critério de aceite:** `https://deploy-preview-N…/qualquer-coisa` mostra a página nova;
`npm run conferir` passa (ele também abre o `404.html`).

### M02 — Precache mais leve

**Esforço:** M · **Modelo:** Opus

O service worker baixa 337 arquivos (cerca de 5 MB) na primeira visita de qualquer pessoa,
inclusive todos os áudios e figuras dos dois sites, mesmo de quem só abriu a página da Elis no
4G. Proposta: o precache leva só o "esqueleto" (HTML, `assets/`, fontes, ícones, manifests), e
`figuras/` e `audio/` entram no cache na primeira vez em que são usados (cache primeiro, rede
depois). A troca é que o modo avião só funciona para o que já foi aberto uma vez com internet.
Como o offline no tablet foi um pedido (T21), **só fazer se o Diego achar que o consumo de
dados incomoda**. Se for feito: teste no tablet com modo avião depois de jogar cada jogo uma
vez.

### M03 — Ícones PNG pesados

**Esforço:** P · **Modelo:** Sonnet

`public/icones/rael-512.png` tem 234 KB, `rael-192.png` 34 KB e `icone-512.png` 68 KB.
Comprimir com `pngquant` ou `oxipng` (Homebrew), mirando abaixo de 60 KB no maior, e conferir
lado a lado que nada mudou na aparência. Os ícones aparecem na tela inicial do tablet e entram
no precache.

### M04 — Formatar os arquivos escritos numa linha só

**Esforço:** P · **Modelo:** Sonnet

15 arquivos têm linhas de 480 a 1.040 caracteres (os maiores: `Games/tabuada/tela.js`,
`Games/horas/tela.js`, `Games/sudoku/tela.js`, `Games/sudoku/jogo.js`,
`Games/dinheirinho/tela.js`, `Games/quiz/tela.js`). Isso dificulta revisar, inclusive procurar
problema de segurança. Passar o Prettier só nesses arquivos, num commit que não muda lógica, e
rodar os testes. Se quiser manter o padrão, acrescentar o Prettier às devDependencies com um
script `formatar`.

---

## 6. Ordem sugerida

Cada merge na `main` vai ao ar, então as tarefas estão agrupadas em PRs pequenos.

1. **Diego:** S01 (painéis) e a decisão D1 (S03). Commitar este plano e o
   `scripts/conferir-paginas.mjs`.
2. **C01** (clone novo fora do iCloud) e o push da `corrida-trafego-wip`. Depois disso os
   testes passam de novo na máquina do Diego, o que todas as tarefas seguintes precisam.
3. **PR "cabeçalhos":** S02 + C05.
4. **PR "build":** S04 + S05 + C04 (os três mexem no `netlify.toml`).
5. **PR "créditos":** C02 + S06.
6. **PR "robustez":** C03 + S07 + S08.
7. **PR "documentação":** C06 + C07; depois C08 com o ok do Diego.
8. Quando der: M01, M03, M04; S09 por último; M02 só se o Diego quiser.

---

## 7. Decisões do Diego

| ID | Pergunta | Opções | Recomendação | Decisão |
|---|---|---|---|---|
| D1 | O repositório no GitHub continua público? (S03) | A: privado · B: público, sem idade/série e com e-mail `noreply` | A | |
| D2 | O site deve aparecer em buscadores? Hoje pode ser indexado, e as tags `og:` sugerem que é para ser compartilhado. | A: sim, como está · B: não; acrescentar `X-Robots-Tag: noindex` na regra `/*` do `_headers` | Escolha do Diego. Se o site só serve à família, B | |
| D3 | Trava para as configurações dos adultos? Hoje qualquer criança abre; "Zerar" pede confirmação. | A: nada · B: segurar o botão por 3 segundos (segura o Rael, não a Elis) · C: pergunta de conta (não segura a Elis, que faz tabuada) | B, só do lado do Rael | |
| D4 | O que fazer com `corrida-trafego-wip` e as branches antigas do GitHub (C08)? | Guardar a WIP no GitHub e apagar as já mescladas | Essa | |

---

## 8. Prompt pronto para o executor

Colar no início da sessão, junto do bloco de regras da seção 2.2 do MELHORIAS.md:

```
Abra docs/planos/PLANO-SEGURANCA-E-MELHORIAS.md, leia as seções 1 e 2 e execute a(s)
tarefa(s) <IDs, por exemplo S02 e C05> exatamente como descritas, numa branch nova a partir da
main. Rode npm test, npm run build e, se a S02 já estiver na main, npm run conferir; cole no
resumo a última linha de cada um. Marque os critérios de aceite que conseguiu verificar e diga
quais dependem do Diego (painel, tablet, merge). Não apague branches nem mude a visibilidade
do repositório.
```

# Porcê: contexto do projeto

Novo site da Porcê (porce.com.br), marca de louças e metais para banheiro e cozinha do Grupo Webcontinental. Público principal: consumidor que está reformando. Público complementar: arquitetos.

- **Referência aprovada (fonte de verdade de layout e textos):** `../Porce Redesign com Blog/Porce Colecao v2.dc.html`.
- **Briefing completo:** `../Porce Redesign com Blog/Prompt Claude Code.md`.
- **Branch:** `main` (desde 27/11/2026 é o site novo; a versão anterior está no commit cb587e0). Publicado no `porce-staging`: site aberto (noindex) e senha (Basic Auth, usuário `porce`) só no admin `/keystatic`. O admin Keystatic Cloud (`porce/porce-site`) grava na `main`.

## Regras do cliente

- **Idioma:** português do Brasil.
- **Textos:**
  - não inventar texto de marketing; usar o da referência;
  - onde faltar, marcar como provisório (`provisorio: true` mostra o selo).
- **Perguntar antes:** de adicionar dependências ou seções que não estão no briefing.
- **Cores:** só azul e magenta (`src/styles/tokens.css`).
  - Selos com texto branco usam `--magenta-texto` (`#D10049`) para manter o contraste AA.
  - O `#FC065A` fica para pontos e detalhes gráficos.
- **CTA de produto:**
  - o botão principal é "Comprar na Webcontinental ↗" (ou "Avise-me…" quando indisponível);
  - marketplaces são links secundários;
  - CTAs gerais levam a uma linha, a um ambiente ou a `/onde-comprar/`;
  - regra em `src/lib/links.ts`.
- **Links externos:** UTM `utm_source=porce&utm_medium=site&utm_campaign=<pagina>&utm_content=<slug>`. O `utm_term` com a campanha paga de origem entra no clique.
- **Commits:** terminam com a linha `Co-Authored-By` do Claude.

## Decisões (26/11/2026)

- **Rastreamento:**
  - igual às LPs da Gallant: gtag.js + Meta Pixel direto, **sem GTM**, mais GA4 e Consent Mode v2;
  - nomes de evento padrão do GA4;
  - endpoint `/api/eventos`.
- **API de Conversões:** roda numa **cópia** do sistema da Gallant, o projeto `../traqueamento-api-porce` (Cloudflare Pages + D1). Não mexer no `traqueamento-api-gallant`, que está em produção com mídia rodando.
- **Formulários:** Worker na fase 1 (só log); **Lambda + SES** na fase 2.
- **Admin:** Keystatic Cloud, com login individual por e-mail.

## Arquitetura

- **Dados:** um JSON por item em `src/data/*`, lidos em `src/lib/dados.ts`.
  - `precos.json` é gerado pelo `scripts/sync-vtex.ts`, que lê a API VTEX da Webcontinental e indexa pelo `RefId`, ou seja, o código Webcontinental.
  - Se a API falhar, ficam os preços anteriores.
- **Imagens:** `scripts/imagens.mjs` gera variantes `@<largura>.webp/.avif` **versionadas no git** (para o build na nuvem não refazer tudo), com o controle em `public/img/variantes.json` (SHA-1 de cada original), e `src/generated/imagens.json`. Use o componente `Img.astro`.
- **Ficha:** `Ficha.astro` é o mesmo componente na página `/produtos/[slug]/` e no painel (`PainelFicha.astro`).
  - O painel busca a página por fetch e muda o endereço com `pushState`.
  - O CSS fica em `src/styles/ficha.css` (global, com escopo `.ficha`), porque o painel injeta o HTML.
- **Funções:**
  - a lógica fica em `functions/core/*`;
  - adaptadores em `functions/cloudflare/worker.ts` (o `main` do `wrangler.toml`) e `functions/aws/lambda.ts`.
- **Redirecionamentos:** `redirects.csv` → `scripts/redirects.mjs` gera `public/_redirects`, `functions/core/redirecionamentos.ts` e o bloco de `infra/aws/redirects.js`.

## Armadilhas conhecidas

- **`[hidden]` global com `!important`** (`global.css`). Sem ele, componentes com `display:flex` ignoram `hidden`. O aviso de cookies chegou a cobrir a página por isso.
- **`_redirects` com `run_worker_first`:** a Cloudflare não aplica o `_redirects` e também não o serve como asset. Por isso o Worker usa o mapa gerado.
- **`@astrojs/react` fixado em 7.1.5.** A 7.1.6 quebra o build.
- **`trailingSlash: 'ignore'`** é necessário para a API do Keystatic.
- **Windows (Git Bash):**
  - use `MSYS_NO_PATHCONV=1` em `curl` com caminhos;
  - scripts de build em Node (`scripts/build.mjs`), nunca `VAR=x comando`.
- **`wrangler dev` cai se o `dist/` mudar** durante a execução. Rode o build antes de subir.
- **Capturas em 360 px:** o Edge/Chrome headless não renderiza menos de cerca de 500 px. Use um iframe ou o puppeteer com `setViewport`.

## Pendências

1. Keystatic Cloud ligado (`porce/porce-site`). Falta convidar os editores e ligar o Workers Builds (publicar a cada commit na `main`).
2. `traqueamento-api-porce` publicado em https://traqueamento-api-porce.pages.dev (26/11), com `PROXY_KEY`, `ALLOWED_ORIGINS` e `DASH_USER`/`DASH_PASS`. O site já tem `EVENTOS_ORIGEM` e `EVENTOS_PROXY_KEY`.
   - **Sem D1:** a conta atingiu o limite de 10 bancos do plano gratuito. A CAPI funciona, mas o painel e o histórico ficam vazios.
   - Quando houver espaço: `wrangler d1 create porce-tracking`, `npm run migrar`, binding `DB` no projeto e novo deploy.
   - Faltam `META_PIXEL_ID` e `META_ACCESS_TOKEN`.
3. `CONTACT_TO`: definir um e-mail que funcione. O domínio não tem MX.
4. IDs de GA4, Meta e Google Ads, quando as contas existirem.
5. AWS: escolher entre CloudFormation e Terraform antes de escrever o template.
6. Conteúdo provisório:
   - posts em rascunho e pauta;
   - Política de Privacidade (campos entre colchetes);
   - fichas técnicas e blocos CAD;
   - texto do aviso de cookies e da página Onde comprar.

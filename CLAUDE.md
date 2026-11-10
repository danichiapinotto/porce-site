# Porcê: contexto do projeto

Novo site da Porcê (porce.com.br), marca de louças e metais para banheiro, cozinha e lavanderia do Grupo Webcontinental. O objetivo é posicionar a marca como inovação em design. Público principal: consumidor que está reformando (B2C). Público complementar: arquitetos, que recebem só fichas técnicas e blocos CAD.

O briefing original completo está em `Prompt Claude Code.md`. A referência visual aprovada é `_referencia/Porce Redesign v2.dc.html`, que deve ser seguida fielmente (layout, espaçamentos e textos).

## Regras de trabalho (do cliente)

- Responder e escrever conteúdo em **português do Brasil**.
- **Não inventar textos de marketing.** Usar os da referência. Onde faltar conteúdo, usar "Texto provisório" e marcar `provisorio: true`.
- **Perguntar antes** de adicionar seções novas ou dependências.
- **CTAs gerais** sempre levam a uma categoria (linha, ambiente ou `/onde-comprar/?ambiente=&linha=`). Nunca para marketplace genérico, nunca `#`.
- **CTA de produto:** a regra está em `src/lib/links.ts` (`resolverCompra`):
  1. com `webcontinentalUrl`, o principal é "Comprar na Webcontinental ↗";
  2. senão, o primeiro marketplace com URL de produto;
  3. senão, a vitrine da loja do grupo.
- **Links externos:** `target="_blank" rel="noopener"` + UTM `utm_source=porce&utm_medium=site&utm_campaign=<pagina>` (`comUtm`).
- **Qualidade:** responsivo desde 360px, contraste AA, foco visível, Lighthouse acima de 90. Hoje está em 100 em Performance, Acessibilidade e Boas Práticas.
- Commits terminam com a linha `Co-Authored-By` do Claude.

## Stack e arquitetura

- **Astro 7** com `output: 'static'` (todas as páginas são pré-renderizadas), MDX, TypeScript e CSS puro com tokens em `src/styles/tokens.css`. Fontes Inter e Geist Mono self-hosted em `public/fonts`.
- **Admin Keystatic** em `/keystatic`, configurado em `keystatic.config.ts`.
  - Em `npm run dev`, roda em modo local e grava direto nos arquivos.
  - No ar, usa o modo cloud, que só é ativado quando `KEYSTATIC_CLOUD_PROJECT` está preenchido (ainda está vazio).
- **Deploy:** Cloudflare Workers + Static Assets, pelo `@astrojs/cloudflare`.
  - O adaptador só é usado no build; o `astro dev` roda em Node, porque o modo local do Keystatic não funciona no workerd.
  - O build gera `dist/client` (arquivos) e `dist/server` (Worker), e `wrangler deploy` usa a config gerada (`.wrangler/deploy/config.json`).
- **Worker** (`worker/index.ts`, o `main` do `wrangler.toml`; delega ao Astro via `handle` de `@astrojs/cloudflare/handler`):
  - Basic Auth, ativo quando os secrets `BASIC_AUTH_USER` e `BASIC_AUTH_PASS` existem.
  - `X-Robots-Tag: noindex` fora de produção e sempre no admin.
  - `POST /api/contato/`: contato, newsletter e arquitetos. Só faz `console.log`; há um TODO para integrar e-mail.
- **Dados:** um JSON por item em `src/data/{produtos,linhas,ambientes,acabamentos,lojas,categorias}/<slug>.json`.
  - São lidos via `import.meta.glob` em `src/lib/dados.ts`, que expõe arrays e helpers síncronos.
  - O nome do arquivo é o slug/ID, e o campo `ordem` define a sequência.
  - Em produtos, `marketplaces[].loja` é o slug da loja.
- **Blog:** `src/content/blog/*.mdx` (Content Collection em `src/content.config.ts`). O componente `<ProdutoCitado id="..."/>` é injetado via `components` em `src/pages/blog/[slug].astro`. Os H2 geram o índice lateral.
- **Imagens no padrão do Keystatic:** `public/img/<tipo>/<slug>/<campo>.<ext>`, com o valor `/img/<tipo>/<slug>/...`. Documentos ficam em `public/docs/<slug>/`.
- **Ambiente:** a variável `PUBLIC_SITE_ENV=staging|production` (scripts `build:staging` e `build:production`; produção também usa `CLOUDFLARE_ENV=production`). Em staging o site sai com meta `noindex`, `robots.txt` com `Disallow` e sem sitemap. Em produção o `@astrojs/sitemap` fica ativo.

## Comandos

- `npm run dev`: site e admin em :4321. Formulários e senha não rodam aqui.
- `npm run preview`: build de staging e `wrangler dev` em :8787. Para testar a senha, copie `.dev.vars.example` para `.dev.vars`.
- `npm run deploy:staging`: publica o worker `porce-staging`. Precisa de `npx wrangler login`.
- `npm run deploy:production`: publica o worker `porce`. Ainda não configurado para o domínio.

## Estado atual (10/11/2026)

- Staging no ar em https://porce-staging.danichiapinotto.workers.dev, protegido por Basic Auth com usuário `porce`. **A senha não fica no repositório; o usuário guarda.**
- Repositório: `github.com/danichiapinotto/porce-site` (privado, provisório). Depois vai ser transferido para a organização do Grupo Webcontinental, que ainda não existe.
- Lojas: todas as URLs de vitrine apontam provisoriamente para a busca Porcê na Webcontinental, a pedido do cliente.

## Pendências

1. **Keystatic Cloud.** O usuário cria a equipe e o projeto em keystatic.cloud, conecta o repositório e convida até 3 editores. Depois, preencher `KEYSTATIC_CLOUD_PROJECT` em `keystatic.config.ts`, fazer commit, push e deploy.
2. **Workers Builds.** No painel Cloudflare: porce-staging → Settings → Builds → conectar o repositório, branch `main`, build `npm run build:staging`, deploy `npx wrangler deploy`. Assim as alterações feitas no admin são publicadas automaticamente.
3. **Conteúdo provisório:**
   - texto de 6 dos 7 posts;
   - Política de Privacidade;
   - texto do cadastro de arquitetos;
   - fotos das linhas e produtos (as atuais têm cerca de 200px);
   - fichas técnicas (PDFs de exemplo) e blocos CAD;
   - links de produto e de vitrine das lojas.
4. Integrar o envio de e-mail dos formulários (TODO em `worker/index.ts`).
5. Ir a produção: ver o checklist no `README.md`.

## Armadilhas conhecidas

- `@astrojs/react` está **fixado em 7.1.5**, porque a 7.1.6 importa `@astrojs/internal-helpers/renderer`, que não existe. Não atualizar sem testar o build.
- `trailingSlash: 'ignore'` é necessário, porque com `'always'` a API do Keystatic (`/api/keystatic/...`) dá 404. Os links do site usam a barra no final.
- Estilos de prosa do artigo usam `.prosa > :global(...)` (só filhos diretos), para não afetar o card do `ProdutoCitado`.
- No zsh, caminhos com colchetes (`src/pages/linhas/[slug].astro`) precisam de aspas. Em heredoc, usar a ferramenta Write.
- O Chrome headless não renderiza menos de cerca de 500px de largura. Para testar 360px, use uma página com iframe de 360px.

# Site Porcê

Novo site da Porcê (www.porce.com.br): louças e metais para banheiro e cozinha, do Grupo Webcontinental. Substitui o WordPress atual.

- **Stack:**
  - Astro com páginas 100% estáticas, TypeScript e CSS com variáveis;
  - blog em MDX;
  - admin **Keystatic** em `/keystatic`.
- **Referência aprovada:** `Porce Colecao v2.dc.html`, fora deste repositório.
- **Compra:** na Webcontinental. O site não tem carrinho. Preço, disponibilidade e link de cada produto vêm da API pública da Webcontinental a cada build.
- **Hospedagem:**
  - fase 1: Cloudflare (Worker `porce-staging`, protegido e fora do Google);
  - fase 2: AWS da Webcontinental (S3 + CloudFront + Lambda), ver [infra/aws/README.md](infra/aws/README.md).
- **Rastreamento:** [TRACKING.md](TRACKING.md). A API de Conversões roda no projeto `traqueamento-api-porce` no Cloudflare.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências. Requer Node 22.23 ou mais novo |
| `npm run dev` | Site e admin em http://localhost:4321 (admin em `/keystatic`, salva direto nos arquivos) |
| `npm run build` | Build de staging: preços, redirecionamentos, imagens e `astro build` |
| `npm run build:production` | Build indexável (sitemap, canonical, robots liberado) |
| `npm run sync:precos` | Só atualiza `src/data/precos.json` pela API da Webcontinental |
| `npm run preview` | Build de staging + Worker local em http://localhost:8787 (senha, formulários, `/api/eventos`) |
| `npm run deploy:staging` | Publica no Worker `porce-staging`. Precisa de `npx wrangler login` |
| `npm run build:lambda` | Empacota `/api/*` para a AWS Lambda em `dist-lambda/index.mjs` |

**Publicação automática:** o Workers Builds está ligado ao repositório. Cada commit na `main` (inclusive os feitos pelo admin) roda `npm run build:staging` e `npx wrangler deploy`. Acompanhe em Cloudflare → Workers → porce-staging → Deployments.

**Build diário:** os preços só mudam no build. Agende um build por dia. Na fase 1, use um Cron Trigger ou um GitHub Action que rode `npm run deploy:staging`; na fase 2, o pipeline da TI.

## Estrutura

```
src/data/
  linhas/<slug>.json        linha: ambiente, categoria, nome completo, ficha técnica e CAD
  produtos/<slug>.json      peça: linha, acabamento, código Webcontinental, fotos, descrição,
                            características, especificações, dúvidas frequentes
  precos.json               gerado no build (scripts/sync-vtex.ts): preço, preço "de", disponível, link
  ambientes/, categorias/, lojas/
src/content/blog/*.mdx      posts (<ProdutoCitado id="..."/> mostra o card da peça)
src/content/paginas/        Política de Privacidade (editável no admin)
src/pages/                  /, /[ambiente]/, /linhas/[slug]/, /produtos/[slug]/, /blog/…, /arquitetos/,
                            /contato/, /onde-comprar/, /politica-de-privacidade/, 404
src/scripts/                rastreamento.ts (consentimento e tags), origem.ts (UTM e cliques),
                            formularios.ts, ficha.ts
functions/core/             lógica de /api/contato e /api/eventos, sem dependência de plataforma
functions/cloudflare/       adaptador da fase 1 (Worker)
functions/aws/              adaptador da fase 2 (Lambda + SES)
scripts/                    build, sync-vtex, imagens (avif/webp responsivos), redirects, importar-referencia
infra/aws/                  passo a passo da TI, CloudFront Function, publicação e checklist de troca
redirects.csv               lista de redirecionamentos do site antigo (fonte única)
```

## Admin (Keystatic)

- **Quem edita:** cada editor entra com o próprio login (e-mail) no **Keystatic Cloud**, sem conta GitHub. O plano gratuito tem até 3 editores.
- **Publicação:** ao salvar, o Keystatic grava no GitHub e o deploy automático publica em 1 a 2 minutos.

**Configuração (uma vez)**
1. Em https://keystatic.cloud, crie a equipe e o projeto, conecte o repositório e convide os editores por e-mail.
2. Preencha `KEYSTATIC_CLOUD_PROJECT` em `keystatic.config.ts`, faça commit e push.
3. Deploy automático da fase 1: no Cloudflare, abra Workers → `porce-staging` → Settings → Builds e conecte o repositório. Build: `npm run build:staging`. Deploy: `npx wrangler deploy`.
4. Fase 2: o admin continua no Worker da Cloudflare. Um GitHub Action no push da `main` publica o site na AWS (ver `infra/aws/README.md`).

**Regras de edição**
- **Preço e disponibilidade:** não se editam no admin. Vêm da Webcontinental.
- **Link de compra:** o campo "Link do produto na Webcontinental" é opcional. Vazio, usa o link oficial da API.

## Formulários

`/api/contato` recebe contato, newsletter e cadastro de arquitetos.
- **Proteções:** valida os campos, tem honeypot e limita a 5 envios por IP a cada 10 minutos.
- **Destino:** envia para `CONTACT_TO`.
  - Fase 1: só registra no log (`npx wrangler tail porce-staging`).
  - Fase 2: Amazon SES.
- **Newsletter:** a checkbox começa desmarcada. Marcada, grava `newsletter: true` e chama um adaptador vazio para a futura ferramenta de e-mail marketing (`functions/core/contato.ts`).

**Atenção:** `porce.com.br` não tem MX, SPF nem DMARC, então `criativo@porce.com.br` não recebe e-mail hoje. Defina `CONTACT_TO` com um endereço que funcione até a TI configurar o e-mail do domínio.

## SEO

- **`PUBLIC_SITE_ENV=staging`:**
  - `noindex, nofollow` em todas as páginas;
  - `robots.txt` com `Disallow: /`;
  - `X-Robots-Tag` no Worker;
  - sem sitemap.
- **`production`:** `sitemap-index.xml`, `canonical`, Open Graph e os schemas `Organization`, `Product` (com oferta da Webcontinental), `Article`, `BreadcrumbList` e `FAQPage`.
- **Redirecionamentos:** a fonte é o `redirects.csv`. O `scripts/redirects.mjs` gera `public/_redirects`, o mapa do Worker e o mapa da CloudFront Function. O WordPress antigo só tinha a home e duas páginas de exemplo.

## Qualidade (medido em 26/11/2026)

- **Lighthouse no celular:** Performance de 96 a 99, Acessibilidade 100, Boas práticas 100 e SEO 100. As páginas testadas foram Home, linha, ficha, artigo e contato.
- **Layout:** de 360 px em diante sem rolagem lateral.
- **Imagens:** avif e webp com `srcset`, dimensões definidas e `lazy` abaixo da primeira tela.

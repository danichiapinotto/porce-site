# Site Porcê

Site institucional da Porcê (porce.com.br): louças e metais para banheiros, cozinhas e lavanderias, do Grupo Webcontinental.

- **Stack:** Astro (páginas estáticas) + TypeScript + CSS com variáveis. Blog em MDX.
- **Admin:** Keystatic em `/keystatic` (produtos, linhas, ambientes, acabamentos, lojas, posts e categorias).
- **Hospedagem:** Cloudflare Workers + Static Assets. Repositório: `github.com/danichiapinotto/porce-site` (provisório; depois transferir para a organização do Grupo Webcontinental).
- **Fase atual:** aprovação interna, protegida por senha e fora do Google.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências (uma vez). Requer Node 22.23+ |
| `npm run dev` | Site + admin em http://localhost:4321 (admin em `/keystatic`, salva direto nos arquivos). Formulários e senha não rodam aqui. |
| `npm run preview` | Build de staging + Worker local em http://localhost:8787 (testa senha, formulários e cabeçalhos) |
| `npm run deploy:staging` | Publica em `porce-staging.danichiapinotto.workers.dev` |
| `npm run deploy:production` | Publica o worker `porce` de produção (ver checklist) |

Primeira vez: `npx wrangler login`.

## Começar em outro computador

1. Instale o **Node 22** (nodejs.org, versão LTS), o **Git** e o **GitHub CLI** (cli.github.com).
2. No terminal (no VS Code: **Terminal → New Terminal**):
   ```bash
   gh auth login
   gh repo clone danichiapinotto/porce-site Porcê
   cd Porcê
   npm install
   npm run dev
   ```
3. Abra http://localhost:4321 (site) e http://localhost:4321/keystatic (admin).
4. Para publicar no staging: `npx wrangler login` (uma vez) e `npm run deploy:staging`.
5. Sincronize os computadores com `git pull` ao começar e `git push` ao terminar.

Confira a versão do Node com `node -v`: precisa ser 22.23 ou maior. A senha do staging não fica no repositório.

## Admin (Keystatic)

### No ar (Keystatic Cloud)

Quem edita entra em `https://<site>/keystatic` (passa pela senha do staging) e faz login com o e-mail no Keystatic Cloud. Ao **Salvar**, o Keystatic grava a alteração no GitHub (branch `main`), e o Cloudflare Workers Builds refaz e publica o site em 1 a 2 minutos.

Configuração (uma vez):

1. **Keystatic Cloud:** em https://keystatic.cloud, entre com o GitHub, crie uma equipe e um projeto, e conecte o repositório `danichiapinotto/porce-site`. Convide os editores por e-mail (até 3 no plano gratuito).
2. Em `keystatic.config.ts`, preencha `KEYSTATIC_CLOUD_PROJECT = 'equipe/projeto'`, faça commit e push.
3. **Deploy automático:** no painel Cloudflare, em **Workers & Pages → porce-staging → Settings → Builds → Connect**, escolha o GitHub e o repositório `porce-site`, branch `main`, com:
   - Build command: `npm run build:staging`
   - Deploy command: `npx wrangler deploy`

Enquanto `KEYSTATIC_CLOUD_PROJECT` estiver vazio, o admin só salva no `npm run dev` (modo local).

### No computador (modo local)

`npm run dev` → http://localhost:4321/keystatic. As alterações vão direto para os arquivos. Depois, `git commit` e `git push` (com o deploy automático ligado) ou `npm run deploy:staging`.

## Onde fica cada conteúdo

```
src/data/
  produtos/<id>.json        peças: linha, ambiente, fotos por acabamento, links de compra
  linhas/<slug>.json        linhas: descrição, imagem, acabamentos, ficha técnica, bloco CAD
  ambientes/<slug>.json     Banheiro, Cozinha, Lavanderia
  acabamentos/<slug>.json   Cromado, Preto fosco, Dourado escovado (cor da amostra)
  lojas/<slug>.json         Webcontinental + marketplaces (logo e link da vitrine)
  categorias/<slug>.json    categorias do blog
src/content/blog/<slug>.mdx posts
public/img/<tipo>/<slug>/   imagens enviadas pelo admin (webp de preferência)
public/docs/<slug>/         fichas técnicas (PDF) e blocos CAD (DWG)
```

O nome do arquivo é o ID/endereço. Exemplo: `linhas/imperius.json` vira `/linhas/imperius/`. O campo **Ordem** define a sequência no site (o menor aparece primeiro).

Código: `src/components/` (interface), `src/pages/` (rotas), `src/lib/` (regras de compra/UTM, SEO, leitura dos dados), `src/styles/tokens.css` (cores e fontes), `worker/index.ts` (senha, `noindex`, formulários). A referência aprovada fica em `_referencia/`.

### Regra do botão de compra (automática)

1. Com o **link do produto na Webcontinental** preenchido, o botão principal é "Comprar na Webcontinental ↗".
2. Sem ele, o primeiro marketplace com link de produto vira o principal ("Comprar no Mercado Livre ↗").
3. Sem nenhum link de produto, o botão leva à vitrine Porcê na Webcontinental (cadastro da loja).
4. Em "Também em", um marketplace sem link de produto aponta para a vitrine Porcê daquela loja.

Todo link externo abre em nova aba com `rel="noopener"` e UTM `utm_source=porce&utm_medium=site&utm_campaign=<pagina>`.

### Posts

No admin, em **Posts → Adicionar**. Cada título de seção ("Heading 2") entra no índice lateral. Para citar uma peça, use **+ → Produto citado** e escolha o produto. Marque **Rascunho** para não publicar. O post mais recente vira o "Destaque" do blog, e os 3 mais recentes aparecem na Home.

## Conteúdo provisório

Itens com **Conteúdo provisório** marcado exibem o selo magenta no site. Ainda falta:

- O texto de 6 dos 7 posts (só o de acabamentos é final).
- A Política de Privacidade e o texto do cadastro de arquitetos (`src/pages/`).
- Fotos das linhas e dos produtos: as atuais têm cerca de 200 px. O ideal é ter pelo menos 1200 px de largura.
- Fichas técnicas (PDFs de exemplo) e blocos CAD.
- Links das lojas: todas apontam para a vitrine da Webcontinental.

## Proteção e buscadores (staging)

Com `PUBLIC_SITE_ENV=staging`, o site sai com `noindex` nas páginas, `robots.txt` com `Disallow: /`, cabeçalho `X-Robots-Tag` e nenhum sitemap. O admin `/keystatic` nunca é indexado.

**Senha (Basic Auth):** ativa quando os secrets existem.

```bash
npx wrangler secret put BASIC_AUTH_USER
npx wrangler secret put BASIC_AUTH_PASS
npx wrangler secret delete BASIC_AUTH_USER   # desativa
```

Para testar localmente, copie `.dev.vars.example` para `.dev.vars` e rode `npm run preview`.

**Alternativa: Cloudflare Access (login por e-mail).** Em Zero Trust, vá em **Access → Applications → Self-hosted**, domínio `porce-staging.danichiapinotto.workers.dev`, política **Allow** com o e-mail de cada aprovador e **One-time PIN** habilitado. Nesse caso, apague os secrets de Basic Auth.

## Formulários

Contato, newsletter e cadastro de arquitetos enviam para `POST /api/contato/` no Worker. Por enquanto **só registram no log** (`npx wrangler tail porce-staging`). Há um TODO em `worker/index.ts` para integrar o envio de e-mail (Resend, SendGrid ou Email Routing).

## Checklist para ir a produção

1. Revisar e remover o conteúdo provisório.
2. Preencher os links de produto e de vitrine das lojas.
3. Integrar o envio de e-mail dos formulários.
4. Transferir o repositório para a organização da empresa (GitHub → Settings → Transfer) e reconectar o Keystatic Cloud e o Workers Builds.
5. Em `wrangler.toml` → `[env.production]`, configurar `routes` para `porce.com.br` (domínio na mesma conta Cloudflare).
6. `npm run deploy:production`. Isso gera o build com `PUBLIC_SITE_ENV=production`, sem `noindex`, com `robots.txt` liberado e `sitemap-index.xml`. No Workers Builds, crie um segundo worker (`porce`) com build `npm run build:production`.
7. Garantir que produção **não** tenha os secrets de Basic Auth (o admin `/keystatic` continua protegido pelo login do Keystatic Cloud).
8. Redirecionar as URLs antigas do WordPress, se houver.
9. Google Search Console: adicionar `porce.com.br` (verificação por DNS) e enviar `https://www.porce.com.br/sitemap-index.xml`.
10. Validar no Rich Results Test (Article nos posts, Product nas linhas) e rodar o Lighthouse.

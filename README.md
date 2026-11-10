# Site Porcê

Site institucional da Porcê (porce.com.br): louças e metais para banheiros, cozinhas e lavanderias, do Grupo Webcontinental.

- **Stack:** Astro (estático) + TypeScript + CSS com variáveis. Blog em MDX (Content Collections).
- **Hospedagem:** Cloudflare Workers com Static Assets (`wrangler`).
- **Fase atual:** aprovação interna. O site fica fora do Google e pode ser protegido por senha.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências (uma vez) |
| `npm run dev` | Servidor local em http://localhost:4321 com recarga automática. **Os formulários não funcionam aqui**: o endpoint só existe no Worker. |
| `npm run preview` | Build de staging + Worker local (`wrangler dev`) em http://localhost:8787. Use para testar formulários, senha e cabeçalhos. |
| `npm run build` | Gera o site em `dist/` (staging, a menos que `PUBLIC_SITE_ENV=production`) |
| `npm run deploy:staging` | Build de staging e publica em `porce-staging.<sua-conta>.workers.dev` |
| `npm run deploy:production` | Build de produção e publica o worker `porce` (ver checklist abaixo) |

Primeira vez: `npx wrangler login` para conectar sua conta Cloudflare.

## Estrutura

```
src/
  data/                 conteúdo editável em JSON
    linhas.json         linhas (Maximus, Abstratus, Imperius, Supremus)
    produtos.json       peças, links de compra
    ambientes.json      Banheiro, Cozinha, Lavanderia
    acabamentos.json    Cromado, Preto fosco, Dourado escovado (cor da amostra)
    lojas.json          Webcontinental + marketplaces (logo e link da vitrine)
    categorias.json     categorias do blog
  content/blog/         posts em .mdx
  components/           peças de interface (Header, ProdutoCard, CtaCompra...)
  layouts/Base.astro    <head> com SEO, Open Graph, noindex de staging
  lib/                  regras (links de compra/UTM, SEO, leitura dos dados)
  pages/                rotas (a URL é o caminho do arquivo)
  styles/tokens.css     cores, raios e fontes da marca
public/
  img/                  imagens (linhas, marca, lojas)
  docs/                 fichas técnicas (PDF) e blocos CAD (DWG)
  fonts/                Inter e Geist Mono (self-hosted)
worker/index.ts         senha (Basic Auth), X-Robots-Tag e /api/contato
_referencia/            layout aprovado (Porce Redesign v2.dc.html), não vai para o site
```

## Como editar produtos

Edite `src/data/produtos.json`. Cada peça:

```json
{
  "id": "imp-misturador-bica-alta",
  "nome": "Misturador bica alta",
  "linha": "imperius",
  "ambiente": "banheiro",
  "imagens": { "cromado": "/img/produtos/imp-misturador-cromado.webp", "preto-fosco": "/img/produtos/imp-misturador-preto.webp" },
  "webcontinentalUrl": "https://www.webcontinental.com.br/...",
  "marketplaces": [{ "loja": "Mercado Livre", "url": "https://..." }],
  "provisorio": false
}
```

- `id`: único, sem acentos nem espaços. É usado no blog (`<ProdutoCitado id="..." />`).
- `linha` e `ambiente`: o `slug` de `linhas.json` e `ambientes.json`.
- `imagens`: uma foto por acabamento (chaves de `acabamentos.json`). Na página da linha, o seletor de acabamento troca a foto quando ela existe. Coloque as fotos em `public/img/` em **webp**.
- `marketplaces[].loja`: precisa ser igual ao `nome` em `lojas.json`.

### Regra do botão de compra (automática)

1. Com `webcontinentalUrl` preenchido, o botão principal é **"Comprar na Webcontinental ↗"** e abre a página do produto.
2. Sem ele, o **primeiro marketplace com URL** vira o botão principal ("Comprar no Mercado Livre ↗").
3. Sem nenhuma URL de produto, o botão leva à vitrine Porcê na Webcontinental (`url` em `lojas.json`).
4. Em "Também em", um marketplace sem `url` de produto aponta para a vitrine da loja em `lojas.json`.

Todo link externo recebe `rel="noopener"`, abre em nova aba e leva UTM: `utm_source=porce&utm_medium=site&utm_campaign=<pagina>`.

### Linhas, lojas e acabamentos

- `linhas.json`: `descricao`, `imagem`, `imagens` (foto da linha por acabamento, opcional), `fichaTecnica` (PDF em `public/docs/`) e `blocoCad` (DWG em `public/docs/`). Com `blocoCad` vazio, aparece "Bloco CAD em breve".
- `lojas.json`: `url` é a vitrine Porcê em cada loja. **Hoje todas apontam para a busca Porcê na Webcontinental (provisório).** Troque pela vitrine de cada marketplace quando houver.

## Como escrever posts

Crie um arquivo em `src/content/blog/`. O nome do arquivo vira a URL (`/blog/nome-do-arquivo/`).

```mdx
---
titulo: 'Título do artigo'
linhaFina: 'Resumo de uma ou duas frases (aparece nos cards e no Google).'
categoria: guias-de-escolha   # slug de categorias.json
data: 2026-11-20
capa: /img/blog/minha-capa.webp
capaAlt: 'Descrição da imagem'
leitura: '5 min'
tags: ['Torneiras', 'Cozinha']
provisorio: false
rascunho: false               # true = não publica
---

Texto de abertura.

## Primeira seção          ← cada "##" entra no índice lateral

Texto...

<ProdutoCitado id="imp-misturador-bica-alta" />
```

O post mais recente é o "Destaque" do blog, e os 3 mais recentes aparecem na Home.

## Conteúdo provisório

Tudo que ainda não é definitivo está marcado com `"provisorio": true` (JSON) ou `provisorio: true` (posts). Com essa marcação aparece o selo magenta **"Conteúdo provisório"**. Para oficializar:

1. Substitua textos, fotos e links.
2. Mude para `false`.
3. Procure "Texto provisório" no projeto (`grep -rn "provisório" src`) para achar o que ainda falta:
   - 6 dos 7 posts (só o de acabamentos tem texto final).
   - Política de Privacidade (`src/pages/politica-de-privacidade.astro`).
   - Texto do cadastro de arquitetos (`src/pages/arquitetos.astro`).
   - Fotos das linhas: as atuais têm só cerca de 200 px e ficam desfocadas em tamanho grande. O ideal é ter pelo menos 1200 px de largura.
   - Fichas técnicas (`public/docs/*.pdf` são PDFs de exemplo) e blocos CAD.

## Fase de aprovação: proteção e buscadores

Com `PUBLIC_SITE_ENV=staging` (padrão), o site sai com:

- `<meta name="robots" content="noindex, nofollow">` em todas as páginas;
- `robots.txt` com `Disallow: /`;
- cabeçalho `X-Robots-Tag: noindex, nofollow` (aplicado pelo Worker);
- nenhum `sitemap.xml`.

### Opção A: senha simples (Basic Auth), já implementada

O navegador pede usuário e senha. Para ativar no staging:

```bash
npx wrangler secret put BASIC_AUTH_USER   # ex.: porce
npx wrangler secret put BASIC_AUTH_PASS   # uma senha forte
```

Para desativar: `npx wrangler secret delete BASIC_AUTH_USER`. Sem os secrets, o site fica aberto, mas continua fora do Google.
Para testar localmente, copie `.dev.vars.example` para `.dev.vars` e rode `npm run preview`.

### Opção B: Cloudflare Access (login por e-mail)

Cada aprovador digita o próprio e-mail e recebe um código. É gratuito até 50 usuários e não exige código no projeto.

1. No painel Cloudflare, abra **Zero Trust** (na primeira vez, escolha um nome de equipe e o plano **Free**).
2. **Access → Applications → Add an application → Self-hosted**.
3. Nome: `Porcê staging`. Domínio: `porce-staging.<sua-conta>.workers.dev`.
4. Em **Policies**, crie a política "Aprovadores", ação **Allow**, regra **Emails** com o e-mail de cada aprovador (ou **Emails ending in** `@webcontinental.com.br`).
5. Em **Authentication**, deixe **One-time PIN** habilitado.
6. Salve. A partir daí, quem abrir a URL recebe um código por e-mail para entrar.

Usando o Access, não precisa cadastrar os secrets de Basic Auth.

## Formulários

Contato, newsletter e cadastro de arquitetos enviam para `POST /api/contato/` (no Worker). Por enquanto **só registram no log**:

```bash
npx wrangler tail porce-staging    # mostra os envios em tempo real
```

TODO em `worker/index.ts`: integrar envio de e-mail (Resend, SendGrid ou Cloudflare Email Routing) e/ou gravar em D1.

## Checklist para ir a produção

1. Revisar e remover todo o conteúdo provisório (seção acima).
2. Trocar as URLs das lojas em `lojas.json` e preencher `webcontinentalUrl` dos produtos.
3. Integrar o envio de e-mail dos formulários.
4. Em `wrangler.toml`, no bloco `[env.production]`, descomentar e ajustar `routes` para o domínio `porce.com.br` (o domínio precisa estar na mesma conta Cloudflare).
5. `npm run deploy:production`. Isso gera o build com `PUBLIC_SITE_ENV=production`, que:
   - remove o `noindex` das páginas e o `X-Robots-Tag`;
   - publica `robots.txt` liberado, apontando para o sitemap;
   - gera `sitemap-index.xml`.
6. Garantir que o worker de produção **não** tenha os secrets de Basic Auth e não esteja sob Cloudflare Access.
7. Configurar redirecionamentos das URLs antigas do WordPress, se houver.
8. **Google Search Console:** adicionar a propriedade `porce.com.br` (verificação por DNS na Cloudflare) e enviar `https://www.porce.com.br/sitemap-index.xml`.
9. Testar as páginas no Rich Results Test (Article nos posts, Product nas linhas) e rodar o Lighthouse.

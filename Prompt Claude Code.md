# Prompt para Claude Code: Site Porcê (fase de aprovação)

Copie tudo abaixo da linha e cole no Claude Code. Coloque na mesma pasta o arquivo `Porce Redesign v2.dc.html` e a pasta `assets/` (logo), baixados deste projeto.

---

## Contexto

Você vai construir o novo site da **Porcê** (porce.com.br), marca de louças e metais para banheiros, cozinhas e lavanderias do Grupo Webcontinental. O objetivo é posicionar a Porcê como marca de inovação em design no segmento de casa, construção e acabamento.

- **Público principal:** consumidor final que está reformando (B2C).
- **Público complementar:** arquitetos e designers de interiores. Eles recebem só informação técnica (fichas e blocos CAD), sem fluxo comercial próprio.
- **Fase atual:** aprovação interna. O site deve ficar no ar na minha conta Cloudflare, **protegido e fora dos buscadores**.

O arquivo `Porce Redesign v2.dc.html` é a referência visual e de conteúdo aprovada. Abra no navegador e use a barra "Proposta Porcê" no topo para ver todas as telas. Reproduza layout, hierarquia, espaçamentos e textos fielmente. Não copie o código dele: reimplemente na stack abaixo.

## Stack

- **Astro** (saída estática), TypeScript, CSS com variáveis. Sem framework de UI pesado.
- **Blog em Markdown/MDX** com Content Collections do Astro.
- **Produtos e linhas em arquivos de dados** (`src/data/*.json`), para trocar o conteúdo provisório sem mexer em layout.
- **Deploy:** Cloudflare Workers com Static Assets via `wrangler`. Se eu preferir Pages, adapte.
- Fonte: Inter (self-hosted, woff2). Números técnicos podem usar Geist Mono.

## Identidade visual

Tokens em `src/styles/tokens.css`:

```
--azul: #004A90;          /* cor principal, header, footer, seções escuras, botões */
--azul-hover: #003A72;
--magenta: #E8004F;       /* destaque pontual: palavra no hero, selos */
--magenta-texto: #D10049; /* magenta para texto pequeno sobre claro (contraste) */
--fundo: #F4F5F7;
--superficie: #FFFFFF;
--borda: #E1E5EB;
--borda-forte: #C7D3E2;
--texto: #0E1B2C;
--texto-suave: #5A6677;
--texto-sobre-azul: #FFFFFF;
--texto-suave-sobre-azul: #C9D8EA;
--raio-lg: 12px; --raio-2xl: 16px; --raio-3xl: 24px;
```

- Fundo misto: seções claras alternando com blocos azuis (manifesto, hero da linha, artigo em destaque, header e footer).
- Logo: `assets/porce-logo.png` (branco sobre azul `#004A90`). Usar só sobre fundo azul. Deixe preparado para trocar por SVG.
- Sem zigue-zague e sem gradientes chamativos. Magenta com moderação.
- Títulos em Inter 800 com tracking negativo; corpo em Inter 400/500, 16–17px.
- Botões: primário azul com texto branco, outline azul, ghost. Altura mínima de 44px.

## Páginas

1. **Home** `/`
   - Hero: eyebrow "Design + Usabilidade", título "Aqui, nós criamos para você." ("para você." em magenta), texto e botões "Explorar linhas" e "Onde comprar".
   - Faixa de ambientes: Banheiro, Cozinha, Lavanderia.
   - Linhas: Maximus, Abstratus, Imperius, Supremus.
   - Manifesto (azul): "Detalhes que fazem toda a diferença."
   - Últimos 3 posts do blog.
   - Onde comprar: Webcontinental em destaque e depois os marketplaces.
   - Faixa discreta "Para arquitetos e designers".
   - Contato: formulário em uma etapa, e-mail e WhatsApp.
2. **Linha** `/linhas/[slug]`
   - Hero azul com selo "Conteúdo provisório" enquanto `provisorio: true`.
   - Seletor de acabamento (Cromado, Preto fosco, Dourado escovado) que troca imagem e rótulo quando houver foto por acabamento.
   - Grid de peças, link para a ficha técnica em PDF e "Outras linhas".
3. **Ambiente** `/ambientes/[slug]`: lista de produtos filtrada por ambiente.
4. **Onde comprar** `/onde-comprar`
   - Filtros por ambiente e linha que atualizam a URL (`?ambiente=cozinha&linha=imperius`).
   - Lista de produtos e grade de lojas com a Webcontinental em primeiro.
5. **Blog** `/blog`
   - Categorias: Tendências, Guias de escolha, Acabamentos, Instalação e manutenção, Projetos, Bastidores.
   - Post em destaque, grid de posts, newsletter e página por categoria `/blog/categoria/[slug]`.
6. **Artigo** `/blog/[slug]`
   - Breadcrumb, título, linha fina e capa.
   - Índice lateral fixo, gerado dos H2.
   - Componente MDX `<ProdutoCitado id="..." />`.
   - Tags e "Continue lendo".
7. **Para arquitetos** `/arquitetos`: fichas técnicas e blocos CAD por linha, além de cadastro simples.
8. **Política de Privacidade** e **404**.

Header fixo azul: logo, Linhas, Ambientes, Blog, Para arquitetos e o botão "Onde comprar". Menu mobile em drawer.

## Regras de CTA (obrigatório)

- **CTAs gerais levam sempre para uma categoria:** página de linha, de ambiente ou Onde comprar com filtro. Nunca para um marketplace genérico, nunca `#`.
- **Em produto específico:**
  - O botão principal é **"Comprar na Webcontinental ↗"** e abre `produto.webcontinentalUrl` em nova aba.
  - Abaixo dele, "Também em" lista os marketplaces de `produto.marketplaces` como links secundários.
  - Se `webcontinentalUrl` estiver vazio, o primeiro marketplace vira o principal.
- Todos os links externos têm `rel="noopener"` e UTM: `utm_source=porce&utm_medium=site&utm_campaign=<pagina>`.

## Modelo de dados

`src/data/linhas.json`
```json
[{ "slug": "imperius", "nome": "Imperius", "descricao": "...", "imagem": "/img/linhas/imperius.webp",
   "acabamentos": ["cromado","preto-fosco","dourado-escovado"], "fichaTecnica": "/docs/imperius.pdf",
   "blocoCad": "/docs/imperius.dwg", "provisorio": true }]
```

`src/data/produtos.json`
```json
[{ "id": "imp-misturador-bica-alta", "nome": "Misturador bica alta", "linha": "imperius",
   "ambiente": "banheiro", "imagens": { "cromado": "/img/...", "preto-fosco": "/img/..." },
   "webcontinentalUrl": "", "marketplaces": [{ "loja": "Mercado Livre", "url": "" }],
   "provisorio": true }]
```

Use como conteúdo inicial os 12 produtos de exemplo e os 7 posts que estão no arquivo de referência, todos marcados como provisórios. As imagens atuais estão em `https://www.porce.com.br/wp-content/uploads/2025/05/` (`porce-maximus.webp`, `porce-abstratus.webp`, `porce-imperius.webp`, `porce-supremus.webp`, `porce-produto-ambientado.webp`, `porce-criamos-para-voce.webp` e os logos das lojas). Baixe para `public/img/` em vez de linkar o site antigo.

## Fase de aprovação: proteção e SEO

- **Manter fora do Google nesta fase:**
  - `<meta name="robots" content="noindex, nofollow">` em todas as páginas.
  - `robots.txt` com `Disallow: /`.
  - Header `X-Robots-Tag: noindex`.
- Controle tudo por uma variável `PUBLIC_SITE_ENV=staging|production`. Em `production`, remover os bloqueios e gerar `sitemap.xml`.
- **Proteger o acesso:** documente como ativar o **Cloudflare Access** (Zero Trust, gratuito até 50 usuários) liberando os e-mails dos aprovadores. Se eu não quiser Access, implemente um Basic Auth simples no Worker com usuário e senha em secrets (`wrangler secret put`).
- Já deixe pronto para o lançamento: títulos e descriptions por página, Open Graph, `Article` schema nos posts, `Product` schema nas peças e URLs amigáveis em português.

## Qualidade

- Responsivo a partir de 360px. Nada de layout fixo.
- Acessibilidade: contraste AA, foco visível, `alt` em imagens, navegação por teclado no menu e nos filtros.
- Lighthouse acima de 90 em Performance, Acessibilidade e Boas Práticas. Imagens em webp com `loading="lazy"` e dimensões definidas.
- O formulário de contato envia para um endpoint do Worker. Por enquanto, apenas registra no log e responde com sucesso. Deixe um TODO para integrar e-mail depois.

## Deploy

1. Configure `wrangler.toml` com nome `porce-staging` e static assets apontando para `dist/`.
2. Scripts: `npm run dev`, `npm run build`, `npm run deploy:staging`.
3. Rode `npx wrangler login` e faça o deploy. A URL final fica em `porce-staging.<minha-conta>.workers.dev`.
4. Escreva um `README.md` explicando: como editar produtos e posts, como trocar o conteúdo provisório, como ativar o Access e o checklist para ir a produção (domínio porce.com.br, remover noindex, sitemap, Search Console).

## Forma de trabalho

- Comece mostrando a estrutura de pastas e o plano. Depois implemente página por página, começando pela Home.
- Ao terminar cada página, rode o build e compare com o arquivo de referência.
- Não invente textos novos de marketing: use os do arquivo de referência. Onde faltar conteúdo, deixe marcado como provisório.
- Me pergunte antes de adicionar seções ou dependências que não estão aqui.

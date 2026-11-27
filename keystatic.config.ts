/**
 * Admin do site (Keystatic): http://localhost:4321/keystatic em desenvolvimento
 * e https://<site>/keystatic no ar. Edita os arquivos em src/data e src/content.
 *
 * Preço e disponibilidade NÃO ficam aqui: vêm da Webcontinental no build (scripts/sync-vtex.ts → src/data/precos.json).
 */
import { config, collection, singleton, fields } from '@keystatic/core';
import { block } from '@keystatic/core/content-components';

/** Projeto no Keystatic Cloud (equipe/projeto). Preencha depois de criar em https://keystatic.cloud */
export const KEYSTATIC_CLOUD_PROJECT = 'porce/porce-site';

const usarCloud = import.meta.env.PROD && KEYSTATIC_CLOUD_PROJECT !== '';

const provisorio = fields.checkbox({
  label: 'Conteúdo provisório',
  description: 'Mostra o selo "Provisório" no site de aprovação. Desmarque quando o conteúdo for final.',
  defaultValue: false,
});
const ordem = fields.integer({ label: 'Ordem', description: 'Menor aparece primeiro.', defaultValue: 100 });

export default config({
  storage: usarCloud ? { kind: 'cloud' } : { kind: 'local' },
  ...(usarCloud ? { cloud: { project: KEYSTATIC_CLOUD_PROJECT } } : {}),
  locale: 'pt-BR',
  ui: {
    brand: { name: 'Porcê' },
    navigation: {
      Catálogo: ['linhas', 'produtos', 'ambientes'],
      Lojas: ['lojas'],
      Blog: ['blog', 'categorias'],
      Páginas: ['politica'],
    },
  },

  collections: {
    linhas: collection({
      label: 'Linhas',
      path: 'src/data/linhas/*',
      format: { data: 'json' },
      slugField: 'nome',
      columns: ['ambiente', 'categoria'],
      schema: {
        nome: fields.slug({ name: { label: 'Nome da linha' }, slug: { label: 'Endereço (URL)', description: '/linhas/<endereço>/. Não altere depois de publicado.' } }),
        ambiente: fields.relationship({ label: 'Ambiente', collection: 'ambientes', validation: { isRequired: true } }),
        categoria: fields.text({ label: 'Categoria', description: 'Ex.: Torneira monocomando gourmet' }),
        nomeCompleto: fields.text({ label: 'Nome completo da peça', description: 'Base do nome na ficha. O acabamento é somado ao final. Ex.: Torneira de Cozinha Monocomando Gourmet Hestia' }),
        fichaTecnica: fields.file({ label: 'Ficha técnica (PDF)', description: 'Opcional. Sem arquivo, usa DOCS_BASE_URL/<linha>-ficha-tecnica.pdf ou mostra "em breve".', directory: 'public/docs', publicPath: '/docs/' }),
        blocoCad: fields.file({ label: 'Bloco CAD (DWG)', description: 'Opcional. Mesma regra da ficha técnica.', directory: 'public/docs', publicPath: '/docs/' }),
        provisorio,
        ordem,
      },
    }),

    produtos: collection({
      label: 'Produtos',
      path: 'src/data/produtos/*',
      format: { data: 'json' },
      slugField: 'nome',
      columns: ['linha', 'modelo'],
      schema: {
        nome: fields.slug({ name: { label: 'Nome curto', description: 'Linha + acabamento. Ex.: Hestia Preta' }, slug: { label: 'Endereço (URL)', description: '/produtos/<endereço>/. Não altere depois de publicado.' } }),
        nomeCompleto: fields.text({ label: 'Nome completo', description: 'Título da ficha. Ex.: Torneira de Cozinha Monocomando Gourmet Hestia Preta' }),
        linha: fields.relationship({ label: 'Linha', collection: 'linhas', validation: { isRequired: true } }),
        acabamento: fields.text({ label: 'Acabamento', description: 'Vazio = "Padrão". A cor da amostra vem do nome (preto, cromado, cinza, inox, dourado, mármore…).' }),
        modelo: fields.text({ label: 'Código do modelo', description: 'Ex.: PTM35SS50A-PT' }),
        codigoWebcontinental: fields.text({ label: 'Código Webcontinental (SKU)', description: 'Ex.: TO1360010200201122. Usado para buscar preço e disponibilidade.', validation: { isRequired: true } }),
        imagem: fields.image({ label: 'Foto principal (fundo claro, mín. 800 px)', directory: 'public/img/produtos', publicPath: '/img/produtos/' }),
        cenas: fields.array(fields.image({ label: 'Foto', directory: 'public/img/produtos', publicPath: '/img/produtos/' }), { label: 'Fotos ambientadas', itemLabel: (p) => p.value?.filename ?? 'Foto' }),
        descricao: fields.array(fields.text({ label: 'Parágrafo', multiline: true }), { label: 'Descrição', itemLabel: (p) => p.value.slice(0, 60) }),
        caracteristicas: fields.array(
          fields.object({ titulo: fields.text({ label: 'Título' }), texto: fields.text({ label: 'Texto', multiline: true }) }),
          { label: 'Principais características', itemLabel: (p) => p.fields.titulo.value || p.fields.texto.value.slice(0, 50) },
        ),
        especificacoes: fields.array(
          fields.object({ nome: fields.text({ label: 'Especificação' }), valor: fields.text({ label: 'Valor' }) }),
          { label: 'Especificações técnicas', itemLabel: (p) => `${p.fields.nome.value}: ${p.fields.valor.value}` },
        ),
        perguntas: fields.array(
          fields.object({ pergunta: fields.text({ label: 'Pergunta' }), resposta: fields.text({ label: 'Resposta', multiline: true }) }),
          { label: 'Dúvidas frequentes', itemLabel: (p) => p.fields.pergunta.value },
        ),
        webcontinentalUrl: fields.url({ label: 'Link do produto na Webcontinental', description: 'Botão principal "Comprar na Webcontinental ↗".' }),
        marketplaces: fields.array(
          fields.object({
            loja: fields.relationship({ label: 'Loja', collection: 'lojas', validation: { isRequired: true } }),
            url: fields.url({ label: 'Link do produto nesta loja' }),
          }),
          { label: 'Também em (links secundários)', itemLabel: (p) => p.fields.loja.value ?? 'Loja' },
        ),
        provisorio,
        ordem,
      },
    }),

    ambientes: collection({
      label: 'Ambientes',
      path: 'src/data/ambientes/*',
      format: { data: 'json' },
      slugField: 'nome',
      schema: {
        nome: fields.slug({ name: { label: 'Nome' }, slug: { label: 'Endereço (URL)', description: '/<endereço>/ (ex.: /banheiro/)' } }),
        ordem,
      },
    }),

    lojas: collection({
      label: 'Lojas',
      path: 'src/data/lojas/*',
      format: { data: 'json' },
      slugField: 'nome',
      schema: {
        nome: fields.slug({ name: { label: 'Nome da loja' } }),
        preposicao: fields.select({
          label: 'Preposição no botão',
          description: '"Comprar na Magalu" / "Comprar no Mercado Livre"',
          options: [{ label: 'na', value: 'na' }, { label: 'no', value: 'no' }],
          defaultValue: 'na',
        }),
        logo: fields.image({ label: 'Logo', directory: 'public/img/lojas', publicPath: '/img/lojas/', validation: { isRequired: true } }),
        largura: fields.integer({ label: 'Largura do logo (px)', defaultValue: 160 }),
        altura: fields.integer({ label: 'Altura do logo (px)', defaultValue: 60 }),
        url: fields.url({ label: 'Link da vitrine Porcê nesta loja' }),
        lojaDoGrupo: fields.checkbox({ label: 'Loja do grupo (Webcontinental)', description: 'Destino padrão do botão de compra.' }),
        provisorio,
        ordem,
      },
    }),

    categorias: collection({
      label: 'Categorias do blog',
      path: 'src/data/categorias/*',
      format: { data: 'json' },
      slugField: 'nome',
      schema: {
        nome: fields.slug({ name: { label: 'Nome' }, slug: { label: 'Endereço (URL)', description: '/blog/categoria/<endereço>/' } }),
        ordem,
      },
    }),

    blog: collection({
      label: 'Posts',
      path: 'src/content/blog/*',
      format: { contentField: 'conteudo' },
      slugField: 'titulo',
      entryLayout: 'content',
      columns: ['categoria', 'data'],
      schema: {
        titulo: fields.slug({ name: { label: 'Título' }, slug: { label: 'Endereço (URL)', description: '/blog/<endereço>/' } }),
        linhaFina: fields.text({ label: 'Linha fina', description: 'Resumo de 1 a 2 frases. Aparece nos cards e no Google.', multiline: true, validation: { isRequired: true } }),
        categoria: fields.relationship({ label: 'Categoria', collection: 'categorias', validation: { isRequired: true } }),
        data: fields.date({ label: 'Data de publicação', defaultValue: { kind: 'today' }, validation: { isRequired: true } }),
        capa: fields.image({ label: 'Capa', directory: 'public/img/blog', publicPath: '/img/blog/', validation: { isRequired: true } }),
        capaAlt: fields.text({ label: 'Descrição da capa (acessibilidade)' }),
        leitura: fields.text({ label: 'Tempo de leitura', defaultValue: '5 min' }),
        tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags', itemLabel: (p) => p.value }),
        produtoPrincipal: fields.relationship({ label: 'Produto principal', description: 'Liga o post às fichas ("No blog").', collection: 'produtos' }),
        situacao: fields.select({
          label: 'Situação do texto',
          description: 'Rascunho e Pauta mostram um aviso no topo do artigo.',
          options: [
            { label: 'Publicado', value: 'publicado' },
            { label: 'Rascunho para revisão', value: 'rascunho' },
            { label: 'Pauta em aberto', value: 'pauta' },
          ],
          defaultValue: 'publicado',
        }),
        provisorio,
        rascunho: fields.checkbox({ label: 'Esconder do site', description: 'Posts escondidos não aparecem no site.', defaultValue: false }),
        conteudo: fields.mdx({
          label: 'Texto',
          extension: 'mdx',
          options: { image: false },
          components: {
            ProdutoCitado: block({
              label: 'Produto citado',
              description: 'Card do produto com o botão de compra.',
              schema: { id: fields.relationship({ label: 'Produto', collection: 'produtos', validation: { isRequired: true } }) },
            }),
          },
        }),
      },
    }),
  },

  singletons: {
    politica: singleton({
      label: 'Política de Privacidade',
      path: 'src/content/paginas/politica-de-privacidade',
      format: { contentField: 'conteudo' },
      entryLayout: 'content',
      schema: {
        titulo: fields.text({ label: 'Título', defaultValue: 'Política de Privacidade' }),
        atualizadaEm: fields.text({ label: 'Última atualização', description: 'Ex.: 1º de dezembro de 2026' }),
        nota: fields.text({ label: 'Aviso no topo (opcional)', multiline: true }),
        introducao: fields.text({ label: 'Introdução', multiline: true }),
        abrangencia: fields.text({ label: 'Abrangência', multiline: true }),
        provisorio,
        conteudo: fields.mdx({ label: 'Texto', extension: 'mdx', description: 'Cada "Heading 2" vira um item do índice lateral.', options: { image: false } }),
      },
    }),
  },
});

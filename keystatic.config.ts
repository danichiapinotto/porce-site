/**
 * Admin do site (Keystatic): http://localhost:4321/keystatic em desenvolvimento
 * e https://<site>/keystatic no ar. Edita os arquivos em src/data e src/content/blog.
 */
import { config, collection, fields } from '@keystatic/core';
import { block } from '@keystatic/core/content-components';

/** Projeto no Keystatic Cloud (equipe/projeto). Preencha depois de criar em https://keystatic.cloud */
export const KEYSTATIC_CLOUD_PROJECT = '';

const usarCloud = import.meta.env.PROD && KEYSTATIC_CLOUD_PROJECT !== '';

const provisorio = fields.checkbox({
  label: 'Conteúdo provisório',
  description: 'Mostra o selo "Conteúdo provisório" no site. Desmarque quando o conteúdo for final.',
  defaultValue: true,
});
const ordem = fields.integer({ label: 'Ordem', description: 'Menor aparece primeiro.', defaultValue: 100 });

const imagensPorAcabamento = (directory: string, publicPath: string, label: string) =>
  fields.array(
    fields.object({
      acabamento: fields.relationship({ label: 'Acabamento', collection: 'acabamentos', validation: { isRequired: true } }),
      imagem: fields.image({ label: 'Foto (webp, mín. 1200px)', directory, publicPath }),
    }),
    { label, itemLabel: (p) => p.fields.acabamento.value ?? 'Acabamento' },
  );

export default config({
  storage: usarCloud ? { kind: 'cloud' } : { kind: 'local' },
  ...(usarCloud ? { cloud: { project: KEYSTATIC_CLOUD_PROJECT } } : {}),
  locale: 'pt-BR',
  ui: {
    brand: { name: 'Porcê' },
    navigation: {
      Catálogo: ['produtos', 'linhas', 'ambientes', 'acabamentos'],
      Lojas: ['lojas'],
      Blog: ['blog', 'categorias'],
    },
  },

  collections: {
    produtos: collection({
      label: 'Produtos',
      path: 'src/data/produtos/*',
      format: { data: 'json' },
      slugField: 'nome',
      columns: ['linha', 'ambiente'],
      schema: {
        nome: fields.slug({ name: { label: 'Nome do produto' }, slug: { label: 'ID', description: 'Usado no blog em <ProdutoCitado>. Não altere depois de publicado.' } }),
        linha: fields.relationship({ label: 'Linha', collection: 'linhas', validation: { isRequired: true } }),
        ambiente: fields.relationship({ label: 'Ambiente', collection: 'ambientes', validation: { isRequired: true } }),
        imagens: imagensPorAcabamento('public/img/produtos', '/img/produtos/', 'Fotos por acabamento'),
        webcontinentalUrl: fields.url({
          label: 'Link do produto na Webcontinental',
          description: 'Se preenchido, vira o botão principal "Comprar na Webcontinental".',
        }),
        marketplaces: fields.array(
          fields.object({
            loja: fields.relationship({ label: 'Loja', collection: 'lojas', validation: { isRequired: true } }),
            url: fields.url({ label: 'Link do produto nesta loja', description: 'Vazio = leva à vitrine Porcê da loja.' }),
          }),
          { label: 'Também em (marketplaces)', itemLabel: (p) => p.fields.loja.value ?? 'Loja' },
        ),
        provisorio,
        ordem,
      },
    }),

    linhas: collection({
      label: 'Linhas',
      path: 'src/data/linhas/*',
      format: { data: 'json' },
      slugField: 'nome',
      schema: {
        nome: fields.slug({ name: { label: 'Nome da linha' }, slug: { label: 'Endereço (URL)', description: '/linhas/<endereço>/' } }),
        descricao: fields.text({ label: 'Descrição', multiline: true }),
        imagem: fields.image({ label: 'Imagem principal', directory: 'public/img/linhas', publicPath: '/img/linhas/', validation: { isRequired: true } }),
        imagensAcabamento: imagensPorAcabamento('public/img/linhas', '/img/linhas/', 'Imagem por acabamento (opcional)'),
        acabamentos: fields.multiRelationship({ label: 'Acabamentos disponíveis', collection: 'acabamentos' }),
        fichaTecnica: fields.file({ label: 'Ficha técnica (PDF)', directory: 'public/docs', publicPath: '/docs/' }),
        blocoCad: fields.file({ label: 'Bloco CAD (DWG)', directory: 'public/docs', publicPath: '/docs/' }),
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
        nome: fields.slug({ name: { label: 'Nome' }, slug: { label: 'Endereço (URL)', description: '/ambientes/<endereço>/' } }),
        descricao: fields.text({ label: 'Descrição curta' }),
        provisorio,
        ordem,
      },
    }),

    acabamentos: collection({
      label: 'Acabamentos',
      path: 'src/data/acabamentos/*',
      format: { data: 'json' },
      slugField: 'nome',
      schema: {
        nome: fields.slug({ name: { label: 'Nome' } }),
        amostra: fields.text({ label: 'Cor da amostra (CSS)', description: 'Ex.: #1C1C1E ou linear-gradient(135deg,#E3C68E,#A9813F)' }),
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
        lojaDoGrupo: fields.checkbox({ label: 'Loja do grupo (Webcontinental)', description: 'Aparece em destaque e é o destino padrão do botão de compra.' }),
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
        autor: fields.text({ label: 'Autor', defaultValue: 'Equipe de Design Porcê' }),
        tags: fields.array(fields.text({ label: 'Tag' }), { label: 'Tags', itemLabel: (p) => p.value }),
        provisorio,
        rascunho: fields.checkbox({ label: 'Rascunho', description: 'Rascunhos não aparecem no site.', defaultValue: false }),
        conteudo: fields.mdx({
          label: 'Texto',
          extension: 'mdx',
          options: { image: false },
          components: {
            ProdutoCitado: block({
              label: 'Produto citado',
              description: 'Card do produto com os botões de compra.',
              schema: {
                id: fields.relationship({ label: 'Produto', collection: 'produtos', validation: { isRequired: true } }),
              },
            }),
          },
        }),
      },
    }),
  },
});

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const slugsDe = (arquivos: Record<string, unknown>) =>
  Object.keys(arquivos).map((f) => f.split('/').pop()!.replace(/\.json$/, '')) as [string, ...string[]];

// Valores válidos = arquivos em src/data/
const slugsCategorias = slugsDe(import.meta.glob('./data/categorias/*.json'));
const slugsProdutos = slugsDe(import.meta.glob('./data/produtos/*.json'));

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    titulo: z.string(),
    linhaFina: z.string(),
    categoria: z.enum(slugsCategorias),
    data: z.coerce.date(),
    capa: z.string(),
    capaAlt: z.string().optional().default(''),
    leitura: z.string(),
    tags: z.array(z.string()).default([]),
    produtoPrincipal: z.enum(slugsProdutos).optional().nullable(),
    situacao: z.enum(['publicado', 'rascunho', 'pauta']).default('publicado'),
    provisorio: z.boolean().default(false),
    rascunho: z.boolean().default(false),
  }),
});

const paginas = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/paginas' }),
  schema: z.object({
    titulo: z.string(),
    atualizadaEm: z.string().optional().default(''),
    nota: z.string().optional().default(''),
    introducao: z.string().optional().default(''),
    abrangencia: z.string().optional().default(''),
    provisorio: z.boolean().default(false),
  }),
});

export const collections = { blog, paginas };

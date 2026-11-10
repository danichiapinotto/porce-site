import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
// Categorias válidas = arquivos em src/data/categorias/
const slugsCategorias = Object.keys(import.meta.glob('./data/categorias/*.json')).map(
  (f) => f.split('/').pop()!.replace(/\.json$/, ''),
) as [string, ...string[]];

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
    autor: z.string().optional().default('Equipe de Design Porcê'),
    tags: z.array(z.string()).default([]),
    provisorio: z.boolean().default(false),
    rascunho: z.boolean().default(false),
  }),
});

export const collections = { blog };

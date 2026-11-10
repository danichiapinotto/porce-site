import { getCollection, type CollectionEntry } from 'astro:content';
import { getCategoria } from './dados';

export type Post = CollectionEntry<'blog'>;

/** Posts publicados, do mais recente para o mais antigo. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }: Post) => !data.rascunho);
  return posts.sort((a: Post, b: Post) => b.data.data.getTime() - a.data.data.getTime());
}

export const nomeCategoria = (slug: string) => getCategoria(slug)?.nome ?? slug;
export const urlPost = (p: Post) => `/blog/${p.id}/`;

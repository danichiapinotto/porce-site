import { getCollection, type CollectionEntry } from 'astro:content';
import { getCategoria, getProduto, type Produto } from './dados';

export type Post = CollectionEntry<'blog'>;

/** Posts visíveis, do mais recente para o mais antigo (o primeiro é o destaque). */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('blog', ({ data }: Post) => !data.rascunho);
  return posts.sort((a: Post, b: Post) => b.data.data.getTime() - a.data.data.getTime());
}

export const nomeCategoria = (slug: string) => getCategoria(slug)?.nome ?? slug;
export const urlPost = (p: Post) => `/blog/${p.id}/`;
export const urlCategoria = (slug: string) => `/blog/categoria/${slug}/`;

export const NOTAS: Record<string, string> = {
  rascunho: 'Rascunho para revisão: texto inicial, a validar com o time da Porcê antes de publicar.',
  pauta: 'Pauta em aberto: os tópicos abaixo orientam o texto, que precisa ser escrito com o time de produto da Porcê.',
};

/** Produtos citados no texto (<ProdutoCitado id="..."/>) + o produto principal. */
export function produtosDoPost(p: Post): string[] {
  const citados = [...(p.body ?? '').matchAll(/<ProdutoCitado\s+id="([^"]+)"/g)].map((m) => m[1]);
  return [p.data.produtoPrincipal, ...citados].filter((x): x is string => !!x);
}

/**
 * "No blog" da ficha: até 2 posts, priorizando os que citam a peça, depois a mesma linha,
 * depois o mesmo ambiente (mesma regra da referência).
 */
export function postsDaPeca(posts: Post[], peca: Produto, max = 2): Post[] {
  return posts
    .map((p, k) => {
      const ps = produtosDoPost(p).map(getProduto).filter((x): x is Produto => !!x);
      const sc = ps.some((x) => x.slug === peca.slug) ? 3 : ps.some((x) => x.linha === peca.linha) ? 2 : ps.some((x) => x.ambiente === peca.ambiente) ? 1 : 0;
      return { p, sc, k };
    })
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc || a.k - b.k)
    .slice(0, max)
    .map((x) => x.p);
}

/** "Continue lendo": mesma categoria primeiro, depois as demais. */
export function relacionados(posts: Post[], atual: Post, max = 3): Post[] {
  const outros = posts.filter((p) => p.id !== atual.id);
  return [...outros.filter((p) => p.data.categoria === atual.data.categoria), ...outros.filter((p) => p.data.categoria !== atual.data.categoria)].slice(0, max);
}

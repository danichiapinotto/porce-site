/**
 * Leitura do conteúdo editável. Cada item é um arquivo JSON em src/data/<tipo>/<slug>.json,
 * editado pelo admin (Keystatic, em /keystatic) ou à mão. O nome do arquivo é o slug/ID.
 */

interface ComOrdem { ordem?: number }

/** Lê todos os JSON de uma pasta, injeta o slug (nome do arquivo) e ordena por `ordem`. */
function carregar<T extends ComOrdem>(arquivos: Record<string, unknown>): (T & { slug: string })[] {
  return Object.entries(arquivos)
    .map(([caminho, mod]) => {
      const slug = caminho.split('/').pop()!.replace(/\.json$/, '');
      const dados = (mod as { default?: T }).default ?? (mod as T);
      return { ...dados, slug };
    })
    .sort((a, b) => (a.ordem ?? 999) - (b.ordem ?? 999) || a.slug.localeCompare(b.slug));
}

// ---------- Tipos (como estão nos arquivos) ----------

interface ImagemAcabamento { acabamento: string; imagem?: string }

interface LinhaArquivo extends ComOrdem {
  nome: string;
  descricao: string;
  imagem: string;
  imagensAcabamento?: ImagemAcabamento[];
  acabamentos: string[];
  fichaTecnica?: string;
  blocoCad?: string;
  provisorio?: boolean;
}

interface ProdutoArquivo extends ComOrdem {
  nome: string;
  linha: string;
  ambiente: string;
  imagens?: ImagemAcabamento[];
  webcontinentalUrl?: string;
  marketplaces?: { loja: string; url?: string }[];
  provisorio?: boolean;
}

// ---------- Tipos usados pelo site ----------

export interface Linha {
  slug: string;
  nome: string;
  descricao: string;
  imagem: string;
  /** Foto da linha por acabamento (opcional). Ex.: { "preto-fosco": "/img/..." } */
  imagens: Record<string, string>;
  acabamentos: string[];
  fichaTecnica: string;
  blocoCad: string;
  provisorio?: boolean;
}

export interface Marketplace {
  /** slug da loja (src/data/lojas) */
  loja: string;
  url: string;
}

export interface Produto {
  id: string;
  nome: string;
  linha: string;
  ambiente: string;
  imagens: Record<string, string>;
  webcontinentalUrl: string;
  marketplaces: Marketplace[];
  provisorio?: boolean;
}

export interface Ambiente { slug: string; nome: string; descricao: string; provisorio?: boolean }
export interface Acabamento { slug: string; nome: string; amostra: string }
export interface Categoria { slug: string; nome: string }
export interface Loja {
  slug: string;
  nome: string;
  preposicao: 'na' | 'no';
  logo: string;
  largura: number;
  altura: number;
  url: string;
  lojaDoGrupo?: boolean;
  provisorio?: boolean;
}

const porAcabamento = (lista: ImagemAcabamento[] = []) =>
  Object.fromEntries(lista.filter((i) => i.acabamento && i.imagem).map((i) => [i.acabamento, i.imagem!]));

export const linhas: Linha[] = carregar<LinhaArquivo>(import.meta.glob('../data/linhas/*.json', { eager: true })).map((l) => ({
  slug: l.slug,
  nome: l.nome,
  descricao: l.descricao,
  imagem: l.imagem,
  imagens: porAcabamento(l.imagensAcabamento),
  acabamentos: l.acabamentos ?? [],
  fichaTecnica: l.fichaTecnica ?? '',
  blocoCad: l.blocoCad ?? '',
  provisorio: l.provisorio,
}));

export const produtos: Produto[] = carregar<ProdutoArquivo>(import.meta.glob('../data/produtos/*.json', { eager: true })).map((p) => ({
  id: p.slug,
  nome: p.nome,
  linha: p.linha,
  ambiente: p.ambiente,
  imagens: porAcabamento(p.imagens),
  webcontinentalUrl: p.webcontinentalUrl ?? '',
  marketplaces: (p.marketplaces ?? []).filter((m) => m.loja).map((m) => ({ loja: m.loja, url: m.url ?? '' })),
  provisorio: p.provisorio,
}));

export const ambientes: Ambiente[] = carregar<Omit<Ambiente, 'slug'> & ComOrdem>(import.meta.glob('../data/ambientes/*.json', { eager: true }));
export const acabamentos: Acabamento[] = carregar<Omit<Acabamento, 'slug'> & ComOrdem>(import.meta.glob('../data/acabamentos/*.json', { eager: true }));
export const categorias: Categoria[] = carregar<Omit<Categoria, 'slug'> & ComOrdem>(import.meta.glob('../data/categorias/*.json', { eager: true }));
export const lojas: Loja[] = carregar<Omit<Loja, 'slug'> & ComOrdem>(import.meta.glob('../data/lojas/*.json', { eager: true })).map((l) => ({
  ...l,
  largura: l.largura || 160,
  altura: l.altura || 60,
  url: l.url ?? '',
}));

export const getLinha = (slug: string) => linhas.find((l) => l.slug === slug);
export const getAmbiente = (slug: string) => ambientes.find((a) => a.slug === slug);
export const getAcabamento = (slug: string) => acabamentos.find((a) => a.slug === slug);
export const getProduto = (id: string) => produtos.find((p) => p.id === id);
export const getCategoria = (slug: string) => categorias.find((c) => c.slug === slug);
export const getLoja = (slug: string) => lojas.find((l) => l.slug === slug);
export const lojaDoGrupo = lojas.find((l) => l.lojaDoGrupo) ?? lojas[0];
export const marketplacesLojas = lojas.filter((l) => !l.lojaDoGrupo);

/** Primeira imagem disponível do produto, preferindo o acabamento pedido. */
export function imagemProduto(p: Produto, acabamento?: string): string {
  if (acabamento && p.imagens[acabamento]) return p.imagens[acabamento];
  return Object.values(p.imagens)[0] ?? getLinha(p.linha)?.imagem ?? '';
}

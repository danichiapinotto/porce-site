/**
 * Leitura do conteúdo editável. Cada item é um arquivo JSON em src/data/<tipo>/<slug>.json,
 * editado pelo admin (Keystatic, em /keystatic) ou à mão. O nome do arquivo é o slug.
 * Preço e disponibilidade vêm de src/data/precos.json (scripts/sync-vtex.ts).
 */
import precosArquivo from '../data/precos.json';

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

// ---------- Arquivos ----------

interface LinhaArquivo extends ComOrdem {
  nome: string;
  ambiente: string;
  categoria: string;
  nomeCompleto: string;
  fichaTecnica?: string | null;
  blocoCad?: string | null;
  provisorio?: boolean;
}

interface ProdutoArquivo extends ComOrdem {
  nome: string;
  nomeCompleto: string;
  linha: string;
  acabamento?: string;
  modelo?: string;
  codigoWebcontinental: string;
  imagem?: string | null;
  cenas?: (string | null)[];
  descricao?: string[];
  caracteristicas?: { titulo: string; texto: string }[];
  especificacoes?: { nome: string; valor: string }[];
  perguntas?: { pergunta: string; resposta: string }[];
  webcontinentalUrl?: string | null;
  marketplaces?: { loja: string; url?: string | null }[];
  provisorio?: boolean;
}

interface Preco { preco: number | null; precoDe: number | null; disponivel: boolean; url?: string }

// ---------- Tipos usados pelo site ----------

export interface Ambiente { slug: string; nome: string }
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
}

export interface Produto {
  slug: string;
  nome: string;
  nomeCompleto: string;
  linha: string;
  ambiente: string;
  acabamento: string;
  /** "Padrão" quando não há acabamento */
  acabamentoRotulo: string;
  modelo: string;
  sku: string;
  imagem: string;
  /** Foto principal + fotos ambientadas */
  galeria: string[];
  cenas: string[];
  descricao: string[];
  caracteristicas: { titulo: string; texto: string }[];
  especificacoes: { nome: string; valor: string }[];
  perguntas: { pergunta: string; resposta: string }[];
  webcontinentalUrl: string;
  marketplaces: { loja: string; url: string }[];
  preco: number | null;
  precoDe: number | null;
  disponivel: boolean;
  /** Ex.: "12%" */
  desconto: string;
  /** Posição na linha: "1/3" */
  posicao: string;
  provisorio: boolean;
}

export interface Linha {
  slug: string;
  nome: string;
  ambiente: string;
  categoria: string;
  nomeCompleto: string;
  fichaTecnica: string;
  blocoCad: string;
  provisorio: boolean;
  /** "01", "02"… na ordem do menu */
  num: string;
  produtos: Produto[];
  imagem: string;
  cenas: string[];
}

const precos = (precosArquivo as { produtos: Record<string, Preco> }).produtos;

export const ambientes: Ambiente[] = carregar<Omit<Ambiente, 'slug'> & ComOrdem>(import.meta.glob('../data/ambientes/*.json', { eager: true }));
export const categorias: Categoria[] = carregar<Omit<Categoria, 'slug'> & ComOrdem>(import.meta.glob('../data/categorias/*.json', { eager: true }));
export const lojas: Loja[] = carregar<Omit<Loja, 'slug'> & ComOrdem>(import.meta.glob('../data/lojas/*.json', { eager: true })).map((l) => ({
  ...l,
  largura: l.largura || 160,
  altura: l.altura || 60,
  url: l.url ?? '',
}));

const arquivosLinhas = carregar<LinhaArquivo>(import.meta.glob('../data/linhas/*.json', { eager: true }));
const arquivosProdutos = carregar<ProdutoArquivo>(import.meta.glob('../data/produtos/*.json', { eager: true }));

const ordemAmbiente = (slug: string) => ambientes.findIndex((a) => a.slug === slug);

/** Linhas na ordem do site: por ambiente (Cozinha, Banheiro) e depois pela ordem da linha. */
export const linhas: Linha[] = arquivosLinhas
  .slice()
  .sort((a, b) => ordemAmbiente(a.ambiente) - ordemAmbiente(b.ambiente))
  .filter((l) => arquivosProdutos.some((p) => p.linha === l.slug))
  .map((l, i) => {
    const ps = arquivosProdutos.filter((p) => p.linha === l.slug);
    const produtos: Produto[] = ps.map((p, j) => {
      const pr = precos[p.codigoWebcontinental] ?? { preco: null, precoDe: null, disponivel: true };
      const temPreco = pr.disponivel && pr.preco != null;
      const imagem = p.imagem ?? '';
      const cenas = (p.cenas ?? []).filter((c): c is string => !!c);
      return {
        slug: p.slug,
        nome: p.nome,
        nomeCompleto: p.nomeCompleto || p.nome,
        linha: l.slug,
        ambiente: l.ambiente,
        acabamento: p.acabamento ?? '',
        acabamentoRotulo: p.acabamento || 'Padrão',
        modelo: p.modelo ?? '',
        sku: p.codigoWebcontinental,
        imagem,
        galeria: [imagem, ...cenas].filter(Boolean),
        cenas,
        descricao: p.descricao ?? [],
        caracteristicas: p.caracteristicas ?? [],
        especificacoes: p.especificacoes ?? [],
        perguntas: p.perguntas ?? [],
        // Link do admin (se preenchido) ou o link oficial que vem da API da Webcontinental
        webcontinentalUrl: p.webcontinentalUrl || pr.url || '',
        marketplaces: (p.marketplaces ?? []).filter((m) => m.loja && m.url).map((m) => ({ loja: m.loja, url: m.url! })),
        preco: temPreco ? pr.preco : null,
        precoDe: temPreco && pr.precoDe && pr.precoDe > (pr.preco ?? 0) ? pr.precoDe : null,
        disponivel: pr.disponivel,
        desconto: temPreco && pr.precoDe && pr.preco && pr.precoDe > pr.preco ? Math.round((1 - pr.preco / pr.precoDe) * 100) + '%' : '',
        posicao: `${j + 1}/${ps.length}`,
        provisorio: !!p.provisorio,
      };
    });
    return {
      slug: l.slug,
      nome: l.nome,
      ambiente: l.ambiente,
      categoria: l.categoria,
      nomeCompleto: l.nomeCompleto,
      fichaTecnica: l.fichaTecnica ?? '',
      blocoCad: l.blocoCad ?? '',
      provisorio: !!l.provisorio,
      num: String(i + 1).padStart(2, '0'),
      produtos,
      imagem: produtos[0]?.imagem ?? '',
      cenas: produtos.flatMap((p) => p.cenas).slice(0, 12),
    };
  });

export const produtos: Produto[] = linhas.flatMap((l) => l.produtos);
export const totalPecas = produtos.length;

export const getLinha = (slug: string) => linhas.find((l) => l.slug === slug);
export const getProduto = (slug: string) => produtos.find((p) => p.slug === slug);
export const getAmbiente = (slug: string) => ambientes.find((a) => a.slug === slug);
export const getCategoria = (slug: string) => categorias.find((c) => c.slug === slug);
export const getLoja = (slug: string) => lojas.find((l) => l.slug === slug);
export const lojaDoGrupo = lojas.find((l) => l.lojaDoGrupo) ?? lojas[0];

export const linhasDoAmbiente = (amb: string) => linhas.filter((l) => l.ambiente === amb);

/** Grupos do menu: "COZINHA · 3 LINHAS · 6 PEÇAS". */
export const grupos = ambientes.map((a) => {
  const ls = linhasDoAmbiente(a.slug);
  const pecas = ls.reduce((n, l) => n + l.produtos.length, 0);
  return { ...a, linhas: ls, pecas, contagem: `${ls.length} ${ls.length === 1 ? 'LINHA' : 'LINHAS'} · ${pecas} ${pecas === 1 ? 'PEÇA' : 'PEÇAS'}` };
});

/** Linha anterior e próxima (circular), como no rodapé da página da linha. */
export function vizinhas(slug: string) {
  const i = linhas.findIndex((l) => l.slug === slug);
  const n = linhas.length;
  return { anterior: linhas[(i - 1 + n) % n], proxima: linhas[(i + 1) % n] };
}

/** Item no formato do GA4 (dataLayer), usado em data-item nos cards e botões de compra. */
export const itemDe = (p: Produto, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ item_id: p.sku, item_name: p.nomeCompleto, item_brand: 'Porcê', item_category: p.ambiente, item_line: p.linha, item_variant: p.acabamentoRotulo, price: p.preco ?? undefined, ...extra });

// ---------- Formatação ----------

export const pecas = (n: number) => `${n} ${n === 1 ? 'peça' : 'peças'}`;
export const brl = (v: number | null) =>
  v == null ? '' : 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Cor da amostra a partir do nome do acabamento (mesma regra da referência). */
export function amostra(acabamento: string): string {
  const x = acabamento.toLowerCase();
  if (x.includes('pret')) return '#1B1D21';
  if (x.includes('cinza fosco')) return '#7D838B';
  if (x.includes('cinza')) return 'linear-gradient(135deg,#B9BEC5,#6E747C)';
  if (x.includes('cromad')) return 'linear-gradient(135deg,#F4F6F8,#9EA5AE 55%,#E2E6EA)';
  if (x.includes('inox') || x.includes('escovad')) return 'linear-gradient(135deg,#D7DBE0,#A3A9B0)';
  if (x.includes('dourad')) return 'linear-gradient(135deg,#E6C98E,#B08D4C)';
  if (x.includes('mármore') || x.includes('marmore')) return 'linear-gradient(135deg,#FFFFFF,#D9D6D0 60%,#F2F0EC)';
  return '#FFFFFF';
}

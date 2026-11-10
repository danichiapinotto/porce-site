import { getLinha, imagemProduto, type Produto } from './dados';
import { SITE_URL } from './site';

const abs = (path: string) => new URL(path, SITE_URL).toString();

/** Schema.org Product para uma peça. Sem preço enquanto o site não vende direto. */
export function produtoSchema(p: Produto) {
  const linha = getLinha(p.linha);
  const url = p.webcontinentalUrl || undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': abs(`/linhas/${p.linha}/#${p.id}`),
    name: `${p.nome} ${linha?.nome ?? ''}`.trim(),
    sku: p.id,
    image: abs(imagemProduto(p)),
    brand: { '@type': 'Brand', name: 'Porcê' },
    category: linha ? `Linha ${linha.nome}` : undefined,
    ...(url ? { url } : {}),
  };
}

export function breadcrumbSchema(itens: { nome: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: itens.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.nome, item: abs(it.url) })),
  };
}

export { abs as urlAbsoluta };

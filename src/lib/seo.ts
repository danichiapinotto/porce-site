import type { Produto, Linha } from './dados';
import { SITE_URL, SITE_NAME, SOCIAL, LOGO } from './site';
import { resolverCompra, urlProduto } from './links';

export const urlAbsoluta = (path: string) => new URL(path, SITE_URL).toString();

export const organizacaoSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': urlAbsoluta('/#organizacao'),
  name: SITE_NAME,
  url: SITE_URL,
  logo: urlAbsoluta(LOGO.src),
  sameAs: [SOCIAL.instagram],
  parentOrganization: { '@type': 'Organization', name: 'Grupo Webcontinental', url: 'https://www.webcontinental.com.br' },
};

/** Product com a oferta da Webcontinental. */
export function produtoSchema(p: Produto, l: Linha) {
  const compra = resolverCompra(p, 'schema');
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': urlAbsoluta(urlProduto(p.slug) + '#produto'),
    name: p.nomeCompleto,
    sku: p.sku,
    mpn: p.modelo || undefined,
    image: p.galeria.map(urlAbsoluta),
    description: p.descricao[0] || `${l.categoria} da linha ${l.nome}.`,
    brand: { '@type': 'Brand', name: SITE_NAME },
    category: l.categoria,
    color: p.acabamento || undefined,
    additionalProperty: p.especificacoes.map((e) => ({ '@type': 'PropertyValue', name: e.nome, value: e.valor })),
    ...(p.preco != null || !p.disponivel
      ? {
          offers: {
            '@type': 'Offer',
            url: compra.principal.url,
            priceCurrency: 'BRL',
            ...(p.preco != null ? { price: p.preco.toFixed(2) } : {}),
            availability: p.disponivel ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            seller: { '@type': 'Organization', name: 'Webcontinental' },
          },
        }
      : {}),
  };
}

export function faqSchema(perguntas: { pergunta: string; resposta: string }[]) {
  if (!perguntas.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: perguntas.map((q) => ({ '@type': 'Question', name: q.pergunta, acceptedAnswer: { '@type': 'Answer', text: q.resposta } })),
  };
}

export function breadcrumbSchema(itens: { nome: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: itens.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.nome, item: urlAbsoluta(it.url) })),
  };
}

export function artigoSchema(a: { titulo: string; resumo: string; url: string; imagem: string; data: Date }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: a.titulo,
    description: a.resumo,
    image: urlAbsoluta(a.imagem),
    datePublished: a.data.toISOString(),
    mainEntityOfPage: urlAbsoluta(a.url),
    author: { '@type': 'Organization', name: SITE_NAME },
    publisher: { '@id': urlAbsoluta('/#organizacao') },
  };
}

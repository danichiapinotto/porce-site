/**
 * Importa os dados da referência aprovada (Porce Colecao v2.dc.html) para o formato do admin:
 * um JSON por linha e por produto, posts em MDX, preços em src/data/precos.json e a Política.
 *
 * Uso (uma vez, ou para refazer a partir da referência):
 *   node scripts/importar-referencia.mjs "<pasta da referência>"
 * A pasta precisa ter o "Porce Colecao v2.dc.html" e a subpasta img/.
 *
 * Atenção: sobrescreve src/data/{linhas,produtos,ambientes}, src/content/blog e src/data/precos.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ref = process.argv[2];
if (!ref) throw new Error('Informe a pasta da referência.');
const html = fs.readFileSync(path.join(ref, 'Porce Colecao v2.dc.html'), 'utf8');
const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');

// Trecho com as constantes: de "const WC" até antes de "const slug = s".
const ini = html.indexOf("const WC = ");
const fim = html.indexOf('const slug = s =>');
const codigo = html.slice(ini, fim).replace(/^const res = .*$/m, 'const res = p => p;').replace(/^for \(const k in GAL\).*$/m, '');
const ctx = { window: {}, console };
vm.runInNewContext(codigo + '\n;globalThis.__out = { LINES, INFO, SPECS, GAL, POSTS_RAW, POLICY, CATS, SOCIAL };', ctx);
const { LINES, INFO, SPECS, GAL, POSTS_RAW, POLICY, CATS } = ctx.__out;

const toSlug = (s, max = 99) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, max).join('-');

const escrever = (rel, dados) => {
  const f = path.join(raiz, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, typeof dados === 'string' ? dados : JSON.stringify(dados, null, 2) + '\n');
};
const limpar = (rel) => fs.rmSync(path.join(raiz, rel), { recursive: true, force: true });
const copiar = (orig, destRel) => {
  const d = path.join(raiz, 'public', destRel);
  fs.mkdirSync(path.dirname(d), { recursive: true });
  fs.copyFileSync(path.join(ref, orig), d);
  return destRel.replace(/\\/g, '/');
};

limpar('src/data/linhas');
limpar('src/data/produtos');
limpar('src/data/ambientes');
limpar('src/content/blog');
limpar('public/img/linhas');
limpar('public/img/produtos');
limpar('public/img/blog');
limpar('public/docs');
limpar('src/data/acabamentos');

// Ambientes: a v2 tem só Cozinha e Banheiro, nessa ordem.
escrever('src/data/ambientes/cozinha.json', { nome: 'Cozinha', ordem: 1 });
escrever('src/data/ambientes/banheiro.json', { nome: 'Banheiro', ordem: 2 });

const precos = {};
const porWc = {}; // código Webcontinental -> slug do produto
let ordemProduto = 0;

LINES.forEach((l, i) => {
  const slugLinha = toSlug(l.name);
  escrever(`src/data/linhas/${slugLinha}.json`, {
    nome: l.name,
    ambiente: toSlug(l.amb),
    categoria: l.cat,
    nomeCompleto: l.base,
    provisorio: false,
    ordem: i + 1,
  });
  l.pieces.forEach(([acabamento, modelo, preco, precoDe, indisponivel, wc], j) => {
    const slug = toSlug(acabamento ? `${l.name} ${acabamento}` : l.name);
    const g = GAL[wc] || {};
    const info = INFO[wc.toUpperCase()] || {};
    const imagem = g.main ? '/' + copiar(g.main, `img/produtos/${slug}/principal.webp`) : '';
    const cenas = (g.cenas || []).map((c, k) => '/' + copiar(c, `img/produtos/${slug}/cena-${k + 1}.webp`));
    porWc[wc] = slug;
    precos[wc] = { preco, precoDe, disponivel: !indisponivel, fonte: 'referencia' };
    escrever(`src/data/produtos/${slug}.json`, {
      nome: acabamento ? `${l.name} ${acabamento}` : l.name,
      nomeCompleto: acabamento ? `${l.base} ${acabamento}` : l.base,
      linha: slugLinha,
      acabamento,
      modelo,
      codigoWebcontinental: wc,
      imagem,
      cenas,
      descricao: info.about || [],
      caracteristicas: (info.feats || []).map((x) => ({ titulo: x.t || '', texto: x.d || '' })),
      especificacoes: (SPECS[wc.toUpperCase()] || []).map(([nome, valor]) => ({ nome, valor })),
      perguntas: (info.faq || []).map((x) => ({ pergunta: x.q, resposta: x.a })),
      webcontinentalUrl: '', // vazio: usa o link oficial da API (scripts/sync-vtex.ts)
      marketplaces: [],
      provisorio: false,
      ordem: ++ordemProduto,
    });
  });
});

escrever('src/data/precos.json', {
  atualizadoEm: null,
  observacao: 'Gerado por scripts/sync-vtex.ts no build. Os valores iniciais vêm da referência aprovada.',
  produtos: precos,
});

// Categorias do blog (CATS sem "Todos").
limpar('src/data/categorias');
CATS.filter((c) => c !== 'Todos').forEach((c, i) => escrever(`src/data/categorias/${toSlug(c)}.json`, { nome: c, ordem: i + 1 }));

// Posts: o primeiro é o destaque, então as datas decrescem na ordem da referência (datas provisórias).
const hoje = new Date('2026-11-26T12:00:00Z');
const aspas = (s) => `'${String(s).replace(/'/g, "''")}'`;
POSTS_RAW.forEach((p, i) => {
  const slug = toSlug(p.title, 7);
  const data = new Date(hoje.getTime() - i * 86400000).toISOString().slice(0, 10);
  const capa = GAL[p.wc]?.main ? '/' + copiar(GAL[p.wc].main, `img/blog/${slug}/capa.webp`) : '';
  const corpo = p.body
    .map(([t, v]) => (t === 'h' ? `## ${v}` : t === 'prod' ? `<ProdutoCitado id="${porWc[v]}" />` : v))
    .join('\n\n');
  const fm = [
    '---',
    `titulo: ${aspas(p.title)}`,
    `linhaFina: ${aspas(p.excerpt)}`,
    `categoria: ${toSlug(p.cat)}`,
    `data: ${data}`,
    `capa: ${capa}`,
    `capaAlt: ''`,
    `leitura: ${aspas(p.read)}`,
    `tags: [${(p.tags || []).map(aspas).join(', ')}]`,
    `produtoPrincipal: ${porWc[p.wc] || ''}`,
    `situacao: ${p.status || 'publicado'}`,
    `provisorio: ${p.status ? 'true' : 'false'}`,
    '---',
    '',
  ].join('\n');
  escrever(`src/content/blog/${slug}.mdx`, fm + corpo + '\n');
});

// Política de Privacidade em MDX: "## N. Título" vira o índice lateral; a tabela usa GFM.
const mdxSeguro = (s) => String(s).replace(/[{}<>]/g, (c) => ({ '{': '&#123;', '}': '&#125;', '<': '&lt;', '>': '&gt;' })[c]);
const celula = (s) => mdxSeguro(s).replace(/\|/g, '\\|');
const secoes = POLICY.map((s) => {
  const partes = [`## ${s.num}. ${s.title}`];
  let lista = [];
  const fecharLista = () => { if (lista.length) { partes.push(lista.join('\n')); lista = []; } };
  for (const b of s.blocks) {
    if (b.isL) lista.push(`- **${mdxSeguro(b.label)}:** ${mdxSeguro(b.text)}`);
    else if (b.isLi) lista.push(`- ${mdxSeguro(b.text)}`);
    else if (b.isT) {
      fecharLista();
      partes.push(['| Finalidade | Fundamento do tratamento |', '| --- | --- |', ...b.rows.map((r) => `| ${celula(r.a)} | ${celula(r.b)} |`)].join('\n'));
    } else { fecharLista(); partes.push(mdxSeguro(b.text)); }
  }
  fecharLista();
  return partes.join('\n\n');
});
fs.rmSync(path.join(raiz, 'src/data/politica.json'), { force: true });
escrever(
  'src/content/paginas/politica-de-privacidade.mdx',
  [
    '---',
    "titulo: 'Política de Privacidade'",
    "atualizadaEm: '[DATA DE PUBLICAÇÃO]'",
    "nota: 'Rascunho para revisão: os campos entre colchetes precisam ser preenchidos antes da publicação.'",
    "introducao: 'A Porcê, marca do Grupo Webcontinental, valoriza a sua privacidade e o uso responsável das suas informações. Esta Política explica quais dados pessoais podemos tratar, para quais finalidades, com quem eles podem ser compartilhados e como você pode exercer seus direitos.'",
    "abrangencia: 'Ela se aplica ao site institucional [DOMÍNIO OFICIAL DA PORCÊ], ao seu catálogo e aos canais de contato vinculados a esse ambiente.'",
    'provisorio: true',
    '---',
    '',
    secoes.join('\n\n'),
    '',
  ].join('\n'),
);

console.log(`Linhas: ${LINES.length} · Produtos: ${ordemProduto} · Posts: ${POSTS_RAW.length} · Seções da Política: ${POLICY.length}`);

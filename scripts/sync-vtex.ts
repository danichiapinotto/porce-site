/**
 * Preços, disponibilidade e link dos produtos Porcê na Webcontinental (API pública VTEX).
 * Lê a busca por marca de 50 em 50 e grava src/data/precos.json, indexado pelo código Webcontinental (RefId).
 * Se a API falhar, o arquivo anterior é mantido e o build segue.
 *
 *   node --experimental-strip-types scripts/sync-vtex.ts
 */
import fs from 'node:fs';
import path from 'node:path';

const API = 'https://www.webcontinental.com.br/api/catalog_system/pub/products/search/porce?map=b';
const PASSO = 50;
const arquivo = path.resolve(import.meta.dirname, '../src/data/precos.json');

interface Oferta { Price: number; ListPrice: number; AvailableQuantity: number; IsAvailable?: boolean }
interface ProdutoVtex {
  link: string;
  items: { referenceId?: { Key: string; Value: string }[]; sellers: { commertialOffer: Oferta }[] }[];
}

async function buscarTudo(): Promise<ProdutoVtex[]> {
  const todos: ProdutoVtex[] = [];
  for (let de = 0; de < 2500; de += PASSO) {
    const r = await fetch(`${API}&_from=${de}&_to=${de + PASSO - 1}`, { headers: { Accept: 'application/json', 'User-Agent': 'porce-site-build' }, signal: AbortSignal.timeout(20000) });
    if (!r.ok && r.status !== 206) throw new Error(`HTTP ${r.status}`);
    const pagina = (await r.json()) as ProdutoVtex[];
    todos.push(...pagina);
    const total = Number((r.headers.get('resources') || '').split('/')[1]);
    if (pagina.length < PASSO || (total && todos.length >= total)) break;
  }
  return todos;
}

async function main() {
  const anterior = fs.existsSync(arquivo) ? JSON.parse(fs.readFileSync(arquivo, 'utf8')) : { produtos: {} };
  let lista: ProdutoVtex[];
  try {
    lista = await buscarTudo();
  } catch (e) {
    console.warn(`[sync-vtex] API indisponível (${e instanceof Error ? e.message : e}). Mantendo os preços anteriores.`);
    return;
  }
  if (!lista.length) {
    console.warn('[sync-vtex] A API não devolveu produtos. Mantendo os preços anteriores.');
    return;
  }
  const produtos: Record<string, unknown> = {};
  for (const p of lista) {
    for (const item of p.items || []) {
      const ref = item.referenceId?.find((r) => r.Key === 'RefId')?.Value;
      const o = item.sellers?.[0]?.commertialOffer;
      if (!ref || !o) continue;
      const disponivel = o.AvailableQuantity > 0 && o.IsAvailable !== false && o.Price > 0;
      produtos[ref.toUpperCase()] = {
        preco: o.Price > 0 ? o.Price : null,
        precoDe: o.ListPrice > o.Price ? o.ListPrice : null,
        disponivel,
        url: p.link,
        fonte: 'vtex',
      };
    }
  }
  // Produtos que sumiram da API ficam como indisponíveis (mantendo o link anterior).
  for (const [ref, v] of Object.entries(anterior.produtos || {})) {
    if (!produtos[ref]) produtos[ref] = { ...(v as object), disponivel: false, fonte: 'ausente-na-api' };
  }
  fs.writeFileSync(arquivo, JSON.stringify({ atualizadoEm: new Date().toISOString(), observacao: 'Gerado por scripts/sync-vtex.ts no build.', produtos }, null, 2) + '\n');
  console.log(`[sync-vtex] ${Object.keys(produtos).length} produtos atualizados.`);
}

main();

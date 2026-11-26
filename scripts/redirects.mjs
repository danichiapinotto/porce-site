/**
 * redirects.csv (fonte única, revisada pela equipe) → três saídas:
 *   public/_redirects                     fase 1, formato Cloudflare (referência)
 *   functions/core/redirecionamentos.ts   mapa usado pelo Worker (fase 1)
 *   infra/aws/redirects.js                mapa da CloudFront Function (fase 2), entre os marcadores
 * Linhas com "?" (endereços com query do WordPress) só valem na CloudFront Function.
 */
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const linhas = fs.readFileSync(path.join(raiz, 'redirects.csv'), 'utf8').split(/\r?\n/).slice(1).filter((l) => l.trim());
const regras = linhas.map((l) => {
  const [antiga, nova, status] = l.split(';');
  return { antiga: antiga.trim(), nova: nova.trim(), status: Number(status) || 301 };
});
const simples = regras.filter((r) => !r.antiga.includes('?'));
const semBarra = (p) => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);

// public/_redirects (com e sem barra no final)
const red = ['# Gerado por scripts/redirects.mjs a partir de redirects.csv. Não edite à mão.'];
for (const r of simples) {
  red.push(`${r.antiga} ${r.nova} ${r.status}`);
  if (semBarra(r.antiga) !== r.antiga) red.push(`${semBarra(r.antiga)} ${r.nova} ${r.status}`);
}
fs.writeFileSync(path.join(raiz, 'public/_redirects'), red.join('\n') + '\n');

// Mapa do Worker
const mapa = Object.fromEntries(simples.map((r) => [semBarra(r.antiga), { destino: r.nova, status: r.status }]));
fs.writeFileSync(
  path.join(raiz, 'functions/core/redirecionamentos.ts'),
  `// Gerado por scripts/redirects.mjs a partir de redirects.csv. Não edite à mão.\n` +
  `// Chave: caminho sem a barra final.\n` +
  `export const REDIRECIONAMENTOS: Record<string, { destino: string; status: number }> = ${JSON.stringify(mapa, null, 2)};\n`,
);

// CloudFront Function: substitui o bloco entre os marcadores
const cf = path.join(raiz, 'infra/aws/redirects.js');
const mapaCf = Object.fromEntries(simples.map((r) => [semBarra(r.antiga), r.nova]));
const query = {};
for (const r of regras.filter((x) => x.antiga.startsWith('/?'))) {
  const [k, v] = r.antiga.slice(2).split('=');
  (query[k] ||= {})[v] = r.nova;
}
const bloco = `// <redirects>\nvar MAPA = ${JSON.stringify(mapaCf, null, 2)};\nvar QUERY = ${JSON.stringify(query)};\n// </redirects>`;
const atual = fs.readFileSync(cf, 'utf8');
fs.writeFileSync(cf, atual.replace(/\/\/ <redirects>[\s\S]*?\/\/ <\/redirects>/, bloco));
console.log(`[redirects] ${regras.length} regras (${simples.length} no _redirects e no Worker).`);

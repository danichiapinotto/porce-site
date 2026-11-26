/**
 * Build do site em qualquer sistema (Windows, macOS, Linux, CI).
 *   node scripts/build.mjs staging      → noindex, robots Disallow, sem sitemap
 *   node scripts/build.mjs production   → indexável, sitemap, canonical
 * Passos: preços da Webcontinental (se a API falhar, mantém os anteriores) → imagens → astro build.
 * Use --sem-precos para pular a sincronização (ex.: build offline).
 */
import { spawnSync } from 'node:child_process';

const ambiente = process.argv[2] === 'production' ? 'production' : 'staging';
const semPrecos = process.argv.includes('--sem-precos');
const env = { ...process.env, PUBLIC_SITE_ENV: ambiente };
if (ambiente === 'production') env.CLOUDFLARE_ENV = 'production';

const rodar = (cmd, args, opcional = false) => {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', env, shell: process.platform === 'win32' });
  if (r.status !== 0 && !opcional) process.exit(r.status ?? 1);
};

if (!semPrecos) rodar('node', ['--experimental-strip-types', 'scripts/sync-vtex.ts'], true);
rodar('node', ['scripts/redirects.mjs']);
rodar('node', ['scripts/imagens.mjs']);
rodar('npx', ['astro', 'build']);

/**
 * Gera as variantes responsivas das imagens de public/img (webp + avif em várias larguras)
 * e o mapa de dimensões usado no width/height das tags <img> (src/generated/imagens.json).
 *
 * Roda antes do dev e do build (predev/prebuild). Só refaz o que mudou.
 * Variantes: public/img/<...>/<nome>@<largura>.<webp|avif> (fora do git).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const pub = path.join(raiz, 'public');
const pastas = ['img/produtos', 'img/blog', 'img/marca', 'img/linhas'];
const LARGURAS = [320, 480, 800, 1200, 1852];
const ORIGINAL = /\.(webp|jpe?g|png)$/i;
const VARIANTE = /@\d+\.(webp|avif)$/i;

const arquivos = [];
const andar = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) andar(f);
    else if (ORIGINAL.test(e.name) && !VARIANTE.test(e.name)) arquivos.push(f);
  }
};
pastas.forEach((p) => andar(path.join(pub, p)));

const mapa = {};
let geradas = 0;
await Promise.all(
  arquivos.map(async (f) => {
    const meta = await sharp(f).metadata();
    const url = '/' + path.relative(pub, f).replace(/\\/g, '/');
    // Larguras menores que a original + a própria largura original (em webp e avif).
    const larguras = [...LARGURAS.filter((w) => w < meta.width * 0.9), meta.width];
    mapa[url] = { w: meta.width, h: meta.height, v: larguras };
    const base = f.replace(ORIGINAL, '');
    const mtime = fs.statSync(f).mtimeMs;
    for (const w of larguras) {
      for (const fmt of ['webp', 'avif']) {
        const destino = `${base}@${w}.${fmt}`;
        if (fs.existsSync(destino) && fs.statSync(destino).mtimeMs >= mtime) continue;
        const img = sharp(f).resize({ width: w });
        await (fmt === 'webp' ? img.webp({ quality: 78 }) : img.avif({ quality: 55, effort: 4 })).toFile(destino);
        geradas++;
      }
    }
  }),
);

const saida = path.join(raiz, 'src/generated/imagens.json');
fs.mkdirSync(path.dirname(saida), { recursive: true });
fs.writeFileSync(saida, JSON.stringify(mapa, null, 1) + '\n');
console.log(`[imagens] ${arquivos.length} originais, ${geradas} variantes novas.`);

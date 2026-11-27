/**
 * Gera as variantes responsivas das imagens de public/img (webp + avif em várias larguras)
 * e o mapa de dimensões usado no width/height das tags <img> (src/generated/imagens.json).
 *
 * Roda antes do dev e do build. Só refaz o que mudou:
 * - as variantes (public/img/<...>/<nome>@<largura>.<webp|avif>) ficam no git, para o build
 *   na nuvem não precisar gerar tudo de novo a cada publicação;
 * - public/img/variantes.json guarda a impressão digital (SHA-1) de cada original e as
 *   dimensões. Se a foto não mudou e as variantes existem, nada é refeito;
 * - variantes de fotos apagadas ou trocadas no admin são removidas.
 * Para refazer tudo: node scripts/imagens.mjs --tudo
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..');
const pub = path.join(raiz, 'public');
const pastas = ['img/produtos', 'img/blog', 'img/marca', 'img/linhas'];
const LARGURAS = [320, 480, 800, 1200, 1852];
const ORIGINAL = /\.(webp|jpe?g|png)$/i;
const VARIANTE = /@\d+\.(webp|avif)$/i;
const arquivoManifesto = path.join(pub, 'img/variantes.json');
const tudo = process.argv.includes('--tudo');

const originais = [];
const variantesExistentes = [];
const andar = (dir) => {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) andar(f);
    else if (VARIANTE.test(e.name)) variantesExistentes.push(f);
    else if (ORIGINAL.test(e.name)) originais.push(f);
  }
};
pastas.forEach((p) => andar(path.join(pub, p)));

const anterior = !tudo && fs.existsSync(arquivoManifesto) ? JSON.parse(fs.readFileSync(arquivoManifesto, 'utf8')) : {};
const manifesto = {};
const mapa = {};
const esperadas = new Set();
let geradas = 0;

await Promise.all(
  originais.map(async (f) => {
    const url = '/' + path.relative(pub, f).replace(/\\/g, '/');
    const hash = crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex');
    const antes = anterior[url];
    let w, h;
    if (antes && antes.hash === hash) ({ w, h } = antes);
    else ({ width: w, height: h } = await sharp(f).metadata());
    // Larguras menores que a original + a própria largura original (em webp e avif).
    const larguras = [...LARGURAS.filter((x) => x < w * 0.9), w];
    manifesto[url] = { hash, w, h };
    mapa[url] = { w, h, v: larguras };
    const base = f.replace(ORIGINAL, '');
    const mudou = !antes || antes.hash !== hash;
    for (const largura of larguras) {
      for (const fmt of ['webp', 'avif']) {
        const destino = `${base}@${largura}.${fmt}`;
        esperadas.add(path.normalize(destino));
        if (!mudou && fs.existsSync(destino)) continue;
        const img = sharp(f).resize({ width: largura });
        await (fmt === 'webp' ? img.webp({ quality: 78 }) : img.avif({ quality: 55, effort: 1 })).toFile(destino);
        geradas++;
      }
    }
  }),
);

// Remove variantes órfãs (original apagado ou com outras dimensões)
let removidas = 0;
for (const v of variantesExistentes) {
  if (!esperadas.has(path.normalize(v))) { fs.rmSync(v); removidas++; }
}

const ordenado = Object.fromEntries(Object.entries(manifesto).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(arquivoManifesto, JSON.stringify(ordenado, null, 1) + '\n');
const saida = path.join(raiz, 'src/generated/imagens.json');
fs.mkdirSync(path.dirname(saida), { recursive: true });
fs.writeFileSync(saida, JSON.stringify(mapa, null, 1) + '\n');
console.log(`[imagens] ${originais.length} originais, ${geradas} variantes novas, ${removidas} removidas.`);

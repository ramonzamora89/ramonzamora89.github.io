// Genera la imagen para redes (1200×630) de una nota.
//
//   node scripts/og-nota.mjs <ruta de la nota .mdx> ["frase corta debajo del título"]
//
// Lee `titulo`, `idioma` e `imagen` del front matter y guarda el PNG en
// public/<imagen>. Usa los tokens y las fuentes del sitio, así que no lleva
// colores propios. Necesita Chrome o Edge instalados (lo busca en las rutas
// habituales de Windows; se puede forzar con la variable CHROME).
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , rutaNota, frase = ''] = process.argv;
if (!rutaNota) {
  console.error('Uso: node scripts/og-nota.mjs <nota.mdx> ["frase"]');
  process.exit(1);
}

const raiz = resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const fuente = await readFile(rutaNota, 'utf8');
const fm = fuente.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
const campo = (k) => {
  const v = fm.match(new RegExp(`^${k}:\\s*(.*)$`, 'm'))?.[1]?.trim() ?? '';
  return v.startsWith('"') ? JSON.parse(v) : v;
};
const titulo = campo('titulo');
const idioma = campo('idioma') || 'es';
const imagen = campo('imagen');
if (!titulo || !imagen) {
  console.error('La nota necesita `titulo` e `imagen` en el front matter.');
  process.exit(1);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const url = (p) => pathToFileURL(join(raiz, p)).href;
const seccion = idioma === 'en' ? 'Writing' : 'Escritos';

const html = `<!doctype html><html lang="${idioma}"><head><meta charset="utf-8">
<link rel="stylesheet" href="${url('src/styles/tokens.css')}">
<style>
  @font-face { font-family: 'Poppins'; font-weight: 700; src: url('${url('public/fonts/poppins-700-latin.woff2')}') format('woff2'); }
  @font-face { font-family: 'Poppins'; font-weight: 700; src: url('${url('public/fonts/poppins-700-latin-ext.woff2')}') format('woff2'); unicode-range: U+0100-024F; }
  @font-face { font-family: 'Archivo'; src: url('${url('public/fonts/archivo-latin.woff2')}') format('woff2'); }
  @font-face { font-family: 'Newsreader'; font-style: italic; src: url('${url('public/fonts/newsreader-italic-latin.woff2')}') format('woff2'); }
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
  body {
    background: var(--crema); color: var(--tinta);
    border-left: 16px solid var(--acento); box-sizing: border-box;
    padding: 64px 80px 56px 64px; display: flex; flex-direction: column;
  }
  .seccion { font-family: var(--sans); font-weight: 700; font-size: 20px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--acento-texto); margin: 0 0 32px; }
  h1 { font-family: var(--display); font-weight: 700; font-size: 60px; line-height: 1.1; letter-spacing: -0.02em; margin: 0; text-wrap: balance; }
  .frase { font-family: var(--serif); font-style: italic; font-size: 36px; line-height: 1.25; color: var(--gris); margin: 28px 0 0; }
  .pie { margin-top: auto; font-family: var(--sans); font-size: 22px; }
  .pie::before { content: ''; display: block; width: 92px; height: 4px; background: var(--acento); margin-bottom: 18px; }
</style></head><body>
<p class="seccion">${seccion} · Ramón Zamora</p>
<h1>${esc(titulo)}</h1>
${frase ? `<p class="frase">${esc(frase)}</p>` : ''}
<p class="pie">ramonzamora.co</p>
</body></html>`;

const candidatos = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);
const chrome = candidatos.find((c) => existsSync(c));
if (!chrome) { console.error('No encontré Chrome ni Edge. Indica la ruta con CHROME=...'); process.exit(1); }

const tmp = await mkdtemp(join(tmpdir(), 'og-nota-'));
const pagina = join(tmp, 'og.html');
await writeFile(pagina, html);
const salida = join(raiz, 'public', imagen.replace(/^\//, ''));
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
  '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=3000',
  `--screenshot=${salida}`, pathToFileURL(pagina).href,
], { stdio: 'ignore' });
await rm(tmp, { recursive: true, force: true });
console.log(`OK -> ${salida}`);

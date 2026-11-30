import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = new URL('./', import.meta.url);
const routes = JSON.parse(await readFile(new URL('src/routes.json', root), 'utf8'));
const template = await readFile(new URL('dist/index.html', root), 'utf8');
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Ship each route's metadata in the initial HTML, before JavaScript executes.
for (const route of routes) {
  const url = new URL(route.path, 'https://dotdagene.no').href;
  let html = template.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(route.title)}</title>`);
  for (const [attribute, key, value] of [
    ['name', 'description', route.description],
    ['property', 'og:title', route.title],
    ['property', 'og:description', route.description],
    ['property', 'og:url', url],
    ['name', 'twitter:title', route.title],
    ['name', 'twitter:description', route.description],
  ]) {
    html = html.replace(new RegExp(`<meta ${attribute}="${key}"\\s+content="[^"]*"\\s*/?>`), `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`);
  }
  html = html.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${url}" />`);
  const directory = new URL(`dist${route.path === '/' ? '' : route.path}/`, root);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('index.html', directory), html);
}
console.log(`Generated SEO HTML for ${routes.length} routes in ${fileURLToPath(new URL('dist', root))}`);

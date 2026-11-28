import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assets, prepare, homePage, chapterIndexPage, chapterPage, bestiaryPage, figurePage, booksPage, searchPage, aboutPage, notFoundPage, searchIndex, chapterPath, figPath,
} from '../src/render.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

export function buildPages(book, books, ctx = { siteUrl: '' }) {
  const P = prepare(book);
  const pages = new Map();
  pages.set('index.html', homePage(P, ctx));
  pages.set('jing/index.html', chapterIndexPage(P, ctx));
  for (const c of P.chapters) pages.set(`jing/${c.n}/index.html`, chapterPage(P, ctx, c));
  pages.set('tu/index.html', bestiaryPage(P, ctx));
  for (const f of P.figs) pages.set(`tu/${f.id}/index.html`, figurePage(P, ctx, f));
  pages.set('shu/index.html', booksPage(P, ctx, books));
  pages.set('search/index.html', searchPage(P, ctx));
  pages.set('about/index.html', aboutPage(P, ctx));
  pages.set('404.html', notFoundPage(ctx));
  return { P, pages };
}

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const ent of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, ent.name);
    const b = path.join(to, ent.name);
    if (ent.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

function buildFonts() {
  const out = path.join(dist, 'fonts');
  fs.mkdirSync(out, { recursive: true });
  let css = '';
  const take = (pkg, cssFile) => {
    const base = path.join(root, 'node_modules/@fontsource', pkg);
    const text = fs.readFileSync(path.join(base, cssFile), 'utf8');
    const blocks = text.match(/@font-face\s*\{[^}]*\}/g) ?? [];
    for (const b of blocks) {
      const m = b.match(/url\(\.\/files\/([^)]+\.woff2)\)/);
      if (!m) continue;
      fs.copyFileSync(path.join(base, 'files', m[1]), path.join(out, m[1]));
      css += b.replace(/src:[^;]*;/, `src: url(/fonts/${m[1]}) format('woff2');`) + '\n';
    }
  };
  take('noto-serif-sc', '400.css');
  take('ma-shan-zheng', '400.css');
  fs.writeFileSync(path.join(out, 'fonts.css'), css);
}

export function build() {
  const siteUrl = (process.env.SITE_URL ?? '').replace(/\/$/, '');
  const book = JSON.parse(fs.readFileSync(path.join(root, 'src/data/book.json'), 'utf8'));
  book.siteTr = JSON.parse(fs.readFileSync(path.join(root, 'src/data/site-translations.json'), 'utf8'));
  const mediaPath = path.join(root, 'src/data/color-media.json');
  if (fs.existsSync(mediaPath)) {
    const media = JSON.parse(fs.readFileSync(mediaPath, 'utf8'));
    if (process.env.MEDIA_BASE_URL != null) media.baseUrl = process.env.MEDIA_BASE_URL.replace(/\/$/, '');
    book.media = media;
  }
  const books = JSON.parse(fs.readFileSync(path.join(root, 'src/data/books.json'), 'utf8'));
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
  copyDir(path.join(root, 'public'), dist);
  const hashed = (src, name, ext) => {
    const buf = fs.readFileSync(src);
    const file = `${name}.${crypto.createHash('sha1').update(buf).digest('hex').slice(0, 10)}.${ext}`;
    fs.writeFileSync(path.join(dist, file), buf);
    return `/${file}`;
  };
  assets.css = hashed(path.join(root, 'src/styles.css'), 'app', 'css');
  assets.js = hashed(path.join(dist, 'app.js'), 'app', 'js');
  fs.rmSync(path.join(dist, 'app.js'));
  const manifestFile = path.join(root, 'src/data/font-manifest.json');
  assets.fonts = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : null;
  buildFonts();
  const { P, pages } = buildPages(book, books, { siteUrl });
  for (const [file, html] of pages) {
    const target = path.join(dist, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, html);
  }
  fs.writeFileSync(path.join(dist, 'search.json'), JSON.stringify(searchIndex(P)));
  const urls = ['/', '/jing/', '/tu/', '/shu/', '/about/', ...P.chapters.map((c) => chapterPath(c.n)), ...P.figs.map((f) => figPath(f.id))];
  if (siteUrl) {
    fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${siteUrl}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  }
  fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
  console.log(`built ${pages.size} pages → dist/`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) build();

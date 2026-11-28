/* global document, NodeFilter, getComputedStyle, process, __dirname */
// Collect, for every built page, the characters drawn in the serif and the brush font.
// Usage: npm run build && npm run preview & node scripts/fonts/collect-chars.cjs > /tmp/chars.json
// Needs Playwright (not a project dependency).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const dist = path.join(__dirname, '../../dist');
const base = process.env.BASE ?? 'http://localhost:4173';

function pages(dir, rel = '/') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...pages(path.join(dir, e.name), rel + e.name + '/'));
    else if (e.name === 'index.html') out.push(rel);
  }
  return out;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.route('**/*.{webp,woff2,png,jpg}', (r) => r.abort());
  const result = {};
  for (const url of pages(dist)) {
    await p.goto(base + url, { waitUntil: 'domcontentloaded' });
    result[url] = await p.evaluate(() => {
      const serif = new Set(), brush = new Set();
      const add = (set, s) => { for (const ch of s) if (ch.codePointAt(0) >= 0x20) set.add(ch); };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const fam = getComputedStyle(n.parentElement).fontFamily;
        add(/Brush/.test(fam.split(',')[0]) ? brush : serif, n.data);
      }
      // Text inserted at runtime: lightbox captions and the daily figure use the brush font.
      for (const el of document.querySelectorAll('[data-cap]')) add(brush, el.dataset.cap);
      const daily = document.querySelector('[data-figs]');
      if (daily) for (const f of JSON.parse(daily.dataset.figs)) { add(brush, f.n + f.nt); add(serif, f.k); }
      add(serif, document.title);
      for (const el of document.querySelectorAll('[placeholder]')) add(serif, el.placeholder);
      add(serif, '繁简昼夜 0123456789');
      return { serif: [...serif].join(''), brush: [...brush].join('') };
    });
  }
  process.stdout.write(JSON.stringify(result));
  await b.close();
})();

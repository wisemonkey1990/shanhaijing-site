import { Converter } from 'opencc-js';

const t2s = Converter({ from: 't', to: 'cn' });

export const KINDS = [
  { key: '神', label: '神怪', desc: '山神、海神与异神' },
  { key: '異域', label: '异域', desc: '海外海内诸国与异人' },
  { key: '獸', label: '异兽', desc: '走兽怪兽' },
  { key: '禽', label: '奇禽', desc: '飞鸟怪鸟' },
  { key: '鱗介', label: '鳞介', desc: '鱼、蛇、龟与水族' },
];
const kindLabel = Object.fromEntries(KINDS.map((k) => [k.key, k.label]));

export const SITE_TITLE = '山海经';
export const SOURCES = {
  text: { name: '维基文库《山海经》（四库全书本、郭璞注）', url: 'https://zh.wikisource.org/wiki/山海經' },
  trans: { name: '国学梦·山海经', url: 'https://www.guoxuemeng.com/guoxue/shanhaijing/' },
  images: {
    name: '清·吴任臣《增补绘像山海经广注》（乾隆五十一年金阊书业堂刻本，多伦多大学藏，Internet Archive 扫描）',
    url: 'https://archive.org/details/q_063_zengbu_v02_0001',
  },
};

export function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function toS(t) { return t2s(t); }

/** 简繁双写：页面上用 CSS 切换，默认简体 */
export function dual(t, s = t2s(t)) {
  if (t === s) return esc(t);
  return `<span class="t-s" lang="zh-Hans">${esc(s)}</span><span class="t-t" lang="zh-Hant">${esc(t)}</span>`;
}

function renderPara(p) {
  const chars = Array.from(p.t);
  const sChars = Array.from(p.s);
  const notes = [...(p.notes ?? [])].sort((a, b) => a[0] - b[0]);
  let out = '';
  let last = 0;
  const seg = (from, to) => dual(chars.slice(from, to).join(''), sChars.slice(from, to).join(''));
  for (const [pos, nt, ns] of notes) {
    const at = Math.min(Math.max(pos, last), chars.length);
    out += seg(last, at);
    out += `<span class="zn" tabindex="0" role="button" aria-label="郭璞注"><i>注</i><span class="zn-body">${dual(nt, ns)}</span></span>`;
    last = at;
  }
  out += seg(last, chars.length);
  return out;
}

export function figPath(id) { return `/tu/${id}/`; }
export function chapterPath(n) { return `/jing/${n}/`; }

export function prepare(book) {
  const siteTr = book.siteTr ?? {};
  const chapters = book.chapters.map((c) => ({
    ...c,
    name_s: c.name_s ?? t2s(c.name_t),
    units: c.units.map((u) => (!u.tr && siteTr[`${c.n}:${u.a}`] ? { ...u, tr: siteTr[`${c.n}:${u.a}`], trSite: true } : u)),
  }));
  const figs = book.figs.map((f) => ({
    ...f,
    name_s: f.name_t ? t2s(f.name_t) : null,
    label: f.name_t ?? '未识名',
    kindLabel: kindLabel[f.kind],
  }));
  const figByPara = new Map();
  for (const f of figs) {
    if (f.ci == null) continue;
    const key = `${f.ci}:${f.pi}`;
    if (!figByPara.has(key)) figByPara.set(key, []);
    figByPara.get(key).push(f);
  }
  return { chapters, figs, figByPara };
}

const NAV = [
  ['/jing/', '篇目'],
  ['/tu/', '图鉴'],
  ['/shu/', '延伸书目'],
  ['/search/', '检索'],
];

// Set by the build: hashed asset URLs and the per-page font subset manifest.
export const assets = { css: '/app.css', js: '/app.js', fonts: null };

function fontFaces(path) {
  const m = assets.fonts;
  if (!m) return '';
  const fam = { serif: 'Shj Serif', brush: 'Shj Brush', rare1: 'Shj Rare', rare2: 'Shj Rare', rare3: 'Shj Rare' };
  const face = (kind, f) => `@font-face{font-family:'${fam[kind]}';src:url(/fonts/sub/${f.file}) format('woff2');font-display:swap;unicode-range:${f.range}}`;
  const page = m.pages[path] ?? {};
  const list = [];
  for (const kind of ['serif', 'brush', 'rare1', 'rare2', 'rare3']) {
    if (m.core[kind]) list.push(face(kind, m.core[kind]));
    if (page[kind]) list.push(face(kind, page[kind]));
  }
  const preload = m.core.serif ? `<link rel="preload" href="/fonts/sub/${m.core.serif.file}" as="font" type="font/woff2" crossorigin>\n` : '';
  return `${preload}<style>${list.join('')}</style>`;
}

export function layout({ title, description = '', body, path = '/', siteUrl = '', bodyClass = '', ogImage = '' }) {
  const canonical = siteUrl ? `<link rel="canonical" href="${esc(siteUrl + path)}">` : '';
  const og = ogImage && siteUrl ? `<meta property="og:image" content="${esc(siteUrl + ogImage)}">` : '';
  return `<!doctype html>
<html lang="zh-Hans" data-theme="auto" data-script="s">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#f3eddf" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#13110e" media="(prefers-color-scheme: dark)">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
${og}
${canonical}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${fontFaces(path)}
<link rel="stylesheet" href="${assets.css}">
<link rel="stylesheet" href="/fonts/fonts.css" media="print" onload="this.media='all'">
<script>
try{var d=document.documentElement,t=localStorage.getItem('shj-theme'),s=localStorage.getItem('shj-script');
if(t)d.dataset.theme=t;if(s)d.dataset.script=s;
if(localStorage.getItem('shj-trans')==='off')d.classList.add('no-trans');
if(localStorage.getItem('shj-zhu')==='on')d.classList.add('show-zhu');}catch(e){}
</script>
</head>
<body class="${esc(bodyClass)}">
<a class="skip" href="#main">跳到正文</a>
<header class="site-head">
  <a class="brand" href="/" aria-label="山海经 首页"><span class="seal" aria-hidden="true">山<br>海</span><span class="brand-name">山海经</span></a>
  <nav class="site-nav" aria-label="主导航">
    ${NAV.map(([href, label]) => `<a href="${href}"${path === href || (href !== '/' && path.startsWith(href)) ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
  </nav>
  <div class="head-tools">
    <button class="tool" type="button" data-act="script" aria-label="简繁切换" title="简 / 繁"><span class="t-s">繁</span><span class="t-t">简</span></button>
    <button class="tool" type="button" data-act="theme" aria-label="昼夜切换" title="昼 / 夜"><span class="ico-day">夜</span><span class="ico-night">昼</span></button>
  </div>
</header>
<main id="main">
${body}
</main>
<footer class="site-foot">
  <div class="foot-inner">
    <p class="foot-title">山海经</p>
    <p>原文取自<a href="${SOURCES.text.url}" rel="noopener">维基文库</a>，今译取自<a href="${SOURCES.trans.url}" rel="noopener">国学梦</a>，配图取自清代吴任臣《增补绘像山海经广注》（公版）。</p>
    <p><a href="/about/">来源与说明</a> · <a href="/shu/">延伸书目</a> · <a href="https://github.com/wisemonkey1990/shanhaijing-site" rel="noopener">源码</a></p>
  </div>
</footer>
<dialog id="lightbox" aria-label="图版"><button class="lb-close" type="button" aria-label="关闭">×</button><div class="lb-body"></div></dialog>
<script src="${assets.js}" defer></script>
</body>
</html>`;
}

function plate(f, { size = 'thumb', eager = false, sizes = '' } = {}) {
  const src = size === 'thumb' ? `/thumb/${f.id}.webp` : `/img/${f.id}.webp`;
  const w = size === 'thumb' ? 360 : f.w;
  const h = size === 'thumb' ? Math.round((f.h * 360) / f.w) : f.h;
  const alt = f.name_t ? `${f.name_s}（古图：${f.kindLabel}）` : `古图（${f.kindLabel}）`;
  const load = eager ? 'fetchpriority="high"' : 'loading="lazy"';
  const set = size === 'full' && sizes ? ` srcset="/thumb/${f.id}.webp 360w, /img/${f.id}.webp ${f.w}w" sizes="${sizes}"` : '';
  return `<img src="${src}"${set} width="${w}" height="${h}" ${load} decoding="async" alt="${esc(alt)}">`;
}

function figCard(f, eager = false) {
  return `<a class="card-fig" href="${figPath(f.id)}" data-kind="${esc(f.kind)}">
  <span class="cf-img">${plate(f, { eager })}</span>
  <span class="cf-name">${f.name_t ? dual(f.name_t, f.name_s) : '未识名'}</span>
  <span class="cf-kind">${f.kindLabel}</span>
</a>`;
}

// 每篇封面图（public/cover/，由 scripts/make-covers.py 生成）
const COVERS = { 1: 'b085', 2: 'b069', 3: 'b038', 4: 'b043', 5: 'a096', 6: 'a113', 7: 'a100', 8: 'a103', 9: 'a105', 10: 'b112', 11: 'a107', 12: 'b053', 13: 'a108', 14: 'b054', 15: 'b057', 16: 'a132', 17: 'a109', 18: 'a133' };

export function homePage(P, ctx) {
  const { chapters, figs } = P;
  const named = figs.filter((f) => f.name_t);
  const hero = (id) => figs.find((f) => f.id === id);
  const jiuwei = hero('b011');
  const yinglong = hero('b114');
  const shan = chapters.filter((c) => c.group === '山经');
  const hai = chapters.filter((c) => c.group === '海经');
  const chapCard = (c) => {
    const nFig = figs.filter((f) => f.ci === c.n - 1).length;
    const cover = figs.find((f) => f.id === COVERS[c.n]);
    return `<a class="scroll-card${cover ? ' has-cover' : ''}" href="${chapterPath(c.n)}">
  <span class="sc-no">${['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八'][c.n]}</span>
  <span class="sc-name">${dual(c.name_t, c.name_s)}</span>
  ${cover ? `<span class="sc-cover"><img src="/cover/${cover.id}.webp" width="240" height="300" loading="lazy" decoding="async" alt="${esc(cover.name_s)}"></span>` : ''}
  <span class="sc-meta">${c.paras.length} 段${nFig ? ` · ${nFig} 图` : ''}</span>
</a>`;
  };
  const today = named[0];
  const body = `
<div class="hero-track">
<section class="hero" aria-label="山海经">
  <div class="hero-sky" aria-hidden="true"></div>
  <svg class="hero-art" viewBox="0 0 1600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" data-px="sun">
    <defs>
      <filter id="ink"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="3" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26"/></filter>
      <filter id="ink2"><feTurbulence type="fractalNoise" baseFrequency="0.02 0.05" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="16"/></filter>
      <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--hill-3)" stop-opacity=".55"/><stop offset="1" stop-color="var(--hill-3)" stop-opacity="0"/></linearGradient>
      <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--hill-2)" stop-opacity=".75"/><stop offset="1" stop-color="var(--hill-2)" stop-opacity="0"/></linearGradient>
      <linearGradient id="m3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--hill-1)" stop-opacity=".95"/><stop offset="1" stop-color="var(--hill-1)" stop-opacity="0"/></linearGradient>
    </defs>
    <circle class="sun" cx="1180" cy="190" r="86"/>
  </svg>
  <svg class="hero-art" viewBox="0 0 1600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" data-px="far">
    <g filter="url(#ink2)"><path class="hill far" fill="url(#m1)" d="M0 420 L110 330 L190 380 L300 270 L380 340 L470 300 L610 400 L720 310 L860 390 L980 290 L1100 380 L1220 320 L1340 400 L1450 330 L1600 410 L1600 720 L0 720Z"/></g>
  </svg>
  <svg class="hero-art" viewBox="0 0 1600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" data-px="mid">
    <g filter="url(#ink)"><path class="hill mid" fill="url(#m2)" d="M0 520 L90 440 L200 500 L330 380 L430 470 L560 400 L700 520 L820 430 L960 500 L1080 410 L1210 520 L1340 440 L1480 510 L1600 450 L1600 720 L0 720Z"/></g>
  </svg>
  <svg class="hero-art" viewBox="0 0 1600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" data-px="near">
    <g filter="url(#ink)"><path class="hill near" fill="url(#m3)" d="M0 610 L130 540 L260 600 L420 500 L560 590 L700 540 L860 620 L1010 530 L1150 610 L1320 520 L1460 590 L1600 540 L1600 720 L0 720Z"/></g>
    <g class="waves">
      <path d="M0 668 C120 650 220 686 340 668 S560 650 680 668 S900 686 1020 668 S1240 650 1360 668 S1520 686 1600 668"/>
      <path d="M0 694 C140 676 240 712 380 694 S620 676 760 694 S1000 712 1140 694 S1400 676 1600 694"/>
    </g>
  </svg>
  <div class="hero-beasts" aria-hidden="true">
    ${jiuwei ? `<img class="beast b1" src="/ink/${jiuwei.id}.webp" alt="" decoding="async">` : ''}
    ${yinglong ? `<img class="beast b2" src="/ink/${yinglong.id}.webp" alt="" decoding="async">` : ''}
  </div>
  <div class="hero-inner">
    <h1 class="hero-title" aria-label="山海经"><span>山</span><span>海</span><span>经</span></h1>
    <p class="hero-sub">山经五篇，海经十三篇<br>原文·今译·古图·延伸书目</p>
    <p class="hero-cta"><a class="btn primary" href="/jing/1/">入卷 · 南山经</a><a class="btn" href="/tu/">看图鉴</a></p>
  </div>
  <p class="hero-credit" aria-hidden="true">图：清·吴任臣《增补绘像山海经广注》</p>
</section>
</div>

<section class="wrap block" aria-labelledby="h-shan">
  <header class="block-head"><h2 id="h-shan">山经 <small>五篇</small></h2><p>以山为纲：自南而西，由北而东，终于中央，一山一山地走下去。</p></header>
  <div class="scroll-grid">${shan.map(chapCard).join('')}</div>
</section>
<section class="wrap block" aria-labelledby="h-hai">
  <header class="block-head"><h2 id="h-hai">海经 <small>十三篇</small></h2><p>四海之外、四海之内、大荒之中、海内之经——国与人，神与兽。</p></header>
  <div class="scroll-grid hai">${hai.map(chapCard).join('')}</div>
</section>

<section class="wrap block" aria-labelledby="h-tu">
  <header class="block-head"><h2 id="h-tu">图鉴 <small>${figs.length} 幅古图</small></h2><p>左图右史。以下为清人吴任臣《增补绘像山海经广注》所附绘像。</p></header>
  <div class="kind-row">${KINDS.map((k) => `<a class="kind-pill" href="/tu/?kind=${encodeURIComponent(k.key)}"><b>${k.label}</b><span>${figs.filter((f) => f.kind === k.key).length}</span></a>`).join('')}</div>
  <div class="fig-strip" role="list">${named.slice(0, 14).map((f) => `<div role="listitem">${figCard(f)}</div>`).join('')}</div>
  <p class="more"><a href="/tu/">浏览全部图鉴 →</a></p>
</section>

<section class="wrap block daily" aria-labelledby="h-day">
  <header class="block-head"><h2 id="h-day">今日一图</h2></header>
  <div class="daily-card" id="daily" data-figs='${esc(JSON.stringify(named.map((f) => ({ id: f.id, n: f.name_s, nt: f.name_t, k: f.kindLabel }))))}'>
    <a class="daily-img" href="${figPath(today.id)}"><img src="/img/${today.id}.webp" width="${today.w}" height="${today.h}" alt="${esc(today.name_s)}" decoding="async"></a>
    <div class="daily-text"><p class="eyebrow">${today.kindLabel}</p><p class="daily-name">${dual(today.name_t, today.name_s)}</p><a href="${figPath(today.id)}">读原文 →</a></div>
  </div>
</section>

<section class="wrap block books" aria-labelledby="h-books">
  <header class="block-head"><h2 id="h-books">延伸书目</h2><p>注疏、图本与相关典籍，顺着一本书，读到更多的书。</p></header>
  <p><a class="btn" href="/shu/">打开书目</a></p>
</section>`;
  return layout({
    title: '山海经 · 原文 今译 古图',
    description: '《山海经》全文：山经五篇、海经十三篇，附今译、清代绘像古图与延伸书目。',
    body,
    path: '/',
    siteUrl: ctx.siteUrl,
    bodyClass: 'home',
  });
}

export function chapterIndexPage(P, ctx) {
  const { chapters, figs } = P;
  const group = (g) => chapters.filter((c) => c.group === g);
  const row = (c) => `<li><a href="${chapterPath(c.n)}"><span class="ci-no">${c.n}</span><span class="ci-name">${dual(c.name_t, c.name_s)}</span><span class="ci-secs">${c.heads_t.filter((h) => !/註釋/.test(h)).length > 1 ? c.heads_t.filter((h) => !/註釋/.test(h)).map((h) => dual(h)).join(' · ') : ''}</span><span class="ci-meta">${c.paras.length} 段 · ${figs.filter((f) => f.ci === c.n - 1).length} 图</span></a></li>`;
  const body = `<div class="wrap page-head"><p class="eyebrow">目录</p><h1>篇目</h1><p class="lede">《山海经》十八篇：山经（五藏山经）五篇，海经十三篇。</p></div>
<div class="wrap two-col">
<section><h2 class="sub">山经</h2><ol class="ci-list">${group('山经').map(row).join('')}</ol></section>
<section><h2 class="sub">海经</h2><ol class="ci-list">${group('海经').map(row).join('')}</ol></section>
</div>`;
  return layout({ title: '篇目 · 山海经', description: '山海经十八篇目录。', body, path: '/jing/', siteUrl: ctx.siteUrl });
}

export function chapterPage(P, ctx, c) {
  const { chapters, figs, figByPara } = P;
  const idx = c.n - 1;
  const prev = chapters[idx - 1];
  const next = chapters[idx + 1];
  const secTitles = c.heads_t.filter((h) => !/註釋|注释/.test(h));
  const secsS = c.heads_s.filter((h) => !/註釋|注释/.test(h));
  const figCount = figs.filter((f) => f.ci === idx).length;
  const unitHtml = c.units.map((u, ui) => {
    let orig = '';
    const unitFigs = [];
    for (let i = u.a; i < u.b; i++) {
      const p = c.paras[i];
      const prevSec = i > 0 ? c.paras[i - 1].sec : null;
      if (secTitles.length > 1 && p.sec !== prevSec && p.sec < secTitles.length) {
        orig += `<h3 class="sec" id="sec-${p.sec}">${dual(secTitles[p.sec], secsS[p.sec])}</h3>`;
      }
      orig += `<p class="yuan" id="p${i + 1}">${renderPara(p)}</p>`;
      for (const f of figByPara.get(`${idx}:${i}`) ?? []) unitFigs.push(f);
    }
    const plates = unitFigs.length
      ? `<div class="plates">${unitFigs.map((f) => `<figure class="plate"><a href="${figPath(f.id)}" data-lightbox="${f.id}" data-cap="${esc(f.name_s ?? '古图')}" data-full="/img/${f.id}.webp">${plate(f)}${f.name_t ? `<span class="seal" aria-hidden="true">${dual(f.name_t, f.name_s)}</span>` : ''}</a><figcaption>${f.name_t ? dual(f.name_t, f.name_s) : '古图'}<small>${f.kindLabel}</small></figcaption></figure>`).join('')}</div>`
      : '';
    const trans = u.tr
      ? `<div class="jinyi${u.trSite ? ' site' : ''}"><span class="tag">${u.trSite ? '今译 · 本站补译' : '今译'}</span><p>${esc(u.tr)}</p></div>`
      : `<div class="jinyi empty"><span class="tag">今译</span><p>这一段暂时没有今译。</p></div>`;
    return `<article class="unit" id="u${ui + 1}"><div class="u-yuan">${orig}${plates}</div>${trans}</article>`;
  }).join('\n');
  const toc = secTitles.length > 1
    ? `<nav class="sec-toc" aria-label="本篇分节">${secTitles.map((h, i) => `<a href="#sec-${i}">${dual(h, secsS[i])}</a>`).join('')}</nav>`
    : '';
  const body = `
<div class="progress" aria-hidden="true"><i></i></div>
<header class="chap-head">
  <div class="wrap">
    <p class="eyebrow">${c.group} · 第 ${c.n} 篇</p>
    <h1 class="chap-title">${dual(c.name_t, c.name_s)}</h1>
    <p class="chap-meta">${c.paras.length} 段原文${figCount ? ` · ${figCount} 幅古图` : ''}</p>
    ${toc}
    <div class="read-tools" role="group" aria-label="阅读设置">
      <button type="button" class="chip" data-act="trans" aria-pressed="true">今译</button>
      <button type="button" class="chip" data-act="zhu" aria-pressed="false">郭璞注</button>
    </div>
  </div>
</header>
<div class="wrap reading">
${unitHtml}
</div>
<nav class="wrap chap-nav" aria-label="上一篇下一篇">
  ${prev ? `<a class="prev" href="${chapterPath(prev.n)}"><small>上一篇</small>${dual(prev.name_t, prev.name_s)}</a>` : '<span></span>'}
  ${next ? `<a class="next" href="${chapterPath(next.n)}"><small>下一篇</small>${dual(next.name_t, next.name_s)}</a>` : '<span></span>'}
</nav>
<section class="wrap block ext" aria-labelledby="h-ext">
  <h2 id="h-ext" class="sub">延伸阅读</h2>
  <p>${c.group === '山经' ? '《山经》记山川道里与物产，可与《水经注》《尔雅·释地》对读；' : '《海经》写四海内外的国与人，可与《淮南子·地形训》《穆天子传》对读；'}注疏可看郭璞注、郝懿行《笺疏》、袁珂《校注》。<a href="/shu/">打开完整书目 →</a></p>
  ${figCount ? `<p>本篇有 ${figCount} 幅古图：${figs.filter((f) => f.ci === idx && f.name_t).slice(0, 12).map((f) => `<a href="${figPath(f.id)}">${dual(f.name_t, f.name_s)}</a>`).join('、')}${figCount > 12 ? ' 等' : ''}。</p>` : ''}
</section>`;
  return layout({
    title: `${c.name_s} · 山海经`,
    description: `《山海经·${c.name_s}》原文、今译与古图。`,
    body,
    path: chapterPath(c.n),
    siteUrl: ctx.siteUrl,
    bodyClass: 'chapter',
  });
}

export function bestiaryPage(P, ctx) {
  const { figs } = P;
  const body = `<div class="wrap page-head"><p class="eyebrow">左图右史</p><h1>图鉴</h1><p class="lede">${figs.length} 幅清代绘像，按神怪、异域、异兽、奇禽、鳞介分类，点开可读对应原文。</p></div>
<div class="wrap">
  <div class="filters" role="group" aria-label="分类筛选">
    <button type="button" class="chip on" data-kind="">全部</button>
    ${KINDS.map((k) => `<button type="button" class="chip" data-kind="${esc(k.key)}">${k.label}</button>`).join('')}
    <input id="fig-q" type="search" placeholder="按名称筛选" aria-label="按名称筛选" autocomplete="off">
  </div>
  <div class="fig-grid" id="fig-grid">
    ${figs.map((f, i) => `<div class="fg-item" data-kind="${esc(f.kind)}" data-name="${esc((f.name_s ?? '') + (f.name_t ?? ''))}">${figCard(f, i < 6)}</div>`).join('')}
  </div>
  <p class="muted" id="fig-none" hidden>没有找到匹配的图。</p>
</div>`;
  return layout({ title: '图鉴 · 山海经', description: '山海经古图图鉴：神怪、异域、异兽、奇禽、鳞介。', body, path: '/tu/', siteUrl: ctx.siteUrl });
}

export function figurePage(P, ctx, f) {
  const { chapters, figs } = P;
  const c = f.ci != null ? chapters[f.ci] : null;
  let passage;
  if (c) {
    const u = c.units.find((x) => f.pi >= x.a && f.pi < x.b);
    const p = c.paras[f.pi];
    passage = `<section class="passage"><h2 class="sub">原文 <small>${dual(c.name_t, c.name_s)}</small></h2>
<p class="yuan">${renderPara(p)}</p>
${u?.tr ? `<div class="jinyi"><span class="tag">${u.trSite ? '今译 · 本站补译' : '今译'}</span><p>${esc(u.tr)}</p></div>` : ''}
<p><a class="btn" href="${chapterPath(c.n)}#p${f.pi + 1}">在「${dual(c.name_t, c.name_s)}」中阅读 →</a></p></section>`;
  } else {
    passage = `<section class="passage"><h2 class="sub">原文</h2><p class="muted">这幅图的题名与正文的写法略有出入，暂未找到对应的原文段落。图上自带的题记（名称、形貌、所出之山）可直接参看。</p></section>`;
  }
  const same = figs.filter((x) => x.id !== f.id && ((c && x.ci === f.ci) || (!c && x.kind === f.kind))).slice(0, 8);
  const idx = figs.findIndex((x) => x.id === f.id);
  const prev = figs[idx - 1];
  const next = figs[idx + 1];
  const body = `<div class="wrap fig-page">
  <nav class="crumb" aria-label="面包屑"><a href="/tu/">图鉴</a> · <a href="/tu/?kind=${encodeURIComponent(f.kind)}">${f.kindLabel}</a></nav>
  <div class="fig-layout">
    <figure class="fig-big"><a href="/img/${f.id}.webp" data-lightbox="${f.id}" data-cap="${esc(f.name_s ?? '古图')}" data-full="/img/${f.id}.webp">${plate(f, { size: 'full', eager: true, sizes: '(max-width: 380px) 360px, 600px' })}</a>
      <figcaption>清·吴任臣《增补绘像山海经广注》卷首绘像</figcaption></figure>
    <div class="fig-info">
      <p class="eyebrow">${f.kindLabel}</p>
      <h1>${f.name_t ? dual(f.name_t, f.name_s) : '古图（未识名）'}</h1>
      ${passage}
    </div>
  </div>
  ${same.length ? `<section class="block"><h2 class="sub">${c ? `同在「${dual(c.name_t, c.name_s)}」` : '同类'}</h2><div class="fig-strip">${same.map((x) => `<div>${figCard(x)}</div>`).join('')}</div></section>` : ''}
  <nav class="chap-nav" aria-label="上一幅下一幅">
    ${prev ? `<a class="prev" href="${figPath(prev.id)}"><small>上一幅</small>${dual(prev.label)}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="${figPath(next.id)}"><small>下一幅</small>${dual(next.label)}</a>` : '<span></span>'}
  </nav>
</div>`;
  const title = f.name_t ? `${f.name_s} · 山海经图鉴` : `古图 · 山海经图鉴`;
  return layout({ title, description: f.name_t ? `山海经「${f.name_s}」古图与原文。` : '山海经古图。', body, path: figPath(f.id), siteUrl: ctx.siteUrl, ogImage: `/img/${f.id}.webp` });
}

export function booksPage(P, ctx, books) {
  const body = `<div class="wrap page-head"><p class="eyebrow">顺藤摸瓜</p><h1>延伸书目</h1><p class="lede">想把《山海经》读深一点，可以从这些书读起。</p></div>
<div class="wrap">
${books.groups.map((g) => `<section class="block"><h2 class="sub">${g.title}</h2><p class="muted">${g.intro}</p>
<ul class="book-list">${g.items.map((b) => `<li><div class="b-title">《${b.title}》</div><div class="b-by">${b.author} · ${b.era}</div><p>${b.note}</p></li>`).join('')}</ul></section>`).join('')}
<p class="muted">书目说明为本站整理，条目的版本与年代以通行说法为准，欢迎指正。</p>
</div>`;
  return layout({ title: '延伸书目 · 山海经', description: '山海经注疏、图本与相关典籍。', body, path: '/shu/', siteUrl: ctx.siteUrl });
}

export function searchPage(P, ctx) {
  const body = `<div class="wrap page-head"><p class="eyebrow">检索</p><h1>检索</h1><p class="lede">搜索原文、今译和古图名称（简繁皆可）。</p></div>
<div class="wrap"><form class="search-form" role="search" onsubmit="return false"><input id="q" type="search" placeholder="例如：九尾、青丘、不死" autocomplete="off" autofocus aria-label="检索"></form>
<div id="results" class="results" aria-live="polite"></div></div>`;
  return layout({ title: '检索 · 山海经', description: '检索山海经原文、今译与古图。', body, path: '/search/', siteUrl: ctx.siteUrl });
}

export function aboutPage(P, ctx) {
  const body = `<div class="wrap page-head"><p class="eyebrow">说明</p><h1>来源与说明</h1></div>
<div class="wrap prose">
<h2 class="sub">原文</h2><p>取自<a href="${SOURCES.text.url}" rel="noopener">${SOURCES.text.name}</a>。《山海经》为先秦古籍，原文属公有领域；郭璞注同。正文按维基文库的分段和异体字呈现，简体版由繁体自动转换，个别生僻字沿用原字。</p>
<h2 class="sub">今译</h2><p>取自<a href="${SOURCES.trans.url}" rel="noopener">${SOURCES.trans.name}</a>，按段与原文对齐。该站有十几处段落缺今译（主要在南山经后半、海内东经和大荒北经），由本站据原文补译，页面上标为「本站补译」。</p>
<h2 class="sub">配图</h2><p>全部来自${SOURCES.images.name}。图为清代木刻绘像，原书页面上自带名称、形貌与所出之山的题记。图版属公有领域，本站只做裁切与压缩。</p>
<h2 class="sub">更正</h2><p>发现文字或图名有误，请到<a href="https://github.com/wisemonkey1990/shanhaijing-site/issues" rel="noopener">GitHub</a>提意见。</p>
</div>`;
  return layout({ title: '来源与说明 · 山海经', description: '山海经站点的内容来源与说明。', body, path: '/about/', siteUrl: ctx.siteUrl });
}

export function notFoundPage(ctx) {
  const body = `<div class="wrap page-head"><p class="eyebrow">404</p><h1>此处无山，亦无海</h1><p class="lede"><a href="/">回到首页</a> · <a href="/jing/">看篇目</a></p></div>`;
  return layout({ title: '未找到 · 山海经', body, path: '/404', siteUrl: ctx.siteUrl });
}

export function searchIndex(P) {
  const items = [];
  for (const c of P.chapters) {
    c.units.forEach((u) => {
      for (let i = u.a; i < u.b; i++) {
        const p = c.paras[i];
        items.push({ k: 'p', c: c.n, i: i + 1, ct: c.name_s, t: p.t, s: p.s, y: i === u.a ? (u.tr ?? '') : '' });
      }
    });
  }
  for (const f of P.figs) if (f.name_t) items.push({ k: 'f', id: f.id, t: f.name_t, s: f.name_s, kd: f.kindLabel });
  return items;
}

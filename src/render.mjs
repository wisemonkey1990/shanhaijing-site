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


// 画卷题名常被截断（如「…名犀：还」），说明文字又与题名重复；整理成题名 + 可选的补充句。
function sceneText(s) {
  const title = String(s.title ?? '').replace(/[：:，,、][^。：:，,、]{0,2}$/, '').trim();
  let rest = String(s.caption ?? '').trim();
  if (rest.startsWith(title)) rest = rest.slice(title.length);
  else if (rest.replace(/[。\s]+$/, '') === String(s.title ?? '').trim()) rest = '';
  rest = rest.replace(/^[。，、：:；\s]+/, '');
  const desc = /。$/.test(rest) && rest.length >= 6 ? rest : '';
  return { title, desc };
}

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

  const media = book.media ?? { baseUrl: '', maps: [], beasts: [], scenes: [], sources: {} };
  const mediaBase = (media.baseUrl ?? '').replace(/\/$/, '');
  const maps = media.maps ?? [];
  const beasts = (media.beasts ?? []).map((b) => ({
    ...b,
    chapName: chapters[b.ci]?.name_s ?? '',
    chapNum: (b.ci ?? 0) + 1,
  }));
  const scenes = (media.scenes ?? []).map((s) => ({
    ...s,
    ...sceneText(s),
    chapName: chapters[s.ci]?.name_s ?? '',
    chapNum: (s.ci ?? 0) + 1,
  }));

  const mapsByChap = new Map();
  for (const m of maps) {
    for (const ci of m.chapters ?? []) {
      if (!mapsByChap.has(ci)) mapsByChap.set(ci, []);
      mapsByChap.get(ci).push(m);
    }
  }
  const beastsByPara = new Map();
  const compareByFig = new Map();
  const addCompare = (fid, kind, item) => {
    if (!compareByFig.has(fid)) compareByFig.set(fid, { beasts: [], scenes: [] });
    compareByFig.get(fid)[kind].push(item);
  };
  for (const b of beasts) {
    const key = `${b.ci}:${b.pi}`;
    if (!beastsByPara.has(key)) beastsByPara.set(key, []);
    beastsByPara.get(key).push(b);
    if (b.figId) addCompare(b.figId, 'beasts', b);
  }
  const scenesByPara = new Map();
  for (const s of scenes) {
    const key = `${s.ci}:${s.pi}`;
    if (!scenesByPara.has(key)) scenesByPara.set(key, []);
    scenesByPara.get(key).push(s);
    for (const fid of s.figIds ?? []) addCompare(fid, 'scenes', s);
  }
  const unpairedBeasts = beasts.filter((b) => !b.figId);

  return {
    chapters,
    figs,
    figByPara,
    mediaBase,
    mediaSources: media.sources ?? {},
    maps,
    beasts,
    scenes,
    mapsByChap,
    beastsByPara,
    scenesByPara,
    compareByFig,
    unpairedBeasts,
  };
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
if(localStorage.getItem('shj-zhu')==='on')d.classList.add('show-zhu');
if(localStorage.getItem('shj-color')==='off')d.classList.add('no-color');}catch(e){}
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
    <p>原文取自<a href="${SOURCES.text.url}" rel="noopener">维基文库</a>，今译取自<a href="${SOURCES.trans.url}" rel="noopener">国学梦</a>，古图取自清代吴任臣《增补绘像山海经广注》（公版），彩绘与路线图托管于独立图库域。</p>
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

function mediaUrl(P, kind, id, thumb = false) {
  const dir = thumb ? `${kind}-thumb` : kind;
  return `${P.mediaBase}/${dir}/${id}.webp`;
}

function figCard(P, f, eager = false) {
  const hasCompare = P.compareByFig.has(f.id);
  return `<a class="card-fig${hasCompare ? ' has-compare' : ''}" href="${figPath(f.id)}" data-kind="${esc(f.kind)}">
  <span class="cf-img">${plate(f, { eager })}${hasCompare ? '<span class="cf-badge" aria-label="含现代彩绘对照">彩</span>' : ''}</span>
  <span class="cf-name">${f.name_t ? dual(f.name_t, f.name_s) : '未识名'}</span>
  <span class="cf-kind">${f.kindLabel}${hasCompare ? ' · 对照' : ''}</span>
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
    const nMap = (P.mapsByChap.get(c.n - 1) ?? []).length;
    const cover = figs.find((f) => f.id === COVERS[c.n]);
    return `<a class="scroll-card${cover ? ' has-cover' : ''}" href="${chapterPath(c.n)}">
  <span class="sc-no">${['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八'][c.n]}</span>
  <span class="sc-name">${dual(c.name_t, c.name_s)}</span>
  ${cover ? `<span class="sc-cover"><img src="/cover/${cover.id}.webp" width="240" height="300" loading="lazy" decoding="async" alt="${esc(cover.name_s)}"></span>` : ''}
  <span class="sc-meta">${c.paras.length} 段${nFig ? ` · ${nFig} 图` : ''}${nMap ? ` · 舆图` : ''}</span>
</a>`;
  };
  const today = named[0];
  const compareCount = P.compareByFig.size;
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
    <p class="hero-sub">山经五篇，海经十三篇<br>原文·今译·古图·彩绘·路线图</p>
    <p class="hero-cta"><a class="btn primary" href="/jing/1/">入卷 · 南山经</a><a class="btn" href="/tu/">看图鉴</a></p>
  </div>
  <p class="hero-credit" aria-hidden="true">图：清·吴任臣《增补绘像山海经广注》</p>
</section>
</div>

<section class="wrap block" aria-labelledby="h-shan">
  <header class="block-head"><h2 id="h-shan">山经 <small>五篇</small></h2><p>以山为纲：自南而西，由北而东，终于中央，一山一山地走下去，每经均附考察路线全图。</p></header>
  <div class="scroll-grid">${shan.map(chapCard).join('')}</div>
</section>
<section class="wrap block" aria-labelledby="h-hai">
  <header class="block-head"><h2 id="h-hai">海经 <small>十三篇</small></h2><p>四海之外、四海之内、大荒之中、海内之经——国与人，神与兽。</p></header>
  <div class="scroll-grid hai">${hai.map(chapCard).join('')}</div>
</section>

<section class="wrap block" aria-labelledby="h-tu">
  <header class="block-head"><h2 id="h-tu">图鉴 <small>${figs.length} 古图 · ${compareCount} 古今对照</small></h2><p>左图右史。清代吴任臣木刻绘像与现代国风彩绘古今对读，另补录 ${P.unpairedBeasts.length} 幅彩绘异兽与 ${P.maps.length} 幅山海路线图。</p></header>
  <div class="kind-row">${KINDS.map((k) => `<a class="kind-pill" href="/tu/?kind=${encodeURIComponent(k.key)}"><b>${k.label}</b><span>${figs.filter((f) => f.kind === k.key).length}</span></a>`).join('')}${compareCount ? `<a class="kind-pill kind-pill-color" href="/tu/?compare=1"><b>古今对照</b><span>${compareCount}</span></a>` : ''}</div>
  <div class="fig-strip" role="list">${named.slice(0, 14).map((f) => `<div role="listitem">${figCard(P, f)}</div>`).join('')}</div>
  <p class="more"><a href="/tu/">浏览全部图鉴 →</a></p>
</section>

<section class="wrap block daily" aria-labelledby="h-day">
  <header class="block-head"><h2 id="h-day">今日一图</h2></header>
  <div class="daily-card" id="daily" data-figs='${esc(JSON.stringify(named.map((f) => ({ id: f.id, n: f.name_s, nt: f.name_t, k: f.kindLabel, c: P.compareByFig.has(f.id) ? 1 : 0 }))))}'>
    <a class="daily-img" href="${figPath(today.id)}"><img src="/img/${today.id}.webp" width="${today.w}" height="${today.h}" alt="${esc(today.name_s)}" decoding="async"></a>
    <div class="daily-text"><p class="eyebrow">${today.kindLabel}${P.compareByFig.has(today.id) ? ' · 古今对照' : ''}</p><p class="daily-name">${dual(today.name_t, today.name_s)}</p><a href="${figPath(today.id)}">读原文 →</a></div>
  </div>
</section>

<section class="wrap block books" aria-labelledby="h-books">
  <header class="block-head"><h2 id="h-books">延伸书目</h2><p>注疏、图本与相关典籍，顺着一本书，读到更多的书。</p></header>
  <p><a class="btn" href="/shu/">打开书目</a></p>
</section>`;
  return layout({
    title: '山海经 · 原文 今译 古图 彩绘',
    description: '《山海经》全文：山经五篇、海经十三篇，附今译、清代绘像古图、现代国风彩绘古今对照与考察路线图。',
    body,
    path: '/',
    siteUrl: ctx.siteUrl,
    bodyClass: 'home',
  });
}

export function chapterIndexPage(P, ctx) {
  const { chapters, figs } = P;
  const group = (g) => chapters.filter((c) => c.group === g);
  const row = (c) => {
    const idx = c.n - 1;
    const nFig = figs.filter((f) => f.ci === idx).length;
    const nBeast = P.beasts.filter((b) => b.ci === idx).length;
    const nMap = (P.mapsByChap.get(idx) ?? []).length;
    return `<li><a href="${chapterPath(c.n)}"><span class="ci-no">${c.n}</span><span class="ci-name">${dual(c.name_t, c.name_s)}</span><span class="ci-secs">${c.heads_t.filter((h) => !/註釋/.test(h)).length > 1 ? c.heads_t.filter((h) => !/註釋/.test(h)).map((h) => dual(h)).join(' · ') : ''}</span><span class="ci-meta">${c.paras.length} 段 · ${nFig} 古图${nBeast ? ` · ${nBeast} 彩绘` : ''}${nMap ? ` · ${nMap} 舆图` : ''}</span></a></li>`;
  };
  const body = `<div class="wrap page-head"><p class="eyebrow">目录</p><h1>篇目</h1><p class="lede">《山海经》十八篇：山经（五藏山经）五篇，海经十三篇，每篇均配考察路线图与古今图版。</p></div>
<div class="wrap two-col">
<section><h2 class="sub">山经</h2><ol class="ci-list">${group('山经').map(row).join('')}</ol></section>
<section><h2 class="sub">海经</h2><ol class="ci-list">${group('海经').map(row).join('')}</ol></section>
</div>`;
  return layout({ title: '篇目 · 山海经', description: '山海经十八篇目录。', body, path: '/jing/', siteUrl: ctx.siteUrl });
}

function renderChapterMaps(P, chapMaps) {
  if (!chapMaps.length) return '';
  const first = chapMaps[0];
  const tabs = chapMaps.length > 1
    ? `<div class="map-tabs" role="tablist" aria-label="本篇路线图切换">${chapMaps.map((m, i) => `<button type="button" class="chip map-tab${i === 0 ? ' on' : ''}" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" data-map-idx="${i}">${esc(m.title.replace(/路线图$/, ''))}</button>`).join('')}</div>`
    : '';
  const payload = chapMaps.map((m) => ({
    id: m.id,
    title: m.title,
    period: m.period,
    note: m.note,
    full: mediaUrl(P, 'map', m.id, false),
    thumb: mediaUrl(P, 'map', m.id, true),
    w: m.w,
    h: m.h,
  }));
  return `<section class="wrap chap-maps" id="chap-maps" aria-labelledby="h-chap-map" data-maps='${esc(JSON.stringify(payload))}'>
  <div class="cm-head">
    <div class="cm-title-wrap">
      <p class="eyebrow">舆图考据</p>
      <h2 id="h-chap-map" class="sub">本篇考察路线图 <small>${chapMaps.length > 1 ? `共 ${chapMaps.length} 幅 · 跨页全景` : '跨页全景'}</small></h2>
    </div>
    <button type="button" class="chip map-toggle" data-act="map-toggle" aria-expanded="true">收起路线图</button>
  </div>
  <div class="cm-body">
    ${tabs}
    <figure class="cm-stage">
      <a class="cm-link" href="${esc(mediaUrl(P, 'map', first.id, false))}" data-lightbox="map-${first.id}" data-cap="${esc(first.title)}" data-sub="${esc(`${first.period} · ${first.note}`)}" data-full="${esc(mediaUrl(P, 'map', first.id, false))}" data-wide="1" data-color="1">
        <img class="cm-img" src="${esc(mediaUrl(P, 'map', first.id, false))}" width="${first.w}" height="${first.h}" loading="lazy" decoding="async" alt="${esc(first.title)}">
        <span class="cm-zoom">点击放大全景</span>
      </a>
      <figcaption class="cm-cap">
        <strong class="cm-cap-title">${esc(first.title)}</strong>
        <span class="cm-cap-period">${esc(first.period)}</span>
        <span class="cm-cap-note">${esc(first.note)}</span>
      </figcaption>
    </figure>
  </div>
</section>`;
}

export function chapterPage(P, ctx, c) {
  const { chapters, figs, figByPara } = P;
  const idx = c.n - 1;
  const prev = chapters[idx - 1];
  const next = chapters[idx + 1];
  const secTitles = c.heads_t.filter((h) => !/註釋|注释/.test(h));
  const secsS = c.heads_s.filter((h) => !/註釋|注释/.test(h));
  const figCount = figs.filter((f) => f.ci === idx).length;
  const chapMaps = P.mapsByChap.get(idx) ?? [];
  const chapBeasts = P.beasts.filter((b) => b.ci === idx);
  const chapScenes = P.scenes.filter((s) => s.ci === idx);

  const unitHtml = c.units.map((u, ui) => {
    let orig = '';
    const unitFigs = [];
    const unitBeasts = [];
    const unitScenes = [];
    for (let i = u.a; i < u.b; i++) {
      const p = c.paras[i];
      const prevSec = i > 0 ? c.paras[i - 1].sec : null;
      if (secTitles.length > 1 && p.sec !== prevSec && p.sec < secTitles.length) {
        orig += `<h3 class="sec" id="sec-${p.sec}">${dual(secTitles[p.sec], secsS[p.sec])}</h3>`;
      }
      orig += `<p class="yuan" id="p${i + 1}">${renderPara(p)}</p>`;
      for (const f of figByPara.get(`${idx}:${i}`) ?? []) unitFigs.push(f);
      for (const b of P.beastsByPara.get(`${idx}:${i}`) ?? []) unitBeasts.push(b);
      for (const s of P.scenesByPara.get(`${idx}:${i}`) ?? []) unitScenes.push(s);
    }

    // 方案 C · 对页式：正文里不再插图；本段图版收进 .u-plates，
    // 桌面端由脚本放进右侧随读切换的「本段图版」窗，手机端在段内左右滑动。
    const ar = (w, h) => (w / h).toFixed(3);
    const ancIm = (f) => `<a class="pl-im anc" style="--ar:${ar(f.w, f.h)}" href="${figPath(f.id)}" data-lightbox="${f.id}" data-cap="${esc(f.name_s ?? '古图')}" data-sub="清·吴任臣《增补绘像山海经广注》" data-full="/img/${f.id}.webp">${plate(f)}</a>`;
    const colIm = (b) => {
      const full = mediaUrl(P, 'beast', b.id, false);
      const sub = `${b.pinyin ? `${b.pinyin} · ` : ''}《山海异兽志》国风彩绘${b.desc ? ` — ${b.desc}` : ''}`;
      return `<a class="pl-im col" style="--ar:${ar(b.w, b.h)}" href="${esc(full)}" data-lightbox="${b.id}" data-cap="${esc(b.name)}" data-sub="${esc(sub)}" data-full="${esc(full)}" data-color="1"><img class="color-img" src="${esc(mediaUrl(P, 'beast', b.id, true))}" width="360" height="${Math.round((b.h * 360) / b.w)}" loading="lazy" decoding="async" alt="${esc(b.name)}（现代国风彩绘）"></a>`;
    };
    const scnIm = (sc) => {
      const full = mediaUrl(P, 'scene', sc.id, false);
      return `<a class="pl-im scn" style="--ar:${ar(sc.w, sc.h)}" href="${esc(full)}" data-lightbox="${sc.id}" data-cap="${esc(sc.title)}" data-sub="${esc(`《图解山海经》设色画卷 — ${sc.title}`)}" data-full="${esc(full)}" data-wide="1" data-color="1"><img class="color-img" src="${esc(mediaUrl(P, 'scene', sc.id, true))}" width="420" height="${Math.round((sc.h * 420) / sc.w)}" loading="lazy" decoding="async" alt="${esc(sc.title)}"></a>`;
    };
    const figName = (f) => (f.name_t ? dual(f.name_t, f.name_s) : '古图');

    const usedBeasts = new Set();
    const items = [];
    for (const f of unitFigs) {
      const b = unitBeasts.find((x) => x.figId === f.id && !usedBeasts.has(x.id));
      if (b) {
        usedBeasts.add(b.id);
        items.push({ color: false, html: `<figure class="pl pl-pair"><div class="pl-ims">${ancIm(f)}${colIm(b)}</div><figcaption><b class="pl-name">${figName(f)}</b><span class="pl-meta">${f.kindLabel} · 古图<span class="pl-c"> · 彩绘</span> · <a href="${figPath(f.id)}">古今对照</a></span></figcaption></figure>` });
      } else {
        items.push({ color: false, html: `<figure class="pl pl-anc"><div class="pl-ims">${ancIm(f)}</div><figcaption><b class="pl-name">${figName(f)}</b><span class="pl-meta">${f.kindLabel} · 古图 · <a href="${figPath(f.id)}">${P.compareByFig.has(f.id) ? '古今对照' : '图鉴'}</a></span></figcaption></figure>` });
      }
    }
    for (const b of unitBeasts) {
      if (usedBeasts.has(b.id)) continue;
      items.push({ color: true, html: `<figure class="pl pl-color" data-color="1"><div class="pl-ims">${colIm(b)}</div><figcaption><b class="pl-name">${esc(b.name)}</b><span class="pl-meta">${b.pinyin ? `${esc(b.pinyin)} · ` : ''}彩绘${b.figId ? ` · <a href="${figPath(b.figId)}">古今对照</a>` : ''}</span></figcaption></figure>` });
    }
    for (const sc of unitScenes) {
      items.push({ color: true, html: `<figure class="pl pl-scene" data-color="1"><div class="pl-ims">${scnIm(sc)}</div><figcaption><span class="pl-eyebrow">设色画卷</span><span class="pl-title">${esc(sc.title)}</span></figcaption></figure>` });
    }

    const trans = u.tr
      ? `<div class="jinyi${u.trSite ? ' site' : ''}"><span class="tag">${u.trSite ? '今译 · 本站补译' : '今译'}</span><p>${esc(u.tr)}</p></div>`
      : `<div class="jinyi empty"><span class="tag">今译</span><p>这一段暂时没有今译。</p></div>`;
    if (!items.length) return `<article class="unit" id="u${ui + 1}"><div class="u-yuan">${orig}</div>${trans}</article>`;
    const nAnc = items.filter((x) => !x.color).length;
    const plain = orig
      .replace(/<span class="t-t"[^>]*>[\s\S]*?<\/span>/g, '')
      .replace(/<span class="zn-body">[\s\S]*?<\/span><\/span>/g, '')
      .replace(/<h3[\s\S]*?<\/h3>/g, '')
      .replace(/<[^>]+>/g, '').replace(/注/g, '');
    const m = plain.match(/曰([^，。、；：]{1,6}?之山)/) || plain.match(/曰([^，。、；：]{1,5}?[山丘])/);
    const named = unitFigs.find((f) => f.name_s) ?? null;
    const mtn = m ? m[1] : named ? named.name_s : unitBeasts[0]?.name ?? c.name_s;
    const dots = items.length > 1 ? `<div class="pl-dots" aria-hidden="true">${items.map((x, i) => `<i${i ? '' : ' class="on"'}${x.color ? ' data-color="1"' : ''}></i>`).join('')}<span>左右滑动</span></div>` : '';
    const mark = `<span class="u-mark" aria-hidden="true"><span class="n-all">图 ${items.length}</span>${nAnc ? `<span class="n-anc">图 ${nAnc}</span>` : ''}</span>`;
    return `<article class="unit has-pl${nAnc ? '' : ' pl-coloronly'}" id="u${ui + 1}" data-mtn="${esc(mtn)}">${mark}<div class="u-yuan">${orig}<div class="u-plates" role="group" aria-label="本段图版"><div class="pl-track">${items.map((x) => x.html).join('')}</div>${dots}</div></div>${trans}</article>`;
  }).join('\n');
  const hasPlates = unitHtml.includes('class="unit has-pl');

  const toc = secTitles.length > 1
    ? `<nav class="sec-toc" aria-label="本篇分节">${secTitles.map((h, i) => `<a href="#sec-${i}">${dual(h, secsS[i])}</a>`).join('')}</nav>`
    : '';
  const metaParts = [
    `${c.paras.length} 段原文`,
    figCount ? `${figCount} 幅古图` : '',
    chapBeasts.length ? `${chapBeasts.length} 幅彩绘` : '',
    chapScenes.length ? `${chapScenes.length} 幅画卷` : '',
    chapMaps.length ? `${chapMaps.length} 幅路线图` : '',
  ].filter(Boolean);
  const body = `
<div class="progress" aria-hidden="true"><i></i></div>
<header class="chap-head">
  <div class="wrap">
    <p class="eyebrow">${c.group} · 第 ${c.n} 篇</p>
    <h1 class="chap-title">${dual(c.name_t, c.name_s)}</h1>
    <p class="chap-meta">${metaParts.join(' · ')}</p>
    ${toc}
    <div class="read-tools" role="group" aria-label="阅读设置">
      <button type="button" class="chip" data-act="trans" aria-pressed="true">今译</button>
      <button type="button" class="chip" data-act="zhu" aria-pressed="false">郭璞注</button>
      <button type="button" class="chip" data-act="color" aria-pressed="true">彩图</button>
    </div>
  </div>
</header>
${renderChapterMaps(P, chapMaps)}
${hasPlates ? `<div class="wrap reading has-pane">
<div class="read-col">
${unitHtml}
</div>
<aside class="plate-pane" aria-label="本段图版">
  <div class="pp-head"><span class="pp-eyebrow">本段图版</span><b class="pp-mtn"></b><span class="pp-count"></span></div>
  <div class="pp-body"></div>
  <div class="pp-idle">${chapMaps[0] ? `<a href="#chap-maps" class="pp-map"><img src="${esc(mediaUrl(P, 'map', chapMaps[0].id, true))}" loading="lazy" decoding="async" alt="${esc(chapMaps[0].title)}"><span>${esc(chapMaps[0].title)}</span></a>` : ''}<p>读到有图的段落，图版会在这里出现。</p></div>
  <p class="pp-hint">随阅读自动切换 · 点图放大</p>
</aside>
</div>` : `<div class="wrap reading">
${unitHtml}
</div>`}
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
    description: `《山海经·${c.name_s}》原文、今译、考察路线图与古今图版。`,
    body,
    path: chapterPath(c.n),
    siteUrl: ctx.siteUrl,
    bodyClass: 'chapter',
  });
}

export function bestiaryPage(P, ctx) {
  const { figs } = P;
  const compareCount = P.compareByFig.size;
  const extraHtml = P.unpairedBeasts.length
    ? `<section class="block color-extra" id="color-extra" aria-labelledby="h-extra">
  <header class="block-head"><h2 id="h-extra">国风彩绘补遗 <small>${P.unpairedBeasts.length} 幅</small></h2><p>《山海经》原文有载而清代吴任臣本未绘的经典神兽，取自《山海异兽志》国风彩绘，点开赏大图或直达原文。</p></header>
  <div class="fig-grid" id="extra-grid">
    ${P.unpairedBeasts.map((b) => {
      const full = mediaUrl(P, 'beast', b.id, false);
      const thumb = mediaUrl(P, 'beast', b.id, true);
      const sub = `${b.pinyin ? `${b.pinyin} · ` : ''}出自《${b.chapName}》 — ${b.desc}`;
      return `<div class="fg-item fg-extra" data-name="${esc(b.name + ' ' + b.pinyin + ' ' + b.chapName)}">
        <div class="card-fig card-fig-color">
          <a class="cf-img cf-img-color" href="${esc(full)}" data-lightbox="${b.id}" data-cap="${esc(b.name)}" data-sub="${esc(sub)}" data-full="${esc(full)}" data-color="1">
            <img class="color-img" src="${esc(thumb)}" width="360" height="${Math.round((b.h * 360) / b.w)}" loading="lazy" decoding="async" alt="${esc(b.name)}（国风彩绘）">
            <span class="cf-badge">彩</span>
          </a>
          <span class="cf-name">${esc(b.name)}</span>
          <span class="cf-py">${esc(b.pinyin || '')}</span>
          <a class="cf-kind cf-src" href="${chapterPath(b.chapNum)}#p${b.pi + 1}">${esc(b.chapName)} →</a>
        </div>
      </div>`;
    }).join('')}
  </div>
</section>`
    : '';

  const body = `<div class="wrap page-head"><p class="eyebrow">左图右史</p><h1>图鉴</h1><p class="lede">${figs.length} 幅清代绘像（其中 ${compareCount} 幅附现代彩绘古今对照），另收 ${P.unpairedBeasts.length} 幅国风彩绘补遗，点开可读对应原文。</p></div>
<div class="wrap">
  <div class="filters" role="group" aria-label="分类筛选">
    <button type="button" class="chip on" data-kind="">全部</button>
    ${KINDS.map((k) => `<button type="button" class="chip" data-kind="${esc(k.key)}">${k.label}</button>`).join('')}
    ${compareCount ? `<button type="button" class="chip chip-compare" data-compare="1">古今对照 (${compareCount})</button>` : ''}
    <input id="fig-q" type="search" placeholder="按名称或拼音筛选" aria-label="按名称或拼音筛选" autocomplete="off">
  </div>
  <div class="fig-grid" id="fig-grid">
    ${figs.map((f, i) => {
      const cmp = P.compareByFig.get(f.id);
      const py = cmp?.beasts?.[0]?.pinyin ?? '';
      return `<div class="fg-item" data-kind="${esc(f.kind)}" data-compare="${cmp ? '1' : '0'}" data-name="${esc((f.name_s ?? '') + (f.name_t ?? '') + ' ' + py)}">${figCard(P, f, i < 6)}</div>`;
    }).join('')}
  </div>
  <p class="muted" id="fig-none" hidden>没有找到匹配的图。</p>
  ${extraHtml}
</div>`;
  return layout({ title: '图鉴 · 山海经', description: '山海经古今图鉴：清代绘像、现代国风彩绘对照与彩绘补遗。', body, path: '/tu/', siteUrl: ctx.siteUrl });
}

export function figurePage(P, ctx, f) {
  const { chapters, figs } = P;
  const c = f.ci != null ? chapters[f.ci] : null;
  const cmp = P.compareByFig.get(f.id);
  const primaryBeast = cmp?.beasts?.[0] ?? null;
  const primaryScene = cmp?.scenes?.[0] ?? null;
  const hasCompare = Boolean(primaryBeast || primaryScene);
  const pinyin = primaryBeast?.pinyin ?? '';

  let passage;
  if (c) {
    const u = c.units.find((x) => f.pi >= x.a && f.pi < x.b);
    const p = c.paras[f.pi];
    passage = `<section class="passage"><h2 class="sub">原文 <small>${dual(c.name_t, c.name_s)}</small></h2>
<p class="yuan">${renderPara(p)}</p>
${u?.tr ? `<div class="jinyi"><span class="tag">${u.trSite ? '今译 · 本站补译' : '今译'}</span><p>${esc(u.tr)}</p></div>` : ''}
${primaryBeast?.desc ? `<div class="color-note"><span class="tag tag-color">彩绘形貌</span><p>${esc(primaryBeast.desc)}</p></div>` : ''}
<p><a class="btn" href="${chapterPath(c.n)}#p${f.pi + 1}">在「${dual(c.name_t, c.name_s)}」中阅读 →</a></p></section>`;
  } else {
    passage = `<section class="passage"><h2 class="sub">原文</h2>
<p class="muted">这幅图的题名与正文的写法略有出入，暂未找到对应的原文段落。图上自带的题记（名称、形貌、所出之山）可直接参看。</p></section>`;
  }

  // 方案 C · 展台：古图与彩绘并排放大在全宽展台上，下方居中单栏阅读。
  const stageItems = [{
    label: '清代古图',
    credit: '清·吴任臣《增补绘像山海经广注》',
    w: f.w,
    h: f.h,
    anc: true,
    html: `<a href="/img/${f.id}.webp" data-lightbox="${f.id}" data-cap="${esc(f.name_s ?? '古图')}" data-sub="清·吴任臣《增补绘像山海经广注》" data-full="/img/${f.id}.webp">${plate(f, { size: 'full', eager: true, sizes: '(max-width: 720px) 92vw, 600px' })}</a>`,
  }];
  if (hasCompare) {
    const it = primaryBeast
      ? { id: primaryBeast.id, kind: 'beast', w: primaryBeast.w, h: primaryBeast.h, cap: `${primaryBeast.name}（现代国风彩绘）`, sub: `${primaryBeast.pinyin ? `${primaryBeast.pinyin} · ` : ''}《山海异兽志》彩绘 — ${primaryBeast.desc}`, label: '现代彩绘', credit: '现代·毛豆《山海异兽志》国风彩绘', wide: false }
      : { id: primaryScene.id, kind: 'scene', w: primaryScene.w, h: primaryScene.h, cap: primaryScene.title, sub: `《图解山海经》设色画卷 — ${primaryScene.title}`, label: '设色画卷', credit: `《图解山海经》 · ${primaryScene.title}`, wide: true };
    const full = mediaUrl(P, it.kind, it.id, false);
    stageItems.push({
      label: it.label,
      credit: it.credit,
      w: it.w,
      h: it.h,
      anc: false,
      html: `<a href="${esc(full)}" data-lightbox="${it.id}" data-cap="${esc(it.cap)}" data-sub="${esc(it.sub)}" data-full="${esc(full)}" data-color="1"${it.wide ? ' data-wide="1"' : ''}><img class="color-img" src="${esc(full)}" width="${it.w}" height="${it.h}" fetchpriority="high" decoding="async" alt="${esc(it.cap)}"></a>`,
    });
  }
  const arSum = stageItems.reduce((t, x) => t + x.w / x.h, 0).toFixed(3);
  const stage = `<section class="fig-stage" aria-label="图版">
  <nav class="crumb" aria-label="面包屑"><a href="/tu/">图鉴</a> · <a href="/tu/?kind=${encodeURIComponent(f.kind)}">${f.kindLabel}</a>${hasCompare ? ' · 古今对照' : ''}</nav>
  <div class="fs-row${stageItems.length > 1 ? ' is-pair' : ''}" style="--n:${stageItems.length};--sum:${arSum}">
    ${stageItems.map((x) => `<figure class="fs-fig${x.anc ? ' anc' : ' fs-color'}" style="--ar:${(x.w / x.h).toFixed(3)}"${x.anc ? '' : ' data-color="1"'}>${x.html}<figcaption><span class="fs-label">${x.label}</span>${esc(x.credit)}</figcaption></figure>`).join('\n    ')}
  </div>
  ${stageItems.length > 1 ? `<div class="fs-dots" aria-hidden="true">${stageItems.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>` : ''}
</section>`;
  const sceneExtra = primaryBeast && primaryScene
    ? `<figure class="fig-scene-extra" data-color="1"><a href="${esc(mediaUrl(P, 'scene', primaryScene.id, false))}" data-lightbox="${primaryScene.id}" data-cap="${esc(primaryScene.title)}" data-sub="${esc(`《图解山海经》设色画卷 — ${primaryScene.title}`)}" data-full="${esc(mediaUrl(P, 'scene', primaryScene.id, false))}" data-wide="1" data-color="1"><img class="color-img" src="${esc(mediaUrl(P, 'scene', primaryScene.id, true))}" width="420" height="${Math.round((primaryScene.h * 420) / primaryScene.w)}" loading="lazy" decoding="async" alt="${esc(primaryScene.title)}"></a><figcaption><span class="fs-label">同卷设色画卷</span>${esc(primaryScene.title)}</figcaption></figure>`
    : '';

  const same = figs.filter((x) => x.id !== f.id && ((c && x.ci === f.ci) || (!c && x.kind === f.kind))).slice(0, 8);
  const idx = figs.findIndex((x) => x.id === f.id);
  const prev = figs[idx - 1];
  const next = figs[idx + 1];
  const body = `${stage}
<div class="wrap fig-page">
  <div class="fig-col">
    <header class="fig-head">
      <p class="eyebrow">${f.kindLabel}${hasCompare ? ' · 古今对照' : ''}</p>
      <h1>${f.name_t ? dual(f.name_t, f.name_s) : '古图（未识名）'}</h1>
      ${pinyin ? `<p class="fig-py">${esc(pinyin)}</p>` : ''}
    </header>
    ${passage.replace('<p><a class="btn"', () => `${sceneExtra}<p><a class="btn"`)}
  </div>
  ${same.length ? `<section class="block"><h2 class="sub">${c ? `同在「${dual(c.name_t, c.name_s)}」` : '同类'}</h2><div class="fig-strip">${same.map((x) => `<div>${figCard(P, x)}</div>`).join('')}</div></section>` : ''}
  <nav class="chap-nav" aria-label="上一幅下一幅">
    ${prev ? `<a class="prev" href="${figPath(prev.id)}"><small>上一幅</small>${dual(prev.label)}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="${figPath(next.id)}"><small>下一幅</small>${dual(next.label)}</a>` : '<span></span>'}
  </nav>
</div>`;
  const title = f.name_t ? `${f.name_s} · 山海经图鉴` : `古图 · 山海经图鉴`;
  return layout({ title, description: f.name_t ? `山海经「${f.name_s}」古图、现代彩绘对照与原文。` : '山海经古图。', body, path: figPath(f.id), siteUrl: ctx.siteUrl, ogImage: `/img/${f.id}.webp` });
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
  const body = `<div class="wrap page-head"><p class="eyebrow">检索</p><h1>检索</h1><p class="lede">搜索原文、今译、古图、国风彩绘（支持拼音）与考察路线图（简繁皆可）。</p></div>
<div class="wrap"><form class="search-form" role="search" onsubmit="return false"><input id="q" type="search" placeholder="例如：九尾、鹿蜀、穷奇、南次二经" autocomplete="off" autofocus aria-label="检索"></form>
<div id="results" class="results" aria-live="polite"></div></div>`;
  return layout({ title: '检索 · 山海经', description: '检索山海经原文、今译、古今图版与路线图。', body, path: '/search/', siteUrl: ctx.siteUrl });
}

export function aboutPage(P, ctx) {
  const body = `<div class="wrap page-head"><p class="eyebrow">说明</p><h1>来源与说明</h1></div>
<div class="wrap prose">
<h2 class="sub">原文</h2><p>取自<a href="${SOURCES.text.url}" rel="noopener">${SOURCES.text.name}</a>。《山海经》为先秦古籍，原文属公有领域；郭璞注同。正文按维基文库的分段和异体字呈现，简体版由繁体自动转换，个别生僻字沿用原字。</p>
<h2 class="sub">今译</h2><p>取自<a href="${SOURCES.trans.url}" rel="noopener">${SOURCES.trans.name}</a>，按段与原文对齐。该站有十几处段落缺今译（主要在南山经后半、海内东经和大荒北经），由本站据原文补译，页面上标为「本站补译」。</p>
<h2 class="sub">清代古图</h2><p>取自${SOURCES.images.name}。图为清代木刻绘像，原书页面上自带名称、形貌与所出之山的题记。图版属公有领域，本站只做裁切与压缩。</p>
<h2 class="sub">现代彩绘与考察路线图</h2><p>为便于古今对读与地理方位查考，本站精选融合了 ${P.maps.length} 幅跨页拼接的山海考察路线图、${P.beasts.length} 幅国风设色单兽彩绘及 ${P.scenes.length} 幅设色山川画卷（参考自《山海异兽志·彩图版》《图解山海经》），静态图片独立托管于 <code>shj-img.lightos.wiki</code> 并经本站同域路径 <code>/media/</code> 加速分发。在篇目阅读页可通过顶部「彩图」开关随时显隐。</p>
<h2 class="sub">更正</h2><p>发现文字、图名或图文对照有误，请到<a href="https://github.com/wisemonkey1990/shanhaijing-site/issues" rel="noopener">GitHub</a>提意见。</p>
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
  for (const f of P.figs) if (f.name_t) items.push({ k: 'f', id: f.id, t: f.name_t, s: f.name_s, kd: f.kindLabel, cmp: P.compareByFig.has(f.id) ? 1 : 0 });
  for (const b of P.beasts) {
    items.push({ k: 'b', id: b.id, s: b.name, py: b.pinyin, c: b.chapNum, i: b.pi + 1, ct: b.chapName, fid: b.figId || '' });
  }
  for (const m of P.maps) {
    const c0 = (m.chapters?.[0] ?? 0) + 1;
    items.push({ k: 'm', id: m.id, s: m.title, note: m.note, c: c0, ct: P.chapters[c0 - 1]?.name_s ?? '' });
  }
  return items;
}

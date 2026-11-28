(() => {
  const root = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 无痕模式等 */ } },
  };

  // 昼夜、简繁、今译、郭璞注、彩图
  const isNight = () => root.dataset.theme === 'night' || (root.dataset.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const act = t.dataset.act;
    if (act === 'theme') {
      const next = isNight() ? 'light' : 'night';
      root.dataset.theme = next;
      store.set('shj-theme', next);
    } else if (act === 'script') {
      const next = root.dataset.script === 't' ? 's' : 't';
      root.dataset.script = next;
      root.lang = next === 't' ? 'zh-Hant' : 'zh-Hans';
      store.set('shj-script', next);
    } else if (act === 'trans') {
      const off = root.classList.toggle('no-trans');
      t.setAttribute('aria-pressed', String(!off));
      store.set('shj-trans', off ? 'off' : 'on');
    } else if (act === 'zhu') {
      const on = root.classList.toggle('show-zhu');
      t.setAttribute('aria-pressed', String(on));
      store.set('shj-zhu', on ? 'on' : 'off');
    } else if (act === 'color') {
      const off = root.classList.toggle('no-color');
      t.setAttribute('aria-pressed', String(!off));
      store.set('shj-color', off ? 'off' : 'on');
    } else if (act === 'map-toggle') {
      const sec = document.getElementById('chap-maps');
      if (!sec) return;
      const collapsed = sec.classList.toggle('collapsed');
      t.setAttribute('aria-expanded', String(!collapsed));
      t.textContent = collapsed ? '展开路线图' : '收起路线图';
    }
  });
  const syncChips = () => {
    const trans = document.querySelector('[data-act="trans"]');
    const zhu = document.querySelector('[data-act="zhu"]');
    const color = document.querySelector('[data-act="color"]');
    if (trans) trans.setAttribute('aria-pressed', String(!root.classList.contains('no-trans')));
    if (zhu) zhu.setAttribute('aria-pressed', String(root.classList.contains('show-zhu')));
    if (color) color.setAttribute('aria-pressed', String(!root.classList.contains('no-color')));
    if (root.dataset.script === 't') root.lang = 'zh-Hant';
  };
  syncChips();

  // 篇首考察路线图切换
  const mapSec = document.getElementById('chap-maps');
  if (mapSec) {
    try {
      const maps = JSON.parse(mapSec.dataset.maps || '[]');
      const tabs = mapSec.querySelectorAll('.map-tab');
      const link = mapSec.querySelector('.cm-link');
      const img = mapSec.querySelector('.cm-img');
      const capTitle = mapSec.querySelector('.cm-cap-title');
      const capPeriod = mapSec.querySelector('.cm-cap-period');
      const capNote = mapSec.querySelector('.cm-cap-note');
      tabs.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.mapIdx);
          const m = maps[idx];
          if (!m) return;
          tabs.forEach((b) => {
            const on = b === btn;
            b.classList.toggle('on', on);
            b.setAttribute('aria-selected', String(on));
          });
          if (link) {
            link.href = m.full;
            link.dataset.lightbox = `map-${m.id}`;
            link.dataset.cap = m.title;
            link.dataset.sub = `${m.period} · ${m.note}`;
            link.dataset.full = m.full;
          }
          if (img) {
            img.src = m.full;
            img.width = m.w;
            img.height = m.h;
            img.alt = m.title;
          }
          if (capTitle) capTitle.textContent = m.title;
          if (capPeriod) capPeriod.textContent = m.period;
          if (capNote) capNote.textContent = m.note;
        });
      });
    } catch { /* 保持默认 */ }
  }

  // 图鉴详情页：古今对照切换
  document.querySelectorAll('.compare-box').forEach((box) => {
    const tabs = box.querySelectorAll('[data-cview]');
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        box.dataset.view = btn.dataset.cview;
        tabs.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('on', on);
          b.setAttribute('aria-selected', String(on));
        });
      });
    });
  });

  // 郭璞注：点击展开
  document.addEventListener('click', (e) => {
    const zn = e.target.closest('.zn');
    document.querySelectorAll('.zn.open').forEach((n) => { if (n !== zn) n.classList.remove('open'); });
    if (zn) zn.classList.toggle('open');
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('zn')) { e.preventDefault(); e.target.classList.toggle('open'); }
    if (e.key === 'Escape') document.querySelectorAll('.zn.open').forEach((n) => n.classList.remove('open'));
  });

  // 灯箱（支持古图、彩绘、宽幅路线图与副标题）
  const dlg = document.getElementById('lightbox');
  if (dlg) {
    const body = dlg.querySelector('.lb-body');
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-lightbox]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      body.textContent = '';
      const fig = document.createElement('figure');
      if (a.dataset.wide === '1') fig.className = 'lb-wide';
      const img = document.createElement('img');
      img.src = a.dataset.full;
      img.alt = a.dataset.cap || '';
      if (a.dataset.color === '1') img.className = 'lb-color';
      const cap = document.createElement('figcaption');
      cap.textContent = a.dataset.cap || '';
      fig.append(img, cap);
      if (a.dataset.sub) {
        const sub = document.createElement('p');
        sub.className = 'lb-sub';
        sub.textContent = a.dataset.sub;
        fig.append(sub);
      }
      body.append(fig);
      dlg.showModal();
    });
    dlg.addEventListener('click', (e) => { if (!e.target.closest('figure')) dlg.close(); });
  }

  // 阅读进度
  const bar = document.querySelector('.progress i');
  if (bar) {
    const upd = () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (h > 0 ? Math.min(100, (scrollY / h) * 100) : 0) + '%';
    };
    addEventListener('scroll', upd, { passive: true });
    upd();
  }

  // 首页：今日一图
  const daily = document.getElementById('daily');
  if (daily) {
    try {
      const list = JSON.parse(daily.dataset.figs);
      const day = Math.floor(Date.now() / 86400000);
      const f = list[day % list.length];
      const a = daily.querySelector('.daily-img');
      a.href = `/tu/${f.id}/`;
      a.querySelector('img').src = `/img/${f.id}.webp`;
      a.querySelector('img').alt = f.n;
      daily.querySelector('.eyebrow').textContent = f.c ? `${f.k} · 古今对照` : f.k;
      const name = daily.querySelector('.daily-name');
      name.textContent = '';
      const s = document.createElement('span'); s.className = 't-s'; s.textContent = f.n;
      const t = document.createElement('span'); t.className = 't-t'; t.textContent = f.nt;
      name.append(s, t);
      daily.querySelector('.daily-text a').href = `/tu/${f.id}/`;
    } catch { /* 保持默认 */ }
  }

  // 图鉴筛选（支持分类、古今对照筛选与拼音搜索）
  const normPy = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g, '');
  const grid = document.getElementById('fig-grid');
  if (grid) {
    const chips = document.querySelectorAll('.filters [data-kind]');
    const cmpBtn = document.querySelector('.filters [data-compare]');
    const extraGrid = document.getElementById('extra-grid');
    const q = document.getElementById('fig-q');
    const none = document.getElementById('fig-none');
    const params = new URLSearchParams(location.search);
    let kind = params.get('kind') || '';
    let onlyCompare = params.get('compare') === '1';
    const apply = () => {
      const text = q.value.trim();
      const qNorm = normPy(text);
      let shown = 0;
      grid.querySelectorAll('.fg-item').forEach((it) => {
        const name = it.dataset.name || '';
        const matchText = !text || name.includes(text) || normPy(name).includes(qNorm);
        const ok = (!kind || it.dataset.kind === kind) && (!onlyCompare || it.dataset.compare === '1') && matchText;
        it.hidden = !ok;
        if (ok) shown++;
      });
      if (extraGrid) {
        let extraShown = 0;
        extraGrid.querySelectorAll('.fg-item').forEach((it) => {
          const name = it.dataset.name || '';
          const ok = !onlyCompare && !kind && (!text || name.includes(text) || normPy(name).includes(qNorm));
          it.hidden = !ok;
          if (ok) extraShown++;
        });
        const extraSec = document.getElementById('color-extra');
        if (extraSec) extraSec.hidden = extraShown === 0;
      }
      chips.forEach((c) => c.classList.toggle('on', !onlyCompare && c.dataset.kind === kind));
      if (cmpBtn) cmpBtn.classList.toggle('on', onlyCompare);
      none.hidden = shown > 0;
    };
    chips.forEach((c) => c.addEventListener('click', () => { onlyCompare = false; kind = c.dataset.kind; apply(); }));
    if (cmpBtn) cmpBtn.addEventListener('click', () => { onlyCompare = !onlyCompare; if (onlyCompare) kind = ''; apply(); });
    q.addEventListener('input', apply);
    apply();
  }

  // 检索
  const qEl = document.getElementById('q');
  if (qEl) {
    const out = document.getElementById('results');
    let data = null;
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const snippet = (text, term) => {
      const i = text.indexOf(term);
      const from = Math.max(0, i - 24);
      const part = text.slice(from, i + term.length + 60);
      return (from > 0 ? '…' : '') + esc(part).split(esc(term)).join(`<mark>${esc(term)}</mark>`) + '…';
    };
    const run = async () => {
      const term = qEl.value.trim();
      const termPy = normPy(term);
      out.textContent = '';
      if (!term) return;
      if (!data) data = await (await fetch('/search.json')).json();
      let n = 0;
      const html = [];
      for (const it of data) {
        if (n >= 60) break;
        if (it.k === 'f') {
          if (it.s.includes(term) || it.t.includes(term)) {
            html.push(`<div class="res"><small>${it.kd}${it.cmp ? ' · 古今对照' : ''}</small><a href="/tu/${it.id}/">${esc(it.s)}</a></div>`);
            n++;
          }
        } else if (it.k === 'b') {
          if (it.s.includes(term) || (termPy.length >= 2 && normPy(it.py).includes(termPy))) {
            const href = it.fid ? `/tu/${it.fid}/` : `/jing/${it.c}/#p${it.i}`;
            html.push(`<div class="res"><small>国风彩绘 · ${esc(it.ct)}</small><a href="${href}">${esc(it.s)}${it.py ? ` <span class="muted">(${esc(it.py)})</span>` : ''}</a></div>`);
            n++;
          }
        } else if (it.k === 'm') {
          if (it.s.includes(term) || (it.note && it.note.includes(term))) {
            html.push(`<div class="res"><small>考察路线图 · ${esc(it.ct)}</small><a href="/jing/${it.c}/#chap-maps">${esc(it.s)} — ${esc(it.note)}</a></div>`);
            n++;
          }
        } else {
          const hit = [it.s, it.t, it.y].find((x) => x && x.includes(term));
          if (hit) { html.push(`<div class="res"><small>${esc(it.ct)} 第${it.i}段</small><a href="/jing/${it.c}/#p${it.i}">${snippet(hit, term)}</a></div>`); n++; }
        }
      }
      out.innerHTML = html.join('') || '<p class="muted">没有找到。</p>';
    };
    let timer;
    qEl.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 160); });
    const init = new URLSearchParams(location.search).get('q');
    if (init) { qEl.value = init; run(); }
  }

  // 键盘翻篇
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
    const sel = e.key === 'ArrowLeft' ? '.chap-nav .prev' : e.key === 'ArrowRight' ? '.chap-nav .next' : null;
    const a = sel && document.querySelector(sel);
    if (a) location.href = a.href;
  });
  // 滚动动效（读到「减少动效」就整体跳过，页面保持静态）
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const clamp = (v) => Math.min(1, Math.max(0, v));

    const track = document.querySelector('.hero-track');
    const hero = track?.querySelector('.hero');
    if (hero && matchMedia('(min-width: 721px)').matches) {
      const layer = (k) => hero.querySelector(`[data-px="${k}"]`);
      const sun = layer('sun'); const far = layer('far'); const mid = layer('mid'); const near = layer('near');
      const b1 = hero.querySelector('.beast.b1'); const b2 = hero.querySelector('.beast.b2');
      const inner = hero.querySelector('.hero-inner');
      let rise = null;
      const shan = document.querySelector('[aria-labelledby="h-shan"]');
      if (shan && shan.offsetHeight <= (innerHeight - 68) * 0.84) {
        rise = document.createElement('div');
        rise.className = 'hero-rise';
        shan.before(rise);
        rise.append(shan);
        hero.append(rise);
      }
      const chars = [...hero.querySelectorAll('.hero-title span')];
      let visible = true; let queued = false;
      const run = () => {
        queued = false;
        const room = track.offsetHeight - hero.offsetHeight;
        const p = room > 0 ? clamp((68 - track.getBoundingClientRect().top) / room) : 0;
        const vh = innerHeight; const vw = innerWidth;
        sun.style.transform = `translate3d(0, ${-p * vh * 0.3}px, 0) scale(${1 + p * 0.45})`;
        far.style.transform = `translate3d(${-p * vw * 0.02}px, ${p * vh * 0.05}px, 0)`;
        mid.style.transform = `translate3d(${-p * vw * 0.05}px, ${p * vh * 0.12}px, 0)`;
        near.style.transform = `translate3d(${-p * vw * 0.09}px, ${p * vh * 0.24}px, 0) scale(${1 + p * 0.1})`;
        if (b1) b1.style.transform = `translate3d(${p * vw * 0.07}px, ${-p * vh * 0.18}px, 0) rotate(${p * 4}deg)`;
        if (b2) b2.style.transform = `translate3d(${-p * vw * 0.1}px, ${-p * vh * 0.1}px, 0)`;
        const spread = Math.min(vw * 0.16, 240);
        chars[0]?.style.setProperty('translate', `${-p * spread}px ${-p * vh * 0.06}px`);
        chars[1]?.style.setProperty('translate', `0 ${-p * vh * 0.16}px`);
        chars[2]?.style.setProperty('translate', `${p * spread}px ${-p * vh * 0.06}px`);
        if (inner) inner.style.opacity = String(1 - clamp(p * 1.5 - 0.15));
        if (rise) {
          const q = clamp((p - 0.3) / 0.6);
          const m = `linear-gradient(to top, #000 ${(q * 135 - 35).toFixed(1)}%, transparent ${(q * 135).toFixed(1)}%)`;
          rise.style.webkitMaskImage = m;
          rise.style.maskImage = m;
          rise.style.filter = q < 1 ? `blur(${((1 - q) * 14).toFixed(1)}px)` : '';
          rise.style.opacity = String(clamp(q * 1.6));
          rise.style.visibility = q > 0 ? 'visible' : 'hidden';
        }
      };
      const queue = () => { if (visible && !queued) { queued = true; requestAnimationFrame(run); } };
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; queue(); }).observe(track);
      addEventListener('scroll', queue, { passive: true });
      addEventListener('resize', queue);
      run();
    }

    // 阅读页：异兽现形（仅作用于清代古图，彩绘直接呈现）
    const plates = [...document.querySelectorAll('.unit .plate:not(.plate-color)')];
    if (plates.length) {
      document.documentElement.classList.add('px');
      const live = new Set();
      let queued = false;
      const step = () => {
        queued = false;
        for (const el of live) {
          const r = el.getBoundingClientRect();
          const p = Math.max(el._p || 0, clamp((innerHeight * 0.92 - r.top) / (innerHeight * 0.4)));
          if (p !== el._p) { el._p = p; el.style.setProperty('--p', p.toFixed(3)); }
          if (p >= 1) { live.delete(el); el.classList.add('stamped'); setTimeout(() => el.classList.add('shown'), 900); }
        }
      };
      const queue = () => { if (live.size && !queued) { queued = true; requestAnimationFrame(step); } };
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (e.isIntersecting) live.add(e.target);
          else {
            live.delete(e.target);
            if (e.boundingClientRect.top < 0) { e.target.classList.add('shown'); io.unobserve(e.target); }
          }
        }
        queue();
      }, { rootMargin: '0px 0px 10% 0px' });
      plates.forEach((p) => io.observe(p));
      addEventListener('scroll', queue, { passive: true });
    }
  }
})();

(() => {
  const root = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* 无痕模式等 */ } },
  };

  // 昼夜、简繁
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
    }
  });
  const syncChips = () => {
    const trans = document.querySelector('[data-act="trans"]');
    const zhu = document.querySelector('[data-act="zhu"]');
    if (trans) trans.setAttribute('aria-pressed', String(!root.classList.contains('no-trans')));
    if (zhu) zhu.setAttribute('aria-pressed', String(root.classList.contains('show-zhu')));
    if (root.dataset.script === 't') root.lang = 'zh-Hant';
  };
  syncChips();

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

  // 灯箱
  const dlg = document.getElementById('lightbox');
  if (dlg) {
    const body = dlg.querySelector('.lb-body');
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-lightbox]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      body.textContent = '';
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.src = a.dataset.full;
      img.alt = a.dataset.cap || '';
      const cap = document.createElement('figcaption');
      cap.textContent = a.dataset.cap || '';
      fig.append(img, cap);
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
      daily.querySelector('.eyebrow').textContent = f.k;
      const name = daily.querySelector('.daily-name');
      name.textContent = '';
      const s = document.createElement('span'); s.className = 't-s'; s.textContent = f.n;
      const t = document.createElement('span'); t.className = 't-t'; t.textContent = f.nt;
      name.append(s, t);
      daily.querySelector('.daily-text a').href = `/tu/${f.id}/`;
    } catch { /* 保持默认 */ }
  }

  // 图鉴筛选
  const grid = document.getElementById('fig-grid');
  if (grid) {
    const chips = document.querySelectorAll('.filters [data-kind]');
    const q = document.getElementById('fig-q');
    const none = document.getElementById('fig-none');
    let kind = new URLSearchParams(location.search).get('kind') || '';
    const apply = () => {
      const text = q.value.trim();
      let shown = 0;
      grid.querySelectorAll('.fg-item').forEach((it) => {
        const ok = (!kind || it.dataset.kind === kind) && (!text || it.dataset.name.includes(text));
        it.hidden = !ok;
        if (ok) shown++;
      });
      chips.forEach((c) => c.classList.toggle('on', c.dataset.kind === kind));
      none.hidden = shown > 0;
    };
    chips.forEach((c) => c.addEventListener('click', () => { kind = c.dataset.kind; apply(); }));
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
      out.textContent = '';
      if (!term) return;
      if (!data) data = await (await fetch('/search.json')).json();
      let n = 0;
      const html = [];
      for (const it of data) {
        if (n >= 60) break;
        if (it.k === 'f') {
          if (it.s.includes(term) || it.t.includes(term)) { html.push(`<div class="res"><small>${it.kd}</small><a href="/tu/${it.id}/">${esc(it.s)}</a></div>`); n++; }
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

    // 首页：山川视差。英雄区钉住，随滚动推进：日轮升起放大，远山、中山、近山以不同幅度下沉，
    // 九尾狐与应龙游移，「山 海 经」三字向两侧散开并淡出；只在英雄区可见时更新
    const track = document.querySelector('.hero-track');
    const hero = track?.querySelector('.hero');
    if (hero && matchMedia('(min-width: 721px)').matches) { // 手机上首页保持静态，不做钉住与视差
      const layer = (k) => hero.querySelector(`[data-px="${k}"]`);
      const sun = layer('sun'); const far = layer('far'); const mid = layer('mid'); const near = layer('near');
      const b1 = hero.querySelector('.beast.b1'); const b2 = hero.querySelector('.beast.b2');
      const inner = hero.querySelector('.hero-inner');
      // 山经章节收进英雄区底部，随滚动从下方浮现；放不下（窄屏、矮屏）就留在原处正常滚动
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
          // 原位不动：自底部向上渐显，同时由虚化聚焦、由淡变实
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

    // 阅读页：异兽现形。古图自墨晕中显出，随后朱印落下题其名；显完即定格，不再回头
    const plates = [...document.querySelectorAll('.unit .plate')];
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
            // 已在视口上方（如从锚点直接跳到下文）：不再演，直接定格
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

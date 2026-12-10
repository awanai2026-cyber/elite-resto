/* ════════════════════════════════════════════════
   مطعم Elite — منطق الموقع
   ════════════════════════════════════════════════ */
(() => {
  'use strict';

  /* ─── الإعدادات: عدّل أرقام التواصل والنصوص من هنا ─── */
  const CONFIG = {
    restaurant: 'مطعم Elite',
    whatsapp: '963958719823',
    telegram: '963958719823',
    currency: 'ل.س',
    orderGreeting: 'مرحباً، أود الطلب التالي:',
    hours: { open: '09:00', close: '22:30', tz: 'Asia/Damascus' },
    kitchens: {
      1: { title: 'فرن ايليت', text: 'مناقيش وبيتزا طازجة تُخبز أمامك بعجينة اليوم.', img: 'assets/img/menu/50.webp' },
      3: { title: 'المطبخ الحلبي', text: 'كبب ووجبات حلبية أصيلة بنَفَس البيت الحلبي.', img: 'assets/img/hero/main.webp' },
      37: { title: 'ايليت الغربي', text: 'بطاطا وساندويشات ووجبات — زنجر، كريسبي، فاهيتا، اسكالوب والمزيد.', img: 'assets/img/brand/kitchen-west.webp' },
      40: { title: 'الصحون الفرنسية', text: 'صحون ضيافة مشكّلة — مثالية للمناسبات والعزائم.', img: null },
    },
    // صور الواجهة المتحركة — item = رقم الصنف (يفتح تفاصيله عند الضغط على الاسم)
    kitchenOrder: [3, 40, 37, 1], // ترتيب المطابخ في الموقع
    defaultCat: 3,                // القسم المفتوح أول ما تفتح القائمة
    chef: { name: 'الشيف العالمية دلال الحناوي', kitchens: [3, 40] }, // المطابخ يلي بإشراف الشيف
    heroInterval: 6000,
    heroSlides: [
      { img: 'assets/img/hero/main.webp', item: 106 },
      { img: 'assets/img/hero/51.webp', item: 51 },
      { img: 'assets/img/hero/80.webp', item: 80 },
      { img: 'assets/img/hero/69.webp', item: 69 },
      { img: 'assets/img/hero/98.webp', item: 98 },
      { img: 'assets/img/hero/105.webp', item: 105 },
    ],
    reviews: [
      { name: 'سهى', rating: 3, text: 'الاكل طيب و السعر جيد بس بدنا خصومات لموظفين', when: 'منذ 5 أشهر' },
      { name: 'فلاي شام', rating: 5, text: 'في تحسن كثير كبير بالتوفيق', when: 'منذ 5 أشهر' },
      { name: 'عبد الله', rating: 4, text: 'في تحسن كبير و بصراحة ما توقعت', when: 'منذ 5 أشهر' },
      { name: 'محمد شركة بنيان', rating: 4, text: 'فرن ايليت الطعم و الحجم و الخدمة 100%\nسندويش الفرانشيسكو طعم و جودة 100% لكن الحجم و الكمية قليلة شوي بالنسبة للسعر\nمشكورين الله يعطيكم العافية', when: 'منذ 5 أشهر' },
      { name: 'مالك', rating: 4, text: 'ممتازة', when: 'منذ 5 أشهر' },
    ],
  };

  const MENU = window.MENU || [];
  const BADGES = { chef: 'assets/img/brand/chef-badge.webp', elite: 'assets/img/brand/logo.webp' };
  // شعارات كل مطبخ (elite = شعار ايليت، chef = شعار الشيف دلال الحناوي)
  const LOGOS = { elite: 'assets/img/brand/logo.webp', chef: 'assets/img/brand/aleppo.webp' };
  const KITCHEN_LOGOS = { 3: ['elite', 'chef'], 40: ['chef'], 37: ['elite'], 1: ['elite'] };
  const logosHTML = (catId, size, cls = 'logo-stack') => {
    const l = KITCHEN_LOGOS[catId] || [];
    return l.length ? `<span class="${cls}" aria-hidden="true">${l.map((k) => `<img src="${LOGOS[k]}" alt="" width="${size}" height="${size}">`).join('')}</span>` : '';
  };
  const isChef = (catId) => CONFIG.chef.kitchens.includes(catId);

  /* ─── helpers ─── */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString('en-US') + ' ' + CONFIG.currency;
  const icon = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const norm = (s) => String(s).toLowerCase()
    .replace(/[ً-ْـ]/g, '')       // تشكيل وتطويل
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } },
  };

  // Flatten
  const ALL = [];
  MENU.forEach((c) => c.subs.forEach((s, si) => s.items.forEach((it) => ALL.push({ ...it, catId: c.id, catName: c.name, subIdx: si, subName: s.name }))));
  const byId = new Map(ALL.map((i) => [i.id, i]));
  const catCount = (c) => c.subs.reduce((a, s) => a + s.items.length, 0);
  const minPrice = (it) => (it.sizes.length ? Math.min(...it.sizes.map((s) => s.price)) : it.price);

  const pieces = (it) => (it.contents || []).reduce((a, c) => a + c.qty, 0);

  // لوحة محتويات الصحن (بدل الصورة)
  function platter(it, { full = false } = {}) {
    const shown = full ? [] : it.contents.slice(0, 3);
    const more = it.contents.length - shown.length;
    return `
      <div class="platter${full ? ' platter-full' : ''}" role="img" aria-label="${esc(it.name)}: ${it.contents.length} أصناف، ${pieces(it)} قطعة">
        <span class="platter-k">صحن فرنسي</span>
        <span class="platter-tier">${esc(it.tier || '')}</span>
        <span class="platter-sum">${it.contents.length} أصناف · ${pieces(it)} قطعة${it.extra && full ? ' · ' + esc(it.extra) : ''}</span>
        ${shown.length ? `<ul class="platter-list">${shown.map((c) => `<li><span>${esc(c.name)}</span><b>${c.qty}×</b></li>`).join('')}</ul>` : ''}
        ${shown.length && more > 0 ? `<span class="platter-more">+ ${more} أصناف أخرى</span>` : ''}
      </div>`;
  }

  function media(it, { lazy = true, cls = '', thumb = false } = {}) {
    if (!it.img && it.contents && !thumb) return platter(it);
    if (it.img) return `<img src="${it.img}" alt="${esc(it.name)}" width="800" height="600" ${lazy ? 'loading="lazy" decoding="async"' : ''} class="${cls}">`;
    if (it.icon) {
      return `<div class="dish-ph dish-ph-${it.icon}" role="img" aria-label="${esc(it.name)}">${icon('i-' + it.icon)}${thumb ? '' : '<span>ايليت الغربي</span>'}</div>`;
    }
    const b = it.badge === 'elite' ? 'elite' : 'chef';
    return `<div class="ph ${b}"><img src="${BADGES[b]}" alt="${esc(it.name)}" width="300" height="300" loading="lazy"></div>`;
  }

  /* ─── toast ─── */
  let toastT;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ─── header ─── */
  function initHeader() {
    const header = $('#siteHeader');
    const onScroll = () => header.classList.toggle('is-solid', window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const nav = $('#mainNav');
    const toggle = $('#navToggle');
    const setNav = (open) => {
      nav.classList.toggle('is-open', open);
      header.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
      toggle.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
    };
    toggle.addEventListener('click', () => setNav(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });

    // active link
    const links = $$('a', nav);
    const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));

    $('#year').textContent = new Date().getFullYear();
  }

  /* ─── day / night theme ─── */
  function initTheme() {
    const root = document.documentElement;
    const btn = $('#themeToggle');
    const meta = $('meta[name="theme-color"]');
    const mq = matchMedia('(prefers-color-scheme: light)');
    const saved = () => { try { return localStorage.getItem('elite-theme'); } catch { return null; } };
    const effective = () => root.dataset.theme || (mq.matches ? 'light' : 'dark');
    const paint = () => {
      const light = effective() === 'light';
      root.classList.toggle('is-light', light);
      btn.setAttribute('aria-label', light ? 'الوضع الليلي' : 'الوضع النهاري');
      if (meta) meta.setAttribute('content', light ? '#faf7f2' : '#0d0b0a');
    };
    btn.addEventListener('click', () => {
      const next = effective() === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try { localStorage.setItem('elite-theme', next); } catch { /* ignore */ }
      paint();
    });
    mq.addEventListener('change', () => { if (!saved()) paint(); });
    paint();
  }

  /* ─── open / closed status (Damascus time) ─── */
  function initOpenStatus() {
    const el = $('#openStatus');
    try {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.hours.tz, hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const h = +parts.find((p) => p.type === 'hour').value % 24;
      const m = +parts.find((p) => p.type === 'minute').value;
      const now = h * 60 + m;
      const toMin = (s) => { const [a, b] = s.split(':').map(Number); return a * 60 + b; };
      const open = now >= toMin(CONFIG.hours.open) && now < toMin(CONFIG.hours.close);
      el.textContent = open ? 'مفتوح الآن' : 'مغلق الآن';
      el.classList.toggle('is-closed', !open);
      el.hidden = false;
    } catch { /* ignore */ }
  }

  /* ─── hero slideshow ─── */
  function initHero() {
    const slides = CONFIG.heroSlides.filter((s) => s.img);
    const wrap = $('#heroSlides');
    if (!wrap || slides.length < 2) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const imgs = [wrap.querySelector('img')];
    const pending = new Map(); // index -> src not yet loaded
    slides.slice(1).forEach((s, k) => {
      const im = new Image();
      im.className = 'hero-slide';
      im.alt = '';
      im.decoding = 'async';
      wrap.appendChild(im);
      imgs.push(im);
      pending.set(k + 1, s.img);
    });
    const load = (i) => {
      const src = pending.get(i);
      if (!src) return;
      imgs[i].src = src;
      pending.set(i, '');
    };

    const dots = $('#heroDots');
    dots.innerHTML = slides.map((s, i) => {
      const it = byId.get(s.item);
      return `<button type="button" data-slide="${i}" aria-label="صورة ${i + 1}${it ? ': ' + esc(it.name) : ''}"></button>`;
    }).join('');
    const cap = $('#heroCaption');
    const pauseBtn = $('#heroPause');
    $('#heroControls').hidden = false;

    let idx = 0;
    let timer = null;
    let paused = reduced;

    function show(i) {
      idx = (i + slides.length) % slides.length;
      load(idx);
      load((idx + 1) % slides.length); // preload next
      imgs.forEach((im, j) => im.classList.toggle('is-active', j === idx));
      $$('button', dots).forEach((b, j) => b.setAttribute('aria-current', String(j === idx)));
      const it = byId.get(slides[idx].item);
      cap.hidden = !it;
      if (it) {
        const k = CONFIG.kitchens[it.catId];
        $('#heroCaptionKitchen').textContent = k ? k.title : it.catName;
        $('#heroCaptionName').textContent = it.name;
        cap.setAttribute('aria-label', `عرض تفاصيل ${it.name}`);
        cap.style.animation = 'none'; void cap.offsetWidth; cap.style.animation = '';
      }
    }
    function schedule() {
      clearTimeout(timer);
      if (!paused && !document.hidden) timer = setTimeout(() => { show(idx + 1); schedule(); }, CONFIG.heroInterval);
    }
    function setPaused(p) {
      paused = p;
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.setAttribute('aria-label', p ? 'تشغيل عرض الصور' : 'إيقاف عرض الصور');
      pauseBtn.querySelector('use').setAttribute('href', p ? '#i-play' : '#i-pause');
      schedule();
    }

    dots.addEventListener('click', (e) => {
      const b = e.target.closest('[data-slide]');
      if (b) { show(+b.dataset.slide); schedule(); }
    });
    pauseBtn.addEventListener('click', () => setPaused(!paused));
    cap.addEventListener('click', () => { const it = byId.get(slides[idx].item); if (it) openItem(it.id); });
    document.addEventListener('visibilitychange', schedule);

    // swipe on touch screens (RTL: swipe right = next)
    let sx = null;
    const hero = $('.hero');
    hero.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) > 50) { show(idx + (dx > 0 ? 1 : -1)); schedule(); }
    }, { passive: true });

    show(0);
    setPaused(paused);
  }

  /* ─── kitchens ─── */
  function renderKitchens() {
    $('#kitchenGrid').innerHTML = MENU.slice().sort((a, b) => CONFIG.kitchenOrder.indexOf(a.id) - CONFIG.kitchenOrder.indexOf(b.id)).map((c) => {
      const k = CONFIG.kitchens[c.id] || { title: c.name, text: '', img: null };
      const n = catCount(c);
      const soon = n === 0;
            return `
        <button type="button" class="kitchen-card reveal ${soon ? 'is-soon' : ''}" ${soon ? 'aria-disabled="true"' : `data-goto-cat="${c.id}"`}>
          ${k.img ? `<img src="${k.img}" alt="" loading="lazy" decoding="async" width="800" height="600">` : '<span class="k-fallback" aria-hidden="true"></span>'}
          <span class="k-top">
            <span class="k-count">${soon ? 'قريباً' : `${n} صنف`}</span>
            ${isChef(c.id) ? `<span class="k-chef">${logosHTML(c.id, 22)}${esc(CONFIG.chef.name)}</span>` : ''}
          </span>
          <h3>${esc(k.title)}</h3>
          <p>${esc(k.text)}</p>
          ${soon ? '' : `<span class="k-link">تصفّح الأصناف ${icon('i-chev')}</span>`}
        </button>`;
    }).join('');

    $('#kitchenGrid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-goto-cat]');
      if (!b) return;
      menuState.cat = +b.dataset.gotoCat;
      menuState.sub = -1;
      clearSearch();
      renderMenu();
      $('#menu').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  /* ─── menu ─── */
  const defCat = MENU.find((c) => c.id === CONFIG.defaultCat && catCount(c) > 0) || MENU.find((c) => catCount(c) > 0);
  const menuState = { cat: defCat ? defCat.id : (MENU[0] && MENU[0].id), sub: -1, q: '' };
  let visibleList = []; // ordered list for modal prev/next

  function renderTabs() {
    $('#catTabs').innerHTML = MENU.map((c) => {
      const sel = !menuState.q && c.id === menuState.cat;
      const ico = logosHTML(c.id, 34) || `<span class="cat-initial" aria-hidden="true">${esc(c.name.trim()[0])}</span>`;
      const n = catCount(c);
      return `<button type="button" role="tab" class="cat-tab" aria-selected="${sel}" data-cat="${c.id}">${ico}<span>${esc(c.name)} <span class="cat-n">${n ? `(${n})` : '· قريباً'}</span></span></button>`;
    }).join('');
  }

  function renderSubTabs(cat) {
    const wrap = $('#subTabs');
    const named = cat && !menuState.q ? cat.subs.filter((s) => s.name) : [];
    if (named.length < 2) { wrap.innerHTML = ''; wrap.hidden = true; return; }
    wrap.hidden = false;
    wrap.innerHTML = [`<button type="button" class="sub-tab" aria-pressed="${menuState.sub === -1}" data-sub="-1">الكل</button>`]
      .concat(cat.subs.map((s, i) => s.name ? `<button type="button" class="sub-tab" aria-pressed="${menuState.sub === i}" data-sub="${i}">${esc(s.name)} <span class="muted">(${s.items.length})</span></button>` : ''))
      .join('');
  }

  function cardHTML(it, i) {
    const hasSizes = it.sizes.length > 0;
    return `
      <article class="card" style="animation-delay:${Math.min(i, 12) * 40}ms">
        <button type="button" class="card-hit" data-open="${it.id}" aria-label="عرض تفاصيل ${esc(it.name)}"></button>
        <div class="card-media">
          ${media(it)}
          ${hasSizes ? `<span class="tag">${it.sizes.length} خيارات</span>` : ''}
        </div>
        <div class="card-body">
          <h3 class="card-title">${esc(it.name)}</h3>
          ${it.desc && it.desc !== it.name ? `<p class="card-desc">${esc(it.desc)}</p>` : ''}
          <div class="card-foot">
            <p class="price">${hasSizes ? `<small>يبدأ من</small>` : ''}${fmt(minPrice(it))}</p>
            <button type="button" class="add-btn" data-add="${it.id}" aria-label="${hasSizes ? 'اختر الحجم وأضف' : 'أضف إلى السلة'}: ${esc(it.name)}">${icon('i-plus')}</button>
          </div>
        </div>
      </article>`;
  }

  function renderMenu() {
    renderTabs();
    const grid = $('#menuGrid');
    const meta = $('#menuMeta');
    const q = norm(menuState.q.trim());

    if (q) {
      renderSubTabs(null);
      const hits = ALL.filter((it) => norm(it.name + ' ' + (it.includes || '') + ' ' + it.desc + ' ' + (it.contents || []).map((c) => c.name).join(' ')).includes(q));
      visibleList = hits;
      meta.textContent = hits.length ? `${hits.length} نتيجة لـ «${menuState.q.trim()}»` : '';
      if (!hits.length) {
        grid.innerHTML = `<div class="empty-state">${icon('i-search')}<strong>لا توجد نتائج</strong>جرّب كلمة أخرى مثل «كبة» أو «بيتزا».</div>`;
        return;
      }
      const groups = MENU.map((c) => ({ c, items: hits.filter((h) => h.catId === c.id) })).filter((g) => g.items.length);
      let idx = 0;
      grid.innerHTML = groups.map((g) => `
        <section class="menu-group">
          <h3 class="group-title">${esc(g.c.name)} <small>${g.items.length}</small></h3>
          <div class="grid">${g.items.map((it) => cardHTML(it, idx++)).join('')}</div>
        </section>`).join('');
      return;
    }

    const cat = MENU.find((c) => c.id === menuState.cat);
    renderSubTabs(cat);
    if (!cat || catCount(cat) === 0) {
      visibleList = [];
      meta.textContent = '';
      grid.innerHTML = `<div class="empty-state">${icon('i-flame')}<strong>قريباً</strong>نعمل على تجهيز أصناف هذا القسم — تابعونا.</div>`;
      return;
    }
    const subs = cat.subs.map((s, i) => ({ ...s, i })).filter((s) => menuState.sub === -1 || s.i === menuState.sub);
    visibleList = subs.flatMap((s) => s.items.map((it) => byId.get(it.id)));
    meta.textContent = `${visibleList.length} صنف`;
    let idx = 0;
    const k = CONFIG.kitchens[cat.id];
    const strip = isChef(cat.id) ? `
      <div class="chef-strip">
        ${logosHTML(cat.id, 52)}
        <div><b>بإشراف ${esc(CONFIG.chef.name)}</b><span>${esc(k ? k.text : '')}</span></div>
      </div>` : '';
    grid.innerHTML = strip + subs.map((s) => `
      <section class="menu-group">
        ${s.name ? `<h3 class="group-title">${esc(s.name)} <small>${s.items.length}</small></h3>` : ''}
        <div class="grid">${s.items.map((it) => cardHTML(byId.get(it.id), idx++)).join('')}</div>
      </section>`).join('');
  }

  /* سحب الشريط بالماوس + إظهار أطراف متلاشية لما يكون في أقسام مخفية */
  function dragScroll(el) {
    let down = false; let moved = false; let startX = 0; let startLeft = 0;
    const edges = () => {
      const max = el.scrollWidth - el.clientWidth;
      const pos = Math.abs(el.scrollLeft);
      el.classList.toggle('more-start', pos > 4);
      el.classList.toggle('more-end', pos < max - 4);
    };
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) { moved = true; el.classList.add('is-dragging'); }
      if (moved) el.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      el.classList.remove('is-dragging');
    });
    // a drag should not count as a click on a tab
    el.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    el.addEventListener('dragstart', (e) => e.preventDefault());
    el.addEventListener('scroll', edges, { passive: true });
    window.addEventListener('resize', edges);
    new MutationObserver(edges).observe(el, { childList: true });
    edges();
  }

  function clearSearch() { menuState.q = ''; $('#menuSearch').value = ''; }

  function initMenu() {
    renderMenu();
    dragScroll($('#catTabs'));

    $('#catTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      menuState.cat = +b.dataset.cat;
      menuState.sub = -1;
      clearSearch();
      renderMenu();
      b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      const top = $('#menuToolbar').getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) $('#menu').scrollIntoView();
    });
    // keyboard arrows on tabs
    $('#catTabs').addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const tabs = $$('.cat-tab', e.currentTarget);
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const dir = e.key === 'ArrowLeft' ? 1 : -1; // RTL
      tabs[(i + dir + tabs.length) % tabs.length].focus();
      e.preventDefault();
    });

    $('#subTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sub]');
      if (!b) return;
      menuState.sub = +b.dataset.sub;
      renderMenu();
    });

    let t;
    $('#menuSearch').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { menuState.q = e.target.value; renderMenu(); }, 150);
    });

    $('#menuGrid').addEventListener('click', (e) => {
      const add = e.target.closest('[data-add]');
      if (add) {
        const it = byId.get(+add.dataset.add);
        if (it.sizes.length) { openItem(it.id); return; }
        addToCart(it, null, 1, '');
        add.classList.add('added');
        add.querySelector('use').setAttribute('href', '#i-check');
        setTimeout(() => { add.classList.remove('added'); add.querySelector('use').setAttribute('href', '#i-plus'); }, 1100);
        return;
      }
      const open = e.target.closest('[data-open]');
      if (open) openItem(+open.dataset.open);
    });
  }

  /* ─── dialogs ─── */
  function openDialog(d) {
    if (!d.open) d.showModal();
    document.body.classList.add('dialog-open');
  }
  function closeDialog(d) { if (d.open) d.close(); }
  function initDialogs() {
    $$('dialog').forEach((d) => {
      d.addEventListener('close', () => { if (!$$('dialog').some((x) => x.open)) document.body.classList.remove('dialog-open'); });
      d.addEventListener('click', (e) => {
        if (e.target === d) closeDialog(d);               // backdrop
        if (e.target.closest('[data-close]')) closeDialog(d);
      });
    });
  }

  /* ─── item dialog ─── */
  let current = null;
  function openItem(id) {
    const it = byId.get(id);
    if (!it) return;
    current = it;
    const list = visibleList.length ? visibleList : ALL;
    const pos = list.findIndex((x) => x.id === id);
    const hasNav = list.length > 1 && pos > -1;
    const sizes = it.sizes.slice().sort((a, b) => a.price - b.price);

    $('#itemBody').innerHTML = `
      <div class="item-hero${it.contents && !it.img ? ' item-hero-platter' : ''}">
        ${it.contents && !it.img ? platter(it, { full: true }) : media(it, { lazy: false })}
        <button type="button" class="icon-btn x-btn" data-close aria-label="إغلاق">${icon('i-x')}</button>
        ${hasNav ? `
          <button type="button" class="icon-btn nav-prev" data-nav="-1" aria-label="الصنف السابق">${icon('i-chev-r')}</button>
          <button type="button" class="icon-btn nav-next" data-nav="1" aria-label="الصنف التالي">${icon('i-chev')}</button>` : ''}
      </div>
      <div class="item-content">
        <h2 id="itemTitle">${esc(it.name)}</h2>
        ${isChef(it.catId) ? `<p class="chef-line">${logosHTML(it.catId, 24)}من مطبخ ${esc(CONFIG.chef.name)}</p>` : ''}
        ${it.desc && it.desc !== it.name ? `<p class="item-desc">${esc(it.desc)}</p>` : ''}
        ${it.includes ? `<p class="item-includes">${icon('i-check')} المكونات: ${esc(it.includes)}</p>` : ''}
        ${it.contents ? `
          <div>
            <p class="field-label">محتويات الصحن</p>
            <ol class="contents-list">
              ${it.contents.map((c) => `<li><span>${esc(c.name)}</span><b>× ${c.qty}</b></li>`).join('')}
            </ol>
            ${it.extra ? `<p class="item-includes" style="margin-top:12px">${icon('i-star')} ${esc(it.extra)}</p>` : ''}
          </div>` : ''}
        ${sizes.length ? `
          <fieldset>
            <legend class="field-label">اختر الحجم</legend>
            <div class="size-list">
              ${sizes.map((s, i) => `
                <label class="size-opt">
                  <input type="radio" name="size" value="${s.id}" ${i === 0 ? 'checked' : ''}>
                  <span><b>${esc(s.name)}</b><em>${fmt(s.price)}</em></span>
                </label>`).join('')}
            </div>
          </fieldset>` : `<p class="price" style="font-size:1.35rem">${fmt(it.price)}</p>`}
        <div class="field">
          <label class="field-label" for="itemNote">ملاحظة على الصنف <span class="muted">(اختياري)</span></label>
          <textarea id="itemNote" rows="2" maxlength="120" placeholder="مثال: بدون بصل، زيادة صوص…"></textarea>
        </div>
      </div>
      <div class="item-actions">
        <div class="qty" role="group" aria-label="الكمية">
          <button type="button" data-q="1" aria-label="زيادة">${icon('i-plus')}</button>
          <output id="itemQty" aria-live="polite">1</output>
          <button type="button" data-q="-1" aria-label="إنقاص">${icon('i-minus')}</button>
        </div>
        <button type="button" class="btn btn-primary" id="itemAdd">${icon('i-bag')} <span>أضف<span class="hide-sm"> للسلة</span> · <span id="itemTotal"></span></span></button>
      </div>`;

    const body = $('#itemBody');
    let qty = 1;
    const unit = () => {
      const r = body.querySelector('input[name="size"]:checked');
      return r ? it.sizes.find((s) => s.id === +r.value) : null;
    };
    const update = () => {
      const s = unit();
      $('#itemQty').textContent = qty;
      $('#itemTotal').textContent = fmt((s ? s.price : it.price) * qty);
    };
    update();
    body.onchange = (e) => { if (e.target.name === 'size') update(); };
    body.onclick = (e) => {
      const q = e.target.closest('[data-q]');
      if (q) { qty = Math.max(1, Math.min(99, qty + +q.dataset.q)); update(); }
      const n = e.target.closest('[data-nav]');
      if (n && hasNav) openItem(list[(pos + +n.dataset.nav + list.length) % list.length].id);
      if (e.target.closest('#itemAdd')) {
        addToCart(it, unit(), qty, cleanText($('#itemNote').value, 120));
        closeDialog($('#itemDialog'));
      }
    };
    body.scrollTop = 0;
    openDialog($('#itemDialog'));
  }

  /* ─── cart ─── */
  // The saved cart lives in the visitor's browser and can be edited by hand, so rebuild every
  // line from the real menu: name and price always come from menu-data, never from storage.
  const cleanText = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  function sanitizeCart(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 50).map((c) => {
      const it = c && byId.get(+c.id);
      if (!it) return null;
      const size = it.sizes.find((z) => z.name === c.size) || null;
      if (it.sizes.length && !size) return null;
      const note = cleanText(c.note, 120);
      const qty = Math.max(1, Math.min(99, parseInt(c.qty, 10) || 1));
      return { key: `${it.id}|${size ? size.id : ''}|${note}`, id: it.id, name: it.name, size: size ? size.name : '', price: size ? size.price : it.price, qty, note };
    }).filter(Boolean);
  }
  let cart = sanitizeCart(store.get('elite-cart', []));
  store.set('elite-cart', cart); // persist the cleaned cart straight away

  function saveCart() { store.set('elite-cart', cart); renderCart(); }

  function addToCart(it, size, qty, note) {
    const key = `${it.id}|${size ? size.id : ''}|${note}`;
    const ex = cart.find((c) => c.key === key);
    if (ex) ex.qty += qty;
    else cart.push({ key, id: it.id, name: it.name, size: size ? size.name : '', price: size ? size.price : it.price, qty, note });
    saveCart();
    $$('.cart-badge').forEach((b) => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    toast(`تمت إضافة «${it.name}» إلى السلة`);
  }

  const cartTotal = () => cart.reduce((a, c) => a + c.price * c.qty, 0);
  const cartCount = () => cart.reduce((a, c) => a + c.qty, 0);

  function renderCart() {
    const count = cartCount();
    $$('[data-cart-count]').forEach((el) => { el.textContent = count; });
    $$('[data-cart-total]').forEach((el) => { el.textContent = fmt(cartTotal()); });
    $('.cart-badge').hidden = count === 0;
    $('#cartFab').hidden = count === 0;
    document.body.classList.toggle('has-fab', count > 0);
    $('#cartEmpty').hidden = count > 0;
    $('#checkout').hidden = count === 0;
    $('#cartFoot').hidden = count === 0;

    $('#cartList').innerHTML = cart.map((c, i) => {
      const it = byId.get(c.id);
      return `
        <li class="cart-item">
          <div class="cart-thumb">${media(it, { thumb: true })}</div>
          <div class="cart-info">
            <b>${esc(c.name)}</b>
            ${c.size ? `<small>${esc(c.size)}</small>` : ''}
            ${c.note ? `<small>ملاحظة: ${esc(c.note)}</small>` : ''}
            <span class="price">${fmt(c.price * c.qty)}</span>
          </div>
          <div class="cart-ctrl">
            <div class="qty" role="group" aria-label="كمية ${esc(c.name)}">
              <button type="button" data-cq="${i}" data-d="1" aria-label="زيادة">${icon('i-plus')}</button>
              <output>${c.qty}</output>
              <button type="button" data-cq="${i}" data-d="-1" aria-label="إنقاص">${icon('i-minus')}</button>
            </div>
            <button type="button" class="cart-remove" data-rm="${i}">${icon('i-trash')} حذف</button>
          </div>
        </li>`;
    }).join('');
  }

  function orderType() { return $('input[name="otype"]:checked').value; }

  function buildMessage() {
    const lines = [CONFIG.orderGreeting, ''];
    cart.forEach((c, i) => {
      lines.push(`${i + 1}. ${c.name}${c.size ? ` (${c.size})` : ''} × ${c.qty} = ${fmt(c.price * c.qty)}`);
      if (c.note) lines.push(`   📝 ${c.note}`);
    });
    lines.push('', `✅ الإجمالي: ${fmt(cartTotal())}`, '');
    const t = orderType();
    if (t === 'delivery') {
      lines.push('🚗 *نوع الطلب: توصيل*');
      const a = $('#address').value.trim();
      if (a) lines.push(`📍 العنوان: ${a}`);
    } else if (t === 'table') {
      lines.push(`🍽️ *نوع الطلب: طاولة رقم ${$('#tableNo').value.trim()}*`);
      const n = $('#custName').value.trim();
      if (n) lines.push(`👤 الاسم: ${n}`);
    } else {
      lines.push('🛍️ *نوع الطلب: استلام ذاتي*');
    }
    const notes = $('#orderNotes').value.trim();
    if (notes) lines.push('', `📝 ملاحظات: ${notes}`);
    return lines.join('\n');
  }

  function validateCheckout() {
    const err = $('#checkoutError');
    const t = orderType();
    let msg = '';
    if (t === 'delivery' && !$('#address').value.trim()) msg = 'يرجى إدخال عنوان التوصيل أو مشاركة موقعك.';
    if (t === 'table' && !$('#tableNo').value.trim()) msg = 'يرجى إدخال رقم الطاولة.';
    err.textContent = msg;
    err.hidden = !msg;
    if (msg) (t === 'delivery' ? $('#address') : $('#tableNo')).focus();
    return !msg;
  }

  function send(channel) {
    if (!cart.length || !validateCheckout()) return;
    const text = encodeURIComponent(buildMessage());
    const url = channel === 'wa'
      ? `https://wa.me/${CONFIG.whatsapp}?text=${text}`
      : `https://t.me/+${CONFIG.telegram}?text=${text}`;
    window.open(url, '_blank', 'noopener');
    cart = [];
    $('#orderNotes').value = '';
    saveCart();
    closeDialog($('#cartDrawer'));
    toast('تم تجهيز طلبك — أكمل الإرسال في التطبيق');
  }

  function initCart() {
    renderCart();
    $$('[data-open-cart]').forEach((b) => b.addEventListener('click', () => openDialog($('#cartDrawer'))));

    $('#cartList').addEventListener('click', (e) => {
      const q = e.target.closest('[data-cq]');
      if (q) {
        const c = cart[+q.dataset.cq];
        c.qty = Math.max(1, Math.min(99, c.qty + +q.dataset.d));
        saveCart();
      }
      const rm = e.target.closest('[data-rm]');
      if (rm) { cart.splice(+rm.dataset.rm, 1); saveCart(); }
    });

    $('#orderType').addEventListener('change', () => {
      const t = orderType();
      $('#fieldAddress').hidden = t !== 'delivery';
      $('#fieldTable').hidden = t !== 'table';
      $('#checkoutError').hidden = true;
    });

    $('#shareLoc').addEventListener('click', () => {
      const label = $('#shareLoc span');
      if (!navigator.geolocation) { toast('المتصفح لا يدعم تحديد الموقع'); return; }
      label.textContent = 'جارٍ تحديد موقعك…';
      navigator.geolocation.getCurrentPosition((pos) => {
        const link = `https://maps.google.com/?q=${pos.coords.latitude.toFixed(6)},${pos.coords.longitude.toFixed(6)}`;
        const a = $('#address');
        a.value = (a.value ? a.value + '\n' : '') + link;
        label.textContent = 'تمت إضافة موقعك';
        setTimeout(() => { label.textContent = 'مشاركة موقعي الحالي'; }, 2500);
      }, () => {
        label.textContent = 'مشاركة موقعي الحالي';
        toast('تعذّر تحديد موقعك، يرجى إدخاله يدوياً');
      }, { enableHighAccuracy: true, timeout: 10000 });
    });

    $('#sendWa').addEventListener('click', () => send('wa'));
    $('#sendTg').addEventListener('click', () => send('tg'));
    $('#clearCart').addEventListener('click', () => { cart = []; saveCart(); });
    $('[data-goto-menu]').addEventListener('click', () => setTimeout(() => $('#menu').scrollIntoView(), 50));
  }

  /* ─── reviews ─── */
  const starsHTML = (n) => Array.from({ length: 5 }, (_, i) => icon('i-star', i < n ? '' : 'off')).join('');

  function initReviews() {
    $$('[data-stars]').forEach((el) => { el.innerHTML = starsHTML(+el.dataset.stars); });
    $('#reviewTrack').innerHTML = CONFIG.reviews.map((r) => `
      <article class="review-card">
        <span class="stars" role="img" aria-label="${r.rating} من 5">${starsHTML(r.rating)}</span>
        <blockquote>«${esc(r.text).replace(/\n/g, '<br>')}»</blockquote>
        <footer>
          <span class="review-who"><span class="avatar" aria-hidden="true">${esc(r.name.trim()[0])}</span>${esc(r.name)}</span>
          <time>${esc(r.when)}</time>
        </footer>
      </article>`).join('');

    const dlg = $('#reviewDialog');
    $('#openReview').addEventListener('click', () => { $('#reviewError').hidden = true; openDialog(dlg); });
    $('#reviewForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const rating = $('input[name="rating"]:checked', dlg);
      const name = $('#revName').value.trim();
      const err = $('#reviewError');
      const msg = !rating ? 'يرجى اختيار التقييم بالنجوم.' : !name ? 'يرجى إدخال اسمك.' : '';
      err.textContent = msg;
      err.hidden = !msg;
      if (msg) { (!rating ? $('#r5') : $('#revName')).focus(); return; }
      const text = [`⭐ تقييم جديد لـ ${CONFIG.restaurant}`, `التقييم: ${'★'.repeat(+rating.value)}${'☆'.repeat(5 - rating.value)} (${rating.value}/5)`, `الاسم: ${name}`];
      const c = $('#revText').value.trim();
      if (c) text.push(`التعليق: ${c}`);
      window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text.join('\n'))}`, '_blank', 'noopener');
      e.target.reset();
      closeDialog(dlg);
      toast('شكراً لك! رأيك يهمنا');
    });
  }

  /* ─── reveal ─── */
  function initReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ─── boot ─── */
  initHeader();
  initTheme();
  initOpenStatus();
  initHero();
  renderKitchens();
  initMenu();
  initDialogs();
  initCart();
  initReviews();
  initReveal();
})();

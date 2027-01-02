// The navbar of every page: its glass rim, the sliding pill, and the move to the next page. Runs after language.js.
(() => {
  const bar = document.querySelector('.site-header'), nav = document.querySelector('#primary-nav'), pill = bar?.querySelector('.pill');
  if (!bar || !nav || !pill) return;
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer:coarse)').matches;

  // The company name in the footer rises once, when it comes into view.
  const name = document.querySelector('.foot-name');
  if (name && window.IntersectionObserver && !calm.matches && !root.classList.contains('still')) {
    name.classList.add('low');
    new IntersectionObserver((seen, watch) => { if (seen.some(s => s.isIntersecting)) { watch.disconnect(); name.classList.add('up'); } }, { threshold: .25 }).observe(name);
  }

  // Liquid glass: the rim of a box bends what is behind it. Chromium can draw that; others keep the plain glass of the style sheet.
  const NS = 'http://www.w3.org/2000/svg', lenses = new Map();
  window.eramLens = function ({ el: box, rim: deep, looks }, name) {
    const w = box.offsetWidth, h = box.offsetHeight, size = w + 'x' + h;
    if (coarse || !window.chrome || lenses.get(box)?.size === size || !w) return;
    lenses.get(box)?.svg.remove();
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return;
    const img = g.createImageData(w, h), d = img.data;
    const r = Math.min(h / 2, parseFloat(getComputedStyle(box).borderRadius) || 0), rim = Math.min(deep, h * .42);
    for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) {
      // Distance in from the rounded edge, and the direction pointing out of it.
      const px = i + .5 - w / 2, py = j + .5 - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      let nx = 0, ny = 0, inside;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; nx = qx / l; ny = qy / l; inside = r - l; }
      else if (qx > qy) { nx = 1; inside = r - qx; } else { ny = 1; inside = r - qy; }
      const k = Math.pow(1 - Math.min(1, Math.max(0, inside / rim)), 2.2);
      d[o] = 128 - 127 * nx * Math.sign(px) * k; d[o + 1] = 128 - 127 * ny * Math.sign(py) * k; d[o + 2] = 128; d[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const el = (n, at, into) => { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); into.append(e); return e; };
    const svg = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', class: 'lens' }, document.body);
    lenses.set(box, { size, svg });
    looks.forEach(([soft, pull, look, into], n) => {
      const id = name + '-' + n;
      const f = el('filter', { id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h, 'color-interpolation-filters': 'sRGB' }, svg);
      el('feImage', { href: c.toDataURL(), x: 0, y: 0, width: w, height: h, result: 'map', preserveAspectRatio: 'none' }, f);
      el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: soft, result: 'soft' }, f);
      el('feDisplacementMap', { in: 'soft', in2: 'map', scale: pull, xChannelSelector: 'R', yChannelSelector: 'G' }, f);
      into.style.backdropFilter = `url(#${id}) ${look}`;
    });
  };
  const pure = bar.querySelector('.pure'), glass = bar.querySelector('.glass'), solid = bar.classList.contains('solid');
  const looks = [[5, 62, 'saturate(1.7) brightness(1.12)', glass]];
  if (!solid) looks.unshift([1.8, 34, 'saturate(1.25) brightness(1.03)', pure]);

  // The pill sits behind the current page's link. When a link is chosen it sets off at once, and the next page
  // takes it over at the same point of the same glide, so it is one movement across two pages.
  const TIME = 620, EASE = 'cubic-bezier(.45,.05,.14,1)', KEY = 'eram-pill';
  const links = [...nav.querySelectorAll('a')], current = links.find(a => a.matches('[aria-current=page],.active'));
  let at = current, glide = null, from = null, back = 0;
  const spot = el => { const a = el.getBoundingClientRect(), b = bar.getBoundingClientRect(); return [a.left - b.left, a.top - b.top, a.width, a.height].map(v => Math.round(v * 100) / 100); };
  const look = ([x, y, w, h]) => ({ transform: `translate(${x}px,${y}px)`, width: w + 'px', height: h + 'px' });
  function rest() {
    pill.classList.toggle('on', !!at);
    if (at) Object.assign(pill.style, look(spot(at)));
  }
  function slide(start, time = 0) {
    glide?.cancel(); from = start; rest();
    if (!at || calm.matches || time >= TIME) { glide = null; return; }
    glide = pill.animate([look(start), look(spot(at))], { duration: TIME, easing: EASE });
    glide.pause(); glide.currentTime = time;
    // Count at most two refreshes of time per frame, so a busy moment while a page loads never makes the pill jump.
    // A page that stays busy may not hold it up either: after a second it catches up.
    const mine = glide, begun = performance.now(); let last = 0;
    requestAnimationFrame(function tick(now) {
      if (glide !== mine) return;
      const t = mine.currentTime + (last ? Math.min(now - begun > 1000 ? TIME : 34, now - last) : 8); last = now;
      if (t >= TIME) { glide = null; mine.cancel(); rest(); return; }
      mine.currentTime = t; requestAnimationFrame(tick);
    });
  }
  const settle = () => { clearTimeout(back); glide?.cancel(); glide = null; at = current; pill.style.visibility = ''; rest(); };

  const plain = e => !e.defaultPrevented && !e.button && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey;
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !plain(event) || link === at || !current) return;
    const start = spot(pill);
    at = link; slide(start);
    clearTimeout(back); back = setTimeout(settle, 9000); // The next page never came.
  });
  // Fetch the next page as soon as someone reaches for its link.
  const ready = new Set();
  const reach = event => {
    const a = event.target.closest?.('a[href]');
    if (!a || a.origin !== location.origin || a.target || a.pathname === location.pathname || !a.pathname.endsWith('/') || ready.has(a.href) || navigator.connection?.saveData) return;
    ready.add(a.href); document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: a.href }));
  };
  for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, reach, { passive: true });

  // Heavy work on a page can wait for this: the move to it is over.
  let over;
  window.eramArrived = new Promise(done => { over = done; setTimeout(done, 1600); });

  let left = false;
  function leave() {
    if (left) return;
    left = true;
    const moving = glide && from, state = pill.classList.contains('on') && { from: moving ? from : spot(at), time: moving ? glide.currentTime : at === current ? 0 : TIME, to: links.indexOf(at), home: links.indexOf(current), tone: getComputedStyle(pill).backgroundColor, when: Date.now() };
    try { if (state) sessionStorage.setItem(KEY, JSON.stringify(state)); else sessionStorage.removeItem(KEY); } catch { /* The pill is simply in place on the next page. */ }
  }
  addEventListener('pageswap', leave);
  addEventListener('pagehide', leave);

  function arrive(transition) {
    let last = null;
    try { last = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch { /* No pill to take over. */ }
    if (!last || Date.now() - last.when > 8000 || !current || calm.matches) return;
    const here = links.indexOf(current);
    root.style.setProperty('--way', Math.sign(here - last.home));
    pill.animate([{ backgroundColor: last.tone }, {}], { duration: 420, easing: 'ease-out' });
    if (here !== last.home || here !== last.to) slide(last.from, last.to === here ? last.time : 0);
    if (!transition) document.querySelector('main')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' });
  }
  rest();
  if ('onpagereveal' in window) addEventListener('pagereveal', event => { if (left) { left = false; settle(); } arrive(event.viewTransition); const move = event.viewTransition; if (move) { move.ready.catch(() => {}); move.finished.then(over, over); } else over(); });
  else {
    arrive(); over();
    addEventListener('pageshow', event => { if (event.persisted) { left = false; settle(); } });
  }

  let wide = bar.offsetWidth;
  const size = new ResizeObserver(() => {
    window.eramLens({ el: bar, rim: 30, looks }, 'bar-lens');
    if (bar.offsetWidth !== wide) { wide = bar.offsetWidth; glide?.cancel(); glide = null; }
    if (!glide) rest();
  });
  // The language button counts too: when its words change, the links beside it move.
  [bar, nav, bar.querySelector('.language-switch'), ...links].forEach(el => el && size.observe(el));
  document.fonts?.ready.then(() => { if (!glide) rest(); });

  // Changing language: the new words are drawn over the old ones in a soft sweep, at the same place on the page.
  // The home page does this itself, because it also has to keep its film on the same scene.
  if (!solid) return;
  let turning = false;
  document.addEventListener('click', event => {
    const button = event.target.closest?.('.language-switch');
    if (!button || turning || calm.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !document.startViewTransition) return;
    event.preventDefault(); event.stopPropagation();
    const parts = [...document.querySelectorAll('main section,main>*,.site-footer')], mid = innerHeight / 2;
    const part = scrollY > 4 && parts.findLast(e => e.offsetHeight && e.getBoundingClientRect().top <= mid), box = part && part.getBoundingClientRect(), share = part && (mid - box.top) / box.height;
    root.classList.add('turn'); root.classList.toggle('to-ar', root.lang !== 'ar');
    document.startViewTransition(async () => {
      turning = true; button.click(); turning = false;
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]);
      rest();
      if (part) { const now = part.getBoundingClientRect(); scrollBy({ top: now.top + share * now.height - mid, behavior: 'instant' }); }
    }).finished.finally(() => root.classList.remove('turn', 'to-ar'));
  }, true);
})();

const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:3000';
const routes = ['/', '/about/', '/products/', '/projects/', '/contact/', ...['windows','doors','cladding','hand-rails','sky-light','garage-doors','rollup-shutters'].map(s => '/products/' + s + '/')];
const output = path.join(__dirname, 'screenshots');
const assert = (condition, message) => { if (!condition) throw new Error(message); };
(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    // External services are not needed to verify local layout and routing.
    await page.route('https://maps.google.com/**', route => route.abort());
    for (const route of routes) {
      const response = await page.goto(base + route, {waitUntil:'domcontentloaded'});
      assert(response.status() === 200, 'Route failed: ' + route);
      await page.locator('h1').waitFor();
      for (const width of [320,390,768,1024,1440]) {
        await page.setViewportSize({width,height:1000});
        const result = await page.evaluate(async () => {
          await Promise.all([...document.images].map(img => { img.loading = 'eager'; return img.decode().catch(() => {}); }));
          const hero = document.querySelector('.full-photo');
          const rect = hero?.getBoundingClientRect();
          return {
            overflow: document.documentElement.scrollWidth > innerWidth,
            broken: [...document.images].some(img => !img.naturalWidth),
            crop: hero ? Math.abs(rect.width / rect.height - hero.naturalWidth / hero.naturalHeight) > .005 || getComputedStyle(hero).objectFit !== 'contain' || getComputedStyle(hero).transform !== 'none' : false,
            outOfBounds: hero ? rect.left < 0 || rect.right > innerWidth : false,
            english: document.documentElement.lang === 'en',
          };
        });
        assert(!result.overflow && !result.broken && !result.crop && !result.outOfBounds && result.english, JSON.stringify({route,width,...result}));
      }
      console.log('PASS ' + route + ' at 320, 390, 768, 1024, 1440px');
      await page.setViewportSize({width:390,height:844});
      for (const distance of [500,1500]) {
        await page.evaluate(y => window.scrollTo(0,y), distance);
        await page.waitForTimeout(50);
        const pinned = await page.locator('.site-header').evaluate(header => {
          const rect = header.getBoundingClientRect();
          return rect.top > -1 && rect.top < 20 && rect.bottom > 0; // The home page bar floats a little below the top.
        });
        assert(pinned, 'Mobile header is not pinned: ' + route);
      }
    }
    for (const size of [{width:320,height:568},{width:390,height:844},{width:667,height:375}]) {
      await page.setViewportSize(size);
      await page.goto(base, {waitUntil:'domcontentloaded'});
      for (const y of [0,600,1500]) {
        await page.evaluate(value => window.scrollTo(0,value), y);
        await page.waitForTimeout(50);
        const visible = await page.locator('#primary-nav').evaluate(nav => {
          const links = [...nav.querySelectorAll('a')];
          const rects = links.map(link => link.getBoundingClientRect());
          return links.length === 5 && rects.every((r,i) =>
            r.width > 0 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth &&
            r.top >= 0 && r.bottom <= innerHeight &&
            Math.abs(r.top - rects[0].top) < 1 && (i === 0 || r.left >= rects[i-1].right));
        });
        assert(visible, 'All five navigation links must remain visible side by side');
        assert(await page.locator('.site-header button:not(.language-switch)').count() === 0, 'Header must have no dropdown buttons');
      }
      await page.locator('#primary-nav a[href="/products/"]').click();
      await page.waitForURL(base + '/products/');
      await page.locator('.product-card[href="/products/windows/"]').click();
      await page.waitForURL(base + '/products/windows/');
      assert(await page.locator('h1').innerText() === 'Windows', 'Product navigation failed');
    }
    const links = new Set();
    for(const route of routes) {
      await page.goto(base + route, {waitUntil:'domcontentloaded'});
      (await page.locator('a[href^="/"]').evaluateAll(nodes => nodes.map(n=>n.getAttribute('href')))).forEach(href=>links.add(href));
    }
    for(const href of links) assert((await page.request.get(base+href)).ok(), 'Broken link: '+href);
    await page.goto(base, {waitUntil:'domcontentloaded'});
    // The assembly film must reach its last frame and offer every finish.
    await page.setViewportSize({width:1440,height:1000});
    const toFilm = (id,part) => page.evaluate(([id,part]) => { const el = document.querySelector(id); scrollTo(0,el.offsetTop+part*(el.offsetHeight-innerHeight)); },[id,part]);
    await toFilm('#made',1);
    for (const finish of ['silver','champagne','graphite']) {
      await page.locator('button[data-finish="' + finish + '"]').click();
      assert(await page.locator('button[data-finish="' + finish + '"]').getAttribute('aria-pressed') === 'true', 'Finish selection failed');
    }
    for (const id of ['#arrival','#made','#dusk']) {
      await toFilm(id,.5);
      await page.waitForFunction(id => { return Number(document.querySelector(id).dataset.painted) > 0; }, id);
    }
    await page.evaluate(() => scrollTo(0,0));
    for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1000);
      await page.screenshot({path:path.join(output,name+'-hero.png')});
      await page.screenshot({path:path.join(output,name+'.png'),fullPage:true});
    }
    assert(errors.length === 0, errors.join('\n'));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.reload({waitUntil:'domcontentloaded'});
    assert(await page.locator('.film .caption').first().isVisible(), 'Reduced motion must show every caption');
    assert(await page.locator('button[data-finish="silver"]').isVisible(), 'Reduced motion must preserve controls');
    console.log('PASS always-visible horizontal mobile navigation, product navigation, internal links, runtime errors and image proportions.');
    console.log('PASS scroll films, finishes and reduced-motion stills.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');

// Run only our translation script. No network, tracking, WebGL or page scripts.
module.exports = function renderArabic(dir) {
  const script = fs.readFileSync(path.join(dir,'language.js'),'utf8');
  const sitemap = fs.readFileSync(path.join(dir,'sitemap.xml'),'utf8');
  const routes = require('./vercel.json').rewrites.filter(r=>r.has);
  const pages = [...sitemap.matchAll(/<loc>([^<]+\?lang=ar)<\/loc>/g)];
  assert.ok(pages.length && pages.length === routes.length);
  for (const [,url] of pages) {
    const pathname = new URL(url).pathname;
    const route = routes.find(r=>r.source===pathname);
    assert.ok(route, 'Missing Arabic route for '+pathname);
    const html = fs.readFileSync(path.join(dir,pathname,'en.html'),'utf8');
    const dom = new JSDOM(html,{url,runScripts:'outside-only'});
    const doc = dom.window.document;
    const title = doc.querySelector('title');
    const desc = doc.querySelector('meta[name="description"]');
    title.dataset.en = title.textContent;
    desc.dataset.en = desc.content;
    const values = new Map();
    for (const el of doc.body.querySelectorAll('*')) {
      if (el.matches('.language-switch')) continue;
      const fields = {};
      for (const attr of ['aria-label','placeholder','alt','title']) {
        if (el.hasAttribute(attr)) fields[attr] = el.getAttribute(attr);
      }
      el.childNodes.forEach((child,i)=>{
        if (child.nodeType===3 && child.data.trim()) fields[i]=child.data;
      });
      values.set(el,fields);
    }
    dom.window.eval(script);
    // The way back to English is a plain link in the page itself.
    assert.equal(doc.querySelector('.language-switch').getAttribute('href'),pathname);
    for (const [el,fields] of values) {
      for (const [key,original] of Object.entries(fields)) {
        const current = /^\d+$/.test(key) ? el.childNodes[key]?.data : el.getAttribute(key);
        if (current === original) delete fields[key];
      }
      if (Object.keys(fields).length) el.dataset.enOriginals = JSON.stringify(fields);
    }
    assert.equal(doc.documentElement.lang,'ar');
    assert.equal(doc.documentElement.dir,'rtl');
    assert.equal(doc.querySelector('link[rel=canonical]').href,url);
    assert.equal(doc.querySelector('link[hreflang=ar]').href,url);
    assert.equal(doc.querySelector('link[hreflang=en]').href,url.split('?')[0]);
    assert.equal(doc.querySelector('meta[property="og:url"]').content,url);
    assert.match(doc.title,/[\u0600-\u06ff]/);
    assert.match(doc.body.textContent,/[\u0600-\u06ff]/);
    const page = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'][0];
    assert.equal(page.url,url);
    assert.equal(page.inLanguage,'ar');
    if (page.mainEntity?.['@type']==='Service') {
      assert.equal(page.mainEntity.url,url);
      assert.match(page.mainEntity.name,/[\u0600-\u06ff]/);
    }
    fs.writeFileSync(path.join(dir,route.destination),dom.serialize());
    dom.window.close();
  }
};

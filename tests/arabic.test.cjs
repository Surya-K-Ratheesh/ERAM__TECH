const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const rewrites = require('../vercel.json').rewrites;
const routes = rewrites.filter(r=>r.has);

test('Arabic HTML and in-place language switching match the original pages',()=>{
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'eram-languages-'));
  const script = fs.readFileSync('language.js','utf8');
  for(const file of ['language.js','sitemap.xml',...routes.map(r=>r.source.slice(1)+'index.html')]){
    const dest = path.join(dir,file.replace(/index\.html$/,'en.html'));
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(file,dest);
  }
  require('../render-arabic.cjs')(dir);
  for(const route of routes){
    const base = 'https://www.eramtechksa.com'+route.source;
    const open = (file,url)=>new JSDOM(fs.readFileSync(path.join(dir,file),'utf8'),{url,runScripts:'outside-only'}).window;
    const ar = open(route.destination,base+'?lang=ar');
    const fallback = rewrites.find(r=>r.source===route.source && !r.has);
    assert.ok(rewrites.indexOf(route)<rewrites.indexOf(fallback));
    const original = open(fallback.destination,base+'?lang=ar');
    assert.equal(ar.document.querySelector('link[rel=canonical]').href,base+'?lang=ar');
    for(const w of [ar,original]) w.eval(script);
    for(const lang of ['ar','en','ar']){
      assert.equal(ar.document.documentElement.lang,lang);
      assert.equal(ar.document.title,original.document.title);
      const doc = ar.document;
      const page = JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent)['@graph'][0];
      const suffix = lang === 'ar' ? '?lang=ar' : '';
      assert.equal(doc.querySelector('link[hreflang="x-default"]').href, base);
      if (route.source !== '/') {
        const trail = page.breadcrumb.itemListElement;
        assert.equal(trail.at(-1).item,base+suffix);
        for(const crumb of trail) {
          assert.equal(new URL(crumb.item).search,suffix);
          assert.equal(/[\u0600-\u06ff]/.test(crumb.name),lang==='ar');
        }
      }
      if (page.mainEntity?.['@type']==='Service') {
        assert.equal(page.mainEntity.description,doc.querySelector('meta[name="description"]').content);
        const link=doc.querySelector('details a[href^="/contact/"]');
        assert.equal(link.getAttribute('href'),'/contact/'+suffix);
        assert.equal(/[\u0600-\u06ff]/.test(link.textContent),lang==='ar');
      }
      assert.equal(ar.document.body.innerHTML,original.document.body.innerHTML);
      for(const w of [ar,original]) w.document.querySelector('.language-switch').click();
    }
    ar.close();
    original.close();
  }
});

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const routes = require('../vercel.json').rewrites;

test('Arabic HTML and in-place language switching match the original pages',()=>{
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'eram-languages-'));
  const script = fs.readFileSync('language.js','utf8');
  for(const file of ['language.js','sitemap.xml',...routes.map(r=>r.source.slice(1)+'index.html')]){
    const dest = path.join(dir,file);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.copyFileSync(file,dest);
  }
  require('../render-arabic.cjs')(dir);
  for(const route of routes){
    const base = 'https://www.eramtechksa.com'+route.source;
    const open = (file,url)=>new JSDOM(fs.readFileSync(path.join(dir,file),'utf8'),{url,runScripts:'outside-only'}).window;
    const ar = open(route.destination,base+'?lang=ar');
    const original = open(route.source+'index.html',base+'?lang=ar');
    assert.equal(ar.document.querySelector('link[rel=canonical]').href,base+'?lang=ar');
    for(const w of [ar,original]) w.eval(script);
    for(const lang of ['ar','en','ar']){
      assert.equal(ar.document.documentElement.lang,lang);
      assert.equal(ar.document.title,original.document.title);
      assert.equal(ar.document.body.innerHTML,original.document.body.innerHTML);
      for(const w of [ar,original]) w.document.querySelector('.language-switch').click();
    }
    ar.close();
    original.close();
  }
});

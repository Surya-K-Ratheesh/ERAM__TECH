// Read-only production checks. Never submit forms or follow external URLs.
const {JSDOM} = require('jsdom');
const assert = require('node:assert/strict');
const origin = 'https://www.eramtechksa.com';
const assets = new Set(['/robots.txt','/assets/vendor/three/three.module.js','/assets/vendor/three/three.core.js']);
const anchors = new Map();
const fragments = [];
async function read(path,method='GET'){
  const url = new URL(path,origin);
  assert.equal(url.origin,origin);
  for(let attempt=0;;attempt++){
    try {
      const response = await fetch(url,{method,redirect:'error',signal:AbortSignal.timeout(15000)});
      assert.equal(response.status,200,url.href+' returned '+response.status);
      return await response.text();
    } catch(error) {
      if(attempt===2)throw new Error(url.href+' '+error.message);
      await new Promise(resolve=>setTimeout(resolve,1500));
    }
  }
}
async function batches(items,fn){
  for(let i=0;i<items.length;i+=4) await Promise.all(items.slice(i,i+4).map(fn));
}
(async()=>{
  const sitemap=await read('/sitemap.xml');
  const urls=new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m=>m[1]));
  assert.ok(urls.size>=24);
  const pages=new Set([...urls,...['/privacy/','/terms/','/thank-you/'].map(p=>origin+p)]);
  await batches([...pages],async url=>{
    const dom=new JSDOM(await read(url),{url});
    const d=dom.window.document;
    if(urls.has(url)){
      assert.equal(d.querySelector('link[rel=canonical]')?.href,url);
      assert.equal(d.documentElement.lang,url.endsWith('?lang=ar')?'ar':'en');
      assert.doesNotMatch(d.querySelector('meta[name=robots]')?.content||'',/noindex/i);
      for(const lang of ['en','ar']){
        const alt=d.querySelector('link[hreflang='+lang+']')?.href;
        assert.equal(alt,url.split('?')[0]+(lang==='ar'?'?lang=ar':''));
        assert.ok(urls.has(alt));
      }
      const graph=JSON.parse(d.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
      assert.equal(graph[0].url,url);
      assert.ok(graph.some(x=>x.email==='info@eramtechksa.com'));
    }
    anchors.set(url,new Set(Array.from(d.querySelectorAll('[id]'),e=>e.id)));
    const links=Array.from(d.querySelectorAll('[src],a[href],link[href],meta[property="og:image"]'),e=>e.src||e.href||e.content);
    for(const el of d.querySelectorAll('[srcset]'))for(const item of el.srcset.split(','))links.push(item.trim().split(/\s/)[0]);
    for(const link of links){
      const target=new URL(link,url);
      if(target.origin!==origin)continue;
      const hash=target.hash;
      target.hash='';
      if(hash)fragments.push([target.href,decodeURIComponent(hash.slice(1)),url]);
      if(!pages.has(target.href))assets.add(target.href);
    }
    dom.window.close();
  });
  for(const [page,id,from] of fragments)if(anchors.has(page))assert.ok(anchors.get(page).has(id),from+' links to missing '+page+'#'+id);
  await batches([...assets],p=>read(p,'HEAD'));
  console.log(pages.size,'pages,',fragments.length,'fragment references and',assets.size,'internal URLs checked');
})().catch(error=>{console.error(error);process.exitCode=1});

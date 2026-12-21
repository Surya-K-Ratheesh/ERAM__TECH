const fs=require('fs'),assert=require('assert/strict');
const origin='http://127.0.0.1:3000';
(async()=>{
 const map=await (await fetch(origin+'/sitemap.xml')).text();
 const pages=[...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
 assert.equal(new Set(pages).size,24);
 const links=new Set(['/favicon.ico','/robots.txt','/assets/vendor/three/three.module.js','/assets/vendor/three/three.core.js']);
 for(const url of pages.concat(['/privacy/','/terms/','/thank-you/','/missing-check/'])){
  const r=await fetch(new URL(url,origin)),html=await r.text();
  assert.equal(r.status,url==='/missing-check/'?404:200,url);
  assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  assert(!/<img\b(?![^>]*\balt=)/.test(html),url);
  if(url.startsWith('http')){
   const data=JSON.parse(html.split('application/ld+json">')[1].split('</script>')[0]);
   assert(data['@graph'][0].name);
   links.add(new URL(html.match(/property="og:image" content="([^"]+)"/)[1],origin).pathname);
  }else assert(html.includes('noindex,follow'));
  for(const m of html.matchAll(/(?:src|href)="(\/[^"]*)"/g))links.add(m[1]);
 }
 for(const path of links){
  const r=await fetch(new URL(path,origin),{method:'HEAD'});
  assert(r.ok,'Missing '+path);
 }
 console.log('Checked',pages.length,'sitemap entries, 4 utility pages and',links.size,'local links and assets');
})().catch(e=>{console.error(e);process.exitCode=1});

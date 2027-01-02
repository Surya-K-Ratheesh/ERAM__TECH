const fs=require('node:fs');
const {sitemap}=require('./seo.cjs');
const types={pack:'application/octet-stream',webmanifest:'application/manifest+json',html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',jpg:'image/jpeg',jpeg:'image/jpeg',ttf:'font/ttf',woff2:'font/woff2',mp4:'video/mp4',webm:'video/webm',png:'image/png',webp:'image/webp',ico:'image/x-icon',avif:'image/avif',txt:'text/plain',hdr:'application/octet-stream',glb:'model/gltf-binary'};
const port=Number(process.env.PORT || 3000);
const origin='http://127.0.0.1:'+port;
const headers=require('../vercel.json').headers.find(rule=>rule.source==='/(.*)').headers;
require('node:http').createServer((req,res)=>{
  for(const {key,value} of headers) res.setHeader(key,value);
  let file=new URL(req.url,origin).pathname.slice(1);
  if(file==='sitemap.xml'){
    res.setHeader('Content-Type','application/xml');
    return res.end(sitemap(origin));
  }
  if(!file||file.endsWith('/'))file+='index.html';
  const ext=file.split('.').pop();
  if(!/^[a-zA-Z0-9_/-]+(?:[.][a-zA-Z0-9_-]+)+$/.test(file)||!Object.hasOwn(types,ext)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});
    return fs.createReadStream('404.html').pipe(res);
  }
  res.setHeader('Content-Type',types[ext]);
  fs.createReadStream(file).pipe(res);
}).listen(port,'127.0.0.1');

// Run after deployment: node indexnow.cjs / /about/
// Public site verification token, deliberately served at /<key>.txt.
const key = '852d691892f44e6393cc076c075ab36f';
module.exports = {key};
const origin = 'https://www.eramtechksa.com';
async function live(path) {
  const response = await fetch(origin+path,{redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!response.ok) throw Error(path+' '+response.status);
  return response.text();
}
async function notify(paths){
  if(!paths.length)throw Error('Pass changed paths, for example / /about/ or --initial for first submission');
  const keyLocation = '/'+key+'.txt';
  if((await live(keyLocation)).trim()!==key)throw Error('Public key mismatch');
  const sitemap=await live('/sitemap.xml');
  const urlList=[...new Set(Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1]))]
    .filter(url=>url.startsWith(origin+'/') && (paths.includes('--initial') || paths.includes(new URL(url).pathname)));
  if(!urlList.length || urlList.length>10000)throw Error('Check the sitemap and requested paths');
  const res=await fetch('https://api.indexnow.org/indexnow',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{'Content-Type':'application/json; charset=utf-8'},
    body:JSON.stringify({host:new URL(origin).host,key,keyLocation:origin+keyLocation,urlList})
  });
  console.log('IndexNow',res.status,urlList.length,'URLs');
  if(![200,202].includes(res.status))throw Error(await res.text());
}
if(require.main===module)notify(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});

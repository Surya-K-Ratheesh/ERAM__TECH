const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const git = (...args) => execFileSync('git', args, {maxBuffer: 64 * 1024 * 1024});
const sensitive = /(^|\/)(?:\.env(?:\..*)?|\.npmrc|\.netrc|\.aws|\.ssh|id_(?:rsa|ed25519)|credentials[^/]*\.json|[^/]*service-account[^/]*\.json|[^/]+\.(?:env|key|pem|pfx|p12|kdbx|jks))(?:\/|$)/i;
const secrets = [
  /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/,
  /(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{35}|gh[pousr]_\w{30,}|github_pat_\w{24,}|sk-[\w-]{20,}|(?:sk|rk)_(?:live|test)_\w+|xox[baprs]-[\w-]+/,
  /\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{12,}/,
  /eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]+|[\w+]+:\/\/[^/\s:@]+:[^/\s@]+@/,
  /(?:api[_-]?key|password|passwd|secret|token|access[_-]?key|private[_-]?key|database_url)["']?\s*[:=]\s*["']?[\w+/=-]{8,}|bearer\s+[\w.-]{16,}/i
];
function check(file, data) {
  if (sensitive.test(file)) throw Error('Blocked sensitive path: ' + file);
  if (!data.subarray(0,8192).includes(0)) {
    const text = data.toString();
    if (secrets.some(pattern => pattern.test(text))) throw Error('Possible credential in ' + file);
  }
}
// Our own scripts and styles are published without comments and spare spaces. Names stay as they are.
let small;
try { small = require('esbuild'); } catch { console.warn('esbuild is missing: scripts and styles are published as written'); }
function tight(file, data) {
  const type = /\.(js|css)$/.exec(file)?.[1];
  if (!small || !type || file.startsWith('assets/vendor/')) return data;
  const {code} = small.transformSync(data.toString(), {loader:type, minifyWhitespace:true, minifySyntax:true, charset:'utf8', legalComments:'inline'});
  return Buffer.from(code);
}
// The home page carries its styles inside it, so its first picture never waits for three more files.
function inline(data) {
  return Buffer.from(data.toString().replace(/<link rel="stylesheet" href="\/([\w-]+\.css)\?v=[^"]*">/g,
    (_, file) => '<style>' + tight(file, fs.readFileSync(file)).toString().trim() + '</style>'));
}
function publish(dir = '.') {
  for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
    const file = path.posix.join(dir, entry.name);
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    if (entry.isDirectory()) {
      if (/^(aluminum-company-dammam|about|assets|contact|privacy|products|projects|terms|thank-you)(\/|$)/.test(file)) publish(file);
      continue;
    }
    if (!entry.isFile() || sensitive.test(file)) continue;
    if (!/\.(html|js|css|jpeg|jpg|webp|png|avif|svg|ico|ttf|woff2?|webmanifest|webm|mp4|glb|hdr|pack)$/.test(file)
        && !['robots.txt','sitemap.xml','assets/vendor/three/LICENSE',
          'assets/fonts/dm-sans-license.txt','assets/fonts/alexandria-license.txt','assets/fonts/mona-sans-license.txt','assets/fonts/italiana-license.txt'].includes(file)) continue;
    const data = fs.readFileSync(file);
    check(file, data);
    // Vercel serves an index file before testing query-based rewrites.
    const route = file.endsWith('index.html') && require('./vercel.json').rewrites
      .find(r=>!r.has && r.source.slice(1)+'index.html'===file);
    const dest = path.join('dist',route ? route.destination.slice(1) : file);
    fs.mkdirSync(path.dirname(dest), {recursive:true});
    fs.writeFileSync(dest, file === 'index.html' ? inline(data) : tight(file, data));
  }
}
// Run before a commit that changes a page's own content. A raised file version (?v=) alone is not a new date.
function dates() {
  const bare = text => text.replace(/\?v=[\w.-]+/g, '').replace(/\r/g, '');
  const day = new Date().toLocaleDateString('en-CA');
  const sitemap = fs.readFileSync('sitemap.xml', 'utf8').replace(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g, (_, url, known) => {
    const file = new URL(url).pathname.slice(1) + 'index.html';
    const changed = bare(fs.readFileSync(file, 'utf8')) !== bare(git('show', 'HEAD:' + file).toString());
    return `<loc>${url}</loc><lastmod>${changed ? day : known || git('log', '-1', '--format=%ad', '--date=short', '--', file).toString().trim()}</lastmod>`;
  });
  fs.writeFileSync('sitemap.xml', sitemap);
}
switch (require.main === module ? process.argv[2] : 'module') {
  case 'module': module.exports = {check}; break;
  case 'staged':
    for (const file of git('diff','--cached','--name-only','--diff-filter=ACMRT','-z').toString().split('\0').filter(Boolean)) {
      check(file, git('show', ':' + file));
    }
    break;
  case 'build':
    fs.mkdirSync('dist');
    publish();
    // IndexNow requires its public verification file at the host root.
    const key = require('./indexnow.cjs').key;
    fs.writeFileSync('dist/'+key+'.txt',key);
    // A fresh module graph for one retry, copied only from the checked vendor files.
    const vendor = 'dist/assets/vendor/three';
    fs.mkdirSync(vendor+'/retry');
    for (const name of ['three.module.js','three.core.js']) {
      fs.copyFileSync(vendor+'/'+name,vendor+'/retry/'+name);
    }
    require('./render-arabic.cjs')('dist');
    break;
  case 'dates': dates(); break;
  default: throw Error('Expected staged, build or dates');
}

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {check} = require('../security.cjs');
const files = execFileSync('git',['ls-files','-z'],{maxBuffer:1e8}).toString().split('\0').filter(f=>f && fs.existsSync(f));

test('no secret or private file is in the repository',()=>{
  for(const file of files) if(!file.startsWith('assets/vendor/')) check(file,fs.readFileSync(file));
  // The check itself must notice a key. Joined here so that this file passes it.
  assert.throws(()=>check('a.js',Buffer.from('const k="re_'+'AbCdEf12_AbCdEf1234567890"')));
  assert.throws(()=>check('.env',Buffer.from('')));
});
test('the browser only receives public code',()=>{
  for(const file of files.filter(f=>/\.(html|js)$/.test(f) && !/^(api|assets\/vendor|tests)\//.test(f)))
    assert.doesNotMatch(fs.readFileSync(file,'utf8'),/process\.env|RESEND_API_KEY|ENQUIRY_TO|api\.resend\.com/,file);
});
test('every page carries the protective headers',()=>{
  const all = Object.fromEntries(require('../vercel.json').headers.find(h=>h.source==='/(.*)').headers.map(h=>[h.key,h.value]));
  const csp = Object.fromEntries(all['Content-Security-Policy'].split(';').map(p=>p.trim().split(/ (.*)/s)));
  for(const [name,value] of Object.entries({'object-src':"'none'",'base-uri':"'none'",'frame-ancestors':"'none'",'script-src-attr':"'none'",'form-action':"'self'"})) assert.equal(csp[name],value);
  assert.doesNotMatch(csp['script-src'],/unsafe|\*|data:/);
  assert.equal(all['X-Content-Type-Options'],'nosniff');
  assert.equal(all['X-Frame-Options'],'DENY');
});
test('no page runs a script written inside it',()=>{
  for(const file of files.filter(f=>f.endsWith('.html')))
    for(const [,attrs] of fs.readFileSync(file,'utf8').matchAll(/<script\b([^>]*)>/g))
      assert.match(attrs,/\bsrc=|application\/ld\+json/,file);
});

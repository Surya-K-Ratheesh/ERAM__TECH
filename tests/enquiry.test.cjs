const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const sharp = require('sharp');
const enquiry = require('../api/enquiry');
const origin = 'https://www.eramtechksa.com';
let request = 0;
async function submit(change = () => {}, headers = {}) {
  const form = new FormData();
  for (const [k,v] of Object.entries({name:'Client',email:'visitor@example.org',message:'Project',interest:'Doors',_honey:''})) form.set(k,v);
  change(form);
  const body = new Response(form);
  const req = {
    method:'POST',
    headers:{origin,accept:'application/json','x-real-ip':String(++request),'content-type':body.headers.get('content-type'),...headers},
    async *[Symbol.asyncIterator]() { yield Buffer.from(await body.arrayBuffer()); }
  };
  const res = {statusCode:200,setHeader(){},end(s){this.body=s}};
  await enquiry(req,res);
  return res;
}
test('deployed Three.js matches audited dependency',()=>{
  for(const name of ['three.core.js','three.module.js']){
    const read = p=>fs.readFileSync(p+name,'utf8').replaceAll('\r\n','\n');
    assert.ok(read('assets/vendor/three/')===read(require('node:path').dirname(require.resolve('three'))+'/'));
  }
});
test('enquiries with mocked delivery',async t=>{
  process.env.RESEND_API_KEY='mock';
  process.env.ENQUIRY_TO='team@example.org';
  const sent=[];
  t.mock.method(global,'fetch',async (url,opts)=>{
    sent.push(JSON.parse(opts.body));
    return Response.json({id:'mock'});
  });
  const photo = (data,type='image/png')=>f=>f.append('attachment',new Blob([data],{type}),'client-file.png');
  const png=await sharp({create:{width:32,height:24,channels:3,background:'white'}}).png().withMetadata().toBuffer();
  const jpeg=await sharp(png).jpeg().toBuffer();
  for(const change of [f=>f.set('interest','unknown'),f=>f.append('email','duplicate'),f=>f.set('to','other'),
    f=>f.set('name','line\nbreak'),f=>f.set('_honey','bot'),f=>f.set('message',' '.repeat(20)),f=>f.set('email','invalid'),
    f=>f.set('name','Visit https://example.org'),f=>f.set('name','abc\u202Egnp'),f=>f.set('role','admin'),f=>f.set('price','1')]){
    assert.equal((await submit(change)).statusCode,400);
  }
  assert.equal((await submit(undefined,{origin:'https://example.org'})).statusCode,403);
  assert.equal((await submit(photo(png.subarray(0,20)))).statusCode,415);
  assert.equal((await submit(photo(jpeg))).statusCode,415);
  assert.equal((await submit(photo(Buffer.alloc(4200001)))).statusCode,413);
  assert.equal((await submit(f=>{for(let i=0;i<11;i++)photo(png)(f)})).statusCode,413);
  for(const fake of ['<?php echo 1;','<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>','MZ program'])
    assert.equal((await submit(photo(Buffer.from(fake)))).statusCode,415);
  assert.equal(sent.length,0);
  const result=await submit(f=>{
    f.set('name','محمد'); f.set('message','طلب عرض سعر');
    photo(png)(f); photo(jpeg,'image/jpeg')(f);
  });
  assert.deepEqual(JSON.parse(result.body),{accepted:true});
  assert.deepEqual(sent[0].to,['team@example.org']);
  assert.equal(sent[0].reply_to,'visitor@example.org');
  assert.match(sent[0].text,/طلب عرض سعر/);
  assert.equal(sent[0].attachments.length,2);
  assert.equal((await sharp(Buffer.from(sent[0].attachments[0].content,'base64')).metadata()).exif,undefined);
  for(let i=0;i<7;i++)assert.equal((await submit(f=>f.set('_honey','bot'),{'x-real-ip':'same'})).statusCode,i===6?429:400);
  // The same visitor cannot keep sending: 20 a day, whatever the pace.
  const real=Date.now; let clock=real(); t.mock.method(Date,'now',()=>clock);
  for(let i=0;i<21;i++){clock+=61000;assert.equal((await submit(f=>f.set('message','Project '+i),{'x-real-ip':'daily'})).statusCode,i===20?429:200);}
  assert.equal(sent.length,21);
  delete process.env.ENQUIRY_TO;
  assert.equal((await submit()).statusCode,503);
  assert.equal(sent.length,21);
});

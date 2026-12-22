const { createHash } = require('node:crypto');
const attempts = new Map();
const limit = 4200000;
const site = 'https://www.eramtechksa.com';
const topics = new Set(['General project enquiry','Windows','Doors','Cladding','Hand Rails','Sky Light','Garage Doors','Rollup Shutters']);
const fields = new Set(['name','email','interest','message','_honey']);

async function cleanPhoto(file) {
  const sharp = require('sharp');
  const format = file.type === 'image/png' ? 'png' : 'jpeg';
  const image = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 64000000, failOn:'warning'
  });
  const meta = await image.metadata();
  if (meta.format !== format || (meta.pages || 1) !== 1) throw Error('Invalid photo');
  // Rebuild pixels without EXIF location, original filenames or trailing data.
  const clean = image.autoOrient().resize({width:4096,height:4096,fit:'inside',withoutEnlargement:true});
  const data = await (format === 'png' ? clean.png() : clean.jpeg({quality:92})).toBuffer();
  return data;
}

module.exports = async function enquiry(req, res) {
  res.setHeader('Cache-Control','no-store');
  function fail(status) {
    res.statusCode = status;
    res.end('Enquiry not confirmed. Please use WhatsApp.');
  }
  if (req.method !== 'POST') return fail(405);
  if (req.headers.origin !== site || req.headers['sec-fetch-site'] === 'cross-site' ||
      !req.headers['content-type']?.startsWith('multipart/form-data;')) return fail(403);
  if (!process.env.RESEND_API_KEY || !process.env.ENQUIRY_TO) return fail(503);
  if (Number(req.headers['content-length']) > limit) return fail(413);

  // Best-effort per-instance throttling in addition to the hidden bot field.
  const ip = req.headers['x-real-ip'] || req.socket.remoteAddress;
  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
  const entry = attempts.get(ip) || {count:0, until:now + 60000};
  if (++entry.count > 6 || attempts.size >= 5000) {
    res.setHeader('Retry-After','60');
    return fail(429);
  }
  attempts.set(ip, entry);

  let form;
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > limit) return fail(413);
      chunks.push(chunk);
    }
    form = await new Response(Buffer.concat(chunks), {
      headers:{'Content-Type':req.headers['content-type']}
    }).formData();
  } catch { return fail(400); }

  const seen = new Set();
  const photos = [];
  for (const [key,item] of form) {
    if (key === 'attachment' && typeof item !== 'string') {
      if (!item.size && !item.name) continue;
      if (!item.size || photos.length >= 10) return fail(413);
      if (!['image/png','image/jpeg'].includes(item.type)) return fail(415);
      photos.push(item);
      continue;
    }
    if (!fields.has(key) || seen.has(key) || typeof item !== 'string' ||
        /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(item) ||
        (key !== 'message' && /[\r\n]/.test(item))) return fail(400);
    seen.add(key);
  }
  const value = key => form.get(key)?.trim() || '';
  const name = value('name'), email = value('email'), interest = value('interest'), message = value('message');
  if (form.get('_honey') !== '' || !name || name.length > 120 || !message || message.length > 5000 ||
      email.length > 254 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) ||
      !topics.has(interest)) return fail(400);
  const attachments = [];
  let outputSize = 0;
  for (const file of photos) {
    let bytes;
    try { bytes = await cleanPhoto(file); } catch { return fail(415); }
    outputSize += bytes.length;
    if (outputSize > 20000000) return fail(413);
    const png = file.type === 'image/png';
    attachments.push({filename:'project-'+(attachments.length+1)+(png?'.png':'.jpg'),content:bytes.toString('base64')});
  }
  const payload = {
    from:'Eram Tech Website <enquiries@eramtechksa.com>',
    to:[process.env.ENQUIRY_TO], reply_to:email, subject:'Eram Tech | Website enquiry',
    text:['Name: '+name,'Email: '+email,'Interest: '+interest,'',message].join('\n'), attachments
  };
  const hash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  try {
    const response = await fetch('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'enquiry-'+hash},
      body:JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok || !result.id) {
      console.error('Enquiry provider status',response.status,result.name);
      return fail(502);
    }
    console.log('Enquiry accepted',result.id);
  } catch { return fail(504); }
  if (req.headers.accept === 'application/json') {
    res.setHeader('Content-Type','application/json');
    return res.end('{"accepted":true}');
  }
  res.writeHead(303,{Location:'/thank-you/'}).end();
};

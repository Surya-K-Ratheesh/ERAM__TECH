const { createHash } = require('node:crypto');
const attempts = new Map();
const senders = new Map();
let working = 0;
const limit = 4200000;
const site = 'https://www.eramtechksa.com';
const topics = new Set(['General project enquiry','Windows','Doors','Cladding','Hand Rails','Sky Light','Garage Doors','Rollup Shutters']);
const fields = new Set(['name','email','interest','message','_honey']);

// Photos are opened for real here: the name and type a visitor claims are never trusted.
async function cleanPhoto(file, room) {
  const sharp = require('sharp');
  const format = file.type === 'image/png' ? 'png' : 'jpeg';
  const image = sharp(Buffer.from(await file.arrayBuffer()), {
    limitInputPixels: 64000000, failOn:'warning'
  });
  const meta = await image.metadata();
  if (meta.format !== format || (meta.pages || 1) !== 1 || meta.width * meta.height > room) throw Error('Invalid photo');
  // Rebuild pixels without EXIF location, original filenames or trailing data.
  const clean = image.autoOrient().resize({width:4096,height:4096,fit:'inside',withoutEnlargement:true});
  const data = await (format === 'png' ? clean.png() : clean.jpeg({quality:92})).toBuffer();
  return {data, pixels:meta.width * meta.height};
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
  // Nobody needs more than 20 enquiries in a day.
  for (const [key, day] of senders) if (day.until <= now) senders.delete(key);
  const day = senders.get(ip) || {count:0, until:now + 86400000};
  if (day.count >= 20 || senders.size >= 20000) {
    res.setHeader('Retry-After','3600');
    return fail(429);
  }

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
        (key !== 'message' && /[\r\n]/.test(item)) ||
        // Characters that reverse text can disguise an address; a name is never a link.
        /[\u202a-\u202e\u2066-\u2069]/.test(item) || (key === 'name' && /:\/\/|www\./i.test(item))) return fail(400);
    seen.add(key);
  }
  const value = key => form.get(key)?.trim() || '';
  const name = value('name'), email = value('email'), interest = value('interest'), message = value('message');
  if (form.get('_honey') !== '' || !name || name.length > 120 || !message || message.length > 5000 ||
      email.length > 254 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) ||
      !topics.has(interest)) return fail(400);
  const attachments = [];
  let outputSize = 0, room = 200000000;
  // Opening photos is the heavy part, so only a few enquiries may do it at once.
  if (photos.length && working >= 3) {
    res.setHeader('Retry-After','30');
    return fail(429);
  }
  if (photos.length) working++;
  try {
    for (const file of photos) {
      let bytes;
      try { const photo = await cleanPhoto(file, room); bytes = photo.data; room -= photo.pixels; } catch { return fail(415); }
      outputSize += bytes.length;
      if (outputSize > 20000000) return fail(413);
      const png = file.type === 'image/png';
      attachments.push({filename:'project-'+(attachments.length+1)+(png?'.png':'.jpg'),content:bytes.toString('base64')});
    }
  } finally { if (photos.length) working--; }
  const payload = {
    from:'Eram Tech Website <enquiries@eramtechksa.com>',
    to:[process.env.ENQUIRY_TO], reply_to:email, subject:'Eram Tech | Website enquiry',
    text:['Name: '+name,'Email: '+email,'Interest: '+interest,'',message,'','Sent from the website form. The sender is not verified: open links with care.'].join('\n'), attachments
  };
  day.count++;
  senders.set(ip, day);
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

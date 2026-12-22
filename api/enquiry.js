const { createHash } = require('node:crypto');
const attempts = new Map();
const limit = 4200000;
const site = 'https://www.eramtechksa.com';

module.exports = async function enquiry(req, res) {
  res.setHeader('Cache-Control','no-store');
  function fail(status) {
    res.statusCode = status;
    res.end('Enquiry not confirmed. Please contact info@eramtech.co or use WhatsApp.');
  }
  if (req.method !== 'POST') return fail(405);
  if (req.headers.origin !== site || !req.headers['content-type']?.startsWith('multipart/form-data;')) return fail(403);
  if (!process.env.RESEND_API_KEY) return fail(503);
  if (Number(req.headers['content-length']) > limit) return fail(413);

  // Best-effort per-instance throttling in addition to the hidden bot field.
  const ip = req.headers['x-real-ip'] || req.socket.remoteAddress;
  const now = Date.now();
  for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
  const entry = attempts.get(ip) || {count:0, until:now + 60000};
  if (++entry.count > 6 || attempts.size >= 5000) return fail(429);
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

  const value = key => typeof form.get(key) === 'string' ? form.get(key).trim() : '';
  const name = value('name'), email = value('email'), interest = value('interest'), message = value('message');
  if (form.get('_honey') !== '' || !name || name.length > 120 || !message || message.length > 5000 ||
      email.length > 254 || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email) ||
      !interest || interest.length > 120 || /[\r\n\0]/.test(name+interest+email)) return fail(400);
  const attachments = [];
  for (const file of form.values()) {
    if (typeof file === 'string' || (!file.name && !file.size)) continue;
    if (!file.size || attachments.length >= 10) return fail(413);
    const bytes = Buffer.from(await file.arrayBuffer());
    const png = file.type === 'image/png' && bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a';
    const jpg = file.type === 'image/jpeg' && bytes.subarray(0,3).toString('hex') === 'ffd8ff';
    if (!png && !jpg) return fail(415);
    attachments.push({filename:'project-'+(attachments.length+1)+(png?'.png':'.jpg'),content:bytes.toString('base64')});
  }
  const payload = {
    from:'Eram Tech Website <enquiries@eramtechksa.com>',
    to:['info@eramtech.co'], reply_to:email, subject:'Eram Tech | Website enquiry',
    text:['Name: '+name,'Email: '+email,'Interest: '+interest,'',message].join('\n'), attachments
  };
  const hash = createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  if (req.headers['x-delivery-check']) {
    if (Date.now() > 1797928944528 || hash !== 'c1a7d45f8ca62c11b526aa20bcf83dad16b3a354f8fc37ad51c749248dd9df9d') return fail(403);
    payload.to = [email];
    payload.reply_to = 'info@eramtech.co';
    payload.subject = '[TEST] Eram Tech Gmail delivery';
  }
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

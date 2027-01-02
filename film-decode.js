// Prepares film pictures away from the page, so that scrolling never waits for it (see load() and decode() in home-film.js).
// A pack is a list of files and their sizes, then the files. It is read while it arrives, and each picture is passed on at once.
async function unpack(id, url) {
  const answer = await fetch(url);
  if (!answer.ok) throw Error(answer.status);
  const body = answer.body.getReader(), group = {};
  let data = new Uint8Array(0), more = [], size = 0, at = 0, list = null;
  for (;;) {
    const { done, value } = await body.read();
    if (value) { more.push(value); size += value.length; }
    // Joined only once a whole picture has arrived, so the bytes are not copied again and again.
    if (!done && size < (list?.length ? list[0][1] : 4)) continue;
    const all = new Uint8Array(size); let n = 0;
    for (const m of [data.subarray(at), ...more]) { all.set(m, n); n += m.length; }
    data = all; more = []; at = 0;
    if (!list && data.length >= 4) { const head = new DataView(data.buffer).getUint32(0, true); if (data.length >= 4 + head) { list = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + head))); at = 4 + head; } }
    while (list?.length && data.length - at >= list[0][1]) {
      const [file, long] = list.shift(), i = +file.slice(1, 4), kind = file.endsWith('_m.webp') ? 'mask' : file.endsWith('_f.webp') ? 'flow' : 'image';
      (group[i] ??= { image: null, mask: null, flow: null })[kind] = new Blob([data.subarray(at, at + long)], { type: kind === 'image' ? 'image/avif' : 'image/webp' }); at += long;
      if (!list.length || +list[0][0].slice(1, 4) !== i) { postMessage({ id, i, file: group[i] }); delete group[i]; }
    }
    size = data.length - at;
    if (done) { if (!list || list.length) throw Error('Cut short'); return; }
  }
}
onmessage = async ({ data: { id, parts, pack, warm } }) => {
  if (warm) {
    // Starts the graphics driver, so that the page itself never waits for it. Given back once the films have their own.
    try { const gl = new OffscreenCanvas(1, 1).getContext('webgl2'); gl.getParameter(gl.VERSION); setTimeout(() => gl.getExtension('WEBGL_lose_context')?.loseContext(), 6000); } catch { /* The page starts it. */ }
    postMessage({ id, end: true }); return;
  }
  if (pack) { unpack(id, pack).then(() => postMessage({ id, end: true }), () => postMessage({ id })); return; }
  try {
    const bitmaps = await Promise.all(parts.map(p => p ? createImageBitmap(p[0], p[1]) : null));
    postMessage({ id, bitmaps }, bitmaps.filter(Boolean));
  } catch { postMessage({ id }); }
};

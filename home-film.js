(() => {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.toggle('still', still);
  const coarse = matchMedia('(pointer:coarse)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const tallQuery = matchMedia('(max-aspect-ratio:9999/10000)');


  // Draws the moment between two frames: each pixel is moved along its own motion map, so the
  // picture changes on every screen refresh, not only when the next frame arrives.
  const VERTEX = `#version 300 es
in vec2 corner; out vec2 at; void main() { at = vec2(corner.x, 1. - corner.y); gl_Position = vec4(corner * 2. - 1., 0., 1.); }`;
  const FRAGMENT = `#version 300 es
precision highp float; in vec2 at; out vec4 o;
uniform sampler2D a, b, flow, ma, mb, hi, hm; uniform float rest, u, most, shutter, zoom; uniform float ahead, lite; uniform bool cut, parts;
// Where two surfaces meet, take the motion of one or the other, never a mixture.
vec4 chart(vec2 p) { ivec2 s = textureSize(flow, 0); vec4 m = texture(flow, p), n = texelFetch(flow, clamp(ivec2(p * vec2(s)), ivec2(0), s - 1), 0); return !parts && distance(m.rg, n.rg) * most > .0015 ? n : m; }
vec2 motion(vec2 p) { return (chart(p).rg * 255. - 128.) / 127. * most * vec2(1., -1.); }
// Crisp sampling, so an in-between picture is as sharp as a stored one and detail never twinkles.
vec3 crisp(sampler2D s, vec2 p) {
  if (lite > .5) return texture(s, p).rgb;
  vec2 z = vec2(textureSize(s, 0)), q = p * z, c = floor(q - .5) + .5, f = q - c;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2;
  vec2 a = (c - 1.) / z, b = (c + w2 / w) / z, d = (c + 2.) / z;
  vec4 o = vec4(texture(s, vec2(b.x, a.y)).rgb, 1.) * w.x * w0.y + vec4(texture(s, vec2(a.x, b.y)).rgb, 1.) * w0.x * w.y + vec4(texture(s, b).rgb, 1.) * w.x * w.y + vec4(texture(s, vec2(d.x, b.y)).rgb, 1.) * w3.x * w.y + vec4(texture(s, vec2(b.x, d.y)).rgb, 1.) * w.x * w3.y;
  return clamp(o.rgb / o.a, 0., 1.);
}
float inside(vec2 p) { vec2 q = step(vec2(0.), p) * step(p, vec2(1.)); return q.x * q.y; }
void main() {
  vec2 here = .5 + (at - .5) / zoom, mid = here; vec2 f = vec2(0.);
  if (most > 0.) { for (int i = 0; i < 3; i++) mid = here + (.5 - u) * motion(mid); f = motion(mid); }
  vec2 pa = mid - .5 * f, pb = mid + .5 * f;
  float w = parts ? smoothstep(.15, .85, u) : u, ia = inside(pa), ib = inside(pb);
  if (ia != ib) w = ib;
  if (most <= 0.) w = u;
  // Loose door parts on a plain ground: where the ground shows, take whichever frame shows it.
  float bare = parts && most > 0. ? (1. - smoothstep(.3, .7, texture(flow, mid).b)) * smoothstep(0., .25, min(u, 1. - u)) : 0.;
  if (bare > 0.) { vec3 ground = vec3(.804, .886, .961); w = mix(w, step(distance(texture(b, pb).rgb, ground), distance(texture(a, pa).rgb, ground)), bare); }
  // Beside a moving edge only one of the two frames shows what is there: use that one.
  if (!parts && most > 0.) { float only = chart(mid).b, near = smoothstep(0., .2, min(u, 1. - u)); w = mix(w, smoothstep(.1, .9, only), smoothstep(.15, .45, abs(only - .5)) * near); }
  // Motion blur grows in gently from the still picture. Where it is complete, the sharp picture is not needed at all.
  float soft = most > 0. ? smoothstep(.03, .3, shutter) : 0.; vec3 c = vec3(0.);
  if (soft < 1.) c = mix(crisp(a, pa), crisp(b, pb), w);
  // Two blended pictures are a touch softer than one: give back what the blend took away.
  if (!parts && most > 0. && lite < .5 && soft < 1.) {
    vec2 z = 1. / vec2(textureSize(a, 0)); vec3 ring = vec3(0.);
    for (int k = 0; k < 4; k++) { vec2 d = z * vec2(k < 2 ? -1. : 1., (k & 1) == 0 ? -1. : 1.); ring += mix(texture(a, pa + d).rgb, texture(b, pb + d).rgb, w); }
    c = clamp(c + (c - ring * .25) * .16 * smoothstep(0., .2, min(u, 1. - u)), 0., 1.);
  }
  if (soft > 0.) { vec3 s = vec3(0.); int n = lite > .5 ? 2 : 3; for (int k = -n; k <= n; k++) { vec2 d = f * shutter * float(k) / float(2 * n); s += mix(texture(a, pa + d).rgb, texture(b, pb + d).rgb, w); } c = mix(c, s / float(2 * n + 1), soft); }
  float m = cut ? mix(texture(ma, pa).a, texture(mb, pb).a, w) : 1.;
  // At rest in a scene, its large still takes over from the film frame. While the camera is still settling, the still
  // moves along with the film, so the two pictures always lie exactly on top of each other.
  if (rest > 0.) { vec2 ph = most > 0. ? mid + (ahead - .5) * f : here; float k = rest * inside(ph); c = mix(c, crisp(hi, ph), k); if (cut) m = mix(m, texture(hm, ph).a, k); }
  o = vec4(c, m);
}`;
  // Shows a finished picture: whole, or only what stands in front of the large words.
  const SHOW = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D done; uniform bool cut;
void main() { vec4 c = texelFetch(done, ivec2(gl_FragCoord.xy), 0); o = cut ? vec4(c.rgb * c.a, c.a) : vec4(c.rgb, 1.); }`;
  class Painter {
    constructor(canvas) {
      const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false });
      if (!gl) throw Error('No WebGL');
      this.canvas = canvas;
      const info = gl.getExtension('WEBGL_debug_renderer_info'); this.slow = !!info && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      // Preparing the programs takes a phone a moment. It happens in the background; ready() tells when it is over.
      this.later = gl.getExtension('KHR_parallel_shader_compile');
      const build = source => { const p = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, source]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'corner'); gl.linkProgram(p); return p; };
      this.main = build(FRAGMENT); this.show = build(SHOW); this.ok = false;
      this.spare = new Map(); this.blank = this.texture(null);
    }
    ready() {
      if (this.ok) return true;
      const gl = this.gl, both = [this.main, this.show];
      if (this.later && !both.every(p => gl.getProgramParameter(p, this.later.COMPLETION_STATUS_KHR))) return false;
      for (const p of both) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.cut = gl.getUniformLocation(this.show, 'cut'); gl.useProgram(this.show); gl.uniform1i(gl.getUniformLocation(this.show, 'done'), 0);
      gl.useProgram(this.main); this.u = {}; for (const n of ['a', 'b', 'flow', 'ma', 'mb', 'hi', 'hm', 'rest', 'ahead', 'lite', 'u', 'most', 'shutter', 'zoom', 'cut', 'parts']) this.u[n] = gl.getUniformLocation(this.main, n);
      ['a', 'b', 'flow', 'ma', 'mb', 'hi', 'hm'].forEach((n, i) => gl.uniform1i(this.u[n], i));
      return this.ok = true;
    }
    // A picture of the canvas's size to draw into, kept for the next time.
    sheet() {
      const gl = this.gl, { width: w, height: h } = this.canvas, id = w + 'x' + h, sheets = this.sheets ??= new Map();
      let s = sheets.get(id);
      if (!s) {
        if (sheets.size > 1) for (const [k, v] of sheets) { gl.deleteTexture(v.t); gl.deleteFramebuffer(v.f); sheets.delete(k); break; }
        s = { t: gl.createTexture(), f: gl.createFramebuffer() }; gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, s.t);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.t, 0); sheets.set(id, s);
      }
      return s;
    }
    texture(image) {
      const gl = this.gl, size = image ? image.width + 'x' + image.height : '', used = this.spare.get(size)?.pop(), t = used || gl.createTexture();
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); t.size = size; t.from = this;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      if (image) {
        // A texture that is used again costs half the time of a new one, which is what keeps slower phones smooth.
        if (!used) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, image.width, image.height);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, image);
        if (used) return t;
      }
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 0, 255]));
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    }
    done(t) {
      if (t.from !== this) return; // From before the graphics memory was lost.
      if (!this.spare.has(t.size)) this.spare.set(t.size, []);
      const list = this.spare.get(t.size); if (list.length < (coarse ? 3 : 8)) list.push(t); else this.gl.deleteTexture(t);
    }
    // Gives back the graphics memory that is only kept for reuse.
    clear() {
      const gl = this.gl;
      for (const list of this.spare.values()) list.forEach(t => gl.deleteTexture(t));
      this.spare.clear();
      for (const s of this.sheets?.values() || []) { gl.deleteTexture(s.t); gl.deleteFramebuffer(s.f); }
      this.sheets?.clear();
    }
    draw(a, b, flow, most, u, shutter, zoom, front, fine, rest = 0, ahead = 0) {
      const gl = this.gl; gl.useProgram(this.main);
      [a.image, b.image, flow || this.blank, a.mask || this.blank, b.mask || this.blank, fine?.image || this.blank, fine?.mask || a.mask || this.blank].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
      gl.uniform1f(this.u.rest, fine ? rest : 0); gl.uniform1f(this.u.ahead, ahead); gl.uniform1f(this.u.lite, pace.level ? 1 : 0); gl.uniform1f(this.u.u, u); gl.uniform1f(this.u.most, flow ? most : 0); gl.uniform1f(this.u.shutter, shutter); gl.uniform1f(this.u.zoom, zoom); gl.uniform1i(this.u.cut, front ? 1 : 0); gl.uniform1i(this.u.parts, this.parts ? 1 : 0);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      if (!front) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return; }
      // With something in front of the words the picture is needed twice, but the work is done once.
      const s = this.sheet(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(this.show); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.t);
      gl.uniform1i(this.cut, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); front();
      gl.uniform1i(this.cut, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  // The phone films are light so they play smoothly. Where the scroll comes to rest there is also a large, sharp still:
  // [position, name, has an outline]. It fades in as the film settles and gives way as soon as it moves.
  const FINE = { a: [[0, 'a0', 1], [.3, 'a1'], [.48, 'a2'], [.758, 'a3']], s: [[.06383, 's0'], [1, 's1']], d: [[.42, 'd0', 1], [1, 'd1', 1]] };

  // Coming from another page, the films wait until the move between the pages is over: until then their first picture stands in.
  let open = !window.eramArrived || performance.getEntriesByType('navigation')[0]?.type !== 'navigate';
  if (!open) window.eramArrived.then(() => { open = true; wake(); });

  // Until the first touch, scroll or key, the films prepare themselves slowly in the background, so that opening the page
  // never loads the processor. From then on everything runs at full speed.
  let used = scrollY > 4, use; const inUse = new Promise(done => { use = () => { used = true; done(); }; if (used) done(); });
  for (const e of ['touchstart', 'pointerdown', 'wheel', 'keydown', 'scroll']) addEventListener(e, () => { if (!used) { use(); wake(); } }, { once: true, passive: true });
  const unhurried = ms => used ? null : Promise.race([inUse, new Promise(r => setTimeout(r, ms))]);

  // Every device gets the most it can draw smoothly. When the refreshes of a moving scene take too long, the films draw
  // fewer pixels with a simpler sharpening, and the glass stops blurring what is behind it. It is remembered for the visit.
  let films;
  const pace = { level: 0, slow: 0, seen: 0, n: 0, rest: 0, before: 0, tries: 0, done: false };
  try { pace.level = Math.min(2, +sessionStorage.getItem('eram-pace') || 0); } catch { /* Starts at the top. */ }
  // Lighter from the start where the device says it is modest: an older phone, or a computer that draws without a graphics card.
  // (A computer that draws without a graphics card is noticed by the first film, see prepare().)
  if (!pace.level && (navigator.deviceMemory <= 3 || coarse && (navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 6 && !/iPhone|iPad|Macintosh/.test(navigator.userAgent)))) pace.level = 1;
  const settleFor = () => { root.classList.toggle('lite', pace.level > 0); films?.forEach(f => f.size()); };
  function judge(dt) {
    if (pace.done || document.hidden || dt > 250) return;
    // A good half second at a time, and only twice in a row counts: the first moments of a move also decode pictures.
    pace.seen += dt; pace.n++; pace.slow += dt > 24 ? dt : 0;
    if (pace.seen < 600) return;
    const poor = pace.slow / pace.seen > .22, mean = pace.seen / pace.n; pace.seen = pace.slow = pace.n = 0;
    if (pace.before) {
      // No quicker than before: the screen itself refreshes slowly, as in a phone's low power mode. Full quality again.
      if (++pace.tries < 2) return;
      const helped = mean < pace.before * .88; pace.before = pace.tries = pace.rest = 0;
      if (!helped) { pace.level--; pace.done = true; settleFor(); keep(); return; }
    }
    pace.rest = poor ? pace.rest + 1 : 0;
    if (pace.rest < 2) return;
    if (pace.level > 1) { pace.done = true; return; }
    pace.rest = 0; pace.before = mean; pace.tries = 0; pace.level++; settleFor(); keep();
  }
  const keep = () => { try { sessionStorage.setItem('eram-pace', pace.level); } catch { /* Measured again next time. */ } };

  // Decoding and shrinking pictures happens in a worker where the browser has one, or else here.
  let worker = null, asked = 0; const waiting = new Map();
  const here = parts => Promise.all(parts.map(p => p ? createImageBitmap(p[0], p[1]) : null));
  const pictures = parts => worker ? new Promise((yes, no) => { waiting.set(++asked, { yes, no, parts }); worker.postMessage({ id: asked, parts }); }) : here(parts);
  if (!still) try {
    worker = new Worker('/film-decode.js?v=3');
    worker.onmessage = ({ data }) => {
      const w = waiting.get(data.id); if (data.file) { w.keep(data.i, data.file); return; }
      waiting.delete(data.id); if (w.keep) { data.end ? w.yes() : w.no(Error('Pack')); return; }
       data.bitmaps ? w.yes(data.bitmaps) : here(w.parts).then(w.yes, w.no); };
    worker.onerror = () => { worker = null; for (const w of waiting.values()) w.keep ? w.no(Error('Worker')) : here(w.parts).then(w.yes, w.no); waiting.clear(); };
  } catch { worker = null; }
  // The first drawing surface starts the graphics driver, and the page stands still meanwhile: half a second on a modest
  // phone. So the worker asks for one first, and the films begin when the driver is running.
  let warm = false;
  const warmUp = () => {
    const go = () => { if (!warm) { warm = true; wake(); } };
    if (!worker || still) { go(); return; }
    waiting.set(++asked, { yes: go, no: go, keep() {} }); worker.postMessage({ id: asked, warm: true }); setTimeout(go, 2500);
  };

  // One scroll film: numbered frames, decoded and sent to the GPU just ahead of the scroll position.
  class Film {
    constructor(el) {
      this.el = el;
      this.key = el.dataset.film;
      this.base = $('.base', el); this.front = $('.front', el);
      this.captions = $$('[data-from]', el).map(node => ({ node, a: +node.dataset.from, b: +node.dataset.to }));
      this.range = (el.dataset.mask || '2,2').split(',').map(Number);
      this.p = 0; this.zoom = 1; this.cost = 1; // what sending one picture to the GPU takes here, in milliseconds
      this.painter = null;
      this.base.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      this.base.addEventListener('webglcontextrestored', () => { this.lost = false; this.painter = new Painter(this.base); this.setup(); wake(); });
      this.setup();
    }
    setup() {
      this.tall = tallQuery.matches;
      this.count = +(this.tall ? this.el.dataset.tall : this.el.dataset.wide);
      // Some films have extra frames where things move fastest, so their frames are not evenly spaced.
      this.times = window.filmTimes?.[this.key]?.[this.tall ? 'tall' : 'wide'];
      if (this.painter) this.painter.parts = this.key === 's';
      this.dir = `/assets/film/${this.tall ? 'tall' : 'wide'}/`;
      this.most = window.filmMotion?.[this.tall ? 'tall' : 'wide']?.[this.key] || [];
      this.ready?.forEach(f => this.free(f)); this.small?.forEach(f => this.free(f)); this.queue?.forEach(f => { f.bitmaps.forEach(b => b?.close()); if (f.sent) this.free(f.sent); }); this.fine?.forEach(f => f.tex && this.free(f.tex));
      this.fine = this.tall && this.painter ? FINE[this.key].map(([p, name, cut]) => ({ p, name, cut, in: 0 })) : [];
      this.files = new Map(); this.ready = new Map(); this.small = new Map(); this.queue = []; this.busy = new Set();
      this.shown = ''; this.v = 0; this.at = null; this.started = this.full = this.rich = false; this.run = {};
      this.size();
    }
    // Match the screen's own pixels, within what the frames can fill.
    // On an upright screen the film is drawn at its own size while it moves, and at the screen's full size once it rests.
    size() {
      const [w, h, most] = this.tall ? [9, 16, 1080] : [16, 9, 2048];
      const full = Math.min(most, Math.max(640, this.base.clientWidth * Math.min(devicePixelRatio || 1, this.tall ? 3 : 2)));
      const width = Math.round((this.tall && !still ? this.rich ? full : Math.min(full, [720, 600, 480][pace.level]) : [1, .75, .55][pace.level] * full) / w) * w;
      for (const c of [this.base, this.front]) if (c && c.width !== width) { c.width = width; c.height = width / w * h; this.shown = ''; }
    }
    // Out of view, a film gives its pictures back: a phone that holds all three films at once becomes slow everywhere.
    // The canvas keeps the last picture, and the files stay, so it is ready again before it comes back into view.
    sleep() {
      if (this.asleep || !this.painter?.ok || this.lost) return;
      this.asleep = true;
      for (const map of [this.ready, this.small]) { map.forEach(f => this.free(f)); map.clear(); }
      this.queue.forEach(q => { q.bitmaps.forEach(b => b?.close()); if (q.sent) this.free(q.sent); this.busy.delete(q.small ? 's' + q.i : q.i); }); this.queue = [];
      this.fine.forEach(f => { if (f.tex) this.free(f.tex); f.tex = null; f.in = 0; });
      this.painter.clear(); this.at = null; this.v = 0;
    }
    free(f) { for (const t of [f.image, f.mask, f.flow]) if (t) this.painter?.done(t); }
    // Scroll progress to a position in the frame list, such as 12.4.
    place(p) {
      const t = this.times, last = this.count - 1; p = clamp(p);
      if (!t) return p * last;
      let a = 0, b = last;
      while (b - a > 1) { const m = (a + b) >> 1; if (t[m] <= p) a = m; else b = m; }
      return a + clamp((p - t[a]) / (t[b] - t[a]));
    }
    masked(i) { const t = this.times ? this.times[i] : i / (this.count - 1); return this.front && t >= this.range[0] && t <= this.range[1]; }
    // Coarse to fine, so a fast scroll always has a nearby frame to show.
    load() {
      if (this.started || !open || !warm) return;
      this.prepare();
      this.started = true;
      const run = this.run, name = i => this.key + String(i).padStart(3, '0');
      const get = async (name, tries = 2) => {
        try { const r = await fetch(this.dir + name + '?v=12'); if (!r.ok) throw Error(r.status); return r; }
        catch (e) { if (tries) { await new Promise(r => setTimeout(r, 600)); return get(name, tries - 1); } throw e; }
      };
      const keep = (i, file) => {
        if (run !== this.run) return;
        this.files.set(i, file); wake();
      };
      if (still) {
        const i = this.rest(), blob = r => r.blob();
        Promise.all([get(name(i) + '.avif').then(blob), this.masked(i) ? get(name(i) + '_m.webp').then(blob) : null]).then(([image, mask]) => keep(i, { image, mask, flow: null })).catch(() => { /* The poster stays. */ });
        return;
      }
      // The frames come in packs, which are read while they arrive. The first one holds frames from the whole film, so a
      // fast scroll always has a nearby one to show. After it comes whatever lies ahead of the place on screen.
      const starts = window.filmPacks?.[this.tall ? 'tall' : 'wide']?.[this.key] || [], left = starts.map((_, i) => i + 1);
      const read = async n => {
        const pack = `${this.dir}${this.key}-${n}.pack?v=12`;
        if (worker) return new Promise((yes, no) => { waiting.set(++asked, { yes, no, keep }); worker.postMessage({ id: asked, pack }); });
        // Without a worker, the whole pack at once.
        const data = await (await get(`${this.key}-${n}.pack`)).arrayBuffer(), head = new DataView(data).getUint32(0, true), group = {}; let at = 4 + head;
        for (const [file, size] of JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, head)))) {
          const kind = file.endsWith('_m.webp') ? 'mask' : file.endsWith('_f.webp') ? 'flow' : 'image';
          (group[+file.slice(1, 4)] ??= { image: null, mask: null, flow: null })[kind] = new Blob([new Uint8Array(data, at, size)], { type: kind === 'image' ? 'image/avif' : 'image/webp' }); at += size;
        }
        for (const i in group) keep(+i, group[i]);
      };
      const sure = async (n, tries = 2) => { try { await read(n); } catch { if (tries && run === this.run) { await new Promise(r => setTimeout(r, 800)); await sure(n, tries - 1); } } };
      const nearest = () => {
        const now = this.place(this.p), to = n => { const a = starts[n - 1], b = starts[n] ?? this.count; return b < now ? (now - b) + 60 : Math.max(0, a - now); };
        left.sort((a, b) => to(a) - to(b)); return sure(left.shift());
      };
      const next = async () => { while (left.length && run === this.run) await nearest(); };
      sure(0).then(async () => { while (!used && left.length && run === this.run) { await unhurried(600); if (!used) { await nearest(); } } return Promise.all([next(), next()]); }).then(() => { if (run === this.run) { this.full = true; wake(); } });
    }
    prepare() { if (!this.tried) { this.tried = true; try { this.painter = new Painter(this.base); this.setup(); if (this.painter.slow && pace.level < 2) { pace.level = 2; pace.done = true; settleFor(); } } catch { /* Drawn without it. */ } } }
    rest() { return Math.round((this.key === 'a' ? 0 : 1) * (this.count - 1)); }
    // Every fourth frame also stays in memory at half size, for scrolling faster than frames can be decoded.
    async decode(i, small) {
      const file = this.files.get(i), run = this.run, id = small ? 's' + i : i;
      if (!file || !this.painter || this.busy.has(id) || (!small && this.ready.has(i))) return;
      this.busy.add(id);
      const raw = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
      // A slower device gets pictures of the size it draws: sending them to the GPU is the one cost that grows with their size.
      const fit = pace.level && worker ? { resizeWidth: this.tall ? [720, 600, 480][pace.level] : Math.min(1600, this.base.width), resizeQuality: 'medium' } : {};
      try {
        const bitmaps = await pictures([
          [file.image, small ? { resizeWidth: this.tall ? 360 : 800, resizeQuality: 'medium' } : fit],
          file.mask && [file.mask, raw], !small && file.flow && [file.flow, raw]]);
        if (run !== this.run || this.asleep) { bitmaps.forEach(b => b?.close()); if (run === this.run) this.busy.delete(id); return; }
        this.queue.push({ i, small, bitmaps });
        wake();
      } catch { if (!small) this.files.delete(i); this.busy.delete(id); }
    }
    // Sending a picture to the GPU takes a moment, so it goes piece by piece, nearest first, for a few milliseconds of each refresh.
    upload(now) {
      if (!this.queue.length) return;
      const far = q => Math.abs(q.i - now) + (q.small ? 40 : 0);
      this.queue.sort((a, b) => !!b.sent - !!a.sent || far(a) - far(b));
      const q = this.queue[0], { i, small, bitmaps } = q, sent = q.sent ??= {}, next = ['image', 'mask', 'flow'].find((n, k) => bitmaps[k] && !(n in sent));
      if (next) { const k = ['image', 'mask', 'flow'].indexOf(next); sent[next] = this.painter.texture(bitmaps[k]); bitmaps[k].close(); bitmaps[k] = null; }
      if (!bitmaps.some(Boolean)) { this.queue.shift(); (small ? this.small : this.ready).set(i, sent); this.busy.delete(small ? 's' + i : i); }
      if (this.queue.length) wake();
    }
    // The still for this position, and how much of it to show. Only the nearest ones are kept in memory.
    sharp(dt) {
      let best = null, rest = 0, spot = 0;
      for (const f of this.fine) {
        const gap = Math.abs(this.p - f.p);
        if (gap > .16) { if (f.tex) { this.free(f.tex); f.tex = null; } f.in = 0; continue; }
        if (!f.tex && !f.busy && !this.v && gap < .02) {
          f.busy = true; const run = this.run, load = n => fetch(this.dir + n + '?v=12').then(r => { if (!r.ok) throw Error(r.status); return r.blob(); });
          const raw = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
          Promise.all([load('q_' + f.name + '.avif'), f.cut ? load('q_' + f.name + '_m.webp') : null]).then(([image, mask]) => pictures([[image, {}], mask && [mask, raw]])).then(([image, mask]) => {
            if (run === this.run && !this.lost && !this.asleep) { f.tex = { image: this.painter.texture(image), mask: mask && this.painter.texture(mask) }; f.in = 0; }
            image.close(); mask?.close(); f.busy = false; wake();
          }).catch(() => { /* The film frame stays. */ });
        }
        if (!f.tex) continue;
        f.in = Math.min(1, f.in + dt / 320);
        // Gone within half a frame of travel.
        const w = ease(0, 1, f.in) * (1 - ease(.05, .5, Math.abs(this.place(this.p) - this.place(f.p))));
        if (w > rest) { rest = w; best = f.tex; spot = this.place(f.p); }
        if (f.in < 1) wake();
      }
      return [best, rest, spot];
    }
    draw(dt) {
      if (!this.painter) { this.plain(); return; }
      if (this.lost) return;
      this.asleep = false;
      try { if (!this.painter.ready()) { wake(); return; } } catch { this.lost = true; return; }
      const now = this.place(this.p), i = Math.min(Math.floor(now), Math.max(0, this.count - 2)), u = now - i;
      // Frames travelled per sixtieth of a second: how long the shutter stays open.
      const step = this.at === null || Math.abs(now - this.at) > 24 ? 0 : (now - this.at) * 16.7 / Math.max(4, dt);
      this.v += (step - this.v) * .35; if (Math.abs(this.v) < .004) this.v = 0;
      this.at = now;
      const dir = this.v < 0 ? -1 : 1, lead = Math.min(10, Math.round(Math.abs(this.v) * 6));
      if (still) this.decode(this.rest());
      else {
        const wants = dir > 0 ? [0, 1, 2, 3, 4, 5, 6, -1, -2] : [1, 0, -1, -2, -3, -4, -5, 2, 3];
        for (const o of wants) { if (this.busy.size > (lead ? 15 : used ? 5 : 1)) break; const k = i + o + lead * dir; if (k >= 0 && k < this.count) this.decode(k); }
        if (lead) for (const k of [i, i + 1]) if (this.busy.size < 16) this.decode(k);
        // The small ones follow, nearest first and two at a time.
        let two = used ? 2 : 1; if (!used && this.small.size < this.files.size / 4) { if (performance.now() < (this.pause || 0)) two = 0; else this.pause = performance.now() + 180; clearTimeout(this.again); this.again = setTimeout(wake, 200); }
        for (const id of this.busy) if (typeof id === 'string') two--;
        for (let d = 0, c = Math.round(now / 4) * 4; two > 0 && d < this.count; d += 4) for (const k of d ? [c - d, c + d] : [c]) if (two > 0 && this.files.has(k) && !this.small.has(k) && !this.busy.has('s' + k)) { this.decode(k, true); two--; }
      }
      // At speed, more than one frame can be needed per refresh.
      const since = performance.now();
      for (let n = 3 * Math.min(3, 1 + Math.round(Math.abs(this.v))); n-- && this.queue.length;) { const t = performance.now(); if (t - since + this.cost > 5 && t > since + .2) break; this.upload(now + (lead * .5) * dir); this.cost += (performance.now() - t - this.cost) * .2; }
      while (this.ready.size > (pace.level || coarse ? 14 : 24)) { const k = [...this.ready.keys()].sort((a, b) => Math.abs(b - now) - Math.abs(a - now))[0]; this.free(this.ready.get(k)); this.ready.delete(k); }
      let a = this.ready.get(i), b = this.ready.get(i + 1), flow = a?.flow, mix = u, exact = a && b;
      if (!exact) {
        let best = null, gap = 1e9;
        for (const [map, cost] of [[this.ready, 0], [this.small, .6]]) for (const [k, f] of map) { const d = Math.abs(k - now) + cost; if (d < gap) { gap = d; best = f; } }
        if (!best) return;
        a = b = best; flow = null; mix = 0;
      }
      const shutter = Math.min(1.4, Math.abs(this.v) * .55);
      // Exactly on a frame and at rest: show that frame untouched.
      if (exact && !shutter && (u < .002 || u > .998)) { a = b = u < .5 ? a : b; flow = null; mix = 0; }
      let [fine, rest, spot] = this.sharp(dt);
      if (!exact && rest < .98) rest = 0; // Without both film frames there is nothing to line the still up with.
      const ahead = spot - i, rich = rest > 0;
      if (this.tall && rich !== !!this.rich) { this.rich = rich; this.size(); }
      const id = rest.toFixed(2) + '|' + (exact ? now.toFixed(3) + ',' + shutter.toFixed(2) + ',' + this.zoom.toFixed(3) : 'n' + [...this.ready, ...this.small].findIndex(x => x[1] === a) + this.ready.size);
      if (id === this.shown) return;
      this.shown = id; this.el.dataset.painted = i;
      let front = null;
      if (this.front) {
        // Only while the large words show: without them nothing stands in front, and half the drawing is saved.
        const q = this.front.getContext('2d'), cut = this.words && (a.mask || b.mask);
        if (cut || this.cut) q.clearRect(0, 0, this.front.width, this.front.height);
        this.cut = !!cut; if (cut) front = () => q.drawImage(this.base, 0, 0);
      }
      this.painter.draw(a.mask || !front ? a : { image: a.image, mask: b.mask }, b.mask || !front ? b : { image: b.image, mask: a.mask }, flow, this.most[i] || 0, mix, shutter, this.zoom, front, fine, rest, ahead);
    }
    // Without WebGL, show the nearest frame.
    async plain() {
      const want = Math.round(this.place(this.p)), i = this.files.has(want) ? want : [...this.files.keys()].sort((a, b) => Math.abs(a - want) - Math.abs(b - want))[0];
      if (i === undefined || i === this.shown || this.busy.size) return;
      this.busy.add(i); this.shown = i; const file = this.files.get(i);
      try {
        const [image, mask] = await Promise.all([createImageBitmap(file.image), file.mask ? createImageBitmap(file.mask) : null]);
        const { width: w, height: h } = this.base; this.base.getContext('2d').drawImage(image, 0, 0, w, h); this.el.dataset.painted = i;
        if (this.front) { const q = this.front.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); if (mask) { q.drawImage(mask, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.drawImage(image, 0, 0, w, h); } }
        image.close(); mask?.close();
      } finally { this.busy.delete(i); wake(); }
    }
    captionsAt(p) { for (const c of this.captions) c.node.classList.toggle('on', p >= c.a && p <= c.b); }
  }

  // Each film finishes a little before its section does.
  const ENDS = { a: .86, s: .84, h: 1, d: .82 };
  films = $$('.film').map(el => new Film(el)); if (pace.level) settleFor();
  const [arrival, made, dusk] = films;
  const statement = $('.statement'), lit = $('.lit');
  const company = $('.house'), house = { el: $('.track'), key: 'h' }, pane = $('.view'), hall = $('.hall'), story = $('.story'), panel = $('.panel');
  // The page itself comes first: the films start once it has loaded, or at the first touch or turn of the wheel.
  let begun = document.readyState === 'complete'; if (begun) warmUp();
  const begin = () => { if (!begun) { begun = true; warmUp(); wake(); } };
  // The later films get their drawing programs early, one by one, so none of them is prepared during a scroll.
  if (!still) addEventListener('load', () => [made, dusk].forEach((f, i) => setTimeout(() => f.prepare(), 2200 + 900 * i)), { once: true });
  if (!begun) { addEventListener('load', () => setTimeout(begin, 60), { once: true }); for (const e of ['touchstart', 'wheel', 'keydown', 'scroll']) addEventListener(e, begin, { once: true, passive: true }); }
  let speed = 0, vh = 0, vw = 0, boxes = new Map(), beside = false, y = scrollY, last = 0, raf = 0, moving = 1;

  // The panes over the scenes are lenses of clear glass, like the navbar (nav.js).
  const bar = $('.site-header'), CLEAR = 'saturate(1.25) brightness(1.03)', panes = still ? [] : $$('.pane').map(el => ({ el, rim: 26, looks: [[1.2, 30, CLEAR, el]] }));
  // Only the glass on the first screen is needed at once; the rest is made when the browser has nothing else to do.
  const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2500 }) : f => setTimeout(f, 200);
  const bend = () => panes.forEach((p, i) => { const make = () => window.eramLens?.(p, 'pane' + i); if (p.el.closest('.opening')) make(); else later(make); });
  // Clear glass from the opening to the finished door. From there, scrolling on turns it frosted, and back again.
  let frost = -1;
  function shade() {
    const a = boxes.get(arrival.el), m = boxes.get(made.el), done = m.top + ENDS.s * (m.h - vh);
    const f = Math.round(40 * (still ? clamp(scrollY / (vh * .5)) : ease(done + 4, m.top + m.h, y))) / 40;
    // Behind the bar it is dark at the front door, in the evening sky and around the door being built.
    const q = (y - a.top) / (a.h - vh) / ENDS.a, dark = !still && f < .5 && (q > .235 && q < .475 || q > .87 && q < 1.11);
    bar.classList.toggle('clear', f < .5); bar.classList.toggle('on-dark', dark);
    if (f === frost) return;
    frost = f; bar.style.setProperty('--frost', f);
    $('.glass', bar).style.visibility = f ? '' : 'hidden'; $('.pure', bar).style.visibility = f < 1 ? '' : 'hidden';
  }

  // Where the company is stacked, its scenes are the building with its words, then the workshop with its own.
  // Each fills the screen; what does not fit gets a stop of its own. On a low, wide screen only the first is a scene.
  const actions = $('.shop .actions');
  let rows = [], lifts = [0, 0], feet = [0, 0];
  // The door always stands clear of the navbar and of its words, whatever the screen. For its two poses, the parts laid
  // out and the finished door, this works out how large it can be and where it sits. While the first profile is shown,
  // the words stand above it.
  const POSE = { tall: [[.139, .706], [.102, .641]], wide: [[.075, .939], [.094, .917]] }; // where the door is in the frame, top and bottom
  let seats = null;
  function seat() {
    const plate = $('.plate', made.el), caps = $$('.caption', made.el), H = plate.offsetHeight, mid = plate.offsetTop, top = bar.getBoundingClientRect().bottom + 14;
    const fit = ([a, b], low) => { const k = Math.min(1, (low - top) / ((b - a) * H)); return [k, (top + low) / 2 - mid - ((a + b) / 2 - .5) * H * k]; };
    const low = (...c) => made.tall ? Math.min(...c.map(n => n.offsetTop)) - 18 : vh - 20, pose = POSE[made.tall ? 'tall' : 'wide'];
    const start = made.tall ? Math.max(0, caps[0].offsetTop + caps[0].offsetHeight + 22 - (mid + (.302 - .5) * H)) : 0;
    seats = [[1, start], fit(pose[0], low(caps[1], caps[2])), fit(pose[1], low(caps[3]))];
  }
  function sit(p) {
    if (!seats) return;
    // The first profile stands on the foot of the screen, wherever that is.
    const foot = low * (1 - ease(.1, .3, p)), a = ease(.3, .43, p), b = ease(.62, .88, p), at = n => seats[0][n] + (seats[1][n] - seats[0][n]) * a + (seats[2][n] - seats[1][n]) * b;
    const plate = $('.plate', made.el), to = `translate(-50%,-50%) translateY(${(at(1) + foot).toFixed(1)}px) scale(${at(0).toFixed(4)})`;
    if (plate.style.transform !== to) plate.style.transform = to;
  }

  function scenes() {
    const top = company.offsetTop, cut = top + house.el.offsetTop, end = top + $('.shop').offsetTop + $('.shop').offsetHeight, list = [top];
    lifts = [0, 0];
    if (vw > vh) return list;
    // Both scenes are as tall as the screen without the browser's bar. While the bar shows, what stands at their foot is
    // lifted above it by this much, as far as there is room.
    const scope = $('.scope', story), last = actions.previousElementSibling;
    lifts = [Math.min(panel.offsetTop - scope.offsetTop - scope.offsetHeight, cut - top - vh), vw > 700 ? 0 : Math.min(actions.offsetTop - last.offsetTop - last.offsetHeight - 12, end - cut - vh)].map(n => Math.max(0, n));
    feet = [cut, end];
    const rest = (from, to, spare = .16) => { let at = from; while (to - vh - at > vh * spare) { at = Math.min(at + vh * .8, to - vh); list.push(Math.round(at)); } };
    rest(top, cut - lifts[0], .2);
    // A little too tall: the top of the photo is behind the navbar anyway.
    const over = clamp(end - lifts[1] - cut - vh, 0, vh * .16);
    list.push(Math.round(cut + over)); rest(cut + over, end - lifts[1]);
    return list;
  }
  function measure() {
    bend(); frost = -1;
    // On touch screens, the screen with the browser's bar: that is what the scenes are laid out for.
    vh = coarse && !still ? Math.min(innerHeight, $('.stage', made.el).offsetHeight) : innerHeight; vw = document.documentElement.clientWidth;
    beside = !still && getComputedStyle(story).position === 'sticky';
    rows = beside || still ? [] : scenes();
    boxes = new Map([house.el, ...films.map(f => f.el)].map(el => [el, { top: el.offsetTop + (el === house.el ? company.offsetTop : 0), h: el.offsetHeight }]));
    films.forEach(f => f.seat = null);
    if (!still) seat();
    toolbar();
  }
  const through = el => { const b = boxes.get(el); return clamp((y - b.top) / Math.max(1, b.h - vh)); };
  const near = (el, m = 1) => { const b = boxes.get(el); return y + vh * (1 + m) > b.top && y - vh * m < b.top + b.h; };
  const kept = new WeakMap();
  const set = (el, k, v) => { let m = kept.get(el); if (!m) kept.set(el, m = {}); v = typeof v === 'number' ? String(+v.toFixed(4)) : v; if (m[k] !== v) el.style.setProperty(k, m[k] = v); };

  const corner = () => Math.min(24, Math.max(16, innerWidth * .013)); // the page's one corner, --r in home-film.css
  // The workshop rises in front of the building and grows to the whole screen, while the building drifts up behind it.
  function enter() {
    const b = boxes.get(house.el), px = n => n.toFixed(1) + 'px';
    if (!beside) {
      // Stacked: the building stays whole. The workshop follows as its own scene and settles into its frame.
      const up = clamp((y + vh - b.top) / vh);
      pane.style.clipPath = '';
      [panel, actions].forEach((el, i) => { const up = clamp(feet[i] - y - vh - low, 0, lifts[i]), to = up ? `translateY(${px(-up)})` : ''; if (el.style.transform !== to) el.style.transform = to; });
      hall.style.transform = `scale(${(1.1 - .1 * ease(0, 1, up)).toFixed(5)})`;
      story.style.transform = story.style.visibility = pane.style.visibility = ''; story.classList.remove('wait');
      return;
    }
    panel.style.transform = actions.style.transform = '';
    const p = (y - b.top) / (b.h - vh), rise = ease(0, .74, p), grow = ease(.2, .8, p), top = vh * (1 - rise), side = vw * .15 * (1 - grow);
    pane.style.clipPath = grow >= 1 ? 'none' : `inset(${px(top)} ${px(side)} 0 round ${px(corner() * Math.min(1, (1 - grow) * 4))} ${px(corner() * Math.min(1, (1 - grow) * 4))} 0 0)`;
    // It stays ready out of sight, so the browser never has to prepare it during the move.
    pane.style.visibility = p > -.6 ? 'visible' : 'hidden';
    // Inside its frame the picture moves less than the frame does, which gives the scene its depth.
    hall.style.transform = `translate3d(0,${px(top * .42)},0) scale(${(1.16 - .16 * ease(0, .96, p)).toFixed(5)})`;
    story.style.transform = `translate3d(0,${px(-vh * .2 * rise)},0)`;
    story.style.visibility = grow >= 1 ? 'hidden' : '';
    // The building rises as it arrives, and its words follow.
    const here = 1 - (b.top - y) / vh;
    set(company, '--come', 1 - ease(.3, 1, here));
    story.classList.toggle('wait', here < .55);
  }

  // On a phone or tablet the screen grows when the browser's toolbar hides. The scene is laid out for the smaller screen, so it is
  // enlarged just enough to reach the foot of the taller one, except where its own section begins or ends there.
  let tallBy = 0, low = 0;
  function toolbar() { const s = $('.stage', made.el).offsetHeight; tallBy = !still && coarse ? clamp(innerHeight - s, 0, s * .4) : 0; wake(); }
  function reach(f) {
    const plate = $('.plate', f.el), b = boxes.get(f.el), need = clamp(Math.min(y - b.top + low, b.top + b.h - vh - y), 0, low);
    const s = f.seat ??= { h: plate.offsetHeight, top: plate.offsetTop, stage: plate.parentElement.offsetHeight }, head = f.tall ? s.top * (1 - s.h / s.stage) : s.top; // head: the picture's upper edge
    const grow = need ? Math.max(1, (s.stage + need - head) / s.h) : 1;
    set(plate, 'scale', grow); set(plate, '--grow', grow);
    // The words go down with the picture, but never under the section that follows.
    set(f.el, '--low', clamp(b.top + b.h - corner() - vh - y, 0, low).toFixed(1) + 'px');
  }

  // Screens of 200 and more pictures a second get every second one: the eye sees no difference, the graphics card does.
  let beat = 16, seen = 0, skip = false;
  function frame(now) {
    raf = 0;
    if (seen && now - seen < 40) beat += (now - seen - beat) * .08; seen = now;
    if (beat < 5.2 && last && (skip = !skip)) { wake(); return; }
    if ((glide || run) && last) judge(now - last);
    const dt = Math.min(64, now - last || 16); last = now;
    // Follow the scroll like a weight on a spring: no sudden change of speed between wheel notches.
    if (glide) step(now); else if (run) ride(dt, now);
    const gap = scrollY - y;
    if (glide || run || glided) { if (glide || run) y = (glide || run).y; else { y = scrollY; glided = false; } speed = 0; }
    else if (touch?.mode === 'swipe') { y = scrollY; speed = 0; }
    else if (still || Math.abs(gap) > vh * 6 || (Math.abs(gap) < .3 && Math.abs(speed) < 4)) { y = scrollY; speed = 0; }
    else {
      const k = 2 / (coarse ? .08 : .12), x = k * dt / 1000, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), t = (speed - k * gap) * dt / 1000;
      speed = (speed - k * t) * e; y = scrollY + (-gap + t) * e;
    }
    low = Math.abs(tallBy - low) < .5 ? tallBy : low + (tallBy - low) * (1 - Math.exp(-dt / 110));
    for (const f of films) {
      if (begun && (f === arrival || near(f.el, 1) || y > 4 && near(f.el, 5) && films[films.indexOf(f) - 1].full)) f.load();
      if (!near(f.el, .6)) { if (!still && !near(f.el, 1)) f.sleep(); continue; }
      f.p = still ? f.rest() / (f.count - 1) : through(f.el);
      // The film ends a little before the section does, leaving a hold.
      const p = f.p;
      if (!still) f.p = f === arrival ? clamp(p / ENDS.a) : f === made ? clamp(p / ENDS.s) : clamp(p / ENDS.d);
      f.captionsAt(f.p);
      if (f === arrival && !still) {
        // Up to the door, through the hall, out of the skylight and into the sky, which then turns to ground.
        const plate = $('.plate', f.el), q = f.p;
        set(plate, '--rise', -4 * ease(0, .23, q)); set(plate, '--o', 1 - ease(.19, .26, q));
        set(f.el, '--shade', 1 - ease(.78, .85, q)); f.el.classList.toggle('inside', q > .385);
        set(lit, '--l', ease(.89, .97, q)); set(lit, '--l2', ease(.93, 1, q)); set(lit, '--away', ease(.9, 1, p));
        set(statement, '--say', ease(.885, .93, q) * (1 - ease(.9, .955, p))); statement.classList.toggle('on', q > .885);
        set(f.el, '--flood', ease(.92, 1, p)); // the light blue arrives once the white words have left
      }
      if (!still) f.words = f === arrival ? f.p < .26 : f === dusk && f.p > .52;
      if (f === made && !still) sit(f.p);
      if (f === dusk && !still) { const plate = $('.plate', f.el); set(plate, '--rise', 10 * (1 - ease(.5, .95, f.p))); set(plate, '--o', ease(.52, .74, f.p)); }
      if (f !== made && !still) reach(f);
      f.draw(dt);
    }
    if (!still) {
      if (near(house.el, .3)) enter();
    }
    shade();
    if (low !== tallBy || glide || run || y !== scrollY || films.some(f => near(f.el, .6) && (f.v || f.queue.length))) wake();
  }
  // One scroll gesture moves to the next scene of a film. Between the films the page scrolls freely.
  // Positions are film progress: outside the closed door, the stair, the skylight, the sky.
  // Where its story stands beside the photo, the company has two: the building and the workshop.
  // On an upright screen the stair is in view earlier.
  const SCENES = { a: [0, .3, .556, .758, 1], s: [.07, 1], h: [0, 1], d: [.42, 1] };
  let glide = null, run = null, glided = false, rested = 0, trail = false;
  // One gesture builds the whole door. The move never stops, but it slows down around the parts laid out
  // and the door put together, which leaves time to read their lines. It is slowest where the profile turns into
  // all the parts: the picture changes most there, and it must not rush past. PACE holds the time taken up to each point.
  const PACE = [0];
  for (let i = 1; i <= 400; i++) { const near = (c, w = .09) => Math.exp(-Math.pow((i / 400 - c) / w, 2)); PACE.push(PACE[i - 1] + .75 + 2.7 * near(.3, .07) + 1.1 * near(.45) + 1.1 * near(.75)); }
  const paceAt = p => { const x = clamp(p) * 400, i = Math.min(399, Math.floor(x)); return PACE[i] + (PACE[i + 1] - PACE[i]) * (x - i); };
  function pointAt(t) { let a = 0, b = 400; while (b - a > 1) { const m = (a + b) >> 1; if (PACE[m] <= t) a = m; else b = m; } return (a + clamp((t - PACE[a]) / (PACE[b] - PACE[a]))) / 400; }
  function stops(list) {
    return list.flatMap(f => { if (f === house && !beside) return rows.map((y, i) => i && (y < feet[0] || y > feet[0] + vh * .17) ? y - tallBy : y).map(y => ({ f, p: (y - rows[0]) / vh / 2, y })); const b = boxes.get(f.el); return SCENES[f.key].map(p => f.tall ? { .556: .48, .07: .06383 }[p] ?? p : p).map(p => ({ f, p, y: Math.round(b.top + (f === dusk && p === 1 ? 1 : p * ENDS[f.key]) * (b.h - vh) - (f === dusk && p === 1 ? corner() + tallBy : f === house && p === 1 ? tallBy : 0)) })); });
  }
  // The scene a gesture should go to, or null where the page scrolls normally.
  function target(dir, now = scrollY) {
    for (const list of [[arrival, made, house], [dusk]]) {
      const all = stops(list), first = Math.max(0, boxes.get(list[0].el).top), lastStop = all[all.length - 1];
      if (dir > 0 && now >= first - vh * .3 && now < lastStop.y - 3) return all.find(s => s.y > now + 3);
      if (dir < 0 && now > all[0].y + 3 && now <= lastStop.y + vh * .3) return all.filter(s => s.y < now - 3).pop();
    }
    return null;
  }
  // flick: how fast the finger left the screen, in pixels a millisecond; done: how much of the way it had already brought
  // the page. The move goes on from there at the same speed, so a quick swipe is a brisker move than a gentle one.
  function go(to, within, flick = 0, done = 0) {
    const from = scrollY, at = stops([arrival, made, house, dusk]).reduce((a, s) => Math.abs(s.y - from) < Math.abs(a.y - from) ? s : a);
    // From the closed door to the stair: take time, so the door opens gently.
    const gentle = to.f === arrival && at.f === arrival && Math.min(at.p, to.p) === .3 && Math.max(at.p, to.p) < .6;
    const rise = to.f === arrival && at.f === arrival && to.p === 1;
    const build = to.f === made && at.f === made && through(made.el) <= ENDS.s + .002 ? { a: paceAt(through(made.el) / ENDS.s), b: paceAt(to.p) } : null;
    let time = within || (build ? 1200 + 5900 * Math.abs(build.b - build.a) / PACE[400] : gentle ? 3000 : rise ? 2700 : at.f === to.f ? 1350 + 2000 * Math.abs(to.p - at.p) : 2400);
    time *= (1 - .4 * done) * (1 - .28 * clamp((flick - .5) / 2));
    let kick = 0;
    if (flick && to.y !== from) {
      const b = boxes.get(made.el), i = Math.min(399, Math.floor(clamp(through(made.el) / ENDS.s) * 400));
      kick = build ? flick / (ENDS.s * (b.h - vh)) * (PACE[i + 1] - PACE[i]) * 400 * time / Math.max(1, Math.abs(build.b - build.a)) : flick * time / Math.abs(to.y - from);
      kick = Math.min(build ? 1.2 : 2, kick);
    }
    // Every move answers at once: it gathers speed in the first moments and takes its time to settle.
    glide = { from, to: to.y, y: from, t: 0, last: 0, time, build, rate: 1, pace: 1, kick, lean: build ? 1.1 : gentle ? 1.35 : 1.55 }; wake();
  }
  function step(now) {
    const g = glide;
    // Count at most two refreshes of time per frame, so a slow moment never skips ahead.
    const dt = g.last ? Math.min(34, now - g.last) : 8; g.last = now;
    g.rate += (g.pace - g.rate) * (1 - Math.exp(-dt / 120)); g.t += dt * g.rate;
    const u = clamp(g.t / g.time), v = 1 - Math.pow(1 - u, g.lean);
    let e = .5 - .5 * Math.cos(Math.PI * v); e += g.kick * u * (1 - u) * (1 - u) * (1 - e);
    if (u >= 1) g.y = g.to;
    else if (g.build) { const b = boxes.get(made.el); g.y = b.top + pointAt(g.build.a + (g.build.b - g.build.a) * e) * ENDS.s * (b.h - vh); }
    else g.y = g.from + (g.to - g.from) * e;
    if (dt) g.speed = (g.y - (g.was ?? g.from)) * 1000 / dt; g.was = g.y;
    scrollTo({ top: g.y, behavior: 'instant' });
    if (u >= 1) { glide = null; glided = true; rested = now; trail = true; }
  }
  // Fast scrolling runs freely through the scenes instead of stepping from one to the next. The page follows a goal
  // that every push moves on, like a weight on a spring, and comes to rest at a scene once the scrolling stops.
  const lowest = () => document.documentElement.scrollHeight - innerHeight;
  function runFree(dir, speed = 0) {
    if (run) { if (dir !== run.dir) { run.dir = dir; run.goal = run.y; } return run; }
    const g = glide, same = g && dir === Math.sign(g.to - g.from);
    run = { y: g ? g.y : scrollY, goal: same ? g.to : g ? g.y : scrollY, dir, v: g ? g.speed || 0 : speed, at: 0, settled: false };
    glide = null; trail = false; wake(); return run;
  }
  // A stream of scrolling: the goal moves with it, further per notch where the scenes are long.
  function feed(dir, size, speed) {
    const g = runFree(dir, speed), long = target(dir, g.goal);
    g.goal = clamp(g.goal + dir * size * (long ? 1.5 : 1.2), Math.max(0, g.y - vh * 1.2), Math.min(lowest(), g.y + vh * 1.2));
    g.at = performance.now(); g.settled = false;
  }
  // The most a fast scroll may travel in a second at this place, in pixels. Inside the films it is calm,
  // and the door is always built at its own pace, so its parts never rush past.
  function limitAt(at, dir) {
    for (const f of films) {
      const b = boxes.get(f.el), p = (at - b.top) / (b.h - vh) / ENDS[f.key];
      if (p < (f === made ? .05 : 0) || p > 1) continue;
      if (f !== made) return vh * .95;
      const i = Math.min(399, Math.floor(p * 400));
      return ENDS.s * (b.h - vh) * PACE[400] / ((PACE[i + 1] - PACE[i]) * 400 * 3.6);
    }
    return vh * (target(dir, at) ? 1.5 : 3);
  }
  // One more push during a move: on to the scene after it, or back to the one before.
  function push(dir) {
    // While the door is being built, the first push only hurries it to the finished door.
    if (glide?.build && dir === Math.sign(glide.to - glide.from) && glide.pace === 1) { glide.pace = 1.45; return; }
    const g = runFree(dir);
    const to = target(dir, g.goal); g.goal = to ? to.y : clamp(g.goal + dir * vh * .7, 0, lowest());
    g.at = performance.now(); g.settled = true;
  }
  function ride(dt, now) {
    const g = run;
    if (!g.settled && now - g.at > 140) {
      // The scrolling has stopped: finish at the next scene, or at one only just passed.
      let to = target(g.dir, g.goal - g.dir * vh * .12);
      if (to && (to.y - g.y) * g.dir < 0) to = target(g.dir, g.goal);
      if (to) g.goal = to.y;
      g.settled = true;
    }
    // Through the scenes it never rushes: there is time to see them pass.
    const T = g.settled ? .42 : .26, s = dt / 1000, k = 2 / T, x = k * s, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), most = limitAt(g.y, g.dir) * T;
    const gap = Math.max(-most, Math.min(most, g.y - g.goal)), end = g.y - gap, c = (g.v + k * gap) * s;
    g.v = (g.v - k * c) * e; g.y = end + (gap + c) * e;
    const done = g.settled && Math.abs(g.goal - g.y) < .6 && Math.abs(g.v) < 12;
    if (done) g.y = g.goal;
    scrollTo({ top: g.y, behavior: 'instant' });
    if (done) { run = null; glided = true; rested = now; trail = true; }
  }
  function stopGlide() { if (glide || run) { glide = run = null; glided = true; } }

  // What the wheel or touchpad is doing. A touchpad keeps sending a fading trail after the fingers lift,
  // so only a fresh push, a steady pull or a wheel that keeps turning counts as scrolling on.
  const roll = { at: 0, size: 0, dir: 0, from: 0, count: 0, peak: 0, low: 0, free: false };
  addEventListener('wheel', event => {
    if (still || event.ctrlKey || event.defaultPrevented || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
    const now = event.timeStamp, dir = Math.sign(event.deltaY), size = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? vh : 1);
    const pause = now - roll.at, same = Math.abs(size - roll.size) < 1, notch = size >= 30 && ((event.wheelDeltaY && event.wheelDeltaY % 120 === 0 && (same || pause > 45)) || (size >= 80 && same));
    const surge = !notch && size > 12 && size > roll.low * 1.7 && now - roll.from > 120, fresh = pause > 200 || dir !== roll.dir || surge;
    if (pause > 260 || dir !== roll.dir) { roll.count = 0; roll.free = false; }
    if (fresh) { roll.from = now; roll.peak = roll.low = size; }
    roll.count = notch ? roll.count + 1 : 0; roll.at = now; roll.size = size; roll.dir = dir; // The lowest point since the strongest moment: a clear rise from there is a new push.
    if (size >= roll.peak) roll.peak = roll.low = size; else roll.low = Math.min(roll.low, size);
    const steady = !notch && now - roll.from > 440 && size > 8 && size >= roll.peak * .6, fast = notch ? roll.count >= 4 : steady;
    if (run) {
      event.preventDefault();
      if (fast || (notch && !run.settled) || !target(dir, run.goal)) feed(dir, size); else if (fresh) push(dir);
      return;
    }
    if (glide) {
      event.preventDefault();
      if (fast) feed(dir, size); else if (fresh && (glide.t > 220 || dir !== Math.sign(glide.to - glide.from))) push(dir);
      return;
    }
    if (trail && !fresh && !fast && !(notch && now - rested > 120)) { event.preventDefault(); return; }
    trail = false;
    const to = target(dir);
    if (!to) { roll.free = true; return; }
    event.preventDefault();
    // Arriving at full speed from a part that scrolls freely: keep that speed.
    if (fast || roll.free) feed(dir, size, dir * Math.min(vh * 3, size * 1000 / Math.max(8, pause))); else go(to);
  }, { passive: false });

  let touch = null;
  addEventListener('touchstart', event => { touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY, mode: glide || run ? 'hold' : '', trace: [] } : null; }, { passive: true });
  addEventListener('touchmove', event => {
    if (still || !touch || event.touches.length > 1 || !event.cancelable) return;
    const dy = touch.y - event.touches[0].clientY, dx = touch.x - event.touches[0].clientX;
    if (!touch.mode) {
      if (Math.hypot(dx, dy) < 5) return;
      touch.to = Math.abs(dy) > Math.abs(dx) ? target(Math.sign(dy)) : null;
      touch.mode = touch.to ? 'swipe' : 'free'; touch.dir = Math.sign(dy); touch.from = scrollY; touch.slack = dy;
    }
    if (touch.mode === 'free') return;
    event.preventDefault();
    if (touch.mode === 'hold' && !touch.to && !touch.sent && Math.abs(dy) > 22) { touch.sent = true; if (glide || run) push(Math.sign(dy)); else { const to = target(Math.sign(dy)); if (to) go(to); } }
    if (touch.mode !== 'swipe') return;
    // The page goes with the finger, as far as the next scene.
    const way = Math.abs(touch.to.y - touch.from); touch.way = clamp((dy - touch.slack) * touch.dir, 0, way);
    touch.trace.push([event.timeStamp, dy]); while (event.timeStamp - touch.trace[0][0] > 90) touch.trace.shift();
    scrollTo({ top: touch.from + touch.dir * touch.way, behavior: 'instant' });
  }, { passive: false });
  const lift = event => {
    const t = touch; if (event.touches.length) return;
    touch = null;
    if (t?.mode !== 'swipe') return;
    const [a, b] = [t.trace[0], t.trace.at(-1)], resting = event.timeStamp - (b?.[0] ?? 0) > 80;
    const flick = !resting && b[0] > a[0] ? Math.max(0, (b[1] - a[1]) * t.dir / (b[0] - a[0])) : 0, way = t.way || 0, long = Math.abs(t.to.y - t.from);
    if (way > 16 || flick > .2) { y = scrollY; go(t.to, 0, flick, long ? way / long : 0); return; }
    // Hardly moved: back to where it was.
    if (way > 0) go({ ...t.to, y: t.from }, 420);
  };
  addEventListener('touchend', lift, { passive: true }); addEventListener('touchcancel', lift, { passive: true });
  // A long swipe from a part that scrolls freely can run out in the middle of a film: it then settles at the next scene.
  let before = scrollY, heading = 0;
  addEventListener('scroll', () => { if (scrollY !== before) heading = Math.sign(scrollY - before); before = scrollY; }, { passive: true });
  if (coarse && !still) addEventListener('scrollend', () => {
    if (glide || run || touch || !heading) return;
    const inside = films.some(f => { const b = boxes.get(f.el); return scrollY > b.top + 4 && scrollY < b.top + b.h - vh - 4; });
    if (!inside || stops([arrival, made, house, dusk]).some(s => Math.abs(s.y - scrollY) < 5)) return;
    const to = target(heading); if (to) go(to);
  });

  addEventListener('keydown', event => {
    if (still || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
    const on = event.target.closest?.('a,button,input,textarea,select,[contenteditable]');
    const dir = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': event.shiftKey ? -1 : 1 }[event.key];
    if (!dir || (on && event.key === ' ') || on?.matches('input,textarea,select,[contenteditable]')) { if (event.key === 'Home' || event.key === 'End') stopGlide(); return; }
    // A key held down keeps the page moving.
    const held = event.repeat ? (event.key.startsWith('Arrow') ? 45 : 90) : 0;
    if (glide || run) { event.preventDefault(); if (held) feed(dir, held); else push(dir); return; }
    const to = target(dir);
    if (to) { event.preventDefault(); if (held) feed(dir, held); else go(to); }
  });

  // The scroll hint on the first screen also works as a button.
  $('.hint')?.addEventListener('click', () => { const to = target(1); if (to) go(to); });

  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  // The browser keeps this page for the Back button, and keeps it while another app is in front. It must not hold on to
  // the graphics memory then, or the next pages become slow as well.
  const release = () => { if (!still) films.forEach(f => f.sleep()); };
  addEventListener('pagehide', release);
  addEventListener('pageshow', event => { if (event.persisted) { last = 0; wake(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (coarse) release(); } else { last = 0; wake(); } });

  addEventListener('scroll', wake, { passive: true });
  let width = 0, settled = 0;
  addEventListener('resize', () => {
    // Mobile browsers resize when their toolbar hides; only react to real changes.
    if (innerWidth === width && Math.abs(innerHeight - vh) < 130) { toolbar(); return; }
    // Once the size has settled, not for every step of dragging the window's edge.
    clearTimeout(settled); settled = setTimeout(() => {
      width = innerWidth;
      films.forEach(f => { if (f.tall !== tallQuery.matches) f.setup(); else f.size(); });
      measure();
    }, 90);
  });
  width = innerWidth;
  new MutationObserver(() => requestAnimationFrame(measure)).observe(root, { attributes: true, attributeFilter: ['dir'] });
  // Have the large photos ready before they are needed: from the first scroll on.
  if (!still) addEventListener('scroll', () => setTimeout(() => $$('img', company).forEach(img => { img.loading = 'eager'; img.decode().catch(() => {}); }), 300), { once: true, passive: true });
  document.fonts?.ready.then(measure);
  addEventListener('load', measure);
  measure();

  // Changing language: the new page is drawn over the old one in a soft sweep, in the direction it is read,
  // and stays at the same scene. The pictures are the same in both, so only the words seem to turn.
  let turning = false;
  document.addEventListener('click', event => {
    const button = event.target.closest?.('.language-switch');
    if (!button || turning || still || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !document.startViewTransition) return;
    event.preventDefault(); event.stopPropagation(); stopGlide();
    const all = () => stops([arrival, made, house, dusk]), parts = [...$$('main>section'), $('.foot')], at = scrollY;
    const scene = all().findIndex(s => Math.abs(s.y - at) < 4), part = parts.findLast(e => e.offsetTop <= at + vh / 2) || parts[0], share = (at + vh / 2 - part.offsetTop) / part.offsetHeight;
    root.classList.add('turn'); root.classList.toggle('to-ar', root.lang !== 'ar');
    const change = document.startViewTransition(async () => {
      turning = true; button.click(); turning = false;
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 400))]);
      measure();
      scrollTo({ top: scene >= 0 && all()[scene] ? all()[scene].y : part.offsetTop + share * part.offsetHeight - vh / 2, behavior: 'instant' });
      y = scrollY; speed = 0; trail = false; wake();
    });
    change.finished.finally(() => root.classList.remove('turn', 'to-ar'));
  }, true);

  // Finish picker: finished renders of the same door, cross-faded over the film.
  const view = $('[data-finish-view]');
  const buttons = $$('.finishes button');
  const cover = () => { view.style.visibility = still || made.p > .985 ? '' : 'hidden'; };
  buttons.forEach(button => button.addEventListener('click', async () => {
    const name = button.dataset.finish; cover();
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    let img = view.querySelector(`[data-name="${name}"]`);
    if (name !== 'graphite' && !img) {
      img = new Image(); img.alt = ''; img.dataset.name = name; img.src = made.dir + (made.tall ? 'q_' : 'f_') + name + '.avif?v=12'; view.append(img);
      try { await img.decode(); } catch { /* Shown when it arrives. */ }
      img.offsetWidth;
    }
    if (button.getAttribute('aria-pressed') === 'true') $$('img', view).forEach(i => i.classList.toggle('on', i === img));
  }));
  // The overlay only matches the last frame, so clear it when the film moves.
  const last$ = $('#made .caption:last-of-type');
  new MutationObserver(() => { view.style.visibility = last$.classList.contains('on') && (still || made.p > .985) ? '' : 'hidden'; }).observe(last$, { attributes: true });
  addEventListener('scroll', cover, { passive: true });

  // Keyboard focus inside a pinned section scrolls to the moment that control is visible.
  document.addEventListener('focusin', event => {
    if (still || !event.target.matches(':focus-visible')) return;
    if (beside && event.target.closest('.story')) { stopGlide(); scrollTo({ top: boxes.get(house.el).top }); }
    if (beside && event.target.closest('.shop')) { const b = boxes.get(house.el); stopGlide(); scrollTo({ top: b.top + b.h - vh }); }
    const caption = event.target.closest('.film [data-from]');
    if (caption && !caption.classList.contains('on')) {
      const f = films.find(x => x.el.contains(caption)), c = f.captions.find(x => x.node === caption), b = boxes.get(f.el);
      const end = ENDS[f.key]; stopGlide();
      scrollTo({ top: b.top + clamp((clamp(c.a) + clamp(c.b)) / 2) * end * (b.h - vh) });
    }
  });


  // Decode photos well before they are scrolled to, so none of them holds up the scroll.
  if ('IntersectionObserver' in window) {
    const ahead = new IntersectionObserver(list => list.forEach(e => {
      if (!e.isIntersecting) return;
      ahead.unobserve(e.target); e.target.loading = 'eager'; e.target.decode?.().catch(() => {});
    }), { rootMargin: '250% 0px' });
    $$('main img[loading=lazy]').forEach(i => { i.decoding = 'async'; ahead.observe(i); });
  }

  $$('[data-year]').forEach(n => { n.textContent = new Date().getFullYear(); });
})();

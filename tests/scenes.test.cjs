const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');

test('a restored preview redraws and preserves disabled controls', async () => {
  const {activatePreview} = await import('../scene-runtime.js');
  const canvas = new EventTarget();
  const controls = [{disabled:true},{disabled:true}];
  const stage = {dataset:{}};
  let draws = 0;
  activatePreview(canvas, controls, () => {
    stage.dataset.ready = 'false';
    controls.forEach(c => c.disabled = true);
  }, () => draws++, stage, {}, 'Ready');
  controls[1].disabled = true;
  const loss = new Event('webglcontextlost',{cancelable:true});
  canvas.dispatchEvent(loss);
  assert.ok(loss.defaultPrevented);
  assert.equal(stage.dataset.ready,'false');
  canvas.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(draws,1);
  assert.equal(stage.dataset.ready,'true');
  assert.deepEqual(controls.map(c => c.disabled),[false,true]);
});

test('defer offscreen images and keep the homepage cover high priority', () => {
  for (const route of require('../vercel.json').rewrites.filter(r => r.has)) {
    const dom = new JSDOM(fs.readFileSync(route.source.slice(1)+'index.html','utf8'));
    const doc = dom.window.document;
    if (route.source === '/') {
      const poster = doc.querySelector('.poster');
      assert.equal(poster.getAttribute('fetchpriority'),'high');
      const [wide,tall] = doc.querySelectorAll('link[rel=preload][as=image]');
      const source = doc.querySelector('.plate picture source');
      assert.equal(wide.getAttribute('href'),source.getAttribute('srcset'));
      assert.equal(wide.media,source.media);
      assert.equal(tall.getAttribute('href'),poster.getAttribute('src'));
      // Every frame the scroll films ask for must exist, including the depth masks.
      const motion = {}; new Function('window',fs.readFileSync('home-film-motion.js','utf8'))(motion);
      for (const film of doc.querySelectorAll('.film')) for (const size of ['wide','tall']) {
        const count = Number(film.dataset[size]);
        const [from,to] = (film.dataset.mask || '2,2').split(',').map(Number);
        // Some films have unevenly spaced frames; the page reads their times from this file.
        const times = motion.filmTimes[film.dataset.film]?.[size];
        if (times) assert.equal(times.length,count);
        for (let i=0;i<count;i++) {
          const name = 'assets/film/'+size+'/'+film.dataset.film+String(i).padStart(3,'0');
          assert.ok(fs.existsSync(name+'.avif'),name);
          const t = times ? times[i] : i/(count-1);
          if (t>=from && t<=to) assert.ok(fs.existsSync(name+'_m.webp'),name+' mask');
        }
      }
    }
    for (const img of doc.querySelectorAll('img[src]:not(header img):not([fetchpriority=high])')) {
      assert.equal(img.getAttribute('loading'),'lazy',route.source + ' ' + img.src);
    }
    dom.window.close();
  }
});

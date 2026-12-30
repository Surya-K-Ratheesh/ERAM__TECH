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
      assert.equal(doc.querySelector('.brand-cover').getAttribute('fetchpriority'),'high');
      const preload = doc.querySelector('link[rel=preload][as=image]');
      const portrait = doc.querySelector('.skyline source[sizes]');
      for (const attr of ['sizes','srcset']) {
        assert.equal(preload.getAttribute('image'+attr),portrait.getAttribute(attr));
      }
      assert.equal(doc.querySelector('link[as=script]').href,doc.querySelector('script[data-welcome]').src);
    }
    for (const img of doc.querySelectorAll('img[src]:not(header img):not([fetchpriority=high])')) {
      assert.equal(img.getAttribute('loading'),'lazy',route.source + ' ' + img.src);
    }
    dom.window.close();
  }
});

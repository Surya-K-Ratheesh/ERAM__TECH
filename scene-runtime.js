// Share one load across all scenes, including the retry after a network failure.
let library;
export function loadThree() {
  return library ??= import('/assets/vendor/three/three.module.js').catch(async () => {
    // Browsers remember failed module URLs, including dependencies.
    await new Promise(resolve => setTimeout(resolve, 450));
    return import('/assets/vendor/three/retry/three.module.js');
  });
}

export function recoverCanvas(canvas, controls, fallback, restore) {
  let disabled;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    disabled = Array.from(controls, item => item.disabled);
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    if (!disabled) return;
    controls.forEach((item, i) => item.disabled = disabled[i]);
    disabled = null;
    restore();
  });
}

export function activatePreview(canvas, controls, fallback, resize, stage, status, message) {
  function ready() {
    stage.dataset.ready = 'true';
    status.textContent = message;
  }
  recoverCanvas(canvas, controls, fallback, () => {
    resize();
    ready();
  });
  controls.forEach(control => control.disabled = false);
  ready();
}

// The 3D products are built and drawn in a worker, so the page itself never stops to wait for the graphics card.
// A scene is one function, start(card). In the worker the card is a stand-in with the same controls (scene-worker.js);
// on browsers that can't draw there, the same function runs on the page with the real card.
const parts = '[data-control],[data-finish],[data-finish-name],[data-door],[data-zoom],[data-reset-view],[data-rotation],[data-glass],[data-glass-mode],[data-product],[role=status],.scene-fallback';
const offPage = typeof Worker === 'function' && typeof OffscreenCanvas === 'function'
  && typeof HTMLCanvasElement === 'function' && !!HTMLCanvasElement.prototype.transferControlToOffscreen;

// Adds the choice of glass to a door once its panes are known.
export function glassPicker(display, names, value) {
  const label = document.createElement('label');
  label.className = 'finish-heading glass-mode';
  label.textContent = 'Glass';
  const select = document.createElement('select');
  select.dataset.glassMode = '';
  for (const name of names) select.add(new Option(name, name));
  select.value = value;
  label.append(select);
  display.querySelector('.finish-bar').append(label);
  return select;
}

// The photo of a product as a texture.
export async function photoTexture(THREE, src) {
  if (typeof document === 'undefined' || !document.body) {
    const reply = await fetch(src);
    if (!reply.ok) throw Error('Photo unavailable');
    // The worker's pictures arrive already turned the way the graphics card reads them.
    const map = new THREE.Texture(await createImageBitmap(await reply.blob(), {imageOrientation:'flipY'}));
    map.flipY = false;
    return map;
  }
  return new THREE.TextureLoader().loadAsync(src);
}

export function mount(selector, url, start, failed, margin = '180px') {
  if (typeof window === 'undefined') {
    self.startScene = start;
    return;
  }
  const local = card => start(card).catch(error => {
    console.warn('3D preview unavailable', error);
    failed(card);
  });
  const scenes = new Map();
  let worker, broken = !offPage;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Takes a scene back from the worker and builds it on the page.
  function retry(id) {
    const scene = scenes.get(id);
    if (!scene || scene.settled) return;
    scenes.delete(id);
    scene.stop.abort();
    scene.canvas.remove();
    delete scene.stage.dataset.ready;
    delete scene.stage.dataset.finish;
    scene.card.querySelector('[data-glass-mode]')?.parentElement.remove();
    local(scene.card);
  }
  function begin() {
    worker = new Worker('/scene-worker.js', {type:'module'});
    worker.postMessage({type:'open', url, dpr:devicePixelRatio, reduced:reduced.matches, hidden:document.hidden});
    worker.onerror = worker.onmessageerror = event => {
      console.warn('3D worker unavailable', event.message);
      broken = true;
      for (const id of [...scenes.keys()]) retry(id);
    };
    worker.onmessage = ({data}) => {
      const scene = scenes.get(data.id);
      if (!scene) return;
      const part = scene.parts[data.part];
      if (data.type === 'failed') { console.warn('3D preview moves to the page', data.reason); retry(data.id); }
      else if (data.type === 'started') scene.settled = true;
      else if (data.type === 'handled') scene.next();
      else if (data.type === 'set') part[data.name] = data.value;
      else if (data.type === 'attribute') part.setAttribute(data.name, data.value);
      else if (data.type === 'data') part.dataset[data.name] = data.value;
      else if (data.type === 'style') (data.part < 0 ? scene.canvas : part).style[data.name] = data.value;
      else if (data.type === 'glass') scene.listen(glassPicker(scene.card, data.names, data.value));
    };
    document.addEventListener('visibilitychange', () => worker.postMessage({type:'hidden', hidden:document.hidden}));
    reduced.addEventListener('change', () => worker.postMessage({type:'reduced', reduced:reduced.matches}));
  }
  function remote(card, id) {
    if (!worker) begin();
    const stage = card.querySelector('.scene-viewport');
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(canvas);
    const scene = {card, stage, canvas, parts:[], stop:new AbortController()};
    const signal = scene.stop.signal;
    // One message at a time. While the worker draws, only the latest position of a finger or slider is kept.
    let busy = false, queue = [];
    const send = event => {
      const last = queue.at(-1);
      if (last && last.part === event.part && last.type === event.type && /move|input|size/.test(event.type)) queue.pop();
      queue.push(event);
      if (!busy) scene.next();
    };
    scene.next = () => {
      const event = queue.shift();
      busy = !!event;
      if (event) worker.postMessage({id, ...event});
    };
    scene.listen = element => {
      const part = scene.parts.push(element) - 1;
      const type = element.matches('select') ? 'change' : element.matches('input') ? 'input' : element.matches('button') ? 'click' : '';
      if (type) element.addEventListener(type, () =>
        send({part, type, value:element.value, selectedIndex:element.selectedIndex}), {signal});
    };
    card.querySelectorAll(parts).forEach(scene.listen);
    const place = scene.parts.indexOf(stage);
    for (const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']) {
      stage.addEventListener(type, event => {
        if (type === 'pointerdown') {
          if (!event.isPrimary || event.button !== 0) return;
          stage.setPointerCapture(event.pointerId);
        } else if (type === 'pointermove' && !stage.hasPointerCapture(event.pointerId)) return;
        send({part:place, type, clientX:event.clientX, pointerId:event.pointerId, isPrimary:event.isPrimary, button:event.button});
      }, {signal});
    }
    const surface = canvas.transferControlToOffscreen();
    worker.postMessage({
      type:'start', id, place, surface, name:card.id, width:stage.clientWidth, height:stage.clientHeight,
      within:['.hinged-catalogue','[data-pivot-doors]'].filter(area => card.closest(area)),
      parts:scene.parts.map(element => ({
        tag:element.tagName.toLowerCase(), classes:[...element.classList], role:element.getAttribute('role'),
        pressed:element.getAttribute('aria-pressed'), data:{...element.dataset}, src:element.currentSrc || element.src,
        value:element.value, defaultValue:element.defaultValue, selectedIndex:element.selectedIndex, min:element.min, max:element.max
      }))
    }, [surface]);
    scenes.set(id, scene);
    const sizes = new ResizeObserver(() => send({part:place, type:'size', width:stage.clientWidth, height:stage.clientHeight}));
    sizes.observe(stage);
    const views = new IntersectionObserver(entries =>
      send({part:place, type:'view', visible:entries.at(-1).isIntersecting}), {rootMargin:'80px'});
    views.observe(stage);
    signal.addEventListener('abort', () => { sizes.disconnect(); views.disconnect(); });
  }
  let count = 0;
  const loader = new IntersectionObserver(entries => {
    for (const {isIntersecting, target} of entries) {
      if (!isIntersecting) continue;
      loader.unobserve(target);
      if (broken) local(target);
      else {
        try { remote(target, count++); }
        catch (error) {
          console.warn('3D preview moves to the page', error);
          broken = true;
          target.querySelectorAll('.scene-viewport canvas').forEach(canvas => canvas.remove());
          local(target);
        }
      }
    }
  }, {rootMargin:margin});
  // A page that has just glided in finishes its move first.
  (window.eramArrived || Promise.resolve()).then(() =>
    document.querySelectorAll(selector).forEach(card => loader.observe(card)));
}

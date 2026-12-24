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

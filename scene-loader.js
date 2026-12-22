(() => {
  const styles = document.querySelector('[data-scene-styles]');
  if (styles) {
    const activate = () => { styles.media = 'all'; };
    styles.addEventListener('load', activate, { once: true });
    if (styles.sheet) activate();
  }
  window.addEventListener('error', event => {
    if (event.target instanceof HTMLScriptElement && event.target.src.startsWith(location.origin + '/hero-3d.js?')) {
      document.querySelectorAll('[data-scene]').forEach(scene => scene.dataset.ready = 'false');
    }
  }, true);
})();

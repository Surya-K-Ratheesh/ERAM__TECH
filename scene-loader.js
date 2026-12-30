(() => {
  // Decide before first paint so the landing page doesn't flash behind the mark.
  const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  // Only same-origin page switches need the navbar ready before first paint.
  const previous = window.navigation?.activation?.from?.url || document.referrer;
  if (reload || !previous.startsWith(location.origin + '/')) {
    document.querySelector('script[src^="/architecture.js"][blocking]')?.removeAttribute('blocking');
  }
  const replay = reload || new URLSearchParams(location.search).get('preview') === 'logo';
  if (document.currentScript?.hasAttribute('data-welcome') && (reload || !location.hash) && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    try {
      if (replay || !sessionStorage.getItem('eram-welcome')) {
        document.documentElement.classList.add('logo-opening');
        setTimeout(() => document.documentElement.classList.remove('logo-opening'), 5000);
      }
    } catch { /* Show the normal homepage when storage is blocked. */ }
  }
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

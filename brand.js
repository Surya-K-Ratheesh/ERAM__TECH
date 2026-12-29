(() => {
  const intro = document.querySelector('.home-intro');
  const header = document.querySelector('.site-header');
  const down = intro.querySelector('.brand-down');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  new ResizeObserver(() => intro.style.setProperty('--nav',header.offsetHeight+'px')).observe(header);

  const scene = document.querySelector('#manufacturing');
  // Give an early gesture a bounded wait for the real target on slow connections.
  function pending(){
    return !reduced.matches && scene && !scene.dataset.initialized;
  }
  function waitForScene(){
    return new Promise(resolve => {
      const done = () => {
        clearTimeout(timer);
        scene.removeEventListener('scene-initialized',done);
        resolve();
      };
      const timer = setTimeout(done,2000);
      scene.addEventListener('scene-initialized',done);
      scene.dispatchEvent(new Event('scene-request'));
    });
  }
  let glide;
  down.addEventListener('click', async event => {
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || reduced.matches)return;

    event.preventDefault();
    glide?.abort();
    const controller = glide = new AbortController();
    const {signal} = controller;
    const stop = () => controller.abort();
    for(const type of ['wheel','touchstart','pointerdown','keydown']){
      window.addEventListener(type, stop, {signal, passive:true});
    }
    if(pending())await waitForScene();
    const target = document.querySelector(down.hash);
    if(signal.aborted || !target)return stop();
    const start = scrollY;
    if(location.hash !== down.hash)history.pushState(null,'',down.hash);
    window.addEventListener('popstate',stop,{signal});
    const time = performance.now();
    function tick(now){
      if(signal.aborted)return;
      const t = Math.min(1, Math.max(0, (now-time)/1250));
      const ease = (1-Math.cos(Math.PI*t))/2;
      const end = scrollY + target.getBoundingClientRect().top - header.offsetHeight;
      scrollTo({top:start+(end-start)*ease,behavior:'instant'});
      if(t<1)return requestAnimationFrame(tick);
      stop();
    }
    requestAnimationFrame(tick);
  });
})();

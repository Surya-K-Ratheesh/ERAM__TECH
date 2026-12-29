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
  down.addEventListener('click', event => {
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || reduced.matches)return;

    event.preventDefault();
    enter(true);
  });
  async function enter(fromLink){
    glide?.abort();
    const controller = glide = new AbortController();
    const {signal} = controller;
    const stop = () => controller.abort();
    for(const type of ['touchstart','pointerdown','keydown']){
      window.addEventListener(type, stop, {signal, passive:true});
    }
    if(pending())await waitForScene();
    const target = document.querySelector(down.hash);
    if(signal.aborted || !target || reduced.matches || (!fromLink && scene.hidden))return stop();
    const start = scrollY;
    if(fromLink && location.hash !== down.hash)history.pushState(null,'',down.hash);
    window.addEventListener('popstate',stop,{signal});
    const time = performance.now();
    function tick(now){
      if(signal.aborted)return;
      const t = Math.min(1, Math.max(0, (now-time)/950));
      const ease = (1-Math.cos(Math.PI*t))/2;
      const end = scrollY + target.getBoundingClientRect().top - header.offsetHeight;
      scrollTo({top:start+(end-start)*ease,behavior:'instant'});
      if(t<1)return requestAnimationFrame(tick);
      stop();
    }
    requestAnimationFrame(tick);
  }

  const atStart = () => scrollY<=1 && !reduced.matches && scene && !scene.hidden;
  // Consume the opening wheel burst, including trackpad inertia.
  let lastWheel = -Infinity;
  window.addEventListener('wheel',event=>{
    if(event.defaultPrevented || event.ctrlKey || event.metaKey ||
       Math.abs(event.deltaX)>=Math.abs(event.deltaY) ||
       event.target.closest('dialog,[role="dialog"],textarea,select'))return;
    const tail = event.timeStamp-lastWheel<170;
    if(event.deltaY>0 && event.cancelable && (tail || atStart())){
      event.preventDefault();
      lastWheel=event.timeStamp;
      if(!tail)enter(false);
    }else{
      lastWheel=-Infinity;
      glide?.abort();
    }
  },{passive:false});

  // Claim an upward swipe before the browser starts scrolling, never on release.
  let touch;
  intro.addEventListener('touchstart',event=>{
    touch=atStart() && event.touches.length===1 ? event.touches[0] : null;
  },{passive:true});
  intro.addEventListener('touchmove',event=>{
    if(!touch || event.touches.length!==1 || !event.cancelable)return;
    const dy=touch.clientY-event.touches[0].clientY;
    const dx=touch.clientX-event.touches[0].clientX;
    if(dy<=Math.abs(dx))return;
    event.preventDefault();
    if(dy>=12){
      touch=null;
      enter(false);
    }
  },{passive:false});
})();

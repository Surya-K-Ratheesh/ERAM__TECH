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
  // Leave touch scrolling, keyboard navigation and nested dialogs native.
  if(!window.gsap)return;
  const media=gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)',()=>{
    const smooth=window.Lenis && matchMedia('(pointer:fine)').matches
      ? new Lenis({autoRaf:true,lerp:.135,allowNestedScroll:true,
          prevent:node=>node.closest?.('dialog,[role="dialog"],[data-scene],textarea,select')})
      : null;
    const shots=new Map();
    const nearby=new Set();
    const clamp=gsap.utils.clamp(0,1);
    const observer=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries){
        if(isIntersecting)nearby.add(target);
        else nearby.delete(target);
      }
      cue();
    },{rootMargin:'40% 0px'});
    function shot(el,build){
      if(!el)return;
      const timeline=gsap.timeline({paused:true,defaults:{ease:'power2.out',duration:1}});
      build(timeline,el);
      shots.set(el,timeline);
      observer.observe(el);
    }
    function copy(tl,el,at=0){
      if(el)tl.from(el,{y:42,opacity:.1},at);
    }
    function photo(tl,el){
      if(!el)return;
      tl.from(el,{clipPath:'inset(10% 8% 10% 8% round 14px)'},0)
        .from(el.querySelector('img'),{scale:1.18,duration:1.35},0);
    }
    // Carry the camera move across the seam without moving the workshop controls.
    const entrance=document.querySelector('#entrance');
    shot(entrance,tl=>{
      if(scene){
        tl.fromTo(scene,{'--drift':'0%'},{'--drift':'32%',ease:'power1.inOut'},0)
          .fromTo(scene,{'--seam':0},{'--seam':1,duration:.55,ease:'power1.out'},0);
      }
      tl.from('.atelier-display',{yPercent:-7,scale:1.14,opacity:.35,
        transformOrigin:'50% 35%',ease:'power2.out'},0);
      copy(tl,document.querySelector('.entrance-copy'),.08);
    });
    shot(document.querySelector('#our-workshop'),(tl,el)=>{
      photo(tl,el.querySelector('figure'));
      copy(tl,el.firstElementChild,.16);
    });
    shot(document.querySelector('#materials'),(tl,el)=>{
      photo(tl,el.querySelector('.material-stage'));
      copy(tl,el.querySelector('.material-copy'),.12);
    });
    document.querySelectorAll('main .product-card').forEach(el=>{
      shot(el,tl=>{
        const art=el.querySelector('.product-art');
        tl.from(art,{clipPath:'inset(0% 0% 22% 0% round 0px)',y:22},0)
          .from(art.querySelector('img'),{scale:1.14,yPercent:-5,duration:1.25},0);
      });
    });
    document.querySelectorAll('main .intro-grid,main .section-top,main .feature,main .process,main .cta').forEach(el=>{
      shot(el,tl=>tl.from(Array.from(el.children),{y:34,opacity:.16,stagger:.09},0));
    });
    let frame=0;
    function paint(){
      frame=0;
      const top=header.offsetHeight;
      const height=innerHeight-top;
      const positions=[];
      for(const el of nearby){
        const rect=el.getBoundingClientRect();
        const timeline=shots.get(el);
        const progress=(innerHeight-rect.top)/Math.min(height*.84,Math.max(height*.4,rect.height*.95));
        positions.push([timeline,clamp(progress)]);
      }
      for(const [timeline,t] of positions)timeline.progress(t);
    }
    function cue(){if(!frame)frame=requestAnimationFrame(paint)}
    document.documentElement.classList.add('motion-home');
    addEventListener('scroll',cue,{passive:true});
    addEventListener('resize',cue);
    return ()=>{
      observer.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener('scroll',cue);
      removeEventListener('resize',cue);
      document.documentElement.classList.remove('motion-home');
      smooth?.destroy();
    };
  });
})();

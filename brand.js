(() => {
  const intro = document.querySelector('.home-intro');
  const stage = intro.querySelector('.brand-stage');
  const header = document.querySelector('.site-header');
  const down = intro.querySelector('.brand-down');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  new ResizeObserver(() => intro.style.setProperty('--nav',header.offsetHeight+'px')).observe(header);

  function advance(){
    document.querySelector(down.hash).scrollIntoView({
      behavior: reduced.matches ? 'instant' : 'smooth'
    });
  }
  // Only take over the opening gesture. Leave the manufacturing timeline native.
  let lastWheel = -Infinity, startedAt = -Infinity;
  window.addEventListener('wheel',event=>{
    if(event.ctrlKey || event.metaKey || event.deltaY <= 0 || Math.abs(event.deltaX)>event.deltaY){
      lastWheel = -Infinity;
      return;
    }
    const continuing = event.timeStamp-lastWheel < 140 && event.timeStamp-startedAt < 700;
    if(!continuing && scrollY > 1)return;
    event.preventDefault();
    lastWheel = event.timeStamp;
    if(!continuing){
      startedAt = event.timeStamp;
      advance();
    }
  },{passive:false});

  let touch;
  stage.addEventListener('touchstart',event=>{
    touch = scrollY <= 1 && event.touches.length === 1 ? event.touches[0] : null;
  },{passive:true});
  stage.addEventListener('touchend',event=>{
    if(!touch)return;
    const end = event.changedTouches[0];
    const distance = touch.clientY-end.clientY;
    if(distance>24 && distance>Math.abs(touch.clientX-end.clientX))advance();
    touch = null;
  },{passive:true});
})();

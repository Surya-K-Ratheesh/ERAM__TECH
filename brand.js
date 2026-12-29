(() => {
  const intro = document.querySelector('.home-intro');
  const header = document.querySelector('.site-header');
  const down = intro.querySelector('.brand-down');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root=document.documentElement;
  if(root.classList.contains('logo-opening'))welcome();

  async function welcome(){
    const logo=header.querySelector('.brand img');
    const mark=document.querySelector('#opening-art').content.firstElementChild.cloneNode(true);
    const artwork=logo.cloneNode();
    artwork.alt='';
    mark.append(artwork);
    const controller=new AbortController();
    const {signal}=controller;
    const finish=()=>{
      controller.abort();
      root.classList.remove('logo-opening','landing');
      mark.remove();
    };
    const initialWidth=innerWidth;
    window.addEventListener('resize',()=>{
      if(innerWidth!==initialWidth)finish();
    },{signal});
    for(const type of ['wheel','touchstart','pointerdown','keydown','pagehide']){
      window.addEventListener(type,finish,{signal,passive:true});
    }
    reduced.addEventListener('change',finish,{signal});
    try{
      if(reduced.matches)return;
      await logo.decode();
      if(signal.aborted || !root.classList.contains('logo-opening'))return;
      sessionStorage.setItem('eram-welcome','1');
      document.body.append(mark);
      const {width:w,height:h}=mark.getBoundingClientRect();
      const x=(innerWidth-w)/2,y=(innerHeight-h)/2;
      // The first 29% of the bilingual artwork is the standalone ET monogram.
      const symbol=s=>`translate(${(innerWidth-w*.29*s)/2}px,${(innerHeight-h*s)/2}px) scale(${s})`;
      const center=`translate(${x}px,${y}px)`;
      const ease='cubic-bezier(.54,0,.16,1)';
      const ink='cubic-bezier(.35,0,.18,1)';
      mark.querySelector('.guides').animate([
        {opacity:0,transform:'scale(.94)'},{opacity:.38,offset:.25},
        {opacity:.22,offset:.68},{opacity:0,transform:'scale(1)'}
      ],{duration:880});
      const strokes=mark.querySelectorAll('svg > path');
      // Trace the frame first, then lock the blue crosspiece into the opening.
      [[50,590],[300,240],[410,210],[500,280]].forEach(([delay,duration],i)=>{
        strokes[i].style.strokeDasharray='1';
        strokes[i].animate([{strokeDashoffset:1,opacity:0},{opacity:1,offset:.1},
          {strokeDashoffset:0,opacity:1}],{delay,duration,easing:ink,fill:'both'});
      });
      artwork.animate([
        {clipPath:'inset(0 71% 0 29%)'},{clipPath:'inset(0 0% 0 29%)'}
      ],{delay:805,duration:670,easing:ease,fill:'both'});
      await mark.animate([
        {transform:symbol(.91),easing:'ease-out'},
        {transform:symbol(1),offset:.46,easing:ease},
        {transform:center,offset:.86},{transform:center}
      ],{duration:1700,fill:'both'}).finished;
      if(signal.aborted)return;
      const target=logo.getBoundingClientRect();
      root.classList.add('landing');
      const headline=intro.querySelector('#home-title').animate(
        [{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],
        {delay:520,duration:390,easing:'ease-out',fill:'backwards'}
      );
      signal.addEventListener('abort',()=>headline.cancel(),{once:true});
      // Sample a shallow arc and match the exact header bounds at the end.
      const frames=Array.from({length:31},(_,i)=>{
        const t=i/30;
        const left=x+(target.left-x)*t;
        const top=y+(target.top-y)*t-Math.sin(Math.PI*t)*y*.13;
        return {transform:`translate(${left}px,${top}px) scale(${1+t*(target.width/w-1)},${1+t*(target.height/h-1)})`};
      });
      await mark.animate(frames,{duration:920,easing:ease,fill:'both'}).finished;
    }catch{ /* Keep the homepage accessible if decoding or animation fails. */ }
    finally{finish()}
  }
  new ResizeObserver(() => intro.style.setProperty('--nav',header.offsetHeight+'px')).observe(header);

  const scene = document.querySelector('#manufacturing');
  // Let the compositor handle the entire movement, independent of WebGL startup.
  function enter(){
    scene.dispatchEvent(new Event('scene-approach'));
    scene.scrollIntoView({behavior:'smooth',block:'start'});
  }
  down.addEventListener('click',event=>{
    if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
       reduced.matches || scene.hidden)return;
    event.preventDefault();
    if(location.hash!==down.hash)history.pushState(null,'',down.hash);
    enter();
  });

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
      if(!tail)enter();
    }else{
      lastWheel=-Infinity;
    }
  },{passive:false});

  // Claim an upward swipe before the browser starts scrolling, never on release.
  let touch,claimed;
  intro.addEventListener('touchstart',event=>{
    claimed=false;
    touch=atStart() && event.touches.length===1 ? event.touches[0] : null;
  },{passive:true});
  intro.addEventListener('touchmove',event=>{
    if(!touch || event.touches.length!==1 || !event.cancelable)return;
    if(claimed){event.preventDefault();return}
    const dy=touch.clientY-event.touches[0].clientY;
    const dx=touch.clientX-event.touches[0].clientX;
    if(dy<=Math.abs(dx))return;
    event.preventDefault();
    if(dy>=12){
      claimed=true;
      enter();
    }
  },{passive:false});
})();

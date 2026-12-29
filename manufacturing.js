import {loadThree} from '/scene-runtime.js';


const section = document.querySelector('#manufacturing');
const view = section.firstElementChild;
const link = document.querySelector('.brand-down');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stages = [
  [0, 'Material', 'Raw aluminum', 'Hollow profiles give the door its structure without the weight of a solid section.'],
  [.215, 'Cutting', 'Cut to length', 'Each rail and stile is cut to the dimensions of the opening.'],
  [.39, 'Machining', 'The lock pocket', 'A rotating cutter shapes the recess for the lock.'],
  [.55, 'Assembly', 'The frame', 'The rails meet the vertical stiles to form the perimeter of the door.'],
  [.69, 'Finishing', 'Graphite finish', 'A matte graphite surface follows the contours of the aluminum.'],
  [.83, 'Fitting', 'Glass & hardware', 'The recessed pull, lock and glass sidelight settle into place.'],
  [.99, 'Completed door', 'The entrance', 'A recessed pull and a narrow glass sidelight complete the graphite door.']
];

function start(){
  let canvas=view.querySelector('canvas');
  let draw,worker,busy=false,lost=false,redraw=false;
  let painted=false;
  const ready=()=>{
    if(!painted)view.classList.add('rendered');
    painted=true;
  };
  async function local(){
    if(worker){
      worker.terminate();
      worker=null;
      painted=false;
      view.classList.remove('rendered');
      const replacement=canvas.cloneNode(false);
      canvas.replaceWith(replacement);
      canvas=replacement;
      busy=false;
    }
    try{
      const {createWorkshop}=await import('/workshop-renderer.js');
      draw=await createWorkshop(canvas,()=>{lost=true;fallback()},()=>{lost=false;show()});
      schedule();
    }catch(error){fallback();console.warn(error)}
  }
  function background(){
    try{
      worker=new Worker('/workshop-worker.js',{type:'module'});
      const output=canvas.transferControlToOffscreen();
      worker.onerror=()=>local();
      worker.onmessage=({data})=>{
        if(data==='failed')return local();
        busy=false;
        if(data==='drawn')ready();
        if(data==='ready' || redraw)schedule();
        redraw=false;
      };
      worker.postMessage({canvas:output},[output]);
      busy=true;
    }catch{local()}
  }
  const title=view.querySelector('.manufacturing-title');
  const [toggle,previous,next]=view.querySelectorAll('button');
  const track=view.querySelector('.manufacturing-track div');
  let frame=0,active=-1,p=0,header=0,lastTime=0;
  const duration=24000;
  // Use navigation time so the loop runs even before Three.js loads.
  // Offscreen frames cost no GPU time. Seeking and pausing reset the origin.
  let playing=true,seek=null,origin=0;
  function playback(on){
    if(on && !playing)origin=performance.now()-p*duration;
    playing=on;
    toggle.toggleAttribute('data-paused',!playing);
    toggle.textContent=playing?'Pause':'Play';
    lastTime=0;
    schedule();
  }
  toggle.onclick=()=>{
    seek=null;
    playback(!playing);
  };
  document.addEventListener('visibilitychange',()=>{
    lastTime=0;
    if(!document.hidden)schedule();
  });
  function render(time){
    frame=0;
    const rect=section.getBoundingClientRect();
    const visible=Math.min(innerHeight,rect.bottom)-Math.max(header,rect.top);
    // Prime one worker frame before the glide, then sleep until visible.
    if((visible<=0 && (!worker || painted)) || section.hidden || document.hidden || !w || !h){
      if(seek!==null){p=seek;seek=null}
      lastTime=0;
      return;
    }
    if(busy){redraw=true;return}
    if(!worker && !draw)return;
    if(seek!==null){
      const dt=lastTime?time-lastTime:0;
      p+=(seek-p)*(1-Math.exp(-dt/100));
      if(Math.abs(p-seek)<.001){p=seek;seek=null;origin=time-p*duration}
      schedule();
    }else if(playing){
      p=(Math.max(0,time-origin)%duration)/duration;
      schedule();
    }
    lastTime=time;
    const fade=Math.min(1,Math.abs(p-.456)/.012);
    canvas.style.opacity=.65+.35*fade*fade*(3-2*fade);
    const state={p,w,h,ratio};
    if(worker){
      busy=true;
      worker.postMessage(state);
    }else{
      draw(state);
      ready();
    }
    const index=[.13,.294,.456,.595,.728,.911].filter(n=>p>=n).length;
    if(index!==active){
      active=index;
      const [,label,name,description]=stages[index];
      title.children[0].textContent='0'+(index+1)+' / 07   '+label;
      title.children[1].textContent=name;
      title.children[2].textContent=description;
      previous.disabled=index===0;
      next.setAttribute('aria-label',index===6?'Explore the door':'Next stage');
      next.textContent=index===6?'↓':'→';
    }
    track.style.transform='scaleX('+(.02+.98*p)+')';
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(render)}
  let w,h,ratio;
  function resize(){
    header=document.querySelector('.site-header').offsetHeight;
    section.style.setProperty('--header',header+'px');
    w=view.clientWidth;h=view.clientHeight;
    if(!w||!h)return;
    ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(2100000/(w*h)));
    schedule();
  }
  function go(index){
    if(index>=stages.length)return document.querySelector('#entrance').scrollIntoView({behavior:'smooth'});
    seek=stages[Math.max(0,index)][0];
    origin=performance.now()-seek*duration;
    playback(playing);
  }
  previous.onclick=()=>go(active-1);
  next.onclick=()=>go(active+1);
  function show(){
    if(reduced.matches || lost)return;
    section.hidden=false;
    link.href='#manufacturing';
    link.setAttribute('aria-label','See how the door is made');
    resize();
  }
  show();
  addEventListener('scroll',schedule,{passive:true});
  const sizes=new ResizeObserver(resize);
  sizes.observe(view);
  sizes.observe(document.querySelector('.site-header'));
  if(canOffload())background();
  else local();
  reduced.addEventListener('change',()=>reduced.matches ? fallback() : show());
  addEventListener('pageshow',resize);
}
function fallback(){
  section.hidden=true;
  link.href='#entrance';
  link.setAttribute('aria-label','Explore the entrance');
}
function canOffload(){
  return view.clientWidth<=760 && typeof Worker==='function' &&
    typeof OffscreenCanvas==='function' && !!HTMLCanvasElement.prototype.transferControlToOffscreen;
}
// Reserve the scroll range before fragment navigation.
let requested = false;
let settle;
// Mobile header measurements can briefly expose a sliver of the workshop
// during layout. Start on navigation instead, keeping the page-time clock.
function approach(){
  clearTimeout(settle);
  if(scrollY<=0 || reduced.matches)return;
  const rect=section.getBoundingClientRect();
  if(rect.top<=innerHeight+120 && rect.bottom>=-120){
    // Download during the glide, compile only when the viewport settles.
    if(canOffload())return requestScene();
    warmup();
    settle=setTimeout(requestScene,100);
  }
}
function warmup(){
  if(!reduced.matches && !canOffload())loadThree().catch(()=>{});
}
function requestScene(){
  if (requested || reduced.matches) return;
  requested = true;
  clearTimeout(settle);
  removeEventListener('scroll',approach);
  removeEventListener('pageshow',approach);
  removeEventListener('touchstart',warmup);
  reduced.removeEventListener('change',reserve);
  start();
  section.dataset.initialized='true';
  section.dispatchEvent(new Event('scene-initialized'));
}
function reserve(){
  if (reduced.matches) {
    fallback();
    return;
  }
  section.style.setProperty('--header',document.querySelector('.site-header').offsetHeight+'px');
  section.hidden=false;
  link.href='#manufacturing';
  link.setAttribute('aria-label','See how the door is made');
  if (location.hash==='#manufacturing') requestScene();
  else approach();
}
addEventListener('scroll',approach,{passive:true});
addEventListener('pageshow',approach);
addEventListener('touchstart',warmup,{passive:true,once:true});
section.addEventListener('scene-approach',()=>canOffload()?requestScene():warmup(),{once:true});
section.addEventListener('focusin',requestScene);
link.addEventListener('pointerenter',warmup,{once:true});
reduced.addEventListener('change',reserve);
reserve();
// Prepare one mobile frame during the intro unless data saving is enabled.
if(canOffload() && !navigator.connection?.saveData){
  window.addEventListener('load',()=>setTimeout(()=>{
    if(!document.hidden && scrollY===0 && canOffload())requestScene();
  },850),{once:true});
}

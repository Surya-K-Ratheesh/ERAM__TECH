import {mountStudies} from '../panel-viewer.js';
import {shutter} from './models.js';

mountStudies(({T,scene,kind,panels,finish,card,draw})=>{
  const wide=kind==='window';
  const {model,open}=shutter(T,wide,panels,finish);
  scene.add(model);
  const button=card.querySelector('[data-control="toggle"]');
  let position=0, target=0, frame;
  open(0);
  function move(to,instant=false){
    cancelAnimationFrame(frame);
    target=to;
    button.setAttribute('aria-pressed',String(Boolean(to)));
    button.textContent=to?'Close shutter':'Open shutter';
    const from=position, start=performance.now();
    const duration=instant || matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0 : 2300*Math.abs(to-from);
    function tick(now){
      const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
      position=from+(to-from)*t*t*(3-2*t);
      open(position);
      draw();
      if(t<1) frame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  button.onclick=()=>move(1-target);
  return {
    radius:wide?3.45:4.85,target:.08,floor:wide?-.74:-1.17,
    metalPalette:[0xeadcba,0xc8cacc,0x363e48],
    reset:()=>move(0,true)
  };
}, import.meta.url);

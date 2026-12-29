import {createWorkshop} from './workshop-renderer.js';

// Only one frame is in flight. The page owns playback time and visibility.
let draw;
self.onmessage=async ({data})=>{
  try{
    if(data.canvas){
      draw=await createWorkshop(data.canvas,()=>self.postMessage('failed'),()=>{});
      self.postMessage('ready');
    }else{
      draw(data);
      self.postMessage('drawn');
    }
  }catch(error){
    console.warn(error);
    self.postMessage('failed');
  }
};

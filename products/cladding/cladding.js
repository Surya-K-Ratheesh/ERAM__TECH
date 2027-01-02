import { mountStudies } from '../panel-viewer.js';

mountStudies(({T,kind,box,mesh,panels,finish,stone,rubber,glass})=>{
  function boards(x,y,z,width,height,count,soffit=false){
    const step=width/count;
    for(let i=0;i<count;i++){
      const panel=box(panels,x-width/2+step*(i+.5),y,z,step-.009,height,.045);
      if(soffit)panel.rotation.x=Math.PI/2;
      if(i%2)panel.rotation.z=Math.PI;
    }
  }
  function glazing(x,y,z,w,h,count){
    box(glass,x,y,z,w,h,.035);
    for(let i=0;i<=count;i++)box(finish,x-w/2+w*i/count,y,z,w*.016,h,.098);
    for(const sign of [-1,1])box(finish,x,y+sign*h/2,z,w,.055,.1);
  }

  if(kind==='soffit'){
    box(stone,0,0,-.91,3.1,3.24,.24);
    glazing(.25,-.59,-.72,2.1,1.95,2);
    box(stone,0,1.07,.16,3.12,1.1,2.04);
    glazing(-.22,1.09,1.19,2.4,.72,3);
    box(rubber,0,.51,.16,3.1,.025,2);
    boards(0,.48,.16,3.1,2,11,true);
    for(const x of [-1,1]){
      const rim=mesh(new T.CylinderGeometry(.086,.086,.018,32),finish);
      rim.position.set(x,.45,.76);
      const bulb=mesh(new T.CylinderGeometry(.057,.057,.02,32),new T.MeshBasicMaterial({color:0xffebba}));
      bulb.position.set(x,.446,.76);
    }
  }else if(kind==='facade'){
    box(stone,0,0,-.46,2.92,3.24,.54);
    box(rubber,0,0,-.14,1.82,3.24,.11);
    boards(0,1.13,-.06,1.8,.98,8);
    glazing(0,.09,-.04,1.76,1.02,2);
    boards(0,-1.03,-.06,1.8,1.17,8);
  }else if(kind==='entrance'){
    box(stone,0,0,-.34,3.2,3.23,.38);
    box(rubber,0,-.08,-.09,2.86,3.06,.13);
    boards(-.99,-.08,0,.86,3.03,3);
    glazing(-.38,-.08,.01,.29,3,1);
    boards(.61,-.08,0,1.6,3.03,6);
    box(finish,.61,.79,.03,1.6,.025,.02);
    box(finish,.18,-.36,.115,.055,1.62,.065);
    for(const y of [-1.06,.34])box(finish,.18,y,.055,.05,.05,.1);
    box(stone,0,-1.58,.24,3.2,.115,.89);
  }else{
    box(stone,0,-1.53,0,3.7,.21,2.68);
    box(stone,0,-.32,-.97,3.18,2.26,.16);
    glazing(0,-.32,1,3.12,2.15,4);
    for(const side of [-1,1]){
      box(glass,side*1.56,-.32,0,.04,2.15,2);
      box(finish,side*1.56,-.32,0,.065,2.15,.07);
      box(finish,side*1.56,-1.395,0,.08,.07,2);
      box(panels,side*1.75,1.06,0,.06,.63,2.56);
    }
    box(rubber,0,1.06,0,3.46,.62,2.48);
    boards(0,1.06,1.26,3.54,.63,6);
    box(panels,0,1.39,0,3.57,.055,2.59);
  }
  return {
    floor:-1.64, shadow:kind!=='soffit',
    radius:kind==='terrace' || kind==='soffit' ? 7.95 : 7.25,
    elevation:kind==='soffit' ? -.32 : .14,
    target:kind==='soffit' ? .24 : -.07
  };
}, import.meta.url);

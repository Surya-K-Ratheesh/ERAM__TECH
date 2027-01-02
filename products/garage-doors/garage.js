import { parkLandCruiser } from './land-cruiser.js';
import { mountStudies } from '../panel-viewer.js';

mountStudies(({T,scene,kind,box,panels,finish,stone,rubber,card,draw})=>{
  const swing=kind==='swing';
  const base=-1.3;
  const height=2.12;
  const middle=base+height/2;
  if(swing){
    box(stone,0,base-.055,0,5.2,.11,1.35);
    for(const side of [-1,1]){
      box(stone,side*2.27,middle,0,.38,height,.55);
    }
    box(stone,0,1.07,0,4.92,.5,.55);
    const drives=[];
    const alloy=new T.MeshStandardMaterial({color:0xc4c6c8,metalness:.72,roughness:.32});
    for(const side of [-1,1]){
      const leaf=new T.Group();
      leaf.position.set(side*1.98,middle,-.1);
      scene.add(leaf);
      function piece(mat,x,y,z,w,h,d){
        const part=box(mat,-side*x,y,z,w,h,d);
        leaf.add(part);
        return part;
      }
      piece(rubber,.99,0,0,1.96,2.06,.085);
      for(const face of [-1,1]){
        for(let i=0;i<13;i++){
          const strip=i===10;
          const panel=piece(strip?finish:panels,.015+(i+.5)*.15,0,face*.052,.145,2.025,.022);
          if(i%2)panel.rotation.z=Math.PI;
        }
        piece(finish,1.61,0,face*.064,.058,2.03,.012);
      }
      for(const y of [-.79,.79]){
        piece(finish,.02,y,-.074,.085,.22,.08);
        box(finish,side*2.056,middle+y,-.1,.16,.09,.075);
      }

      // The piston pivots on the inside post. The motor travels with the leaf.
      const y=.68;
      const pivot=new T.Vector3(side*2.23,middle+y,-.43);
      box(finish,pivot.x,pivot.y,-.29,.17,.15,.035);
      box(finish,pivot.x,pivot.y,-.37,.08,.065,.17);
      piece(finish,1.04,y,-.12,.14,.09,.14);
      const joint=piece(finish,1.04,y,-.19,.08,.12,.08);
      const motor=box(alloy,0,0,0,.092,.094,.66);
      const collar=box(rubber,0,0,0,.098,.1,.045);
      const rod=box(alloy,0,0,0,.034,.034,1);
      const tip=new T.Vector3();
      drives.push(angle=>{
        leaf.rotation.y=-side*angle;
        joint.getWorldPosition(tip);
        const length=tip.distanceTo(pivot);
        motor.position.lerpVectors(tip,pivot,.33/length);
        collar.position.lerpVectors(tip,pivot,.66/length);
        rod.position.lerpVectors(tip,pivot,.5);
        rod.scale.z=length;
        for(const part of [motor,collar,rod])part.lookAt(pivot);
      });
    }
    const swingTo=progress=>drives.forEach(move=>move(progress*Math.PI/2));
    return {floor:base-.11,radius:7.5,reset:animateDoor(card,swingTo,draw)};
  }

  // Sectional door with two continuous inlays and a shallow projecting header.
  const rise=2.6, width=2.94, count=8, pitch=rise/count;
  // Enclose the full parking bay and leave clearance above the vehicle for the door.
  const material=color=>new T.MeshStandardMaterial({color,roughness:.36,metalness:.22});
  const wall=material(0xd8cec0), concrete=material(0xa79f94);
  box(concrete,0,-1.36,-2.23,3.58,.12,5.15);
  for(const side of [-1,1]){
    box(wall,side*1.72,.18,-2.28,.16,2.96,4.94);
    for(const z of [-.48,-1.76,-3.04,-4.32]){
      box(concrete,side*1.801,.18,z,.006,2.96,.014);
    }
    box(finish,side*1.806,-1.23,-2.28,.018,.14,4.94);
    box(finish,side*1.806,1.58,-2.28,.018,.08,4.94);
  }
  box(wall,0,.18,-4.71,3.5,2.96,.15);
  box(wall,0,1.73,-2.23,3.64,.16,5.04);
  for(const side of [-1,1]){
    box(finish,side*1.51,1.46,-1.58,.055,.065,3.28);
    box(new T.MeshBasicMaterial({color:0xffedcf}),side*.89,1.637,-2.48,.067,.035,3.5);
  }
  const lamp=new T.PointLight(0xfff0d9,7,7);
  lamp.position.set(0,1.18,-.68);
  scene.add(lamp);
  parkLandCruiser(T,scene,base);
  for(const side of [-1,1]){
    box(finish,side*1.59,0,.12,.22,rise,.45);
    box(rubber,side*1.48,0,0,.035,rise,.11);
  }
  box(finish,0,1.45,.13,3.43,.30,.78);
  box(rubber,0,1.29,-.11,3.1,.095,.32);
  for(const x of [-.98,0,.98])box(rubber,x,1.45,.522,.009,.292,.006);

  const sections=Array.from({length:count},()=>{
    const group=new T.Group();
    scene.add(group);
    function add(mat,x,z,w,h,d){
      group.add(box(mat,x,0,z,w,h,d));
    }
    add(rubber,0,-.02,width,pitch,.04);
    add(panels,0,.012,width,pitch-.007,.03);
    for(const side of [-1,1])add(finish,side*.46,.029,.078,pitch-.007,.008);
    add(rubber,0,.028,.008,pitch-.007,.003);
    return group;
  });

  // Each hinge follows the jamb, then a quarter circle into the overhead track.
  const bend=.44, vertical=rise+.11-bend, arc=bend*Math.PI/2;
  function track(s){
    const t=s-vertical;
    if(t<=0)return new T.Vector3(0,base+s,0);
    if(t>=arc)return new T.Vector3(0,base+vertical+bend,-bend-(t-arc));
    return new T.Vector3(0,base+vertical+bend*Math.sin(t/bend),bend*(Math.cos(t/bend)-1));
  }
  function pose(progress){
    let s=progress*(rise+.04);
    let lower=track(s);
    for(const part of sections){
      // Solve for the next hinge at a fixed distance so panels stay rigid.
      let lo=s+pitch, hi=lo+pitch*.1;
      for(let i=0;i<12;i++){
        const mid=(lo+hi)/2;
        if(track(mid).distanceTo(lower)<pitch)lo=mid;
        else hi=mid;
      }
      s=lo;
      const upper=track(s);
      part.position.lerpVectors(lower,upper,.5);
      part.rotation.x=Math.atan2(upper.z-lower.z,upper.y-lower.y);
      lower=upper;
    }
  }
  return {floor:base-.12,radius:8.85,centerZ:-1.85,target:.12,elevation:.14,reset:animateDoor(card,pose,draw)};
}, import.meta.url);

function animateDoor(card,pose,draw){
  const button=card.querySelector('[data-control="toggle"]');
  let progress=0, goal=0, frame;
  function move(to,instant=false){
    cancelAnimationFrame(frame);
    goal=to;
    button.setAttribute('aria-pressed',String(Boolean(to)));
    button.textContent=to?'Close entrance':'Open entrance';
    const from=progress, start=performance.now();
    const duration=instant || matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0 : 2300*Math.abs(to-from);
    function tick(now){
      const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
      progress=from+(to-from)*t*t*(3-2*t);
      pose(progress);
      draw();
      if(t<1)frame=requestAnimationFrame(tick);
    }
    tick(start);
  }
  button.onclick=()=>move(1-goal);
  pose(0);
  return ()=>move(0,true);
}

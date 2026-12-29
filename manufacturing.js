import {loadThree, recoverCanvas} from '/scene-runtime.js';
let T, smooth, mix;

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

function reflections(renderer, scene) {
  // High dynamic range strips give brushed edges distinct moving reflections.
  const room = new T.Scene();
  room.background = new T.Color(0x414852);
  for (const [x,y,z,w,h,power,tint] of [
    [0,5,0,12,2,5,0xddeeff],[-5,2,1,1,9,4,0xffd5a4],
    [4,1,-4,3,9,7,0xb5d8ff],[1,0,6,1,6,2,0xfff0dc],
    [-2,-3,2,7,.4,2,0xb7d7ff],[0,1,-6,9,.2,12,0xffffff]
  ]) {
    const strip = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(power)}));
    strip.position.set(x,y,z);
    strip.lookAt(0,0,0);
    room.add(strip);
  }
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room).texture;
  pmrem.dispose();
  room.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
}
function studio(renderer,scene) {
  reflections(renderer,scene);
  const key = new T.DirectionalLight(0xffead0,2.6);
  key.position.set(2,6,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:18});
  key.shadow.normalBias=.003;
  key.shadow.bias=-.0001;
  scene.add(key);
  const rim = new T.DirectionalLight(0xbedeff,3);
  rim.position.set(-3,2,-4);
  scene.add(rim);
}

function workshop(scene) {
  let seed=95;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const surface=document.createElement('canvas');
  surface.width=surface.height=512;
  const ctx=surface.getContext('2d');
  ctx.fillStyle='#999';ctx.fillRect(0,0,512,512);
  for(let i=0;i<5000;i++){
    ctx.fillStyle=random()<.5?'#ffffff18':'#00000018';
    ctx.fillRect(random()*620-110,random()*512,random()*240,.8);
  }
  const grain=new T.CanvasTexture(surface);
  grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const metal=(color,roughness=.36,metalness=.9)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const alloy=metal(0xd3dae2,.46);
  alloy.roughnessMap=grain;
  alloy.bumpMap=grain;alloy.bumpScale=.0005;
  const edge=metal(0xe6eaf1,.21), black=metal(0x202832,.42,.55), rubber=metal(0x090d11,.68,.1);
  const steel=metal(0x697889,.3),brass=metal(0xe0ad65,.3);
  const unit=new T.BoxGeometry();
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function mesh(parent,geo,mat,x,y,z){
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);
    m.castShadow=m.receiveShadow=true;
    parent.add(m);return m;
  }
  function box(parent,mat,x,y,z,w,h,d){
    const m=mesh(parent,unit,mat,x,y,z);m.scale.set(w,h,d);return m;
  }
  function lathe(parent,mat,y,r,h,rTop=r){
    return mesh(parent,new T.CylinderGeometry(rTop,r,h,72),mat,0,y,0);
  }
  const bench=group(scene);
  // Hollow extrusion, internal webs, gasket channels and raised lips.
  let lid;
  function profile(x,length,z,workpiece=false){
    const rail=group(bench,x,0,z);
    const line=(y,z,h,d,m=alloy)=>box(rail,m,length/2,y,z,length,h,d);
    if(workpiece){
      for(const side of [-1,1])line(.19,side*.206,.02,.308);
      box(rail,alloy,.303,.19,0,.606,.02,.104);
      lid=box(rail,alloy,0,.19,0,1,.02,.104);
      box(rail,rubber,1.1,.151,0,1.18,.004,.16);
    }else line(.19,0,.02,.72);
    line(-.19,0,.02,.72);
    for(const side of [-1,1]){
      line(0,side*.35,.36,.02);
      line(0,side*.214,.36,.014);
      line(.23,side*.32,.06,.016);
      line(.26,side*.304,.014,.048);
      line(-.12,side*.372,.018,.028);
      line(.135,side*.372,.018,.028);
      line(0,side*.361,.022,.002,steel);
    }
    line(-.06,0,.013,.42);
    return rail;
  }
  const stock=profile(-2.4,2.4,0);
  profile(.024,6,0,true);
  const spare=[profile(-2,7,-.91),profile(-1.6,7,-1.82)];
  box(bench,black,0,-.52,0,15,.24,8);
  for(let i=-6;i<=6;i++){
    box(bench,steel,i*.86+.43,-.29,0,.79,.17,7.5);
    box(bench,black,i*.86+.43,-.21,0,.044,.023,7.5);
  }
  const saw=group(bench);
  const clamps=[];
  for(const x of [-1.4,2.24]){
    const clamp=group(bench,x,0,-.58);
    box(clamp,black,0,.18,0,.28,.76,.25);
    box(clamp,steel,0,.52,.28,.29,.136,.79);
    const piston=group(clamp,0,0,.59);
    lathe(piston,edge,.55,.064,.57);
    lathe(piston,black,.71,.122,.21);
    lathe(piston,brass,.825,.098,.026);
    lathe(piston,rubber,.245,.119,.09);
    clamps.push(clamp);
  }
  const shaft=group(saw);
  shaft.rotation.z=Math.PI/2;
  const disk=group(shaft);
  lathe(disk,alloy,0,.93,.018);
  for(const r of [.19,.25,.79,.89]){
    const ring=mesh(disk,new T.TorusGeometry(r,.0025,5,96),steel,0,.01,0);
    ring.rotation.x=Math.PI/2;
  }
  for(let i=0;i<72;i++){
    const a=i*Math.PI/36;
    const tooth=box(disk,edge,.94*Math.cos(a),0,.94*Math.sin(a),.056,.023,.047);
    tooth.rotation.y=-a+.33;
  }
  lathe(disk,steel,.036,.166,.06);
  lathe(disk,edge,.08,.1,.035);
  lathe(disk,black,.103,.057,.016);
  lathe(disk,black,-.39,.175,.76);
  // Upper shroud over the blade.
  const cover=new T.Shape();
  cover.absarc(0,0,1.035,0,Math.PI,false);
  cover.lineTo(1.035,0);
  const guard=mesh(saw,new T.ExtrudeGeometry(cover,{depth:.18,bevelSize:.012,bevelThickness:.012}),black,-.09,.13,0);
  guard.rotation.y=Math.PI/2;
  box(saw,brass,0,.16,0,.22,.032,2.07);
  box(saw,black,.37,1.46,0,.42,1.85,.56);
  for(const z of [-.78,-.53,.53,.78]){
    const screw=group(saw,-.103,.32,z);
    screw.rotation.z=Math.PI/2;
    lathe(screw,edge,0,.034,.013);
    box(screw,black,0,.008,0,.042,.004,.008);
  }
  const mill=group(bench);
  for(const [m,y,r,h,top] of [
    [black,1.15,.37,1.05],[steel,.64,.383,.085],[alloy,.5,.23,.2,.34],
    [rubber,.375,.206,.056],[steel,.285,.16,.14,.2],[edge,.21,.142,.024],
    [black,.185,.106,.03],[edge,.09,.052,.18]
  ])lathe(mill,m,y,r,h,top);
  for(let i=0;i<4;i++){
    const path=[];
    for(let j=0;j<=18;j++){
      const a=i*Math.PI/2+j*.095;
      path.push(new T.Vector3(.052*Math.cos(a),j*.008,.052*Math.sin(a)));
    }
    mesh(mill,new T.TubeGeometry(new T.CatmullRomCurve3(path),18,.008,5,false),steel,0,0,0);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    box(mill,rubber,.18*Math.sin(a),.291,.18*Math.cos(a),.022,.113,.018).rotation.y=a;
  }
  const chips=new T.InstancedMesh(new T.TorusGeometry(.013,.003,4,9,4),edge,115);
  bench.add(chips);
  const flake=new T.Object3D();
  const seeds=Array.from({length:chips.count},()=>[random(),random(),random()]);
  function swarf(t,x,y){
    chips.visible=t>0 && t<1;
    if(!chips.visible)return;
    seeds.forEach(([a,b,c],i)=>{
      const age=(t*3+a)%1;
      flake.position.set(x+(b-.5)*age*.87,y+age*(1-age)*c*1.3,.09+age*c*.67);
      flake.rotation.set(age*12,b*8,age*18);
      flake.scale.setScalar(Math.sin(age*Math.PI)*Math.min(1,t*8,(1-t)*8));
      flake.updateMatrix();chips.setMatrixAt(i,flake.matrix);
    });
    chips.instanceMatrix.needsUpdate=true;
  }
  // The door uses its own scale and origin, centered on the assembled outer frame.
  const door=group(scene);
  const skin=alloy.clone(),raw=skin.color.clone(),graphite=new T.Color(0x505b65);
  const joints=[];
  for(const sign of [-1,1]){
    const stile=group(door,sign*.972,0,0);
    box(stile,skin,0,0,0,.084,3.42,.16);
    box(stile,rubber,-sign*.044,0,.02,.008,3.39,.064);
    const rail=group(door,0,sign*1.67,0);
    box(rail,skin,0,0,0,1.86,.08,.16);
    joints.push({stile,rail,sign});
  }
  const leaf=group(door);
  box(leaf,skin,-.765,-.17,0,.32,2.89,.134);
  box(leaf,skin,.177,-.17,0,.985,2.89,.134);
  box(leaf,skin,-.13,1.46,0,1.6,.32,.134);
  box(leaf,skin,.692,0,0,.037,3.26,.146);
  box(leaf,black,-.46,-.17,-.052,.29,2.89,.026);
  const fittings=group(door);
  for(const y of [-1.46,1.13,1.46])box(fittings,black,-.46,y,0,.29,.29,.141);
  for(const x of [-.59,-.33])box(fittings,black,x,-.16,0,.029,2.4,.145);
  box(fittings,rubber,-.46,-.16,-.034,.232,2.32,.014);
  box(fittings,black,-.866,-.4,.075,.075,.08,.018);
  const lock=group(fittings,-.866,-.4,.087);
  lock.rotation.x=Math.PI/2;
  lathe(lock,brass,0,.021,.014);
  box(lock,rubber,0,.008,0,.005,.003,.027);
  const pane=group(door);
  const smoked=metal(0x385675,.12,.75);
  box(pane,smoked,.82,0,0,.216,3.25,.032);
  for(const y of [-1.6,1.6])box(pane,black,.82,y,0,.216,.045,.065);
  const ground=mesh(door,new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.65}),0,-1.72,0);
  ground.rotation.x=-Math.PI/2;
  ground.castShadow=false;

  return (p,camera,mobile)=>{
    const s=(a,b)=>smooth(p,a,b);
    bench.visible=p<.456;
    door.visible=!bench.visible;
    const focus=new T.Vector3();
    if(bench.visible){
      const approach=s(0,.166), drill=s(.282,.34);
      clamps.forEach((c,i)=>{
        c.position.y=3*(1-s(.135,.177))+(i===0?3*s(.239,.264):0);
      });
      spare.forEach(g=>g.position.x=mix(-2.4-.46*g.position.z,9,s(.07,.157)));
      stock.position.x=-2.4-3*s(.265,.31);
      saw.visible=p>.092 && p<.31;
      saw.position.y=2.5-1.89*s(.115,.238)+2*s(.245,.302);
      disk.rotation.y=p*350;
      const travel=s(.34,.417);
      mill.position.set(.63+travel*.91,2.6-2.438*s(.29,.34)+1.2*s(.418,.453),0);
      mill.visible=p>.283;
      mill.rotation.y=p*420;
      lid.scale.x=6-.606-.91*travel;
      lid.position.x=6-lid.scale.x/2;
      if(p<.3)swarf(s(.18,.248),0,.22);
      else swarf(s(.335,.424),mill.position.x,.21);
      focus.set(mix(mix(-2.23,0,approach),mill.position.x,drill),mix(0,.31,approach),mix(-.59,0,approach));
      camera.position.set(mix(-2.45,-1.18,approach),mix(1.02,1.53,approach),mix(1.85,2.92,approach));
      camera.position.lerp(new T.Vector3(-.61,1.24,1.4),drill);
      camera.position.multiplyScalar((mobile?1.27:1)*(1-.18*s(.34,.44)));
    }else{
      const join=s(.464,.58), coat=s(.595,.724), fit=s(.736,.877);
      for(const {stile,rail,sign} of joints){
        stile.position.x=sign*(.972+.54*(1-join));
        rail.position.y=sign*(1.67+.58*(1-join));
      }
      leaf.position.z=-1.6*(1-join);
      skin.color.copy(raw).lerp(graphite,coat);
      skin.metalness=mix(.9,.4,coat);
      skin.roughness=mix(.46,.78,coat);
      fittings.visible=p>.72;
      fittings.position.z=1.17*(1-fit);
      pane.visible=p>.72;
      pane.position.x=.78*(1-fit);
      pane.position.z=.68*(1-fit);
      const close=s(.58,.69)-s(.72,.86);
      camera.position.set(mix(-2.5,1.34,s(.46,.79))-2.45*s(.79,1),.7-.65*join,5.95-1.36*join-2.34*close+.37*s(.87,1));
      camera.position.multiplyScalar(mobile?1.69:1.22);
      focus.x=-.31*close;
    }
    camera.position.add(focus);
    camera.lookAt(focus);
    camera.setViewOffset(1000,1000,mobile?0:-157,mobile?155:0,1000,1000);
    camera.aspect=view.clientWidth/view.clientHeight;
    camera.updateProjectionMatrix();
  };
}

function start(){
  const renderer=new T.WebGLRenderer({canvas:view.querySelector('canvas'),antialias:true,alpha:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(46,1,.025,50);
  studio(renderer,scene);
  const animate=workshop(scene);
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
    if(visible<=0 || section.hidden || document.hidden){
      if(seek!==null){p=seek;seek=null}
      lastTime=0;
      return;
    }
    if(seek!==null){
      const dt=lastTime?time-lastTime:0;
      p=mix(p,seek,1-Math.exp(-dt/100));
      if(Math.abs(p-seek)<.001){p=seek;seek=null;origin=time-p*duration}
      schedule();
    }else if(playing){
      p=(Math.max(0,time-origin)%duration)/duration;
      schedule();
    }
    lastTime=time;
    animate(p,camera,view.clientWidth<=760);
    renderer.domElement.style.opacity=.65+.35*smooth(Math.abs(p-.456),0,.012);
    renderer.render(scene,camera);
    if(!view.classList.contains('rendered'))view.classList.add('rendered');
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
  function resize(){
    header=document.querySelector('.site-header').offsetHeight;
    section.style.setProperty('--header',header+'px');
    const w=view.clientWidth,h=view.clientHeight;
    if(!w||!h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2100000/(w*h))));
    renderer.setSize(w,h,false);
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
    if(reduced.matches || renderer.getContext().isContextLost())return;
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
  recoverCanvas(renderer.domElement, [], fallback, () => {
    reflections(renderer,scene);
    show();
  });
  reduced.addEventListener('change',()=>reduced.matches ? fallback() : show());
  addEventListener('pageshow',resize);
}
function fallback(){
  section.hidden=true;
  link.href='#entrance';
  link.setAttribute('aria-label','Explore the entrance');
}
async function initialize(){
  try {
    T = await loadThree();
    smooth = T.MathUtils.smoothstep;
    mix = T.MathUtils.lerp;
    start();
  } catch(error) {
    fallback();
    console.warn(error);
  } finally {
    section.dataset.initialized = 'true';
    section.dispatchEvent(new Event('scene-initialized'));
  }
}
// Reserve the scroll range before fragment navigation, but leave the GPU
// idle until the visitor approaches the timeline.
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
    warmup();
    settle=setTimeout(requestScene,100);
  }
}
function warmup(){
  if(!reduced.matches)loadThree().catch(()=>{});
}
function requestScene(){
  if (requested || reduced.matches) return;
  requested = true;
  clearTimeout(settle);
  removeEventListener('scroll',approach);
  removeEventListener('pageshow',approach);
  removeEventListener('touchstart',warmup);
  reduced.removeEventListener('change',reserve);
  initialize();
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
section.addEventListener('scene-approach',warmup,{once:true});
section.addEventListener('focusin',requestScene);
link.addEventListener('pointerenter',warmup,{once:true});
reduced.addEventListener('change',reserve);
reserve();

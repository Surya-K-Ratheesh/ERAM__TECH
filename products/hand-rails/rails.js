async function start(card) {
  const stage = card.querySelector('.scene-viewport');
  const status = card.querySelector('.sky-options p');
  const controls = card.querySelectorAll('.sky-view button, .sky-view input, .sky-options select');
  const get = name => card.querySelector(`[data-control="${name}"]`);
  const fallback = () => showFallback(card);
  const T = await import('/assets/vendor/three/three.module.js');
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  stage.append(canvas);
  canvas.addEventListener('webglcontextlost', fallback);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(35,1,.03,100);
  const light = new T.HemisphereLight(0xeaf5ff,0xe8d5ba,1.55);
  const sun = new T.DirectionalLight(0xffefd9,2.1);
  sun.position.set(-3,8,4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:24});
  sun.shadow.normalBias = .01;
  scene.add(light,sun);
  const kind = stage.dataset.product.split('/')[1];
  const tintedStairs = kind === 'smoked', clearStairs = kind === 'clear';
  const curved = kind === 'curved', steel = kind === 'steel';
  const balcony = kind === 'balcony', terrace = kind === 'terrace';
  const flat = balcony || terrace;
  const V = T.Vector3;
  const surface = (color,metalness=0,roughness=.78) => new T.MeshStandardMaterial({color,metalness,roughness});
  const finish = surface(0xc8cacc,curved ? .05:.74,.27);
  const fixing = curved ? surface(0xb6bec5,.76,.22) : finish;
  const stone = surface(tintedStairs?0xb49c84:curved?0xdbc8ae:flat?0xe9e1d5:0x494648);
  const base = surface(tintedStairs?0x97816d:clearStairs?0x383638:flat?0xb4a798:0xede6db);
  const glass = new T.MeshPhysicalMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.08,metalness:.28,clearcoat:.7});
  // Studio windows reflected in the polished rails and glass.
  const env = document.createElement('canvas');
  env.width=512; env.height=256;
  const ctx=env.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,256);
  gradient.addColorStop(0,'#7ea4ca');
  gradient.addColorStop(.49,'#e3eeff');
  gradient.addColorStop(.5,'#544d47');
  gradient.addColorStop(1,'#eee1ce');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,512,256);
  for(let i=0;i<12;i++){
    ctx.fillStyle=i%3?'#ffffff':'#303842';
    ctx.fillRect(i*43,65,32,96);
  }
  scene.environment=new T.CanvasTexture(env);
  scene.environment.mapping=T.EquirectangularReflectionMapping;
  scene.environment.colorSpace=T.SRGBColorSpace;

  function mesh(geometry,material){
    const item=new T.Mesh(geometry,material);
    item.castShadow=item.receiveShadow=material!==glass;
    scene.add(item);
    return item;
  }
  function bar(a,b,r,material=finish){
    const axis=b.clone().sub(a);
    const rod=mesh(new T.CylinderGeometry(r,r,axis.length(),20),material);
    rod.position.lerpVectors(a,b,.5);
    rod.quaternion.setFromUnitVectors(new V(0,1,0),axis.normalize());
  }
  // Station along the flight, elevation above the pitch line and depth into the tread.
  const length=flat?3.75:3.1, rise=flat?0:1.68, depth=flat?1.48:1.12;
  function point(t,h=0,d=0){
    const y=rise*(t-.5)+h-.48;
    if(!curved)return new V((t-.5)*length,y,depth/2-d);
    const angle=(t-.5)*1.68;
    return new V((2.44-d)*Math.sin(angle),y,(2.44-d)*Math.cos(angle)-1.54);
  }
  function tread(a,b,h,thick,material){
    const shape=new T.Shape();
    for(const [t,d] of [[a,0],[b,0],[b,depth],[a,depth]]){
      const p=point(t,0,d);
      if(t===a && !d)shape.moveTo(p.x,-p.z);
      else shape.lineTo(p.x,-p.z);
    }
    const block=mesh(new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false}),material);
    block.rotation.x=-Math.PI/2;
    block.position.y=h-thick;
  }
  const steps=flat?1:10;
  for(let i=0;i<steps;i++){
    const a=i/steps,b=(i+1)/steps,h=point(b).y;
    tread(a,b,h-.035,flat ? .23:.32,base);
    tread(a-.002,b,h,.035,stone);
  }
  function rail(path,r){
    const pts=Array.from({length:41},(_,i)=>path(i/40));
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),64,r,14,false),finish);
  }
  if(steel){
    for(const t of [.04,.35,.65,.96]){
      bar(point(t,0,.08),point(t,1.1,.08),.027);
      const floor=rise*(Math.ceil(t*steps)/steps-t);
      bar(point(t,floor,.08),point(t,floor+.025,.08),.065);
    }
    for(const h of [.32,.51,.7,.89,1.1])rail(t=>point(t,h,.08),h===1.1 ? .038:.014);
  }else{
    const panels=curved?5:flat||clearStairs?4:3;
    const bottom=terrace ? .015:-.175;
    for(let i=0;i<panels;i++){
      const a=i/panels+.002,b=(i+1)/panels-.002;
      const vertices=[],indices=[];
      const parts=curved?12:1;
      for(let j=0;j<=parts;j++){
        const t=a+(b-a)*j/parts,k=j*2;
        for(const h of [bottom,1.04])vertices.push(...point(t,h,-.025).toArray());
        if(j)indices.push(k-2,k,k+1,k-2,k+1,k-1);
      }
      const pane=new T.BufferGeometry();
      pane.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      pane.setIndex(indices);
      pane.computeVertexNormals();
      mesh(pane,glass);
      for(const t of [a,b]){
        bar(point(t,bottom,-.025),point(t,1.04,-.025),.004,surface(0x58777a));
        if(!terrace){
          const pin=t+(t===a ? .034:-.034);
          if(clearStairs){
            for(const h of [-.025,-.118])
              bar(point(pin,h,-.066),point(pin,h,.02),.029,fixing);
          }else bar(point(pin,-.065,-.062),point(pin,-.065,.02),.033,fixing);
        }
      }
    }
    if(terrace)mesh(new T.BoxGeometry(length,.12,.105),finish).position.copy(point(.5,.045,0));
    if(tintedStairs){
      const cap=mesh(new T.BoxGeometry(Math.hypot(length,rise),.065,.075),finish);
      cap.position.copy(point(.5,1.04,-.025));
      cap.rotation.z=Math.atan2(rise,length);
    }else if(clearStairs){
      bar(point(0,1.04,-.025),point(1,1.04,-.025),.006,surface(0x58777a));
    }else rail(t=>point(t,1.04,-.025),curved ? .045:.015);
  }
  const shadow=mesh(new T.PlaneGeometry(14,14),new T.ShadowMaterial({opacity:.13}));
  shadow.castShadow=false;
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=point(0,-.34).y;
  const orbit=get('orbit');
  let zoom=false;
  function draw(){
    const angle=Number(orbit.value)*Math.PI/180;
    const radius=(flat?5.7:6.65)*Math.max(1,1.36/camera.aspect);
    camera.position.set(radius*Math.sin(angle),radius*(.4),radius*Math.cos(angle));
    camera.lookAt(0,-.07,0);
    camera.zoom=zoom?1.38:1;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function resize(){
    camera.aspect=stage.clientWidth/stage.clientHeight;
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    draw();
  }
  function update(){
    get('zoom').textContent=zoom?'Zoom out':'Zoom in';
    finish.color.setHex((curved?[0x824322,0xc39966,0x452719]:[0xc8cacc,0x414751,0x131619])[get('finish').selectedIndex]);
    if(!steel){
      const [color,opacity,rough]=[[0x8cbcc7,.23,.07],[0x15212e,.78,.09],[0xd6e5e6,.92,.85]][get('glazing').selectedIndex];
      glass.color.setHex(color);
      glass.opacity=opacity;
      glass.roughness=rough;
    }
    draw();
  }
  get('finish').onchange=update;
  if(!steel)get('glazing').onchange=update;
  get('zoom').onclick = () => { zoom = !zoom; update(); };
  get('reset').onclick = () => { orbit.value = orbit.defaultValue; zoom = false; update(); };
  orbit.oninput = draw;
  let origin, angle;
  canvas.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    origin = event.clientX;
    angle = Number(orbit.value);
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (!canvas.hasPointerCapture(event.pointerId)) return;
    const degrees = angle-(event.clientX-origin)*240/stage.clientWidth;
    orbit.value = ((degrees+180)%360+360)%360-180;
    draw();
  };
  resize(); update();
  new ResizeObserver(resize).observe(stage);
  stage.dataset.ready = 'true';
  controls.forEach(control => control.disabled = false);
  status.textContent = 'Drag to rotate. Materials and dimensions are illustrative.';
}

function showFallback(card) {
  card.querySelector('.scene-viewport').dataset.ready = 'false';
  card.querySelector('[role=status]').textContent = '3D unavailable. View the installation photos below.';
  card.querySelectorAll('.sky-view button, .sky-view input, .sky-options select').forEach(control => control.disabled = true);
}

const loader = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    loader.unobserve(entry.target);
    start(entry.target).catch(error => {
      console.warn(error);
      showFallback(entry.target);
    });
  }
}, {rootMargin:'180px'});
document.querySelectorAll('.sky-study').forEach(card => loader.observe(card));

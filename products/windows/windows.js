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
  const finish=new T.MeshStandardMaterial({metalness:.65,roughness:.28});
  const glass = new T.MeshPhysicalMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.08,metalness:.28,clearcoat:.7});
  // Studio reflections for the aluminum and glazing.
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

  const stone = new T.MeshStandardMaterial({color:0xe6dacc});
  const rubber = new T.MeshStandardMaterial({color:0x15191d});
  const chrome = new T.MeshStandardMaterial({color:0xc6c9c9,metalness:.85,roughness:.25});
  const cube = new T.BoxGeometry();
  function box(parent,mat,x,y,z,w,h,d){
    const part=mesh(cube,mat);
    parent.add(part);
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
  }
  // Local coordinates put the room behind the glazing.
  function elevation(width,height,columns,rows,x=0,z=0,turn=0){
    const wall=new T.Group();
    wall.position.set(x,0,z);
    wall.rotation.y=turn;
    scene.add(wall);
    const xs=[0,...columns,1].map(f=>(f-.5)*width);
    const ys=[0,...rows,1].map(f=>(f-.5)*height);
    for(const u of xs) box(wall,finish,u,0,0,.056,height,.13);
    for(const v of ys) box(wall,finish,0,v,0,width+.056,.056,.135);
    for(let i=1;i<xs.length;i++){
      for(let j=1;j<ys.length;j++){
        const cx=(xs[i]+xs[i-1])/2,cy=(ys[j]+ys[j-1])/2;
        const w=xs[i]-xs[i-1]-.056,h=ys[j]-ys[j-1]-.056;
        box(wall,glass,cx,cy,0,w,h,.018);
        for(const sign of [-1,1]){
          box(wall,rubber,cx+sign*w/2,cy,0,.018,h,.058);
          box(wall,rubber,cx,cy+sign*h/2,0,w,.018,.058);
        }
      }
    }
    return wall;
  }
  let floor;
  if(kind==='facade'){
    elevation(4.4,2.8,[.16,.33,.5,.67,.84],[.45,.55]);
    box(scene,finish,0,0,0,4.4,.26,.09);
    for(const y of [-1.48,1.48]) box(scene,stone,0,y,-.23,4.65,.12,.85);
    floor=-1.54;
  }else if(kind==='terrace'){
    elevation(3,2.3,[.33,.67],[.8],-.75,1);
    elevation(2,2.3,[.5],[.8],.75,0,Math.PI/2);
    for(const y of [-1.25,1.25]) box(scene,stone,-.62,y,0,3.65,.14,2.55);
    floor=-1.32;
  }else if(kind==='garden'){
    const wall=elevation(4,2.1,[1/3,2/3],[]);
    for(const sign of [-1,1]){
      box(wall,finish,0,sign*1.05,.035,4,.085,.21);
      box(wall,chrome,sign*.67,0,.115,.03,.31,.04);
      for(const y of [-.13,.13]) box(wall,chrome,sign*.67,y,.08,.03,.03,.07);
    }
    box(scene,stone,0,-1.15,0,4.25,.11,.5);
    floor=-1.205;
  }else{
    elevation(3.25,2.65,[.18,.82],[.78]);
    for(const sign of [-1,1]){
      box(scene,stone,sign*1.73,0,0,.15,2.72,.36);
      box(scene,stone,0,sign*1.43,0,3.61,.14,.42);
    }
    floor=-1.5;
  }
  const shadow=mesh(new T.PlaneGeometry(14,14),new T.ShadowMaterial({opacity:.13}));
  shadow.castShadow=false;
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=floor;
  const orbit=get('orbit');
  let zoom=false;
  function draw(){
    const angle=Number(orbit.value)*Math.PI/180;
    const radius=(kind==='garden'?5.35:6.55)*Math.max(1,1.36/camera.aspect);
    camera.position.set(radius*Math.sin(angle),radius*.19,radius*Math.cos(angle));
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
    finish.color.setHex([0xc8cacc,0x414751,0x131619][get('finish').selectedIndex]);
    {
      const [color,opacity,rough]=[[0x8cbcc7,.23,.07],[0x214665,.83,.09],[0xd6e5e6,.92,.85]][get('glazing').selectedIndex];
      glass.color.setHex(color);
      glass.opacity=opacity;
      glass.roughness=rough;
    }
    draw();
  }
  get('finish').onchange=update;
  get('glazing').onchange=update;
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

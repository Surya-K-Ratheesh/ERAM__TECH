import {loadThree, activatePreview} from '/scene-runtime.js';
async function start(card,build) {
  const stage = card.querySelector('.scene-viewport');
  const status = card.querySelector('.sky-options p');
  const controls = card.querySelectorAll('[data-control]');
  const get = name => card.querySelector(`[data-control="${name}"]`);
  const fallback = () => showFallback(card);
  const T = await loadThree();
  const renderer = new T.WebGLRenderer({alpha:true, antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  stage.append(canvas);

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
  const glass = new T.MeshPhysicalMaterial({color:0x26415b,opacity:.8,transparent:true,side:T.DoubleSide,depthWrite:false,roughness:.08,metalness:.28,clearcoat:.7});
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
  // Keep grain aligned with the long axis of each board.
  const surface=document.createElement('canvas');
  surface.width=256;
  surface.height=512;
  const brush=surface.getContext('2d');
  brush.fillStyle='#f5ebdf';
  brush.fillRect(0,0,256,512);
  let seed=83;
  function random(){
    seed=seed*16807%2147483647;
    return seed/2147483647;
  }
  for(let i=0;i<980;i++){
    const x=random()*256, y=random()*720-360;
    brush.strokeStyle='rgba(65,30,12,'+random()*.16+')';
    brush.lineWidth=.4+random()*1.8;
    brush.beginPath();
    brush.moveTo(x,y);
    brush.bezierCurveTo(x+5,y+100,x-4,y+250,x,y+400);
    brush.stroke();
  }
  const grain=new T.CanvasTexture(surface);
  grain.colorSpace=T.SRGBColorSpace;
  grain.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const panels=new T.MeshStandardMaterial({roughness:.43});
  const cube=new T.BoxGeometry();
  function box(material,x,y,z,w,h,d){
    const part=mesh(cube,material);
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    return part;
  }
  const model=build({T,scene,kind,box,mesh,panels,finish,stone,rubber,glass,card,draw});
  const shadow=mesh(new T.PlaneGeometry(14,14),new T.ShadowMaterial({opacity:.13}));
  shadow.castShadow=false;
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=model.floor;
  shadow.visible=model.shadow!==false;
  const orbit=get('orbit');
  let zoom=false;
  function draw(){
    const angle=Number(orbit.value)*Math.PI/180;
    const radius=model.radius*Math.max(1,1.36/camera.aspect);
    const centerZ = model.centerZ ?? 0;
    camera.position.set(radius*Math.sin(angle),radius*(model.elevation ?? .14),centerZ+radius*Math.cos(angle));
    camera.lookAt(0,model.target ?? -.07,centerZ);
    camera.zoom=zoom?1.38:1;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function resize(){
    if (!stage.clientWidth || !stage.clientHeight) return;
    camera.aspect=stage.clientWidth/stage.clientHeight;
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    draw();
  }
  function update(){
    get('zoom').textContent=zoom?'Zoom out':'Zoom in';
    finish.color.setHex([0xc8cacc,0x414751,0x131619][get('finish').selectedIndex]);
    const index=get('panel').selectedIndex;
    const metallic = model.metalPalette || index===2;
    panels.color.setHex((model.metalPalette ?? [0x995538,0xdba16b,0x363e48])[index]);
    panels.map=metallic?null:grain;
    panels.metalness=metallic ? .45 : .08;
    panels.needsUpdate=true;
    draw();
  }
  get('finish').onchange=update;
  get('panel').onchange=update;
  get('zoom').onclick = () => { zoom = !zoom; update(); };
  get('reset').onclick = () => { orbit.value = orbit.defaultValue; zoom = false; model.reset?.(); update(); };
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
  activatePreview(canvas, controls, fallback, resize, stage, status, 'Drag to rotate. Materials and dimensions are illustrative.');
}

function showFallback(card) {
  card.querySelector('.scene-viewport').dataset.ready = 'false';
  card.querySelector('[role=status]').textContent = '3D unavailable. View the installation photos below.';
  card.querySelectorAll('[data-control]').forEach(control => control.disabled = true);
}

export function mountStudies(build){
const loader = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    loader.unobserve(entry.target);
    start(entry.target,build).catch(error => {
      console.warn(error);
      showFallback(entry.target);
    });
  }
}, {rootMargin:'180px'});
document.querySelectorAll('.sky-study').forEach(card => loader.observe(card));

}

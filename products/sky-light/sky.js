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
  const lamp = new T.PointLight(0xffbe78,0,10);
  lamp.position.set(0,-2.5,0);
  scene.add(light,sun,lamp);

  // The same sky lights the glass from above and fills the interior view.
  function paintSky(night) {
    const panorama = document.createElement('canvas');
    panorama.width = 1024;
    panorama.height = 512;
    const ctx = panorama.getContext('2d');
    const sky = new T.CanvasTexture(panorama);
    sky.mapping = T.EquirectangularReflectionMapping;
    sky.colorSpace = T.SRGBColorSpace;
    const gradient = ctx.createLinearGradient(0,0,0,512);
    gradient.addColorStop(0,night?'#06102c':'#398fe0');
    gradient.addColorStop(.5,night?'#34496b':'#e7f6ff');
    gradient.addColorStop(1,night?'#19171e':'#bbb5a8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,1024,512);
    if (night) {
      ctx.fillStyle = '#f7faff';
      for (let i=1;i<600;i++) ctx.fillRect(Math.random()*1024,Math.random()*240,1,1);
    }
    sky.needsUpdate = true;
    return sky;
  }
  const skies = [paintSky(false),paintSky(true)];
  let sky = skies[0];
  scene.environment = sky;
  const surface = (color, metalness=0, roughness=.85) => new T.MeshStandardMaterial({color,metalness,roughness});
  const frame = surface(0x343c47,.63,.28);
  const seal = surface(0x111923);
  const plaster = surface(0xf4eee2);
  const tile = surface(0xd4cabc);
  const joint = surface(0xb8b0a5);
  const glass = new T.MeshPhysicalMaterial({
    color:0x4791b1,transparent:true,opacity:.53,metalness:.35,
    roughness:.06,clearcoat:.65,side:T.DoubleSide,depthWrite:false
  });
  const room = new T.Group();
  const roof = new T.Group();
  scene.add(room,roof);
  function box(w,h,d,x,y,z,material,parent=scene) {
    const part = new T.Mesh(new T.BoxGeometry(w,h,d),material);
    part.position.set(x,y,z);
    part.castShadow = part.receiveShadow = material !== glass;
    parent.add(part);
    return part;
  }
  // Open rings leave a continuous light well between the roof and ceiling.
  function ring(width,depth,edge,y,height,material,parent) {
    for (const sign of [-1,1]) {
      box(width+edge*2,height,edge,0,y,sign*(depth+edge)/2,material,parent);
      box(edge,height,depth,sign*(width+edge)/2,y,0,material,parent);
    }
  }
  const dimensions = {
    grid: [6,4,7,4], linear: [6,1.45,5,1], circular: [4.4,4.4,4,4],
    corner: [5.6,4,4,3], single: [3.5,3.5,1,1], rectangular: [4.8,3.1,3,1]
  };
  const [width,depth,columns,rows] = dimensions[card.id];
  const circular = card.id === 'circular';
  const corner = card.id === 'corner';
  const halfW = width/2, halfD = depth/2;
  const cellW = width/columns, cellD = depth/rows;

  // Extrude a continuous surround with the same opening on both sides of the roof.
  function slab(outerW,outerD,base,height,material,parent) {
    const shape = new T.Shape();
    shape.moveTo(-outerW/2,-outerD/2);
    shape.lineTo(outerW/2,-outerD/2);
    shape.lineTo(outerW/2,outerD/2);
    shape.lineTo(-outerW/2,outerD/2);
    shape.closePath();
    const hole = new T.Path();
    const x = halfW, z = halfD;
    if (circular) {
      hole.absarc(0,0,x,0,Math.PI*2,true);
    } else {
      hole.moveTo(-x,z);
      hole.lineTo(x,z);
      hole.lineTo(x,corner ? halfD-cellD : -z);
      if (corner) {
        hole.lineTo(-halfW+cellW,halfD-cellD);
        hole.lineTo(-halfW+cellW,-z);
      }
      hole.lineTo(-x,-z);
      hole.closePath();
    }
    shape.holes.push(hole);
    const mesh = new T.Mesh(new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:64}),material);
    mesh.rotation.x = -Math.PI/2;
    mesh.position.y = base;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  }
  slab(width+1.8,depth+1.8,-.68,.26,tile,roof);
  slab(8.3,6.3,-.8,.38,plaster,room);
  const curb = card.id === 'single' ? plaster : frame;
  if (circular) {
    const border = new T.Shape();
    border.absarc(0,0,halfW+.2,0,Math.PI*2,false);
    const opening = new T.Path();
    opening.absarc(0,0,halfW,0,Math.PI*2,true);
    border.holes.push(opening);
    const rim = new T.Mesh(new T.ExtrudeGeometry(border,{depth:.45,bevelEnabled:false,curveSegments:64}),frame);
    rim.rotation.x = -Math.PI/2;
    rim.position.y = -.42;
    scene.add(rim);
    const disc = new T.Mesh(new T.CircleGeometry(halfW,128),glass);
    disc.rotation.x = -Math.PI/2;
    disc.position.y = .024;
    scene.add(disc);
    for (const offset of [-cellW,0,cellW]) {
      const chord = 2*Math.sqrt(halfW*halfW-offset*offset);
      box(chord,.13,.058,0,-.05,offset,frame);
      box(.058,.12,chord,offset,-.05,0,frame);
    }
  } else {
    if (corner) {
      const elbow = -halfW+cellW;
      const bend = -halfD+cellD;
      box(width+.36,.42,.18,0,-.21,-halfD-.09,frame);
      box(.18,.42,depth+.18,-halfW-.09,-.21,.09,frame);
      box(.18,.42,cellD+.18,halfW+.09,-.21,-halfD+cellD/2+.09,frame);
      box(width-cellW,.42,.18,cellW/2,-.21,bend+.09,frame);
      box(.18,.42,depth-cellD,elbow+.09,-.21,cellD/2,frame);
      box(cellW+.18,.42,.18,-halfW+cellW/2+.09,-.21,halfD+.09,frame);
      const diagonal = box(Math.hypot(cellW,cellD),.12,.06,-halfW+cellW/2,-.05,-halfD+cellD/2,frame);
      diagonal.rotation.y = -Math.atan2(cellD,cellW);
    } else {
      ring(width,depth,.24,-.21,.42,curb);
      ring(width,depth,.07,.012,.04,card.id === 'single' ? frame : seal);
    }
    for (let i=0;i<columns;i++) {
      for (let j=0;j<rows;j++) {
        if (corner && i>0 && j>0) continue;
        box(cellW-.016,.025,cellD-.016,(i+.5)*cellW-halfW,.022,(j+.5)*cellD-halfD,glass);
      }
    }
    for (let i=0;i<=columns;i++) {
      const x = i*cellW-halfW;
      const span = corner && i>1 ? cellD : depth;
      box(.057,.115,span,x,-.052,(span-depth)/2,frame);
      box(.018,.015,span,x,.032,(span-depth)/2,seal);
    }
    for (let j=0;j<=rows;j++) {
      const z = j*cellD-halfD;
      const span = corner && j>1 ? cellW : width;
      box(span,.15,.065,(span-width)/2,-.072,z,frame);
      box(span,.015,.018,(span-width)/2,.032,z,seal);
    }
  }
  if (card.id === 'grid') {
    for (const sign of [-1,1]) {
      box(.135,.22,4,sign*1.29,-.45,0,plaster);
      box(.007,.004,5.8,sign*2.5,-.418,0,joint,roof);
      box(7.8,.004,.007,0,-.418,sign*1.5,joint,roof);
    }
  }
  ring(8,6,.12,-2.7,3.9,plaster,room);
  box(8,.1,6,0,-4.65,0,tile,room);
  const shade = new T.Mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.14}));
  shade.rotation.x = -Math.PI/2;
  shade.position.y = -.72;
  shade.receiveShadow = true;
  roof.add(shade);

  let opacity = .53;
  let inside = false, night = false, zoom = false;
  const orbit = get('orbit');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let transitionZoom = 1;
  function draw() {
    const theta = T.MathUtils.degToRad(Number(orbit.value));
    const aspect = stage.clientWidth/stage.clientHeight;
    const radius = inside ? 2.15 : 1.2 * Math.hypot(width+1.8,depth+1.8) / Math.min(1,aspect/1.32);
    camera.aspect = aspect;
    camera.fov = inside ? 94 : 35;
    camera.zoom = (zoom ? 1.48 : 1) * transitionZoom;
    camera.position.set(Math.sin(theta)*radius,inside?-4.22:radius*.83,Math.cos(theta)*radius);
    camera.lookAt(inside && corner ? -.75 : 0,inside?-.1:-.24,inside && corner ? -.65 : 0);
    camera.updateProjectionMatrix();
    scene.background = inside ? sky : null;
    scene.environmentIntensity = night ? .16 : .48;
    glass.opacity = opacity * (inside && get('glazing').value !== 'Frosted' ? .55 : 1);
    room.visible = inside;
    roof.visible = !inside;
    stage.style.background = night ? 'radial-gradient(#354461,#111c31)' : '';
    renderer.render(scene,camera);
  }
  function resize() {
    renderer.setSize(stage.clientWidth,stage.clientHeight,false);
    draw();
  }
  function update() {
    get('inside').setAttribute('aria-pressed',inside);
    get('outside').setAttribute('aria-pressed',!inside);
    get('zoom').textContent = zoom ? 'Zoom out' : 'Zoom in';
    get('night').setAttribute('aria-pressed',night);
    get('night').textContent = night ? 'Day view' : 'Night view';
    draw();
  }
  let animation;
  function switchView(next) {
    cancelAnimationFrame(animation);
    zoom = false;
    const start = performance.now();
    function step(time) {
      const progress = reduced.matches ? 1 : T.MathUtils.smoothstep(time-start,0,650);
      const blend = Math.sin(progress*Math.PI);
      transitionZoom = 1 + blend*.48;
      canvas.style.opacity = String(1-blend*blend);
      if (progress >= .5) inside = next;
      update();
      if (progress < 1) animation = requestAnimationFrame(step);
    }
    step(start);
  }
  get('inside').onclick = () => switchView(true);
  get('outside').onclick = () => switchView(false);
  get('night').onclick = () => {
    night = !night;
    sky = skies[Number(night)];
    scene.environment = sky;
    light.intensity = night ? .34 : 1.55;
    sun.intensity = night ? .16 : 2.1;
    lamp.intensity = night ? 9 : 0;
    update();
  };
  get('finish').onchange = event => {
    frame.color.setHex([0x343c47,0x101319,0xbfc6ca][event.target.selectedIndex]);
    draw();
  };
  get('glazing').onchange = event => {
    const [color,density,roughness] = [
      [0x4791b1,.53,.06],[0xd5eef5,.16,.04],[0x172435,.76,.12],[0xdce9e9,.94,.92]
    ][event.target.selectedIndex];
    glass.color.setHex(color);
    opacity = density;
    glass.roughness = roughness;
    draw();
  };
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
  resize();
  new ResizeObserver(resize).observe(stage);
  stage.dataset.ready = 'true';
  controls.forEach(control => control.disabled = false);
  status.textContent = 'Drag to rotate. Glass and frame finishes are illustrative.';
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

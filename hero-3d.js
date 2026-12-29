import {loadThree, recoverCanvas} from '/scene-runtime.js';
// The catalogue needs just one GPU context and one reflection map.
let sharedRenderer, reflections;
const catalogue = document.querySelectorAll('.atelier-display').length > 1;
function environmentFor(THREE, renderer) {
  if (reflections) return reflections;
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0xe6ede8);
  const softbox = new THREE.Mesh(new THREE.BoxGeometry(6, 10, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  softbox.position.set(-5, 4, 3);
  studio.add(softbox);
  const darkbox = new THREE.Mesh(new THREE.BoxGeometry(5, 8, 1), new THREE.MeshBasicMaterial({ color: 0x56685e }));
  darkbox.position.set(5, 1, -3);
  studio.add(darkbox);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, 0.1);
  pmrem.dispose();
  softbox.geometry.dispose(); softbox.material.dispose();
  darkbox.geometry.dispose(); darkbox.material.dispose();
  return reflections = environment.texture;
}
for (const display of document.querySelectorAll('.atelier-display')) {
  const viewport = display.querySelector('[data-scene]');
  const finishButtons = [...display.querySelectorAll('[data-finish]')];
  const doorButton = display.querySelector('[data-door]');
  const resetButton = display.querySelector('[data-reset-view]');
  const rotation = display.querySelector('[data-rotation]');
  const status = display.querySelector('[data-scene-status]');

  async function start() {
    const THREE = await loadThree();
    const hinged = display.closest(".hinged-catalogue");
    const renderer = sharedRenderer ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.setClearColor(0xf2f4ee, 0);
    const canvas = catalogue ? document.createElement('canvas') : renderer.domElement;
    const output = catalogue && canvas.getContext('2d');
    canvas.setAttribute('aria-hidden', 'true');
    viewport.append(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    const lookAt = new THREE.Vector3(0, 1.65, 0);
    scene.add(new THREE.HemisphereLight(0xf8ffff, 0xc6bba0, 1.7));
    const sun = new THREE.DirectionalLight(0xfff2db, 3);
    sun.position.set(-3, 8, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 25 });
    sun.shadow.normalBias = 0.025;
    sun.shadow.bias = -0.0002;
    scene.add(sun);

    scene.environment = environmentFor(THREE, renderer);

    const metal = new THREE.MeshStandardMaterial({ color: 0x303944, metalness: 0.88, roughness: 0.27 });
    const doorSkin = new THREE.MeshStandardMaterial({ color: 0x414345, metalness: 0.25, roughness: 0.57 });
    const recess = new THREE.MeshStandardMaterial({ color: 0x10171e, metalness: 0.25, roughness: 0.65 });
    const stone = new THREE.MeshStandardMaterial({ color: 0xe7e2d5, roughness: 0.94 });
    const plinth = new THREE.MeshStandardMaterial({ color: 0xe1e1d5, roughness: 0.87 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xb5d5ce, metalness: 0.05, roughness: 0.07, transparent: true, opacity: 0.33, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.5 });
    const model = new THREE.Group();
    scene.add(model);
    function box(w, h, d, x, y, z, material, parent = model) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      mesh.castShadow = material !== glass;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.13 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    scene.add(ground);
    box(4.8, 0.17, 3.1, 0, 0, 0, plinth);
    box(3.5, 0.12, 0.55, 0.15, -0.055, 1.77, stone);
    box(0.95, 3.5, 0.4, -1.64, 1.83, -0.25, stone);
    box(3.85, 0.26, 0.72, -0.15, 3.69, -0.17, stone);
    // Fine joints keep the solid wall architectural rather than a blank block.
    const joint = new THREE.MeshStandardMaterial({ color: 0xbdbbad, roughness: 1 });
    [0.94, 1.8, 2.66].forEach(y => box(0.954, 0.012, 0.407, -1.64, y, -0.25, joint));
    for (let i = 0; i < 6; i++) box(0.09, 3.5, 0.4, 0.9 + i * 0.17, 1.83, -0.25, metal);
    const hinge = new THREE.Group();
    let swing = hinge;
    const product = viewport.dataset.product;
    let entrance;
    if (product) {
      const modules = { wood: 'door', graphite: 'graphite', flush: 'panels', twin: 'panels', glass: 'glass', mirror: 'mirror', champagne: 'champagne', diagonal: 'diagonal' };
      const { buildEntrance } = await import(`./products/doors/${hinged ? 'hinged' : modules[product]}.js?v=grid11`);
      entrance = await buildEntrance(THREE, model, hinge, box, requestRender, display);
      if (display.closest('[data-pivot-doors]')) {
        // Measure the moving panel alone, in its closed, unscaled coordinates.
        const support = hinge.parent;
        const closedPosition = hinge.position.clone();
        hinge.removeFromParent();
        hinge.position.set(0, 0, 0);
        const bounds = new THREE.Box3().setFromObject(hinge);
        const axis = bounds.getCenter(new THREE.Vector3());
        axis.x = THREE.MathUtils.lerp(bounds.min.x, bounds.max.x, product === 'mirror' ? .18 : .82);
        axis.y = 0;
        const pivot = new THREE.Group();
        pivot.position.copy(closedPosition).add(axis);
        support.add(pivot);
        swing = new THREE.Group();
        pivot.add(swing);
        swing.add(hinge);
        hinge.position.copy(axis).negate();
        // Apply variant width before rotation so wider leaves stay rigid as they turn.
        function fitLeaf() {
          const widthScale = Math.abs(support.scale.x);
          pivot.scale.x = 1 / widthScale;
          swing.scale.x = widthScale;
        }
        fitLeaf();
        display.querySelector('[data-glass]')?.addEventListener('change', fitLeaf);
      }
    } else {
      // Match the completed assembly in manufacturing.js in frame-local coordinates.
      const frame = new THREE.Group();
      frame.position.set(-.15,1.825,.05);
      model.add(frame);
      for (const sign of [-1,1]) {
        box(.084,3.42,.16,sign*.972,0,0,doorSkin,frame);
        box(1.86,.08,.16,0,sign*1.67,0,doorSkin,frame);
      }
      box(.037,3.26,.146,.692,0,0,doorSkin,frame);
      box(1.6,.32,.134,-.13,1.46,0,doorSkin,frame);
      box(.29,.29,.141,-.46,1.46,0,recess,frame);
      box(1.6,.024,.134,-.13,1.288,-.014,metal,frame);
      const pane = new THREE.MeshPhysicalMaterial({color:0x09182b,metalness:.42,roughness:.09,transparent:true,opacity:.97});
      entrance = {glassMaterial:pane,glassMode:'Reflective'};
      box(.218,3.25,.04,.82,0,0,pane,frame).castShadow = false;

      const pivotX = .39;
      frame.add(hinge);
      hinge.position.x = pivotX;
      const leaf = new THREE.Group();
      leaf.position.x = -pivotX;
      hinge.add(leaf);
      box(.32,2.89,.134,-.765,-.17,0,doorSkin,leaf);
      box(.985,2.89,.134,.177,-.17,0,doorSkin,leaf);
      box(.29,2.89,.026,-.46,-.17,-.052,recess,leaf);
      for (const y of [-1.46,1.13]) box(.29,.29,.141,-.46,y,0,recess,leaf);
      for (const x of [-.59,-.33]) box(.029,2.4,.145,x,-.16,0,recess,leaf);
      box(.232,2.32,.014,-.46,-.16,-.034,new THREE.MeshStandardMaterial({color:0x060504}),leaf);
      box(.075,.08,.018,-.866,-.4,.075,recess,leaf);
      const brass = new THREE.MeshStandardMaterial({color:0xc39a56,metalness:.55,roughness:.32});
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(.021,.021,.014,24),brass);
      lock.rotation.x = Math.PI/2;
      lock.position.set(-.866,-.4,.087);
      leaf.add(lock);
      box(.005,.028,.003,-.866,-.4,.095,recess,leaf);
    }
    // Collect only entrance panes before adding the surrounding architecture.
    const panes = [];
    if (entrance.glassMaterial) model.traverse(mesh => {
      if (mesh.isMesh && mesh.material === entrance.glassMaterial) panes.push(mesh);
    });
    // A return of glazing makes the model legible in three dimensions.
    box(0.065, 3.22, 0.065, 1.93, 1.77, -1.18, metal);
    box(0.065, 3.22, 0.065, 1.93, 1.77, 0.4, metal);
    box(0.065, 0.065, 1.64, 1.93, 3.36, -0.39, metal);
    box(0.065, 0.065, 1.64, 1.93, 0.18, -0.39, metal);
    box(0.025, 3.1, 1.5, 1.93, 1.77, -0.39, glass);

    // Render on demand: animations settle and stop instead of running an idle loop.
    let angle = 21, targetAngle = 21, door = 0, targetDoor = 0;
    let frame = 0, visible = true, zoomed = false;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function render() {
      frame = 0;
      if (renderer.getContext().isContextLost() || !visible || document.hidden || !viewport.clientWidth || !viewport.clientHeight) return;
      angle += (targetAngle - angle) * (reduced.matches ? 1 : 0.17);
      door += (targetDoor - door) * (reduced.matches ? 1 : 0.14);
      const theta = THREE.MathUtils.degToRad(angle);
      const distance = zoomed ? 5.8 : (viewport.clientWidth < 380 ? 10.3 : 9.7);
      camera.position.set(Math.sin(theta) * distance, zoomed ? 2.7 : 4.8, Math.cos(theta) * distance);
      camera.lookAt(lookAt);
      if (Math.abs(targetDoor - door) < .002) door = targetDoor;
      swing.rotation.y = door;
      entrance?.setSwing?.(door);
      if (output && (renderer.domElement.width !== canvas.width || renderer.domElement.height !== canvas.height)) {
        renderer.setSize(viewport.clientWidth, viewport.clientHeight, false);
      }
      renderer.render(scene, camera);
      if (output) {
        output.globalCompositeOperation = 'copy';
        output.drawImage(renderer.domElement, 0, 0);
      }
      if (viewport.dataset.ready !== 'true') {
        viewport.dataset.ready = 'true';
        status.textContent = 'Concept visualization. Finishes and details are illustrative.';
      }
      if (Math.abs(targetAngle - angle) > 0.02 || Math.abs(targetDoor - door) > 0.002) requestRender();
    }
    function requestRender() { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render); }
    const resize = new ResizeObserver(() => {
      const width = viewport.clientWidth, height = viewport.clientHeight;
      if (!width || !height) return;
      if (output) {
        canvas.width = width * renderer.getPixelRatio();
        canvas.height = height * renderer.getPixelRatio();
      } else renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      requestRender();
    });
    resize.observe(viewport);
    if (panes.length) {
      const label = document.createElement('label');
      label.className = 'finish-heading glass-mode';
      label.textContent = 'Glass';
      const select = document.createElement('select');
      const modes = {
        Transparent: new THREE.MeshPhysicalMaterial({color:0x82b8ce, roughness:.06, transparent:true, opacity:.24, depthWrite:false}),
        Opaque: new THREE.MeshStandardMaterial({color:0x263647, roughness:.32, metalness:.38}),
        Frosted: new THREE.MeshStandardMaterial({color:0xb5c9c5, roughness:.88, transparent:true, opacity:.88, depthWrite:false})
      };
      modes.Reflective = entrance.glassMaterial;
      if (product === 'diagonal') {
        for (const material of Object.values(modes)) material.side = THREE.DoubleSide;
      }
      for (const mode of Object.keys(modes)) select.add(new Option(mode, mode));
      select.value = entrance.glassMode || 'Reflective';
      label.append(select);
      display.querySelector('.finish-bar').append(label);
      function updateGlass() {
        for (const pane of panes) {
          pane.material = modes[select.value];
          pane.castShadow = select.value === 'Opaque';
        }
        requestRender();
      }
      select.onchange = updateGlass;
      updateGlass();
      const layout = display.querySelector('[data-glass]');
      if (layout) {
        const sync = () => { select.disabled = !panes.some(pane => pane.parent.visible); };
        layout.addEventListener('change', sync);
        sync();
      }
    }
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) requestRender(); }, {rootMargin:'80px'}).observe(viewport);
    document.addEventListener('visibilitychange', requestRender);
    const finishes = { silver: [0xa9b6ad, 'Brushed silver', 0xb6bebc], graphite: [0x303944, 'Graphite', 0x414345], champagne: [0xb49a70, 'Champagne', 0xbfa983] };
    finishButtons.forEach(button => {
      button.disabled = false;
      button.addEventListener('click', () => {
        const finish = button.dataset.finish;
        const name = product ? finish[0].toUpperCase() + finish.slice(1) : finishes[finish][1];
        if (product) entrance.setFinish(button.dataset.finish);
        else {
          const [color, , panelColor] = finishes[button.dataset.finish];
          metal.color.setHex(color);
          doorSkin.color.setHex(panelColor);
        }
        finishButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
        display.querySelector('[data-finish-name]').textContent = name;
        viewport.dataset.finish = button.dataset.finish;
        requestRender();
      });
    });
    doorButton.disabled = resetButton.disabled = rotation.disabled = false;
    doorButton.addEventListener('click', () => {
      const open = doorButton.getAttribute('aria-pressed') !== 'true';
      doorButton.setAttribute('aria-pressed', String(open));
      doorButton.textContent = open ? 'Close entrance' : 'Open entrance';
      targetDoor = open ? (product === 'mirror' ? -1.2 : 1.2) : 0;
      requestRender();
    });
    rotation.addEventListener('input', () => { targetAngle = Number(rotation.value); requestRender(); });
    const zoom = display.querySelector('[data-zoom]');
    if (zoom) {
      zoom.disabled = false;
      zoom.onclick = () => {
        zoomed = !zoomed;
        zoom.textContent = zoomed ? 'Zoom out' : 'Zoom in';
        requestRender();
      };
    }
    resetButton.addEventListener('click', () => {
      targetAngle = 21;
      rotation.value = '21';
      if (zoomed) zoom.click();
      if (product && targetDoor) doorButton.click();
      requestRender();
    });
    let drag;
    viewport.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { x: event.clientX, angle: targetAngle, id: event.pointerId };
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      targetAngle = Math.max(Number(rotation.min), Math.min(Number(rotation.max), drag.angle - (event.clientX - drag.x) * 0.3));
      rotation.value = String(Math.round(targetAngle));
      requestRender();
    });
    ['pointerup','pointercancel','lostpointercapture'].forEach(name => viewport.addEventListener(name, () => { drag = null; }));
    const controls = display.querySelectorAll('[data-finish], [data-door], [data-reset-view], [data-rotation], [data-glass], .glass-mode select, [data-zoom]');
    recoverCanvas(renderer.domElement, controls, () => {
      reflections = null;
      viewport.dataset.ready = 'false';
      status.textContent = '3D paused. A static concept is shown.';
      controls.forEach(item => item.disabled = true);
    }, () => {
      scene.environment = environmentFor(THREE, renderer);
      requestRender();
    });
    viewport.dataset.finish = finishButtons.find(button => button.getAttribute('aria-pressed') === 'true').dataset.finish;
    requestRender();
  }
  // Defer the renderer until the hero approaches the viewport; the fallback is always available.
  const loader = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    loader.disconnect();
    start().catch(error => {
      console.warn('Door preview unavailable', error);
      viewport.dataset.ready = 'false';
      viewport.querySelector('canvas')?.remove();
      status.textContent = 'Static concept view. Interactive 3D is unavailable on this browser.';
    });
  // Avoid starting a second WebGL context during the mobile workshop glide.
  }, {rootMargin:document.querySelector('#manufacturing') && innerWidth<=760 ? '0px' : '350px'});
  // The hidden timeline initially puts the door just under the fold.
  // Wait for its layout before allocating a second renderer.
  const timeline = document.querySelector('#manufacturing');
  if (timeline && !timeline.dataset.initialized && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observe = () => {
      clearTimeout(timeout);
      timeline.removeEventListener('scene-initialized',observe);
      loader.observe(viewport);
    };
    const timeout = setTimeout(observe,4000);
    timeline.addEventListener('scene-initialized',observe);
  } else loader.observe(viewport);
}

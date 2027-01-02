import { photoTexture } from '/scene-runtime.js';

export async function buildEntrance(THREE, model, hinge, box, refresh, display) {
  const trim = new THREE.MeshStandardMaterial({color:0x232329, roughness:.35, metalness:.64});
  const cavity = new THREE.MeshStandardMaterial({color:0x090909, roughness:.85});
  const brass = new THREE.MeshStandardMaterial({color:0xd7b683, metalness:.7, roughness:.35});
  const glazing = new THREE.MeshPhysicalMaterial({
    color:0x426583, transparent:true, opacity:.62, roughness:.08, metalness:.32,
    envMapIntensity:1.25, depthWrite:false
  });
  // Use one continuous grain across the joint above the moving leaf.
  const map = await photoTexture(THREE, display.querySelector('.scene-fallback').src);
  map.colorSpace = THREE.SRGBColorSpace;
  map.offset.set(362 / 720, 370 / 1280);
  map.repeat.set(226 / 720, 604 / 1280);
  map.anisotropy = 4;
  map.needsUpdate = true;
  const wood = new THREE.MeshStandardMaterial({map, roughness:.58, color:0xe2c2ac});
  function veneer(parent, width, height, x, y, z, u, v) {
    const mesh = box(width, height, .145, x, y, z, wood, parent);
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, u + uv.getX(i) * width / 1.5, v + uv.getY(i) * height / 3.16);
    }
  }
  const frame = new THREE.Group();
  const side = new THREE.Group();
  model.add(frame, side);
  frame.add(hinge);
  frame.position.y = side.position.y = 1.825;
  for (const y of [-1.64,1.64]) box(2,.08,.22,-.15,1.825+y,.045,trim);
  for (const x of [-1.12,.82]) box(.06,3.2,.22,x,1.825,.045,trim);
  for (const x of [-.172,.172]) box(.032,3.2,.18,x,0,.045,trim,side);
  const pane = box(.314,3.2,.036,0,0,.04,glazing,side);
  pane.castShadow = false;
  box(1.5,.026,.16,0,1.225,.04,trim,frame);
  hinge.position.set(.75,-.19,.14);
  // Upper transom, then the matching narrow stile and wide panel below.
  veneer(frame,.26,.35,-.62,1.415,.065,0,.889);
  veneer(frame,.99,.35,.255,1.415,.065,.34,.889);
  box(.25,.35,.145,-.365,1.415,.065,trim,frame);
  veneer(hinge,.26,2.8,-1.37,0,-.075,0,0);
  veneer(hinge,.99,2.8,-.495,0,-.075,.34,0);
  box(.25,2.8,.045,-1.115,0,-.125,cavity,hinge);
  for (const y of [-1.245,1.245]) box(.25,.31,.102,-1.115,y,-.052,trim,hinge);
  for (const x of [-1.228,-1.002]) box(.024,2.18,.102,x,0,-.052,trim,hinge);
  box(.08,.08,.014,-1.435,-.32,.004,trim,hinge);
  box(.018,.038,.009,-1.435,-.32,.015,brass,hinge);

  const selector = display.querySelector('[data-glass]');
  function positionGlass() {
    const direction = [1,-1,0][selector.selectedIndex];
    frame.position.x = -.15 + direction * .19;
    frame.scale.x = direction ? 1 : 1.25;
    side.visible = direction !== 0;
    side.position.x = -.15 - direction * .75;
  }
  positionGlass();
  selector.disabled = false;
  selector.onchange = () => { positionGlass(); refresh(); };
  const tones = {natural:0xe2c2ac, warm:0xc68b68, dark:0x825e4e};
  return {glassMaterial: glazing, setFinish(name) { wood.color.setHex(tones[name]); }};
}

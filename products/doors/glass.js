export function reflectiveGlass(THREE) {
  // A panoramic courtyard gives the panes a shared, view-dependent reflection.
  const sky = document.createElement('canvas');
  sky.width = 1024;
  sky.height = 512;
  const ctx = sky.getContext('2d');
  const gradient = ctx.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,'#6594db');
  gradient.addColorStop(.56,'#f7fcff');
  gradient.addColorStop(.62,'#b2b5bc');
  gradient.addColorStop(1,'#263043');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,1024,512);
  for (let x = 0; x < 1024; x += 128) {
    ctx.fillStyle = '#909ba8';
    ctx.fillRect(x,295,128,42);
    ctx.fillStyle = '#354456';
    ctx.fillRect(x+20,287,39,50);
    ctx.fillStyle = '#ced0ca';
    ctx.fillRect(x+59,287,38,50);
  }
  const reflection = new THREE.CanvasTexture(sky);
  reflection.mapping = THREE.EquirectangularReflectionMapping;
  reflection.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhysicalMaterial({
    color:0x607898, transparent:true, opacity:.88, depthWrite:false,
    envMap:reflection, roughness:.055, metalness:.96, clearcoat:.4, envMapIntensity:1.4
  });
}

export function buildEntrance(THREE, model, hinge, box) {
  const finishes = { graphite: 0x262837, black: 0x111215, silver: 0xa3abb1 };
  const frame = new THREE.MeshStandardMaterial({color:finishes.graphite, metalness:.72, roughness:.3});
  const channel = new THREE.MeshStandardMaterial({color:0x080911, roughness:.68});
  const nickel = new THREE.MeshStandardMaterial({color:0xd0c9bc, metalness:.78, roughness:.25});
  const glass = reflectiveGlass(THREE);
  const surround = new THREE.Group();
  surround.position.set(-.15,1.82,.04);
  model.add(surround);
  surround.add(hinge);
  hinge.position.set(.655,0,.078);

  // The narrow panes stay in the jambs as the central leaf swings outward.
  for (const sign of [-1,1]) {
    box(2,.055,.18,0,sign*1.645,0,frame,surround);
    box(.055,3.235,.18,sign*.9725,0,0,frame,surround);
    box(.027,3.235,.135,sign*.674,0,0,frame,surround);
    box(.258,3.235,.038,sign*.816,0,.028,glass,surround).castShadow = false;
    box(1.31,.041,.115,-.655,sign*1.588,-.058,frame,hinge);
  }
  box(.038,3.135,.115,-.019,0,-.058,frame,hinge);
  box(1.016,3.135,.038,-.546,0,-.035,glass,hinge).castShadow = false;
  box(.19,3.135,.115,-1.215,0,-.058,frame,hinge);
  box(.066,3.135,.025,-1.087,0,-.102,channel,hinge);
  for (const x of [-1.115,-1.059]) box(.01,3.135,.095,x,0,-.048,frame,hinge);
  box(.055,.062,.012,-1.274,-.395,.005,channel,hinge);
  box(.012,.028,.007,-1.274,-.395,.014,nickel,hinge);
  return {glassMaterial: glass, setFinish(name) { frame.color.setHex(finishes[name]); }};
}

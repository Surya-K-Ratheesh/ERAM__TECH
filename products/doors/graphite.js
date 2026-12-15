export function buildEntrance(THREE, model, hinge, box, refresh, display) {
  const graphite = new THREE.MeshStandardMaterial({color:0x42484d, metalness:.45, roughness:.56});
  const trim = new THREE.MeshStandardMaterial({color:0x191f26, metalness:.65, roughness:.36});
  const recess = new THREE.MeshStandardMaterial({color:0x0e1115, roughness:.78});
  const nickel = new THREE.MeshStandardMaterial({color:0xc2b59d, metalness:.78, roughness:.32});
  const glass = new THREE.MeshPhysicalMaterial({
    color:0x1c385b, metalness:.42, roughness:.085, transparent:true,
    opacity:.84, depthWrite:false, envMapIntensity:1.3
  });
  const frame = new THREE.Group();
  const sidelight = new THREE.Group();
  const leaf = new THREE.Group();
  const transom = new THREE.Group();
  model.add(frame);
  frame.position.set(-.15,1.825,.04);
  frame.add(sidelight, leaf, transom);
  leaf.add(hinge);
  hinge.position.set(.8,0,.09);
  for (const x of [-.975,.975]) box(.05,3.34,.2,x,0,0,trim,frame);
  for (const y of [-1.645,1.645]) box(1.9,.05,.2,0,y,0,trim,frame);
  box(.035,3.24,.17,.665,0,0,trim,sidelight);
  const pane = box(.267,3.24,.04,.816,0,.02,glass,sidelight);
  pane.castShadow = false;

  // Mirror the whole leaf around its center so the pivot follows the lock layout.
  box(.32,3.22,.15,-1.44,0,-.075,graphite,hinge);
  box(1,3.22,.15,-.5,0,-.075,graphite,hinge);
  box(.28,3.22,.048,-1.14,0,-.126,recess,hinge);
  for (const y of [-1.425,1.425]) box(.28,.37,.102,-1.14,y,-.051,trim,hinge);
  for (const x of [-1.268,-1.012]) box(.024,2.48,.102,x,0,-.051,trim,hinge);
  box(.072,.072,.012,-1.545,-.37,.006,trim,hinge);
  box(.014,.036,.009,-1.545,-.37,.016,nickel,hinge);
  const lever = box(.13,.019,.038,-1.49,-.27,.035,trim,hinge);
  const spindle = box(.028,.028,.05,-1.545,-.27,.025,trim,hinge);
  box(.32,.32,.15,-.79,1.46,.015,graphite,transom);
  box(.28,.32,.15,-.49,1.46,.015,trim,transom);
  box(1,.32,.15,.15,1.46,.015,graphite,transom);
  box(1.9,.018,.17,0,1.29,0,trim,transom);

  const selector = display.querySelector('[data-glass]');
  function configure() {
    const first = selector.selectedIndex === 0;
    const solid = selector.selectedIndex === 1;
    transom.visible = first;
    sidelight.visible = !solid;
    lever.visible = spindle.visible = solid;
    leaf.position.set(solid ? 0 : -.15, first ? -.17 : 0, 0);
    leaf.scale.set(first ? 1 : -(solid ? 1.9 / 1.6 : 1), first ? .895 : 1, 1);
  }
  configure();
  selector.disabled = false;
  selector.onchange = () => { configure(); refresh(); };
  const finishes = {graphite:0x42484d, black:0x1d1f23, silver:0xa3abb1};
  return {glassMaterial: glass, setFinish(name) { graphite.color.setHex(finishes[name]); }};
}

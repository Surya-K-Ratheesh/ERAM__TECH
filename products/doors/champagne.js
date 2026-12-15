import { reflectiveGlass } from './glass.js?v=grid7';

export function buildEntrance(THREE, model, hinge, box, refresh, display) {
  const finishes = {champagne:0xb8a895, graphite:0x42484e, silver:0xa3acb2};
  const skin = new THREE.MeshStandardMaterial({color:finishes.champagne, metalness:.42, roughness:.53});
  const trim = new THREE.MeshStandardMaterial({color:0x19191e, metalness:.5, roughness:.4});
  const inset = new THREE.MeshStandardMaterial({color:0x101116, roughness:.7});
  const nickel = new THREE.MeshStandardMaterial({color:0xe0d7c8, metalness:.73, roughness:.25});
  const frame = new THREE.Group();
  frame.position.set(-.15,1.82,.04);
  model.add(frame);
  frame.add(hinge);
  for (const sign of [-1,1]) {
    box(2,.05,.18,0,sign*1.645,0,trim,frame);
    box(.045,3.24,.18,sign*.9775,0,0,trim,frame);
  }
  box(.034,3.24,.14,.595,0,0,trim,frame);
  const pane = box(.343,3.24,.04,.7835,0,.04,reflectiveGlass(THREE),frame);
  pane.castShadow = false;
  hinge.position.set(.573,0,.085);
  box(1.52,3.22,.04,-.76,0,-.126,inset,hinge);
  // Continuous dark grooves cross the wide panel and the narrow lock stile.
  for (const [x,width] of [[-1.39,.26],[-.55,1.1]]) {
    for (const y of [-.141,.299]) box(width,.018,.01,x,y,-.006,inset,hinge);
    for (const [bottom,top] of [[-1.61,-.15],[-.132,.29],[.308,1.61]]) {
      box(width,top-bottom,.105,x,(top+bottom)/2,-.053,skin,hinge);
    }
  }
  for (const x of [-1.25,-1.11]) box(.02,3.22,.105,x,0,-.053,trim,hinge);
  for (const y of [-1.58,1.58]) box(.12,.06,.105,-1.18,y,-.053,trim,hinge);
  const lock = new THREE.Mesh(new THREE.CylinderGeometry(.034,.034,.014,24),trim);
  lock.rotation.x = Math.PI/2;
  lock.position.set(-1.46,-.42,.006);
  hinge.add(lock);
  box(.009,.026,.006,-1.46,-.42,.016,nickel,hinge);

  const selector = display.querySelector('[data-glass]');
  function orient() {
    frame.scale.x = selector.value === 'Left' ? -1 : 1;
  }
  orient();
  selector.disabled = false;
  selector.onchange = () => { orient(); refresh(); };
  return {glassMaterial: pane.material, setFinish(name) { skin.color.setHex(finishes[name]); }};
}

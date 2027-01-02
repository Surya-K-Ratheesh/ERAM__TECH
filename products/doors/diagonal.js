import { photoTexture } from '/scene-runtime.js';
import { reflectiveGlass } from './glass.js?v=grid8';

export async function buildEntrance(THREE, model, hinge, box, refresh, display) {
  const grain = await photoTexture(THREE, display.querySelector('.scene-fallback').src);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.anisotropy = 4;
  grain.needsUpdate = true;
  const tones = {natural:0xd9b8a8, warm:0xc78c65, dark:0x815a4a};
  const wood = new THREE.MeshStandardMaterial({map:grain, color:tones.natural, roughness:.62});
  const trim = new THREE.MeshStandardMaterial({color:0x212126, metalness:.6, roughness:.36});
  const recess = new THREE.MeshStandardMaterial({color:0x0d0e12, roughness:.8});
  const mirror = reflectiveGlass(THREE);
  mirror.color.setHex(0x273955);
  mirror.opacity = 1;
  mirror.transparent = false;
  mirror.depthWrite = true;
  const frame = new THREE.Group();
  frame.position.set(-.15,.16,.05);
  model.add(frame);
  frame.add(hinge);
  hinge.position.set(.975,.018,.08);

  // Map the face panels to the front photograph, correcting the tapered jambs.
  // Coordinates run from the upper left (0,0) to the lower right (460,770).
  const x = u => (u / 460 - .5) * 1.95;
  const y = v => 3.30 - v / 770 * 3.282;
  function face(parent, corners) {
    const shape = new THREE.Shape(corners.map(([u,v]) => new THREE.Vector2(x(u),y(v))));
    const panel = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, {depth:.108, bevelEnabled:false}),trim);
    panel.position.set(-parent.position.x,-parent.position.y,-.032-parent.position.z);
    panel.castShadow = panel.receiveShadow = true;
    parent.add(panel);
    const surface = new THREE.ShapeGeometry(shape);
    const {position,uv} = surface.attributes;
    for (let i=0; i<uv.count; i++) {
      const u = position.getX(i)/1.95+.5;
      const v = (3.30-position.getY(i))/3.282;
      uv.setXY(i,(139-19*v+u*(457+21*v))/720,1-(253+770*v+u*(5-6*v))/1280);
    }
    const veneer = new THREE.Mesh(surface,wood);
    veneer.position.copy(panel.position);
    veneer.position.z += .109;
    parent.add(veneer);
  }
  // Fixed parts share the same local origin as the closed leaf.
  const fixed = new THREE.Group();
  frame.add(fixed);
  for (const sign of [-1,1]) box(.025,3.32,.15,sign*.9875,1.66,0,trim,frame);
  for (const level of [.009,3.31]) box(1.95,.02,.15,0,level,0,trim,frame);
  // Leave the triangular and diagonal glass openings clear through the leaf.
  face(fixed,[[0,0],[82,0],[139,55],[0,55]]);
  face(fixed,[[409,0],[460,0],[460,55],[353,55]]);
  face(fixed,[[0,55],[62,55],[62,770],[0,770]]);
  face(hinge,[[65,59],[116,59],[116,770],[65,770]]);
  face(hinge,[[140,59],[141,59],[246,162],[350,59],[460,59],[460,514],[218,770],[140,770]]);
  face(hinge,[[324,770],[460,625],[460,770]]);
  const center = x(128)-hinge.position.x;
  const height = y(59)-y(770);
  box(.104,height,.025,center,height/2,-.097,recess,hinge);
  for (const edge of [-.043,.043]) box(.016,height,.092,center+edge,height/2,-.046,trim,hinge);
  for (const level of [.026,height-.026]) box(.074,.052,.092,center,level,-.046,trim,hinge);

  function inlay(parent, corners) {
    const outline = new THREE.Shape(corners.map(([u,v]) =>
      new THREE.Vector2(x(u)-parent.position.x,y(v)-parent.position.y)));
    const pane = new THREE.Mesh(new THREE.ShapeGeometry(outline),mirror);
    pane.position.z = .079-parent.position.z;
    parent.add(pane);
  }
  inlay(fixed,[[82,0],[409,0],[353,55],[139,55]]);
  inlay(hinge,[[141,59],[350,59],[246,162]]);
  inlay(hinge,[[218,770],[460,514],[460,625],[324,770]]);
  return {glassMaterial: mirror, setFinish(name) { wood.color.setHex(tones[name]); }};
}

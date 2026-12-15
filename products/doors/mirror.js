import { reflectiveGlass } from './glass.js?v=grid6';

export function buildEntrance(THREE, model, hinge, box) {
  const finishes = {black:0x151922, graphite:0x414851, silver:0xa5acb3};
  const skin = new THREE.MeshStandardMaterial({color:finishes.black, metalness:.48, roughness:.54});
  const trim = new THREE.MeshStandardMaterial({color:0x0c1017, metalness:.6, roughness:.36});
  const glass = reflectiveGlass(THREE);
  glass.color.setHex(0x30609c);
  glass.roughness = .025;
  const chrome = new THREE.MeshStandardMaterial({
    color:0xe4e8ea, metalness:.95, roughness:.11, envMap:glass.envMap, envMapIntensity:2
  });
  const frame = new THREE.Group();
  frame.position.set(-.15,1.82,.04);
  model.add(frame);
  frame.add(hinge);
  for (const sign of [-1,1]) {
    box(2,.04,.18,0,sign*1.65,0,trim,frame);
    box(.035,3.26,.18,sign*.9825,0,0,trim,frame);
  }

  // The lock sits beside the right strip. The left strip moves with the leaf.
  hinge.position.set(-.965,0,.085);
  box(.224,3.24,.04,.112,0,-.133,trim,hinge);
  box(.939,3.24,.04,.9705,0,-.133,trim,hinge);
  box(.224,3.24,.112,.112,0,-.056,skin,hinge);
  box(.587,3.24,.112,.7945,0,-.056,skin,hinge);
  box(.225,3.24,.112,1.3275,0,-.056,skin,hinge);
  box(.017,3.24,.112,1.0965,0,-.056,skin,hinge);
  box(.03,3.24,.112,1.2,0,-.056,skin,hinge);
  for (const y of [-1.595,1.595]) box(.08,.05,.112,1.145,y,-.056,skin,hinge);
  box(.234,3.26,.155,.848,0,0,skin,frame);
  box(.277,3.24,.035,.3625,0,-.018,glass,hinge).castShadow = false;
  box(.254,3.26,.035,.604,0,.061,glass,frame).castShadow = false;

  // Set the bright insert back from the face, with a narrow black return.
  box(.065,3.14,.018,1.138,0,-.046,chrome,hinge);
  box(.014,3.14,.056,1.178,0,-.028,trim,hinge);
  box(.046,.06,.012,1.4,-.47,.006,trim,hinge);
  box(.011,.028,.008,1.4,-.47,.016,chrome,hinge);
  return {glassMaterial: glass, setFinish(name) { skin.color.setHex(finishes[name]); }};
}

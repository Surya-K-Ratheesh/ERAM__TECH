import { photoTexture } from '/scene-runtime.js';
import { glazedLeaf, glazedSides } from './hinged-glass.js?v=2';
import { reflectiveGlass } from './glass.js';

let grain, glazing;
export async function buildEntrance(THREE, model, hinge, box, refresh, display) {
  const design = display.querySelector('[data-product]').dataset.product.split('/')[1];
  // Each entry follows one source folder. Side and head panels stay fixed.
  const layouts = {
    '1': {left:.24, right:.24, paired:true, head:.65},
    '2': {reverse:true},
    '3': {paired:true, head:.19},
    '4': {reverse:true, right:.47, head:.56},
    '5': {left:.5, head:.55},
    '6': {left:.84, head:.36},
    '7': {left:.31, right:.31, reverse:true, head:.53},
    'glazed-1': {left:.61},
    'glazed-2': {left:.35},
    'glazed-3': {reverse:true},
    'glazed-4': {left:.58},
    'glazed-5': {},
    'glazed-6': {reverse:true},
    'glazed-7': {left:.58},
    'glazed-8': {right:.58,reverse:true},
    'glazed-9': {left:.45,right:.55,head:1.32},
    'glazed-10': {left:.43,right:.65,head:.64},
    'glazed-11': {left:.59}
  };
  const {left=0, right=0, paired, reverse, head=0} = layouts[design];
  const variant = design.startsWith('glazed-') ? Number(design.slice(7)) : 0;
  const material = (color, metalness = .32, roughness = .48) =>
    new THREE.MeshStandardMaterial({color, metalness, roughness});
  const trim = material(0x15191f);
  const silver = material(0xc4beb0, .79, .23);
  const panel = material(0x30353a);
  const glass = glazing ??= reflectiveGlass(THREE);
  const timber = !!display.querySelector('[data-finish="natural"]');
  const wood = material(0xe2c2ac, .04, .58);
  if (timber || design === '5' || variant === 7) {
    grain ??= photoTexture(THREE, '/assets/wood-entrance.jpg');
    const map = (await grain).clone();
    map.colorSpace = THREE.SRGBColorSpace;
    map.offset.set(362/720,370/1280);
    map.repeat.set(226/720,604/1280);
    wood.map = map;
  }
  const frame = new THREE.Group();
  model.add(frame);
  frame.position.set(-1.16,.1,.07);
  const fixed = (x,y,w,h,m,d=.13,z=-d/2) => box(w,h,d,x+w/2,y+h/2,z,m,frame);
  const W = 2.01, H = 3.45, rim = .048;
  for (const x of [0,W-rim]) fixed(x,0,rim,H,trim);
  for (const y of [0,H-rim]) fixed(rim,y,W-2*rim,rim,trim);
  const start = rim + left, end = W - rim - right;
  const top = H - rim - head;
  const width = (end-start)/(paired ? 2 : 1) - .012;
  const height = top-rim-.018;
  const skin = timber ? wood : panel;
  const post = .033;
  const sideTop = design === '6' ? top : H-rim;
  const finishes = {panel, trim, silver, glass, wood};
  if (variant) {
    glazedSides(variant, fixed, finishes, {rim, left, right, start, end, top, head, H});
  } else {
    if (left) {
      fixed(rim,rim,left-post,sideTop-rim,glass);
      fixed(start-post,rim,post,sideTop-rim,trim);
    }
    if (right) {
      fixed(end,rim,post,sideTop-rim,trim);
      fixed(end+post,rim,right-post,sideTop-rim,glass);
    }
    if (head) {
      const x = design === '6' ? rim : start;
      fixed(x,top,end-x,head,design === '6' ? glass : skin);
      fixed(x,top,end-x,design === '6' ? .055 : .014,trim).position.z += .006;
      if (design === '4') fixed(end-.006-width*.34,top,width*.23,head,trim).position.z += .005;
      if (design === '5') fixed(start+.006,top,width*.28,head,wood).position.z += .005;
      if (design === '1') fixed(W/2-.005,top,.01,head,trim).position.z += .005;
    }
  }

  // Local x runs from the latch to the hinge. Mirror the leaf for left-hand fittings.
  function leaf(axis, onLeft) {
    frame.add(axis);
    axis.position.set(onLeft ? start+.006 : end-.006,rim+.009,0);
    const face = new THREE.Group();
    axis.add(face);
    face.scale.x = onLeft ? -1 : 1;
    const part = (x,y,w,h,m,d=.112,z=-d/2) =>
      box(w,h,d,x+w/2-width,y+h/2,z,m,face);
    const detail = (x,y,w,h,m=trim) => part(x,y,w,h,m,.009,.004);
    const seam = y => detail(0,y,width,.012);
    const line = x => detail(x,0,.011,height);
    if (variant) glazedLeaf(variant, part, finishes, width, height);
    else if (design === '7') {
      const slot = width*.27;
      part(0,0,slot,height,panel);
      part(slot+.077,0,width-slot-.077,height,panel);
      part(slot,0,.077,height,trim,.045,-.0895);
      part(slot,0,.077,.06,trim);
      part(slot,height-.12,.077,.12,trim);
    } else {
      part(0,0,width,height,skin);
    }
    let x = .09, length = height*.48, center = height*.5;
    switch (design) {
      case '1':
        seam(height*.68);
        x = .065;
        center = height*.4;
        length = height*.31;
        break;
      case '2':
        line(width*.26);
        line(width*.84);
        seam(height*.83);
        seam(height*.92);
        x = width*.31;
        length = height*.54;
        break;
      case '4':
        detail(width*.11,0,width*.23,height);
        seam(height*.09);
        seam(height*.19);
        x = width*.17;
        length = height*.64;
        break;
      case '5':
        detail(0,0,width*.28,height,wood);
        x = width*.14;
        length = height*.42;
        center = height*.41;
        break;
      case '6':
        detail(width*.16,0,width*.09,height);
        seam(height*.3);
        seam(height*.4);
        x = width*.205;
        length = height*.89;
        break;
      case '7':
        for (const fraction of [.19,.68,.8]) {
          line(width*fraction);
          fixed(end-.006-width*fraction-.011,top,.011,head,trim).position.z += .004;
        }
        seam(height*.14);
        break;
    }
    for (const y of [.24,height/2,height-.24]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.14,12),trim);
      pin.position.set(0,y,.005);
      face.add(pin);
    }
    if (variant || (design === '3' && onLeft)) return;
    if (design !== '7') {
      const bottom = center-length/2;
      for (const sign of [-1,1]) {
        const z = sign === 1 ? 0 : -.112;
        for (const y of [bottom+.035,bottom+length-.073])
          part(x-.018,y,.036,.038,trim,.095,z+sign*.045);
        part(x-.023,bottom,.046,length,trim,.052,z+sign*.106);
      }
    }
    if (paired) return;
    if (design === '6') {
      part(.03,1.25,.05,.18,trim,.045,.0225);
      part(.03,1.34,.17,.033,trim,.036,.061);
    }
    detail(.036,1.18,.063,.083);
    part(.061,1.198,.013,.043,silver,.01,.012);
  }
  leaf(hinge,reverse);
  const second = paired && new THREE.Group();
  if (paired) leaf(second,true);
  const colors = {natural:0xe2c2ac,warm:0xcb9065,dark:0x795548,graphite:0x30353a,black:0x101114,silver:0xa9b6bc};
  return {
    glassMaterial: glass,
    glassMode: variant === 4 ? 'Transparent' : variant === 2 ? 'Frosted' : 'Reflective',
    setSwing(angle) {
      if (reverse) hinge.rotation.y = -angle;
      if (second) second.rotation.y = -angle;
    },
    setFinish(id) { (timber ? wood : panel).color.setHex(colors[id]); }
  };
}

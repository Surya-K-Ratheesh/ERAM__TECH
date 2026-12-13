export function buildEntrance(THREE, model, hinge, box, refresh, display) {
  const twin = display.querySelector('[data-product]').dataset.product === 'twin';
  const finishes = { graphite: twin ? 0x51636e : 0x36434a, black: 0x1c2024, silver: 0x9ca5ab };
  const skin = new THREE.MeshStandardMaterial({color:finishes.graphite, metalness:.53, roughness:.48});
  const seam = new THREE.MeshStandardMaterial({color:0x101215, roughness:.74});
  const metal = new THREE.MeshStandardMaterial({color:0x25292c, metalness:.85, roughness:.26});
  const key = new THREE.MeshStandardMaterial({color:0xc2ad87, metalness:.65});
  const frame = new THREE.Group();
  frame.position.set(-.15, .15, .055);
  model.add(frame);
  frame.add(hinge);
  for (const x of [-.99,.99]) box(.02,3.34,.18,x,1.67,0,seam,frame);
  for (const y of [.01,3.33]) box(1.96,.02,.18,0,y,0,seam,frame);

  const left = twin ? -.55 : -.53;
  const right = twin ? .55 : .72;
  const top = twin ? 2.67 : 2.78;
  const width = right - left, height = top - .02;
  hinge.position.set(right, .02, .081);
  function surround(a, b, bottom, upper) {
    box(b-a-.008, upper-bottom-.008, .16, (a+b)/2, (bottom+upper)/2, 0, skin, frame);
  }
  surround(-.98, left, .02, top);
  surround(right, .98, .02, top);
  surround(-.98, left, top, 3.32);
  surround(right, .98, top, 3.32);
  surround(left, right, top, 3.32);

  // The gap between the face panels exposes the recessed grip.
  box(width-.008, height-.01, .052, -width/2, height/2, -.13, seam, hinge);
  const grip = width * (twin ? .17 : .2);
  const gap = .044, rail = height * (twin ? .025 : .105);
  function panel(a, b) {
    box(b-a-.009, height-.009, .105, (a+b)/2-width, height/2, -.053, skin, hinge);
  }
  panel(0, grip);
  if (twin) {
    const stripe = width * .06;
    const accent = new THREE.MeshStandardMaterial({color:0x202e3a, metalness:.45, roughness:.38});
    const first = grip + gap/2;
    const second = width - first;
    panel(grip+gap, second-stripe/2);
    panel(second+stripe/2, width);
    // The upper inlays stay fixed when the leaf swings open.
    for (const x of [first, second]) {
      box(stripe, 3.32-top-.008, .006, left+x, (top+3.32)/2, .082, accent, frame);
    }
    box(stripe, height-.009, .105, second-width, height/2, -.053, accent, hinge);
    for (const edge of [grip, grip+gap]) {
      box(.011, height-2*rail, .105, edge-width, height/2, -.051, accent, hinge);
    }
  } else {
    panel(grip+gap, width*.83);
    panel(width*.83, width);
  }
  for (const y of [0, height-rail]) {
    box(gap, rail, .105, grip+gap/2-width, y+rail/2, -.053, twin ? metal : skin, hinge);
  }
  box(.052, .052, .011, .055-width, height*.4, .005, metal, hinge);
  box(.011, .024, .006, .055-width, height*.4, .013, key, hinge);
  return {setFinish(name) { skin.color.setHex(finishes[name]); }};
}

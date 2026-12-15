// Build the solid rails around real openings, so the panes also read from behind.
function grid(add, x, y, width, height, cols, rows, edge, base, gap, pane, frame) {
  const w = (width-2*edge-(cols-1)*gap)/cols;
  const h = (height-2*base-(rows-1)*gap)/rows;
  for (const dx of [0,width-edge]) add(x+dx,y,edge,height,frame);
  for (const dy of [0,height-base]) add(x+edge,y+dy,width-2*edge,base,frame);
  for (let i=0;i<cols;i++) {
    const u = x+edge+i*(w+gap);
    if (i) add(u-gap,y+base,gap,height-2*base,frame);
    for (let j=0;j<rows;j++) {
      const v = y+base+j*(h+gap);
      if (j) add(u,v-gap,w,gap,frame);
      add(u,v,w,h,pane,.032,-.047);
    }
  }
}

function moulding(add,x,y,w,h,material) {
  const lip = .028;
  for (const dx of [0,w-lip]) add(x+dx,y,lip,h,material,.026,.012);
  for (const dy of [0,h-lip]) add(x+lip,y+dy,w-2*lip,lip,material,.026,.012);
}

function classic(add,x,y,w,h,{panel,glass,trim}) {
  const base = h*.32;
  add(x,y,w,base,panel);
  moulding(add,x+.065,y+.065,w-.13,base-.13,trim);
  moulding(add,x+.1,y+.1,w-.2,base-.2,panel);
  grid(add,x,y+base,w,h-base,1,1,.098,.075,0,glass,panel);
}

export function glazedSides(id, fixed, materials, {rim,left,right,start,end,top,head,H}) {
  const {panel,glass} = materials;
  const h = H-2*rim;
  if (id === 11) {
    classic(fixed,rim,rim,left,h,materials);
    return;
  }
  const bar = id === 10 ? .014 : .043;
  if (left) {
    fixed(rim,rim,left-bar,h,glass);
    fixed(start-bar,rim,bar,h,panel);
  }
  if (right) {
    fixed(end,rim,bar,h,panel);
    fixed(end+bar,rim,right-bar,h,glass);
  }
  if (head) {
    fixed(start,top+bar,end-start,head-bar,glass);
    fixed(rim,top,end+right-rim,bar,panel).position.z += .004;
  }
}

// Coordinates run from the latch toward the hinge, including on mirrored leaves.
export function glazedLeaf(id, add, materials, w, h) {
  const {panel,trim,silver,glass,wood} = materials;
  function panes(cols,rows,edge,base,gap=0) {
    grid(add,0,0,w,h,cols,rows,edge,base,gap,glass,panel);
  }
  function pull(x,length,metal=trim) {
    for (const sign of [1,-1]) {
      const z = sign === 1 ? 0 : -.112;
      for (const y of [(h-length)/2+.04,(h+length)/2-.08])
        add(x-.018,y,.036,.04,metal,.085,z+sign*.041);
      add(x-.024,(h-length)/2,.048,length,metal,.048,z+sign*.106);
    }
  }
  function lever(metal) {
    add(.028,1.16,.063,.23,metal,.024,.01);
    add(.042,1.31,.04,.04,metal,.09,.045);
    add(.04,1.31,.21,.04,metal,.042,.09);
    add(.052,1.2,.015,.04,silver,.01,.027);
  }
  switch (id) {
    case 1:
      panes(1,1,.045,.048);
      pull(.063,h*.55);
      break;
    case 2:
      panes(1,1,w*.36,h*.14,0);
      moulding(add,w*.36-.028,h*.14-.028,w*.28+.056,h*.72+.056,silver);
      moulding(add,.095,.1,w-.19,h-.2,panel);
      lever(trim);
      break;
    case 3:
      panes(2,4,w*.235,h*.158,.285);
      moulding(add,.12,.14,w-.24,h-.28,panel);
      pull(.28,h*.43);
      add(w-.46,h-.105,.39,.09,trim,.12,.06);
      break;
    case 4:
      panes(1,4,w*.224,h*.145,.21);
      moulding(add,.11,.1,w-.22,h-.2,panel);
      lever(silver);
      break;
    case 5:
      panes(1,1,w*.41,h*.17);
      pull(w*.14,h*.71,silver);
      break;
    case 6:
      panes(1,1,w*.32,h*.06);
      for (const x of [.09,w*.79]) moulding(add,x,.17,w*.12,h-.34,panel);
      pull(.25,h*.52);
      break;
    case 7:
      add(0,0,.39,h,wood);
      grid(add,.39,0,w-.39,h,1,1,.032,.045,0,glass,panel);
      for (const y of [.77,.89]) add(0,y*h,.39,.009,trim,.006,.003);
      add(.052,1.08,.095,.49,trim,.035,.017);
      add(.075,1.09,.049,.28,panel,.08,.065);
      break;
    case 8:
      panes(1,1,.032,.04);
      add(.035,0,.047,h,trim,.032,.013);
      break;
    case 9:
      add(0,0,.22,h,panel);
      grid(add,.22,0,w-.22,h,1,1,.026,.036,0,glass,panel);
      pull(.092,h*.58);
      break;
    case 10:
      panes(1,1,.018,.026);
      pull(.06,h*.45);
      break;
    case 11:
      classic(add,0,0,w,h,materials);
      lever(silver);
      break;
  }
}

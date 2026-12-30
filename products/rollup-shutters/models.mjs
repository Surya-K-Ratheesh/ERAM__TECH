// Approximate proportions from the two installation photographs, in metres.
export function shutter(T, wide, panels, trim) {
  const model = new T.Group();
  model.name = wide ? 'Window' : 'Tall opening';
  const w = wide ? 1.94 : 1.06, h = wide ? 1.38 : 2.24;
  const finish = (color, metalness=.2) => new T.MeshStandardMaterial({color, metalness, roughness:.36});
  const ivory = panels ?? finish(0xeadcba), edge = finish(0xc6b997), seal = finish(0x282827);
  const frame = trim ?? finish(0x343941), glass = finish(0x334657,.36);
  const cube = new T.BoxGeometry();
  function part(name,material,x,y,z,width,height,depth,geometry=cube) {
    const mesh = new T.Mesh(geometry,material);
    mesh.name=name;
    mesh.castShadow=true;
    mesh.scale.set(width,height,depth);
    mesh.position.set(x,y,z);
    model.add(mesh);
    return mesh;
  }
  part('Backing',frame,0,0,-.087,w+.1,h+.08,.078);
  for(const side of [-1,1]) {
    part('Glass',glass,side*w/4,0,-.046,w/2-.065,h-.108,.014);
    part('Glazing bead',seal,side*.024,0,-.027,.039,h,.032);
    part('Guide',ivory,side*(w/2+.023),0,.024,.064,h,.119);
    part('Guide lip',edge,side*(w/2+.005),0,.085,.009,h,.005);
    part('Brush seal',seal,side*(w/2-.011),0,.048,.009,h,.025);
    for(const y of [-h/2+.055,h/2-.055]) {
      part('Fastener',edge,side*(w/2+.029),y,.084,.008,.008,.004,new T.SphereGeometry(1,12,8));
    }
  }
  part('Sill',ivory,0,-h/2-.023,0,w+.12,.046,.19);
  part('Hood',ivory,0,h/2+.104,.014,w+.132,.208,.244);
  part('Fascia',ivory,0,h/2+.116,.14,w+.116,.18,.017);
  part('Hood seam',edge,0,h/2+.023,.137,w+.11,.008,.005);
  part('Slot',seal,0,h/2,.044,w,.013,.05);
  const count=Math.round(h/.051), pitch=h/count;
  // A bowed aluminium face with a recessed joint between profiles.
  const profile=new T.Shape();
  profile.moveTo(-.012,-pitch*.5);
  profile.lineTo(.004,-pitch*.5);
  profile.quadraticCurveTo(.015,-pitch*.42,.014,0);
  profile.quadraticCurveTo(.014,pitch*.42,.006,pitch*.47);
  profile.lineTo(-.012,pitch*.47);
  profile.closePath();
  const blade=new T.ExtrudeGeometry(profile,{depth:w,bevelEnabled:false,curveSegments:5});
  blade.translate(0,0,-w/2).rotateY(-Math.PI/2);
  const slats=Array.from({length:count},(_,i)=>part('Slat '+i,ivory,0,0,.042,1,1,1,blade));
  const bar=part('Bottom rail',edge,0,0,.046,w,.042,.044);
  const gasket=part('Rubber strip',seal,0,0,.046,w,.009,.035);
  function open(fraction) {
    const bottom=-h/2+fraction*(h-.054);
    bar.position.y=bottom+.03;
    gasket.position.y=bottom+.0045;
    slats.forEach((slat,i)=>{
      slat.position.y=bottom+.05+(i+.5)*pitch;
      slat.visible=slat.position.y<h/2+pitch*.5;
    });
  }
  open(wide?.35:.18);
  return {model,open};
}

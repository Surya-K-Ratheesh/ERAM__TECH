export function parkLandCruiser(T, scene, floor) {
  const car = new T.Group();
  car.position.set(0, floor, -2.48);
  scene.add(car);
  const paint = new T.MeshPhysicalMaterial({
    color: 0xe5e4df, roughness: .28, metalness: .23, clearcoat: .85, clearcoatRoughness: .16
  });
  const metal = (color, roughness, metalness) => new T.MeshStandardMaterial({color, roughness, metalness});
  const chrome = metal(0xdadce0,.19,.92);
  const alloy = metal(0x9a9da1,.3,.74);
  const black = metal(0x101114,.39,.2);
  const tire = metal(0x111114,.89,0);
  const glass = metal(0xffffff,.16,.56);
  glass.vertexColors = true;
  glass.envMapIntensity = .32;
  const led = new T.MeshBasicMaterial({color:0xeefaff});
  function part(geometry, material, x=0,y=0,z=0) {
    const item = new T.Mesh(geometry,material);
    item.position.set(x,y,z);
    item.castShadow = item.receiveShadow = true;
    car.add(item);
    return item;
  }
  // Soft contact shadow below the chassis and tires.
  const shade = part(new T.PlaneGeometry(2.45,4.7),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      void main(){vec2 q=p*p;
        gl_FragColor=vec4(0.,0.,0.,.74*(1.-smoothstep(.06,.89,dot(q,q))));}`
  }),0,.004,0);
  shade.rotation.x=-Math.PI/2;
  shade.castShadow=shade.receiveShadow=false;
  const sphere = new T.SphereGeometry(1,24,16);
  function oval(mat,x,y,z,w,h,d) {
    const item=part(sphere,mat,x,y,z);
    item.scale.set(w,h,d);
    return item;
  }
  function trim(mat,points,radius) {
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return part(new T.TubeGeometry(curve,24,radius,6,false),mat);
  }
  // Join rounded horizontal sections. Each row defines height, half-width,
  // rear and front extents, and corner radius in the horizontal plane.
  function shell(mat,rows) {
    const positions=[], indices=[];
    const n=36;
    rows.forEach(([y,w,back,front,r],row)=>{
      for(let i=0;i<n;i++){
        const quadrant=Math.floor(i/9);
        const angle=(quadrant+(i%9)/8)*Math.PI/2;
        const x=(quadrant===0||quadrant===3?1:-1)*(w-r);
        const z=quadrant<2?front-r:back+r;
        positions.push(x+r*Math.cos(angle),y,z+r*Math.sin(angle));
        if(row){
          const a=(row-1)*n+i,b=(row-1)*n+(i+1)%n;
          indices.push(a,a+n,b,b,a+n,b+n);
        }
      }
    });
    const last=(rows.length-1)*n;
    for(let i=1;i<n-1;i++)indices.push(last,last+i+1,last+i,0,i,i+1);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setIndex(indices);
    if(mat===glass){
      const colors=[];
      for(let i=0;i<positions.length;i+=3){
        const [x,y,z]=positions.slice(i,i+3);
        const reflection=T.MathUtils.smoothstep(y+.09*x,1.08,1.41);
        const tint=new T.Color(0x11161b).lerp(new T.Color(0x657480),reflection*(z>0?1:.5));
        colors.push(...tint.toArray());
      }
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    }
    geometry.computeVertexNormals();
    part(geometry,mat);
  }
  shell(paint,[
    [.24,.72,-1.86,1.89,.19],[.29,.77,-1.92,1.98,.16],
    [.42,.79,-1.94,2,.13],[.53,.78,-1.95,1.96,.14],
    [.77,.796,-1.93,1.95,.17],[.86,.79,-1.92,1.92,.18],
    [.91,.76,-1.9,1.88,.18],[.96,.69,-1.88,1.7,.22],
    [1,.64,-1.84,1.04,.18]
  ]);
  shell(glass,[[.955,.747,-1.87,1.04,.14],[1.03,.74,-1.86,.98,.14],
    [1.16,.713,-1.802,.811,.144],[1.32,.68,-1.73,.602,.148],
    [1.39,.665,-1.7,.51,.15],[1.45,.636,-1.65,.4,.17]]);
  shell(paint,[[1.43,.662,-1.74,.49,.18],[1.48,.651,-1.72,.46,.19],
    [1.51,.57,-1.64,.34,.2]]);
  for(const x of [-.31,.24]){
    trim(black,[[x-.24,1.044,.97],[x,1.054,.96],[x+.23,1.055,.958]],.009);
  }
  // A separate bevel follows each grille, intake and lamp outline.
  function bezel(mat,points,z,bevel=.008){
    const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    return part(new T.ExtrudeGeometry(shape,{depth:.009,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3}),mat,0,0,z);
  }
  bezel(chrome,[[-.48,.86],[-.42,.525],[.42,.525],[.48,.86],[.39,.894],[-.39,.894]],1.965,.016);
  bezel(black,[[-.456,.855],[-.4,.55],[.4,.55],[.456,.855]],1.994);
  for(let i=0;i<10;i++){
    const y=.56+i*.029,w=.39+i*.005;
    trim(i%3===1?chrome:alloy,[[-w,y,2.013],[0,y,2.03],[w,y,2.013]],i%3===1?.012:.003);
  }
  oval(black,0,.729,2.046,.093,.068,.018);
  for(const [w,h,y] of [[.085,.058,.729],[.025,.052,.729],[.065,.021,.748]]){
    const ring=part(new T.TorusGeometry(1,.085,8,36),chrome,0,y,2.066);
    ring.scale.set(w,h,.045);
  }
  bezel(black,[[-.46,.446],[-.4,.39],[.4,.39],[.46,.446]],2);
  bezel(chrome,[[-.47,.29],[-.4,.255],[.4,.255],[.47,.29]],1.975);
  bezel(black,[[-.17,.435],[-.17,.32],[.17,.32],[.17,.435]],2.024);
  bezel(paint,[[-.15,.42],[-.15,.338],[.15,.338],[.15,.42]],2.039);
  for(const side of [-1,1]){
    const line=(mat,pts,r)=>trim(mat,pts.map(([x,y,z])=>[side*x,y,z]),r);
    const front=(mat,pts,z)=>bezel(mat,pts.map(([x,y])=>[side*x,y]),z);
    front(black,[[.47,.84],[.74,.84],[.71,.735],[.45,.706]],1.937);
    front(black,[[.45,.708],[.596,.708],[.55,.51],[.39,.51]],1.964);
    for(let i=0;i<4;i++)line(alloy,[[.44,.54+i*.04,1.99],[.55+i*.009,.54+i*.04,1.99]],.006);
    for(let i=0;i<3;i++){
      const x=.513+i*.058;
      oval(chrome,side*x,.795,1.966,.026,.024,.015);
      oval(led,side*x,.795,1.979,.013,.011,.004);
    }
    line(led,[[.472,.735,1.982],[.64,.745,1.975],[.682,.764,1.965],[.705,.822,1.951]],.009);
    front(black,[[.535,.419],[.714,.419],[.69,.343],[.58,.343]],1.994);
    oval(chrome,side*.656,.38,2.015,.026,.021,.012);
    line(paint,[[.55,.98,1.04],[.45,.971,1.46],[.36,.932,1.835]],.016);
    line(paint,[[.711,.932,1.01],[.645,1.23,.68],[.584,1.448,.43]],.032);
    line(paint,[[.708,.94,-1.82],[.63,1.46,-1.61]],.065);
    for(const z of [-1.18,-.41])line(black,[[.748,.968,z],[.662,1.46,z]],.025);
    line(chrome,[[.751,.967,.89],[.751,.967,-1.48],[.72,1,-1.78]],.012);
    line(black,[[.512,1.506,.25],[.512,1.55,.04],[.512,1.55,-1.4],[.512,1.5,-1.57]],.022);
    line(black,[[.7,.977,.79],[.84,1.015,.78]],.03);
    oval(black,side*.852,1.033,.775,.104,.055,.073);
    oval(paint,side*.852,1.058,.775,.104,.047,.076);
    for(const z of [-.87,-.22])oval(chrome,side*.79,.82,z,.019,.022,.084);
    line(alloy,[[.805,.235,-.8],[.805,.235,.82]],.037);
    for(const z of [-1.16,1.16]){
      const wheel=(mat,r,w,x)=>{const m=part(new T.CylinderGeometry(r,r,w,48),mat,side*x,.323,z);m.rotation.z=Math.PI/2;};
      wheel(black,.353,.025,.793);
      wheel(tire,.323,.18,.733);
      wheel(alloy,.206,.02,.825);
      wheel(black,.181,.01,.838);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        const spoke=oval(chrome,side*.846,.323+.111*Math.cos(a),z+.111*Math.sin(a),.009,.084,.019);
        spoke.rotation.x=a;
      }
      wheel(chrome,.056,.027,.85);
      const arch=Array.from({length:17},(_,i)=>[.8,.321+.36*Math.sin(i*Math.PI/16),z+.36*Math.cos(i*Math.PI/16)]);
      line(paint,arch,.025);
    }
  }
}

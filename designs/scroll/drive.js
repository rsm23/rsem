journey(({ T, scene, camera, place, mesh, group, box, flat, sky }) => {
  const u = {
    progress: { value: 0 },
    ratio: { value: 1 },
    horizon: { value: 0.49 },
    sunSize: { value: 0.16 },
  };
  sky(
    `
 uniform float progress,ratio,horizon,sunSize;
 void main(){
 vec2 uv=vec2((v.x-.5)*ratio,v.y-horizon);
 float y=max(0.,uv.y);
 vec3 dusk=vec3(.78,.075,.49);
 vec3 day=vec3(1.,.96,.41);
 float blue=smoothstep(.15,.95,progress)*(1.-smoothstep(1.,2.,progress));
 float dawn=smoothstep(1.,2.,progress)*(1.-smoothstep(2.,3.,progress));
 float violet=smoothstep(2.,3.,progress)*(1.-smoothstep(3.,4.,progress));
 dusk=mix(dusk,vec3(.13,.41,.92),blue);
 dusk=mix(dusk,vec3(.89,.18,.12),dawn);
 dusk=mix(dusk,vec3(.39,.06,.93),violet);
 day=mix(day,vec3(.3,1.,1.),blue);
 day=mix(day,vec3(1.,.4,.78),violet);
 float r=length(uv-vec2(0.,sunSize*.37))/sunSize;
 vec3 top=mix(vec3(.073,.021,.19),vec3(.012,.036,.16),progress*.25);
 vec3 c=mix(top,dusk,exp(-y*10.));
 c+=dusk*.68*exp(-r*1.12);
 vec2 s=floor(v*vec2(ratio,1.)*255.);
 if(fract(sin(dot(s,vec2(24.1,14.7)))*3137.)>.997)c+=vec3(.56)*smoothstep(.06,.32,y);
 float h=uv.y/sunSize;
 if(r<1. && (h>.65||fract(h*8.)>max(.04,.44-h*.63))){
 c=mix(dusk+vec3(.2,.08,.04),day,smoothstep(-.12,1.3,h));
 }
 gl_FragColor=vec4(c,1.);
 }`,
    u,
  );
  const road = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float progress;varying vec3 pos;
 void main(){
 float x=abs(pos.x),z=pos.y+progress*38.;
 float dist=abs(pos.y);
 float line=abs(fract(z*.55)-.5);
 float grid=1.-smoothstep(.0,.017+dist*.002,min(line,abs(fract(x*.56)-.5)));
 vec3 c=vec3(.043,.024,.105)+vec3(.18,.028,.27)*grid;
 if(x>4.)c=vec3(.11,.018,.17)+vec3(.39,.045,.36)*grid;
 c+=vec3(.86,.06,.36)*exp(-abs(x-4.)*12.);
 if(abs(x-1.95)<.055&&fract(z*.21)>.46)c+=vec3(.7,.44,.8);
 c+=vec3(.55,.025,.095)*exp(-abs(x-.85)*3.)*exp(-abs(pos.y+1.)*.95);
 gl_FragColor=vec4(mix(c,vec3(.96,.14,.42),smoothstep(16.,105.,dist)),1.);
 }`,
  });
  mesh(scene, new T.PlaneGeometry(200, 158), road).rotation.x = -Math.PI / 2;
  const hills = [];
  for (let side of [-1, 1]) {
    const geometry = new T.PlaneGeometry(1, 1, 13, 75),
      verts = geometry.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const a = i % 14,
        b = Math.floor(i / 14);
      const rise =
        Math.sin(b * 0.31 + a * 0.64 + side) +
        0.6 * Math.cos(b * 0.58 - a) +
        0.41 * Math.sin(i * 523);
      verts.setXYZ(
        i,
        side * (4.4 + a * 1.95),
        a === 0 ? -0.09 : (1.8 + rise) * Math.min(1, a * 0.46) + a * 0.18,
        12 - b * 1.65,
      );
    }
    const cliff = group(scene);
    for (let wire of [false, true]) {
      const m = new T.ShaderMaterial({
        wireframe: wire,
        side: T.DoubleSide,
        vertexShader: `
 varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec3 v;void main(){
 vec3 c=${wire ? "vec3(.71,.09,.63)" : "vec3(.073,.026,.18)"};
 gl_FragColor=vec4(mix(c,vec3(.83,.084,.48),smoothstep(12.,97.,-v.z)),1.);}`,
      });
      if (!wire) {
        m.polygonOffset = true;
        m.polygonOffsetFactor = 1;
        m.polygonOffsetUnits = 1;
      }
      mesh(cliff, geometry, m);
    }
    hills.push(cliff);
  }
  const gates = [];
  for (let i = 0; i < 4; i++) {
    const tunnel = group(scene),
      glow = flat(["#51efff", "#ff832b", "#bf6dff", "#ff428c"][i]);
    for (let k = 0; k < 6; k++) {
      const arch = mesh(
        tunnel,
        new T.TorusGeometry(5.3, 0.065, 6, 56, Math.PI),
        glow,
        0,
        0,
        -k * 2.7,
      );
      arch.scale.y = 0.74 + i * 0.05;
    }
    gates.push(tunnel);
  }
  const posts = new T.InstancedMesh(
      new T.BoxGeometry(0.065, 1.7, 0.065),
      flat("#ff8cda"),
      64,
    ),
    dummy = new T.Object3D();
  scene.add(posts);
  const car = group(scene),
    body = "#aa1764",
    ink = "#110c24",
    trim = flat("#fa4598");
  scene.add(new T.HemisphereLight("#e1a3ff", "#370d5f", 1.65));
  place(scene, new T.DirectionalLight("#ff8f65", 3.3), -3, 6, -3);
  box(car, ink, 0, 0.33, 0, 2.52, 0.38, 3.8, 0.12);
  box(car, body, 0, 0.57, 0, 2.66, 0.44, 3.72, 0.13);
  box(car, ink, 0, 0.57, 1.859, 2.46, 0.32, 0.052, 0.025);
  box(car, trim, 0, 0.8, 1.77, 2.62, 0.045, 0.09);
  box(car, trim, 0, 0.31, 1.88, 2.39, 0.026, 0.055);
  box(car, "#57205d", 0, 0.86, -0.25, 2.25, 0.43, 1.94, 0.19);
  box(car, ink, 0, 1.03, -0.27, 2.1, 0.38, 1.78, 0.17);
  box(car, body, 0, 1.22, -0.28, 2.08, 0.1, 1.46, 0.05);
  for (let i = 0; i < 7; i++)
    box(
      car,
      i === 0 ? trim : ink,
      0,
      1.21 - i * 0.066,
      0.45 + i * 0.155,
      2.1 + i * 0.047,
      0.045,
      0.18,
    ).rotation.x = 0.38;
  const lamp = flat("#ff173c"),
    hot = flat("#ffb38c");
  for (let s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const x = s * (0.49 + j * 0.196);
      box(car, lamp, x, 0.59, 1.9, 0.168, 0.206, 0.04);
      box(car, hot, x, 0.61, 1.925, 0.142, 0.08, 0.008);
    }
    box(car, ink, s * 1.07, 0.23, 1.18, 0.44, 0.47, 0.83, 0.09);
    box(car, trim, s * 1.35, 0.93, -0.42, 0.25, 0.13, 0.21, 0.05);
    box(car, ink, s * 0.94, 0.87, 1.61, 0.12, 0.19, 0.17);
  }
  box(car, body, 0, 0.99, 1.61, 2.73, 0.085, 0.29, 0.04);
  box(car, trim, 0, 1.02, 1.75, 2.7, 0.028, 0.034);
  const plate = document.createElement("canvas");
  plate.width = 256;
  plate.height = 80;
  const ctx = plate.getContext("2d");
  ctx.fillStyle = "#ffde9e";
  ctx.fillRect(0, 0, 256, 80);
  ctx.fillStyle = "#1b102a";
  ctx.font = "bold 66px monospace";
  ctx.textAlign = "center";
  ctx.fillText("SEIF", 128, 62);
  const tex = new T.CanvasTexture(plate);
  tex.colorSpace = T.SRGBColorSpace;
  mesh(
    car,
    new T.PlaneGeometry(0.53, 0.17),
    new T.MeshBasicMaterial({ map: tex }),
    0,
    0.56,
    1.92,
  );
  return (p, t, mobile) => {
    u.progress.value = p;
    u.ratio.value = camera.aspect;
    const wave = Math.sin(p * Math.PI);
    const distance = mobile
      ? Math.max(7.5, 4.93 / camera.aspect)
      : 6.65 + 0.65 * wave;
    const pitch = mobile ? -0.036 : 0.012;
    camera.position.set(
      wave * 0.38,
      (mobile ? 0.193 : 0.236) * distance,
      distance,
    );
    camera.rotation.set(-pitch, 0, 0.026 * wave);
    u.horizon.value = 0.5 + Math.tan(pitch) / 0.89;
    u.sunSize.value =
      Math.min(0.12, mobile ? camera.aspect * 0.252 : 0.12) -
      0.014 * Math.cos(p * Math.PI * 0.5 + 1);
    car.position.x = wave * (mobile ? 0.39 : 0.87);
    car.position.y = 0.008 * Math.sin(t * 7);
    car.rotation.y = wave * 0.155;
    for (const cliff of hills) cliff.position.z = p * 6;
    gates.forEach((g, i) => {
      g.position.z = (p - i - 1) * 38 + 2;
      g.visible = g.position.z < 26 && g.position.z > -28;
    });
    for (let i = 0; i < 64; i++) {
      dummy.position.set(
        (i % 2 ? 1 : -1) * 4.11,
        0.8,
        9 - ((Math.floor(i / 2) * 3.65 + 152 - p * 38) % 116.8),
      );
      dummy.updateMatrix();
      posts.setMatrixAt(i, dummy.matrix);
    }
    posts.instanceMatrix.needsUpdate = true;
  };
});

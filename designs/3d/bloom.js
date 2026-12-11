launch(({ T, root, mesh, ball, scene }) => {
  const colors = [
    ["#d51944", "#ffb573", "#61042d"],
    ["#0789a8", "#a6ffdf", "#353587"],
    ["#fd6c1b", "#fff391", "#c52822"],
    ["#6b41d7", "#ffc8fe", "#5333b0"],
  ];
  const petals = [],
    uniforms = {
      time: { value: 0 },
      shape: { value: 0 },
      base: { value: new T.Color() },
      edge: { value: new T.Color() },
      deep: { value: new T.Color() },
    };
  // Each petal is a curved grid. As the bloom closes, the outer edges curl inward.
  const silk = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
 uniform float time,shape;
 varying vec2 tex;
 varying vec3 viewPos;
 void main(){
 tex=uv;
 float u=uv.x*2.-1.,v=uv.y;
 float wave=sin(v*11.+time+modelMatrix[0].x*5.);
 float width=pow(max(0.,sin(3.14159*v)),.60+.28*sin(shape))* (.53+.54*v);
 float x=u*width;
 float y=v*3.1+.08*wave*v;
 float z=.48*sin(v*4.4)+.43*u*u*v+.12*wave*v+.06*sin(u*15.)*pow(v,4.)+.11*sin(v*6.+shape)*u;
 vec4 mv=modelViewMatrix*vec4(x,y,z,1.);
 viewPos=mv.xyz;
 gl_Position=projectionMatrix*mv;
 }`,
    fragmentShader: `
 uniform vec3 base,edge,deep;
 varying vec2 tex;
 varying vec3 viewPos;
 void main(){
 vec3 n=normalize(cross(dFdx(viewPos),dFdy(viewPos)));
 float u=abs(tex.x*2.-1.),v=tex.y;
 float light=dot(n,normalize(vec3(-.6,.6,.7)))*.45+.55;
 float gloss=pow(max(dot(n,normalize(vec3(-.25,.25,1.))),0.),14.);
 float vein=sin(135.*u+9.*v+sin(u*40.))*.045+.04*sin(312.*u+v*11.);
 float rim=pow(1.-abs(n.z),2.);
 vec3 c=mix(deep,base,smoothstep(.04,.77,v));
 c=mix(c,edge,clamp(.65*pow(v,4.)+.47*pow(u,7.)+rim*.8,0.,1.));
 c=c*(.35+light*.85+vein)*smoothstep(-.04,.42,v)+edge*(gloss*.21+.05*pow(1.-u,9.));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  });
  // The vertex shader bends the planes beyond their CPU bounds.
  // Pick against the bloom volume so the visible tips also respond.
  ball(root, new T.MeshBasicMaterial({ visible: false }), 0, 0, 0, 3.08);
  const grid = new T.PlaneGeometry(2, 2, 44, 40);
  for (let layer = 0; layer < 4; layer++) {
    const count = [15, 13, 10, 7][layer];
    for (let i = 0; i < count; i++) {
      const p = mesh(root, grid, silk);
      p.rotation.order = "ZXY";
      p.frustumCulled = false;
      petals.push({
        p,
        layer,
        angle: (i * Math.PI * 2) / count + layer * 2.39,
      });
    }
  }
  const gold = new T.MeshStandardMaterial({
    color: "#ffbb42",
    emissive: "#c56207",
    emissiveIntensity: 0.42,
  });
  ball(root, "#6f251a", 0, 0, 0.98, 0.44);
  const seeds = new T.InstancedMesh(
      new T.SphereGeometry(0.044, 8, 6),
      gold,
      260,
    ),
    dummy = new T.Object3D();
  for (let i = 0; i < 260; i++) {
    const angle = i * 2.39996,
      r = 0.54 * Math.sqrt(i / 260);
    dummy.position.set(
      Math.sin(angle) * r,
      Math.cos(angle) * r,
      1.55 - r * r * 1.65 + 0.045 * Math.sin(i * 18),
    );
    dummy.updateMatrix();
    seeds.setMatrixAt(i, dummy.matrix);
  }
  root.add(seeds);
  const dust = [];
  for (let i = 0; i < 540; i++)
    dust.push(
      Math.sin(i * 491) * 11,
      Math.cos(i * 731) * 4.6,
      -2 - Math.sin(i) * 2,
    );
  const points = new T.BufferGeometry();
  points.setAttribute("position", new T.Float32BufferAttribute(dust, 3));
  const pollen = new T.Points(
    points,
    new T.PointsMaterial({
      color: "#ffda8b",
      size: 1.65,
      transparent: true,
      opacity: 0.49,
    }),
  );
  scene.add(pollen);
  let phase = 0,
    rotation = 0;
  const tint = new T.Color();
  return {
    width: 7.6,
    height: 6.95,
    update(t, dt) {
      const blend = paused ? 1 : 1 - Math.exp(-dt * 4);
      phase += (step - phase) * blend;
      uniforms.time.value = t;
      uniforms.shape.value = phase * 1.5;
      ["base", "edge", "deep"].forEach((key, i) =>
        uniforms[key].value.lerp(
          tint.set(colors[current][i]),
          t === 0 ? 1 : blend,
        ),
      );
      const close = Math.sin(Math.PI * (phase - step)) ** 2;
      for (const { p, layer, angle } of petals) {
        const length =
          1 - layer * 0.163 + 0.043 * Math.sin(angle * 5 + phase * 2);
        p.scale.set(
          (1 - layer * 0.09) * (0.97 + 0.21 * Math.cos(phase * 1.5)),
          length,
          1,
        );
        p.rotation.z = angle + phase * 0.47 + layer * 0.05 * Math.sin(t * 0.7);
        p.rotation.x =
          0.02 +
          layer * 0.21 +
          0.1 * Math.sin(angle * 3 + t + layer) +
          close * 0.75 +
          0.12 * Math.cos(phase * 1.5);
        p.position.z = layer * 0.21;
      }
      root.rotation.set(
        -0.26 + 0.12 * Math.sin(t * 0.45),
        0.23 * Math.cos(t * 0.55),
        rotation + t * 0.09,
      );
      pollen.rotation.z = -t * 0.024;
    },
    drag(dx) {
      rotation += dx * 5;
    },
    tap() {
      openProject.click();
    },
  };
});

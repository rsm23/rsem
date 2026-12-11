journey(({ T, scene, camera, mesh, group, sky }) => {
  const u = { clock: { value: 0 }, depth: { value: 0 }, ratio: { value: 1 } };
  sky(
    `
 uniform float clock,depth,ratio;
 float hash(float x){return fract(sin(x*13.19)*4357.2);}
 float noise(float x){return mix(hash(floor(x)),hash(floor(x)+1.),smoothstep(0.,1.,fract(x)));}
 void main(){
 float y=v.y;
 float a=(v.x-.69)*ratio/(1.36-y);
 float beams=noise(a*19.+clock*.24)*.44+noise(a*65.-clock*.35)*.28+noise(a*107.+clock*.2)*.12;
 float glow=exp(-abs(a)*1.5)*pow(y,2.1);
 float light=glow*(.5+beams)*exp(-depth*.41);
 vec3 c=mix(vec3(.006,.018,.082),vec3(.012,.22,.29),y*.6);
 c+=vec3(.02,.62,.68)*light;
 c+=vec3(.48,.95,.9)*pow(y,16.)*(.25+beams)*exp(-depth*2.);
 c+=vec3(.09,.01,.18)*depth*.21*(1.-y);
 c*=.53+.47*smoothstep(0.,.6,v.x);
 gl_FragColor=vec4(c,1.);
 }`,
    u,
  );
  const palette = ["#54fff2", "#ff83b6", "#ac98ff", "#ffb467", "#77e4ff"];
  const jellies = [];
  function jelly(index, scale, dx, dy, z, hue = index) {
    const body = group(scene),
      color = new T.Color(palette[hue]);
    body.scale.setScalar(scale);
    const uniforms = { clock: u.clock, tint: { value: color } };
    const bell = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: `
 uniform float clock; varying vec2 tex;varying vec3 normalV;
 void main(){
 tex=uv;vec3 p=position;
 float a=atan(p.z,p.x);
 float pulse=sin(clock*1.7);
 p.xz*=1.+pulse*.06+.038*cos(a*14.)*pow(1.-uv.y,2.);
 p.y=p.y*(.72-.07*pulse)+.095*cos(a*14.)*pow(1.-uv.y,4.);
 normalV=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `
 varying vec2 tex; varying vec3 normalV;uniform vec3 tint;
 void main(){
 float u=tex.x,v=tex.y;
 float rim=pow(1.-abs(normalize(normalV).z),2.6);
 float rib=pow(.5+.5*cos(u*87.9646),12.);
 float lip=exp(-v*33.);
 vec2 cell=tex*vec2(98.,28.);
 float dots=(1.-smoothstep(.08,.27,length(fract(cell)-.5)))*step(.81,fract(sin(dot(floor(cell),vec2(12.,38.)))*493.7));
 float lum=.22+rim*.88+lip+.24*rib+.52*dots+.27*v;
 vec3 c=mix(tint,vec3(1.),.24+rim*.42+lip*.48);
 gl_FragColor=vec4(c*lum,min(.95,lum*.78));
 #include <colorspace_fragment>
 }`,
    });
    mesh(
      body,
      new T.SphereGeometry(1.38, 112, 40, 0, Math.PI * 2, 0, 1.77),
      bell,
    );
    // Each strip follows its own oscillating centerline, widening into ruffled oral arms.
    const verts = [],
      attrs = [],
      indices = [];
    for (let i = 0; i < 36; i++) {
      const start = verts.length / 3,
        angle = i * 2.39996;
      for (let j = 0; j <= 76; j++) {
        const s = j / 76;
        for (const side of [-1, 1]) {
          verts.push(Math.cos(angle), -s, Math.sin(angle));
          attrs.push(
            side,
            angle,
            i < 6 ? 1 : 0,
            1.45 + 1.55 * (0.5 + 0.5 * Math.sin(i * 42.5)),
          );
        }
        const k = start + j * 2;
        if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setAttribute("strand", new T.Float32BufferAttribute(attrs, 4));
    geo.setIndex(indices);
    const arms = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
 attribute vec4 strand; uniform float clock;varying vec3 f;
 void main(){
 float s=-position.y,a=strand.y,b=strand.z;
 float curl=sin(s*26.+clock*2.+a);
 float r=mix(1.04,.38,b)*(1.-s*.58)+.08*curl;
 vec3 p=vec3(position.x*r,-s*strand.w*(1.+.32*b),position.z*r);
 p.x+=.37*sin(s*6.-clock+a*.13)*s+.6*s*s;
 p.z+=.17*cos(s*10.+a+clock)*s;
 float width=mix(.012,.14+.072*curl,b)*(1.-s*.88);
 p.x+=strand.x*width;
 p.y+=strand.x*b*.06*cos(s*67.+a+clock);
 f=vec3(strand.x,s,b);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
      fragmentShader: `varying vec3 f;uniform vec3 tint;void main(){
 float line=pow(abs(f.x),3.);
 gl_FragColor=vec4(mix(tint,vec3(1.),.15+.45*line),(.68-.33*f.z+.32*line)*(1.-f.y*.95));
 #include <colorspace_fragment>
 }`,
    });
    mesh(body, geo, arms).frustumCulled = false;
    jellies.push({ body, index, dx, dy, z });
  }
  for (let i = 0; i <= 4; i++) {
    jelly(i, 1, 0, 0, 0);
    jelly(i, 0.48, 2.8, -1.7, -3, (i + 2) % 5);
    jelly(i, 0.34, -2.8, 1.8, -4);
  }
  const dust = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 3700; i++)
    pts.push(
      12 * Math.sin(i * 332.14),
      5 - (i % 537) * 0.074,
      Math.cos(i * 23.4) * 6 - 2,
    );
  dust.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const particles = new T.Points(
    dust,
    new T.PointsMaterial({
      color: "#a9fefb",
      transparent: true,
      opacity: 0.44,
      size: 0.025,
      depthWrite: false,
    }),
  );
  scene.add(particles);
  return (p, t, mobile) => {
    u.clock.value = t;
    u.depth.value = p;
    u.ratio.value = camera.aspect;
    const distance = mobile ? Math.max(7.5, 4.2 / camera.aspect) : 7.3;
    camera.position.set(0, -p * 7, distance);
    camera.rotation.z = 0.055 * Math.sin(p * Math.PI);
    particles.position.x = 0.13 * Math.sin(t * 0.43);
    for (const { body, index, dx, dy, z } of jellies) {
      const offset = index - p;
      body.visible = Math.abs(offset) < 1.53;
      body.position.set(
        (mobile ? 0 : distance * 0.168 * camera.aspect) +
          dx +
          0.19 * Math.sin(t * 0.61 + index) +
          offset * 0.85,
        -index * 7 +
          (mobile ? -0.49 : 1.04) +
          dy +
          0.13 * Math.cos(t * 1.6 + index),
        z + 0.9 * Math.sin(p * Math.PI),
      );
      body.rotation.set(
        0.16 * Math.sin(t * 0.63 + index),
        t * 0.24 + p * 1.7,
        0.29 * Math.cos(index * 2 + t * 0.48) + offset * 0.48,
      );
    }
  };
});

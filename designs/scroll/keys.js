journey(({ T, scene, camera, place, mesh, group, box, flat, renderer }) => {
  scene.background = new T.Color("#e8e7e1");
  scene.add(new T.HemisphereLight("#fffef6", "#b0afbd", 1.57));
  const sun = place(scene, new T.DirectionalLight("#fff7e2", 2.24), -5, 8, 4);
  place(scene, new T.DirectionalLight("#e5f2ff", 1.6), 4, 2, -5);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.018;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  const pad = group(scene),
    base = group(pad);
  const black = "#24282c",
    ivory = "#f1eddb",
    peach = "#ff5925";
  box(base, black, 0, -0.52, 0, 4.92, 0.56, 4.92, 0.26);
  box(base, "#a4a399", 0, -0.19, 0, 4.94, 0.27, 4.94, 0.13);
  box(base, ivory, 0, -0.05, 0, 5, 0.31, 5, 0.15);
  box(base, black, 0, 0.105, 0, 4.47, 0.05, 4.47, 0.025);
  const switches = [];
  function label(text, color) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 330px Arial";
    ctx.fillText(text, 256, 216);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return new T.MeshBasicMaterial({ map, transparent: true });
  }
  // A helical strip joins the contacts to each moving stem.
  const coil = new T.BufferGeometry(),
    points = [],
    indices = [];
  for (let i = 0; i <= 190; i++) {
    const a = (i / 190) * Math.PI * 16;
    for (let j = 0; j < 6; j++) {
      const b = (j / 3) * Math.PI,
        r = 0.31 + 0.025 * Math.cos(b);
      points.push(
        r * Math.cos(a),
        i / 190 + 0.014 * Math.sin(b),
        r * Math.sin(a),
      );
      if (i) {
        const k = i * 6 + j,
          l = i * 6 + ((j + 1) % 6);
        indices.push(k, l, k - 6, l, l - 6, k - 6);
      }
    }
  }
  coil.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  coil.setIndex(indices);
  coil.computeVertexNormals();
  for (let i = 0; i < 4; i++) {
    const g = group(
      pad,
      [1, -1, -1, 1][i] * 1.085,
      0,
      [1, 1, -1, -1][i] * 1.085,
    );
    const cap = group(g),
      stem = group(g);
    const c = [peach, "#f3eddb", "#efc942", "#35424b"][i];
    box(g, "#787d78", 0, 0.19, 0, 1.64, 0.15, 1.64, 0.07);
    box(g, black, 0, 0.32, 0, 1.24, 0.21, 1.24, 0.08);
    for (let j of [-1, 1])
      box(g, "#daa649", j * 0.49, 0.45, 0, 0.079, 0.26, 0.38);
    const spring = mesh(
      g,
      coil,
      new T.MeshStandardMaterial({
        color: "#e4ae47",
        metalness: 0.45,
        roughness: 0.27,
        side: T.DoubleSide,
      }),
      0,
      0.37,
      0,
    );
    box(stem, "#bed1ca", 0, 0, 0, 1.21, 0.23, 1.21, 0.08);
    box(stem, "#fd6c37", 0, 0.19, 0, 0.27, 0.39, 0.78, 0.045);
    box(stem, "#fd6c37", 0, 0.19, 0, 0.78, 0.39, 0.27, 0.045);
    const shape = new T.RoundedBoxGeometry(2.06, 1.04, 2.06, 5, 0.19);
    const v = shape.attributes.position;
    for (let j = 0; j < v.count; j++) {
      const taper = 1 - (v.getY(j) + 0.52) * 0.105;
      v.setX(j, v.getX(j) * taper);
      v.setZ(j, v.getZ(j) * taper);
    }
    shape.computeVertexNormals();
    mesh(cap, shape, c);
    const letter = mesh(
      cap,
      new T.PlaneGeometry(1.41, 1.41),
      label("FISE"[i], i === 0 || i === 3 ? "#fff9e6" : black),
      0,
      0.525,
      0,
    );
    letter.rotation.x = -Math.PI / 2;
    const strip = document.createElement("canvas");
    strip.width = 512;
    strip.height = 88;
    const ctx = strip.getContext("2d");
    ctx.fillStyle = i === 0 || i === 3 ? "#fff9e6" : black;
    ctx.font = "bold 60px Arial";
    ctx.textAlign = "center";
    ctx.fillText(projects[i].name, 256, 67);
    const map = new T.CanvasTexture(strip);
    map.colorSpace = T.SRGBColorSpace;
    const name = mesh(
      cap,
      new T.PlaneGeometry(1.48, 0.254),
      new T.MeshBasicMaterial({ map, transparent: true }),
      0,
      -0.04,
      0.985,
    );
    name.rotation.x = -0.107;
    switches.push({ cap, stem, spring, name, letter });
  }
  pad.traverse((o) => {
    if (o.isMesh && !o.material.transparent) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const shade = document.createElement("canvas");
  shade.width = shade.height = 256;
  const cx = shade.getContext("2d"),
    grad = cx.createRadialGradient(128, 128, 5, 128, 128, 128);
  grad.addColorStop(0, "#2c201b80");
  grad.addColorStop(0.64, "#36291f33");
  grad.addColorStop(1, "#36291f00");
  cx.fillStyle = grad;
  cx.fillRect(0, 0, 256, 256);
  const shadow = mesh(
    scene,
    new T.PlaneGeometry(8, 7),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(shade),
      transparent: true,
      depthWrite: false,
    }),
    0,
    -1.62,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  return (p, t, mobile) => {
    const intro = clamp(p),
      angle = -0.47 - 0.32 * intro + ((p - intro) * Math.PI) / 2;
    const dist = mobile
      ? Math.max(14, 9.32 / camera.aspect)
      : Math.max(11.9, 14 / camera.aspect);
    camera.position.set(0, 0, dist);
    const scale = dist * 0.89;
    pad.position.set(
      mobile ? 0 : scale * camera.aspect * 0.187,
      mobile ? -scale * 0.139 : 0,
      0,
    );
    pad.rotation.order = "XYZ";
    pad.rotation.set(
      0.69 - 0.28 * intro + 0.055 * Math.sin(p * 3.14),
      angle,
      -0.09 * (1 - intro),
    );
    pad.position.y += 0.076 * Math.sin(t * 1.36) - 0.75 * intro;
    shadow.position.set(pad.position.x + 0.4, pad.position.y - 2.37, -1);
    shadow.rotation.x = -1.05;
    sun.position.set(pad.position.x - 5, pad.position.y + 8, 4);
    sun.target = pad;
    switches.forEach(({ cap, stem, spring }, i) => {
      const lift = clamp(1 - Math.abs(p - 1 - i));
      const e = lift * lift * (3 - 2 * lift);
      cap.position.y = 0.69 + 3.1 * e;
      cap.rotation.y = e * (Math.PI * 2 + 0.79 - (i * Math.PI) / 2);
      stem.position.y = 0.51 + 1.67 * e;
      spring.scale.y = 0.18 + e * 1.62;
    });
  };
});

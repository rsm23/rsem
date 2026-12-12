journey(({ T, scene, camera, place, mesh, group, box, renderer, input }) => {
  const daylight = new T.Color("#e8e7e1");
  const fill = new T.HemisphereLight("#fffef6", "#b0afbd", 1.37);
  scene.add(fill);
  const sun = place(scene, new T.DirectionalLight("#fff7e2", 2.05), -5, 8, 4);
  const rim = place(scene, new T.DirectionalLight("#e5f2ff", 2.55), 4, 2, -5);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.00015;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  const pad = group(scene),
    base = group(pad);
  const black = "#24282c",
    ivory = "#f1eddb",
    peach = "#ff5925";
  // Only the homepage has the fifth project. Center its longer case on the same pivot.
  const extra = input?.spacebar ? 1.44 : 0;
  const offset = extra / 2;
  box(base, black, 0, -0.52, 0, 4.92, 0.56, 4.92 + extra, 0.26);
  box(base, "#a4a399", 0, -0.19, 0, 4.94, 0.27, 4.94 + extra, 0.13);
  box(base, ivory, 0, -0.05, 0, 5, 0.31, 5 + extra, 0.15);
  box(base, black, 0, 0.105, 0, 4.47, 0.05, 4.47 + extra, 0.025);
  const silver = new T.MeshStandardMaterial({
    color: "#b8b8b4",
    metalness: 0.4,
    roughness: 0.28,
  });
  const brass = new T.MeshStandardMaterial({
    color: "#edb457",
    metalness: 0.36,
    roughness: 0.23,
    side: T.DoubleSide,
  });
  const switches = [];
  // Recessed fasteners, a milled seam and a USB-C socket on the rear edge.
  box(base, "#454847", 0, -0.305, 0, 4.93, 0.038, 4.93 + extra, 0.018);
  box(base, black, 0, -0.51, -2.46 - offset, 0.75, 0.23, 0.04, 0.019);
  box(base, silver, 0, -0.51, -2.485 - offset, 0.48, 0.042, 0.016);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const bolt = group(base, x * 2.35, 0.106, z * (2.35 + offset));
      mesh(bolt, new T.CylinderGeometry(0.062, 0.062, 0.015, 16), silver);
      box(bolt, black, 0, 0.009, 0, 0.086, 0.004, 0.014).rotation.y =
        x * z * 0.65;
    }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      box(
        base,
        "#121518",
        side * 2.46,
        -0.525,
        -0.62 + i * 0.178,
        0.027,
        0.195,
        0.072,
        0.013,
      );
  }
  const led = new T.MeshStandardMaterial({
    color: "#ff5815",
    emissive: "#ff3b00",
    emissiveIntensity: 0.42,
  });
  box(base, led, 0, -0.04, 2.5 + offset, 0.48, 0.047, 0.015, 0.007);
  function label(text, color) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 330px Arial";
    ctx.fillText(text, 256, 232);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return new T.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.5,
      depthWrite: false,
    });
  }
  // Keep the brass wire gauge constant as the spring pitch changes.
  function makeCoil() {
    const geo = new T.BufferGeometry(),
      verts = new Float32Array(193 * 8 * 3),
      indices = [];
    for (let i = 0; i <= 192; i++) {
      const a = (i / 192) * Math.PI * 14;
      for (let j = 0; j < 8; j++) {
        const b = (j / 4) * Math.PI,
          r = 0.31 + 0.033 * Math.cos(b),
          k = i * 8 + j;
        verts[3 * k] = r * Math.cos(a);
        verts[3 * k + 1] = i / 192 + 0.033 * Math.sin(b);
        verts[3 * k + 2] = r * Math.sin(a);
        if (i) {
          const l = i * 8 + ((j + 1) % 8);
          indices.push(k, l, k - 8, l, l - 8, k - 8);
        }
      }
    }
    geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  const coil = makeCoil();
  const grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  const surface = grain.getContext("2d");
  const noise = surface.createImageData(256, 256);
  let seed = 412;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = seed % 256;
    noise.data[i + 3] = 255;
  }
  surface.putImageData(noise, 0, 0);
  const texture = new T.CanvasTexture(grain);
  const dish = (x, z) => 0.068 * Math.max(0, 1 - (x * x + z * z) / 0.5) ** 2;
  // Project a subdivided box onto a rounded shell, then sculpt its top and matching legend.
  const shape = new T.BoxGeometry(2.06, 1.04, 2.06, 36, 20, 36);
  const v = shape.attributes.position,
    n = shape.attributes.normal;
  const point = new T.Vector3(),
    center = new T.Vector3(),
    normal = new T.Vector3();
  const half = new T.Vector3(0.844, 0.334, 0.844),
    low = half.clone().negate();
  for (let j = 0; j < v.count; j++) {
    point.fromBufferAttribute(v, j);
    center.copy(point).clamp(low, half);
    normal.subVectors(point, center).normalize();
    point.copy(center).addScaledVector(normal, 0.186);
    const taper = 1 - (point.y + 0.52) * 0.105;
    point.x *= taper;
    point.z *= taper;
    normal.y += 0.105 * (normal.x * point.x + normal.z * point.z);
    if (point.y > 0.51) {
      point.y -= dish(point.x, point.z);
      normal.x -=
        (dish(point.x + 0.001, point.z) - dish(point.x - 0.001, point.z)) * 500;
      normal.z -=
        (dish(point.x, point.z + 0.001) - dish(point.x, point.z - 0.001)) * 500;
    }
    normal.normalize();
    n.setXYZ(j, normal.x, normal.y, normal.z);
    v.setXYZ(j, point.x, point.y, point.z);
  }
  const legend = new T.PlaneGeometry(1.41, 1.41, 24, 24);
  const lv = legend.attributes.position;
  for (let j = 0; j < lv.count; j++) lv.setZ(j, -dish(lv.getX(j), lv.getY(j)));
  legend.computeVertexNormals();
  for (let i = 0; i < 4; i++) {
    const g = group(
      pad,
      [1, -1, -1, 1][i] * 1.085,
      0,
      [1, 1, -1, -1][i] * 1.085 - offset,
    );
    const cap = group(g),
      stem = group(g);
    g.userData.key = i;
    const c = [peach, "#f3eddb", "#efc942", "#35424b"][i];
    box(g, "#787d78", 0, 0.19, 0, 1.64, 0.15, 1.64, 0.07);
    box(g, black, 0, 0.32, 0, 1.24, 0.21, 1.24, 0.08);
    for (let j of [-1, 1])
      box(g, "#daa649", j * 0.49, 0.45, 0, 0.079, 0.26, 0.38);
    const spring = mesh(g, coil.clone(), brass, 0, -0.09, 0);
    spring.frustumCulled = false;
    for (const side of [-1, 1]) {
      box(g, silver, side * 0.7, 0.277, 0, 0.08, 0.04, 0.87, 0.018);
      box(stem, "#718786", side * 0.51, -0.115, 0, 0.115, 0.22, 0.59, 0.04);
      box(stem, brass, 0, 0.125, side * 0.49, 0.65, 0.025, 0.052);
    }
    mesh(g, new T.CylinderGeometry(0.18, 0.22, 0.3, 28), black, 0, 0.54, 0);
    mesh(
      stem,
      new T.CylinderGeometry(0.15, 0.16, 0.29, 28),
      "#ed5628",
      0,
      -0.24,
      0,
    );
    box(stem, "#bed1ca", 0, 0, 0, 1.21, 0.23, 1.21, 0.08);
    box(stem, "#fd6c37", 0, 0.19, 0, 0.27, 0.39, 0.78, 0.045);
    box(stem, "#fd6c37", 0, 0.19, 0, 0.78, 0.39, 0.27, 0.045);
    const plastic = new T.MeshStandardMaterial({
      color: c,
      roughness: 0.47,
      bumpMap: texture,
      bumpScale: 0.0013,
    });
    mesh(cap, shape, plastic);
    mesh(
      cap,
      new T.CylinderGeometry(0.265, 0.265, 0.14, 24),
      plastic,
      0,
      -0.55,
      0,
    );
    const letter = mesh(
      cap,
      legend,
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
    ctx.font = "bold 67px Arial";
    ctx.textAlign = "center";
    ctx.fillText(projects[i].name, 256, 67);
    const map = new T.CanvasTexture(strip);
    map.colorSpace = T.SRGBColorSpace;
    const name = mesh(
      cap,
      new T.PlaneGeometry(1.48, 0.254),
      new T.MeshStandardMaterial({
        map,
        transparent: true,
        roughness: 0.5,
        depthWrite: false,
      }),
      0,
      -0.04,
      0.985,
    );
    name.rotation.x = -0.107;
    switches.push({
      cap,
      stem,
      spring,
      plastic,
      press: 0,
      hover: 0,
      extension: -1,
    });
  }
  function makeSpacebar(title) {
    const key = group(pad, 0, 0, 2.17);
    key.userData.key = switches.length;
    const cap = group(key);
    const plastic = new T.MeshStandardMaterial({
      color: "#7924e9",
      roughness: 0.43,
      bumpMap: texture,
      bumpScale: 0.0013,
    });
    for (const x of [-1.52, 0, 1.52]) {
      box(key, black, x, 0.29, 0, 0.65, 0.31, 0.76, 0.07);
      box(key, silver, x, 0.44, 0, 0.38, 0.26, 0.38, 0.04);
    }
    const shell = new T.RoundedBoxGeometry(4.23, 0.92, 1.32, 6, 0.17);
    const vertices = shell.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i) + 0.46;
      vertices.setX(i, vertices.getX(i) * (1 - 0.046 * y));
      vertices.setZ(i, vertices.getZ(i) * (1 - 0.14 * y));
    }
    mesh(cap, shell, plastic);
    const decal = document.createElement("canvas");
    decal.width = 1024;
    decal.height = 224;
    const ctx = decal.getContext("2d");
    ctx.fillStyle = "#fffaff";
    ctx.font = "bold 114px Arial";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 203, 119, 810);
    ctx.beginPath();
    ctx.moveTo(60, 47);
    ctx.lineTo(163, 112);
    ctx.lineTo(60, 177);
    ctx.fill();
    const map = new T.CanvasTexture(decal);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const face = mesh(
      cap,
      new T.PlaneGeometry(3.54, 0.775),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
      0,
      0.464,
      0,
    );
    face.rotation.x = -Math.PI / 2;
    return { cap, plastic, key, press: 0, hover: 0 };
  }
  const spacebar = extra ? makeSpacebar(input.spacebar) : null;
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
  const ease = (x) => {
    x = clamp(x);
    return x * x * x * (x * (x * 6 - 15) + 10);
  };
  // The fifth homepage chapter trades the keypad for a vintage TV.
  function television() {
    const tv = group(scene);
    box(tv, "#6530ac", 0, 0, 0, 5.75, 3.98, 2.4, 0.36);
    box(tv, ivory, 0, 0, 1.05, 5.68, 3.91, 0.54, 0.24);
    box(tv, black, -0.52, 0, 1.32, 4.23, 3.55, 0.26, 0.12);
    const screen = document.createElement("canvas");
    screen.width = 800;
    screen.height = 640;
    const ctx = screen.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 640);
    gradient.addColorStop(0, "#a208fc");
    gradient.addColorStop(1, "#290653");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 800, 640);
    ctx.font = "900 142px Arial";
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff9ee";
    ctx.fillText("No Ads", 400, 290);
    ctx.fillText("Purple", 400, 435);
    ctx.beginPath();
    ctx.moveTo(374, 78);
    ctx.lineTo(446, 119);
    ctx.lineTo(374, 160);
    ctx.fill();
    ctx.fillStyle = "#19043624";
    for (let i = 0; i < 640; i += 5) ctx.fillRect(0, i, 800, 1);
    const map = new T.CanvasTexture(screen);
    map.colorSpace = T.SRGBColorSpace;
    const glass = new T.PlaneGeometry(3.92, 3.19, 40, 32);
    const v = glass.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i) / 1.96,
        y = v.getY(i) / 1.595;
      v.setXYZ(
        i,
        v.getX(i) * (1 - 0.045 * y * y),
        v.getY(i) * (1 - 0.05 * x * x),
        0.16 * (1 - x * x) * (1 - y * y),
      );
    }
    mesh(tv, glass, new T.MeshBasicMaterial({ map }), -0.52, 0, 1.46);
    for (const y of [0.48, 1.29]) {
      mesh(
        tv,
        new T.CylinderGeometry(0.358, 0.36, 0.25, 40),
        black,
        2.11,
        y,
        1.4,
      ).rotation.x = Math.PI / 2;
      mesh(
        tv,
        new T.CylinderGeometry(0.295, 0.295, 0.12, 40),
        silver,
        2.11,
        y,
        1.55,
      ).rotation.x = Math.PI / 2;
      box(tv, black, 2.11, y, 1.62, 0.061, 0.46, 0.04, 0.019).rotation.z =
        y - 0.94;
    }
    for (let j = 0; j < 10; j++)
      box(tv, black, 2.1, -0.23 - j * 0.139, 1.32, 0.81, 0.062, 0.045, 0.02);
    for (const d of [-1, 1]) {
      box(tv, black, 1.96 * d, -2.05, 0, 0.68, 0.39, 1.38, 0.085);
      const rod = mesh(
        tv,
        new T.CylinderGeometry(0.024, 0.043, 1.9, 12),
        silver,
        0.67 * d,
        2.62,
        0,
      );
      rod.rotation.z = -d * 0.78;
      mesh(tv, new T.SphereGeometry(0.081, 16, 10), black, 1.34 * d, 3.29, 0);
    }
    box(tv, black, 0, 2, 0, 0.89, 0.23, 0.65, 0.1);
    tv.traverse((o) => {
      if (o.isMesh && o.material.map !== map)
        o.castShadow = o.receiveShadow = true;
    });
    return tv;
  }
  let tv;
  let lookX = 0,
    lookY = 0;
  sun.target = pad;
  return (p, t, mobile, dt = 1 / 60) => {
    const dark = input?.dark;
    scene.background = dark ? null : daylight;
    fill.intensity = dark ? 1.05 : 1.37;
    rim.intensity = dark ? 3.4 : 2.55;
    shadow.material.color.set(dark ? "#080912" : "#ffffff");
    const arrival = ease((p - 4.12) / 0.88);
    if (p > 4 && !tv) tv = television();
    pad.visible = arrival < 1;
    if (tv) tv.visible = arrival > 0;
    const still = input?.paused;
    // Keep an idle float while leaving chapter poses deterministic under reduced motion.
    const follow = still ? 1 : 1 - Math.exp(-dt * 9);
    lookX += ((!still && input ? input.x : 0) - lookX) * follow;
    lookY += ((!still && input ? input.y : 0) - lookY) * follow;
    const intro = ease(p);
    const section = Math.floor(p),
      phase = p - section;
    const rotation = Math.max(0, section - 1) + (section ? ease(phase) : 0);
    const angle = -0.47 - 0.3154 * intro + (rotation * Math.PI) / 2;
    const dist = mobile
      ? Math.max(14.8, 9.95 / camera.aspect)
      : Math.max(11.9, 14.4 / camera.aspect);
    const framing = dist * (1 + extra * 0.064 * (1 - arrival));
    camera.position.set(0, 0, framing);
    const scale = framing * 0.89;
    pad.position.set(
      mobile ? 0 : scale * camera.aspect * 0.185,
      mobile ? -scale * 0.146 : 0,
      0,
    );
    pad.rotation.order = "XYZ";
    pad.rotation.set(
      0.69 -
        0.28 * intro +
        0.084 * Math.sin(phase * Math.PI) ** 2 +
        lookY * 0.058,
      angle + lookX * 0.09 + 0.022 * Math.sin(t * 0.72),
      -0.09 * (1 - intro),
    );
    pad.position.y += 0.057 * Math.sin(t * 1.28) - 0.72 * intro;
    pad.position.y += arrival * scale * 1.1;
    if (tv && tv.visible) {
      tv.position.set(
        pad.position.x,
        (mobile ? -scale * 0.172 : -0.38) -
          scale * 1.1 * (1 - arrival) +
          0.05 * Math.cos(t),
        0,
      );
      tv.rotation.set(
        0.14 + lookY * 0.055,
        -0.59 * arrival + 0.22 + lookX * 0.09 + 0.025 * Math.sin(t),
        -0.03,
      );
    }
    const subject = arrival < 0.5 ? pad : tv;
    sun.target = subject;
    shadow.position.set(
      subject.position.x + 0.4,
      subject.position.y - 2.37,
      -1,
    );
    shadow.scale.setScalar(1 + 0.025 * Math.cos(t * 1.28));
    shadow.rotation.x = -1.05;
    sun.position.set(subject.position.x - 5, subject.position.y + 8, 4);
    if (spacebar) {
      const { cap, plastic, key } = spacebar;
      const down = input.down === key.userData.key;
      const hover = input.hover === key.userData.key;
      spacebar.press = still
        ? 0
        : spacebar.press +
          ((down ? 1 : 0) - spacebar.press) * (1 - Math.exp(-dt * 38));
      spacebar.hover += ((!still && hover ? 1 : 0) - spacebar.hover) * follow;
      const pulse = Math.sin(Math.PI * clamp((p - 4) / 0.46)) ** 2;
      cap.position.y =
        0.69 + 0.09 * spacebar.hover - 0.14 * Math.max(pulse, spacebar.press);
      plastic.emissive
        .setRGB(0.07, 0.015, 0.19)
        .multiplyScalar(spacebar.hover + pulse);
    }
    switches.forEach((s, i) => {
      const { cap, stem, spring, plastic } = s;
      const lift = clamp(1 - Math.abs(p - 1 - i));
      // Clear adjacent caps before turning. The stem trails the cap and settles first on return.
      const rise = ease((lift - 0.075) / 0.87);
      const turn = ease((lift - 0.55) / 0.43);
      const extension = ease((lift - 0.25) / 0.69);
      const settle = Math.sin(Math.PI * clamp((lift - 0.78) / 0.22)) ** 2;
      s.press = still
        ? 0
        : s.press +
          ((input?.down === i ? 1 : 0) - s.press) * (1 - Math.exp(-dt * 34));
      s.hover += ((!still && input?.hover === i ? 1 : 0) - s.hover) * follow;
      plastic.emissive.setScalar(0.038 * s.hover);
      cap.position.y =
        0.69 + 3.1 * rise + 0.048 * settle + 0.074 * s.hover - 0.1 * s.press;
      cap.rotation.y = turn * (Math.PI / 4 - (i * Math.PI) / 2);
      cap.rotation.z = 0.07 * Math.sin(turn * Math.PI);
      stem.position.y = 0.51 + 1.67 * extension;
      if (s.extension !== extension) {
        s.extension = extension;
        const pos = spring.geometry.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          pos.setY(
            k,
            (Math.floor(k / 8) / 192) * (0.49 + 1.67 * extension) +
              0.033 * Math.sin(((k % 8) * Math.PI) / 4),
          );
        }
        pos.needsUpdate = true;
      }
    });
  };
});

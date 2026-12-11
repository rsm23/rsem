launch(({ T, root, group, mesh, box, ball, renderer, light }) => {
  const cream = "#fff2ca",
    red = "#f34b29",
    blue = "#24476c",
    glass = "#428595",
    grass = "#82c65b";
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const sun = light("#ffedd6", 1.45, -6, 9, 3);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, bottom: -7, top: 7 });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.019;
  const harbor = group(root, 0, -0.55, 0);
  function cylinder(parent, c, x, y, z, top, bottom, h, n = 32) {
    return mesh(parent, new T.CylinderGeometry(top, bottom, h, n), c, x, y, z);
  }
  cylinder(harbor, "#1eaeb7", 0, -0.93, 0, 5.25, 5.13, 0.45, 96);
  cylinder(harbor, "#53d4d0", 0, -0.69, 0, 5.26, 5.25, 0.1, 96);
  box(harbor, "#bc794c", 0, -0.42, 0, 6.9, 0.68, 6.9, 0.28);
  box(harbor, "#ffcb7c", 0, -0.22, 0, 7, 0.42, 7, 0.2);
  box(harbor, grass, 0, 0, 0, 6.9, 0.19, 6.9, 0.09);
  for (let i = 0; i < 2; i++) {
    const path = group(harbor, 0, 0.1, 0);
    path.rotation.y = (i * Math.PI) / 2;
    box(path, "#74888c", 0, 0, 0, 0.84, 0.03, 6.88);
    for (let j = -5; j <= 5; j++)
      if (j) box(path, cream, 0, 0.022, j * 0.59, 0.05, 0.01, 0.28);
  }
  const blocks = [];
  for (let i = 0; i < 4; i++) {
    const site = group(harbor);
    site.rotation.y = (i * Math.PI) / 2;
    const g = group(site, 1.64, 0.1, 1.64);
    g.rotation.y = Math.PI / 4;
    g.userData.index = i;
    blocks.push(g);
    box(g, cream, 0, 0.06, 0, 2.1, 0.12, 2.1, 0.06);
    for (let j = 0; j < 3; j++) {
      const tree = group(site, 2.98, 0.11, 0.73 + j * 0.89);
      cylinder(tree, "#844931", 0, 0.23, 0, 0.064, 0.08, 0.49, 8);
      ball(tree, j % 2 ? "#269467" : "#489e48", 0, 0.66, 0, 0.32).scale.y = 1.5;
    }
    for (let j = 0; j < 3; j++)
      ball(site, "#38975b", 0.77 + j * 0.39, 0.21, 3.04, 0.24);
  }
  const tower = blocks[0];
  for (let i = 0; i < 5; i++)
    cylinder(
      tower,
      i % 2 ? red : cream,
      0,
      0.39 + i * 0.51,
      0,
      0.76 - i * 0.082,
      0.84 - i * 0.082,
      0.52,
    );
  cylinder(tower, blue, 0, 2.67, 0, 0.75, 0.73, 0.14);
  cylinder(tower, "#ffc635", 0, 3.03, 0, 0.43, 0.43, 0.66);
  for (let i = 0; i < 8; i++)
    cylinder(
      tower,
      blue,
      Math.cos(i * 0.785) * 0.46,
      3.03,
      Math.sin(i * 0.785) * 0.46,
      0.035,
      0.035,
      0.71,
      8,
    );
  cylinder(tower, red, 0, 3.55, 0, 0.05, 0.7, 0.45);
  ball(tower, blue, 0, 3.84, 0, 0.11);
  box(tower, blue, 0, 0.53, 0.78, 0.42, 0.8, 0.15, 0.07);
  for (let i = 0; i < 2; i++)
    box(
      tower,
      glass,
      0,
      1.4 + i * 1.03,
      0.66 - i * 0.16,
      0.23,
      0.27,
      0.12,
      0.04,
    );
  const post = blocks[1];
  box(post, "#ffae43", 0, 0.89, 0, 1.82, 1.54, 1.62, 0.06);
  for (const dir of [-1, 1])
    box(post, red, dir * 0.54, 1.93, 0, 1.34, 0.16, 2, 0.05).rotation.z =
      -dir * 0.54;
  const gable = new T.BufferGeometry();
  gable.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [-0.92, 1.62, 0, 0.92, 1.62, 0, 0, 2.25, 0],
      3,
    ),
  );
  gable.computeVertexNormals();
  for (const side of [-1, 1])
    mesh(
      post,
      gable,
      new T.MeshStandardMaterial({ color: "#ffae43", side: T.DoubleSide }),
      0,
      0,
      side * 0.8,
    );
  box(post, blue, 0, 0.68, 0.82, 0.59, 1.1, 0.07);
  for (let i = 0; i < 9; i++)
    box(
      post,
      i % 2 ? cream : red,
      (i - 4) * 0.21,
      1.25,
      1,
      0.21,
      0.11,
      0.56,
      0.035,
    ).rotation.x = 0.29;
  box(post, cream, 0, 1.91, 0.83, 0.8, 0.47, 0.06);
  for (const dir of [-1, 1])
    box(post, red, dir * 0.18, 1.97, 0.87, 0.46, 0.046, 0.03).rotation.z =
      dir * 0.56;
  const cinema = blocks[2];
  box(cinema, "#8055bb", 0, 1.23, 0, 2, 2.2, 1.7, 0.1);
  box(cinema, blue, 0, 1.63, 0.88, 1.81, 1.16, 0.11, 0.05);
  cylinder(cinema, cream, 0, 1.63, 0.97, 0.37, 0.37, 0.05, 3).rotation.set(
    Math.PI / 2,
    Math.PI / 2,
    0,
  );
  box(cinema, red, 0, 0.89, 1, 2.2, 0.25, 0.5, 0.08);
  for (let i = 0; i < 8; i++)
    ball(cinema, "#ffdc62", -0.93 + i * 0.266, 0.89, 1.25, 0.06);
  for (let i of [-1, 1])
    box(cinema, glass, i * 0.26, 0.48, 0.86, 0.48, 0.69, 0.08);
  const lab = blocks[3];
  for (let i = 0; i < 4; i++) {
    box(lab, "#2c8296", 0, 0.49 + i * 0.65, 0, 1.66, 0.61, 1.66, 0.1);
    box(lab, cream, 0, 0.82 + i * 0.65, 0, 1.94, 0.17, 1.94, 0.075);
    for (let j = -1; j < 2; j++)
      box(lab, blue, j * 0.45, 0.45 + i * 0.65, 0.84, 0.065, 0.51, 0.05);
  }
  cylinder(lab, blue, 0, 3.16, 0, 0.035, 0.055, 0.88);
  ball(lab, red, 0, 3.63, 0, 0.15);
  // Facades remain visible as the island rotates.
  for (let i = 1; i <= 3; i++) {
    const wall = group(post);
    wall.rotation.y = (i * Math.PI) / 2;
    const depth = i === 2 ? 0.815 : 0.92;
    for (const x of [-0.38, 0.38]) {
      box(wall, cream, x, 0.98, depth, 0.53, 0.74, 0.05);
      box(wall, glass, x, 0.98, depth + 0.03, 0.41, 0.61, 0.04);
      box(wall, cream, x, 0.98, depth + 0.06, 0.045, 0.62, 0.03);
      box(wall, red, x, 0.58, depth + 0.04, 0.6, 0.095, 0.13);
    }
    const facade = group(cinema);
    facade.rotation.y = (i * Math.PI) / 2;
    const z = i === 2 ? 0.86 : 1.01;
    for (let j = 0; j < 3; j++) {
      box(facade, "#feba60", 0, 1.96 - j * 0.18, z, 1.52, 0.083, 0.05);
      box(facade, blue, (j - 1) * 0.52, 0.94, z, 0.36, 0.78, 0.065);
    }
  }
  for (const i of [-1, 1])
    box(post, cream, i * 0.54, 1.93, 0, 1.26, 0.06, 2.05).rotation.z =
      -i * 0.54;
  const boat = group(harbor);
  box(boat, red, 0, 0, 4.47, 1.15, 0.35, 0.55, 0.16);
  box(boat, cream, 0, 0.23, 4.47, 0.65, 0.31, 0.44, 0.07);
  box(boat, glass, 0, 0.26, 4.7, 0.4, 0.14, 0.02);
  cylinder(boat, blue, 0.15, 0.48, 4.47, 0.09, 0.09, 0.26);
  for (let i = 0; i < 38; i++) {
    const wave = group(harbor);
    wave.rotation.y = i * 2.39;
    box(
      wave,
      "#b3f7ed",
      0,
      -0.635,
      4.77 + 0.28 * Math.sin(i * 12),
      0.13 + 0.2 * Math.abs(Math.sin(i)),
      0.015,
      0.042,
    );
  }
  const clouds = [group(root, -5, 2, 0), group(root, 4.9, 1, -1)];
  for (const cloud of clouds) {
    for (let j = -1; j <= 1; j++)
      ball(cloud, "#fffdf9", j * 0.54, 0, 0, j ? 0.43 : 0.64);
  }
  harbor.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  const marker = mesh(
    harbor,
    new T.TorusGeometry(0.92, 0.045, 8, 48),
    new T.MeshBasicMaterial({ color: "#fff672" }),
  );
  marker.rotation.x = Math.PI / 2;
  let yaw = -Math.PI / 4,
    offset = 0;
  return {
    width: 12.9,
    height: 8.7,
    update(t, dt) {
      const goal = -Math.PI / 4 - (step * Math.PI) / 2 + offset;
      yaw +=
        Math.atan2(Math.sin(goal - yaw), Math.cos(goal - yaw)) *
        (paused ? 1 : 1 - Math.exp(-dt * 6));
      root.rotation.x = 0.55;
      harbor.rotation.y = yaw;
      boat.rotation.y = t * 0.27;
      boat.position.y = -0.55 + 0.04 * Math.sin(t * 3);
      clouds.forEach(
        (g, i) => (g.position.x = (i ? 5 : -5) + 0.46 * Math.sin(t * 0.58 + i)),
      );
      blocks.forEach(
        (g, i) =>
          (g.position.y =
            0.1 + (i === current ? 0.14 + 0.08 * Math.sin(t * 2) : 0)),
      );
      marker.position.set(
        current === 2 || current === 3 ? -1.64 : 1.64,
        0.14,
        current === 1 || current === 2 ? -1.64 : 1.64,
      );
    },
    drag(dx) {
      offset += dx * 5.5;
    },
    release() {
      const delta = -Math.round(offset / (Math.PI / 2));
      offset = 0;
      select(delta);
    },
    tap({ object }) {
      while (object && object.userData.index === undefined)
        object = object.parent;
      if (!object) return;
      const i = object.userData.index;
      if (i === current) openProject.click();
      else select(i - current);
    },
  };
});

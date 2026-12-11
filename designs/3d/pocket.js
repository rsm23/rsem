launch(({ T, root, box, ball, mesh, group, pointer }) => {
  const dark = "#29243d",
    yellow = "#ffc31c",
    pink = "#f63262";
  const shell = group(root);
  box(shell, "#d8920c", 0, 0, -0.23, 3.8, 5.6, 0.59, 0.28);
  box(shell, dark, 0, 0, -0.05, 3.79, 5.57, 0.14, 0.07);
  box(shell, yellow, 0, 0, 0.25, 3.84, 5.64, 0.57, 0.27);
  box(shell, dark, 0, 1.01, 0.54, 3.4, 3.08, 0.23, 0.17);
  box(shell, "#100e20", 0, 1.08, 0.655, 2.93, 2.46, 0.06, 0.03);
  const screen = document.createElement("canvas");
  screen.width = 560;
  screen.height = 460;
  const ctx = screen.getContext("2d"),
    texture = new T.CanvasTexture(screen);
  texture.colorSpace = T.SRGBColorSpace;
  const face = mesh(
    shell,
    new T.PlaneGeometry(2.8, 2.3),
    new T.MeshBasicMaterial({ map: texture }),
    0,
    1.08,
    0.693,
  );
  face.userData.action = "open";
  function display() {
    const ink = "#212f38",
      mint = "#bcf59f";
    ctx.fillStyle = mint;
    ctx.fillRect(0, 0, 560, 460);
    ctx.fillStyle = ink;
    ctx.font = "bold 27px monospace";
    ctx.textAlign = "left";
    ctx.fillText("SEIF OS", 28, 48);
    ctx.fillText("0" + (current + 1) + " / 04", 412, 48);
    ctx.fillRect(28, 66, 504, 4);
    const icons = [
      [
        "01111111110",
        "01000000010",
        "01001000010",
        "01110101110",
        "01000010010",
        "01111111110",
        "00001110000",
        "00011111000",
      ],
      [
        "11111111111",
        "11000000011",
        "10100000101",
        "10010001001",
        "10001110001",
        "10000000001",
        "10000000001",
        "11111111111",
      ],
      [
        "00011000000",
        "00011110000",
        "00011111100",
        "00011111111",
        "00011111111",
        "00011111100",
        "00011110000",
        "00011000000",
      ],
      [
        "00000100000",
        "00001110000",
        "00111111100",
        "11111111111",
        "00011111000",
        "00111011100",
        "00110001100",
        "01100000110",
      ],
    ];
    icons[current].forEach((row, y) =>
      [...row].forEach((p, x) => {
        if (p === "1") ctx.fillRect(170 + x * 20, 98 + y * 20, 20, 20);
      }),
    );
    ctx.textAlign = "center";
    ctx.font = "bold 72px monospace";
    ctx.fillText(projects[current].name, 280, 343);
    ctx.font = "bold 29px monospace";
    ctx.fillText("◀    A : OPEN    ▶", 280, 415);
    ctx.fillStyle = "#15353518";
    for (let i = 0; i < 460; i += 5) ctx.fillRect(0, i, 560, 2);
    texture.needsUpdate = true;
  }
  ball(
    shell,
    new T.MeshBasicMaterial({ color: "#78ffad" }),
    -1.42,
    -0.31,
    0.662,
    0.048,
  );
  const pad = group(shell, -1, -1.34, 0.57);
  for (let i = 0; i < 2; i++)
    box(pad, dark, 0, 0, 0, 1.23, 0.42, 0.29, 0.07).rotation.z =
      (i * Math.PI) / 2;
  pad.userData.action = "pad";
  function key(x, y, color, action) {
    const g = group(shell, x, y, 0.55);
    g.userData.action = action;
    for (const [r, z, c] of [
      [0.37, 0, "#a47316"],
      [0.31, 0.105, color],
    ]) {
      const part = mesh(g, new T.CylinderGeometry(r, r, 0.18, 48), c, 0, 0, z);
      part.rotation.x = Math.PI / 2;
    }
    return g;
  }
  const a = key(1.3, -1.12, pink, "open"),
    b = key(0.56, -1.51, "#6844e9", "next");
  for (let i = 0; i < 2; i++)
    box(
      shell,
      dark,
      -0.48 + i * 0.63,
      -2.27,
      0.55,
      0.49,
      0.14,
      0.14,
      0.065,
    ).rotation.z = 0.15;
  for (let i = 0; i < 5; i++)
    box(
      shell,
      "#86531d",
      0.87 + i * 0.16,
      -2.29 + i * 0.04,
      0.538,
      0.065,
      0.42,
      0.035,
      0.015,
    ).rotation.z = 0.28;
  box(shell, dark, -1.14, 2.82, -0.06, 0.53, 0.13, 0.28, 0.05);
  let lastIndex = -1,
    turn = 0,
    press = 0;
  return {
    width: 5.7,
    height: 7.25,
    update(t, dt) {
      if (lastIndex !== current) {
        if (lastIndex >= 0) turn = 0.42;
        display();
        lastIndex = current;
      }
      turn = paused ? 0 : turn * Math.exp(-dt * 6);
      press = paused ? 0 : Math.max(0, press - dt);
      a.position.z = b.position.z = 0.55 - 0.09 * Math.sin(press * 15);
      root.position.y = Math.sin(t * 1.6) * 0.11;
      root.rotation.set(
        -0.19 + (paused ? 0 : -pointer.y * 0.15),
        -0.34 +
          Math.sin(t * 0.86) * 0.14 +
          turn +
          (paused ? 0 : pointer.x * 0.25),
        -0.14 + 0.045 * Math.cos(t),
      );
    },
    tap({ object, point }) {
      const action = object.userData.action || object.parent.userData.action;
      press = 0.2;
      if (action === "open") openProject.click();
      else if (action === "pad") select(pad.worldToLocal(point).x < 0 ? -1 : 1);
      else select(1);
    },
    drag(dx) {
      turn += dx * 3;
    },
    release(dx) {
      if (Math.abs(dx) > 35) select(dx < 0 ? 1 : -1);
    },
  };
});

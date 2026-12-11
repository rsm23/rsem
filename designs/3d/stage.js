const stage = document.querySelector(".stage"),
  openProject = document.querySelector("[data-project]");
const motion = document.querySelector("#motion"),
  preference = matchMedia("(prefers-reduced-motion: reduce)");
let paused = preference.matches,
  current = 0,
  step = 0,
  draw,
  elapsed = 0,
  last = 0,
  frame;
function select(delta) {
  step += delta;
  current = ((step % 4) + 4) % 4;
  openProject.dataset.project = current;
  document.querySelector("#project").textContent = projects[current].name;
  document.querySelector("#kind").textContent = projects[current].type;
  document
    .querySelectorAll("[data-pick]")
    .forEach((el, i) => el.setAttribute("aria-pressed", i === current));
  refresh();
}
document.querySelector("#prev").onclick = () => select(-1);
document.querySelector("#next").onclick = () => select(1);
document
  .querySelectorAll("[data-pick]")
  .forEach((el, i) => (el.onclick = () => select(i - current)));
document.addEventListener("keydown", (e) => {
  if (dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    select(e.key === "ArrowRight" ? 1 : -1);
  }
});
function refresh() {
  if (draw && !frame && !document.hidden && !dialog.open)
    frame = requestAnimationFrame(tick);
}
function tick(now) {
  frame = 0;
  if (document.hidden || dialog.open) return;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (!paused) elapsed += dt;
  draw(elapsed, dt);
  if (!paused) refresh();
}
function setMotion(value) {
  paused = value;
  motion.textContent = paused ? "Play motion" : "Pause motion";
  refresh();
}
motion.onclick = () => setMotion(!paused);
preference.onchange = (e) => setMotion(e.matches);
setMotion(paused);
dialog.addEventListener("close", refresh);
document.addEventListener("visibilitychange", refresh);
select(0);

function launch(build) {
  const canvas = document.querySelector("canvas");
  function fallback() {
    stage.classList.add("still");
    motion.hidden = true;
    document.querySelector(".hint").hidden = true;
  }
  if (
    !window.THREE ||
    !canvas.getContext("webgl2", { alpha: true, antialias: true })
  )
    return fallback();
  const T = THREE;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    root = new T.Group();
  scene.add(root);
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 100);
  camera.position.z = 20;
  const pointer = new T.Vector2(),
    ray = new T.Raycaster();
  const materials = new Map();
  function material(color) {
    if (typeof color !== "string") return color;
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.48 }),
      );
    return materials.get(color);
  }
  function mesh(parent, geometry, color, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geometry, material(color));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (parent, c, x, y, z, w, h, d, r = 0) =>
    mesh(
      parent,
      r ? new T.RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  const ball = (parent, c, x, y, z, r) =>
    mesh(parent, new T.SphereGeometry(r, 24, 16), c, x, y, z);
  function group(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function light(color, power, x, y, z) {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  scene.add(new T.HemisphereLight(0xfffbff, 0xd1c4ff, 1.65));
  light(0xfff4da, 2.1, -4, 7, 5);
  light(0xe4f6ff, 2, 4, 3, -4);
  const api = build({
    T,
    renderer,
    camera,
    root,
    scene,
    group,
    box,
    ball,
    mesh,
    light,
    pointer,
  });
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    const span = Math.max((api.width * h) / w, api.height);
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.left = (-span * w) / h / 2;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(1.75, devicePixelRatio, 1600 / Math.max(w, h)),
    );
    renderer.setSize(w, h, false);
    refresh();
  }
  draw = (t, dt) => {
    api.update(t, dt);
    renderer.render(scene, camera);
  };
  resize();
  new ResizeObserver(resize).observe(stage);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    fallback();
    draw = null;
    cancelAnimationFrame(frame);
    frame = 0;
  });
  function locate(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2,
    );
  }
  let drag;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    locate(e);
    drag = { x: e.clientX, y: e.clientY, last: e.clientX, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (!e.isPrimary) return;
    locate(e);
    if (drag) {
      drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6;
      if (drag.moved) api.drag?.((e.clientX - drag.last) / stage.clientWidth);
      drag.last = e.clientX;
      refresh();
    }
  };
  canvas.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    locate(e);
    if (!drag.moved) {
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObject(root, true)[0];
      if (hit) api.tap(hit);
    } else api.release?.(e.clientX - drag.x);
    drag = null;
    refresh();
  };
  canvas.onpointercancel = () => {
    drag = null;
    api.release?.(0);
    refresh();
  };
  canvas.onpointerleave = () => pointer.set(0, 0);
}
